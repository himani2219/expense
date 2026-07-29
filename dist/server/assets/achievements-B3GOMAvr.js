import { jsxs, jsx } from "react/jsx-runtime";
import { motion } from "framer-motion";
import { u as useBudget, m as monthKey } from "./router-O72PLcAm.js";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "react";
import "sonner";
import "lucide-react";
import "@radix-ui/react-dialog";
import "clsx";
import "tailwind-merge";
import "@radix-ui/react-label";
import "class-variance-authority";
import "@radix-ui/react-slot";
import "@radix-ui/react-select";
const ACHIEVEMENTS = [{
  id: "queen",
  emoji: "🌸",
  title: "Budget Queen",
  desc: "Stayed under every category budget this month",
  check: ({
    categoriesForMonth,
    spentByCategory,
    currentMonth
  }) => {
    const cats = categoriesForMonth(currentMonth);
    return cats.length > 0 && cats.every((c) => spentByCategory(c.id, currentMonth) <= c.budget);
  }
}, {
  id: "nospend",
  emoji: "💅",
  title: "No Spend Girl",
  desc: "7-day no-spend streak",
  check: ({
    state
  }) => {
    const days = new Set(state.expenses.map((e) => new Date(e.date).toDateString()));
    let streak = 0;
    for (let i = 0; i < 30; i++) {
      const d = /* @__PURE__ */ new Date();
      d.setDate(d.getDate() - i);
      if (!days.has(d.toDateString())) streak++;
      else break;
    }
    return streak >= 7;
  }
}, {
  id: "glowup",
  emoji: "✨",
  title: "Financial Glow Up",
  desc: "Logged 20+ expenses total",
  check: ({
    state
  }) => state.expenses.length >= 20
}, {
  id: "goal",
  emoji: "🎯",
  title: "Goal Getter",
  desc: "Completed a savings goal",
  check: ({
    state
  }) => state.goals.some((g) => g.completed || g.saved >= g.target)
}, {
  id: "wish",
  emoji: "💖",
  title: "Manifesting Queen",
  desc: "Marked a wishlist item as purchased",
  check: ({
    state
  }) => state.wishlist.some((w) => w.purchased)
}, {
  id: "consistent",
  emoji: "🏊",
  title: "Consistency Queen",
  desc: "Logged expenses in 3+ different months",
  check: ({
    state
  }) => new Set(state.expenses.map((e) => monthKey(e.date))).size >= 3
}];
function AchievementsPage() {
  const ctx = useBudget();
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("header", { children: [
      /* @__PURE__ */ jsx("h1", { className: "text-3xl font-extrabold", children: "Achievements 🏆" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-1", children: "Character development, unlocked." })
    ] }),
    /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4", children: ACHIEVEMENTS.map((a, i) => {
      const unlocked = a.check(ctx);
      return /* @__PURE__ */ jsxs(motion.div, { initial: {
        opacity: 0,
        y: 10
      }, animate: {
        opacity: 1,
        y: 0
      }, transition: {
        delay: i * 0.05
      }, whileHover: {
        y: -3
      }, className: `rounded-3xl p-6 text-center relative overflow-hidden ${unlocked ? "glass-card" : "bg-muted/40 border border-border/40"}`, children: [
        /* @__PURE__ */ jsx("div", { className: `text-6xl mb-2 ${unlocked ? "" : "grayscale opacity-40"}`, children: a.emoji }),
        /* @__PURE__ */ jsx("div", { className: "font-bold", children: a.title }),
        /* @__PURE__ */ jsx("div", { className: "text-xs text-muted-foreground mt-1", children: a.desc }),
        unlocked && /* @__PURE__ */ jsx(motion.div, { initial: {
          scale: 0
        }, animate: {
          scale: 1
        }, className: "mt-3 inline-block text-xs px-3 py-1 rounded-full gradient-primary text-primary-foreground font-semibold", children: "Unlocked ✨" })
      ] }, a.id);
    }) })
  ] });
}
export {
  AchievementsPage as component
};
