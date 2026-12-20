import React from 'react';
import { BarChart2, CheckSquare, Clock, Home, MessageSquareQuote, Minimize2, Settings, ShieldBan, X } from 'lucide-react';
import { AppBlocksView } from './components/AppBlocksView';
import { DashboardView } from './components/DashboardView';
import { MinimalModeView } from './components/MinimalModeView';
import { MotivationCompanion } from './components/MotivationCompanion';
import { QuotesView } from './components/QuotesView';
import { SettingsView } from './components/SettingsView';
import { TasksAndLibraryView } from './components/TasksAndLibraryView';
import { TimerView } from './components/TimerView';
import { WellbeingView } from './components/WellbeingView';
import { AppProvider, useApp } from './context/AppContext';
import type { NavTab } from './types';
import { formatCountdownMs } from './utils/format';

const SIDEBAR_NAV_ITEMS: {
  id: NavTab;
  label: string;
  mobileLabel?: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  toneVar: string;
}[] = [
  { id: 'today', label: 'Today', icon: Home, toneVar: 'var(--accent-color)' },
  { id: 'focus', label: 'Focus', icon: Clock, toneVar: 'var(--tone-focus)' },
  { id: 'blocks', label: 'App Blocks', mobileLabel: 'Blocks', icon: ShieldBan, toneVar: 'var(--tone-shield)' },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare, toneVar: 'var(--tone-tasks)' },
  { id: 'quotes', label: 'Quotes', icon: MessageSquareQuote, toneVar: 'var(--tone-quotes)' },
  { id: 'wellbeing', label: 'Wellbeing', icon: BarChart2, toneVar: 'var(--tone-focus)' },
  { id: 'settings', label: 'Settings', icon: Settings, toneVar: 'var(--tone-streak)' },
];

const MOBILE_BOTTOM_TABS = SIDEBAR_NAV_ITEMS.filter(
  (item) => item.id !== 'settings' && item.id !== 'wellbeing'
);

const PAGE_TITLES: Record<NavTab, string> = {
  today: "Today's Workspace",
  focus: 'Deep Focus Timer',
  blocks: 'App Time Blocks',
  tasks: 'Tasks & Study Hub',
  quotes: 'Motivation & Quotes',
  wellbeing: 'Wellbeing & Screen Time',
  settings: 'Preferences & Backup',
};

const AppShell: React.FC = () => {
  const {
    hydrated,
    activeTab,
    setActiveTab,
    state,
    runtime,
    completionNotice,
    dismissCompletionNotice,
    startTimer,
    updateSettings,
  } = useApp();

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-muted)]">
        Preparing your offline workspace...
      </div>
    );
  }

  if (state.settings.minimalModeEnabled) {
    return (
      <>
        <MinimalModeView />
        <MotivationCompanion />
      </>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Workspace Sidebar */}
      <aside className="hidden md:flex md:w-62 md:shrink-0 md:flex-col md:justify-between border-r border-[var(--border-hairline)] bg-[var(--bg-surface)]">
        <div>
          <div className="flex h-14 items-center gap-2.5 border-b border-[var(--border-hairline)] px-5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--accent-soft)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent-color)]" />
            </span>
            <button
              type="button"
              onClick={() => setActiveTab('today')}
              className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)] whitespace-nowrap"
            >
              Stillness
            </button>
          </div>

          <nav aria-label="Workspace navigation" className="space-y-1 p-3">
            {SIDEBAR_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex min-h-[42px] w-full items-center gap-3 rounded-lg px-3.5 text-sm transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                      : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span style={{ color: active ? item.toneVar : undefined }}>
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={active ? 2.1 : 1.75} />
                  </span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[var(--border-hairline)] p-3">
          <button
            type="button"
            onClick={() => updateSettings({ minimalModeEnabled: true })}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-lg px-3.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            <Minimize2 className="h-3.5 w-3.5 shrink-0 text-[var(--tone-focus)]" strokeWidth={1.75} />
            <span>Enter Minimal Mode</span>
          </button>
          <p className="px-3.5 pb-1 text-[11px] leading-snug text-[var(--text-muted)]">
            100% offline · Saved locally on your device
          </p>
        </div>
      </aside>

      {/* Main Content Stage */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Contextual Header */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/90 backdrop-blur-md">
          <div className="flex h-14 items-center justify-between gap-4 px-4 sm:px-8">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setActiveTab('today')}
                className="font-display text-base font-semibold tracking-tight text-[var(--text-primary)] md:hidden whitespace-nowrap"
              >
                Stillness
              </button>
              <span className="hidden md:inline truncate text-sm font-medium text-[var(--text-secondary)]">
                {PAGE_TITLES[activeTab]}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Open Wellbeing"
                onClick={() => setActiveTab('wellbeing')}
                className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-hairline)] md:hidden ${
                  activeTab === 'wellbeing'
                    ? 'bg-[var(--tone-focus)] text-white'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <BarChart2 className="h-4 w-4" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                aria-label="Open Settings"
                onClick={() => setActiveTab('settings')}
                className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-[var(--border-hairline)] md:hidden ${
                  activeTab === 'settings'
                    ? 'bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                <Settings className="h-4 w-4" strokeWidth={1.75} />
              </button>

              {runtime.status !== 'idle' ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('focus')}
                  className="font-mono-tabular inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[var(--tone-focus)] bg-[var(--tone-focus-soft)] px-3.5 text-xs font-semibold text-[var(--tone-focus)] whitespace-nowrap shrink-0"
                >
                  <span>{formatCountdownMs(runtime.remainingMs)}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    startTimer(state.settings.strictModeDefault);
                    setActiveTab('focus');
                  }}
                  className="inline-flex min-h-[38px] items-center rounded-lg bg-[var(--accent-color)] px-4 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  Start Focus
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 pb-20 md:pb-8">
          {activeTab === 'today' && <DashboardView />}
          {activeTab === 'focus' && <TimerView />}
          {activeTab === 'blocks' && <AppBlocksView />}
          {activeTab === 'tasks' && <TasksAndLibraryView />}
          {activeTab === 'quotes' && <QuotesView />}
          {activeTab === 'wellbeing' && <WellbeingView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div className="grid h-15 grid-cols-5 items-center">
          {MOBILE_BOTTOM_TABS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className="flex min-h-[44px] flex-col items-center justify-center gap-1 transition-colors"
                style={{ color: active ? item.toneVar : 'var(--text-muted)' }}
              >
                <Icon className="h-5 w-5" strokeWidth={active ? 2.1 : 1.65} />
                <span className="text-[11px] font-medium tracking-tight">{item.mobileLabel ?? item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Subtle Session Completion Banner */}
      {completionNotice && (
        <div className="fixed bottom-20 right-4 z-50 flex max-w-sm items-start justify-between gap-3 rounded-lg border border-[var(--tone-focus)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-primary)] shadow-lg md:bottom-6">
          <p className="leading-relaxed">{completionNotice}</p>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={dismissCompletionNotice}
            className="flex h-6 w-6 shrink-0 items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Draggable Round Motivation Companion visible on every page */}
      <MotivationCompanion />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
