import type { Settings } from "./types";

export function say(msg: { fun: string; pro: string }, settings: Settings): string {
  return settings.humor ? msg.fun : msg.pro;
}

export const lines = {
  greeting: (name: string) => ({
    fun: `Hi ${name || "Bestie"} 🌸`,
    pro: `Welcome back, ${name || "there"}`,
  }),
  expenseAdded: (amt: string, cat: string) => ({
    fun: `✨ Added ${amt} to ${cat}. Shopping really said 'add to cart.'`,
    pro: `Added ${amt} to ${cat}.`,
  }),
  underBudget: {
    fun: "You're literally slaying 💅",
    pro: "You're under budget this month.",
  },
  overBudget: {
    fun: "Girl math stopped mathing 💀",
    pro: "You've exceeded this budget.",
  },
  cute: {
    fun: "Budget looking cute ✨",
    pro: "Budget on track.",
  },
  noSpend: {
    fun: "She's mysterious. She spends nothing.",
    pro: "No spending logged today.",
  },
  glowup: {
    fun: "Financial glow-up loading...",
    pro: "Great financial progress.",
  },
  future: {
    fun: "Future you is obsessed with current you.",
    pro: "Nice long-term thinking.",
  },
  empty: {
    fun: "Nothing here yet, bestie ✨",
    pro: "Nothing here yet.",
  },
};