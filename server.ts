import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Load Firebase projectId for ID token audience validation
let firebaseProjectId = '';
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
    firebaseProjectId = cfg.projectId || '';
  }
} catch {
  firebaseProjectId = '';
}

// ============================================================================
// FIREBASE ID TOKEN VERIFIER (RS256 via Google Public x509 Certs)
// ============================================================================
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getGoogleCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const res = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) {
    throw new Error('Unable to fetch Firebase verification certificates.');
  }
  const cacheControl = res.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await res.json()) as Record<string, string>;
  certsExpiresAt = now + maxAgeSec * 1000;
  return cachedCerts;
}

interface VerifiedUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
}

async function verifyFirebaseIdToken(token: string): Promise<VerifiedUser> {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed token');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf-8')) as {
    alg?: string;
    kid?: string;
  };
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid token algorithm or key ID');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.exp || payload.exp <= nowSec) {
    throw new Error('Token expired');
  }
  if (firebaseProjectId && payload.aud !== firebaseProjectId) {
    throw new Error('Invalid token audience');
  }
  if (firebaseProjectId && payload.iss !== `https://securetoken.google.com/${firebaseProjectId}`) {
    throw new Error('Invalid token issuer');
  }
  if (!payload.sub) {
    throw new Error('Missing subject');
  }

  const certs = await getGoogleCerts();
  const cert = certs[header.kid];
  if (!cert) {
    throw new Error('Unknown signing certificate');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const signature = Buffer.from(sigB64, 'base64url');
  const valid = verifier.verify(cert, signature);
  if (!valid) {
    throw new Error('Invalid token signature');
  }

  return {
    uid: payload.sub,
    email: payload.email,
    emailVerified: Boolean(payload.email_verified),
  };
}

// ============================================================================
// SIMPLE IN-MEMORY RATE LIMITER
// ============================================================================
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || now > bucket.resetAt) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      next();
      return;
    }
    if (bucket.count >= maxPerMinute) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute before retrying.' });
      return;
    }
    bucket.count += 1;
    next();
  };
}

async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  try {
    const user = await verifyFirebaseIdToken(token);
    if (!user.emailVerified) {
      res.status(403).json({ error: 'Verified email required.' });
      return;
    }
    (req as Request & { user?: VerifiedUser }).user = user;
    next();
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid session';
    res.status(401).json({ error: `Session verification failed: ${message}` });
  }
}

// ============================================================================
// GEMINI AI CLIENT & SCHEMAS
// ============================================================================
function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey: key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const aiRequestSchema = z.object({
  mode: z.enum([
    'lead_analysis',
    'campaign_analysis',
    'sales_insights',
    'email_generation',
    'customer_insights',
    'nl_search',
    'executive_summary',
    'chat',
  ]),
  prompt: z.string().min(1).max(3000),
  orgName: z.string().max(120).optional(),
  userRole: z.string().max(60).optional(),
  crmContext: z.record(z.string(), z.unknown()).optional(),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health / config check (never leaks keys)
  app.get('/api/health', (_req, res) => {
    const aiReady = Boolean(
      process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
    );
    res.json({ status: 'ok', aiConfigured: aiReady });
  });

  // Protected Gemini CRM Assistant endpoint
  app.post('/api/ai/assist', rateLimit(30), requireAuth, async (req, res) => {
    const parsed = aiRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid AI request payload.', issues: parsed.error.issues });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Gemini AI is not configured yet. Add GEMINI_API_KEY in Settings > Secrets to enable AI CRM analysis.',
      });
      return;
    }

    const { mode, prompt, orgName, userRole, crmContext } = parsed.data;
    const contextJson = JSON.stringify(crmContext ?? {}, null, 2).slice(0, 28000);

    const systemInstruction = `You are the Nexa CRM AI Strategist for organization "${orgName || 'Workspace'}" (caller role: ${userRole || 'member'}).
STRICT ACCURACY & SAFETY RULES:
1. Use ONLY the CRM data provided in the JSON context below. Never invent revenue, visitor counts, leads, deals, or campaign metrics.
2. If data is missing or empty, state clearly what is missing instead of guessing.
3. Clearly separate "Recommendations" (proposed next steps requiring user confirmation) from "Observed Facts" (actual records in the CRM).
4. Never claim an email was sent or a database record was modified automatically.
5. Keep formatting crisp, actionable, and executive-ready.`;

    try {
      if (mode === 'nl_search') {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `User query: "${prompt}"\n\nOrganization CRM Context:\n${contextJson}`,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                answer: { type: Type.STRING, description: 'Clear plain-language answer referencing exact matching records.' },
                matchedEntity: { type: Type.STRING, description: 'Primary entity type: leads, contacts, companies, deals, campaigns, tasks, or summary.' },
                matchedIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Exact document IDs from the provided context that match the user query.',
                },
                suggestedAction: { type: Type.STRING, description: 'Optional recommended next action for user review.' },
              },
            },
          },
        });
        const text = (response.text ?? '{}').trim();
        res.json({ mode, structured: JSON.parse(text), text });
        return;
      }

      if (mode === 'email_generation') {
        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Draft a personalized marketing/sales email based on this request: "${prompt}"\n\nOrganization CRM Context:\n${contextJson}`,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                subjectLine: { type: Type.STRING },
                previewText: { type: Type.STRING },
                body: { type: Type.STRING },
                personalizationNotes: { type: Type.STRING },
              },
            },
          },
        });
        const text = (response.text ?? '{}').trim();
        res.json({ mode, structured: JSON.parse(text), text });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Mode: ${mode}\nRequest: ${prompt}\n\nOrganization CRM Context:\n${contextJson}`,
        config: {
          systemInstruction,
        },
      });

      res.json({
        mode,
        text: response.text || 'No response generated.',
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini request failed';
      res.status(502).json({ error: `AI service error: ${message}` });
    }
  });

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nexa CRM server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Nexa CRM server:', err);
  process.exit(1);
});
