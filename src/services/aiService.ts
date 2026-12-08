import { auth } from './firebase';

export type AiAssistMode =
  | 'lead_analysis'
  | 'campaign_analysis'
  | 'sales_insights'
  | 'email_generation'
  | 'customer_insights'
  | 'nl_search'
  | 'executive_summary'
  | 'chat';

export interface AiAssistResponse {
  mode: AiAssistMode;
  text: string;
  structured?: Record<string, unknown>;
}

export async function checkAiHealth(): Promise<{ status: string; aiConfigured: boolean }> {
  const res = await fetch('/api/health');
  if (!res.ok) {
    return { status: 'error', aiConfigured: false };
  }
  return res.json();
}

export async function requestAiAssist(params: {
  mode: AiAssistMode;
  prompt: string;
  orgName?: string;
  userRole?: string;
  crmContext?: Record<string, unknown>;
}): Promise<AiAssistResponse> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in to use the AI Assistant.');
  }
  const token = await user.getIdToken();
  const res = await fetch('/api/ai/assist', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    error?: string;
    mode?: AiAssistMode;
    text?: string;
    structured?: Record<string, unknown>;
  };

  if (!res.ok) {
    throw new Error(payload.error || `AI request failed (${res.status})`);
  }

  return {
    mode: payload.mode || params.mode,
    text: payload.text || '',
    structured: payload.structured,
  };
}
