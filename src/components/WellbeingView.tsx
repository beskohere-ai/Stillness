import React, { useState } from 'react';
import { ArrowRight, Award, Clock, Globe, Plus, ShieldBan, Trash2 } from 'lucide-react';
import { getRecentDateKey, useApp } from '../context/AppContext';
import { formatMinutesHuman, formatShortDate } from '../utils/format';

export const WellbeingView: React.FC = () => {
  const {
    state,
    runtime,
    todayStats,
    streakStats,
    isBlockerCurrentlyActive,
    setActiveTab,
    addWebsite,
    toggleWebsite,
    removeWebsite,
    upsertScreenTimeApp,
    removeScreenTimeApp,
    loadSampleScreenTimeWeek,
    clearScreenTimeLogs,
    updateSettings,
  } = useApp();

  const [section, setSection] = useState<'screentime' | 'websites' | 'goals'>('screentime');

  // Add website form
  const [domainInput, setDomainInput] = useState('');

  // Screen-time manual log form
  const [logAppName, setLogAppName] = useState('');
  const [logMinutes, setLogMinutes] = useState(25);
  const [logOpens, setLogOpens] = useState(4);
  const [logRecreational, setLogRecreational] = useState(true);

  const last7Days = Array.from({ length: 7 }, (_, idx) => {
    const key = getRecentDateKey(6 - idx);
    const found = state.dailyUsage.find((d) => d.date === key);
    const dObj = new Date(`${key}T12:00:00`);
    return {
      key,
      label: dObj.toLocaleDateString([], { weekday: 'short' }),
      focusMinutes: found?.focusMinutes ?? 0,
      recreationalMinutes: found?.recreationalMinutes ?? 0,
      sessionsCompleted: found?.sessionsCompleted ?? 0,
    };
  });

  const maxChartVal = Math.max(
    60,
    ...last7Days.map((d) => Math.max(d.focusMinutes, d.recreationalMinutes))
  );

  const weeklyFocusTotal = last7Days.reduce((a, d) => a + d.focusMinutes, 0);
  const weeklyRecTotal = last7Days.reduce((a, d) => a + d.recreationalMinutes, 0);
  const avgDailyFocus = Math.round(weeklyFocusTotal / 7);
  const sortedApps = [...state.screenTimeApps].sort((a, b) => b.minutesToday - a.minutesToday);

  // Personal records
  const completedFocusSessions = state.sessions.filter((s) => s.phase === 'focus' && s.status === 'completed');
  const longestSessionMins = completedFocusSessions.reduce((m, s) => Math.max(m, s.durationMinutes), 0);
  const bestDayMins = state.dailyUsage.reduce((m, d) => Math.max(m, d.focusMinutes), 0);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-[var(--tone-shield)]">Focus Protection &amp; Habits</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            Digital Wellbeing
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Block distracting apps, balance your screen time, and track personal milestones offline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 self-start rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-1 shadow-xs">
          {[
            { id: 'screentime', label: 'Screen Time' },
            { id: 'websites', label: 'Website Blocker' },
            { id: 'goals', label: 'Goals & Milestones' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id as typeof section)}
              className={`min-h-[38px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                section === tab.id
                  ? 'bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: WEBSITE BLOCKER & APP TIME BLOCKS LINK */}
      {section === 'websites' && (
        <div className="mt-8 space-y-8">
          <div className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--tone-shield-soft)] text-[var(--tone-shield)]">
                <ShieldBan className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <div className="space-y-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  Looking for App Time Blocks &amp; Daily App Limits?
                </p>
                <p>
                  App schedules, presets, and daily app budgets now live on their own dedicated page ({isBlockerCurrentlyActive ? 'Shield active now' : 'Standby'}).
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('blocks')}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 self-start rounded-lg bg-[var(--accent-color)] px-4 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90 sm:self-auto"
            >
              <span>Open App Time Blocks</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Website Blocker */}
          <section>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Personal Website Blocklist
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Website blocking activates during focus sessions in supported browsing environments (native Accessibility/VPN filter or browser integration). It cannot automatically intercept every external browser without OS-level support.
            </p>

            <form
              className="mt-4 flex gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                if (!domainInput.trim()) return;
                addWebsite(domainInput);
                setDomainInput('');
              }}
            >
              <input
                type="text"
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                placeholder="Enter domain (e.g. reddit.com)"
                className="min-h-[44px] flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-md bg-[var(--accent-color)] px-5 text-sm font-medium text-[var(--accent-contrast)]"
              >
                <Globe className="h-4 w-4" />
                <span>Add Domain</span>
              </button>
            </form>

            <div className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
              {state.websites.map((w) => (
                <div key={w.id} className="flex items-center justify-between py-3">
                  <span className="font-mono-tabular text-sm text-[var(--text-primary)]">{w.domain}</span>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                      <input
                        type="checkbox"
                        checked={w.enabled}
                        disabled={runtime.strictLocked && w.enabled}
                        onChange={() => toggleWebsite(w.id)}
                        className="h-4 w-4 accent-[var(--accent-color)]"
                      />
                      <span>Enabled</span>
                    </label>
                    <button
                      type="button"
                      disabled={runtime.strictLocked}
                      aria-label={`Remove ${w.domain}`}
                      onClick={() => removeWebsite(w.id)}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 2: SCREEN TIME TRACKER */}
      {section === 'screentime' && (
        <div className="mt-8 space-y-10">
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-secondary)]" strokeWidth={1.75} />
                <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                  Focus time and Stillness app time are recorded automatically. Reading third-party app screen time on Android requires the `UsageStatsManager` (`PACKAGE_USAGE_STATS`) permission in the native Android APK. You can log daily app usage below or load a sample 7-day dataset to inspect charts.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={loadSampleScreenTimeWeek}
                  className="min-h-[38px] rounded-md border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
                >
                  Load Sample Week
                </button>
                <button
                  type="button"
                  onClick={clearScreenTimeLogs}
                  className="min-h-[38px] rounded-md border border-[var(--border-hairline)] px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap"
                >
                  Clear Logs
                </button>
              </div>
            </div>
          </div>

          {/* Summary Row */}
          <div className="grid grid-cols-1 gap-6 border-y border-[var(--border-hairline)] py-6 sm:grid-cols-3">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Today Total Screen Time</p>
              <p className="font-mono-tabular mt-1 text-3xl font-medium text-[var(--text-primary)]">
                {formatMinutesHuman(todayStats.screenTimeMinutes)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">7-Day Focus vs Recreational</p>
              <p className="font-mono-tabular mt-1 text-2xl font-medium text-[var(--text-primary)]">
                {formatMinutesHuman(weeklyFocusTotal)} / {formatMinutesHuman(weeklyRecTotal)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Weekly Daily Average Focus</p>
              <p className="font-mono-tabular mt-1 text-3xl font-medium text-[var(--text-primary)]">
                {formatMinutesHuman(avgDailyFocus)}
              </p>
            </div>
          </div>

          {/* Minimalist 7-Day Comparison Bar Chart */}
          <section>
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                7-Day Focus vs. Recreational Usage
              </h2>
              <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--tone-focus)]">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[var(--tone-focus)]" />
                  Focus
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--tone-streak)]">
                  <span className="inline-block h-2.5 w-2.5 rounded-xs bg-[var(--tone-streak)]" />
                  Recreational
                </span>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs">
              <div className="grid h-44 grid-cols-7 items-end gap-3">
                {last7Days.map((day) => {
                  const focH = Math.round((day.focusMinutes / maxChartVal) * 100);
                  const recH = Math.round((day.recreationalMinutes / maxChartVal) * 100);
                  return (
                    <div key={day.key} className="flex h-full flex-col items-center justify-end gap-2">
                      <div className="flex h-32 w-full items-end justify-center gap-1.5">
                        <div
                          title={`Focus: ${day.focusMinutes}m`}
                          className="w-3.5 rounded-t-sm bg-[var(--tone-focus)] transition-all"
                          style={{ height: `${Math.max(4, focH)}%` }}
                        />
                        <div
                          title={`Recreational: ${day.recreationalMinutes}m`}
                          className="w-3.5 rounded-t-sm bg-[var(--tone-streak)] opacity-80 transition-all"
                          style={{ height: `${Math.max(4, recH)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-medium text-[var(--text-muted)]">{day.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Individual Application Usage + Local Entry */}
          <section>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Application Usage Today
            </h2>

            <form
              className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:grid-cols-12"
              onSubmit={(e) => {
                e.preventDefault();
                if (!logAppName.trim()) return;
                upsertScreenTimeApp({
                  appName: logAppName.trim(),
                  packageName: `local.${logAppName.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}`,
                  minutesToday: Math.max(0, logMinutes),
                  opensToday: Math.max(0, logOpens),
                  isRecreational: logRecreational,
                });
                setLogAppName('');
              }}
            >
              <input
                type="text"
                value={logAppName}
                onChange={(e) => setLogAppName(e.target.value)}
                placeholder="Log app name..."
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-4"
              />
              <input
                type="number"
                min={0}
                max={1440}
                value={logMinutes}
                onChange={(e) => setLogMinutes(parseInt(e.target.value, 10) || 0)}
                placeholder="Minutes"
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-2"
              />
              <input
                type="number"
                min={0}
                max={500}
                value={logOpens}
                onChange={(e) => setLogOpens(parseInt(e.target.value, 10) || 0)}
                placeholder="Opens"
                className="min-h-[42px] rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-2"
              />
              <label className="flex min-h-[42px] cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)] sm:col-span-2">
                <input
                  type="checkbox"
                  checked={logRecreational}
                  onChange={(e) => setLogRecreational(e.target.checked)}
                  className="h-4 w-4 accent-[var(--accent-color)]"
                />
                <span>Recreational</span>
              </label>
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center justify-center gap-1 rounded-md bg-[var(--accent-color)] px-3 text-xs font-medium text-[var(--accent-contrast)] sm:col-span-2"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Log Usage</span>
              </button>
            </form>

            <div className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
              {sortedApps.map((app) => {
                const pct =
                  todayStats.screenTimeMinutes > 0
                    ? Math.round((app.minutesToday / todayStats.screenTimeMinutes) * 100)
                    : 0;
                return (
                  <div key={app.id} className="flex items-center justify-between gap-4 py-3.5">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {app.appName}
                        </p>
                        <p className="font-mono-tabular text-sm text-[var(--text-primary)] shrink-0">
                          {formatMinutesHuman(app.minutesToday)}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                        {app.isRecreational ? 'Recreational' : 'Productive'} · {app.opensToday} opens · {pct}% of total
                      </p>
                    </div>
                    {app.id !== 'st-1' && (
                      <button
                        type="button"
                        aria-label={`Remove ${app.appName}`}
                        onClick={() => removeScreenTimeApp(app.id)}
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 3: PERSONAL FOCUS GOALS, STREAKS & STATISTICS */}
      {section === 'goals' && (
        <div className="mt-8 space-y-10">
          {/* Lifetime Personal Statistics */}
          <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-xs">
              <p className="text-xs font-medium text-[var(--tone-focus)]">Total Focus Hours</p>
              <p className="font-mono-tabular mt-1.5 text-3xl font-semibold text-[var(--text-primary)]">
                {(streakStats.totalFocusMinutes / 60).toFixed(1)}h
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-xs">
              <p className="text-xs font-medium text-[var(--accent-color)]">Completed Sessions</p>
              <p className="font-mono-tabular mt-1.5 text-3xl font-semibold text-[var(--text-primary)]">
                {streakStats.totalCompletedSessions}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-xs">
              <p className="text-xs font-medium text-[var(--tone-streak)]">Current Streak</p>
              <p className="font-mono-tabular mt-1.5 text-3xl font-semibold text-[var(--text-primary)]">
                {streakStats.currentStreak}d
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 shadow-xs">
              <p className="text-xs font-medium text-[var(--tone-tasks)]">Completed Tasks</p>
              <p className="font-mono-tabular mt-1.5 text-3xl font-semibold text-[var(--text-primary)]">
                {streakStats.completedTasksCount}
              </p>
            </div>
          </section>

          {/* Editable Daily & Weekly Targets */}
          <section className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Personal Targets</h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Offline personal discipline goals — no external accounts or leaderboards.
              </p>
              <div className="mt-4 space-y-4">
                <label className="block text-xs text-[var(--text-secondary)]">
                  Daily Focus Target (minutes)
                  <input
                    type="number"
                    min={15}
                    max={720}
                    step={15}
                    value={state.settings.dailyFocusTargetMinutes}
                    onChange={(e) =>
                      updateSettings({
                        dailyFocusTargetMinutes: Math.max(15, parseInt(e.target.value, 10) || 120),
                      })
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  />
                </label>

                <label className="block text-xs text-[var(--text-secondary)]">
                  Weekly Session Target
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={state.settings.weeklySessionTarget}
                    onChange={(e) =>
                      updateSettings({
                        weeklySessionTarget: Math.max(1, parseInt(e.target.value, 10) || 20),
                      })
                    }
                    className="mt-1.5 min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">Personal Records</h2>
              <div className="mt-4 divide-y divide-[var(--border-hairline)]">
                <div className="flex justify-between py-2.5 text-sm">
                  <span className="text-[var(--text-secondary)]">Longest Streak</span>
                  <span className="font-mono-tabular font-medium">{streakStats.longestStreak} days</span>
                </div>
                <div className="flex justify-between py-2.5 text-sm">
                  <span className="text-[var(--text-secondary)]">Best Focus Day</span>
                  <span className="font-mono-tabular font-medium">{formatMinutesHuman(bestDayMins)}</span>
                </div>
                <div className="flex justify-between py-2.5 text-sm">
                  <span className="text-[var(--text-secondary)]">Longest Single Session</span>
                  <span className="font-mono-tabular font-medium">{formatMinutesHuman(longestSessionMins)}</span>
                </div>
                <div className="flex justify-between py-2.5 text-sm">
                  <span className="text-[var(--text-secondary)]">Avg Daily Focus (7d)</span>
                  <span className="font-mono-tabular font-medium">{formatMinutesHuman(avgDailyFocus)}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Session Milestones & Achievement History */}
          <section>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Milestones & Achievement History
              </h2>
            </div>

            <div className="mt-4 divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
              {state.achievements.map((ach) => (
                <div key={ach.id} className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <p
                      className={`text-sm font-medium ${
                        ach.unlockedAt ? 'text-[var(--text-primary)]' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {ach.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">{ach.description}</p>
                  </div>
                  <span className="font-mono-tabular text-xs text-[var(--text-muted)] shrink-0">
                    {ach.unlockedAt ? formatShortDate(ach.unlockedAt) : 'Locked'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

    </div>
  );
};
