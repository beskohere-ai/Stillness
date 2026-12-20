import React, { useEffect, useRef, useState } from 'react';
import { Camera, MessageSquareQuote, RefreshCw, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CompanionRingStyle, CompanionSize, MotivationQuote } from '../types';
import { AvatarCropperModal } from './AvatarCropperModal';

const SIZE_PX: Record<CompanionSize, number> = {
  sm: 52,
  md: 64,
  lg: 76,
};

export const DefaultMotivationGuySvg: React.FC<{ className?: string }> = ({ className = 'h-full w-full' }) => (
  <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
    <rect width="120" height="120" fill="var(--bg-subtle)" />
    {/* Subtle shoulders & collar */}
    <path
      d="M20 120C22 95 39 83 60 83C81 83 98 95 100 120H20Z"
      fill="var(--accent-color)"
      fillOpacity="0.9"
    />
    <path d="M51 83L60 95L69 83" stroke="var(--accent-contrast)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    {/* Head */}
    <circle cx="60" cy="52" r="24" fill="var(--bg-surface)" stroke="var(--accent-color)" strokeWidth="3" />
    {/* Hair / cap silhouette */}
    <path
      d="M36 48C37 32 49 24 61 24C74 24 84 33 84 47C79 39 70 36 60 36C49 36 41 40 36 48Z"
      fill="var(--accent-color)"
    />
    {/* Minimalist determined eyes & calm smile */}
    <circle cx="51" cy="53" r="2.6" fill="var(--accent-color)" />
    <circle cx="69" cy="53" r="2.6" fill="var(--accent-color)" />
    <path d="M53 63C56.5 66 63.5 66 67 63" stroke="var(--accent-color)" strokeWidth="2.5" strokeLinecap="round" />
  </svg>
);

export function getRingClasses(style: CompanionRingStyle): string {
  switch (style) {
    case 'contrast':
      return 'p-[3px] bg-[var(--bg-surface)] ring-2 ring-[var(--text-primary)] shadow-lg';
    case 'accent':
      return 'p-[3px] bg-[var(--accent-color)] ring-2 ring-[var(--bg-surface)] shadow-lg';
    case 'slate':
      return 'p-[3px] bg-slate-600 ring-2 ring-slate-200 dark:ring-slate-800 shadow-lg';
    case 'double':
    default:
      return 'p-[4px] bg-[var(--bg-surface)] ring-2 ring-[var(--accent-color)] shadow-[0_8px_24px_rgba(0,0,0,0.18)]';
  }
}

