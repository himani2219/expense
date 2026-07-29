import type { AppState } from "./types";

export const STORAGE_KEY = "budget-bestie-v1";
export const DRIVE_REGISTRY_KEY = "budget-bestie-drive-registry";
export const DRIVE_FOLDER_ID_KEY = "budget-bestie-drive-folder-id";
export const DRIVE_SYNC_REVISION_KEY = "budget-bestie-drive-sync-revision";
export const DRIVE_URL_KEY = "budget-bestie-drive-url";
export const LAST_SYNC_AT_KEY = "budget-bestie-last-sync-at";
export const LAST_SYNC_ERROR_KEY = "budget-bestie-last-sync-error";
export const GOOGLE_CONNECTED_KEY = "budget-bestie-google-connected";

/** @deprecated legacy single-file keys — cleared on sign-out */
export const DRIVE_FILE_ID_KEY = "budget-bestie-drive-file-id";
export const DRIVE_MODIFIED_KEY = "budget-bestie-drive-modified";

export type DriveFileRegistry = Record<string, { id: string; modifiedTime: string }>;

export type PersistedData = {
  state: AppState;
  currentMonth: string;
};

export const defaultState: AppState = {
  categories: [],
  expenses: [],
  wishlist: [],
  goals: [],
  subscriptions: [],
  achievements: [],
  settings: {
    humor: true,
    theme: "sakura",
    dark: false,
    currency: "₹",
    name: "",
    seenMonths: [],
  },
};

function monthKey(d: Date | string = new Date()): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function normalizePersisted(parsed: Partial<PersistedData> & Partial<AppState>): PersistedData {
  const state = parsed.state ?? parsed;
  return {
    state: {
      ...defaultState,
      ...state,
      settings: { ...defaultState.settings, ...(state.settings ?? {}) },
    },
    currentMonth: parsed.currentMonth ?? monthKey(),
  };
}

export function loadFromLocalStorage(): PersistedData {
  if (typeof window === "undefined") {
    return { state: defaultState, currentMonth: monthKey() };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: defaultState, currentMonth: monthKey() };
    return normalizePersisted(JSON.parse(raw) as Partial<PersistedData> & Partial<AppState>);
  } catch {
    return { state: defaultState, currentMonth: monthKey() };
  }
}

export function saveToLocalStorage(data: PersistedData) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked — fail silently.
  }
}

export function getDriveFileRegistry(): DriveFileRegistry {
  try {
    const raw = localStorage.getItem(DRIVE_REGISTRY_KEY);
    return raw ? (JSON.parse(raw) as DriveFileRegistry) : {};
  } catch {
    return {};
  }
}

export function setDriveFileRegistry(registry: DriveFileRegistry) {
  localStorage.setItem(DRIVE_REGISTRY_KEY, JSON.stringify(registry));
}

export function getStoredFolderId(): string | null {
  return localStorage.getItem(DRIVE_FOLDER_ID_KEY);
}

export function setStoredFolderId(folderId: string) {
  localStorage.setItem(DRIVE_FOLDER_ID_KEY, folderId);
}

export function getStoredSyncRevision(): string | null {
  return localStorage.getItem(DRIVE_SYNC_REVISION_KEY);
}

export function setStoredSyncRevision(revision: string) {
  localStorage.setItem(DRIVE_SYNC_REVISION_KEY, revision);
}

/** @deprecated use drive registry */
export function getStoredFileId(): string | null {
  return localStorage.getItem(DRIVE_FILE_ID_KEY);
}

/** @deprecated use drive registry */
export function setStoredFileId(fileId: string) {
  localStorage.setItem(DRIVE_FILE_ID_KEY, fileId);
}

/** @deprecated use sync revision */
export function getStoredModifiedTime(): string | null {
  return localStorage.getItem(DRIVE_MODIFIED_KEY);
}

/** @deprecated use sync revision */
export function setStoredModifiedTime(modifiedTime: string) {
  localStorage.setItem(DRIVE_MODIFIED_KEY, modifiedTime);
}

export function getStoredDriveUrl(): string | null {
  return localStorage.getItem(DRIVE_URL_KEY);
}

export function setStoredDriveUrl(url: string) {
  localStorage.setItem(DRIVE_URL_KEY, url);
}

export function getLastSyncAt(): string | null {
  return localStorage.getItem(LAST_SYNC_AT_KEY);
}

export function setLastSyncAt(iso: string) {
  localStorage.setItem(LAST_SYNC_AT_KEY, iso);
  localStorage.removeItem(LAST_SYNC_ERROR_KEY);
}

export function getLastSyncError(): string | null {
  return localStorage.getItem(LAST_SYNC_ERROR_KEY);
}

export function setLastSyncError(message: string) {
  localStorage.setItem(LAST_SYNC_ERROR_KEY, message);
}

export function isGoogleConnected(): boolean {
  return localStorage.getItem(GOOGLE_CONNECTED_KEY) === "true";
}

export function setGoogleConnected(connected: boolean) {
  if (connected) {
    localStorage.setItem(GOOGLE_CONNECTED_KEY, "true");
  } else {
    localStorage.removeItem(GOOGLE_CONNECTED_KEY);
    localStorage.removeItem(DRIVE_REGISTRY_KEY);
    localStorage.removeItem(DRIVE_FOLDER_ID_KEY);
    localStorage.removeItem(DRIVE_SYNC_REVISION_KEY);
    localStorage.removeItem(DRIVE_URL_KEY);
    localStorage.removeItem(DRIVE_FILE_ID_KEY);
    localStorage.removeItem(DRIVE_MODIFIED_KEY);
  }
}
