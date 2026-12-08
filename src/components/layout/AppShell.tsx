import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { useCrm } from '../../contexts/CrmContext';
import { AuthGate } from './AuthGate';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { authReady, firebaseUser, loadingData } = useCrm();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--nexa-bg)]">
        <div className="nexa-card p-8 flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-2xl nexa-gradient-bg animate-pulse" />
          <p className="text-sm font-medium text-[var(--nexa-text-muted)]">
            Connecting to Nexa CRM workspace...
          </p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <AuthGate />;
  }

  return (
    <div className="min-h-screen flex bg-[var(--nexa-bg)] text-[var(--nexa-text)]">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        <TopBar onOpenMobileNav={() => setMobileOpen(true)} />
        <main className="flex-1 p-4 lg:p-7 max-w-[1600px] w-full mx-auto">
          {loadingData ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-12 w-72 rounded-xl bg-purple-100/70 dark:bg-purple-900/30" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-28 rounded-2xl bg-[var(--nexa-card)] border border-[var(--nexa-border)]" />
                ))}
              </div>
              <div className="h-80 rounded-2xl bg-[var(--nexa-card)] border border-[var(--nexa-border)]" />
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
