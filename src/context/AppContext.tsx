import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearAllLocalData,
  loadAppState,
  loadCompanionAvatar,
  loadThemeCacheSync,
  loadTimerRuntimeSync,
  loadWallpaper,
  saveAppState,
  saveCompanionAvatar,
  saveThemeCacheSync,
  saveTimerRuntimeSync,
  saveWallpaper,
} from '../storage/indexedDb';
import type {
  AchievementRecord,
  AppPersistedState,
  AppSettings,
  BlockedApp,
  BlockedWebsite,
  BlockingSchedule,
  CompanionConfig,
  DailyUsageDay,
  FocusSessionRecord,
  LauncherApp,
  MotivationQuote,
  NavTab,
  ScreenTimeAppEntry,
  StudyChannel,
  StudyLink,
  TaskItem,
  TimerPhase,
  TimerRuntimeState,
  WallpaperConfig,
} from '../types';
import { playCompletionSound, sendLocalNotification } from '../utils/audioAndNotify';

export function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getRecentDateKey(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DEFAULT_SETTINGS: AppSettings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  sessionsBeforeLongBreak: 4,
  tickIndicator: true,
  completionSound: 'bell',
  autoStartBreak: false,
  notificationsEnabled: true,
  theme: 'system',
  accentColor: 'indigo',
  strictModeDefault: false,
  emergencyExitMode: 'hold30',
  dailyFocusTargetMinutes: 120,
  weeklySessionTarget: 20,
  minimalModeEnabled: false,
};

const DEFAULT_WALLPAPER: WallpaperConfig = {
  imageDataUrl: null,
  offsetX: 0,
  offsetY: 0,
  zoom: 1,
  brightness: 75,
  overlayOpacity: 45,
};

const DEFAULT_BLOCKED_APPS: BlockedApp[] = [
  { id: 'app-ig', name: 'Instagram', packageName: 'com.instagram.android', category: 'Social', blockedDuringFocus: true, dailyLimitMinutes: 20 },
  { id: 'app-tt', name: 'TikTok', packageName: 'com.zhiliaoapp.musically', category: 'Short Video', blockedDuringFocus: true, dailyLimitMinutes: 15 },
  { id: 'app-yt', name: 'YouTube', packageName: 'com.google.android.youtube', category: 'Video', blockedDuringFocus: true, dailyLimitMinutes: 30 },
  { id: 'app-x', name: 'X (Twitter)', packageName: 'com.twitter.android', category: 'Social', blockedDuringFocus: true, dailyLimitMinutes: 15 },
  { id: 'app-rd', name: 'Reddit', packageName: 'com.reddit.frontpage', category: 'Forums', blockedDuringFocus: true, dailyLimitMinutes: 20 },
  { id: 'app-sc', name: 'Snapchat', packageName: 'com.snapchat.android', category: 'Social', blockedDuringFocus: false, dailyLimitMinutes: 15 },
];

const DEFAULT_SCHEDULES: BlockingSchedule[] = [
  { id: 'sch-morning', label: 'Morning Study Block', startTime: '08:30', endTime: '12:00', days: [1, 2, 3, 4, 5], enabled: false },
  { id: 'sch-evening', label: 'Evening Review', startTime: '19:00', endTime: '22:00', days: [0, 1, 2, 3, 4, 5, 6], enabled: false },
];

const DEFAULT_WEBSITES: BlockedWebsite[] = [
  { id: 'web-1', domain: 'youtube.com', enabled: true, addedAt: Date.now() },
  { id: 'web-2', domain: 'reddit.com', enabled: true, addedAt: Date.now() },
  { id: 'web-3', domain: 'instagram.com', enabled: true, addedAt: Date.now() },
  { id: 'web-4', domain: 'x.com', enabled: true, addedAt: Date.now() },
];

const DEFAULT_CHANNELS: StudyChannel[] = [
  { id: 'ch-1', name: '3Blue1Brown', topic: 'Mathematics & Linear Algebra', url: 'https://www.youtube.com/@3blue1brown', notes: 'Visual intuition for calculus and neural nets' },
  { id: 'ch-2', name: 'MIT OpenCourseWare', topic: 'Computer Science & Physics', url: 'https://ocw.mit.edu', notes: 'Full university lecture series without distractions' },
  { id: 'ch-3', name: 'CrashCourse', topic: 'History & Biology', url: 'https://www.youtube.com/@crashcourse', notes: 'Structured review modules' },
];

