import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Flame,
  Lock,
  MessageSquareQuote,
  Minimize2,
  Play,
  Plus,
  Shield,
  Target,
  Timer,
} from 'lucide-react';
import { getRecentDateKey, useApp } from '../context/AppContext';
import { formatCountdownMs, formatDateLong, formatMinutesHuman, formatTimeClock } from '../utils/format';
import { PWAInstallButton } from './PWAInstallButton';

function getGreeting(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const DashboardView: React.FC = () => {
  const {
    state,
    runtime,
    todayStats,
    streakStats,
    setActiveTab,
    startTimer,
    updateSettings,
    setLinkedTask,
    toggleTask,
    addTask,
    isBlockerCurrentlyActive,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [quickTask, setQuickTask] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const openTasks = state.tasks.filter((t) => !t.completed).slice(0, 5);
  const linkedTask = state.tasks.find((t) => t.id === runtime.linkedTaskId) ?? null;
  const focusProgressPct = Math.min(
    100,
    Math.round((todayStats.focusMinutes / Math.max(1, state.settings.dailyFocusTargetMinutes)) * 100)
  );

  // SVG Ring Math
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - focusProgressPct / 100);

  // Last 7 days mini activity
  const last7 = Array.from({ length: 7 }, (_, i) => {
    const k = getRecentDateKey(6 - i);
    const found = state.dailyUsage.find((d) => d.date === k);
    return {
      key: k,
      day: new Date(`${k}T12:00:00`).toLocaleDateString([], { weekday: 'narrow' }),
      mins: found?.focusMinutes ?? 0,
    };
  });
  const max7 = Math.max(30, ...last7.map((d) => d.mins));

  const totalBalanced = todayStats.focusMinutes + todayStats.recreationalMinutes;
  const focusSharePct = totalBalanced > 0 ? Math.round((todayStats.focusMinutes / totalBalanced) * 100) : 100;

  const handlePrimaryStart = () => {
    if (runtime.status === 'idle') {
      startTimer(state.settings.strictModeDefault, runtime.linkedTaskId);
    }
    setActiveTab('focus');
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
      {/* Top Greeting, Clock & Quick Actions Row */}
      <div className="flex flex-col justify-between gap-4 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[var(--accent-color)]">
            {getGreeting(now.getHours())} · {formatDateLong(now)}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-4">
            <h1 className="font-mono-tabular text-4xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-5xl">
              {formatTimeClock(now)}
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Quiet the noise and stack one honest study block.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => updateSettings({ minimalModeEnabled: true })}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] shadow-xs transition-colors hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0"
          >
            <Minimize2 className="h-3.5 w-3.5 text-[var(--tone-focus)]" strokeWidth={1.75} />
            <span>Minimal Mode</span>
          </button>
        </div>
      </div>

      {/* Bento Grid: Hero Focus + Daily Progress */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Dominant Hero Focus Card */}
        <section className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xs sm:p-8 lg:col-span-7">
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-color)]">
                  <Timer className="h-4 w-4" strokeWidth={2} />
                </span>
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {runtime.status === 'running'
                    ? 'Focus Sprint Running'
                    : runtime.status === 'paused'
                    ? 'Focus Sprint Paused'
                    : 'Next Focus Block'}
                </span>
              </div>

              {runtime.strictLocked && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--tone-streak)]">
                  <Lock className="h-3.5 w-3.5" />
                  Strict Mode Active
                </span>
              )}
            </div>

            <h2 className="mt-4 text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl text-balance">
              {runtime.status === 'idle'
                ? `Lock in for ${state.settings.focusDuration} clean minutes`
                : `${formatCountdownMs(runtime.remainingMs)} left in this block`}
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
              {linkedTask
                ? `Working on: ${linkedTask.title}`
                : 'Pair this block with a task from your list below, or dive straight into open study.'}
            </p>
          </div>

          <div className="mt-7 flex flex-col gap-3 border-t border-[var(--border-hairline)] pt-5 sm:flex-row sm:items-center sm:justify-between">
            <select
              aria-label="Tie this sprint to a task"
              value={runtime.linkedTaskId ?? ''}
              onChange={(e) => setLinkedTask(e.target.value || null)}
              className="min-h-[44px] flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] focus:border-[var(--accent-color)] focus:outline-none sm:max-w-xs"
            >
              <option value="">Open focus (no specific task)</option>
              {openTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handlePrimaryStart}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-color)] px-6 py-2.5 text-sm font-medium text-[var(--accent-contrast)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <Play className="h-4 w-4" strokeWidth={2} />
              <span>{runtime.status === 'idle' ? 'Begin Focus Block' : 'Return to Timer'}</span>
            </button>
          </div>
        </section>

        {/* Daily Progress Gauge & Focus vs Screen Balance */}
        <section className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Target className="h-3.5 w-3.5 text-[var(--tone-focus)]" strokeWidth={2} />
                <p className="text-xs font-semibold text-[var(--tone-focus)]">Daily Focus Goal</p>
              </div>
              <p className="font-mono-tabular mt-1.5 text-3xl font-semibold text-[var(--text-primary)]">
                {formatMinutesHuman(todayStats.focusMinutes)}
              </p>
              <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                {focusProgressPct >= 100
                  ? `Goal reached (${formatMinutesHuman(state.settings.dailyFocusTargetMinutes)})`
                  : `${formatMinutesHuman(state.settings.dailyFocusTargetMinutes)} target · ${todayStats.sessionsCompleted} session${todayStats.sessionsCompleted === 1 ? '' : 's'} done`}
              </p>
            </div>

            {/* Emerald-Teal Circular SVG Progress Gauge */}
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90">
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--tone-focus-soft)"
                  strokeWidth="7"
                />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--tone-focus)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="font-mono-tabular absolute text-sm font-semibold text-[var(--tone-focus)]">
                {focusProgressPct}%
              </span>
            </div>
          </div>

          {/* Dual-Tone Screen Time vs Focus Balance Bar */}
          <div className="mt-6 space-y-2 border-t border-[var(--border-hairline)] pt-5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-medium text-[var(--text-secondary)]">Focus vs. Screen Balance</span>
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {formatMinutesHuman(todayStats.screenTimeMinutes)} total
              </span>
            </div>
            <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--tone-streak-soft)]">
              <div
                className="h-full bg-[var(--tone-focus)] transition-all duration-300"
                style={{ width: `${focusSharePct}%` }}
              />
            </div>
            <div className="flex justify-between text-[11px] tabular-nums">
              <span className="font-medium text-[var(--tone-focus)]">
                {formatMinutesHuman(todayStats.focusMinutes)} focused
              </span>
              <span className="font-medium text-[var(--tone-streak)]">
                {formatMinutesHuman(todayStats.recreationalMinutes)} recreational
              </span>
            </div>
          </div>
        </section>

        {/* Bottom Left: Today's Priorities */}
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-[var(--text-primary)]">Today&apos;s Priorities</h3>
            <button
              type="button"
              onClick={() => setActiveTab('tasks')}
              className="inline-flex min-h-[36px] items-center gap-1 text-xs font-medium text-[var(--tone-tasks)] hover:underline whitespace-nowrap"
            >
              <span>Open task board</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!quickTask.trim()) return;
              addTask({ title: quickTask.trim(), category: 'Study', priority: 'medium', deadline: '' });
              setQuickTask('');
            }}
          >
            <input
              type="text"
              value={quickTask}
              onChange={(e) => setQuickTask(e.target.value)}
              placeholder="Write down what needs your attention next..."
              className="min-h-[42px] flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs text-[var(--text-primary)] focus:border-[var(--tone-tasks)] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[var(--tone-tasks-soft)] px-4 text-xs font-semibold text-[var(--tone-tasks)] transition-colors hover:opacity-85"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Task</span>
            </button>
          </form>

          {openTasks.length === 0 ? (
            <p className="py-8 text-center text-xs text-[var(--text-muted)]">
              Your plate is clear. Add a priority above and pair it with a focus sprint.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[var(--border-hairline)]">
              {openTasks.map((task) => {
                const isSelected = runtime.linkedTaskId === task.id;
                const priorityTone =
                  task.priority === 'high'
                    ? 'text-amber-600 dark:text-amber-400'
                    : task.priority === 'medium'
                    ? 'text-[var(--tone-tasks)]'
                    : 'text-[var(--text-muted)]';

                return (
                  <div key={task.id} className="flex min-h-[54px] items-center justify-between gap-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <button
                        type="button"
                        aria-label={`Complete ${task.title}`}
                        onClick={() => toggleTask(task.id)}
                        className="flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[var(--border-strong)] transition-colors hover:border-[var(--tone-focus)]"
                      >
                        {task.completed && <Check className="h-3 w-3 text-[var(--tone-focus)]" />}
                      </button>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                          {task.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          <span>{task.category}</span>
                          <span aria-hidden="true"> · </span>
                          <span className={`font-medium capitalize ${priorityTone}`}>
                            {task.priority} priority
                          </span>
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setLinkedTask(task.id);
                        if (runtime.status === 'idle') {
                          startTimer(state.settings.strictModeDefault, task.id);
                        }
                        setActiveTab('focus');
                      }}
                      className={`min-h-[34px] rounded-md border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        isSelected
                          ? 'border-[var(--tone-focus)] bg-[var(--tone-focus)] text-white'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--accent-color)] hover:text-[var(--accent-color)]'
                      }`}
                    >
                      {isSelected ? 'Focusing' : 'Start'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Right: 7-Day Consistency & Quick Tools */}
        <section className="flex flex-col justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xs lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">7-Day Consistency</h3>
              <span className="font-mono-tabular inline-flex items-center gap-1 text-xs font-semibold text-[var(--tone-streak)]">
                <Flame className="h-3.5 w-3.5" />
                {streakStats.currentStreak > 0
                  ? `${streakStats.currentStreak}-day streak`
                  : 'Start your streak'}
              </span>
            </div>

            <div className="mt-5 grid h-24 grid-cols-7 items-end gap-2">
              {last7.map((d) => {
                const h = Math.max(10, Math.round((d.mins / max7) * 100));
                const metTarget = d.mins >= state.settings.dailyFocusTargetMinutes;
                return (
                  <div key={d.key} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <div
                      title={`${d.mins}m focused`}
                      className="w-full max-w-[20px] rounded-sm transition-all"
                      style={{
                        height: `${h}%`,
                        backgroundColor: metTarget
                          ? 'var(--tone-focus)'
                          : d.mins > 0
                          ? 'var(--accent-color)'
                          : 'var(--bg-subtle)',
                      }}
                    />
                    <span className="text-[11px] font-medium text-[var(--text-muted)]">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-6 space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={() => setActiveTab('blocks')}
              className="flex min-h-[42px] w-full items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="inline-flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--tone-shield-soft)] text-[var(--tone-shield)]">
                  <Shield className="h-3.5 w-3.5" />
                </span>
                <span>
                  App Time Blocks: {isBlockerCurrentlyActive ? 'Active now' : `${state.schedules.filter((s) => s.enabled).length} scheduled`}
                </span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('quotes')}
              className="flex min-h-[42px] w-full items-center justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
            >
              <span className="inline-flex items-center gap-2.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--tone-quotes-soft)] text-[var(--tone-quotes)]">
                  <MessageSquareQuote className="h-3.5 w-3.5" />
                </span>
                <span>Quotes Library ({state.quotes.length} saved)</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
