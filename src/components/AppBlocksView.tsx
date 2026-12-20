import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Check,
  Clock,
  Edit3,
  Hourglass,
  Lock,
  Moon,
  Plus,
  Shield,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BlockingSchedule } from '../types';
import { formatCountdownMs, formatMinutesHuman } from '../utils/format';

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function hmToMinutes(hm: string): number {
  const [hStr, mStr] = hm.split(':');
  const h = Number.parseInt(hStr ?? '0', 10) || 0;
  const m = Number.parseInt(mStr ?? '0', 10) || 0;
  return Math.max(0, Math.min(1440, h * 60 + m));
}

function minutesToHm(totalMins: number): string {
  const wrapped = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function formatDaysSummary(days: number[]): string {
  if (days.length === 7) return 'Every day';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') return 'Weekdays';
  if (sorted.length === 2 && sorted.join(',') === '0,6') return 'Weekends';
  if (sorted.length === 0) return 'No days selected';
  return sorted.map((d) => WEEKDAY_SHORT[d]).join(', ');
}

function isScheduleActiveNow(schedule: BlockingSchedule, now: Date): boolean {
  if (!schedule.enabled) return false;
  const day = now.getDay();
  if (!schedule.days.includes(day)) return false;
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  if (schedule.startTime <= schedule.endTime) {
    return hm >= schedule.startTime && hm <= schedule.endTime;
  }
  return hm >= schedule.startTime || hm <= schedule.endTime;
}

interface TimelineSegment {
  id: string;
  label: string;
  leftPct: number;
  widthPct: number;
  startLabel: string;
  endLabel: string;
}

export const AppBlocksView: React.FC = () => {
  const {
    state,
    runtime,
    isBlockerCurrentlyActive,
    addBlockedApp,
    toggleBlockedApp,
    updateBlockedAppLimit,
    removeBlockedApp,
    addSchedule,
    updateSchedule,
    toggleSchedule,
    removeSchedule,
  } = useApp();

  const [now, setNow] = useState(() => new Date());
  const [blockingPreviewApp, setBlockingPreviewApp] = useState<string | null>(null);

  // New schedule builder state
  const [schLabel, setSchLabel] = useState('');
  const [schStart, setSchStart] = useState('09:00');
  const [schEnd, setSchEnd] = useState('12:00');
  const [schDays, setSchDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [schAllApps, setSchAllApps] = useState(true);
  const [schAppIds, setSchAppIds] = useState<string[]>([]);
  const [formNotice, setFormNotice] = useState<string | null>(null);

  // Inline schedule edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editStart, setEditStart] = useState('09:00');
  const [editEnd, setEditEnd] = useState('12:00');
  const [editDays, setEditDays] = useState<number[]>([]);
  const [editAllApps, setEditAllApps] = useState(true);
  const [editAppIds, setEditAppIds] = useState<string[]>([]);

  // Add blocked app form
  const [appName, setAppName] = useState('');
  const [pkgName, setPkgName] = useState('');
  const [appCategory, setAppCategory] = useState('Social');
  const [appLimit, setAppLimit] = useState(20);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(id);
  }, []);

  const todayDay = now.getDay();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowLeftPct = Math.min(99.5, Math.max(0.5, (nowMinutes / 1440) * 100));

  const timelineSegments = useMemo(() => {
    const segs: TimelineSegment[] = [];
    state.schedules.forEach((sch) => {
      if (!sch.enabled || !sch.days.includes(todayDay)) return;
      const startM = hmToMinutes(sch.startTime);
      const endM = hmToMinutes(sch.endTime);
      if (startM < endM) {
        segs.push({
          id: `${sch.id}-main`,
          label: sch.label,
          leftPct: (startM / 1440) * 100,
          widthPct: Math.max(1.5, ((endM - startM) / 1440) * 100),
          startLabel: sch.startTime,
          endLabel: sch.endTime,
        });
      } else if (startM > endM) {
        segs.push({
          id: `${sch.id}-late`,
          label: sch.label,
          leftPct: (startM / 1440) * 100,
          widthPct: Math.max(1.5, ((1440 - startM) / 1440) * 100),
          startLabel: sch.startTime,
          endLabel: '24:00',
        });
        if (endM > 0) {
          segs.push({
            id: `${sch.id}-early`,
            label: sch.label,
            leftPct: 0,
            widthPct: Math.max(1.5, (endM / 1440) * 100),
            startLabel: '00:00',
            endLabel: sch.endTime,
          });
        }
      }
    });
    return segs;
  }, [state.schedules, todayDay]);

  const activeSchedulesCount = state.schedules.filter((s) => isScheduleActiveNow(s, now)).length;
  const guardedAppsCount = state.blockedApps.filter((a) => a.blockedDuringFocus).length;

  const toggleDayInList = (days: number[], dayIndex: number): number[] => {
    if (days.includes(dayIndex)) {
      return days.length > 1 ? days.filter((d) => d !== dayIndex) : days;
    }
    return [...days, dayIndex].sort((a, b) => a - b);
  };

  const toggleAppIdInList = (ids: string[], appId: string): string[] => {
    return ids.includes(appId) ? ids.filter((x) => x !== appId) : [...ids, appId];
  };

  const handleQuickPreset = (preset: 'nextHour' | 'morning' | 'sleep') => {
    if (preset === 'nextHour') {
      const current = new Date();
      const startMins = current.getHours() * 60 + current.getMinutes();
      const endMins = startMins + 60;
      addSchedule({
        label: '1-Hour Deep Block',
        startTime: minutesToHm(startMins),
        endTime: minutesToHm(endMins),
        days: [0, 1, 2, 3, 4, 5, 6],
        enabled: true,
      });
      setFormNotice('Added an active 1-hour app block starting now.');
      return;
    }
    if (preset === 'morning') {
      addSchedule({
        label: 'Morning Study Block',
        startTime: '09:00',
        endTime: '12:00',
        days: [1, 2, 3, 4, 5],
        enabled: true,
      });
      setFormNotice('Added Weekday Morning Study Block (09:00–12:00).');
      return;
    }
    addSchedule({
      label: 'Sleep Curfew',
      startTime: '22:00',
      endTime: '07:00',
      days: [0, 1, 2, 3, 4, 5, 6],
      enabled: true,
    });
    setFormNotice('Added nightly Sleep Curfew (22:00–07:00).');
  };

  const handleCreateSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLabel = schLabel.trim() || 'Custom App Block';
    if (!schAllApps && schAppIds.length === 0) {
      setFormNotice('Pick at least one app or switch to "All guarded apps".');
      return;
    }
    addSchedule({
      label: cleanLabel,
      startTime: schStart,
      endTime: schEnd,
      days: schDays,
      enabled: true,
      appIds: schAllApps ? undefined : schAppIds,
    });
    setSchLabel('');
    setSchAllApps(true);
    setSchAppIds([]);
    setFormNotice(`Saved "${cleanLabel}" (${schStart} – ${schEnd}).`);
  };

  const beginEditingSchedule = (sch: BlockingSchedule) => {
    setEditingId(sch.id);
    setEditLabel(sch.label);
    setEditStart(sch.startTime);
    setEditEnd(sch.endTime);
    setEditDays(sch.days);
    const hasSpecific = Boolean(sch.appIds && sch.appIds.length > 0);
    setEditAllApps(!hasSpecific);
    setEditAppIds(sch.appIds ?? []);
  };

  const saveEditedSchedule = (id: string) => {
    if (!editAllApps && editAppIds.length === 0) return;
    updateSchedule(id, {
      label: editLabel.trim() || 'App Block',
      startTime: editStart,
      endTime: editEnd,
      days: editDays,
      appIds: editAllApps ? undefined : editAppIds,
    });
    setEditingId(null);
  };

  const describeTargetApps = (appIds?: string[]) => {
    if (!appIds || appIds.length === 0) return 'All guarded apps';
    const names = appIds
      .map((id) => state.blockedApps.find((a) => a.id === id)?.name)
      .filter((n): n is string => Boolean(n));
    if (names.length === 0) return 'All guarded apps';
    if (names.length <= 2) return names.join(', ');
    return `${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-7 sm:px-8 sm:py-9">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold text-[var(--tone-shield)]">Schedule &amp; Daily App Limits</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            App Time Blocks
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
            Lock distracting apps during scheduled study windows and set realistic daily time budgets.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setBlockingPreviewApp(state.blockedApps[0]?.name ?? 'Instagram')}
          className="inline-flex min-h-[42px] items-center gap-2 self-start rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-xs font-medium text-[var(--text-primary)] shadow-xs transition-colors hover:bg-[var(--bg-subtle)] whitespace-nowrap sm:self-auto"
        >
          <Lock className="h-3.5 w-3.5 text-[var(--tone-shield)]" />
          <span>Preview Lock Screen</span>
        </button>
      </div>

      {/* Shield Status & Honest Native OS Permission Note */}
      <section className="mt-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <span
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: isBlockerCurrentlyActive ? 'var(--tone-shield-soft)' : 'var(--bg-subtle)',
                color: isBlockerCurrentlyActive ? 'var(--tone-shield)' : 'var(--text-secondary)',
              }}
            >
              <Shield className="h-4 w-4" strokeWidth={2} />
            </span>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                <span>
                  {isBlockerCurrentlyActive ? 'Shield Active Now' : 'Shield on Standby'}
                </span>
                <span className="text-xs font-normal text-[var(--text-muted)]">
                  · {activeSchedulesCount} active schedule{activeSchedulesCount === 1 ? '' : 's'} · {guardedAppsCount} guarded app{guardedAppsCount === 1 ? '' : 's'}
                  {runtime.strictLocked ? ' · Strict Mode Locked' : ''}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                Android OS enforcement uses Accessibility Service, UsageStatsManager, and Display Over Other Apps inside a compiled native Android APK (Android Studio source project available in Settings). Browser previews cannot intercept separate OS apps directly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 24-Hour Visual Timeline for Today */}
      <section className="mt-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[var(--tone-shield)]" strokeWidth={1.9} />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Today&apos;s 24-Hour Block Timeline ({WEEKDAY_SHORT[todayDay]})
            </h2>
          </div>
          <span className="font-mono-tabular text-xs font-medium text-[var(--text-secondary)]">
            Now · {minutesToHm(nowMinutes)}
          </span>
        </div>

        <div className="mt-4">
          <div className="relative h-10 w-full overflow-hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)]">
            {/* Subtle 6-hour grid markers */}
            {[25, 50, 75].map((pct) => (
              <div
                key={pct}
                className="pointer-events-none absolute bottom-0 top-0 w-px bg-[var(--border-hairline)]"
                style={{ left: `${pct}%` }}
              />
            ))}

            {/* Enabled schedule blocks for today */}
            {timelineSegments.map((seg) => (
              <div
                key={seg.id}
                title={`${seg.label} (${seg.startLabel} – ${seg.endLabel})`}
                className="absolute bottom-1.5 top-1.5 flex items-center overflow-hidden rounded-md bg-[var(--tone-shield)] px-2 text-[11px] font-medium text-white shadow-xs"
                style={{
                  left: `${seg.leftPct}%`,
                  width: `${seg.widthPct}%`,
                }}
              >
                <span className="truncate">{seg.label}</span>
              </div>
            ))}

            {/* Live Now vertical marker */}
            <div
              title={`Current time: ${minutesToHm(nowMinutes)}`}
              className="pointer-events-none absolute bottom-0 top-0 z-10 w-0.5 bg-[var(--tone-streak)]"
              style={{ left: `${nowLeftPct}%` }}
            />
          </div>

          <div className="font-mono-tabular mt-1.5 flex justify-between text-[11px] text-[var(--text-muted)]">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>24:00</span>
          </div>

          {timelineSegments.length === 0 && (
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              No scheduled app blocks are active on {WEEKDAY_SHORT[todayDay]} yet. Turn on a preset or create a time window below.
            </p>
          )}
        </div>
      </section>

      {/* Main Two-Column Grid: Left = Time Block Schedules, Right = Per-App Daily Limits */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: SCHEDULED TIME BLOCKS */}
        <section className="space-y-5 lg:col-span-6">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Create Time Block</h2>
              <span className="text-xs text-[var(--text-muted)]">Quick presets or custom window</span>
            </div>

            {/* Quick Presets */}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleQuickPreset('nextHour')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--tone-shield)] hover:text-[var(--tone-shield)]"
              >
                <Hourglass className="h-3.5 w-3.5 text-[var(--tone-shield)]" />
                <span>Block Next 1 Hour</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('morning')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--tone-focus)] hover:text-[var(--tone-focus)]"
              >
                <Sun className="h-3.5 w-3.5 text-[var(--tone-focus)]" />
                <span>Morning Study (09–12)</span>
              </button>
              <button
                type="button"
                onClick={() => handleQuickPreset('sleep')}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--tone-quotes)] hover:text-[var(--tone-quotes)]"
              >
                <Moon className="h-3.5 w-3.5 text-[var(--tone-quotes)]" />
                <span>Sleep Curfew (22–07)</span>
              </button>
            </div>

            <form className="mt-5 space-y-4 border-t border-[var(--border-hairline)] pt-4" onSubmit={handleCreateSchedule}>
              <label className="block text-xs font-medium text-[var(--text-secondary)]">
                Block name
                <input
                  type="text"
                  value={schLabel}
                  onChange={(e) => setSchLabel(e.target.value)}
                  placeholder="e.g. Afternoon Homework Lock"
                  className="mt-1.5 min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--tone-shield)] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  Start time
                  <input
                    type="time"
                    value={schStart}
                    onChange={(e) => setSchStart(e.target.value)}
                    className="font-mono-tabular mt-1.5 min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--tone-shield)] focus:outline-none"
                  />
                </label>
                <label className="block text-xs font-medium text-[var(--text-secondary)]">
                  End time
                  <input
                    type="time"
                    value={schEnd}
                    onChange={(e) => setSchEnd(e.target.value)}
                    className="font-mono-tabular mt-1.5 min-h-[42px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--tone-shield)] focus:outline-none"
                  />
                </label>
              </div>

              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)]">Active days</span>
                <div className="mt-1.5 grid grid-cols-7 gap-1.5">
                  {WEEKDAY_LABELS.map((letter, idx) => {
                    const selected = schDays.includes(idx);
                    return (
                      <button
                        key={WEEKDAY_SHORT[idx]}
                        type="button"
                        aria-label={WEEKDAY_SHORT[idx]}
                        aria-pressed={selected}
                        onClick={() => setSchDays((prev) => toggleDayInList(prev, idx))}
                        className={`min-h-[38px] rounded-lg border text-xs font-semibold transition-colors ${
                          selected
                            ? 'border-[var(--tone-shield)] bg-[var(--tone-shield-soft)] text-[var(--tone-shield)]'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {letter}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[var(--text-secondary)]">Apps included</span>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSchAllApps(true)}
                    className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                      schAllApps
                        ? 'border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--accent-color)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    All guarded apps
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchAllApps(false)}
                    className={`min-h-[36px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                      !schAllApps
                        ? 'border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--accent-color)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    Pick specific apps
                  </button>
                </div>

                {!schAllApps && (
                  <div className="mt-2.5 flex flex-wrap gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3">
                    {state.blockedApps.map((app) => {
                      const checked = schAppIds.includes(app.id);
                      return (
                        <label
                          key={app.id}
                          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)]"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => setSchAppIds((prev) => toggleAppIdInList(prev, app.id))}
                            className="h-3.5 w-3.5 accent-[var(--tone-shield)]"
                          />
                          <span>{app.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              {formNotice && (
                <p className="text-xs font-medium text-[var(--tone-shield)]">{formNotice}</p>
              )}

              <button
                type="submit"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent-color)] px-4 text-sm font-medium text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
              >
                <Plus className="h-4 w-4" />
                <span>Add Time Block</span>
              </button>
            </form>
          </div>

          {/* Saved Time Block Rules */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Saved Time Blocks ({state.schedules.length})
              </h2>
              <span className="text-xs text-[var(--text-muted)]">Overnight windows supported</span>
            </div>

            {state.schedules.length === 0 ? (
              <p className="py-8 text-center text-xs text-[var(--text-muted)]">
                No time blocks yet. Use a quick preset or create one above.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[var(--border-hairline)]">
                {state.schedules.map((sch) => {
                  const activeNow = isScheduleActiveNow(sch, now);
                  const isEditing = editingId === sch.id;
                  const strictPreventsChange = runtime.strictLocked && sch.enabled;

                  if (isEditing) {
                    return (
                      <div key={sch.id} className="space-y-3 py-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-[var(--tone-shield)]">Editing Time Block</span>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            Cancel
                          </button>
                        </div>
                        <input
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          className="min-h-[40px] w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                        />
                        <div className="grid grid-cols-2 gap-2.5">
                          <input
                            type="time"
                            value={editStart}
                            onChange={(e) => setEditStart(e.target.value)}
                            className="font-mono-tabular min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                          />
                          <input
                            type="time"
                            value={editEnd}
                            onChange={(e) => setEditEnd(e.target.value)}
                            className="font-mono-tabular min-h-[40px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-7 gap-1.5">
                          {WEEKDAY_LABELS.map((letter, idx) => {
                            const selected = editDays.includes(idx);
                            return (
                              <button
                                key={WEEKDAY_SHORT[idx]}
                                type="button"
                                onClick={() => setEditDays((prev) => toggleDayInList(prev, idx))}
                                className={`min-h-[36px] rounded-md border text-xs font-semibold ${
                                  selected
                                    ? 'border-[var(--tone-shield)] bg-[var(--tone-shield-soft)] text-[var(--tone-shield)]'
                                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-muted)]'
                                }`}
                              >
                                {letter}
                              </button>
                            );
                          })}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => setEditAllApps(true)}
                            className={`min-h-[34px] rounded-md border px-2.5 text-xs ${
                              editAllApps
                                ? 'border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--accent-color)] font-medium'
                                : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                            }`}
                          >
                            All guarded apps
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditAllApps(false)}
                            className={`min-h-[34px] rounded-md border px-2.5 text-xs ${
                              !editAllApps
                                ? 'border-[var(--accent-color)] bg-[var(--accent-soft)] text-[var(--accent-color)] font-medium'
                                : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                            }`}
                          >
                            Specific apps
                          </button>
                        </div>
                        {!editAllApps && (
                          <div className="flex flex-wrap gap-1.5">
                            {state.blockedApps.map((app) => (
                              <label
                                key={app.id}
                                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 text-xs"
                              >
                                <input
                                  type="checkbox"
                                  checked={editAppIds.includes(app.id)}
                                  onChange={() => setEditAppIds((prev) => toggleAppIdInList(prev, app.id))}
                                  className="h-3.5 w-3.5 accent-[var(--tone-shield)]"
                                />
                                <span>{app.name}</span>
                              </label>
                            ))}
                          </div>
                        )}
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-secondary)]"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Discard</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => saveEditedSchedule(sch.id)}
                            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg bg-[var(--accent-color)] px-3.5 text-xs font-medium text-[var(--accent-contrast)]"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Save</span>
                          </button>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={sch.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-[var(--text-primary)]">{sch.label}</p>
                          {activeNow && (
                            <span className="text-xs font-semibold text-[var(--tone-shield)]">· Active now</span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                          <span className="font-mono-tabular text-[var(--text-secondary)]">
                            {sch.startTime} – {sch.endTime}
                          </span>
                          <span aria-hidden="true"> · </span>
                          <span>{formatDaysSummary(sch.days)}</span>
                          <span aria-hidden="true"> · </span>
                          <span>{describeTargetApps(sch.appIds)}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-secondary)]">
                          <input
                            type="checkbox"
                            checked={sch.enabled}
                            disabled={strictPreventsChange}
                            onChange={() => toggleSchedule(sch.id)}
                            className="h-4 w-4 accent-[var(--tone-shield)]"
                          />
                          <span>{sch.enabled ? 'On' : 'Off'}</span>
                        </label>
                        <button
                          type="button"
                          disabled={strictPreventsChange}
                          aria-label={`Edit ${sch.label}`}
                          onClick={() => beginEditingSchedule(sch)}
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={strictPreventsChange}
                          aria-label={`Remove ${sch.label}`}
                          onClick={() => removeSchedule(sch.id)}
                          className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: PER-APP DAILY TIME LIMITS & GUARDED APPS */}
        <section className="space-y-5 lg:col-span-6">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Add App to Time Guard</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Add any distracting app, set a daily minute limit, and decide whether it locks during Focus sprints.
            </p>

            <form
              className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12"
              onSubmit={(e) => {
                e.preventDefault();
                if (!appName.trim()) return;
                addBlockedApp(appName, pkgName, appCategory, Math.max(0, appLimit));
                setAppName('');
                setPkgName('');
              }}
            >
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="App name (e.g. TikTok)"
                className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-6"
              />
              <input
                type="text"
                value={appCategory}
                onChange={(e) => setAppCategory(e.target.value)}
                placeholder="Category"
                className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-3"
              />
              <input
                type="number"
                min={0}
                max={360}
                step={5}
                value={appLimit}
                onChange={(e) => setAppLimit(parseInt(e.target.value, 10) || 0)}
                aria-label="Daily limit in minutes"
                title="Daily limit in minutes (0 = always locked during schedules)"
                className="font-mono-tabular min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-3"
              />
              <input
                type="text"
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
                placeholder="Android package ID (optional, e.g. com.instagram.android)"
                className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm sm:col-span-9"
              />
              <button
                type="submit"
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-color)] px-4 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90 sm:col-span-3"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add App</span>
              </button>
            </form>
          </div>

          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-xs sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[var(--tone-shield)]" />
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  App Daily Budgets ({state.blockedApps.length})
                </h2>
              </div>
              <span className="text-xs text-[var(--text-muted)]">0m = strict zero access</span>
            </div>

            <div className="mt-4 divide-y divide-[var(--border-hairline)]">
              {state.blockedApps.map((app) => {
                const matchedUsage = state.screenTimeApps.find(
                  (u) =>
                    u.packageName === app.packageName ||
                    u.appName.toLowerCase() === app.name.toLowerCase()
                );
                const usedMinutes = matchedUsage?.minutesToday ?? 0;
                const limit = app.dailyLimitMinutes;
                const pct = limit > 0 ? Math.min(100, Math.round((usedMinutes / limit) * 100)) : usedMinutes > 0 ? 100 : 0;
                const isOver = limit === 0 ? usedMinutes > 0 : usedMinutes >= limit;

                return (
                  <div key={app.id} className="space-y-3 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[var(--text-primary)]">{app.name}</p>
                        <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
                          {app.category} · <span className="font-mono-tabular">{app.packageName}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setBlockingPreviewApp(app.name)}
                          className="min-h-[34px] rounded-md border border-[var(--border-hairline)] px-2.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                        >
                          Test Lock
                        </button>
                        <button
                          type="button"
                          disabled={runtime.strictLocked}
                          aria-label={`Remove ${app.name}`}
                          onClick={() => removeBlockedApp(app.id)}
                          className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Daily Usage vs Limit Bar */}
                    <div>
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-[var(--text-secondary)]">
                          Today: <span className="font-mono-tabular font-medium text-[var(--text-primary)]">{formatMinutesHuman(usedMinutes)}</span>
                        </span>
                        <span
                          className="font-mono-tabular font-medium"
                          style={{ color: isOver ? 'var(--tone-streak)' : 'var(--tone-shield)' }}
                        >
                          {limit === 0 ? 'Blocked completely' : `${formatMinutesHuman(limit)} daily cap`}
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                        <div
                          className="h-full transition-all duration-300"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: isOver ? 'var(--tone-streak)' : 'var(--tone-shield)',
                          }}
                        />
                      </div>
                    </div>

                    {/* Controls row: Daily cap stepper + Focus Lock toggle */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-[var(--text-muted)]">Cap:</span>
                        <button
                          type="button"
                          disabled={runtime.strictLocked}
                          onClick={() => updateBlockedAppLimit(app.id, Math.max(0, app.dailyLimitMinutes - 5))}
                          className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
                        >
                          -5
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={720}
                          disabled={runtime.strictLocked}
                          value={app.dailyLimitMinutes}
                          onChange={(e) =>
                            updateBlockedAppLimit(app.id, Math.max(0, parseInt(e.target.value, 10) || 0))
                          }
                          aria-label={`${app.name} daily limit minutes`}
                          className="font-mono-tabular min-h-[32px] w-16 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 text-center text-xs text-[var(--text-primary)] disabled:opacity-50"
                        />
                        <button
                          type="button"
                          disabled={runtime.strictLocked}
                          onClick={() => updateBlockedAppLimit(app.id, Math.min(720, app.dailyLimitMinutes + 5))}
                          className="flex min-h-[32px] min-w-[32px] items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
                        >
                          +5
                        </button>
                        <span className="text-xs text-[var(--text-muted)]">min/day</span>
                      </div>

                      <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                        <input
                          type="checkbox"
                          checked={app.blockedDuringFocus}
                          disabled={runtime.strictLocked && app.blockedDuringFocus}
                          onChange={() => toggleBlockedApp(app.id)}
                          className="h-4 w-4 accent-[var(--tone-shield)]"
                        />
                        <span>Block in Focus</span>
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Calming Blocking Screen Overlay Preview */}
      {blockingPreviewApp && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-neutral-950 p-6 text-center text-neutral-100">
          <Lock className="h-7 w-7 text-sky-400" strokeWidth={1.6} />
          <h2 className="mt-5 text-2xl font-medium tracking-tight">
            {blockingPreviewApp} is time-blocked
          </h2>
          <p className="mt-2 max-w-sm text-sm text-neutral-400">
            This app is resting inside your scheduled block or daily time budget. Return to your study block.
          </p>
          {runtime.status !== 'idle' && (
            <p className="font-mono-tabular mt-6 text-3xl text-neutral-200">
              {formatCountdownMs(runtime.remainingMs)}
            </p>
          )}
          <button
            type="button"
            onClick={() => setBlockingPreviewApp(null)}
            className="mt-8 min-h-[44px] rounded-lg border border-neutral-700 px-6 py-2 text-sm font-medium text-neutral-200 hover:bg-neutral-900"
          >
            Return to Stillness
          </button>
        </div>
      )}
    </div>
  );
};
