import React, { useRef, useState } from 'react';
import { Bell, Download, FileDown, FileUp, Image as ImageIcon, Smartphone, Trash2, Volume2 } from 'lucide-react';
import { generateAndroidKotlinProjectZip } from '../android/kotlinProjectBundle';
import { useApp } from '../context/AppContext';
import type { AccentColor, EmergencyExitMode, SoundProfile, ThemeMode } from '../types';
import { playCompletionSound, requestNotificationPermission } from '../utils/audioAndNotify';
import { PWAInstallButton } from './PWAInstallButton';
import { WallpaperEditorModal } from './WallpaperEditorModal';

export const SettingsView: React.FC = () => {
  const {
    state,
    updateSettings,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useApp();

  const [showWallpaperModal, setShowWallpaperModal] = useState(false);
  const [notifStatus, setNotifStatus] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const importRef = useRef<HTMLInputElement | null>(null);

  const accents: { id: AccentColor; label: string; swatch: string }[] = [
    { id: 'indigo', label: 'Cobalt Indigo', swatch: '#3451d1' },
    { id: 'sage', label: 'Emerald Teal', swatch: '#0f766e' },
    { id: 'slate', label: 'Ocean Blue', swatch: '#1d4ed8' },
    { id: 'stone', label: 'Warm Amber', swatch: '#b45309' },
    { id: 'charcoal', label: 'Deep Graphite', swatch: '#27303f' },
  ];

  const handleExportJson = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stillness-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupMessage('Backup exported locally.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = importBackupJson(String(reader.result));
      setBackupMessage(res.ok ? 'Backup restored successfully.' : res.error ?? 'Import failed.');
    };
    reader.readAsText(file);
  };

  const handleDownloadAndroidSource = async () => {
    setDownloadingZip(true);
    try {
      const blob = await generateAndroidKotlinProjectZip();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Stillness-Android-Kotlin-Compose.zip';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 sm:py-10">
      <div className="border-b border-[var(--border-hairline)] pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">Settings</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          All preferences, statistics, and images remain stored locally on your device.
        </p>
      </div>

      <div className="divide-y divide-[var(--border-hairline)]">
        {/* Mobile Offline Installation & Developer Source */}
        <section className="py-8">
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[var(--accent-color)]" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Install on Your Phone (Offline App)
            </h2>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
            To use Stillness on your phone right now with no internet required, install it directly as an offline home-screen app below (no ZIP extraction or APK needed).
          </p>

          <div className="mt-4">
            <PWAInstallButton variant="full" />
          </div>

          <div className="mt-6 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--tone-shield)]">
              Build an Installable Android APK via GitHub Actions
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              This repository includes <span className="font-mono-tabular">.github/workflows/build-apk.yml</span> and <span className="font-mono-tabular">capacitor.config.json</span>. After syncing your changes to GitHub, open your repository&apos;s <strong>Actions</strong> tab, run <strong>Build Stillness Android APK</strong>, and download the <span className="font-mono-tabular">stillness-android-apk</span> artifact containing <span className="font-mono-tabular">app-debug.apk</span>. Unzip it once on your phone and tap the <span className="font-mono-tabular">.apk</span> file to install the full offline Stillness app. (Note: OS-level blocking of other apps still requires the native Kotlin permissions below.)
            </p>
          </div>

          <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5">
            <p className="text-xs font-semibold text-[var(--tone-streak)]">
              Native Kotlin Source Code (.zip) — Not a prebuilt .apk
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              This optional download contains the standalone Kotlin + Jetpack Compose starter template (<span className="font-mono-tabular">Stillness-Android-Kotlin-Compose.zip</span>) with Android <span className="font-mono-tabular">AccessibilityService</span> and <span className="font-mono-tabular">UsageStatsManager</span> boilerplate for developers compiling native OS-level app blocking in Android Studio.
            </p>
            <button
              type="button"
              disabled={downloadingZip}
              onClick={() => void handleDownloadAndroidSource()}
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-50"
            >
              <Download className="h-4 w-4" strokeWidth={1.75} />
              <span>{downloadingZip ? 'Packaging Kotlin Source...' : 'Download Kotlin Source Code (.zip)'}</span>
            </button>
          </div>
        </section>

        {/* Appearance */}
        <section className="py-8">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Appearance</h2>
          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">Theme</p>
              <div className="mt-2 flex gap-2">
                {(['light', 'dark', 'system'] as ThemeMode[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => updateSettings({ theme: t })}
                    className={`min-h-[40px] flex-1 rounded-md border px-3 text-xs font-medium capitalize transition-colors ${
                      state.settings.theme === t
                        ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)]">Accent Theme</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {accents.map((acc) => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => updateSettings({ accentColor: acc.id })}
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-md border px-3 text-xs font-medium transition-colors ${
                      state.settings.accentColor === acc.id
                        ? 'border-[var(--accent-color)] bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: acc.swatch }} />
                    <span>{acc.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Timer Settings */}
        <section className="py-8">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Focus Timer</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <label className="block text-xs text-[var(--text-secondary)]">
              Focus (min)
              <input
                type="number"
                min={1}
                max={180}
                value={state.settings.focusDuration}
                onChange={(e) =>
                  updateSettings({ focusDuration: Math.max(1, parseInt(e.target.value, 10) || 25) })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </label>
            <label className="block text-xs text-[var(--text-secondary)]">
              Short Break (min)
              <input
                type="number"
                min={1}
                max={60}
                value={state.settings.shortBreakDuration}
                onChange={(e) =>
                  updateSettings({ shortBreakDuration: Math.max(1, parseInt(e.target.value, 10) || 5) })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </label>
            <label className="block text-xs text-[var(--text-secondary)]">
              Long Break (min)
              <input
                type="number"
                min={1}
                max={90}
                value={state.settings.longBreakDuration}
                onChange={(e) =>
                  updateSettings({ longBreakDuration: Math.max(1, parseInt(e.target.value, 10) || 15) })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </label>
            <label className="block text-xs text-[var(--text-secondary)]">
              Sessions / Long Break
              <input
                type="number"
                min={1}
                max={12}
                value={state.settings.sessionsBeforeLongBreak}
                onChange={(e) =>
                  updateSettings({ sessionsBeforeLongBreak: Math.max(1, parseInt(e.target.value, 10) || 4) })
                }
                className="mt-1.5 min-h-[42px] w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap gap-6">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={state.settings.tickIndicator}
                onChange={(e) => updateSettings({ tickIndicator: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent-color)]"
              />
              <span>Subtle progress bar</span>
            </label>
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={state.settings.autoStartBreak}
                onChange={(e) => updateSettings({ autoStartBreak: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent-color)]"
              />
              <span>Auto-start breaks</span>
            </label>
          </div>
        </section>

        {/* Sounds, Wallpaper & Notifications */}
        <section className="py-8">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Sounds, Wallpaper & Notifications
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">Completion Sound</p>
              <div className="mt-2 flex items-center gap-2">
                <select
                  aria-label="Completion sound"
                  value={state.settings.completionSound}
                  onChange={(e) => updateSettings({ completionSound: e.target.value as SoundProfile })}
                  className="min-h-[42px] flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
                >
                  <option value="bell">Soft Bell</option>
                  <option value="bowl">Singing Bowl</option>
                  <option value="click">Gentle Click</option>
                  <option value="none">Silent</option>
                </select>
                <button
                  type="button"
                  onClick={() => playCompletionSound(state.settings.completionSound)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)]"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Test</span>
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs text-[var(--text-secondary)]">Timer Wallpaper</p>
              <button
                type="button"
                onClick={() => setShowWallpaperModal(true)}
                className="mt-2 inline-flex min-h-[42px] items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              >
                <ImageIcon className="h-4 w-4" strokeWidth={1.75} />
                <span>Configure Custom JPG / JPEG Wallpaper</span>
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={state.settings.notificationsEnabled}
                onChange={(e) => updateSettings({ notificationsEnabled: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent-color)]"
              />
              <span>Session completion notifications (current permission: {notifStatus})</span>
            </label>

            <button
              type="button"
              onClick={async () => {
                const res = await requestNotificationPermission();
                setNotifStatus(res);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3.5 text-xs font-medium text-[var(--text-primary)]"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Request Permission</span>
            </button>
          </div>
        </section>

        {/* Strict Mode & Blocker Settings */}
        <section className="py-8">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Strict Mode & Emergency Exit
          </h2>
          <div className="mt-4 space-y-4">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2.5 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={state.settings.strictModeDefault}
                onChange={(e) => updateSettings({ strictModeDefault: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent-color)]"
              />
              <span>Default to Strict Mode when starting focus from Dashboard</span>
            </label>

            <div>
              <p className="text-xs text-[var(--text-secondary)]">Emergency Exit Method</p>
              <div className="mt-2 flex gap-3">
                {[
                  { id: 'hold30', label: 'Deliberate Press & Hold' },
                  { id: 'challenge', label: 'Arithmetic Verification' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => updateSettings({ emergencyExitMode: m.id as EmergencyExitMode })}
                    className={`min-h-[42px] rounded-md border px-4 text-xs font-medium ${
                      state.settings.emergencyExitMode === m.id
                        ? 'border-[var(--accent-color)] bg-[var(--accent-color)] text-[var(--accent-contrast)]'
                        : 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Data Backup & Reset */}
        <section className="py-8">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Local Data Backup & Reset
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <FileDown className="h-4 w-4" strokeWidth={1.75} />
              <span>Export Backup (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => importRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <FileUp className="h-4 w-4" strokeWidth={1.75} />
              <span>Restore Backup</span>
            </button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              className="hidden"
            />

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-[var(--border-hairline)] px-4 text-sm font-medium text-red-600 dark:text-red-400"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Reset Application Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await resetAllData();
                    setConfirmReset(false);
                    setBackupMessage('All local data has been reset.');
                  }}
                  className="min-h-[44px] rounded-md bg-red-600 px-4 text-xs font-medium text-white"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] rounded-md border border-[var(--border-hairline)] px-3 text-xs"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
          {backupMessage && (
            <p className="mt-3 text-xs text-[var(--text-secondary)]">{backupMessage}</p>
          )}
        </section>
      </div>

      <WallpaperEditorModal
        open={showWallpaperModal}
        onClose={() => setShowWallpaperModal(false)}
      />
    </div>
  );
};
