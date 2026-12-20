import React, { useEffect, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [inIframe, setInIframe] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    try {
      setInIframe(window.self !== window.top);
    } catch {
      setInIframe(true);
    }
  }, []);

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2500);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  if (isInstalled) {
    if (variant === 'full') {
      return (
        <p className="text-sm font-medium text-[var(--tone-focus)]">
          Installed on this device as a standalone offline application.
        </p>
      );
    }
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-color)] px-4 py-2 text-sm font-medium text-[var(--accent-contrast)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
      >
        <Download className="h-4 w-4" strokeWidth={1.75} />
        <span>Install Offline App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" strokeWidth={1.75} />
          <span>Install on iOS</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-sm rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6">
              <h3 className="text-base font-semibold text-[var(--text-primary)]">Install on iPhone or iPad</h3>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                1. Open Stillness directly in Safari (not inside an embedded preview).
                <br />
                2. Tap the Share button in the Safari toolbar.
                <br />
                3. Scroll down and select Add to Home Screen.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 min-h-[44px] w-full rounded-lg bg-[var(--accent-color)] py-2 text-sm font-medium text-[var(--accent-contrast)]"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  if (variant === 'full') {
    return (
      <div className="space-y-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          {inIframe
            ? 'You are viewing Stillness inside a preview frame, where browsers hide the 1-tap Install button. Copy the direct app address below, paste it into Chrome on Android (or Safari on iOS), then tap Browser Menu → Install app / Add to Home screen for full offline access.'
            : 'Open Chrome menu (⋮) → Install app (or Add to Home screen) to save Stillness onto your phone home screen for 100% offline use — no APK or ZIP extraction required.'}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="font-mono-tabular flex-1 truncate rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]">
            {typeof window !== 'undefined' ? window.location.origin : ''}
          </code>
          <button
            type="button"
            onClick={() => void handleCopyUrl()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] shrink-0"
          >
            {copiedUrl ? <Check className="h-3.5 w-3.5 text-[var(--tone-focus)]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedUrl ? 'Copied' : 'Copy Link'}</span>
          </button>
        </div>
      </div>
    );
  }

  return null;
};
