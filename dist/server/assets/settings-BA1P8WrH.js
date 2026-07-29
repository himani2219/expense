import { jsx, jsxs, Fragment } from "react/jsx-runtime";
import { Loader2, Cloud, CloudOff, RefreshCw } from "lucide-react";
import { n as cn, u as useBudget, L as Label, I as Input, B as Button } from "./router-XtnAX_Us.js";
import * as React from "react";
import * as SwitchPrimitives from "@radix-ui/react-switch";
import { toast } from "sonner";
import { A as AlertDialog, h as AlertDialogTrigger, a as AlertDialogContent, b as AlertDialogHeader, c as AlertDialogTitle, d as AlertDialogDescription, e as AlertDialogFooter, f as AlertDialogCancel, g as AlertDialogAction } from "./alert-dialog-BEriDF-c.js";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "@radix-ui/react-dialog";
import "clsx";
import "tailwind-merge";
import "@radix-ui/react-label";
import "class-variance-authority";
import "@radix-ui/react-slot";
import "@radix-ui/react-select";
import "@radix-ui/react-alert-dialog";
const Switch = React.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ jsx(
  SwitchPrimitives.Root,
  {
    className: cn(
      "peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-primary data-[state=unchecked]:bg-input",
      className
    ),
    ...props,
    ref,
    children: /* @__PURE__ */ jsx(
      SwitchPrimitives.Thumb,
      {
        className: cn(
          "pointer-events-none block h-4 w-4 rounded-full bg-background shadow-lg ring-0 transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0"
        )
      }
    )
  }
));
Switch.displayName = SwitchPrimitives.Root.displayName;
const THEMES = [{
  id: "sakura",
  label: "Sakura Pink 🌸",
  swatch: ["oklch(0.9 0.09 355)", "oklch(0.84 0.11 320)", "oklch(0.88 0.08 30)"]
}, {
  id: "lavender",
  label: "Lavender Dream 💜",
  swatch: ["oklch(0.82 0.12 300)", "oklch(0.72 0.14 300)", "oklch(0.85 0.09 260)"]
}, {
  id: "matcha",
  label: "Matcha Café 🍵",
  swatch: ["oklch(0.82 0.1 140)", "oklch(0.72 0.12 145)", "oklch(0.85 0.08 80)"]
}, {
  id: "mocha",
  label: "Mocha Girl 🤎",
  swatch: ["oklch(0.7 0.08 45)", "oklch(0.55 0.09 30)", "oklch(0.85 0.06 30)"]
}, {
  id: "midnight",
  label: "Midnight Princess 🌙",
  swatch: ["oklch(0.35 0.1 290)", "oklch(0.78 0.14 340)", "oklch(0.55 0.15 320)"]
}];
function SettingsPage() {
  const {
    state,
    updateSettings,
    exportData,
    importData,
    resetMonth,
    resetAll,
    currentMonth,
    syncStatus,
    googleConnected,
    googleConfigured,
    signInWithGoogle,
    signOutGoogle,
    syncNow
  } = useBudget();
  const syncLabel = {
    idle: "Ready",
    loading: "Loading…",
    syncing: "Syncing…",
    synced: "Synced to Google Drive",
    offline: "Local only",
    error: "Sync error",
    conflict: "Resolved conflict"
  }[syncStatus];
  const doExport = () => {
    const blob = new Blob([exportData()], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `budget-bestie-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported ✨");
  };
  const doImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const ok = importData(String(reader.result ?? ""));
        toast[ok ? "success" : "error"](ok ? "Imported! 🌸" : "That file didn't work");
      };
      reader.readAsText(f);
    };
    input.click();
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6 max-w-2xl", children: [
    /* @__PURE__ */ jsxs("header", { children: [
      /* @__PURE__ */ jsx("h1", { className: "text-3xl font-extrabold", children: "Settings ⚙️" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-1", children: "Make Bestie yours." })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "glass-card rounded-3xl p-5 space-y-4", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-bold", children: "Profile" }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(Label, { children: "Your name" }),
          /* @__PURE__ */ jsx(Input, { value: state.settings.name, onChange: (e) => updateSettings({
            name: e.target.value
          }), placeholder: "Bestie", className: "rounded-2xl h-11" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(Label, { children: "Currency symbol" }),
          /* @__PURE__ */ jsx(Input, { value: state.settings.currency, onChange: (e) => updateSettings({
            currency: e.target.value
          }), className: "rounded-2xl h-11" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "glass-card rounded-3xl p-5 space-y-4", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-bold", children: "Vibes" }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx(Label, { children: "Humor mode" }),
          /* @__PURE__ */ jsx("div", { className: "text-xs text-muted-foreground", children: "Sassy Gen Z bestie ↔ professional" })
        ] }),
        /* @__PURE__ */ jsx(Switch, { checked: state.settings.humor, onCheckedChange: (v) => updateSettings({
          humor: v
        }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between", children: [
        /* @__PURE__ */ jsxs("div", { children: [
          /* @__PURE__ */ jsx(Label, { children: "Dark mode" }),
          /* @__PURE__ */ jsx("div", { className: "text-xs text-muted-foreground", children: "Force dark palette (Midnight is always dark)" })
        ] }),
        /* @__PURE__ */ jsx(Switch, { checked: state.settings.dark, onCheckedChange: (v) => updateSettings({
          dark: v
        }) })
      ] }),
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx(Label, { className: "mb-3 block", children: "Theme" }),
        /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2", children: THEMES.map((t) => /* @__PURE__ */ jsxs("button", { onClick: () => updateSettings({
          theme: t.id
        }), className: `flex items-center gap-3 rounded-2xl p-3 border transition-all ${state.settings.theme === t.id ? "border-primary ring-2 ring-primary/30" : "border-border/40 hover:bg-secondary/40"}`, children: [
          /* @__PURE__ */ jsx("div", { className: "flex -space-x-1.5", children: t.swatch.map((c, i) => /* @__PURE__ */ jsx("div", { className: "size-6 rounded-full border-2 border-background", style: {
            background: c
          } }, i)) }),
          /* @__PURE__ */ jsx("span", { className: "font-medium text-sm", children: t.label })
        ] }, t.id)) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "glass-card rounded-3xl p-5 space-y-4", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-bold", children: "Google Drive sync" }),
      /* @__PURE__ */ jsx("p", { className: "text-sm text-muted-foreground", children: "Sign in with Google to sync your budget across laptop and phone. No server or database needed." }),
      !googleConfigured ? /* @__PURE__ */ jsxs("div", { className: "rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm", children: [
        /* @__PURE__ */ jsx("p", { className: "font-medium", children: "Setup required" }),
        /* @__PURE__ */ jsxs("p", { className: "text-muted-foreground mt-1", children: [
          "Add ",
          /* @__PURE__ */ jsx("code", { className: "text-xs bg-secondary px-1 py-0.5 rounded", children: "VITE_GOOGLE_CLIENT_ID" }),
          " to a",
          " ",
          /* @__PURE__ */ jsx("code", { className: "text-xs bg-secondary px-1 py-0.5 rounded", children: ".env" }),
          " file, then restart the dev server."
        ] })
      ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-3 rounded-2xl border border-border/40 p-3", children: [
          syncStatus === "loading" || syncStatus === "syncing" ? /* @__PURE__ */ jsx(Loader2, { className: "size-5 animate-spin text-primary" }) : googleConnected ? /* @__PURE__ */ jsx(Cloud, { className: "size-5 text-primary" }) : /* @__PURE__ */ jsx(CloudOff, { className: "size-5 text-muted-foreground" }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsx("p", { className: "font-medium text-sm", children: googleConnected ? "Connected" : "Not connected" }),
            /* @__PURE__ */ jsx("p", { className: "text-xs text-muted-foreground truncate", children: syncLabel })
          ] }),
          googleConnected && /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "rounded-xl shrink-0", onClick: () => void syncNow(), "aria-label": "Sync now", children: /* @__PURE__ */ jsx(RefreshCw, { className: "size-4" }) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-2 flex-wrap", children: [
          googleConnected ? /* @__PURE__ */ jsx(Button, { variant: "outline", className: "rounded-2xl", onClick: signOutGoogle, children: "Sign out" }) : /* @__PURE__ */ jsx(Button, { className: "rounded-2xl gradient-primary border-0", onClick: () => void signInWithGoogle(), children: "Sign in with Google" }),
          googleConnected && /* @__PURE__ */ jsx(Button, { variant: "outline", className: "rounded-2xl", onClick: () => void syncNow(), children: "Sync now" })
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { className: "glass-card rounded-3xl p-5 space-y-3", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-bold", children: "Data" }),
      /* @__PURE__ */ jsxs("div", { className: "flex gap-2 flex-wrap", children: [
        /* @__PURE__ */ jsx(Button, { variant: "outline", className: "rounded-2xl", onClick: doExport, children: "Export data" }),
        /* @__PURE__ */ jsx(Button, { variant: "outline", className: "rounded-2xl", onClick: doImport, children: "Import data" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex gap-2 flex-wrap pt-2", children: [
        /* @__PURE__ */ jsxs(AlertDialog, { children: [
          /* @__PURE__ */ jsx(AlertDialogTrigger, { asChild: true, children: /* @__PURE__ */ jsx(Button, { variant: "outline", className: "rounded-2xl text-destructive border-destructive/30", children: "Reset this month" }) }),
          /* @__PURE__ */ jsxs(AlertDialogContent, { className: "rounded-3xl", children: [
            /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
              /* @__PURE__ */ jsxs(AlertDialogTitle, { children: [
                "Reset ",
                currentMonth,
                "?"
              ] }),
              /* @__PURE__ */ jsx(AlertDialogDescription, { children: "Removes categories & expenses for the current month." })
            ] }),
            /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
              /* @__PURE__ */ jsx(AlertDialogCancel, { className: "rounded-2xl", children: "Cancel" }),
              /* @__PURE__ */ jsx(AlertDialogAction, { className: "rounded-2xl bg-destructive text-destructive-foreground", onClick: () => {
                resetMonth(currentMonth);
                toast("Fresh start ✨");
              }, children: "Reset" })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs(AlertDialog, { children: [
          /* @__PURE__ */ jsx(AlertDialogTrigger, { asChild: true, children: /* @__PURE__ */ jsx(Button, { variant: "destructive", className: "rounded-2xl", children: "Reset everything" }) }),
          /* @__PURE__ */ jsxs(AlertDialogContent, { className: "rounded-3xl", children: [
            /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
              /* @__PURE__ */ jsx(AlertDialogTitle, { children: "Reset everything?" }),
              /* @__PURE__ */ jsx(AlertDialogDescription, { children: "This wipes ALL your data. Cannot be undone." })
            ] }),
            /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
              /* @__PURE__ */ jsx(AlertDialogCancel, { className: "rounded-2xl", children: "Never mind" }),
              /* @__PURE__ */ jsx(AlertDialogAction, { className: "rounded-2xl bg-destructive text-destructive-foreground", onClick: () => {
                resetAll();
                toast("Wiped clean 🌸");
              }, children: "Yes, wipe it" })
            ] })
          ] })
        ] })
      ] })
    ] })
  ] });
}
export {
  SettingsPage as component
};
