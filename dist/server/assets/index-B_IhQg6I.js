import { jsxs, jsx } from "react/jsx-runtime";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Plus, Pencil, Trash2 } from "lucide-react";
import { u as useBudget, s as say, l as lines, m as monthKey, a as shiftMonth, B as Button, p as prettyMonth, f as formatMoney, D as Dialog, b as DialogContent, c as DialogHeader, d as DialogTitle, e as DialogDescription, L as Label, I as Input, g as DialogFooter } from "./router-O72PLcAm.js";
import { P as ProgressRing } from "./ProgressRing-D-ZhE10T.js";
import { A as AlertDialog, a as AlertDialogContent, b as AlertDialogHeader, c as AlertDialogTitle, d as AlertDialogDescription, e as AlertDialogFooter, f as AlertDialogCancel, g as AlertDialogAction } from "./alert-dialog-BaY7TBm4.js";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "sonner";
import "@radix-ui/react-dialog";
import "clsx";
import "tailwind-merge";
import "@radix-ui/react-label";
import "class-variance-authority";
import "@radix-ui/react-slot";
import "@radix-ui/react-select";
import "@radix-ui/react-alert-dialog";
function Index() {
  const {
    state,
    currentMonth,
    setCurrentMonth,
    categoriesForMonth,
    spentByCategory,
    addCategory,
    updateCategory,
    deleteCategory,
    copyCategoriesFrom
  } = useBudget();
  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [confirmDel, setConfirmDel] = useState(null);
  const cats = categoriesForMonth(currentMonth);
  const totals = useMemo(() => {
    const budget = cats.reduce((a, c) => a + c.budget, 0);
    const spent = cats.reduce((a, c) => a + spentByCategory(c.id, currentMonth), 0);
    return {
      budget,
      spent,
      remaining: budget - spent
    };
  }, [cats, currentMonth, spentByCategory]);
  const overallPct = totals.budget > 0 ? totals.spent / totals.budget : 0;
  const summaryTag = totals.budget === 0 ? say(lines.empty, state.settings) : overallPct < 0.8 ? say(lines.cute, state.settings) : overallPct <= 1 ? say(lines.underBudget, state.settings) : say(lines.overBudget, state.settings);
  const isCurrentMonth = currentMonth === monthKey();
  const prevMonth = shiftMonth(currentMonth, -1);
  const prevHasCats = state.categories.some((c) => c.createdMonth === prevMonth);
  return /* @__PURE__ */ jsxs("div", { className: "space-y-8", children: [
    /* @__PURE__ */ jsx("header", { className: "space-y-1", children: /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-3 flex-wrap", children: [
      /* @__PURE__ */ jsxs("div", { className: "min-w-0", children: [
        /* @__PURE__ */ jsx("h1", { className: "text-3xl sm:text-4xl font-extrabold tracking-tight", children: say(lines.greeting(state.settings.name), state.settings) }),
        /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-1", children: summaryTag })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 rounded-2xl glass-card p-1", children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "rounded-xl", onClick: () => setCurrentMonth(shiftMonth(currentMonth, -1)), children: /* @__PURE__ */ jsx(ChevronLeft, { className: "size-4" }) }),
        /* @__PURE__ */ jsx("div", { className: "px-2 text-sm font-semibold min-w-[110px] text-center", children: prettyMonth(currentMonth) }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "rounded-xl", onClick: () => setCurrentMonth(shiftMonth(currentMonth, 1)), children: /* @__PURE__ */ jsx(ChevronRight, { className: "size-4" }) })
      ] })
    ] }) }),
    /* @__PURE__ */ jsxs(motion.section, { initial: {
      opacity: 0,
      y: 10
    }, animate: {
      opacity: 1,
      y: 0
    }, className: "glass-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6", children: [
      /* @__PURE__ */ jsx(ProgressRing, { progress: Math.min(1, overallPct), size: 128, stroke: 12, children: /* @__PURE__ */ jsxs("div", { className: "text-center", children: [
        /* @__PURE__ */ jsx("div", { className: "text-xs text-muted-foreground", children: "used" }),
        /* @__PURE__ */ jsxs("div", { className: "text-xl font-bold", children: [
          Math.round(overallPct * 100),
          "%"
        ] })
      ] }) }),
      /* @__PURE__ */ jsxs("div", { className: "flex-1 grid grid-cols-3 gap-4 w-full", children: [
        /* @__PURE__ */ jsx(Stat, { label: "Budget", value: formatMoney(totals.budget, state.settings.currency) }),
        /* @__PURE__ */ jsx(Stat, { label: "Spent", value: formatMoney(totals.spent, state.settings.currency) }),
        /* @__PURE__ */ jsx(Stat, { label: "Left", value: formatMoney(Math.max(0, totals.remaining), state.settings.currency), accent: true })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("section", { children: [
      /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between mb-4", children: [
        /* @__PURE__ */ jsx("h2", { className: "text-xl font-bold", children: "Categories" }),
        /* @__PURE__ */ jsxs("div", { className: "flex gap-2", children: [
          cats.length === 0 && !isCurrentMonth === false && prevHasCats && /* @__PURE__ */ jsx(Button, { variant: "outline", className: "rounded-2xl", onClick: () => copyCategoriesFrom(prevMonth, currentMonth), children: "Copy last month" }),
          /* @__PURE__ */ jsxs(Button, { className: "rounded-2xl gradient-primary text-primary-foreground border-0 hover:opacity-90", onClick: () => setCreating(true), children: [
            /* @__PURE__ */ jsx(Plus, { className: "size-4 mr-1" }),
            " New"
          ] })
        ] })
      ] }),
      cats.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-10 text-center", children: [
        /* @__PURE__ */ jsx("div", { className: "text-6xl mb-3", children: "🌸" }),
        /* @__PURE__ */ jsx("h3", { className: "text-lg font-semibold", children: "No categories yet" }),
        /* @__PURE__ */ jsx("p", { className: "text-muted-foreground text-sm mt-1", children: "Create your first vibe. Beauty, Food, Swimming — whatever your heart wants." }),
        /* @__PURE__ */ jsxs(Button, { className: "mt-5 rounded-2xl gradient-primary text-primary-foreground border-0", onClick: () => setCreating(true), children: [
          /* @__PURE__ */ jsx(Plus, { className: "size-4 mr-1" }),
          " Add category"
        ] })
      ] }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4", children: cats.map((c, i) => {
        const spent = spentByCategory(c.id, currentMonth);
        const pct = c.budget > 0 ? spent / c.budget : 0;
        const remaining = c.budget - spent;
        const over = pct > 1;
        return /* @__PURE__ */ jsx(motion.div, { initial: {
          opacity: 0,
          y: 10
        }, animate: {
          opacity: 1,
          y: 0
        }, transition: {
          delay: i * 0.04
        }, whileHover: {
          y: -3
        }, className: "glass-card rounded-3xl p-5 group relative", children: /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-4", children: [
          /* @__PURE__ */ jsx(ProgressRing, { progress: Math.min(1, pct), size: 72, stroke: 7, color: over ? "var(--destructive)" : "var(--primary)", children: /* @__PURE__ */ jsx("span", { className: "text-2xl", children: c.emoji }) }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsx("h3", { className: "font-bold truncate", children: c.name }),
              /* @__PURE__ */ jsxs("div", { className: "flex opacity-0 group-hover:opacity-100 transition-opacity", children: [
                /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "size-7 rounded-lg", onClick: () => setEditing(c), children: /* @__PURE__ */ jsx(Pencil, { className: "size-3.5" }) }),
                /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "size-7 rounded-lg text-destructive", onClick: () => setConfirmDel(c), children: /* @__PURE__ */ jsx(Trash2, { className: "size-3.5" }) })
              ] })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "text-xs text-muted-foreground mt-0.5", children: [
              "of ",
              formatMoney(c.budget, state.settings.currency)
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "mt-3 space-y-0.5", children: [
              /* @__PURE__ */ jsx("div", { className: "text-lg font-bold", children: formatMoney(spent, state.settings.currency) }),
              /* @__PURE__ */ jsx("div", { className: `text-xs ${over ? "text-destructive" : "text-muted-foreground"}`, children: over ? `${formatMoney(-remaining, state.settings.currency)} over` : `${formatMoney(remaining, state.settings.currency)} left` })
            ] })
          ] })
        ] }) }, c.id);
      }) })
    ] }),
    /* @__PURE__ */ jsx(CategoryDialog, { open: creating || !!editing, editing, onClose: () => {
      setCreating(false);
      setEditing(null);
    }, onSave: (vals) => {
      if (editing) updateCategory(editing.id, vals);
      else addCategory(vals);
    } }),
    /* @__PURE__ */ jsx(AlertDialog, { open: !!confirmDel, onOpenChange: (o) => !o && setConfirmDel(null), children: /* @__PURE__ */ jsxs(AlertDialogContent, { className: "rounded-3xl", children: [
      /* @__PURE__ */ jsxs(AlertDialogHeader, { children: [
        /* @__PURE__ */ jsxs(AlertDialogTitle, { children: [
          'Delete "',
          confirmDel?.name,
          '"?'
        ] }),
        /* @__PURE__ */ jsx(AlertDialogDescription, { children: "This removes the category from this month. Past expenses stay in history." })
      ] }),
      /* @__PURE__ */ jsxs(AlertDialogFooter, { children: [
        /* @__PURE__ */ jsx(AlertDialogCancel, { className: "rounded-2xl", children: "Nope" }),
        /* @__PURE__ */ jsx(AlertDialogAction, { className: "rounded-2xl bg-destructive text-destructive-foreground", onClick: () => {
          if (confirmDel) deleteCategory(confirmDel.id);
          setConfirmDel(null);
        }, children: "Delete" })
      ] })
    ] }) })
  ] });
}
function Stat({
  label,
  value,
  accent
}) {
  return /* @__PURE__ */ jsxs("div", { className: "text-center sm:text-left", children: [
    /* @__PURE__ */ jsx("div", { className: "text-xs text-muted-foreground uppercase tracking-wider", children: label }),
    /* @__PURE__ */ jsx("div", { className: `text-lg sm:text-xl font-bold ${accent ? "text-gradient" : ""}`, children: value })
  ] });
}
function CategoryDialog({
  open,
  editing,
  onClose,
  onSave
}) {
  const [emoji, setEmoji] = useState(editing?.emoji ?? "🌸");
  const [name, setName] = useState(editing?.name ?? "");
  const [budget, setBudget] = useState(editing?.budget.toString() ?? "");
  useMemo(() => {
    if (open) {
      setEmoji(editing?.emoji ?? "🌸");
      setName(editing?.name ?? "");
      setBudget(editing?.budget.toString() ?? "");
    }
  }, [open, editing]);
  return /* @__PURE__ */ jsx(Dialog, { open, onOpenChange: (o) => !o && onClose(), children: /* @__PURE__ */ jsxs(DialogContent, { className: "rounded-3xl glass-card border-0 max-w-md", children: [
    /* @__PURE__ */ jsxs(DialogHeader, { children: [
      /* @__PURE__ */ jsx(DialogTitle, { children: editing ? "Edit category" : "New category ✨" }),
      /* @__PURE__ */ jsx(DialogDescription, { children: "Give it a vibe and a monthly budget." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-[80px_1fr] gap-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(Label, { children: "Emoji" }),
          /* @__PURE__ */ jsx(Input, { value: emoji, onChange: (e) => setEmoji(e.target.value), maxLength: 2, className: "rounded-2xl h-12 text-center text-2xl" })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(Label, { children: "Name" }),
          /* @__PURE__ */ jsx(Input, { value: name, onChange: (e) => setName(e.target.value), placeholder: "Beauty", className: "rounded-2xl h-12" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
        /* @__PURE__ */ jsx(Label, { children: "Monthly budget" }),
        /* @__PURE__ */ jsx(Input, { inputMode: "decimal", value: budget, onChange: (e) => setBudget(e.target.value), placeholder: "0", className: "rounded-2xl h-12 text-lg font-semibold" })
      ] })
    ] }),
    /* @__PURE__ */ jsxs(DialogFooter, { children: [
      /* @__PURE__ */ jsx(Button, { variant: "ghost", className: "rounded-2xl", onClick: onClose, children: "Cancel" }),
      /* @__PURE__ */ jsx(Button, { className: "rounded-2xl gradient-primary text-primary-foreground border-0", onClick: () => {
        const b = Number(budget);
        if (!name.trim() || !b || b < 0) return;
        onSave({
          emoji: emoji || "🌸",
          name: name.trim(),
          budget: b
        });
        onClose();
      }, children: "Save" })
    ] })
  ] }) });
}
export {
  Index as component
};
