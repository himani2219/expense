import type { AppState } from "./types";

export const STORAGE_KEY = "budget-bestie-v1";
export const DRIVE_FILE_ID_KEY = "budget-bestie-drive-file-id";
export const DRIVE_MODIFIED_KEY = "budget-bestie-drive-modified";
export const GOOGLE_CONNECTED_KEY = "budget-bestie-google-connected";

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

export function getStoredFileId(): string | null {
  return localStorage.getItem(DRIVE_FILE_ID_KEY);
}

export function setStoredFileId(fileId: string) {
  localStorage.setItem(DRIVE_FILE_ID_KEY, fileId);
}

export function getStoredModifiedTime(): string | null {
  return localStorage.getItem(DRIVE_MODIFIED_KEY);
}

export function setStoredModifiedTime(modifiedTime: string) {
  localStorage.setItem(DRIVE_MODIFIED_KEY, modifiedTime);
}

export function isGoogleConnected(): boolean {
  return localStorage.getItem(GOOGLE_CONNECTED_KEY) === "true";
}

export function setGoogleConnected(connected: boolean) {
  if (connected) {
    localStorage.setItem(GOOGLE_CONNECTED_KEY, "true");
  } else {
    localStorage.removeItem(GOOGLE_CONNECTED_KEY);
    localStorage.removeItem(DRIVE_FILE_ID_KEY);
    localStorage.removeItem(DRIVE_MODIFIED_KEY);
  }
}