export const MotivationCompanion: React.FC = () => {
  const { companion, state, updateCompanion, getNextQuote, setActiveTab } = useApp();
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1200,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [activeQuote, setActiveQuote] = useState<MotivationQuote | null>(null);
  const [bubbleOpen, setBubbleOpen] = useState(false);
  const [showCropper, setShowCropper] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const dragMetaRef = useRef<{
    startX: number;
    startY: number;
    origPxX: number;
    origPxY: number;
    moved: boolean;
  } | null>(null);
  const [livePx, setLivePx] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  if (!companion.enabled) return null;

  const sizePx = SIZE_PX[companion.size];
  const margin = 14;
  const maxX = Math.max(margin, viewport.w - sizePx - margin);
  const maxY = Math.max(margin, viewport.h - sizePx - margin);

  const computedX = Math.max(margin, Math.min(maxX, Math.round((companion.xPct / 100) * (viewport.w - sizePx))));
  const computedY = Math.max(margin, Math.min(maxY, Math.round((companion.yPct / 100) * (viewport.h - sizePx))));

  const posX = livePx ? livePx.x : computedX;
  const posY = livePx ? livePx.y : computedY;

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragMetaRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origPxX: posX,
      origPxY: posY,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const meta = dragMetaRef.current;
    if (!meta) return;
    const dx = e.clientX - meta.startX;
    const dy = e.clientY - meta.startY;
    if (Math.hypot(dx, dy) > 6) {
      meta.moved = true;
    }
    if (meta.moved) {
      const clampedX = Math.max(margin, Math.min(maxX, meta.origPxX + dx));
      const clampedY = Math.max(margin, Math.min(maxY, meta.origPxY + dy));
      setLivePx({ x: clampedX, y: clampedY });
    }
  };

  const handlePointerUp = () => {
    const meta = dragMetaRef.current;
    setIsDragging(false);
    dragMetaRef.current = null;

    if (meta?.moved && livePx) {
      const usableW = Math.max(1, viewport.w - sizePx);
      const usableH = Math.max(1, viewport.h - sizePx);
      updateCompanion({
        xPct: Math.max(0, Math.min(100, (livePx.x / usableW) * 100)),
        yPct: Math.max(0, Math.min(100, (livePx.y / usableH) * 100)),
      });
      setLivePx(null);
      return;
    }

    setLivePx(null);
    // Single press triggers one quote at a time!
    const next = getNextQuote(activeQuote?.id ?? null);
    setActiveQuote(next);
    setBubbleOpen(true);
  };

  // Smart speech bubble placement so it never overflows off-screen
  const placeLeft = posX > viewport.w * 0.55;
  const placeAbove = posY > viewport.h * 0.42;
  const bubbleWidth = Math.min(300, viewport.w - 32);
  const bubbleX = placeLeft
    ? Math.max(16, posX + sizePx - bubbleWidth)
    : Math.min(viewport.w - bubbleWidth - 16, posX);
  const bubbleY = placeAbove ? Math.max(16, posY - 12) : Math.min(viewport.h - 200, posY + sizePx + 12);

  return (
    <>
      {/* Press-triggered Quote Bubble (only rendered when pressed) */}
      {bubbleOpen && (
        <div
          role="dialog"
          aria-label="Motivational quote"
          style={{
            left: `${bubbleX}px`,
            ...(placeAbove ? { bottom: `${viewport.h - bubbleY}px` } : { top: `${bubbleY}px` }),
            width: `${bubbleWidth}px`,
          }}
          className="fixed z-50 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-xl"
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-semibold tracking-tight text-[var(--tone-quotes)]">
              Daily Spark
            </span>
            <button
              type="button"
              aria-label="Close quote"
              onClick={() => setBubbleOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeQuote ? (
            <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--text-primary)]">
              &ldquo;{activeQuote.text}&rdquo;
            </p>
          ) : (
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              Your quote list is empty. Paste your favourite lines on the Quotes page to see them here.
            </p>
          )}

          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowCropper(true)}
                title="Change figure photo"
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <Camera className="h-3 w-3" />
                <span>Photo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setBubbleOpen(false);
                  setActiveTab('quotes');
                }}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <MessageSquareQuote className="h-3 w-3" />
                <span>Quotes ({state.quotes.length})</span>
              </button>
            </div>

            {state.quotes.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveQuote(getNextQuote(activeQuote?.id ?? null))}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-[var(--accent-color)] px-2.5 text-[11px] font-medium text-[var(--accent-contrast)] hover:opacity-90"
              >
                <RefreshCw className="h-3 w-3" />
                <span>Next</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Draggable Round Motivation Figure with Distinct Outer Covering */}
      <button
        type="button"
        aria-label="Motivation companion — drag to reposition, tap for a motivational quote"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        style={{
          left: `${posX}px`,
          top: `${posY}px`,
          width: `${sizePx}px`,
          height: `${sizePx}px`,
        }}
        className={`fixed z-40 rounded-full select-none touch-none transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-color)] focus-visible:ring-offset-2 ${
          isDragging ? 'scale-105 cursor-grabbing' : 'cursor-grab hover:scale-[1.03]'
        } ${getRingClasses(companion.ringStyle)}`}
      >
        <div className="h-full w-full overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {companion.avatarDataUrl ? (
            <img
              src={companion.avatarDataUrl}
              alt="Motivation figure"
              draggable={false}
              className="pointer-events-none h-full w-full rounded-full object-cover"
            />
          ) : (
            <DefaultMotivationGuySvg />
          )}
        </div>
      </button>

      <AvatarCropperModal open={showCropper} onClose={() => setShowCropper(false)} />
    </>
  );
};
