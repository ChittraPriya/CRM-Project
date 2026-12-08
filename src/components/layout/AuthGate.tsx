import React from 'react';
import { ShieldCheck, BarChart3, Sparkles, Layers } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { NexaLogo } from './Sidebar';

export function AuthGate() {
  const { signInWithGoogle } = useCrm();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#F8F5FB] via-[#F3E8FF]/60 to-[#FCE7F3]/70 dark:from-[#110B1F] dark:via-[#1B1130] dark:to-[#24122B] p-6">
      <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        {/* Brand & Value Pitch */}
        <div className="space-y-6">
          <NexaLogo />
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--nexa-text)] leading-tight text-balance">
            Smarter Marketing,{' '}
            <span className="nexa-gradient-text">Brighter Growth</span>
          </h1>
          <p className="text-base text-[var(--nexa-text-muted)] leading-relaxed max-w-md">
            Unify your sales pipeline, multi-channel marketing campaigns, audience segmentation, and Gemini-powered business intelligence in one secure workspace.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2">
            {[
              { icon: BarChart3, title: 'Live Revenue & ROAS', desc: 'Real-time attribution across channels' },
              { icon: Layers, title: 'Full Sales Pipeline', desc: 'Leads, contacts, companies & Kanban deals' },
              { icon: Sparkles, title: 'Gemini AI Strategist', desc: 'Pipeline insights & natural language search' },
              { icon: ShieldCheck, title: 'Multi-Tenant RBAC', desc: 'Organization isolation & Firestore security' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="nexa-card p-3.5 flex items-start gap-3">
                  <div className="w-8 h-8 rounded-xl bg-[#F3E8FF] dark:bg-purple-900/40 text-[var(--nexa-primary)] flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[var(--nexa-text)]">{item.title}</p>
                    <p className="text-[11px] text-[var(--nexa-text-muted)] mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sign-In Card */}
        <div className="nexa-card p-8 sm:p-10 max-w-md w-full mx-auto">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-[var(--nexa-text)]">Sign in to Nexa CRM</h2>
            <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
              Authenticate with Google to access your organization workspace and Firestore database.
            </p>
          </div>

          <button
            type="button"
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] shadow-sm hover:border-purple-400 hover:shadow-md transition-all text-sm font-semibold text-[var(--nexa-text)] cursor-pointer"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>

          <p className="text-[11px] text-[var(--nexa-text-muted)] text-center mt-5 leading-relaxed">
            New workspaces automatically provision isolated tenant collections and realistic sample CRM records to explore right away.
          </p>
        </div>
      </div>
    </div>
  );
}
