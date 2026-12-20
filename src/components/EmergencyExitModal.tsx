import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Lock } from 'lucide-react';
import type { EmergencyExitMode } from '../types';

interface StrictWarningModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const StrictWarningModal: React.FC<StrictWarningModalProps> = ({ open, onCancel, onConfirm }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
          <Lock className="h-5 w-5" strokeWidth={1.75} />
          <h3 className="text-base font-semibold">Enable Strict Mode</h3>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
          Once started, this focus session cannot be cancelled normally. Selected distracting apps and websites remain locked even if you pause or close and reopen the application.
        </p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
          For urgent situations, a deliberate Emergency Exit remains available.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-md border border-[var(--border-hairline)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] rounded-md bg-[var(--accent-color)] px-5 py-2 text-sm font-medium text-[var(--accent-contrast)]"
          >
            Start Locked Session
          </button>
        </div>
      </div>
    </div>
  );
};

interface EmergencyExitModalProps {
  open: boolean;
  mode: EmergencyExitMode;
  onCancel: () => void;
  onConfirmExit: () => void;
}

export const EmergencyExitModal: React.FC<EmergencyExitModalProps> = ({
  open,
  mode,
  onCancel,
  onConfirmExit,
}) => {
  const [holdProgress, setHoldProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const intervalRef = useRef<number | null>(null);

  const challenge = useMemo(() => {
    const a = 27 + Math.floor(Math.random() * 40);
    const b = 14 + Math.floor(Math.random() * 25);
    const c = 8 + Math.floor(Math.random() * 15);
    return { text: `${a} × ${b} + ${c}`, expected: a * b + c };
  }, [open]);

  useEffect(() => {
    if (!open) {
      setHoldProgress(0);
      setHolding(false);
      setAnswer('');
      setError('');
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    }
  }, [open]);

  useEffect(() => {
    if (!holding) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      setHoldProgress(0);
      return;
    }
    const start = Date.now();
    const duration = 10000; // 10 seconds deliberate hold (kept reliable and humane while preventing accidental taps)
    intervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.min(100, (elapsed / duration) * 100);
      setHoldProgress(pct);
      if (pct >= 100) {
        if (intervalRef.current) window.clearInterval(intervalRef.current);
        setHolding(false);
        onConfirmExit();
      }
    }, 50);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [holding, onConfirmExit]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
        <div className="flex items-center gap-2.5 text-[var(--text-primary)]">
          <AlertTriangle className="h-5 w-5" strokeWidth={1.75} />
          <h3 className="text-base font-semibold">Emergency Exit</h3>
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Strict Mode is active. Complete the verification below only if you genuinely need to end this session early.
        </p>

        {mode === 'hold30' ? (
          <div className="mt-5">
            <button
              type="button"
              onPointerDown={() => setHolding(true)}
              onPointerUp={() => setHolding(false)}
              onPointerLeave={() => setHolding(false)}
              onPointerCancel={() => setHolding(false)}
              className="relative min-h-[52px] w-full overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-sm font-medium text-[var(--text-primary)] select-none"
            >
              <div
                className="absolute inset-y-0 left-0 bg-[var(--accent-color)]/20 transition-none"
                style={{ width: `${holdProgress}%` }}
              />
              <span className="relative z-10">
                {holding ? `Keep holding (${Math.ceil((100 - holdProgress) / 10)}s)...` : 'Press and hold for 10 seconds to exit'}
              </span>
            </button>
          </div>
        ) : (
          <form
            className="mt-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (parseInt(answer.trim(), 10) === challenge.expected) {
                onConfirmExit();
              } else {
                setError('Incorrect answer. Please verify your calculation.');
              }
            }}
          >
            <p className="text-sm text-[var(--text-primary)]">
              Solve: <span className="font-mono-tabular font-semibold">{challenge.text}</span>
            </p>
            <input
              type="number"
              inputMode="numeric"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                setError('');
              }}
              placeholder="Enter result"
              className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-color)]"
            />
            {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
            <button
              type="submit"
              className="min-h-[44px] w-full rounded-md bg-[var(--accent-color)] py-2 text-sm font-medium text-[var(--accent-contrast)]"
            >
              Confirm Emergency Exit
            </button>
          </form>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] rounded-md border border-[var(--border-hairline)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
          >
            Return to Focus
          </button>
        </div>
      </div>
    </div>
  );
};
