import { jsxs, jsx } from "react/jsx-runtime";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { u as useBudget, B as Button, a as shiftMonth, p as prettyMonth, f as formatMoney } from "./router-XtnAX_Us.js";
import { eachDayOfInterval, endOfMonth, startOfMonth, getDay, isSameDay } from "date-fns";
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
function CalendarPage() {
  const {
    state,
    currentMonth,
    setCurrentMonth,
    expensesForMonth
  } = useBudget();
  const [selected, setSelected] = useState(null);
  const [y, m] = currentMonth.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const days = eachDayOfInterval({
    start: startOfMonth(first),
    end: endOfMonth(first)
  });
  const leadingBlanks = getDay(startOfMonth(first));
  const monthExpenses = expensesForMonth(currentMonth);
  const byDay = useMemo(() => {
    const map = /* @__PURE__ */ new Map();
    monthExpenses.forEach((e) => {
      const k = new Date(e.date).toDateString();
      const cur = map.get(k) ?? {
        total: 0,
        count: 0
      };
      cur.total += e.amount;
      cur.count += 1;
      map.set(k, cur);
    });
    return map;
  }, [monthExpenses]);
  const max = Math.max(1, ...Array.from(byDay.values()).map((v) => v.total));
  const catMap = new Map(state.categories.map((c) => [c.id, c]));
  const selectedList = selected ? monthExpenses.filter((e) => isSameDay(new Date(e.date), selected)) : [];
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("header", { className: "flex items-center justify-between gap-3", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-3xl font-extrabold", children: "Calendar 📅" }),
        /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-1", children: "Where the money went, visualized." })
      ] }),
      /* @__PURE__ */ jsxs("div", { className: "flex items-center gap-1 rounded-2xl glass-card p-1", children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "rounded-xl", onClick: () => setCurrentMonth(shiftMonth(currentMonth, -1)), children: /* @__PURE__ */ jsx(ChevronLeft, { className: "size-4" }) }),
        /* @__PURE__ */ jsx("div", { className: "px-2 text-sm font-semibold min-w-[110px] text-center", children: prettyMonth(currentMonth) }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "rounded-xl", onClick: () => setCurrentMonth(shiftMonth(currentMonth, 1)), children: /* @__PURE__ */ jsx(ChevronRight, { className: "size-4" }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-4 sm:p-6", children: [
      /* @__PURE__ */ jsx("div", { className: "grid grid-cols-7 gap-1 text-xs text-muted-foreground text-center mb-2", children: ["S", "M", "T", "W", "T", "F", "S"].map((d, i) => /* @__PURE__ */ jsx("div", { children: d }, i)) }),
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-7 gap-1.5", children: [
        Array.from({
          length: leadingBlanks
        }).map((_, i) => /* @__PURE__ */ jsx("div", {}, `b${i}`)),
        days.map((d) => {
          const info = byDay.get(d.toDateString());
          const intensity = info ? Math.min(1, info.total / max) : 0;
          const isSel = selected && isSameDay(selected, d);
          return /* @__PURE__ */ jsxs(motion.button, { whileTap: {
            scale: 0.94
          }, onClick: () => setSelected(d), className: `aspect-square rounded-xl text-xs flex flex-col items-center justify-center transition-all ${isSel ? "ring-2 ring-primary" : ""}`, style: {
            backgroundColor: info ? `color-mix(in oklab, var(--primary) ${15 + intensity * 60}%, transparent)` : "color-mix(in oklab, var(--muted) 60%, transparent)"
          }, children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold", children: d.getDate() }),
            info && /* @__PURE__ */ jsx("div", { className: "text-[9px] opacity-80", children: info.count })
          ] }, d.toISOString());
        })
      ] })
    ] }),
    selected && /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-5", children: [
      /* @__PURE__ */ jsx("h2", { className: "font-bold", children: selected.toLocaleDateString(void 0, {
        weekday: "long",
        month: "long",
        day: "numeric"
      }) }),
      selectedList.length === 0 ? /* @__PURE__ */ jsx("p", { className: "text-muted-foreground text-sm mt-2", children: "No expenses this day. She's mysterious. She spends nothing." }) : /* @__PURE__ */ jsx("ul", { className: "mt-3 space-y-2", children: selectedList.map((e) => {
        const c = catMap.get(e.categoryId);
        return /* @__PURE__ */ jsxs("li", { className: "flex items-center gap-3 p-2 rounded-2xl bg-secondary/40", children: [
          /* @__PURE__ */ jsx("div", { className: "text-2xl", children: c?.emoji ?? "❓" }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold text-sm truncate", children: c?.name ?? "—" }),
            e.note && /* @__PURE__ */ jsx("div", { className: "text-xs text-muted-foreground truncate", children: e.note })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "font-bold text-sm", children: formatMoney(e.amount, state.settings.currency) })
        ] }, e.id);
      }) })
    ] })
  ] });
}
export {
  CalendarPage as component
};
