export type ThemeName = "sakura" | "lavender" | "matcha" | "mocha" | "midnight";

export interface Category {
  id: string;
  emoji: string;
  name: string;
  budget: number; // monthly
  createdMonth: string; // yyyy-MM
}

export interface Expense {
  id: string;
  categoryId: string;
  amount: number;
  date: string; // ISO
  note?: string;
}

export interface WishlistItem {
  id: string;
  emoji: string;
  name: string;
  price: number;
  saved: number;
  purchased: boolean;
}

export interface Goal {
  id: string;
  emoji: string;
  name: string;
  target: number;
  saved: number;
  deadline?: string;
  completed: boolean;
}

export type Frequency = "monthly" | "yearly" | "weekly";

export interface Subscription {
  id: string;
  emoji: string;
  name: string;
  amount: number;
  renewalDate: string; // ISO date
  frequency: Frequency;
  reminder: boolean;
}

export interface Settings {
  humor: boolean;
  theme: ThemeName;
  dark: boolean;
  currency: string;
  name: string;
  seenMonths: string[]; // months acknowledged
}

export interface AppState {
  categories: Category[];
  expenses: Expense[];
  wishlist: WishlistItem[];
  goals: Goal[];
  subscriptions: Subscription[];
  achievements: string[];
  settings: Settings;
}