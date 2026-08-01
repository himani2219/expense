import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { isGoogleConfigured, signInWithGoogle, signOutGoogle } from "./drive-auth";
import { isPersistedEmpty, mergePersistedKeepLocal, mergePersistedPreferRemote } from "./drive-data";
import { getKnownModifiedTime, loadFromDrive, saveToDrive, type SyncStatus } from "./drive-sync";
import {
  defaultState,
  getLastSyncAt,
  getLastSyncError,
  getStoredDriveUrl,
  isGoogleConnected,
  loadFromLocalStorage,
  saveToLocalStorage,
  setGoogleConnected,
  setLastSyncAt,
  setLastSyncError,
  type PersistedData,
} from "./persisted";
import {
  applySubscriptionCharges,
  chargeSubscription,
  subscriptionSpendInMonth,
  subscriptionsDueCount,
  totalMonthlyEquivalent,
} from "./subscriptions";
import type { AppState, Category, Expense, Goal, Settings, Subscription, WishlistItem } from "./types";

const SAVE_DEBOUNCE_MS = 400;

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function readLocalSnapshot(): PersistedData {
  if (typeof window === "undefined") {
    return { state: defaultState, currentMonth: monthKey() };
  }
  return loadFromLocalStorage();
}

export function monthKey(d: Date | string = new Date()): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

interface Ctx {
  state: AppState;
  hydrated: boolean;
  currentMonth: string;
  syncStatus: SyncStatus;
  googleConnected: boolean;
  googleConfigured: boolean;
  lastSyncAt: string | null;
  lastSyncError: string | null;
  driveFileUrl: string | null;
  setCurrentMonth: (m: string) => void;
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => void;
  syncNow: () => Promise<void>;
  pullFromDrive: () => Promise<void>;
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
  subscriptionMonthlyTotal: () => number;
  subscriptionSpendInMonth: (m?: string) => number;
  subscriptionsDueCount: () => number;
  processDueSubscriptions: () => number;
  logSubscriptionCharge: (id: string) => boolean;
}

const BudgetContext = createContext<Ctx | null>(null);

