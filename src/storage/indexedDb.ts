import type { AppPersistedState, TimerRuntimeState, WallpaperConfig } from '../types';

const DB_NAME = 'stillness_offline_db';
const DB_VERSION = 1;
const STORE_KV = 'kv';
const STORE_MEDIA = 'media';

const STATE_KEY = 'app_state_v1';
const WALLPAPER_KEY = 'timer_wallpaper_v1';
const COMPANION_AVATAR_KEY = 'companion_avatar_v1';
const RUNTIME_LS_KEY = 'stillness_timer_runtime_v1';
const THEME_LS_KEY = 'stillness_theme_v1';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB error'));
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet<T>(storeName: string, key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback quietly to localStorage for non-media if IDB fails
    if (storeName === STORE_KV) {
      try {
        localStorage.setItem(`stillness_fallback_${key}`, JSON.stringify(value));
      } catch {
        // Ignore quota errors
      }
    }
  }
}

async function idbClearAll(): Promise<void> {
  try {
    const db = await openDb();
    await Promise.all([
      new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_KV, 'readwrite');
        tx.objectStore(STORE_KV).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      }),
      new Promise<void>((resolve) => {
        const tx = db.transaction(STORE_MEDIA, 'readwrite');
        tx.objectStore(STORE_MEDIA).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      }),
    ]);
  } catch {
    // ignore
  }
}

export async function loadAppState(): Promise<Partial<AppPersistedState> | null> {
  const fromIdb = await idbGet<Partial<AppPersistedState>>(STORE_KV, STATE_KEY);
  if (fromIdb) return fromIdb;
  try {
    const fallback = localStorage.getItem(`stillness_fallback_${STATE_KEY}`);
    return fallback ? (JSON.parse(fallback) as Partial<AppPersistedState>) : null;
  } catch {
    return null;
  }
}

export async function saveAppState(state: AppPersistedState): Promise<void> {
  await idbSet(STORE_KV, STATE_KEY, state);
}

export async function loadWallpaper(): Promise<WallpaperConfig | null> {
  return await idbGet<WallpaperConfig>(STORE_MEDIA, WALLPAPER_KEY);
}

export async function saveWallpaper(wallpaper: WallpaperConfig): Promise<void> {
  await idbSet(STORE_MEDIA, WALLPAPER_KEY, wallpaper);
}

export async function loadCompanionAvatar(): Promise<string | null> {
  return await idbGet<string>(STORE_MEDIA, COMPANION_AVATAR_KEY);
}

export async function saveCompanionAvatar(dataUrl: string | null): Promise<void> {
  await idbSet(STORE_MEDIA, COMPANION_AVATAR_KEY, dataUrl);
}

export function loadTimerRuntimeSync(): TimerRuntimeState | null {
  try {
    const raw = localStorage.getItem(RUNTIME_LS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as TimerRuntimeState;
  } catch {
    return null;
  }
}

export function saveTimerRuntimeSync(runtime: TimerRuntimeState): void {
  try {
    localStorage.setItem(RUNTIME_LS_KEY, JSON.stringify(runtime));
  } catch {
    // ignore
  }
}

export function saveThemeCacheSync(theme: string, accent: string): void {
  try {
    localStorage.setItem(THEME_LS_KEY, JSON.stringify({ theme, accent }));
  } catch {
    // ignore
  }
}

export function loadThemeCacheSync(): { theme: string; accent: string } | null {
  try {
    const raw = localStorage.getItem(THEME_LS_KEY);
    return raw ? (JSON.parse(raw) as { theme: string; accent: string }) : null;
  } catch {
    return null;
  }
}

export async function clearAllLocalData(): Promise<void> {
  await idbClearAll();
  try {
    localStorage.removeItem(RUNTIME_LS_KEY);
    localStorage.removeItem(THEME_LS_KEY);
    localStorage.removeItem(`stillness_fallback_${STATE_KEY}`);
  } catch {
    // ignore
  }
}
