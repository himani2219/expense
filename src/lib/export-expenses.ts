import { uploadExportToDrive } from "./drive-sync";
import type { Category, Expense } from "./types";
import { monthKey, prettyMonth } from "./store";

export type MonthExpenseExport = {
  month: string;
  monthLabel: string;
  currency: string;
  total: number;
  expenses: Array<{
    date: string;
    category: string;
    emoji: string;
    amount: number;
    note: string;
  }>;
};

function escapeCsv(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function buildMonthExpenseExport(
  expenses: Expense[],
  categories: Category[],
  month: string,
  currency: string,
): MonthExpenseExport {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const monthExpenses = expenses
    .filter((e) => monthKey(e.date) === month)
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));

  const rows = monthExpenses.map((e) => {
    const cat = catMap.get(e.categoryId);
    return {
      date: new Date(e.date).toISOString().slice(0, 10),
      category: cat?.name ?? "Uncategorized",
      emoji: cat?.emoji ?? "❓",
      amount: e.amount,
      note: e.note ?? "",
    };
  });

  return {
    month,
    monthLabel: prettyMonth(month),
    currency,
    total: rows.reduce((sum, r) => sum + r.amount, 0),
    expenses: rows,
  };
}

export function monthExpenseToJson(data: MonthExpenseExport): string {
  return JSON.stringify(data, null, 2);
}

export function monthExpenseToCsv(data: MonthExpenseExport): string {
  const lines = [
    `Month,${escapeCsv(data.monthLabel)}`,
    `Currency,${escapeCsv(data.currency)}`,
    `Total,${data.total}`,
    "",
    "Date,Category,Amount,Note",
    ...data.expenses.map((e) =>
      [e.date, `${e.emoji} ${e.category}`, e.amount, escapeCsv(e.note)].join(","),
    ),
  ];
  return lines.join("\n");
}

export function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function saveMonthExpenses(
  expenses: Expense[],
  categories: Category[],
  month: string,
  currency: string,
  format: "csv" | "json",
  options?: { download?: boolean; uploadToDrive?: boolean },
): Promise<{ folderUrl?: string }> {
  const data = buildMonthExpenseExport(expenses, categories, month, currency);
  const slug = month;
  const download = options?.download !== false;
  const uploadToDrive = options?.uploadToDrive === true;

  const content = format === "csv" ? monthExpenseToCsv(data) : monthExpenseToJson(data);
  const filename = `expenses-${slug}.${format}`;
  const mime = format === "csv" ? "text/csv" : "application/json";

  if (download) {
    downloadTextFile(content, `budget-bestie-${filename}`, mime);
  }

  if (uploadToDrive) {
    const result = await uploadExportToDrive(filename, content, mime);
    return { folderUrl: result.folderUrl };
  }

  return {};
}

/** @deprecated use saveMonthExpenses */
export function downloadMonthExpenses(
  expenses: Expense[],
  categories: Category[],
  month: string,
  currency: string,
  format: "csv" | "json",
) {
  void saveMonthExpenses(expenses, categories, month, currency, format, { download: true });
}
