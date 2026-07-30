import type { PersistedData } from "./persisted";
import type { AppState, Category, Expense, Settings } from "./types";

export const SHARED_FILE_NAME = "budget-shared.json";
export const EXTRAS_FILE_NAME = "budget-extras.json";
export const LEGACY_FILE_NAME = "budget-bestie.json";
export const DRIVE_FOLDER_NAME = "Budget Bestie";

export type MonthFileData = {
  month: string;
  categories: Category[];
  expenses: Expense[];
};

export type SharedFileData = {
  currentMonth: string;
  wishlist: AppState["wishlist"];
  goals: AppState["goals"];
  subscriptions: AppState["subscriptions"];
  achievements: AppState["achievements"];
  settings: Settings;
};

/** Wishlist, goals, subscriptions — stored in their own Drive file (like monthly category files). */
export type ExtrasFileData = {
  wishlist: AppState["wishlist"];
  goals: AppState["goals"];
  subscriptions: AppState["subscriptions"];
  achievements: AppState["achievements"];
};

export function extrasFromState(state: AppState): ExtrasFileData {
  return {
    wishlist: state.wishlist,
    goals: state.goals,
    subscriptions: state.subscriptions,
    achievements: state.achievements,
  };
}

export function applyExtrasToState(state: AppState, extras: Partial<ExtrasFileData>): AppState {
  return {
    ...state,
    wishlist: extras.wishlist ?? state.wishlist,
    goals: extras.goals ?? state.goals,
    subscriptions: extras.subscriptions ?? state.subscriptions,
    achievements: extras.achievements ?? state.achievements,
  };
}

export function mergeExtras(a: ExtrasFileData, b: ExtrasFileData): ExtrasFileData {
  return {
    wishlist: mergeById(a.wishlist, b.wishlist),
    goals: mergeById(a.goals, b.goals),
    subscriptions: mergeById(a.subscriptions, b.subscriptions),
    achievements: [...new Set([...a.achievements, ...b.achievements])],
  };
}

export function monthFileName(month: string): string {
  return `budget-${month}.json`;
}

export function parseMonthFileName(name: string): string | null {
  const match = /^budget-(\d{4}-\d{2})\.json$/.exec(name);
  return match ? match[1] : null;
}

export function monthKeyFromDate(d: Date | string): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

export function collectMonths(state: AppState, currentMonth: string): string[] {
  const months = new Set<string>();
  for (const c of state.categories) months.add(c.createdMonth);
  for (const e of state.expenses) months.add(monthKeyFromDate(e.date));
  months.add(currentMonth);
  return [...months].sort();
}

export function splitPersistedData(data: PersistedData): {
  shared: SharedFileData;
  months: Record<string, MonthFileData>;
} {
  const { state, currentMonth } = data;
  const months = collectMonths(state, currentMonth);
  const monthFiles: Record<string, MonthFileData> = {};

  for (const m of months) {
    monthFiles[m] = {
      month: m,
      categories: state.categories.filter((c) => c.createdMonth === m),
      expenses: state.expenses.filter((e) => monthKeyFromDate(e.date) === m),
    };
  }

  return {
    shared: {
      currentMonth,
      wishlist: state.wishlist,
      goals: state.goals,
      subscriptions: state.subscriptions,
      achievements: state.achievements,
      settings: state.settings,
    },
    months: monthFiles,
  };
}

export function mergeDriveData(shared: SharedFileData, monthFiles: MonthFileData[]): PersistedData {
  const normalized = normalizeSharedFileData(shared);
  const categories: Category[] = [];
  const expenses: Expense[] = [];
  for (const mf of monthFiles) {
    categories.push(...mf.categories);
    expenses.push(...mf.expenses);
  }
  return {
    currentMonth: normalized.currentMonth,
    state: {
      categories,
      expenses,
      wishlist: normalized.wishlist,
      goals: normalized.goals,
      subscriptions: normalized.subscriptions,
      achievements: normalized.achievements,
      settings: normalized.settings,
    },
  };
}

export function normalizeSharedFileData(
  shared: Partial<SharedFileData>,
  fallbackMonth = monthKeyFromDate(new Date()),
): SharedFileData {
  return {
    currentMonth: shared.currentMonth ?? fallbackMonth,
    wishlist: shared.wishlist ?? [],
    goals: shared.goals ?? [],
    subscriptions: shared.subscriptions ?? [],
    achievements: shared.achievements ?? [],
    settings: {
      humor: true,
      theme: "sakura",
      dark: false,
      currency: "₹",
      name: "",
      seenMonths: [],
      ...shared.settings,
      seenMonths: shared.settings?.seenMonths ?? [],
    },
  };
}

