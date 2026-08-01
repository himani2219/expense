import { addMonths, addWeeks, addYears, startOfDay } from "date-fns";

import type { AppState, Category, Expense, Frequency, Subscription } from "./types";

export const SUBSCRIPTIONS_CATEGORY_NAME = "Subscriptions";
export const SUBSCRIPTION_NOTE_PREFIX = "sub:";

export function subscriptionNoteId(subId: string) {
  return `${SUBSCRIPTION_NOTE_PREFIX}${subId}`;
}

export function isSubscriptionExpense(note?: string) {
  return note?.startsWith(SUBSCRIPTION_NOTE_PREFIX) ?? false;
}

export function monthlyEquivalent(sub: Subscription): number {
  switch (sub.frequency) {
    case "weekly":
      return (sub.amount * 52) / 12;
    case "yearly":
      return sub.amount / 12;
    default:
      return sub.amount;
  }
}

export function totalMonthlyEquivalent(subs: Subscription[]): number {
  return subs.reduce((sum, s) => sum + monthlyEquivalent(s), 0);
}

export function advanceRenewal(date: Date, frequency: Frequency): Date {
  if (frequency === "weekly") return addWeeks(date, 1);
  if (frequency === "yearly") return addYears(date, 1);
  return addMonths(date, 1);
}

function monthKeyFromDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function getOrCreateSubscriptionsCategory(
  categories: Category[],
  month: string,
  monthlyBudget: number,
  createId: () => string,
): { categories: Category[]; category: Category } {
  const existing = categories.find(
    (c) => c.name === SUBSCRIPTIONS_CATEGORY_NAME && c.createdMonth === month,
  );
  if (existing) return { categories, category: existing };

  const category: Category = {
    id: createId(),
    emoji: "🔔",
    name: SUBSCRIPTIONS_CATEGORY_NAME,
    budget: Math.round(monthlyBudget),
    createdMonth: month,
  };
  return { categories: [...categories, category], category };
}

export type SubscriptionChargeLog = { name: string; amount: number };

export function applySubscriptionCharges(
  state: AppState,
  createId: () => string,
  today = startOfDay(new Date()),
): { state: AppState; logged: SubscriptionChargeLog[] } {
  if (state.subscriptions.length === 0) {
    return { state, logged: [] };
  }

  const logged: SubscriptionChargeLog[] = [];
  let categories = [...state.categories];
  let expenses = [...state.expenses];
  const subscriptions = state.subscriptions.map((sub) => ({ ...sub }));

  const monthlyBudget = totalMonthlyEquivalent(subscriptions);

  for (let i = 0; i < subscriptions.length; i++) {
    const sub = subscriptions[i];
    let renewal = startOfDay(new Date(sub.renewalDate));
    let safety = 0;

    while (renewal <= today && safety < 24) {
      safety += 1;
      const chargeMonth = monthKeyFromDate(renewal);
      const catResult = getOrCreateSubscriptionsCategory(categories, chargeMonth, monthlyBudget, createId);
      categories = catResult.categories;
      const categoryId = catResult.category.id;

      const note = subscriptionNoteId(sub.id);
      const chargeIso = renewal.toISOString();
      const alreadyLogged = expenses.some(
        (e) => e.note?.startsWith(note) && startOfDay(new Date(e.date)).getTime() === renewal.getTime(),
      );

      if (!alreadyLogged) {
        const expense: Expense = {
          id: createId(),
          categoryId,
          amount: sub.amount,
          date: chargeIso,
          note: `${note} ${sub.emoji} ${sub.name}`,
        };
        expenses = [expense, ...expenses];
        logged.push({ name: sub.name, amount: sub.amount });
      }

      renewal = advanceRenewal(renewal, sub.frequency);
    }

    subscriptions[i] = { ...sub, renewalDate: renewal.toISOString() };
  }

  return {
    state: { ...state, categories, expenses, subscriptions },
    logged,
  };
}

export function subscriptionSpendInMonth(expenses: Expense[], month: string): number {
  return expenses
    .filter((e) => isSubscriptionExpense(e.note) && monthKeyFromDate(new Date(e.date)) === month)
    .reduce((sum, e) => sum + e.amount, 0);
}

export function subscriptionsDueCount(subs: Subscription[], today = startOfDay(new Date())): number {
  return subs.filter((s) => startOfDay(new Date(s.renewalDate)) <= today).length;
}

export function chargeSubscription(
  state: AppState,
  subId: string,
  createId: () => string,
): { state: AppState; logged: SubscriptionChargeLog | null } {
  const idx = state.subscriptions.findIndex((s) => s.id === subId);
  if (idx < 0) return { state, logged: null };

  const sub = state.subscriptions[idx];
  const today = startOfDay(new Date());
  let renewal = startOfDay(new Date(sub.renewalDate));
  if (renewal > today) renewal = today;

  const chargeMonth = monthKeyFromDate(renewal);
  const monthlyBudget = totalMonthlyEquivalent(state.subscriptions);
  const catResult = getOrCreateSubscriptionsCategory(state.categories, chargeMonth, monthlyBudget, createId);
  const note = subscriptionNoteId(sub.id);
  const alreadyLogged = state.expenses.some(
    (e) => e.note?.startsWith(note) && startOfDay(new Date(e.date)).getTime() === renewal.getTime(),
  );

  if (alreadyLogged) {
    return { state, logged: null };
  }

  const expense: Expense = {
    id: createId(),
    categoryId: catResult.category.id,
    amount: sub.amount,
    date: renewal.toISOString(),
    note: `${note} ${sub.emoji} ${sub.name}`,
  };

  const subscriptions = [...state.subscriptions];
  subscriptions[idx] = {
    ...sub,
    renewalDate: advanceRenewal(renewal, sub.frequency).toISOString(),
  };

  return {
    state: {
      ...state,
      categories: catResult.categories,
      expenses: [expense, ...state.expenses],
      subscriptions,
    },
    logged: { name: sub.name, amount: sub.amount },
  };
}
