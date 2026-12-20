import React, { useState } from 'react';
import { History, Image as ImageIcon, Lock, Pause, Play, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { TimerPhase } from '../types';
import { formatCountdownMs, formatShortDate } from '../utils/format';
import { EmergencyExitModal, StrictWarningModal } from './EmergencyExitModal';
import { WallpaperEditorModal } from './WallpaperEditorModal';

export const TimerView: React.FC = () => {
  const {
    state,
    wallpaper,
    runtime,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    selectPhase,
    setLinkedTask,
  } = useApp();

  const [strictToggle, setStrictToggle] = useState(state.settings.strictModeDefault);
  const [showStrictWarning, setShowStrictWarning] = useState(false);
  const [showEmergencyExit, setShowEmergencyExit] = useState(false);
  const [showWallpaperEditor, setShowWallpaperEditor] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const hasWallpaper = Boolean(wallpaper.imageDataUrl);
  const progress =
    runtime.totalDurationMs > 0
      ? Math.max(0, Math.min(1, 1 - runtime.remainingMs / runtime.totalDurationMs))
      : 0;

  const openTasks = state.tasks.filter((t) => !t.completed);
  const linkedTask = state.tasks.find((t) => t.id === runtime.linkedTaskId) ?? null;

  const handleStartClick = () => {
    if (runtime.phase === 'focus' && strictToggle && !runtime.strictLocked) {
      setShowStrictWarning(true);
    } else {
      startTimer(false);
    }
  };

  const phaseLabels: { id: TimerPhase; label: string }[] = [
    { id: 'focus', label: 'Focus' },
    { id: 'shortBreak', label: 'Short Break' },
    { id: 'longBreak', label: 'Long Break' },
  ];

  const phaseColor =
    runtime.phase === 'focus'
      ? 'var(--tone-focus)'
      : runtime.phase === 'shortBreak'
      ? 'var(--tone-tasks)'
      : 'var(--tone-quotes)';

  const phasePrompt =
    runtime.phase === 'focus'
      ? runtime.status === 'running'
        ? 'Stay with the single task in front of you'
        : 'Ready to lock in without distractions'
      : runtime.phase === 'shortBreak'
      ? 'Step back and rest your eyes'
      : 'Take a full breath before your next cycle';

  const textTone = hasWallpaper ? 'text-white' : 'text-[var(--text-primary)]';
  const subTextTone = hasWallpaper ? 'text-white/80' : 'text-[var(--text-secondary)]';
  const controlBorder = hasWallpaper
    ? 'border-white/25 bg-black/35 text-white backdrop-blur-sm hover:bg-black/50'
    : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]';

  const ringR = 136;
  const ringCirc = 2 * Math.PI * ringR;
  const ringDashOffset = ringCirc * (1 - progress);

  return (
    <div className="relative flex min-h-[calc(100vh-3.5rem)] flex-col justify-between overflow-hidden">
      {/* Full-screen Customizable Wallpaper Background */}
      {hasWallpaper && wallpaper.imageDataUrl && (
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-black">
          <img
            src={wallpaper.imageDataUrl}
            alt="Custom focus timer background"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
            style={{
              transform: `translate(${wallpaper.offsetX}%, ${wallpaper.offsetY}%) scale(${wallpaper.zoom})`,
              filter: `brightness(${wallpaper.brightness}%)`,
            }}
          />
          <div
            className="absolute inset-0 bg-black"
            style={{ opacity: wallpaper.overlayOpacity / 100 }}
          />
        </div>
      )}

      {/* Top Controls Row */}
      <div className="relative z-10 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-3 px-4 pt-6 sm:px-8">
        <div
          className={`flex items-center gap-1 rounded-lg border p-1 ${
            hasWallpaper
              ? 'border-white/20 bg-black/40 backdrop-blur-sm'
              : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]'
          }`}
        >
          {phaseLabels.map((item) => {
            const active = runtime.phase === item.id;
            return (
              <button
                key={item.id}
                type="button"
                disabled={runtime.strictLocked}
                onClick={() => selectPhase(item.id)}
                className={`min-h-[36px] rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? hasWallpaper
                      ? 'bg-white text-neutral-900'
                      : 'text-white'
                    : hasWallpaper
                    ? 'text-white/75 hover:text-white disabled:opacity-40'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40'
                }`}
                style={active && !hasWallpaper ? { backgroundColor: phaseColor } : undefined}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWallpaperEditor(true)}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${controlBorder}`}
          >
            <ImageIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Wallpaper</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${controlBorder}`}
          >
            <History className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>History</span>
          </button>
        </div>
      </div>

      {/* Central Timer Stage */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-10 text-center">
        {runtime.strictLocked && (
          <div className={`mb-3 inline-flex items-center gap-1.5 text-xs font-medium ${hasWallpaper ? 'text-amber-300' : 'text-[var(--tone-streak)]'}`}>
            <Lock className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Strict Mode locked</span>
          </div>
        )}

        {/* Precision Circular Progress Frame + Countdown */}
        <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
          {state.settings.tickIndicator && (
            <svg viewBox="0 0 300 300" className="pointer-events-none absolute inset-0 h-full w-full -rotate-90">
              <circle
                cx="150"
                cy="150"
                r={ringR}
                fill="none"
                stroke={hasWallpaper ? 'rgba(255,255,255,0.20)' : 'var(--border-hairline)'}
                strokeWidth="4"
              />
              <circle
                cx="150"
                cy="150"
                r={ringR}
                fill="none"
                stroke={hasWallpaper ? '#ffffff' : phaseColor}
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringDashOffset}
                className="transition-all duration-300"
              />
            </svg>
          )}

          <div className="relative z-10 flex flex-col items-center">
            <div className={`font-mono-tabular text-5xl font-semibold tracking-tight sm:text-6xl ${textTone}`}>
              {formatCountdownMs(runtime.remainingMs)}
            </div>
            <p className={`mt-3 text-xs font-medium ${subTextTone}`}>
              Cycle {Math.min(runtime.completedInCycle + 1, state.settings.sessionsBeforeLongBreak)} of{' '}
              {state.settings.sessionsBeforeLongBreak}
            </p>
          </div>
        </div>

        <p className={`mt-1 text-sm font-medium ${subTextTone}`}>
          {linkedTask ? `Focusing on: ${linkedTask.title}` : phasePrompt}
        </p>

        {/* Task Association Selector when idle */}
        {runtime.status === 'idle' && runtime.phase === 'focus' && openTasks.length > 0 && (
          <div className="mt-4 w-full max-w-xs">
            <select
              aria-label="Pair a task with this focus session"
              value={runtime.linkedTaskId ?? ''}
              onChange={(e) => setLinkedTask(e.target.value || null)}
              className={`min-h-[42px] w-full rounded-lg border px-3 py-2 text-xs font-medium focus:outline-none ${
                hasWallpaper
                  ? 'border-white/25 bg-black/45 text-white backdrop-blur-sm'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
              }`}
            >
              <option value="">Open session (no linked task)</option>
              {openTasks.map((t) => (
                <option key={t.id} value={t.id} className="text-neutral-900">
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Strict Mode Toggle before start */}
        {runtime.status === 'idle' && runtime.phase === 'focus' && (
          <label className={`mt-4 inline-flex cursor-pointer items-center gap-2.5 text-xs ${subTextTone}`}>
            <input
              type="checkbox"
              checked={strictToggle}
              onChange={(e) => setStrictToggle(e.target.checked)}
              className="h-4 w-4 accent-[var(--accent-color)]"
            />
            <span>Strict Mode — lock distractions until finished</span>
          </label>
        )}

        {/* Primary Timer Controls */}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {runtime.status === 'idle' && (
            <button
              type="button"
              onClick={handleStartClick}
              className={`inline-flex min-h-[48px] min-w-[168px] items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-medium transition-opacity hover:opacity-90 ${
                hasWallpaper ? 'bg-white text-neutral-950' : 'text-white'
              }`}
              style={!hasWallpaper ? { backgroundColor: phaseColor } : undefined}
            >
              <Play className="h-4 w-4" strokeWidth={2} />
              <span>Start Session</span>
            </button>
          )}

          {runtime.status === 'running' && (
            <button
              type="button"
              onClick={pauseTimer}
              className={`inline-flex min-h-[48px] min-w-[144px] items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-medium transition-opacity hover:opacity-90 ${
                hasWallpaper ? 'bg-white text-neutral-950' : 'text-white'
              }`}
              style={!hasWallpaper ? { backgroundColor: phaseColor } : undefined}
            >
              <Pause className="h-4 w-4" strokeWidth={2} />
              <span>Pause</span>
            </button>
          )}

          {runtime.status === 'paused' && (
            <button
              type="button"
              onClick={resumeTimer}
              className={`inline-flex min-h-[48px] min-w-[144px] items-center justify-center gap-2 rounded-lg px-6 py-3 text-sm font-medium transition-opacity hover:opacity-90 ${
                hasWallpaper ? 'bg-white text-neutral-950' : 'text-white'
              }`}
              style={!hasWallpaper ? { backgroundColor: phaseColor } : undefined}
            >
              <Play className="h-4 w-4" strokeWidth={2} />
              <span>Resume</span>
            </button>
          )}

          {runtime.status !== 'idle' && !runtime.strictLocked && (
            <button
              type="button"
              onClick={() => resetTimer(false)}
              className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border px-5 py-3 text-sm font-medium transition-colors ${controlBorder}`}
            >
              <RotateCcw className="h-4 w-4" strokeWidth={1.75} />
              <span>Reset</span>
            </button>
          )}

          {runtime.status !== 'idle' && runtime.strictLocked && (
            <button
              type="button"
              onClick={() => setShowEmergencyExit(true)}
              className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border px-5 py-3 text-sm font-medium transition-colors ${controlBorder}`}
            >
              <span>Emergency Exit</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Session History Drawer */}
      {showHistory && (
        <div className="relative z-10 mx-auto w-full max-w-4xl px-4 pb-8 sm:px-8">
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 shadow-md">
            <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Recent Focus Log</h3>
              <button
                type="button"
                onClick={() => setShowHistory(false)}
                className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Close
              </button>
            </div>
            {state.sessions.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                Your completed study sessions and breaks will show up here.
              </p>
            ) : (
              <div className="mt-2 max-h-60 divide-y divide-[var(--border-hairline)] overflow-y-auto">
                {state.sessions.slice(0, 20).map((s) => (
                  <div key={s.id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <span className="font-medium text-[var(--text-primary)]">
                        {s.phase === 'focus' ? 'Focus' : s.phase === 'shortBreak' ? 'Short Break' : 'Long Break'}
                      </span>
                      {s.taskTitle && (
                        <span className="text-[var(--text-secondary)]"> · {s.taskTitle}</span>
                      )}
                      <p className="text-[var(--text-muted)]">{formatShortDate(s.endedAt)}</p>
                    </div>
                    <div className="text-right font-mono-tabular text-[var(--text-secondary)]">
                      {s.durationMinutes}m · {s.status === 'completed' ? 'Completed' : s.status === 'emergency_exit' ? 'Emergency exit' : 'Reset'}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <StrictWarningModal
        open={showStrictWarning}
        onCancel={() => setShowStrictWarning(false)}
        onConfirm={() => {
          setShowStrictWarning(false);
          startTimer(true);
        }}
      />

      <EmergencyExitModal
        open={showEmergencyExit}
        mode={state.settings.emergencyExitMode}
        onCancel={() => setShowEmergencyExit(false)}
        onConfirmExit={() => {
          setShowEmergencyExit(false);
          resetTimer(true);
        }}
      />

      <WallpaperEditorModal
        open={showWallpaperEditor}
        onClose={() => setShowWallpaperEditor(false)}
      />
    </div>
  );
};
