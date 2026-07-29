import { jsxs, jsx, Fragment } from "react/jsx-runtime";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { u as useBudget, a as shiftMonth, f as formatMoney, p as prettyMonth } from "./router-XtnAX_Us.js";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, XAxis, Bar } from "recharts";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "sonner";
import "lucide-react";
import "@radix-ui/react-dialog";
import "clsx";
import "tailwind-merge";
import "@radix-ui/react-label";
import "class-variance-authority";
import "@radix-ui/react-slot";
import "@radix-ui/react-select";
const COLORS = ["oklch(0.78 0.14 355)", "oklch(0.75 0.13 320)", "oklch(0.72 0.13 30)", "oklch(0.72 0.12 145)", "oklch(0.72 0.14 260)", "oklch(0.7 0.12 60)"];
function InsightsPage() {
  const {
    state,
    currentMonth,
    categoriesForMonth,
    expensesForMonth,
    spentByCategory
  } = useBudget();
  const cats = categoriesForMonth(currentMonth);
  const monthExp = expensesForMonth(currentMonth);
  const prevMonth = shiftMonth(currentMonth, -1);
  const prevExp = expensesForMonth(prevMonth);
  const totalThis = monthExp.reduce((a, b) => a + b.amount, 0);
  const totalPrev = prevExp.reduce((a, b) => a + b.amount, 0);
  const pieData = cats.map((c) => ({
    name: c.name,
    value: spentByCategory(c.id, currentMonth),
    emoji: c.emoji
  })).filter((d) => d.value > 0);
  const daysInMonth = new Date(Number(currentMonth.split("-")[0]), Number(currentMonth.split("-")[1]), 0).getDate();
  const dailySpend = useMemo(() => {
    const arr = Array.from({
      length: daysInMonth
    }, (_, i) => ({
      day: i + 1,
      amount: 0
    }));
    monthExp.forEach((e) => {
      const d = new Date(e.date).getDate();
      arr[d - 1].amount += e.amount;
    });
    return arr;
  }, [monthExp, daysInMonth]);
  const activeDays = dailySpend.filter((d) => d.amount > 0).length;
  const noSpendDays = dailySpend.filter((d) => d.amount === 0).length;
  const avgDaily = activeDays > 0 ? totalThis / activeDays : 0;
  const biggest = pieData.slice().sort((a, b) => b.value - a.value)[0];
  const highest = monthExp.slice().sort((a, b) => b.amount - a.amount)[0];
  const savedVsPrev = totalPrev - totalThis;
  const overCats = cats.filter((c) => spentByCategory(c.id, currentMonth) > c.budget);
  const underCats = cats.filter((c) => spentByCategory(c.id, currentMonth) < c.budget * 0.6 && c.budget > 0);
  const catMap = new Map(state.categories.map((c) => [c.id, c]));
  const insights = [];
  if (biggest) insights.push({
    emoji: "🌟",
    title: "Biggest category",
    body: `${biggest.emoji} ${biggest.name} — ${formatMoney(biggest.value, state.settings.currency)}`
  });
  if (highest) insights.push({
    emoji: "💸",
    title: "Priciest expense",
    body: `${catMap.get(highest.categoryId)?.emoji ?? ""} ${catMap.get(highest.categoryId)?.name ?? "—"} — ${formatMoney(highest.amount, state.settings.currency)}${highest.note ? ` · ${highest.note}` : ""}`
  });
  if (prevExp.length > 0) insights.push({
    emoji: savedVsPrev >= 0 ? "✨" : "💀",
    title: savedVsPrev >= 0 ? "Saved vs last month" : "Over last month",
    body: `${formatMoney(Math.abs(savedVsPrev), state.settings.currency)} ${savedVsPrev >= 0 ? "less spent than " : "more than "}${prettyMonth(prevMonth)}`
  });
  insights.push({
    emoji: "📊",
    title: "Average daily",
    body: activeDays > 0 ? formatMoney(avgDaily, state.settings.currency) : "No spend yet"
  });
  insights.push({
    emoji: "🌙",
    title: "No-spend days",
    body: `${noSpendDays} day${noSpendDays === 1 ? "" : "s"} — she's mysterious.`
  });
  if (overCats.length) insights.push({
    emoji: "🔥",
    title: "Overspent",
    body: overCats.map((c) => `${c.emoji} ${c.name}`).join(", ")
  });
  if (underCats.length) insights.push({
    emoji: "🌱",
    title: "Under budget queen",
    body: underCats.map((c) => `${c.emoji} ${c.name}`).join(", ")
  });
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("header", { children: [
      /* @__PURE__ */ jsx("h1", { className: "text-3xl font-extrabold", children: "Spending insights ✨" }),
      /* @__PURE__ */ jsxs("p", { className: "text-muted-foreground mt-1", children: [
        prettyMonth(currentMonth),
        " · your money story"
      ] })
    ] }),
    pieData.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-10 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "text-6xl mb-3", children: "📊" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground", children: "Log some expenses to unlock insights." })
    ] }) : /* @__PURE__ */ jsxs(Fragment, { children: [
      /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: [
        /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-5", children: [
          /* @__PURE__ */ jsx("h2", { className: "font-bold mb-2", children: "Where the money went" }),
          /* @__PURE__ */ jsx("div", { className: "h-56", children: /* @__PURE__ */ jsx(ResponsiveContainer, { children: /* @__PURE__ */ jsxs(PieChart, { children: [
            /* @__PURE__ */ jsx(Pie, { data: pieData, dataKey: "value", innerRadius: 45, outerRadius: 80, paddingAngle: 3, children: pieData.map((_, i) => /* @__PURE__ */ jsx(Cell, { fill: COLORS[i % COLORS.length] }, i)) }),
            /* @__PURE__ */ jsx(Tooltip, { formatter: (v) => formatMoney(Number(v ?? 0), state.settings.currency) })
          ] }) }) }),
          /* @__PURE__ */ jsx("ul", { className: "mt-2 text-sm space-y-1", children: pieData.map((d, i) => /* @__PURE__ */ jsxs("li", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsx("span", { className: "size-3 rounded-full", style: {
              background: COLORS[i % COLORS.length]
            } }),
            /* @__PURE__ */ jsxs("span", { className: "flex-1", children: [
              d.emoji,
              " ",
              d.name
            ] }),
            /* @__PURE__ */ jsx("span", { className: "font-semibold", children: formatMoney(d.value, state.settings.currency) })
          ] }, d.name)) })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-5", children: [
          /* @__PURE__ */ jsx("h2", { className: "font-bold mb-2", children: "Daily spend" }),
          /* @__PURE__ */ jsx("div", { className: "h-56", children: /* @__PURE__ */ jsx(ResponsiveContainer, { children: /* @__PURE__ */ jsxs(BarChart, { data: dailySpend, children: [
            /* @__PURE__ */ jsx(XAxis, { dataKey: "day", fontSize: 10, stroke: "currentColor", tickLine: false, axisLine: false }),
            /* @__PURE__ */ jsx(Tooltip, { formatter: (v) => formatMoney(Number(v ?? 0), state.settings.currency) }),
            /* @__PURE__ */ jsx(Bar, { dataKey: "amount", fill: "oklch(0.78 0.14 355)", radius: [6, 6, 0, 0] })
          ] }) }) })
        ] })
      ] }),
      /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4", children: insights.map((ins, i) => /* @__PURE__ */ jsxs(motion.div, { initial: {
        opacity: 0,
        y: 10
      }, animate: {
        opacity: 1,
        y: 0
      }, transition: {
        delay: i * 0.05
      }, className: "glass-card rounded-3xl p-5", children: [
        /* @__PURE__ */ jsx("div", { className: "text-3xl", children: ins.emoji }),
        /* @__PURE__ */ jsx("div", { className: "mt-2 text-sm uppercase tracking-wider text-muted-foreground", children: ins.title }),
        /* @__PURE__ */ jsx("div", { className: "mt-1 font-semibold", children: ins.body })
      ] }, i)) })
    ] })
  ] });
}
export {
  InsightsPage as component
};
