import React, { useMemo, useState } from 'react';
import { Camera, Plus, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CompanionRingStyle, CompanionSize } from '../types';
import { AvatarCropperModal } from './AvatarCropperModal';
import { DefaultMotivationGuySvg, getRingClasses } from './MotivationCompanion';

export const QuotesView: React.FC = () => {
  const {
    state,
    companion,
    addQuotesBulk,
    addSingleQuote,
    deleteQuote,
    clearAllQuotes,
    loadStarterQuotes,
    updateCompanion,
    resetCompanionAvatar,
  } = useApp();

  const [bulkText, setBulkText] = useState('');
  const [stripPrefixes, setStripPrefixes] = useState(true);
  const [bulkStatus, setBulkStatus] = useState<string | null>(null);
  const [singleQuote, setSingleQuote] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [showCropper, setShowCropper] = useState(false);

  const detectedLinesCount = useMemo(() => {
    return bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean).length;
  }, [bulkText]);

  const filteredQuotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.quotes;
    return state.quotes.filter((item) => item.text.toLowerCase().includes(q));
  }, [state.quotes, searchQuery]);

  const handleBulkImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkText.trim()) return;
    const { added, skippedDuplicates } = addQuotesBulk(bulkText, stripPrefixes);
    if (added > 0) {
      setBulkStatus(
        `Added ${added} motivational line${added === 1 ? '' : 's'}${
          skippedDuplicates > 0 ? ` (${skippedDuplicates} duplicate${skippedDuplicates === 1 ? '' : 's'} skipped)` : ''
        }.`
      );
      setBulkText('');
    } else if (skippedDuplicates > 0) {
      setBulkStatus(`All ${skippedDuplicates} lines are already in your collection.`);
    } else {
      setBulkStatus('No valid lines found to add.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
      <div className="border-b border-[var(--border-hairline)] pb-6">
        <p className="text-xs font-semibold text-[var(--tone-quotes)]">Personal Spark Library</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
          Motivational Quotes &amp; Companion
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Paste a whole list of lines below — one quote per line — and customize your draggable round companion. Tapping the figure delivers one quote at a time.
        </p>
      </div>

      {/* Top 2-Column Workspace */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Bulk Line-by-Line Paste Box */}
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xs lg:col-span-7">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Paste Lines in Bulk
            </h2>
            <span className="font-mono-tabular text-xs font-medium text-[var(--tone-quotes)]">
              {detectedLinesCount} line{detectedLinesCount === 1 ? '' : 's'} ready
            </span>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Copy any list of motivational lines and paste it here. Every line becomes an individual quote.
          </p>

          <form onSubmit={handleBulkImport} className="mt-4 space-y-3">
            <textarea
              rows={8}
              value={bulkText}
              onChange={(e) => {
                setBulkText(e.target.value);
                setBulkStatus(null);
              }}
              placeholder={`Paste lines here, one quote per line:\nKeep going even when progress feels slow.\nFocus on the next 25 minutes only.\nSmall daily discipline outlasts sudden intensity.`}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--tone-quotes)] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={stripPrefixes}
                  onChange={(e) => setStripPrefixes(e.target.checked)}
                  className="h-4 w-4 accent-[var(--tone-quotes)]"
                />
                <span>Clean numbering &amp; bullets (1., -, •)</span>
              </label>

              <button
                type="submit"
                disabled={detectedLinesCount === 0}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-xs font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-40"
                style={{ backgroundColor: 'var(--tone-quotes)' }}
              >
                <Plus className="h-4 w-4" />
                <span>Add {detectedLinesCount > 0 ? `${detectedLinesCount} Lines` : 'Lines'}</span>
              </button>
            </div>
          </form>

          {bulkStatus && (
            <p className="mt-3 text-xs font-medium text-[var(--tone-focus)]">{bulkStatus}</p>
          )}

          {/* Quick Single Quote Add */}
          <form
            className="mt-6 flex gap-2 border-t border-[var(--border-hairline)] pt-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (!singleQuote.trim()) return;
              const ok = addSingleQuote(singleQuote);
              setBulkStatus(ok ? 'Quote added.' : 'This quote is already saved.');
              if (ok) setSingleQuote('');
            }}
          >
            <input
              type="text"
              value={singleQuote}
              onChange={(e) => setSingleQuote(e.target.value)}
              placeholder="Or type a single quote..."
              className="min-h-[42px] flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--tone-quotes)] focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[42px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              Add One
            </button>
          </form>
        </section>

        {/* Companion Figure Customization Card */}
        <section className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Floating Figure &amp; Photo
            </h2>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={companion.enabled}
                onChange={(e) => updateCompanion({ enabled: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent-color)]"
              />
              <span>Visible</span>
            </label>
          </div>

          {/* Live Figure Preview */}
          <div className="mt-5 flex items-center gap-5">
            <div
              className={`h-20 w-20 shrink-0 rounded-full ${getRingClasses(companion.ringStyle)}`}
            >
              <div className="h-full w-full overflow-hidden rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                {companion.avatarDataUrl ? (
                  <img
                    src={companion.avatarDataUrl}
                    alt="Companion round cutout"
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <DefaultMotivationGuySvg />
                )}
              </div>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setShowCropper(true)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[var(--accent-color)] px-4 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Insert &amp; Crop Photo</span>
              </button>
              <div className="flex flex-wrap gap-2">
                {companion.avatarDataUrl && (
                  <button
                    type="button"
                    onClick={resetCompanionAvatar}
                    className="text-xs text-[var(--text-secondary)] hover:underline"
                  >
                    Reset to default figure
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Outer Covering Ring Style */}
          <div className="mt-6 space-y-4 border-t border-[var(--border-hairline)] pt-5">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">Round Outer Covering</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'double', label: 'Double Bezel' },
                    { id: 'contrast', label: 'Warm Gold' },
                    { id: 'accent', label: 'Cobalt Ring' },
                    { id: 'slate', label: 'Teal Halo' },
                  ] as { id: CompanionRingStyle; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateCompanion({ ringStyle: item.id })}
                    className={`min-h-[38px] rounded-lg border px-3 text-xs font-medium transition-colors ${
                      companion.ringStyle === item.id
                        ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Figure Size & Quote Order */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-[var(--text-secondary)]">Figure Size</p>
                <div className="mt-2 flex gap-1.5">
                  {(['sm', 'md', 'lg'] as CompanionSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateCompanion({ size: sz })}
                      className={`min-h-[36px] flex-1 rounded-lg border text-xs font-medium uppercase ${
                        companion.size === sz
                          ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs text-[var(--text-secondary)]">Press Order</p>
                <div className="mt-2 flex gap-1.5">
                  {[
                    { id: 'shuffle', label: 'Random' },
                    { id: 'sequential', label: 'In Order' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => updateCompanion({ orderMode: mode.id as 'shuffle' | 'sequential' })}
                      className={`min-h-[36px] flex-1 rounded-lg border px-2 text-xs font-medium ${
                        companion.orderMode === mode.id
                          ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                          : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-[var(--text-muted)]">
                Drag the figure on any page to adjust its position.
              </span>
              <button
                type="button"
                onClick={() => updateCompanion({ xPct: 88, yPct: 78 })}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] shrink-0"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Pos</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Saved Quotes List */}
      <section className="mt-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Saved Quotes ({state.quotes.length})
            </h2>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Press the floating figure anytime to display one quote from this list.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter quotes..."
                className="min-h-[38px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pl-8 pr-3 text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={loadStarterQuotes}
              className="min-h-[38px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Add Starter Pack
            </button>

            {state.quotes.length > 0 && !confirmClear && (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[38px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs font-medium text-red-600 dark:text-red-400"
              >
                Clear All
              </button>
            )}

            {confirmClear && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    clearAllQuotes();
                    setConfirmClear(false);
                  }}
                  className="min-h-[38px] rounded-lg bg-red-600 px-3 text-xs font-medium text-white"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[38px] rounded-lg border border-[var(--border-hairline)] px-3 text-xs"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {filteredQuotes.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--text-muted)]">
            {state.quotes.length === 0
              ? 'No motivational quotes saved yet. Paste your lines above to begin.'
              : 'No quotes match your search.'}
          </p>
        ) : (
          <div className="mt-2 max-h-[420px] divide-y divide-[var(--border-hairline)] overflow-y-auto">
            {filteredQuotes.map((q, index) => (
              <div key={q.id} className="flex items-center justify-between gap-4 py-3">
                <div className="flex min-w-0 items-baseline gap-3">
                  <span className="font-mono-tabular w-7 shrink-0 text-xs text-[var(--text-muted)]">
                    {index + 1}.
                  </span>
                  <p className="text-sm text-[var(--text-primary)]">{q.text}</p>
                </div>
                <button
                  type="button"
                  aria-label="Delete quote"
                  onClick={() => deleteQuote(q.id)}
                  className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <AvatarCropperModal open={showCropper} onClose={() => setShowCropper(false)} />
    </div>
  );
};