const DEFAULT_STUDY_LINKS: StudyLink[] = [
  { id: 'sl-1', title: 'MIT 18.06 Linear Algebra Lectures', category: 'Mathematics', url: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/', kind: 'lecture', addedAt: Date.now() },
  { id: 'sl-2', title: 'Paul Graham — How to Do Great Work', category: 'Reading', url: 'https://paulgraham.com/greatwork.html', kind: 'article', addedAt: Date.now() },
];

const DEFAULT_LAUNCHER_APPS: LauncherApp[] = [
  { id: 'la-1', name: 'Phone', actionType: 'utility', target: 'tel:', enabled: true },
  { id: 'la-2', name: 'Messages', actionType: 'utility', target: 'sms:', enabled: true },
  { id: 'la-3', name: 'Study Library', actionType: 'internal', target: 'study-library', enabled: true },
  { id: 'la-4', name: 'Daily Tasks', actionType: 'internal', target: 'tasks', enabled: true },
  { id: 'la-5', name: 'Notes', actionType: 'internal', target: 'tasks', enabled: false },
  { id: 'la-6', name: 'Statistics', actionType: 'internal', target: 'wellbeing', enabled: true },
];

const DEFAULT_ACHIEVEMENTS: AchievementRecord[] = [
  { id: 'ach-first', title: 'First Session', description: 'Complete your first uninterrupted focus session.', unlockedAt: null },
  { id: 'ach-five-hours', title: 'Five Hours Deep', description: 'Accumulate 5 hours of total local focus time.', unlockedAt: null },
  { id: 'ach-ten-sessions', title: 'Ten Sessions', description: 'Complete 10 focus sessions.', unlockedAt: null },
  { id: 'ach-streak-3', title: 'Three-Day Consistency', description: 'Meet your daily focus target 3 days in a row.', unlockedAt: null },
  { id: 'ach-streak-7', title: 'Seven-Day Discipline', description: 'Meet your daily focus target 7 days in a row.', unlockedAt: null },
  { id: 'ach-tasks-10', title: 'Task Finisher', description: 'Complete 10 tasks in your daily task manager.', unlockedAt: null },
  { id: 'ach-strict', title: 'Unbroken Lock', description: 'Complete a session with Strict Mode active.', unlockedAt: null },
];

const DEFAULT_SCREEN_TIME_APPS: ScreenTimeAppEntry[] = [
  { id: 'st-1', appName: 'Stillness (This App)', packageName: 'app.stillness.focus', minutesToday: 0, opensToday: 1, isRecreational: false },
  { id: 'st-2', appName: 'Instagram', packageName: 'com.instagram.android', minutesToday: 0, opensToday: 0, isRecreational: true },
  { id: 'st-3', appName: 'YouTube', packageName: 'com.google.android.youtube', minutesToday: 0, opensToday: 0, isRecreational: true },
  { id: 'st-4', appName: 'Browser', packageName: 'com.android.chrome', minutesToday: 0, opensToday: 0, isRecreational: true },
];

const DEFAULT_COMPANION_SETTINGS: Omit<CompanionConfig, 'avatarDataUrl'> = {
  enabled: true,
  xPct: 88,
  yPct: 78,
  size: 'md',
  ringStyle: 'double',
  orderMode: 'shuffle',
};

const STARTER_QUOTES: string[] = [
  'Discipline is choosing between what you want now and what you want most.',
  'Start small, eliminate noise, and let minutes compound into mastery.',
  'You do not rise to the level of your goals. You fall to the level of your systems.',
  'One uninterrupted hour beats four hours of half-attention.',
  'Do the hard work first while your mind is quiet and unhurried.',
  'Consistency in ordinary moments builds extraordinary capability.',
  'Close the extra tabs. Finish the single task in front of you.',
  'Protect your attention; it is the raw material of everything you learn.',
  'Action cures anxiety. Begin with five honest minutes.',
  'Stay patient with the process and strict with your distractions.',
];

function buildStarterQuotes(): MotivationQuote[] {
  const now = Date.now();
  return STARTER_QUOTES.map((text, i) => ({
    id: `q-starter-${i + 1}`,
    text,
    addedAt: now - (STARTER_QUOTES.length - i) * 1000,
  }));
}

function createInitialPersistedState(): AppPersistedState {
  return {
    settings: DEFAULT_SETTINGS,
    sessions: [],
    tasks: [
      {
        id: 'task-welcome',
        title: 'Complete one 25-minute deep study block',
        category: 'Study',
        priority: 'high',
        deadline: getTodayKey(),
        completed: false,
        completedAt: null,
        createdAt: Date.now(),
        focusedMinutes: 0,
      },
    ],
    blockedApps: DEFAULT_BLOCKED_APPS,
    schedules: DEFAULT_SCHEDULES,
    websites: DEFAULT_WEBSITES,
    studyChannels: DEFAULT_CHANNELS,
    studyLinks: DEFAULT_STUDY_LINKS,
    screenTimeApps: DEFAULT_SCREEN_TIME_APPS,
    dailyUsage: [{ date: getTodayKey(), focusMinutes: 0, recreationalMinutes: 0, screenMinutes: 0, sessionsCompleted: 0 }],
    launcherApps: DEFAULT_LAUNCHER_APPS,
    achievements: DEFAULT_ACHIEVEMENTS,
    quotes: buildStarterQuotes(),
    companionSettings: DEFAULT_COMPANION_SETTINGS,
  };
}

function getPhaseDurationMs(phase: TimerPhase, settings: AppSettings): number {
  const mins =
    phase === 'focus'
      ? settings.focusDuration
      : phase === 'shortBreak'
      ? settings.shortBreakDuration
      : settings.longBreakDuration;
  return Math.max(1, mins) * 60 * 1000;
}

function createInitialRuntime(settings: AppSettings): TimerRuntimeState {
  const dur = getPhaseDurationMs('focus', settings);
  return {
    phase: 'focus',
    status: 'idle',
    targetEndAt: null,
    remainingMs: dur,
    totalDurationMs: dur,
    completedInCycle: 0,
    strictLocked: false,
    linkedTaskId: null,
    startedAt: null,
  };
}

interface AppContextValue {
  hydrated: boolean;
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  state: AppPersistedState;
  wallpaper: WallpaperConfig;
  runtime: TimerRuntimeState;
  completionNotice: string | null;
  dismissCompletionNotice: () => void;
  // Timer controls
  startTimer: (strict?: boolean, taskId?: string | null) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: (asEmergencyExit?: boolean) => void;
  selectPhase: (phase: TimerPhase) => void;
  setLinkedTask: (taskId: string | null) => void;
  // Tasks
  addTask: (task: Omit<TaskItem, 'id' | 'completed' | 'completedAt' | 'createdAt' | 'focusedMinutes'>) => void;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  // Blocker & websites
  addBlockedApp: (name: string, packageName: string, category: string, dailyLimitMinutes: number) => void;
  toggleBlockedApp: (id: string) => void;
  updateBlockedAppLimit: (id: string, dailyLimitMinutes: number) => void;
  removeBlockedApp: (id: string) => void;
  addSchedule: (schedule: Omit<BlockingSchedule, 'id'>) => void;
  updateSchedule: (id: string, patch: Partial<BlockingSchedule>) => void;
  toggleSchedule: (id: string) => void;
  removeSchedule: (id: string) => void;
  addWebsite: (domain: string) => void;
  toggleWebsite: (id: string) => void;
  removeWebsite: (id: string) => void;
  // Study library
  addStudyChannel: (ch: Omit<StudyChannel, 'id'>) => void;
  removeStudyChannel: (id: string) => void;
  addStudyLink: (link: Omit<StudyLink, 'id' | 'addedAt'>) => void;
  removeStudyLink: (id: string) => void;
  // Screen time
  upsertScreenTimeApp: (entry: Omit<ScreenTimeAppEntry, 'id'> & { id?: string }) => void;
  removeScreenTimeApp: (id: string) => void;
  loadSampleScreenTimeWeek: () => void;
  clearScreenTimeLogs: () => void;
  // Launcher
  toggleLauncherApp: (id: string) => void;
  addLauncherApp: (name: string, target: string) => void;
  // Wallpaper & Settings
  updateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  resetWallpaper: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  exportBackupJson: () => string;
  importBackupJson: (jsonText: string) => { ok: boolean; error?: string };
  resetAllData: () => Promise<void>;
  // Motivation companion & quotes
  companion: CompanionConfig;
  addQuotesBulk: (rawText: string, stripPrefixes: boolean) => { added: number; skippedDuplicates: number };
  addSingleQuote: (text: string) => boolean;
  deleteQuote: (id: string) => void;
  clearAllQuotes: () => void;
  loadStarterQuotes: () => void;
  updateCompanion: (patch: Partial<CompanionConfig>) => void;
  resetCompanionAvatar: () => void;
  getNextQuote: (currentQuoteId?: string | null) => MotivationQuote | null;
  // Computed helpers
  isBlockerCurrentlyActive: boolean;
  todayStats: {
    focusMinutes: number;
    sessionsCompleted: number;
    screenTimeMinutes: number;
    recreationalMinutes: number;
  };
  streakStats: {
    currentStreak: number;
    longestStreak: number;
    totalFocusMinutes: number;
    totalCompletedSessions: number;
    completedTasksCount: number;
  };
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [state, setState] = useState<AppPersistedState>(() => createInitialPersistedState());
  const [wallpaper, setWallpaper] = useState<WallpaperConfig>(DEFAULT_WALLPAPER);
  const [companionAvatar, setCompanionAvatar] = useState<string | null>(null);
  const sequentialIdxRef = useRef<number>(0);
  const [runtime, setRuntime] = useState<TimerRuntimeState>(() => {
    const saved = loadTimerRuntimeSync();
    return saved ?? createInitialRuntime(DEFAULT_SETTINGS);
  });
  const [completionNotice, setCompletionNotice] = useState<string | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  // Apply theme immediately from sync cache to avoid flicker
  useEffect(() => {
    const cached = loadThemeCacheSync();
    const theme = hydrated ? state.settings.theme : cached?.theme ?? state.settings.theme;
    const accent = hydrated ? state.settings.accentColor : cached?.accent ?? state.settings.accentColor;

    const root = document.documentElement;
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const shouldDark = theme === 'dark' || (theme === 'system' && prefersDark);
    root.classList.toggle('dark', shouldDark);
    root.setAttribute('data-accent', accent);
  }, [hydrated, state.settings.theme, state.settings.accentColor]);

  // Listen to OS theme changes when set to system
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (state.settings.theme === 'system') {
        document.documentElement.classList.toggle('dark', mq.matches);
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [state.settings.theme]);

  // Hydrate from IndexedDB once on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [loadedState, loadedWallpaper, loadedAvatar] = await Promise.all([
        loadAppState(),
        loadWallpaper(),
        loadCompanionAvatar(),
      ]);
      if (!mounted) return;

      const base = createInitialPersistedState();
      const merged: AppPersistedState = loadedState
        ? {
            ...base,
            ...loadedState,
            settings: { ...base.settings, ...(loadedState.settings ?? {}) },
            achievements: loadedState.achievements?.length ? loadedState.achievements : base.achievements,
            quotes: loadedState.quotes ?? base.quotes,
            companionSettings: { ...base.companionSettings, ...(loadedState.companionSettings ?? {}) },
          }
        : base;

      setState(merged);
      saveThemeCacheSync(merged.settings.theme, merged.settings.accentColor);

      if (loadedWallpaper) {
        setWallpaper(loadedWallpaper);
      }
      if (loadedAvatar) {
        setCompanionAvatar(loadedAvatar);
      }

      const savedRuntime = loadTimerRuntimeSync();
      if (savedRuntime) {
        setRuntime(savedRuntime);
      } else {
        setRuntime(createInitialRuntime(merged.settings));
      }
      setHydrated(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Persist app state when changed after hydration
  useEffect(() => {
    if (!hydrated) return;
    saveAppState(state);
    saveThemeCacheSync(state.settings.theme, state.settings.accentColor);
  }, [hydrated, state]);

  // Persist timer runtime synchronously on every change
  useEffect(() => {
    saveTimerRuntimeSync(runtime);
  }, [runtime]);

  // Track real in-app time every minute toward Stillness usage
  useEffect(() => {
    if (!hydrated) return;
    const id = window.setInterval(() => {
      setState((prev) => ({
        ...prev,
        screenTimeApps: prev.screenTimeApps.map((app) =>
          app.id === 'st-1' ? { ...app, minutesToday: app.minutesToday + 1 } : app
        ),
      }));
    }, 60000);
    return () => window.clearInterval(id);
  }, [hydrated]);

  // Evaluate achievements whenever sessions or tasks change
  const evaluateAchievements = useCallback((nextState: AppPersistedState): AchievementRecord[] => {
    const completedSessions = nextState.sessions.filter((s) => s.phase === 'focus' && s.status === 'completed');
    const totalFocusMins = completedSessions.reduce((acc, s) => acc + s.durationMinutes, 0);
    const completedTasks = nextState.tasks.filter((t) => t.completed).length;
    const hasStrictCompleted = completedSessions.some((s) => s.strictMode);

    // Compute longest streak from dailyUsage
    const target = nextState.settings.dailyFocusTargetMinutes;
    const map = new Map<string, number>();
    nextState.dailyUsage.forEach((d) => map.set(d.date, d.focusMinutes));
    let longest = 0;
    let running = 0;
    for (let i = 60; i >= 0; i--) {
      const k = getRecentDateKey(i);
      if ((map.get(k) ?? 0) >= target) {
        running++;
        longest = Math.max(longest, running);
      } else {
        running = 0;
      }
    }

    const now = Date.now();
    return nextState.achievements.map((ach) => {
      if (ach.unlockedAt) return ach;
      let unlock = false;
      if (ach.id === 'ach-first' && completedSessions.length >= 1) unlock = true;
      if (ach.id === 'ach-five-hours' && totalFocusMins >= 300) unlock = true;
      if (ach.id === 'ach-ten-sessions' && completedSessions.length >= 10) unlock = true;
      if (ach.id === 'ach-streak-3' && longest >= 3) unlock = true;
      if (ach.id === 'ach-streak-7' && longest >= 7) unlock = true;
      if (ach.id === 'ach-tasks-10' && completedTasks >= 10) unlock = true;
      if (ach.id === 'ach-strict' && hasStrictCompleted) unlock = true;
      return unlock ? { ...ach, unlockedAt: now } : ach;
    });
  }, []);

  const handleTimerFinish = useCallback(
    (finishedRuntime: TimerRuntimeState) => {
      const plannedMins = Math.round(finishedRuntime.totalDurationMs / 60000);
      const endedAt = finishedRuntime.targetEndAt ?? Date.now();
      const startedAt = finishedRuntime.startedAt ?? endedAt - finishedRuntime.totalDurationMs;

      setState((prev) => {
        const linkedTask = prev.tasks.find((t) => t.id === finishedRuntime.linkedTaskId) ?? null;
        const record: FocusSessionRecord = {
          id: `sess-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          startedAt,
          endedAt,
          durationMinutes: plannedMins,
          plannedMinutes: plannedMins,
          phase: finishedRuntime.phase,
          status: 'completed',
          taskId: linkedTask?.id ?? null,
          taskTitle: linkedTask?.title ?? null,
          strictMode: finishedRuntime.strictLocked,
        };

        const todayKey = getTodayKey();
        const existingDay = prev.dailyUsage.find((d) => d.date === todayKey);
        const addFocus = finishedRuntime.phase === 'focus' ? plannedMins : 0;
        const addSessions = finishedRuntime.phase === 'focus' ? 1 : 0;

        const nextDailyUsage = existingDay
          ? prev.dailyUsage.map((d) =>
              d.date === todayKey
                ? {
                    ...d,
                    focusMinutes: d.focusMinutes + addFocus,
                    sessionsCompleted: d.sessionsCompleted + addSessions,
                  }
                : d
            )
          : [
              ...prev.dailyUsage,
              {
                date: todayKey,
                focusMinutes: addFocus,
                recreationalMinutes: 0,
                screenMinutes: 0,
                sessionsCompleted: addSessions,
              },
            ];

        const nextTasks =
          finishedRuntime.phase === 'focus' && linkedTask
            ? prev.tasks.map((t) => (t.id === linkedTask.id ? { ...t, focusedMinutes: t.focusedMinutes + plannedMins } : t))
            : prev.tasks;

        const draft: AppPersistedState = {
          ...prev,
          sessions: [record, ...prev.sessions].slice(0, 500),
          tasks: nextTasks,
          dailyUsage: nextDailyUsage,
        };
        return {
          ...draft,
          achievements: evaluateAchievements(draft),
        };
      });

      playCompletionSound(state.settings.completionSound);

      const label =
        finishedRuntime.phase === 'focus'
          ? 'Focus session complete'
          : finishedRuntime.phase === 'shortBreak'
          ? 'Short break complete'
          : 'Long break complete';
      const detail =
        finishedRuntime.phase === 'focus'
          ? `${plannedMins} minutes logged locally. Take a calm break.`
          : 'Break finished. Ready to return to focus.';

      setCompletionNotice(`${label} — ${detail}`);
      if (state.settings.notificationsEnabled) {
        sendLocalNotification(label, detail);
      }

      // Compute next phase
      const nextCompletedInCycle =
        finishedRuntime.phase === 'focus' ? finishedRuntime.completedInCycle + 1 : finishedRuntime.completedInCycle;
      let nextPhase: TimerPhase = 'focus';
      let resetCycle = nextCompletedInCycle;

      if (finishedRuntime.phase === 'focus') {
        if (nextCompletedInCycle >= state.settings.sessionsBeforeLongBreak) {
          nextPhase = 'longBreak';
          resetCycle = 0;
        } else {
          nextPhase = 'shortBreak';
        }
      } else {
        nextPhase = 'focus';
      }

      const nextDurationMs = getPhaseDurationMs(nextPhase, state.settings);
      const shouldAutoStart = state.settings.autoStartBreak && nextPhase !== 'focus';
      const now = Date.now();

      setRuntime({
        phase: nextPhase,
        status: shouldAutoStart ? 'running' : 'idle',
        targetEndAt: shouldAutoStart ? now + nextDurationMs : null,
        remainingMs: nextDurationMs,
        totalDurationMs: nextDurationMs,
        completedInCycle: resetCycle,
        strictLocked: false,
        linkedTaskId: finishedRuntime.linkedTaskId,
        startedAt: shouldAutoStart ? now : null,
      });
    },
    [evaluateAchievements, state.settings]
  );

  // Wall-clock accurate background ticker + visibilitychange reconciliation
  const runtimeRef = useRef(runtime);
  runtimeRef.current = runtime;

  const reconcileTick = useCallback(() => {
    const cur = runtimeRef.current;
    if (cur.status !== 'running' || !cur.targetEndAt) return;
    const remaining = cur.targetEndAt - Date.now();
    if (remaining <= 0) {
      handleTimerFinish(cur);
    } else {
      setRuntime((prev) => (prev.status === 'running' && prev.targetEndAt ? { ...prev, remainingMs: Math.max(0, prev.targetEndAt - Date.now()) } : prev));
    }
  }, [handleTimerFinish]);

  useEffect(() => {
    if (runtime.status !== 'running') return;
    const interval = window.setInterval(reconcileTick, 250);
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        reconcileTick();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('focus', reconcileTick);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('focus', reconcileTick);
    };
  }, [runtime.status, reconcileTick]);

  // Screen Wake Lock while timer is actively running & visible
  useEffect(() => {
    const nav = navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (runtime.status === 'running' && nav.wakeLock) {
      nav.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLockRef.current = sentinel;
        })
        .catch(() => {});
    } else if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [runtime.status]);

  const startTimer = useCallback(
    (strict?: boolean, taskId?: string | null) => {
      const now = Date.now();
      const dur = runtime.status === 'idle' ? getPhaseDurationMs(runtime.phase, state.settings) : runtime.remainingMs;
      const useStrict = strict ?? (runtime.phase === 'focus' ? state.settings.strictModeDefault : false);
      setRuntime((prev) => ({
        ...prev,
        status: 'running',
        totalDurationMs: prev.status === 'idle' ? dur : prev.totalDurationMs,
        remainingMs: dur,
        targetEndAt: now + dur,
        startedAt: prev.startedAt ?? now,
        strictLocked: prev.phase === 'focus' ? useStrict : false,
        linkedTaskId: taskId !== undefined ? taskId : prev.linkedTaskId,
      }));
    },
    [runtime.phase, runtime.remainingMs, runtime.status, state.settings]
  );

  const pauseTimer = useCallback(() => {
    setRuntime((prev) => {
      if (prev.status !== 'running') return prev;
      const rem = prev.targetEndAt ? Math.max(0, prev.targetEndAt - Date.now()) : prev.remainingMs;
      return {
        ...prev,
        status: 'paused',
        targetEndAt: null,
        remainingMs: rem,
      };
    });
  }, []);

  const resumeTimer = useCallback(() => {
    setRuntime((prev) => {
      if (prev.status !== 'paused') return prev;
      const now = Date.now();
      return {
        ...prev,
        status: 'running',
        targetEndAt: now + prev.remainingMs,
      };
    });
  }, []);

  const resetTimer = useCallback(
    (asEmergencyExit = false) => {
      const cur = runtimeRef.current;
      if (cur.startedAt && cur.phase === 'focus') {
        const elapsedMins = Math.max(1, Math.round((cur.totalDurationMs - cur.remainingMs) / 60000));
        if (asEmergencyExit || elapsedMins >= 1) {
          setState((prev) => {
            const linked = prev.tasks.find((t) => t.id === cur.linkedTaskId) ?? null;
            const rec: FocusSessionRecord = {
              id: `sess-${Date.now()}`,
              startedAt: cur.startedAt ?? Date.now(),
              endedAt: Date.now(),
              durationMinutes: elapsedMins,
              plannedMinutes: Math.round(cur.totalDurationMs / 60000),
              phase: cur.phase,
              status: asEmergencyExit ? 'emergency_exit' : 'reset',
              taskId: linked?.id ?? null,
              taskTitle: linked?.title ?? null,
              strictMode: cur.strictLocked,
            };
            return { ...prev, sessions: [rec, ...prev.sessions].slice(0, 500) };
          });
        }
      }
      const dur = getPhaseDurationMs(cur.phase, state.settings);
      setRuntime((prev) => ({
        ...prev,
        status: 'idle',
        targetEndAt: null,
        remainingMs: dur,
        totalDurationMs: dur,
        strictLocked: false,
        startedAt: null,
      }));
    },
    [state.settings]
  );

  const selectPhase = useCallback(
    (phase: TimerPhase) => {
      if (runtimeRef.current.strictLocked) return;
      const dur = getPhaseDurationMs(phase, state.settings);
      setRuntime((prev) => ({
        ...prev,
        phase,
        status: 'idle',
        targetEndAt: null,
        remainingMs: dur,
        totalDurationMs: dur,
        strictLocked: false,
        startedAt: null,
      }));
    },
    [state.settings]
  );

  const setLinkedTask = useCallback((taskId: string | null) => {
    setRuntime((prev) => ({ ...prev, linkedTaskId: taskId }));
  }, []);

  // Tasks
  const addTask = useCallback((task: Omit<TaskItem, 'id' | 'completed' | 'completedAt' | 'createdAt' | 'focusedMinutes'>) => {
    const newItem: TaskItem = {
      ...task,
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      completed: false,
      completedAt: null,
      createdAt: Date.now(),
      focusedMinutes: 0,
    };
    setState((prev) => ({ ...prev, tasks: [newItem, ...prev.tasks] }));
  }, []);

  const updateTask = useCallback((id: string, patch: Partial<TaskItem>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
    setRuntime((prev) => (prev.linkedTaskId === id ? { ...prev, linkedTaskId: null } : prev));
  }, []);

  const toggleTask = useCallback(
    (id: string) => {
      setState((prev) => {
        const nextTasks = prev.tasks.map((t) =>
          t.id === id ? { ...t, completed: !t.completed, completedAt: !t.completed ? Date.now() : null } : t
        );
        const draft = { ...prev, tasks: nextTasks };
        return { ...draft, achievements: evaluateAchievements(draft) };
      });
    },
    [evaluateAchievements]
  );

  // Blocker & websites
  const addBlockedApp = useCallback((name: string, packageName: string, category: string, dailyLimitMinutes: number) => {
    const item: BlockedApp = {
      id: `app-${Date.now()}`,
      name: name.trim(),
      packageName: packageName.trim() || `com.custom.${name.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
      category: category.trim() || 'Other',
      blockedDuringFocus: true,
      dailyLimitMinutes,
    };
    setState((prev) => ({ ...prev, blockedApps: [item, ...prev.blockedApps] }));
  }, []);

  const toggleBlockedApp = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      blockedApps: prev.blockedApps.map((a) => (a.id === id ? { ...a, blockedDuringFocus: !a.blockedDuringFocus } : a)),
    }));
  }, []);

  const updateBlockedAppLimit = useCallback((id: string, dailyLimitMinutes: number) => {
    setState((prev) => ({
      ...prev,
      blockedApps: prev.blockedApps.map((a) =>
        a.id === id ? { ...a, dailyLimitMinutes: Math.max(0, Math.min(720, dailyLimitMinutes)) } : a
      ),
    }));
  }, []);

  const removeBlockedApp = useCallback((id: string) => {
    setState((prev) => ({ ...prev, blockedApps: prev.blockedApps.filter((a) => a.id !== id) }));
  }, []);

  const addSchedule = useCallback((schedule: Omit<BlockingSchedule, 'id'>) => {
    setState((prev) => ({
      ...prev,
      schedules: [...prev.schedules, { ...schedule, id: `sch-${Date.now()}` }],
    }));
  }, []);

  const updateSchedule = useCallback((id: string, patch: Partial<BlockingSchedule>) => {
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  }, []);

  const toggleSchedule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      schedules: prev.schedules.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    }));
  }, []);

  const removeSchedule = useCallback((id: string) => {
    setState((prev) => ({ ...prev, schedules: prev.schedules.filter((s) => s.id !== id) }));
  }, []);

  const addWebsite = useCallback((domain: string) => {
    const clean = domain
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .split('/')[0];
    if (!clean) return;
    setState((prev) => {
      if (prev.websites.some((w) => w.domain === clean)) return prev;
      return {
        ...prev,
        websites: [{ id: `web-${Date.now()}`, domain: clean, enabled: true, addedAt: Date.now() }, ...prev.websites],
      };
    });
  }, []);

  const toggleWebsite = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      websites: prev.websites.map((w) => (w.id === id ? { ...w, enabled: !w.enabled } : w)),
    }));
  }, []);

  const removeWebsite = useCallback((id: string) => {
    setState((prev) => ({ ...prev, websites: prev.websites.filter((w) => w.id !== id) }));
  }, []);

  // Study library
  const addStudyChannel = useCallback((ch: Omit<StudyChannel, 'id'>) => {
    setState((prev) => ({ ...prev, studyChannels: [{ ...ch, id: `ch-${Date.now()}` }, ...prev.studyChannels] }));
  }, []);

  const removeStudyChannel = useCallback((id: string) => {
    setState((prev) => ({ ...prev, studyChannels: prev.studyChannels.filter((c) => c.id !== id) }));
  }, []);

  const addStudyLink = useCallback((link: Omit<StudyLink, 'id' | 'addedAt'>) => {
    setState((prev) => ({ ...prev, studyLinks: [{ ...link, id: `sl-${Date.now()}`, addedAt: Date.now() }, ...prev.studyLinks] }));
  }, []);

  const removeStudyLink = useCallback((id: string) => {
    setState((prev) => ({ ...prev, studyLinks: prev.studyLinks.filter((l) => l.id !== id) }));
  }, []);

  // Screen Time
  const upsertScreenTimeApp = useCallback((entry: Omit<ScreenTimeAppEntry, 'id'> & { id?: string }) => {
    setState((prev) => {
      let nextApps: ScreenTimeAppEntry[];
      if (entry.id) {
        nextApps = prev.screenTimeApps.map((a) => (a.id === entry.id ? { ...a, ...entry } : a));
      } else {
        nextApps = [...prev.screenTimeApps, { ...entry, id: `st-${Date.now()}` }];
      }
      const totalRec = nextApps.filter((a) => a.isRecreational).reduce((acc, a) => acc + a.minutesToday, 0);
      const totalAll = nextApps.reduce((acc, a) => acc + a.minutesToday, 0);
      const todayKey = getTodayKey();
      const exists = prev.dailyUsage.some((d) => d.date === todayKey);
      const nextDaily = exists
        ? prev.dailyUsage.map((d) => (d.date === todayKey ? { ...d, recreationalMinutes: totalRec, screenMinutes: totalAll } : d))
        : [...prev.dailyUsage, { date: todayKey, focusMinutes: 0, recreationalMinutes: totalRec, screenMinutes: totalAll, sessionsCompleted: 0 }];
      return { ...prev, screenTimeApps: nextApps, dailyUsage: nextDaily };
    });
  }, []);

  const removeScreenTimeApp = useCallback((id: string) => {
    setState((prev) => ({ ...prev, screenTimeApps: prev.screenTimeApps.filter((a) => a.id !== id) }));
  }, []);

  const loadSampleScreenTimeWeek = useCallback(() => {
    setState((prev) => {
      const sampleApps: ScreenTimeAppEntry[] = [
        { id: 'st-1', appName: 'Stillness (This App)', packageName: 'app.stillness.focus', minutesToday: 95, opensToday: 4, isRecreational: false },
        { id: 'st-2', appName: 'Instagram', packageName: 'com.instagram.android', minutesToday: 38, opensToday: 11, isRecreational: true },
        { id: 'st-3', appName: 'YouTube', packageName: 'com.google.android.youtube', minutesToday: 44, opensToday: 6, isRecreational: true },
        { id: 'st-4', appName: 'Browser', packageName: 'com.android.chrome', minutesToday: 27, opensToday: 9, isRecreational: true },
        { id: 'st-5', appName: 'Notes & Docs', packageName: 'com.google.android.apps.docs', minutesToday: 42, opensToday: 5, isRecreational: false },
      ];
      const existingMap = new Map<string, DailyUsageDay>(prev.dailyUsage.map((d) => [d.date, d]));
      const recOffsets = [135, 118, 95, 142, 88, 76, 109];
      const focusOffsets = [75, 100, 125, 90, 150, 120, 95];
      for (let i = 6; i >= 0; i--) {
        const key = getRecentDateKey(i);
        const cur = existingMap.get(key);
        const rec = recOffsets[6 - i];
        const foc = Math.max(cur?.focusMinutes ?? 0, focusOffsets[6 - i]);
        existingMap.set(key, {
          date: key,
          focusMinutes: foc,
          recreationalMinutes: rec,
          screenMinutes: rec + foc,
          sessionsCompleted: Math.max(cur?.sessionsCompleted ?? 0, Math.round(foc / 25)),
        });
      }
      return {
        ...prev,
        screenTimeApps: sampleApps,
        dailyUsage: Array.from(existingMap.values()).sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
  }, []);

  const clearScreenTimeLogs = useCallback(() => {
    setState((prev) => ({
      ...prev,
      screenTimeApps: DEFAULT_SCREEN_TIME_APPS,
      dailyUsage: prev.dailyUsage.map((d) => ({ ...d, recreationalMinutes: 0, screenMinutes: d.focusMinutes })),
    }));
  }, []);

  // Launcher
  const toggleLauncherApp = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      launcherApps: prev.launcherApps.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)),
    }));
  }, []);

  const addLauncherApp = useCallback((name: string, target: string) => {
    if (!name.trim()) return;
    setState((prev) => ({
      ...prev,
      launcherApps: [...prev.launcherApps, { id: `la-${Date.now()}`, name: name.trim(), actionType: 'utility', target: target.trim() || 'about:blank', enabled: true }],
    }));
  }, []);

  // Wallpaper
  const updateWallpaper = useCallback((patch: Partial<WallpaperConfig>) => {
    setWallpaper((prev) => {
      const next = { ...prev, ...patch };
      saveWallpaper(next);
      return next;
    });
  }, []);

  const resetWallpaper = useCallback(() => {
    setWallpaper(DEFAULT_WALLPAPER);
    saveWallpaper(DEFAULT_WALLPAPER);
  }, []);

  // Settings
  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      return { ...prev, settings: nextSettings };
    });
    // Update idle timer duration if timer settings changed
    setRuntime((prev) => {
      if (prev.status !== 'idle') return prev;
      const merged = { ...state.settings, ...patch };
      const dur = getPhaseDurationMs(prev.phase, merged);
      return { ...prev, remainingMs: dur, totalDurationMs: dur };
    });
  }, [state.settings]);

  // Motivation companion & quotes
  const addQuotesBulk = useCallback((rawText: string, stripPrefixes: boolean) => {
    const lines = rawText.split(/\r?\n/);
    let added = 0;
    let skippedDuplicates = 0;
    const now = Date.now();

    setState((prev) => {
      const existingSet = new Set(prev.quotes.map((q) => q.text.trim().toLowerCase()));
      const newItems: MotivationQuote[] = [];

      lines.forEach((rawLine, idx) => {
        let cleaned = rawLine.trim();
        if (stripPrefixes) {
          cleaned = cleaned.replace(/^(?:\d+[.)]\s+|[-•*—]+\s+|["“]|["”]$)/g, '').replace(/["”]$/, '').trim();
        }
        if (!cleaned) return;
        const key = cleaned.toLowerCase();
        if (existingSet.has(key)) {
          skippedDuplicates++;
          return;
        }
        existingSet.add(key);
        added++;
        newItems.push({
          id: `q-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          text: cleaned,
          addedAt: now + idx,
        });
      });

      if (newItems.length === 0) return prev;
      return {
        ...prev,
        quotes: [...newItems, ...prev.quotes],
      };
    });

    return { added, skippedDuplicates };
  }, []);

  const addSingleQuote = useCallback((text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return false;
    let didAdd = false;
    setState((prev) => {
      if (prev.quotes.some((q) => q.text.trim().toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      didAdd = true;
      return {
        ...prev,
        quotes: [{ id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, text: cleaned, addedAt: Date.now() }, ...prev.quotes],
      };
    });
    return didAdd;
  }, []);

  const deleteQuote = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      quotes: prev.quotes.filter((q) => q.id !== id),
    }));
  }, []);

  const clearAllQuotes = useCallback(() => {
    setState((prev) => ({ ...prev, quotes: [] }));
    sequentialIdxRef.current = 0;
  }, []);

  const loadStarterQuotes = useCallback(() => {
    setState((prev) => {
      const existing = new Set(prev.quotes.map((q) => q.text.trim().toLowerCase()));
      const extras = buildStarterQuotes().filter((q) => !existing.has(q.text.toLowerCase()));
      return { ...prev, quotes: [...extras, ...prev.quotes] };
    });
  }, []);

  const updateCompanion = useCallback((patch: Partial<CompanionConfig>) => {
    if ('avatarDataUrl' in patch) {
      const nextUrl = patch.avatarDataUrl ?? null;
      setCompanionAvatar(nextUrl);
      void saveCompanionAvatar(nextUrl);
    }
    const { avatarDataUrl: _ignored, ...settingsPatch } = patch;
    if (Object.keys(settingsPatch).length > 0) {
      setState((prev) => ({
        ...prev,
        companionSettings: { ...prev.companionSettings, ...settingsPatch },
      }));
    }
  }, []);

  const resetCompanionAvatar = useCallback(() => {
    setCompanionAvatar(null);
    void saveCompanionAvatar(null);
  }, []);

  const getNextQuote = useCallback(
    (currentQuoteId?: string | null): MotivationQuote | null => {
      const list = state.quotes;
      if (list.length === 0) return null;
      if (list.length === 1) return list[0];

      if (state.companionSettings.orderMode === 'sequential') {
        const curIdx = currentQuoteId ? list.findIndex((q) => q.id === currentQuoteId) : -1;
        const nextIdx = curIdx >= 0 ? (curIdx + 1) % list.length : sequentialIdxRef.current % list.length;
        sequentialIdxRef.current = (nextIdx + 1) % list.length;
        return list[nextIdx];
      }

      const pool = currentQuoteId ? list.filter((q) => q.id !== currentQuoteId) : list;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      return picked ?? list[0];
    },
    [state.quotes, state.companionSettings.orderMode]
  );

  const companion: CompanionConfig = useMemo(
    () => ({
      ...state.companionSettings,
      avatarDataUrl: companionAvatar,
    }),
    [state.companionSettings, companionAvatar]
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), state, wallpaper, companionAvatar }, null, 2);
  }, [state, wallpaper, companionAvatar]);

  const importBackupJson = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as {
        state?: Partial<AppPersistedState>;
        wallpaper?: WallpaperConfig;
        companionAvatar?: string | null;
      };
      if (!parsed.state) return { ok: false, error: 'Invalid backup file format.' };
      const base = createInitialPersistedState();
      const merged: AppPersistedState = {
        ...base,
        ...parsed.state,
        settings: { ...base.settings, ...(parsed.state.settings ?? {}) },
        companionSettings: { ...base.companionSettings, ...(parsed.state.companionSettings ?? {}) },
      };
      setState(merged);
      if (parsed.wallpaper) {
        setWallpaper(parsed.wallpaper);
        void saveWallpaper(parsed.wallpaper);
      }
      if (parsed.companionAvatar !== undefined) {
        setCompanionAvatar(parsed.companionAvatar);
        void saveCompanionAvatar(parsed.companionAvatar);
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup.' };
    }
  }, []);

  const resetAllData = useCallback(async () => {
    await clearAllLocalData();
    const fresh = createInitialPersistedState();
    setState(fresh);
    setWallpaper(DEFAULT_WALLPAPER);
    setCompanionAvatar(null);
    setRuntime(createInitialRuntime(fresh.settings));
  }, []);

  const isBlockerCurrentlyActive = useMemo(() => {
    if (runtime.phase === 'focus' && (runtime.status === 'running' || (runtime.status === 'paused' && runtime.strictLocked))) {
      return true;
    }
    const now = new Date();
    const day = now.getDay();
    const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    return state.schedules.some((s) => {
      if (!s.enabled || !s.days.includes(day)) return false;
      if (s.startTime <= s.endTime) {
        return hm >= s.startTime && hm <= s.endTime;
      }
      // Overnight time block (e.g., 22:00 -> 07:00)
      return hm >= s.startTime || hm <= s.endTime;
    });
  }, [runtime.phase, runtime.status, runtime.strictLocked, state.schedules]);

  const todayStats = useMemo(() => {
    const todayKey = getTodayKey();
    const dayEntry = state.dailyUsage.find((d) => d.date === todayKey);
    const totalAppMins = state.screenTimeApps.reduce((acc, a) => acc + a.minutesToday, 0);
    const totalRecMins = state.screenTimeApps.filter((a) => a.isRecreational).reduce((acc, a) => acc + a.minutesToday, 0);
    return {
      focusMinutes: dayEntry?.focusMinutes ?? 0,
      sessionsCompleted: dayEntry?.sessionsCompleted ?? 0,
      screenTimeMinutes: Math.max(dayEntry?.screenMinutes ?? 0, totalAppMins),
      recreationalMinutes: Math.max(dayEntry?.recreationalMinutes ?? 0, totalRecMins),
    };
  }, [state.dailyUsage, state.screenTimeApps]);

  const streakStats = useMemo(() => {
    const target = state.settings.dailyFocusTargetMinutes;
    const map = new Map<string, number>();
    state.dailyUsage.forEach((d) => map.set(d.date, d.focusMinutes));

    let currentStreak = 0;
    const todayMins = map.get(getTodayKey()) ?? 0;
    const startOffset = todayMins >= target ? 0 : 1;
    for (let i = startOffset; i < 365; i++) {
      if ((map.get(getRecentDateKey(i)) ?? 0) >= target) {
        currentStreak++;
      } else {
        break;
      }
    }

    let longestStreak = 0;
    let run = 0;
    for (let i = 90; i >= 0; i--) {
      if ((map.get(getRecentDateKey(i)) ?? 0) >= target) {
        run++;
        longestStreak = Math.max(longestStreak, run);
      } else {
        run = 0;
      }
    }

    const completedFocus = state.sessions.filter((s) => s.phase === 'focus' && s.status === 'completed');
    const totalFocusMinutes = completedFocus.reduce((acc, s) => acc + s.durationMinutes, 0);
    const completedTasksCount = state.tasks.filter((t) => t.completed).length;

    return {
      currentStreak,
      longestStreak,
      totalFocusMinutes,
      totalCompletedSessions: completedFocus.length,
      completedTasksCount,
    };
  }, [state.dailyUsage, state.sessions, state.settings.dailyFocusTargetMinutes, state.tasks]);

  const value: AppContextValue = {
    hydrated,
    activeTab,
    setActiveTab,
    state,
    wallpaper,
    runtime,
    completionNotice,
    dismissCompletionNotice: () => setCompletionNotice(null),
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    selectPhase,
    setLinkedTask,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    addBlockedApp,
    toggleBlockedApp,
    updateBlockedAppLimit,
    removeBlockedApp,
    addSchedule,
    updateSchedule,
    toggleSchedule,
    removeSchedule,
    addWebsite,
    toggleWebsite,
    removeWebsite,
    addStudyChannel,
    removeStudyChannel,
    addStudyLink,
    removeStudyLink,
    upsertScreenTimeApp,
    removeScreenTimeApp,
    loadSampleScreenTimeWeek,
    clearScreenTimeLogs,
    toggleLauncherApp,
    addLauncherApp,
    updateWallpaper,
    resetWallpaper,
    updateSettings,
    exportBackupJson,
    importBackupJson,
    resetAllData,
    companion,
    addQuotesBulk,
    addSingleQuote,
    deleteQuote,
    clearAllQuotes,
    loadStarterQuotes,
    updateCompanion,
    resetCompanionAvatar,
    getNextQuote,
    isBlockerCurrentlyActive,
    todayStats,
    streakStats,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
