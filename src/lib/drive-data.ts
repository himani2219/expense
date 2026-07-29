import type { PersistedData } from "./persisted";
import type { AppState, Category, Expense, Settings } from "./types";

export const SHARED_FILE_NAME = "budget-shared.json";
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
  const categories: Category[] = [];
  const expenses: Expense[] = [];
  for (const mf of monthFiles) {
    categories.push(...mf.categories);
    expenses.push(...mf.expenses);
  }
  return {
    currentMonth: shared.currentMonth,
    state: {
      categories,
      expenses,
      wishlist: shared.wishlist,
      goals: shared.goals,
      subscriptions: shared.subscriptions,
      achievements: shared.achievements,
      settings: shared.settings,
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