export function BudgetProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => readLocalSnapshot(), []);
  const [state, setState] = useState<AppState>(initial.state);
  const [currentMonth, setCurrentMonthState] = useState<string>(initial.currentMonth);
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [googleConnected, setGoogleConnectedState] = useState(false);
  const [lastSyncAt, setLastSyncAtState] = useState<string | null>(null);
  const [lastSyncError, setLastSyncErrorState] = useState<string | null>(null);
  const [driveFileUrl, setDriveFileUrlState] = useState<string | null>(null);

  const skipNextDriveSave = useRef(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const knownModifiedTime = useRef<string | null>(null);
  const syncErrorToastAt = useRef(0);
  const driveBootstrapComplete = useRef(false);
  const subscriptionsProcessed = useRef(false);
  const currentMonthRef = useRef(currentMonth);
  currentMonthRef.current = currentMonth;

  const persistSnapshot = useCallback((nextState: AppState, month = currentMonthRef.current) => {
    saveToLocalStorage({ state: nextState, currentMonth: month });
  }, []);

  const applyData = useCallback((data: PersistedData) => {
    setState(data.state);
    setCurrentMonthState(data.currentMonth);
    currentMonthRef.current = data.currentMonth;
    persistSnapshot(data.state, data.currentMonth);
  }, [persistSnapshot]);

  const refreshSyncMeta = useCallback(() => {
    setLastSyncAtState(getLastSyncAt());
    setLastSyncErrorState(getLastSyncError());
    setDriveFileUrlState(getStoredDriveUrl());
  }, []);

  const applyRemote = useCallback((
    remote: PersistedData,
    modifiedTime: string,
    webViewLink: string,
    prefer: "local" | "remote" = "local",
  ) => {
    const local = readLocalSnapshot();
    const merged = prefer === "remote"
      ? mergePersistedPreferRemote(local, remote)
      : mergePersistedKeepLocal(local, remote);
    knownModifiedTime.current = modifiedTime;
    applyData(merged);
    setDriveFileUrlState(webViewLink);
    setLastSyncAt(new Date().toISOString());
    refreshSyncMeta();
    return merged;
  }, [applyData, refreshSyncMeta]);

  const pushToDrive = useCallback(async (data: PersistedData, showToast = false) => {
    if (!isGoogleConnected()) return;
    setSyncStatus("syncing");
    try {
      const result = await saveToDrive(data);
      knownModifiedTime.current = result.modifiedTime;
      const final = mergePersistedKeepLocal(data, result.data);
      skipNextDriveSave.current = true;
      applyData(final);
      setLastSyncAt(new Date().toISOString());
      setDriveFileUrlState(result.webViewLink);
      refreshSyncMeta();
      setSyncStatus(navigator.onLine ? "synced" : "offline");
      if (showToast) {
        toast.success(`Saved to "${result.folderName}" folder in Google Drive`, {
          action: result.webViewLink
            ? { label: "Open folder", onClick: () => window.open(result.webViewLink, "_blank") }
            : undefined,
        });
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown sync error";
      console.error("Drive sync failed:", error);
      setLastSyncError(message);
      refreshSyncMeta();
      setSyncStatus("error");
      if (showToast || Date.now() - syncErrorToastAt.current > 30_000) {
        syncErrorToastAt.current = Date.now();
        toast.error(`Google Drive sync failed: ${message}`);
      }
    }
  }, [applyData, refreshSyncMeta]);

  const setCurrentMonth = useCallback((m: string) => {
    currentMonthRef.current = m;
    setCurrentMonthState(m);
    setState((prev) => {
      persistSnapshot(prev, m);
      return prev;
    });
  }, [persistSnapshot]);

  useEffect(() => {
    setGoogleConnectedState(isGoogleConnected());
    refreshSyncMeta();
    setHydrated(true);

    if (!isGoogleConfigured() || !isGoogleConnected()) {
      driveBootstrapComplete.current = true;
      setSyncStatus("offline");
      return;
    }

    let cancelled = false;
    setSyncStatus("loading");

    (async () => {
      try {
        const outcome = await loadFromDrive(true);
        if (cancelled) return;

        if (outcome.status === "loaded") {
          applyRemote(outcome.data, outcome.modifiedTime, outcome.webViewLink, "local");
          setSyncStatus("synced");
        } else if (outcome.status === "empty") {
          knownModifiedTime.current = getKnownModifiedTime();
          const local = readLocalSnapshot();
          if (!isPersistedEmpty(local)) {
            await pushToDrive(local);
          } else {
            setSyncStatus("synced");
          }
        } else {
          knownModifiedTime.current = getKnownModifiedTime();
          setSyncStatus("offline");
        }
      } catch (error) {
        console.error("Failed to load from Drive:", error);
        if (!cancelled) setSyncStatus("error");
      } finally {
        if (!cancelled) driveBootstrapComplete.current = true;
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyRemote, pushToDrive, refreshSyncMeta]);

  useEffect(() => {
    if (!hydrated) return;
    persistSnapshot(state, currentMonth);

    if (skipNextDriveSave.current) {
      skipNextDriveSave.current = false;
      return;
    }
    if (!driveBootstrapComplete.current) return;
    if (!isGoogleConnected()) return;

    const data = { state, currentMonth };
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void pushToDrive(data);
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(saveTimer.current);
  }, [state, currentMonth, hydrated, persistSnapshot, pushToDrive]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = state.settings.theme;
    document.documentElement.classList.toggle("dark", state.settings.dark || state.settings.theme === "midnight");
  }, [state.settings.theme, state.settings.dark]);

  const handleSignIn = useCallback(async () => {
    setSyncStatus("loading");
    driveBootstrapComplete.current = false;
    try {
      await signInWithGoogle();
      setGoogleConnected(true);
      setGoogleConnectedState(true);

      const outcome = await loadFromDrive(true);

      if (outcome.status === "loaded") {
        const merged = applyRemote(outcome.data, outcome.modifiedTime, outcome.webViewLink, "local");
        setSyncStatus("synced");
        driveBootstrapComplete.current = true;
        toast.success(`Loaded from Google Drive (${outcome.monthFileCount} month file${outcome.monthFileCount === 1 ? "" : "s"}) 🌸`);
        if (!isPersistedEmpty(merged)) {
          await pushToDrive(merged);
        }
      } else if (outcome.status === "empty") {
        driveBootstrapComplete.current = true;
        const local = readLocalSnapshot();
        if (!isPersistedEmpty(local)) {
          await pushToDrive(local, true);
        } else {
          setSyncStatus("synced");
          toast.info("Signed in — no backup in Drive yet. Your data will upload when you add something.");
        }
      } else {
        driveBootstrapComplete.current = true;
        setSyncStatus("error");
        toast.error("Signed in but could not reach Google Drive. Try Sync now.");
      }
    } catch (error) {
      driveBootstrapComplete.current = true;
      const message = error instanceof Error ? error.message : "Sign-in failed";
      console.error("Google sign-in failed:", error);
      setLastSyncError(message);
      refreshSyncMeta();
      setSyncStatus("error");
      toast.error(message);
    }
  }, [applyRemote, pushToDrive, refreshSyncMeta]);

  const handleSignOut = useCallback(() => {
    signOutGoogle();
    setGoogleConnected(false);
    setGoogleConnectedState(false);
    knownModifiedTime.current = null;
    setSyncStatus("offline");
    refreshSyncMeta();
    toast("Signed out — data stays on this device");
  }, [refreshSyncMeta]);

  const pullFromDrive = useCallback(async () => {
    if (!isGoogleConnected()) {
      await handleSignIn();
      return;
    }
    setSyncStatus("loading");
    try {
      const outcome = await loadFromDrive(true);
      if (outcome.status === "loaded") {
        applyRemote(outcome.data, outcome.modifiedTime, outcome.webViewLink, "remote");
        setSyncStatus("synced");
        toast.success("Downloaded latest from Google Drive");
      } else if (outcome.status === "empty") {
        setSyncStatus("synced");
        toast.info("No backup found in Google Drive yet");
      } else {
        setSyncStatus("error");
        toast.error("Could not download — sign in again");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Download failed";
      setLastSyncError(message);
      refreshSyncMeta();
      setSyncStatus("error");
      toast.error(message);
    }
  }, [applyRemote, handleSignIn, refreshSyncMeta]);

  const syncNow = useCallback(async () => {
    if (!isGoogleConnected()) {
      await handleSignIn();
      return;
    }
    setSyncStatus("loading");
    try {
      const outcome = await loadFromDrive(true);

      if (outcome.status === "loaded") {
        const merged = applyRemote(outcome.data, outcome.modifiedTime, outcome.webViewLink, "local");
        if (!isPersistedEmpty(merged)) {
          await pushToDrive(merged, true);
        } else {
          setSyncStatus("synced");
          toast.info("Nothing to sync yet");
        }
      } else if (outcome.status === "empty") {
        const local = readLocalSnapshot();
        if (!isPersistedEmpty(local)) {
          await pushToDrive(local, true);
        } else {
          setSyncStatus("synced");
          toast.info("No data on this device or in Google Drive");
        }
      } else {
        setSyncStatus("error");
        toast.error("Could not reach Google Drive — try signing in again");
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Sync failed";
      console.error("Manual sync failed:", error);
      setLastSyncError(message);
      refreshSyncMeta();
      setSyncStatus("error");
      toast.error(message);
    }
  }, [applyRemote, handleSignIn, pushToDrive, refreshSyncMeta]);

  const update = useCallback((mut: (s: AppState) => AppState) => {
    setState((prev) => {
      const next = mut(prev);
      persistSnapshot(next, currentMonthRef.current);
      return next;
    });
  }, [persistSnapshot]);

  const processDueSubscriptions = useCallback(() => {
    let logged: { name: string; amount: number }[] = [];
    update((s) => {
      const result = applySubscriptionCharges(s, uid);
      logged = result.logged;
      return result.state;
    });
    if (logged.length > 0) {
      toast.success(
        `Logged ${logged.length} subscription charge${logged.length === 1 ? "" : "s"}: ${logged.map((l) => l.name).join(", ")}`,
      );
    }
    return logged.length;
  }, [update]);

  const logSubscriptionCharge = useCallback((id: string) => {
    let logged: { name: string; amount: number } | null = null;
    update((s) => {
      const result = chargeSubscription(s, id, uid);
      logged = result.logged;
      return result.state;
    });
    if (logged) {
      toast.success(`Logged ${logged.name} — ${formatMoney(logged.amount, state.settings.currency)}`);
      return true;
    }
    toast.info("Already logged for this billing date");
    return false;
  }, [update, state.settings.currency]);

  useEffect(() => {
    if (!hydrated || subscriptionsProcessed.current) return;
    subscriptionsProcessed.current = true;
    processDueSubscriptions();
  }, [hydrated, processDueSubscriptions]);

  const api: Ctx = useMemo(() => ({
    state,
    hydrated,
    currentMonth,
    syncStatus,
    googleConnected,
    googleConfigured: isGoogleConfigured(),
    lastSyncAt,
    lastSyncError,
    driveFileUrl,
    setCurrentMonth,
    signInWithGoogle: handleSignIn,
    signOutGoogle: handleSignOut,
    syncNow,
    pullFromDrive,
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
    exportData: () => JSON.stringify({ state, currentMonth }, null, 2),
    importData: (json) => {
      try {
        const parsed = JSON.parse(json) as Partial<PersistedData> & Partial<AppState>;
        const importedState = parsed.state ?? parsed;
        const next = { ...defaultState, ...importedState, settings: { ...defaultState.settings, ...(importedState.settings ?? {}) } };
        setState(next);
        if (parsed.currentMonth) {
          setCurrentMonthState(parsed.currentMonth);
          currentMonthRef.current = parsed.currentMonth;
        }
        persistSnapshot(next, parsed.currentMonth ?? currentMonthRef.current);
        skipNextDriveSave.current = false;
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
    resetAll: () => {
      const next = { ...defaultState, settings: state.settings };
      setState(next);
      setCurrentMonthState(monthKey());
      currentMonthRef.current = monthKey();
      persistSnapshot(next, monthKey());
    },
    categoriesForMonth: (m) => state.categories.filter((c) => c.createdMonth === m),
    expensesForMonth: (m) => state.expenses.filter((e) => monthKey(e.date) === m),
    spentByCategory: (categoryId, m) =>
      state.expenses.filter((e) => e.categoryId === categoryId && monthKey(e.date) === m).reduce((a, b) => a + b.amount, 0),
    subscriptionMonthlyTotal: () => totalMonthlyEquivalent(state.subscriptions),
    subscriptionSpendInMonth: (m) => subscriptionSpendInMonth(state.expenses, m ?? currentMonth),
    subscriptionsDueCount: () => subscriptionsDueCount(state.subscriptions),
    processDueSubscriptions,
    logSubscriptionCharge,
  }), [state, hydrated, currentMonth, syncStatus, googleConnected, lastSyncAt, lastSyncError, driveFileUrl, handleSignIn, handleSignOut, syncNow, pullFromDrive, update, setCurrentMonth, persistSnapshot, processDueSubscriptions, logSubscriptionCharge]);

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
