import React, { useEffect, useState } from 'react';
import { Check, Plus, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCountdownMs, formatDateLong, formatTimeClock } from '../utils/format';

export const MinimalModeView: React.FC = () => {
  const {
    state,
    runtime,
    updateSettings,
    setActiveTab,
    toggleTask,
    toggleLauncherApp,
    addLauncherApp,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [editingApps, setEditingApps] = useState(false);
  const [newAppName, setNewAppName] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const enabledApps = state.launcherApps.filter((a) => a.enabled);
  const todayTasks = state.tasks.filter((t) => !t.completed).slice(0, 6);

  const handleLaunchApp = (actionType: 'internal' | 'utility', target: string) => {
    if (actionType === 'internal') {
      updateSettings({ minimalModeEnabled: false });
      if (target === 'tasks') setActiveTab('tasks');
      else if (target === 'wellbeing') setActiveTab('wellbeing');
      else if (target === 'study-library') setActiveTab('tasks');
      else setActiveTab('today');
    } else if (target.startsWith('tel:') || target.startsWith('sms:')) {
      window.location.href = target;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-between px-6 py-10">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">Minimal Mode</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setEditingApps((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>{editingApps ? 'Done' : 'Apps'}</span>
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ minimalModeEnabled: false })}
              className="inline-flex min-h-[44px] items-center gap-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Exit</span>
            </button>
          </div>
        </div>

        {/* Plain Clock + Focus Timer Shortcut */}
        <div className="my-8">
          <p className="text-sm text-[var(--text-secondary)]">{formatDateLong(now)}</p>
          <h1 className="font-mono-tabular mt-1 text-6xl font-normal tracking-tight">
            {formatTimeClock(now)}
          </h1>

          <button
            type="button"
            onClick={() => {
              updateSettings({ minimalModeEnabled: false });
              setActiveTab('focus');
            }}
            className="mt-6 flex min-h-[48px] w-full items-center justify-between border-y border-[var(--border-hairline)] py-3 text-left text-sm transition-opacity hover:opacity-75"
          >
            <span className="font-medium">Focus Timer</span>
            <span className="font-mono-tabular text-[var(--text-secondary)]">
              {runtime.status === 'idle'
                ? `${state.settings.focusDuration}:00`
                : `${formatCountdownMs(runtime.remainingMs)} (${runtime.status})`}
            </span>
          </button>
        </div>

        {/* Essential Applications List or Customize Drawer */}
        {editingApps ? (
          <div className="my-4 space-y-4 border-t border-[var(--border-hairline)] pt-5">
            <p className="text-xs text-[var(--text-secondary)]">
              Choose which essential applications appear on your Minimal Mode home screen.
            </p>
            <div className="divide-y divide-[var(--border-hairline)]">
              {state.launcherApps.map((app) => (
                <label
                  key={app.id}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between py-2 text-sm"
                >
                  <span>{app.name}</span>
                  <input
                    type="checkbox"
                    checked={app.enabled}
                    onChange={() => toggleLauncherApp(app.id)}
                    className="h-4 w-4 accent-[var(--accent-color)]"
                  />
                </label>
              ))}
            </div>
            <form
              className="flex gap-2 pt-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!newAppName.trim()) return;
                addLauncherApp(newAppName, 'internal');
                setNewAppName('');
              }}
            >
              <input
                type="text"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                placeholder="Add essential utility..."
                className="flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-sm focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-md border border-[var(--border-hairline)] px-4 text-sm"
              >
                <Plus className="h-4 w-4" />
                <span>Add</span>
              </button>
            </form>
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Android Note: Replacing your phone&apos;s system home screen requires installing the companion Android APK and choosing Stillness as your default Home app in Android Settings.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
            {/* Selected Essential Apps */}
            <div>
              <p className="text-xs text-[var(--text-muted)]">Essential Apps</p>
              <ul className="mt-3 space-y-1">
                {enabledApps.map((app) => (
                  <li key={app.id}>
                    <button
                      type="button"
                      onClick={() => handleLaunchApp(app.actionType, app.target)}
                      className="flex min-h-[44px] w-full items-center text-left text-base font-normal text-[var(--text-primary)] hover:underline"
                    >
                      {app.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Minimal Daily Task List */}
            <div>
              <p className="text-xs text-[var(--text-muted)]">Today&apos;s Tasks</p>
              {todayTasks.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--text-muted)]">All tasks complete.</p>
              ) : (
                <ul className="mt-3 space-y-1">
                  {todayTasks.map((t) => (
                    <li key={t.id}>
                      <button
                        type="button"
                        onClick={() => toggleTask(t.id)}
                        className="flex min-h-[44px] w-full items-center gap-3 text-left text-sm text-[var(--text-primary)] hover:opacity-75"
                      >
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-[var(--text-muted)]">
                          {t.completed && <Check className="h-3 w-3" />}
                        </span>
                        <span className="truncate">{t.title}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        <div className="pt-8 text-xs text-[var(--text-muted)]">
          Offline · Distraction-free environment
        </div>
      </div>
    </div>
  );
};
