export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentColor = 'charcoal' | 'slate' | 'sage' | 'stone' | 'indigo';
export type SoundProfile = 'bell' | 'bowl' | 'click' | 'none';
export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';
export type EmergencyExitMode = 'hold30' | 'challenge';
export type TaskPriority = 'low' | 'medium' | 'high';
export type NavTab = 'today' | 'focus' | 'tasks' | 'blocks' | 'quotes' | 'wellbeing' | 'settings';
export type CompanionSize = 'sm' | 'md' | 'lg';
export type CompanionRingStyle = 'contrast' | 'accent' | 'double' | 'slate';

export interface MotivationQuote {
  id: string;
  text: string;
  addedAt: number;
}

export interface CompanionConfig {
  enabled: boolean;
  avatarDataUrl: string | null;
  xPct: number;
  yPct: number;
  size: CompanionSize;
  ringStyle: CompanionRingStyle;
  orderMode: 'shuffle' | 'sequential';
}

export interface WallpaperConfig {
  imageDataUrl: string | null;
  offsetX: number; // -50 to 50 percentage offset
  offsetY: number; // -50 to 50 percentage offset
  zoom: number; // 1 to 2.5
  brightness: number; // 20 to 120 percentage
  overlayOpacity: number; // 0 to 85 percentage
}

export interface TimerRuntimeState {
  phase: TimerPhase;
  status: 'idle' | 'running' | 'paused';
  targetEndAt: number | null;
  remainingMs: number;
  totalDurationMs: number;
  completedInCycle: number;
  strictLocked: boolean;
  linkedTaskId: string | null;
  startedAt: number | null;
}

export interface FocusSessionRecord {
  id: string;
  startedAt: number;
  endedAt: number;
  durationMinutes: number;
  plannedMinutes: number;
  phase: TimerPhase;
  status: 'completed' | 'emergency_exit' | 'reset';
  taskId: string | null;
  taskTitle: string | null;
  strictMode: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  category: string;
  priority: TaskPriority;
  deadline: string; // YYYY-MM-DD or ''
  completed: boolean;
  completedAt: number | null;
  createdAt: number;
  focusedMinutes: number;
}

export interface BlockedApp {
  id: string;
  name: string;
  packageName: string;
  category: string;
  blockedDuringFocus: boolean;
  dailyLimitMinutes: number;
}

export interface BlockingSchedule {
  id: string;
  label: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  days: number[]; // 0=Sun..6=Sat
  enabled: boolean;
  appIds?: string[]; // empty or undefined = all selected distracting apps
}

export interface BlockedWebsite {
  id: string;
  domain: string;
  enabled: boolean;
  addedAt: number;
}

export interface StudyChannel {
  id: string;
  name: string;
  topic: string;
  url: string;
  notes: string;
}

export interface StudyLink {
  id: string;
  title: string;
  category: string;
  url: string;
  kind: 'lecture' | 'article' | 'notes' | 'video';
  addedAt: number;
}

export interface ScreenTimeAppEntry {
  id: string;
  appName: string;
  packageName: string;
  minutesToday: number;
  opensToday: number;
  isRecreational: boolean;
}

export interface DailyUsageDay {
  date: string; // YYYY-MM-DD
  focusMinutes: number;
  recreationalMinutes: number;
  screenMinutes: number;
  sessionsCompleted: number;
}

export interface LauncherApp {
  id: string;
  name: string;
  actionType: 'internal' | 'utility';
  target: string;
  enabled: boolean;
}

export interface AchievementRecord {
  id: string;
  title: string;
  description: string;
  unlockedAt: number | null;
}

export interface AppSettings {
  focusDuration: number; // minutes
  shortBreakDuration: number;
  longBreakDuration: number;
  sessionsBeforeLongBreak: number;
  tickIndicator: boolean;
  completionSound: SoundProfile;
  autoStartBreak: boolean;
  notificationsEnabled: boolean;
  theme: ThemeMode;
  accentColor: AccentColor;
  strictModeDefault: boolean;
  emergencyExitMode: EmergencyExitMode;
  dailyFocusTargetMinutes: number;
  weeklySessionTarget: number;
  minimalModeEnabled: boolean;
}

export interface AppPersistedState {
  settings: AppSettings;
  sessions: FocusSessionRecord[];
  tasks: TaskItem[];
  blockedApps: BlockedApp[];
  schedules: BlockingSchedule[];
  websites: BlockedWebsite[];
  studyChannels: StudyChannel[];
  studyLinks: StudyLink[];
  screenTimeApps: ScreenTimeAppEntry[];
  dailyUsage: DailyUsageDay[];
  launcherApps: LauncherApp[];
  achievements: AchievementRecord[];
  quotes: MotivationQuote[];
  companionSettings: Omit<CompanionConfig, 'avatarDataUrl'>;
}
