import { jsxs, jsx } from "react/jsx-runtime";
import { useState, useMemo } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, Trash2 } from "lucide-react";
import { u as useBudget, m as monthKey, I as Input, S as Select, h as SelectTrigger, i as SelectValue, j as SelectContent, k as SelectItem, p as prettyMonth, f as formatMoney, B as Button } from "./router-XtnAX_Us.js";
import { toast } from "sonner";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "@radix-ui/react-dialog";
import "clsx";
import "tailwind-merge";
import "@radix-ui/react-label";
import "class-variance-authority";
import "@radix-ui/react-slot";
import "@radix-ui/react-select";
function ExpensesPage() {
  const {
    state,
    deleteExpense,
    restoreExpense
  } = useBudget();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [month, setMonth] = useState("all");
  const [sort, setSort] = useState("new");
  const months = useMemo(() => Array.from(new Set(state.expenses.map((e) => monthKey(e.date)))).sort().reverse(), [state.expenses]);
  const catMap = useMemo(() => new Map(state.categories.map((c) => [c.id, c])), [state.categories]);
  const filtered = useMemo(() => {
    let list = [...state.expenses];
    if (cat !== "all") list = list.filter((e) => e.categoryId === cat);
    if (month !== "all") list = list.filter((e) => monthKey(e.date) === month);
    if (q.trim()) {
      const s = q.toLowerCase();
      list = list.filter((e) => (e.note ?? "").toLowerCase().includes(s) || (catMap.get(e.categoryId)?.name.toLowerCase() ?? "").includes(s));
    }
    list.sort((a, b) => {
      if (sort === "new") return +new Date(b.date) - +new Date(a.date);
      if (sort === "old") return +new Date(a.date) - +new Date(b.date);
      if (sort === "high") return b.amount - a.amount;
      return a.amount - b.amount;
    });
    return list;
  }, [state.expenses, cat, month, q, sort, catMap]);
  const handleDelete = (id) => {
    const e = state.expenses.find((x) => x.id === id);
    if (!e) return;
    deleteExpense(id);
    toast("Expense deleted", {
      action: {
        label: "Undo",
        onClick: () => restoreExpense(e)
      }
    });
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("header", { children: [
      /* @__PURE__ */ jsx("h1", { className: "text-3xl font-extrabold", children: "Expense history 📜" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-1", children: "Every purchase, every impulse buy. No judgment." })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-4 space-y-3", children: [
      /* @__PURE__ */ jsxs("div", { className: "relative", children: [
        /* @__PURE__ */ jsx(Search, { className: "size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" }),
        /* @__PURE__ */ jsx(Input, { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Search notes or categories…", className: "pl-10 rounded-2xl h-11" })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 sm:grid-cols-3 gap-2", children: [
        /* @__PURE__ */ jsxs(Select, { value: cat, onValueChange: setCat, children: [
          /* @__PURE__ */ jsx(SelectTrigger, { className: "rounded-2xl h-11", children: /* @__PURE__ */ jsx(SelectValue, { placeholder: "Category" }) }),
          /* @__PURE__ */ jsxs(SelectContent, { className: "rounded-2xl", children: [
            /* @__PURE__ */ jsx(SelectItem, { value: "all", children: "All categories" }),
            state.categories.map((c) => /* @__PURE__ */ jsxs(SelectItem, { value: c.id, children: [
              c.emoji,
              " ",
              c.name
            ] }, c.id))
          ] })
        ] }),
        /* @__PURE__ */ jsxs(Select, { value: month, onValueChange: setMonth, children: [
          /* @__PURE__ */ jsx(SelectTrigger, { className: "rounded-2xl h-11", children: /* @__PURE__ */ jsx(SelectValue, { placeholder: "Month" }) }),
          /* @__PURE__ */ jsxs(SelectContent, { className: "rounded-2xl", children: [
            /* @__PURE__ */ jsx(SelectItem, { value: "all", children: "All months" }),
            months.map((m) => /* @__PURE__ */ jsx(SelectItem, { value: m, children: prettyMonth(m) }, m))
          ] })
        ] }),
        /* @__PURE__ */ jsxs(Select, { value: sort, onValueChange: (v) => setSort(v), children: [
          /* @__PURE__ */ jsx(SelectTrigger, { className: "rounded-2xl h-11 col-span-2 sm:col-span-1", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
          /* @__PURE__ */ jsxs(SelectContent, { className: "rounded-2xl", children: [
            /* @__PURE__ */ jsx(SelectItem, { value: "new", children: "Newest first" }),
            /* @__PURE__ */ jsx(SelectItem, { value: "old", children: "Oldest first" }),
            /* @__PURE__ */ jsx(SelectItem, { value: "high", children: "Highest amount" }),
            /* @__PURE__ */ jsx(SelectItem, { value: "low", children: "Lowest amount" })
          ] })
        ] })
      ] })
    ] }),
    filtered.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-10 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "text-6xl mb-3", children: "💸" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground", children: "No expenses match — try tapping the ✨ button to log one." })
    ] }) : /* @__PURE__ */ jsx("ul", { className: "space-y-2", children: /* @__PURE__ */ jsx(AnimatePresence, { initial: false, children: filtered.map((e) => {
      const c = catMap.get(e.categoryId);
      return /* @__PURE__ */ jsxs(motion.li, { layout: true, initial: {
        opacity: 0,
        y: 6
      }, animate: {
        opacity: 1,
        y: 0
      }, exit: {
        opacity: 0,
        x: -20
      }, className: "glass-card rounded-2xl p-4 flex items-center gap-4", children: [
        /* @__PURE__ */ jsx("div", { className: "grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl", children: c?.emoji ?? "❓" }),
        /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between gap-2", children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold truncate", children: c?.name ?? "Uncategorized" }),
            /* @__PURE__ */ jsx("div", { className: "font-bold shrink-0", children: formatMoney(e.amount, state.settings.currency) })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "text-xs text-muted-foreground truncate", children: [
            new Date(e.date).toLocaleDateString(void 0, {
              month: "short",
              day: "numeric",
              year: "numeric"
            }),
            e.note ? ` · ${e.note}` : ""
          ] })
        ] }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "rounded-xl text-muted-foreground hover:text-destructive", onClick: () => handleDelete(e.id), children: /* @__PURE__ */ jsx(Trash2, { className: "size-4" }) })
      ] }, e.id);
    }) }) })
  ] });
}
export {
  ExpensesPage as component
};
