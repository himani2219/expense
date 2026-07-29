import { QueryClientProvider, QueryClient } from "@tanstack/react-query";
import { useRouterState, Outlet, Link, createRootRouteWithContext, useRouter, HeadContent, Scripts, createFileRoute, lazyRouteComponent, createRouter } from "@tanstack/react-router";
import { jsx, jsxs } from "react/jsx-runtime";
import * as React from "react";
import { useState, useRef, useCallback, useEffect, useMemo, createContext, useContext } from "react";
import { toast, Toaster as Toaster$1 } from "sonner";
import { X, ChevronDown, Check, ChevronUp, Plus, Home, Receipt, Sparkles, CalendarDays, Menu } from "lucide-react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cva } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import * as SelectPrimitive from "@radix-ui/react-select";
const appCss = "/assets/style-D1Jjb2nG.css";
function reportLovableError(error, context = {}) {
  if (typeof window === "undefined") return;
  window.__lovableEvents?.captureException?.(
    error,
    {
      source: "react_error_boundary",
      route: window.location.pathname,
      ...context
    },
    {
      mechanism: "react_error_boundary",
      handled: false,
      severity: "error"
    }
  );
  const message = error instanceof Response ? `Response ${error.status}${error.url ? ` at ${error.url}` : ""}` : error instanceof Error ? error.message : String(error);
  window.__lovableReportRuntimeError?.({
    message,
    stack: error instanceof Error ? error.stack : void 0,
    filename: window.location.pathname
  });
}
let cachedToken = null;
let tokenExpiresAt = 0;
function getClientId() {
  return "";
}
function isGoogleConfigured() {
  return getClientId().length > 0;
}
function requestToken(prompt) {
  return Promise.reject(new Error("Google Client ID is not configured"));
}
async function getAccessToken(options) {
  if (!isGoogleConfigured()) return null;
  if (cachedToken && Date.now() < tokenExpiresAt) {
    return cachedToken;
  }
  try {
    return await requestToken(options?.interactive ? "consent" : "");
  } catch {
    if (!options?.interactive) return null;
    return requestToken();
  }
}
async function signInWithGoogle() {
  const token = await getAccessToken({ interactive: true });
  if (!token) throw new Error("Could not sign in with Google");
  return token;
}
function signOutGoogle() {
  if (cachedToken && window.google?.accounts?.oauth2) {
    window.google.accounts.oauth2.revoke(cachedToken, () => {
    });
  }
  cachedToken = null;
  tokenExpiresAt = 0;
}
const STORAGE_KEY = "budget-bestie-v1";
const DRIVE_FILE_ID_KEY = "budget-bestie-drive-file-id";
const DRIVE_MODIFIED_KEY = "budget-bestie-drive-modified";
const GOOGLE_CONNECTED_KEY = "budget-bestie-google-connected";
const defaultState = {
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
    seenMonths: []
  }
};
function monthKey$1(d = /* @__PURE__ */ new Date()) {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
function normalizePersisted(parsed) {
  const state = parsed.state ?? parsed;
  return {
    state: {
      ...defaultState,
      ...state,
      settings: { ...defaultState.settings, ...state.settings ?? {} }
    },
    currentMonth: parsed.currentMonth ?? monthKey$1()
  };
}
function loadFromLocalStorage() {
  if (typeof window === "undefined") {
    return { state: defaultState, currentMonth: monthKey$1() };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: defaultState, currentMonth: monthKey$1() };
    return normalizePersisted(JSON.parse(raw));
  } catch {
    return { state: defaultState, currentMonth: monthKey$1() };
  }
}
function saveToLocalStorage(data) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
  }
}
function getStoredFileId() {
  return localStorage.getItem(DRIVE_FILE_ID_KEY);
}
function setStoredFileId(fileId) {
  localStorage.setItem(DRIVE_FILE_ID_KEY, fileId);
}
function getStoredModifiedTime() {
  return localStorage.getItem(DRIVE_MODIFIED_KEY);
}
function setStoredModifiedTime(modifiedTime) {
  localStorage.setItem(DRIVE_MODIFIED_KEY, modifiedTime);
}
function isGoogleConnected() {
  return localStorage.getItem(GOOGLE_CONNECTED_KEY) === "true";
}
function setGoogleConnected(connected) {
  if (connected) {
    localStorage.setItem(GOOGLE_CONNECTED_KEY, "true");
  } else {
    localStorage.removeItem(GOOGLE_CONNECTED_KEY);
    localStorage.removeItem(DRIVE_FILE_ID_KEY);
    localStorage.removeItem(DRIVE_MODIFIED_KEY);
  }
}
const BUDGET_FILE_NAME = "budget-bestie.json";
async function driveFetch(path, token, init) {
  const response = await fetch(`https://www.googleapis.com/drive/v3${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...init?.headers
    }
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(`Drive API error (${response.status}): ${body || response.statusText}`);
  }
  return response;
}
async function findBudgetFile(token) {
  const storedId = getStoredFileId();
  if (storedId) {
    try {
      const meta = await driveFetch(
        `/files/${storedId}?fields=id,modifiedTime,name,trashed`,
        token
      );
      const file2 = await meta.json();
      if (!file2.trashed) return { id: file2.id, modifiedTime: file2.modifiedTime };
    } catch {
    }
  }
  const query = encodeURIComponent(`name='${BUDGET_FILE_NAME}' and trashed=false`);
  const list = await driveFetch(`/files?q=${query}&fields=files(id,modifiedTime)&spaces=drive`, token);
  const result = await list.json();
  const file = result.files[0];
  return file ? { id: file.id, modifiedTime: file.modifiedTime } : null;
}
async function loadFromDrive(interactive = false) {
  const token = await getAccessToken({ interactive });
  if (!token) return null;
  const file = await findBudgetFile(token);
  if (!file) return null;
  const content = await driveFetch(`/files/${file.id}?alt=media`, token);
  const text = await content.text();
  const parsed = JSON.parse(text);
  const data = normalizePersisted(parsed);
  setStoredFileId(file.id);
  setStoredModifiedTime(file.modifiedTime);
  return { data, fileId: file.id, modifiedTime: file.modifiedTime };
}
async function saveToDrive(payload, knownModifiedTime) {
  const token = await getAccessToken({ interactive: false });
  if (!token) throw new Error("Not signed in to Google");
  const body = JSON.stringify(payload);
  let file = await findBudgetFile(token);
  if (file && knownModifiedTime && file.modifiedTime !== knownModifiedTime) {
    return { modifiedTime: file.modifiedTime, conflict: true };
  }
  if (file) {
    const response2 = await fetch(
      `https://www.googleapis.com/upload/drive/v3/files/${file.id}?uploadType=media`,
      {
        method: "PATCH",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body
      }
    );
    if (!response2.ok) {
      const err = await response2.text().catch(() => "");
      throw new Error(`Drive upload failed (${response2.status}): ${err}`);
    }
    const updated = await response2.json();
    setStoredFileId(updated.id);
    setStoredModifiedTime(updated.modifiedTime);
    return { modifiedTime: updated.modifiedTime, conflict: false };
  }
  const boundary = "budget_bestie_boundary";
  const metadata = JSON.stringify({ name: BUDGET_FILE_NAME, mimeType: "application/json" });
  const multipart = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    metadata,
    `--${boundary}`,
    "Content-Type: application/json",
    "",
    body,
    `--${boundary}--`
  ].join("\r\n");
  const response = await fetch(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": `multipart/related; boundary=${boundary}`
      },
      body: multipart
    }
  );
  if (!response.ok) {
    const err = await response.text().catch(() => "");
    throw new Error(`Drive create failed (${response.status}): ${err}`);
  }
  const created = await response.json();
  setStoredFileId(created.id);
  setStoredModifiedTime(created.modifiedTime);
  return { modifiedTime: created.modifiedTime, conflict: false };
}
function getKnownModifiedTime() {
  return getStoredModifiedTime();
}
const SAVE_DEBOUNCE_MS = 400;
function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
function monthKey(d = /* @__PURE__ */ new Date()) {
  const date = typeof d === "string" ? new Date(d) : d;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}