/** Merge wishlist, goals, subscriptions, etc. without touching categories/expenses. */
export function mergeSharedSections(into: PersistedData, from: PersistedData): PersistedData {
  const a = into.state;
  const b = from.state;
  return {
    currentMonth: into.currentMonth || from.currentMonth,
    state: {
      ...a,
      wishlist: mergeById(a.wishlist, b.wishlist),
      goals: mergeById(a.goals, b.goals),
      subscriptions: mergeById(a.subscriptions, b.subscriptions),
      achievements: [...new Set([...a.achievements, ...b.achievements])],
      settings: {
        ...b.settings,
        ...a.settings,
        seenMonths: [...new Set([...a.settings.seenMonths, ...b.settings.seenMonths])],
      },
    },
  };
}

function mergeById<T extends { id: string }>(local: T[], remote: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of local) map.set(item.id, item);
  for (const item of remote) map.set(item.id, item);
  return [...map.values()];
}

export function isPersistedEmpty(data: PersistedData): boolean {
  const { state } = data;
  return (
    state.categories.length === 0 &&
    state.expenses.length === 0 &&
    state.wishlist.length === 0 &&
    state.goals.length === 0 &&
    state.subscriptions.length === 0
  );
}

export function persistedItemCount(data: PersistedData): number {
  const { state } = data;
  return (
    state.categories.length +
    state.expenses.length +
    state.wishlist.length +
    state.goals.length +
    state.subscriptions.length
  );
}

/** Combine local + remote. Second argument wins on same id. */
export function mergePersistedData(local: PersistedData, remote: PersistedData): PersistedData {
  const l = local.state;
  const r = remote.state;
  const remoteIsNewer = persistedItemCount(remote) >= persistedItemCount(local);

  return {
    currentMonth: remoteIsNewer ? remote.currentMonth : local.currentMonth,
    state: {
      categories: mergeById(l.categories, r.categories),
      expenses: mergeById(l.expenses, r.expenses),
      wishlist: mergeById(l.wishlist, r.wishlist),
      goals: mergeById(l.goals, r.goals),
      subscriptions: mergeById(l.subscriptions, r.subscriptions),
      achievements: [...new Set([...l.achievements, ...r.achievements])],
      settings: {
        ...l.settings,
        ...r.settings,
        seenMonths: [...new Set([...l.settings.seenMonths, ...r.settings.seenMonths])],
      },
    },
  };
}

/** Keep everything from both sides; prefer this device's data on conflicts. */
export function mergePersistedPreferLocal(local: PersistedData, remote: PersistedData): PersistedData {
  if (isPersistedEmpty(local)) return remote;
  if (isPersistedEmpty(remote)) return local;
  return mergePersistedData(remote, local);
}

/** Keep everything from both sides; prefer cloud data on conflicts. */
export function mergePersistedPreferRemote(local: PersistedData, remote: PersistedData): PersistedData {
  if (isPersistedEmpty(local)) return remote;
  if (isPersistedEmpty(remote)) return local;
  return mergePersistedData(local, remote);
}

/** Union merge; never drop items that exist on this device. */
export function mergePersistedKeepLocal(local: PersistedData, remote: PersistedData): PersistedData {
  const merged = mergePersistedPreferLocal(local, remote);
  return mergeSharedSections(merged, local);
}

export function defaultSharedFileData(currentMonth = monthKeyFromDate(new Date())): SharedFileData {
  return {
    currentMonth,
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
}

export function legacyToPersisted(parsed: Partial<PersistedData> & Partial<AppState>): PersistedData {
  const state = parsed.state ?? parsed;
  return {
    currentMonth: parsed.currentMonth ?? monthKeyFromDate(new Date()),
    state: {
      categories: state.categories ?? [],
      expenses: state.expenses ?? [],
      wishlist: state.wishlist ?? [],
      goals: state.goals ?? [],
      subscriptions: state.subscriptions ?? [],
      achievements: state.achievements ?? [],
      settings: state.settings ?? {
        humor: true,
        theme: "sakura",
        dark: false,
        currency: "₹",
        name: "",
        seenMonths: [],
      },
    },
  };
}
