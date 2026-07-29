import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AppState, Category, Expense, Goal, Settings, Subscription, WishlistItem } from "./types";

const STORAGE_KEY = "budget-bestie-v1";

const defaultState: AppState = {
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

function loadState(): AppState {
  if (typeof window === "undefined") return defaultState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw);
    return { ...defaultState, ...parsed, settings: { ...defaultState.settings, ...(parsed.settings ?? {}) } };
  } catch {
    return defaultState;
  }
}

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function monthKey(d: Date | string = new Date()): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

interface Ctx {
  state: AppState;
  currentMonth: string;
  setCurrentMonth: (m: string) => void;
  addCategory: (c: Omit<Category, "id" | "createdMonth">) => void;
  updateCategory: (id: string, patch: Partial<Category>) => void;
  deleteCategory: (id: string) => void;
  copyCategoriesFrom: (fromMonth: string, toMonth: string) => void;
  addExpense: (e: Omit<Expense, "id">) => Expense;
  updateExpense: (id: string, patch: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  restoreExpense: (e: Expense) => void;
  addWishlist: (w: Omit<WishlistItem, "id" | "saved" | "purchased">) => void;
  updateWishlist: (id: string, patch: Partial<WishlistItem>) => void;
  deleteWishlist: (id: string) => void;
  addGoal: (g: Omit<Goal, "id" | "saved" | "completed">) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  addSubscription: (s: Omit<Subscription, "id">) => void;
  updateSubscription: (id: string, patch: Partial<Subscription>) => void;
  deleteSubscription: (id: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  markMonthSeen: (m: string) => void;
  exportData: () => string;
  importData: (json: string) => boolean;
  resetMonth: (m: string) => void;
  resetAll: () => void;
  categoriesForMonth: (m: string) => Category[];
  expensesForMonth: (m: string) => Expense[];
  spentByCategory: (categoryId: string, m: string) => number;
}

const BudgetContext = createContext<Ctx | null>(null);

export function BudgetProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [hydrated, setHydrated] = useState(false);
  const [currentMonth, setCurrentMonth] = useState<string>(monthKey());

  useEffect(() => {
    setState(loadState());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state, hydrated]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = state.settings.theme;
    document.documentElement.classList.toggle("dark", state.settings.dark || state.settings.theme === "midnight");
  }, [state.settings.theme, state.settings.dark]);

  const update = useCallback((mut: (s: AppState) => AppState) => {
    setState((prev) => mut(prev));
  }, []);

  const api: Ctx = useMemo(() => ({
    state,
    currentMonth,
    setCurrentMonth,
    addCategory: (c) => update((s) => ({ ...s, categories: [...s.categories, { ...c, id: uid(), createdMonth: currentMonth }] })),
    updateCategory: (id, patch) => update((s) => ({ ...s, categories: s.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    deleteCategory: (id) => update((s) => ({ ...s, categories: s.categories.filter((c) => c.id !== id) })),
    copyCategoriesFrom: (fromMonth, toMonth) => update((s) => {
      const existingNames = new Set(s.categories.filter((c) => c.createdMonth === toMonth).map((c) => c.name));
      const toCopy = s.categories.filter((c) => c.createdMonth === fromMonth && !existingNames.has(c.name));
      const copies = toCopy.map((c) => ({ ...c, id: uid(), createdMonth: toMonth }));
      return { ...s, categories: [...s.categories, ...copies] };
    }),
    addExpense: (e) => {
      const withId = { ...e, id: uid() };
      update((s) => ({ ...s, expenses: [withId, ...s.expenses] }));
      return withId;
    },
    updateExpense: (id, patch) => update((s) => ({ ...s, expenses: s.expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
    deleteExpense: (id) => update((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) })),
    restoreExpense: (e) => update((s) => ({ ...s, expenses: [e, ...s.expenses] })),
    addWishlist: (w) => update((s) => ({ ...s, wishlist: [...s.wishlist, { ...w, id: uid(), saved: 0, purchased: false }] })),
    updateWishlist: (id, patch) => update((s) => ({ ...s, wishlist: s.wishlist.map((w) => (w.id === id ? { ...w, ...patch } : w)) })),
    deleteWishlist: (id) => update((s) => ({ ...s, wishlist: s.wishlist.filter((w) => w.id !== id) })),
    addGoal: (g) => update((s) => ({ ...s, goals: [...s.goals, { ...g, id: uid(), saved: 0, completed: false }] })),
    updateGoal: (id, patch) => update((s) => ({ ...s, goals: s.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)) })),
    deleteGoal: (id) => update((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) })),
    addSubscription: (sub) => update((s) => ({ ...s, subscriptions: [...s.subscriptions, { ...sub, id: uid() }] })),
    updateSubscription: (id, patch) => update((s) => ({ ...s, subscriptions: s.subscriptions.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
    deleteSubscription: (id) => update((s) => ({ ...s, subscriptions: s.subscriptions.filter((x) => x.id !== id) })),
    updateSettings: (patch) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    markMonthSeen: (m) => update((s) => (s.settings.seenMonths.includes(m) ? s : { ...s, settings: { ...s.settings, seenMonths: [...s.settings.seenMonths, m] } })),
    exportData: () => JSON.stringify(state, null, 2),
    importData: (json) => {
      try {
        const parsed = JSON.parse(json);
        setState({ ...defaultState, ...parsed, settings: { ...defaultState.settings, ...(parsed.settings ?? {}) } });
        return true;
      } catch {
        return false;
      }
    },
    resetMonth: (m) => update((s) => ({
      ...s,
      categories: s.categories.filter((c) => c.createdMonth !== m),
      expenses: s.expenses.filter((e) => monthKey(e.date) !== m),
    })),
    resetAll: () => setState({ ...defaultState, settings: state.settings }),
    categoriesForMonth: (m) => state.categories.filter((c) => c.createdMonth === m),
    expensesForMonth: (m) => state.expenses.filter((e) => monthKey(e.date) === m),
    spentByCategory: (categoryId, m) =>
      state.expenses.filter((e) => e.categoryId === categoryId && monthKey(e.date) === m).reduce((a, b) => a + b.amount, 0),
  }), [state, currentMonth, update]);

  return <BudgetContext.Provider value={api}>{children}</BudgetContext.Provider>;
}

export function useBudget() {
  const ctx = useContext(BudgetContext);
  if (!ctx) throw new Error("useBudget must be used inside BudgetProvider");
  return ctx;
}

export function formatMoney(amount: number, currency = "₹") {
  return `${currency}${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
}

export function prettyMonth(m: string) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1, 1);
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export function shiftMonth(m: string, delta: number) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + delta, 1);
  return monthKey(d);
}