const BudgetContext = createContext(null);
function BudgetProvider({ children }) {
  const [state, setState] = useState(defaultState);
  const [currentMonth, setCurrentMonth] = useState(() => monthKey());
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState("idle");
  const [googleConnected, setGoogleConnectedState] = useState(false);
  const skipNextSave = useRef(true);
  const saveTimer = useRef(void 0);
  const knownModifiedTime = useRef(null);
  const applyData = useCallback((data) => {
    setState(data.state);
    setCurrentMonth(data.currentMonth);
  }, []);
  const persistLocally = useCallback((data) => {
    saveToLocalStorage(data);
  }, []);
  const pushToDrive = useCallback(async (data, showToast = false) => {
    if (!isGoogleConnected()) return;
    setSyncStatus("syncing");
    try {
      const result = await saveToDrive(data, knownModifiedTime.current);
      if (result.conflict) {
        setSyncStatus("conflict");
        const remote = await loadFromDrive(true);
        if (remote) {
          knownModifiedTime.current = remote.modifiedTime;
          applyData(remote.data);
          saveToLocalStorage(remote.data);
          toast.info("Synced newer data from another device");
        }
        return;
      }
      knownModifiedTime.current = result.modifiedTime;
      setStoredModifiedTime(result.modifiedTime);
      setSyncStatus(navigator.onLine ? "synced" : "offline");
      if (showToast) toast.success("Synced to Google Drive ✨");
    } catch (error) {
      console.error("Drive sync failed:", error);
      setSyncStatus("error");
      if (showToast) toast.error("Could not sync to Google Drive");
    }
  }, [applyData]);
  useEffect(() => {
    const local = loadFromLocalStorage();
    applyData(local);
    setGoogleConnectedState(isGoogleConnected());
    setHydrated(true);
    if (!isGoogleConfigured() || !isGoogleConnected()) {
      setSyncStatus(navigator.onLine ? "offline" : "offline");
      return;
    }
    let cancelled = false;
    setSyncStatus("loading");
    (async () => {
      try {
        const remote = await loadFromDrive(false);
        if (cancelled) return;
        if (remote) {
          knownModifiedTime.current = remote.modifiedTime;
          applyData(remote.data);
          saveToLocalStorage(remote.data);
          setSyncStatus("synced");
        } else {
          knownModifiedTime.current = getKnownModifiedTime();
          await pushToDrive(local);
        }
      } catch (error) {
        console.error("Failed to load from Drive:", error);
        if (!cancelled) setSyncStatus("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyData, pushToDrive]);
  useEffect(() => {
    if (!hydrated) return;
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    const data = { state, currentMonth };
    persistLocally(data);
    if (!isGoogleConnected()) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void pushToDrive(data);
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(saveTimer.current);
  }, [state, currentMonth, hydrated, persistLocally, pushToDrive]);
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = state.settings.theme;
    document.documentElement.classList.toggle("dark", state.settings.dark || state.settings.theme === "midnight");
  }, [state.settings.theme, state.settings.dark]);
  const handleSignIn = useCallback(async () => {
    setSyncStatus("loading");
    try {
      await signInWithGoogle();
      setGoogleConnected(true);
      setGoogleConnectedState(true);
      const local = loadFromLocalStorage();
      const remote = await loadFromDrive(true);
      if (remote) {
        knownModifiedTime.current = remote.modifiedTime;
        applyData(remote.data);
        saveToLocalStorage(remote.data);
        setSyncStatus("synced");
        toast.success("Signed in — loaded from Google Drive 🌸");
      } else {
        knownModifiedTime.current = null;
        await pushToDrive(local, true);
      }
    } catch (error) {
      console.error("Google sign-in failed:", error);
      setSyncStatus("error");
      toast.error("Could not sign in with Google");
    }
  }, [applyData, pushToDrive]);
  const handleSignOut = useCallback(() => {
    signOutGoogle();
    setGoogleConnected(false);
    setGoogleConnectedState(false);
    knownModifiedTime.current = null;
    setSyncStatus("offline");
    toast("Signed out — data stays on this device");
  }, []);
  const syncNow = useCallback(async () => {
    if (!isGoogleConnected()) {
      await handleSignIn();
      return;
    }
    setSyncStatus("loading");
    try {
      const remote = await loadFromDrive(true);
      const local = loadFromLocalStorage();
      if (remote && knownModifiedTime.current && remote.modifiedTime !== knownModifiedTime.current) {
        knownModifiedTime.current = remote.modifiedTime;
        applyData(remote.data);
        saveToLocalStorage(remote.data);
        toast.info("Pulled latest from Google Drive");
      } else {
        await pushToDrive(local, true);
      }
    } catch (error) {
      console.error("Manual sync failed:", error);
      setSyncStatus("error");
      toast.error("Sync failed");
    }
  }, [applyData, handleSignIn, pushToDrive]);
  const update = useCallback((mut) => {
    setState((prev) => mut(prev));
  }, []);
  const api = useMemo(() => ({
    state,
    hydrated,
    currentMonth,
    syncStatus,
    googleConnected,
    googleConfigured: isGoogleConfigured(),
    setCurrentMonth,
    signInWithGoogle: handleSignIn,
    signOutGoogle: handleSignOut,
    syncNow,
    addCategory: (c) => update((s) => ({ ...s, categories: [...s.categories, { ...c, id: uid(), createdMonth: currentMonth }] })),
    updateCategory: (id, patch) => update((s) => ({ ...s, categories: s.categories.map((c) => c.id === id ? { ...c, ...patch } : c) })),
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
    updateExpense: (id, patch) => update((s) => ({ ...s, expenses: s.expenses.map((e) => e.id === id ? { ...e, ...patch } : e) })),
    deleteExpense: (id) => update((s) => ({ ...s, expenses: s.expenses.filter((e) => e.id !== id) })),
    restoreExpense: (e) => update((s) => ({ ...s, expenses: [e, ...s.expenses] })),
    addWishlist: (w) => update((s) => ({ ...s, wishlist: [...s.wishlist, { ...w, id: uid(), saved: 0, purchased: false }] })),
    updateWishlist: (id, patch) => update((s) => ({ ...s, wishlist: s.wishlist.map((w) => w.id === id ? { ...w, ...patch } : w) })),
    deleteWishlist: (id) => update((s) => ({ ...s, wishlist: s.wishlist.filter((w) => w.id !== id) })),
    addGoal: (g) => update((s) => ({ ...s, goals: [...s.goals, { ...g, id: uid(), saved: 0, completed: false }] })),
    updateGoal: (id, patch) => update((s) => ({ ...s, goals: s.goals.map((g) => g.id === id ? { ...g, ...patch } : g) })),
    deleteGoal: (id) => update((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id) })),
    addSubscription: (sub) => update((s) => ({ ...s, subscriptions: [...s.subscriptions, { ...sub, id: uid() }] })),
    updateSubscription: (id, patch) => update((s) => ({ ...s, subscriptions: s.subscriptions.map((x) => x.id === id ? { ...x, ...patch } : x) })),
    deleteSubscription: (id) => update((s) => ({ ...s, subscriptions: s.subscriptions.filter((x) => x.id !== id) })),
    updateSettings: (patch) => update((s) => ({ ...s, settings: { ...s.settings, ...patch } })),
    markMonthSeen: (m) => update((s) => s.settings.seenMonths.includes(m) ? s : { ...s, settings: { ...s.settings, seenMonths: [...s.settings.seenMonths, m] } }),
    exportData: () => JSON.stringify({ state, currentMonth }, null, 2),
    importData: (json) => {
      try {
        const parsed = JSON.parse(json);
        const importedState = parsed.state ?? parsed;
        setState({ ...defaultState, ...importedState, settings: { ...defaultState.settings, ...importedState.settings ?? {} } });
        if (parsed.currentMonth) setCurrentMonth(parsed.currentMonth);
        skipNextSave.current = false;
        return true;
      } catch {
        return false;
      }
    },
    resetMonth: (m) => update((s) => ({
      ...s,
      categories: s.categories.filter((c) => c.createdMonth !== m),
      expenses: s.expenses.filter((e) => monthKey(e.date) !== m)
    })),
    resetAll: () => {
      setState({ ...defaultState, settings: state.settings });
      setCurrentMonth(monthKey());
    },
    categoriesForMonth: (m) => state.categories.filter((c) => c.createdMonth === m),
    expensesForMonth: (m) => state.expenses.filter((e) => monthKey(e.date) === m),
    spentByCategory: (categoryId, m) => state.expenses.filter((e) => e.categoryId === categoryId && monthKey(e.date) === m).reduce((a, b) => a + b.amount, 0)
  }), [state, hydrated, currentMonth, syncStatus, googleConnected, handleSignIn, handleSignOut, syncNow, update]);
  return /* @__PURE__ */ jsx(BudgetContext.Provider, { value: api, children });
}
function useBudget() {
  const ctx = useContext(BudgetContext);
  if (!ctx) throw new Error("useBudget must be used inside BudgetProvider");
  return ctx;
}
function formatMoney(amount, currency = "₹") {
  return `${currency}${amount.toLocaleString(void 0, { maximumFractionDigits: 2 })}`;
}
function prettyMonth(m) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1, 1);
  return d.toLocaleDateString(void 0, { month: "long", year: "numeric" });
}
function shiftMonth(m, delta) {
  const [y, mo] = m.split("-").map(Number);
  const d = new Date(y, mo - 1 + delta, 1);
  return monthKey(d);
}
const Toaster = ({ ...props }) => {
  return /* @__PURE__ */ jsx(
    Toaster$1,
    {
      className: "toaster group",
      toastOptions: {
        classNames: {
          toast: "group toast group-[.toaster]:bg-background group-[.toaster]:text-foreground group-[.toaster]:border-border group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-muted-foreground",
          actionButton: "group-[.toast]:bg-primary group-[.toast]:text-primary-foreground",
          cancelButton: "group-[.toast]:bg-muted group-[.toast]:text-muted-foreground"
        }
      },
      ...props
    }
  );
};
function cn(...inputs) {
  return twMerge(clsx(inputs));
}
const Dialog = DialogPrimitive.Root;
const DialogPortal = DialogPrimitive.Portal;
const DialogOverlay = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  DialogPrimitive.Overlay,
  {
    ref,
    className: cn(
      "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    ),
    ...props
  }
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;
const DialogContent = React.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs(DialogPortal, { children: [
  /* @__PURE__ */ jsx(DialogOverlay, {}),
  /* @__PURE__ */ jsxs(
    DialogPrimitive.Content,
    {
      ref,
      className: cn(
        "fixed left-[50%] top-[50%] z-50 grid w-full max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 sm:rounded-lg",
        className
      ),
      ...props,
      children: [
        children,
        /* @__PURE__ */ jsxs(DialogPrimitive.Close, { className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background cursor-pointer transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground", children: [
          /* @__PURE__ */ jsx(X, { className: "h-4 w-4" }),
          /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Close" })
        ] })
      ]
    }
  )
] }));
DialogContent.displayName = DialogPrimitive.Content.displayName;
const DialogHeader = ({ className, ...props }) => /* @__PURE__ */ jsx("div", { className: cn("flex flex-col space-y-1.5 text-center sm:text-left", className), ...props });
DialogHeader.displayName = "DialogHeader";
const DialogFooter = ({ className, ...props }) => /* @__PURE__ */ jsx(
  "div",
  {
    className: cn("flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2", className),
    ...props
  }
);
DialogFooter.displayName = "DialogFooter";
const DialogTitle = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  DialogPrimitive.Title,
  {
    ref,
    className: cn("text-lg font-semibold leading-none tracking-tight", className),
    ...props
  }
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;
const DialogDescription = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  DialogPrimitive.Description,
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;
const Input = React.forwardRef(
  ({ className, type, ...props }, ref) => {
    return /* @__PURE__ */ jsx(
      "input",
      {
        type,
        className: cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        ),
        ref,
        ...props
      }
    );
  }
);
Input.displayName = "Input";
const labelVariants = cva(
  "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
);
const Label = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(LabelPrimitive.Root, { ref, className: cn(labelVariants(), className), ...props }));
Label.displayName = LabelPrimitive.Root.displayName;
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline: "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline"
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-9 w-9"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);
const Button = React.forwardRef(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return /* @__PURE__ */ jsx(Comp, { className: cn(buttonVariants({ variant, size, className })), ref, ...props });
  }
);
Button.displayName = "Button";
const Select = SelectPrimitive.Root;
const SelectValue = SelectPrimitive.Value;
const SelectTrigger = React.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs(
  SelectPrimitive.Trigger,
  {
    ref,
    className: cn(
      "flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background cursor-pointer data-[placeholder]:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
      className
    ),
    ...props,
    children: [
      children,
      /* @__PURE__ */ jsx(SelectPrimitive.Icon, { asChild: true, children: /* @__PURE__ */ jsx(ChevronDown, { className: "h-4 w-4 opacity-50" }) })
    ]
  }
));
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;
const SelectScrollUpButton = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SelectPrimitive.ScrollUpButton,
  {
    ref,
    className: cn("flex cursor-default items-center justify-center py-1", className),
    ...props,
    children: /* @__PURE__ */ jsx(ChevronUp, { className: "h-4 w-4" })
  }
));
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName;
const SelectScrollDownButton = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SelectPrimitive.ScrollDownButton,
  {
    ref,
    className: cn("flex cursor-default items-center justify-center py-1", className),
    ...props,
    children: /* @__PURE__ */ jsx(ChevronDown, { className: "h-4 w-4" })
  }
));
SelectScrollDownButton.displayName = SelectPrimitive.ScrollDownButton.displayName;
const SelectContent = React.forwardRef(({ className, children, position = "popper", ...props }, ref) => /* @__PURE__ */ jsx(SelectPrimitive.Portal, { children: /* @__PURE__ */ jsxs(
  SelectPrimitive.Content,
  {
    ref,
    className: cn(
      "relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-select-content-transform-origin)",
      position === "popper" && "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
      className
    ),
    position,
    ...props,
    children: [
      /* @__PURE__ */ jsx(SelectScrollUpButton, {}),
      /* @__PURE__ */ jsx(
        SelectPrimitive.Viewport,
        {
          className: cn(
            "p-1",
            position === "popper" && "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
          ),
          children
        }
      ),
      /* @__PURE__ */ jsx(SelectScrollDownButton, {})
    ]
  }
) }));
SelectContent.displayName = SelectPrimitive.Content.displayName;
const SelectLabel = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SelectPrimitive.Label,
  {
    ref,
    className: cn("px-2 py-1.5 text-sm font-semibold", className),
    ...props
  }
));
SelectLabel.displayName = SelectPrimitive.Label.displayName;
const SelectItem = React.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ jsxs(
  SelectPrimitive.Item,
  {
    ref,
    className: cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-2 pr-8 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className
    ),
    ...props,
    children: [
      /* @__PURE__ */ jsx("span", { className: "absolute right-2 flex h-3.5 w-3.5 items-center justify-center", children: /* @__PURE__ */ jsx(SelectPrimitive.ItemIndicator, { children: /* @__PURE__ */ jsx(Check, { className: "h-4 w-4" }) }) }),
      /* @__PURE__ */ jsx(SelectPrimitive.ItemText, { children })
    ]
  }
));
SelectItem.displayName = SelectPrimitive.Item.displayName;
const SelectSeparator = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SelectPrimitive.Separator,
  {
    ref,
    className: cn("-mx-1 my-1 h-px bg-muted", className),
    ...props
  }
));
SelectSeparator.displayName = SelectPrimitive.Separator.displayName;
const Textarea = React.forwardRef(
  ({ className, ...props }, ref) => {
    return /* @__PURE__ */ jsx(
      "textarea",
      {
        className: cn(
          "flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        ),
        ref,
        ...props
      }
    );
  }
);
Textarea.displayName = "Textarea";
function say(msg, settings) {
  return settings.humor ? msg.fun : msg.pro;
}
const lines = {
  greeting: (name) => ({
    fun: `Hi ${name || "Bestie"} 🌸`,
    pro: `Welcome back, ${name || "there"}`
  }),
  expenseAdded: (amt, cat) => ({
    fun: `✨ Added ${amt} to ${cat}. Shopping really said 'add to cart.'`,
    pro: `Added ${amt} to ${cat}.`
  }),
  underBudget: {
    fun: "You're literally slaying 💅",
    pro: "You're under budget this month."
  },
  overBudget: {
    fun: "Girl math stopped mathing 💀",
    pro: "You've exceeded this budget."
  },
  cute: {
    fun: "Budget looking cute ✨",
    pro: "Budget on track."
  },
  noSpend: {
    fun: "She's mysterious. She spends nothing.",
    pro: "No spending logged today."
  },
  glowup: {
    fun: "Financial glow-up loading...",
    pro: "Great financial progress."
  },
  future: {
    fun: "Future you is obsessed with current you.",
    pro: "Nice long-term thinking."
  },
  empty: {
    fun: "Nothing here yet, bestie ✨",
    pro: "Nothing here yet."
  }
};
function AddExpenseDialog({ open, onOpenChange, presetCategoryId }) {
  const { state, currentMonth, categoriesForMonth, addExpense } = useBudget();
  const cats = categoriesForMonth(currentMonth);
  const [categoryId, setCategoryId] = useState(presetCategoryId ?? cats[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  useEffect(() => {
    if (open) {
      setCategoryId(presetCategoryId ?? cats[0]?.id ?? "");
      setAmount("");
      setNote("");
      setDate((/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
    }
  }, [open]);
  const submit = () => {
    const amt = Number(amount);
    if (!categoryId || !amt || amt <= 0) {
      toast.error("Add a category and a valid amount");
      return;
    }
    addExpense({ categoryId, amount: amt, date: new Date(date).toISOString(), note: note.trim() || void 0 });
    const cat = cats.find((c) => c.id === categoryId);
    toast.success(say(lines.expenseAdded(formatMoney(amt, state.settings.currency), cat?.name ?? ""), state.settings));
    onOpenChange(false);
  };
  return /* @__PURE__ */ jsx(Dialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs(DialogContent, { className: "rounded-3xl glass-card border-0 max-w-md", children: [
    /* @__PURE__ */ jsxs(DialogHeader, { children: [
      /* @__PURE__ */ jsx(DialogTitle, { className: "text-2xl", children: "Add expense ✨" }),
      /* @__PURE__ */ jsx(DialogDescription, { children: "Log something you spent — takes 5 seconds." })
    ] }),
    cats.length === 0 ? /* @__PURE__ */ jsx("div", { className: "rounded-2xl bg-muted/50 p-4 text-sm text-muted-foreground", children: "Create a category first from the Home page 🌸" }) : /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx(Label, { children: "Category" }),
        /* @__PURE__ */ jsxs(Select, { value: categoryId, onValueChange: setCategoryId, children: [
          /* @__PURE__ */ jsx(SelectTrigger, { className: "rounded-2xl h-12", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
          /* @__PURE__ */ jsx(SelectContent, { className: "rounded-2xl", children: cats.map((c) => /* @__PURE__ */ jsxs(SelectItem, { value: c.id, children: [
            c.emoji,
            " ",
            c.name
          ] }, c.id)) })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(Label, { children: "Amount" }),
          /* @__PURE__ */ jsx(Input, { inputMode: "decimal", placeholder: "0", value: amount, onChange: (e) => setAmount(e.target.value), className: "rounded-2xl h-12 text-lg font-semibold" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(Label, { children: "Date" }),
          /* @__PURE__ */ jsx(Input, { type: "date", value: date, onChange: (e) => setDate(e.target.value), className: "rounded-2xl h-12" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx(Label, { children: "Note (optional)" }),
        /* @__PURE__ */ jsx(Textarea, { placeholder: "Zara sale 😭", value: note, onChange: (e) => setNote(e.target.value), className: "rounded-2xl min-h-[70px]" })
      ] }),
      /* @__PURE__ */ jsx(Button, { onClick: submit, className: "w-full h-12 rounded-2xl gradient-primary text-primary-foreground text-base font-semibold border-0", children: "Add expense" })
    ] })
  ] }) });
}
function NewMonthDialog({ open, onOpenChange }) {
  const { copyCategoriesFrom, categoriesForMonth } = useBudget();
  const m = monthKey();
  const prev = shiftMonth(m, -1);
  const prevHas = categoriesForMonth(prev).length > 0;
  return /* @__PURE__ */ jsx(Dialog, { open, onOpenChange, children: /* @__PURE__ */ jsxs(DialogContent, { className: "rounded-3xl glass-card border-0 max-w-md text-center", children: [
    /* @__PURE__ */ jsxs(DialogHeader, { children: [
      /* @__PURE__ */ jsx("div", { className: "text-5xl mb-2", children: "🌸" }),
      /* @__PURE__ */ jsx(DialogTitle, { className: "text-2xl", children: "Ready for a fresh month?" }),
      /* @__PURE__ */ jsxs(DialogDescription, { children: [
        prettyMonth(m),
        " is here. Let's set up your budgets, bestie."
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "flex flex-col gap-2 mt-2", children: [
      /* @__PURE__ */ jsx(
        Button,
        {
          disabled: !prevHas,
          className: "h-12 rounded-2xl gradient-primary text-primary-foreground border-0",
          onClick: () => {
            copyCategoriesFrom(prev, m);
            onOpenChange(false);
          },
          children: "Copy last month's budgets"
        }
      ),
      /* @__PURE__ */ jsx(Button, { variant: "ghost", className: "h-12 rounded-2xl", onClick: () => onOpenChange(false), children: "Start fresh ✨" })
    ] })
  ] }) });
}
const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetPortal = DialogPrimitive.Portal;
const SheetOverlay = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  DialogPrimitive.Overlay,
  {
    className: cn(
      "fixed inset-0 z-50 bg-black/80  data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    ),
    ...props,
    ref
  }
));
SheetOverlay.displayName = DialogPrimitive.Overlay.displayName;
const sheetVariants = cva(
  "fixed z-50 gap-4 bg-background p-6 shadow-lg transition ease-in-out data-[state=closed]:duration-300 data-[state=open]:duration-500 data-[state=open]:animate-in data-[state=closed]:animate-out",
  {
    variants: {
      side: {
        top: "inset-x-0 top-0 border-b data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
        bottom: "inset-x-0 bottom-0 border-t data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
        left: "inset-y-0 left-0 h-full w-3/4 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left sm:max-w-sm",
        right: "inset-y-0 right-0 h-full w-3/4 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-sm"
      }
    },
    defaultVariants: {
      side: "right"
    }
  }
);
const SheetContent = React.forwardRef(({ side = "right", className, children, ...props }, ref) => /* @__PURE__ */ jsxs(SheetPortal, { children: [
  /* @__PURE__ */ jsx(SheetOverlay, {}),
  /* @__PURE__ */ jsxs(DialogPrimitive.Content, { ref, className: cn(sheetVariants({ side }), className), ...props, children: [
    /* @__PURE__ */ jsxs(DialogPrimitive.Close, { className: "absolute right-4 top-4 rounded-sm opacity-70 ring-offset-background cursor-pointer transition-opacity hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-secondary", children: [
      /* @__PURE__ */ jsx(X, { className: "h-4 w-4" }),
      /* @__PURE__ */ jsx("span", { className: "sr-only", children: "Close" })
    ] }),
    children
  ] })
] }));
SheetContent.displayName = DialogPrimitive.Content.displayName;
const SheetHeader = ({ className, ...props }) => /* @__PURE__ */ jsx("div", { className: cn("flex flex-col space-y-2 text-center sm:text-left", className), ...props });
SheetHeader.displayName = "SheetHeader";
const SheetTitle = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  DialogPrimitive.Title,
  {
    ref,
    className: cn("text-lg font-semibold text-foreground", className),
    ...props
  }
));
SheetTitle.displayName = DialogPrimitive.Title.displayName;
const SheetDescription = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  DialogPrimitive.Description,
  {
    ref,
    className: cn("text-sm text-muted-foreground", className),
    ...props
  }
));
SheetDescription.displayName = DialogPrimitive.Description.displayName;
const MAIN_NAV = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/expenses", icon: Receipt, label: "Expenses" },
  { to: "/insights", icon: Sparkles, label: "Insights" },
  { to: "/calendar", icon: CalendarDays, label: "Calendar" }
];
const MORE_NAV = [
  { to: "/wishlist", label: "Wishlist" },
  { to: "/goals", label: "Goals" },
  { to: "/subscriptions", label: "Subscriptions" },
  { to: "/achievements", label: "Achievements" },
  { to: "/settings", label: "Settings" }
];
function AppShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state, markMonthSeen } = useBudget();
  const [addOpen, setAddOpen] = useState(false);
  const [newMonthOpen, setNewMonthOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  useEffect(() => {
    const m = monthKey();
    if (!state.settings.seenMonths.includes(m)) {
      setNewMonthOpen(true);
    }
  }, [state.settings.seenMonths]);
  const handleNewMonthClose = (open) => {
    setNewMonthOpen(open);
    if (!open) markMonthSeen(monthKey());
  };
  const isMoreActive = MORE_NAV.some((item) => item.to === pathname);
  return /* @__PURE__ */ jsxs("div", { className: "min-h-screen flex flex-col", children: [
    /* @__PURE__ */ jsx("main", { className: "flex-1 container max-w-5xl mx-auto w-full px-4 pt-6 pb-28", children: /* @__PURE__ */ jsx(Outlet, {}) }),
    /* @__PURE__ */ jsx(
      Button,
      {
        size: "icon",
        className: "fixed bottom-20 right-4 z-50 size-14 rounded-full shadow-glow gradient-primary text-primary-foreground border-0",
        onClick: () => setAddOpen(true),
        "aria-label": "Add expense",
        children: /* @__PURE__ */ jsx(Plus, { className: "size-7" })
      }
    ),
    /* @__PURE__ */ jsx("nav", { className: "fixed bottom-0 inset-x-0 z-40 glass-card border-t rounded-t-3xl px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]", children: /* @__PURE__ */ jsxs("div", { className: "container max-w-5xl mx-auto flex items-center justify-around h-16", children: [
      MAIN_NAV.map(({ to, icon: Icon, label }) => /* @__PURE__ */ jsxs(
        Link,
        {
          to,
          className: cn(
            "flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl text-xs font-medium transition-colors min-w-[64px]",
            pathname === to ? "text-primary" : "text-muted-foreground hover:text-foreground"
          ),
          children: [
            /* @__PURE__ */ jsx(Icon, { className: "size-5" }),
            /* @__PURE__ */ jsx("span", { children: label })
          ]
        },
        to
      )),
      /* @__PURE__ */ jsxs(Sheet, { open: moreOpen, onOpenChange: setMoreOpen, children: [
        /* @__PURE__ */ jsx(SheetTrigger, { asChild: true, children: /* @__PURE__ */ jsxs(
          "button",
          {
            type: "button",
            className: cn(
              "flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl text-xs font-medium transition-colors min-w-[64px]",
              isMoreActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
            ),
            children: [
              /* @__PURE__ */ jsx(Menu, { className: "size-5" }),
              /* @__PURE__ */ jsx("span", { children: "More" })
            ]
          }
        ) }),
        /* @__PURE__ */ jsxs(SheetContent, { side: "bottom", className: "rounded-t-3xl", children: [
          /* @__PURE__ */ jsx(SheetHeader, { children: /* @__PURE__ */ jsx(SheetTitle, { children: "Explore" }) }),
          /* @__PURE__ */ jsx("div", { className: "grid gap-2 mt-4", children: MORE_NAV.map(({ to, label }) => /* @__PURE__ */ jsx(
            Link,
            {
              to,
              onClick: () => setMoreOpen(false),
              className: cn(
                "rounded-2xl px-4 py-3 text-sm font-medium transition-colors",
                pathname === to ? "bg-primary/10 text-primary" : "hover:bg-muted"
              ),
              children: label
            },
            to
          )) })
        ] })
      ] })
    ] }) }),
    /* @__PURE__ */ jsx(AddExpenseDialog, { open: addOpen, onOpenChange: setAddOpen }),
    /* @__PURE__ */ jsx(NewMonthDialog, { open: newMonthOpen, onOpenChange: handleNewMonthClose })
  ] });
}
function NotFoundComponent() {
  return /* @__PURE__ */ jsx("div", { className: "flex min-h-screen items-center justify-center bg-background px-4", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md text-center", children: [
    /* @__PURE__ */ jsx("h1", { className: "text-7xl font-bold text-foreground", children: "404" }),
    /* @__PURE__ */ jsx("h2", { className: "mt-4 text-xl font-semibold text-foreground", children: "Page not found" }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: "The page you're looking for doesn't exist or has been moved." }),
    /* @__PURE__ */ jsx("div", { className: "mt-6", children: /* @__PURE__ */ jsx(
      Link,
      {
        to: "/",
        className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
        children: "Go home"
      }
    ) })
  ] }) });
}
function ErrorComponent({ error, reset }) {
  console.error(error);
  const router2 = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return /* @__PURE__ */ jsx("div", { className: "flex min-h-screen items-center justify-center bg-background px-4", children: /* @__PURE__ */ jsxs("div", { className: "max-w-md text-center", children: [
    /* @__PURE__ */ jsx("h1", { className: "text-xl font-semibold tracking-tight text-foreground", children: "This page didn't load" }),
    /* @__PURE__ */ jsx("p", { className: "mt-2 text-sm text-muted-foreground", children: "Something went wrong on our end. You can try refreshing or head back home." }),
    /* @__PURE__ */ jsxs("div", { className: "mt-6 flex flex-wrap justify-center gap-2", children: [
      /* @__PURE__ */ jsx(
        "button",
        {
          onClick: () => {
            router2.invalidate();
            reset();
          },
          className: "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90",
          children: "Try again"
        }
      ),
      /* @__PURE__ */ jsx(
        "a",
        {
          href: "/",
          className: "inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent",
          children: "Go home"
        }
      )
    ] })
  ] }) });
}
const Route$9 = createRootRouteWithContext()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Budget Bestie 🌸 — Your cozy money planner" },
      { name: "description", content: "A cozy, aesthetic personal budgeting app that makes tracking money genuinely fun." },
      { property: "og:title", content: "Budget Bestie 🌸" },
      { property: "og:description", content: "Cozy budgeting for your financial glow-up ✨" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" }
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&family=Nunito:wght@400;600;700&display=swap" }
    ]
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent
});
function RootShell({ children }) {
  return /* @__PURE__ */ jsxs("html", { lang: "en", children: [
    /* @__PURE__ */ jsx("head", { children: /* @__PURE__ */ jsx(HeadContent, {}) }),
    /* @__PURE__ */ jsxs("body", { children: [
      children,
      /* @__PURE__ */ jsx(Scripts, {})
    ] })
  ] });
}
function RootComponent() {
  const { queryClient } = Route$9.useRouteContext();
  return /* @__PURE__ */ jsx(QueryClientProvider, { client: queryClient, children: /* @__PURE__ */ jsxs(BudgetProvider, { children: [
    /* @__PURE__ */ jsx(AppShell, {}),
    /* @__PURE__ */ jsx(Toaster, { position: "top-center" })
  ] }) });
}
const $$splitComponentImporter$8 = () => import("./index-D-6LXJva.js");
const Route$8 = createFileRoute("/")({
  head: () => ({
    meta: [{
      title: "Home — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Your cozy monthly budget dashboard."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$8, "component")
});
const $$splitComponentImporter$7 = () => import("./achievements-BBsx0iUl.js");
const Route$7 = createFileRoute("/achievements")({
  head: () => ({
    meta: [{
      title: "Achievements — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Trophies for your financial glow-up."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$7, "component")
});
const $$splitComponentImporter$6 = () => import("./calendar-B5d7jdmi.js");
const Route$6 = createFileRoute("/calendar")({
  head: () => ({
    meta: [{
      title: "Calendar — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Spending calendar and heatmap."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
const $$splitComponentImporter$5 = () => import("./expenses-LDTEdK7f.js");
const Route$5 = createFileRoute("/expenses")({
  head: () => ({
    meta: [{
      title: "Expenses — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Every expense you've ever logged."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$5, "component")
});
const $$splitComponentImporter$4 = () => import("./goals-BJfR4OSn.js");
const Route$4 = createFileRoute("/goals")({
  head: () => ({
    meta: [{
      title: "Savings goals — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Track savings goals with milestones."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
const $$splitComponentImporter$3 = () => import("./insights-B-ob9XJ2.js");
const Route$3 = createFileRoute("/insights")({
  head: () => ({
    meta: [{
      title: "Insights — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Spending insights and trends."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
const $$splitComponentImporter$2 = () => import("./settings-BA1P8WrH.js");
const Route$2 = createFileRoute("/settings")({
  head: () => ({
    meta: [{
      title: "Settings — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Themes, preferences and data."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
const $$splitComponentImporter$1 = () => import("./subscriptions-JGp1QVRd.js");
const Route$1 = createFileRoute("/subscriptions")({
  head: () => ({
    meta: [{
      title: "Subscriptions — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Track recurring subscriptions."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
const $$splitComponentImporter = () => import("./wishlist-CI35Q7XX.js");
const Route = createFileRoute("/wishlist")({
  head: () => ({
    meta: [{
      title: "Wishlist — Budget Bestie 🌸"
    }, {
      name: "description",
      content: "Save up for the things you love."
    }]
  }),
  component: lazyRouteComponent($$splitComponentImporter, "component")
});
const IndexRoute = Route$8.update({
  id: "/",
  path: "/",
  getParentRoute: () => Route$9
});
const AchievementsRoute = Route$7.update({
  id: "/achievements",
  path: "/achievements",
  getParentRoute: () => Route$9
});
const CalendarRoute = Route$6.update({
  id: "/calendar",
  path: "/calendar",
  getParentRoute: () => Route$9
});
const ExpensesRoute = Route$5.update({
  id: "/expenses",
  path: "/expenses",
  getParentRoute: () => Route$9
});
const GoalsRoute = Route$4.update({
  id: "/goals",
  path: "/goals",
  getParentRoute: () => Route$9
});
const InsightsRoute = Route$3.update({
  id: "/insights",
  path: "/insights",
  getParentRoute: () => Route$9
});
const SettingsRoute = Route$2.update({
  id: "/settings",
  path: "/settings",
  getParentRoute: () => Route$9
});
const SubscriptionsRoute = Route$1.update({
  id: "/subscriptions",
  path: "/subscriptions",
  getParentRoute: () => Route$9
});
const WishlistRoute = Route.update({
  id: "/wishlist",
  path: "/wishlist",
  getParentRoute: () => Route$9
});
const rootRouteChildren = {
  IndexRoute,
  AchievementsRoute,
  CalendarRoute,
  ExpensesRoute,
  GoalsRoute,
  InsightsRoute,
  SettingsRoute,
  SubscriptionsRoute,
  WishlistRoute
};
const routeTree = Route$9._addFileChildren(rootRouteChildren)._addFileTypes();
function getRouter() {
  const queryClient = new QueryClient();
  return createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0
  });
}
const router = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  getRouter
}, Symbol.toStringTag, { value: "Module" }));
export {
  Button as B,
  Dialog as D,
  Input as I,
  Label as L,
  Select as S,
  shiftMonth as a,
  DialogContent as b,
  DialogHeader as c,
  DialogTitle as d,
  DialogDescription as e,
  formatMoney as f,
  DialogFooter as g,
  SelectTrigger as h,
  SelectValue as i,
  SelectContent as j,
  SelectItem as k,
  lines as l,
  monthKey as m,
  cn as n,
  buttonVariants as o,
  prettyMonth as p,
  router as r,
  say as s,
  useBudget as u
};
