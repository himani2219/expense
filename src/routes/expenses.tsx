import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Search, Trash2 } from "lucide-react";
import { useBudget, formatMoney, monthKey, prettyMonth } from "@/lib/store";
import { saveMonthExpenses } from "@/lib/export-expenses";
import { isGoogleConfigured } from "@/lib/drive-auth";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/expenses")({
  head: () => ({ meta: [{ title: "Expenses — Budget Bestie 🌸" }, { name: "description", content: "Every expense you've ever logged." }] }),
  component: ExpensesPage,
});

function ExpensesPage() {
  const { state, currentMonth, googleConnected, signInWithGoogle, deleteExpense, restoreExpense } = useBudget();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [month, setMonth] = useState<string>(currentMonth);
  const [sort, setSort] = useState<"new" | "old" | "high" | "low">("new");

  const downloadMonth = month === "all" ? currentMonth : month;
  const monthExpenseCount = useMemo(
    () => state.expenses.filter((e) => monthKey(e.date) === downloadMonth).length,
    [state.expenses, downloadMonth],
  );

  const handleDownload = async (format: "csv" | "json", uploadToDrive = false) => {
    if (monthExpenseCount === 0) {
      toast.error(`No expenses in ${prettyMonth(downloadMonth)}`);
      return;
    }
    if (uploadToDrive && !googleConnected) {
      if (!isGoogleConfigured()) {
        toast.error("Google Drive is not configured on this site");
        return;
      }
      try {
        await signInWithGoogle();
      } catch {
        return;
      }
    }
    try {
      const result = await saveMonthExpenses(
        state.expenses,
        state.categories,
        downloadMonth,
        state.settings.currency,
        format,
        { download: !uploadToDrive, uploadToDrive },
      );
      if (uploadToDrive && result.folderUrl) {
        toast.success(`Saved to Budget Bestie folder in Drive`, {
          action: { label: "Open", onClick: () => window.open(result.folderUrl, "_blank") },
        });
      } else {
        toast.success(`Downloaded ${prettyMonth(downloadMonth)} expenses`);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save to Drive");
    }
  };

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

  const handleDelete = (id: string) => {
    const e = state.expenses.find((x) => x.id === id);
    if (!e) return;
    deleteExpense(id);
    toast("Expense deleted", {
      action: { label: "Undo", onClick: () => restoreExpense(e) },
    });
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Expense history 📜</h1>
          <p className="text-muted-foreground mt-1">Every purchase, every impulse buy. No judgment.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" className="rounded-2xl" onClick={() => void handleDownload("csv", false)}>
            <Download className="size-4 mr-1.5" />
            Download CSV
          </Button>
          <Button variant="outline" className="rounded-2xl" onClick={() => void handleDownload("json", false)}>
            Download JSON
          </Button>
          <Button className="rounded-2xl gradient-primary border-0" onClick={() => void handleDownload("csv", true)}>
            <Download className="size-4 mr-1.5" />
            Save to Google Drive
          </Button>
        </div>
      </header>

      <div className="glass-card rounded-3xl p-4 space-y-3">
        <div className="relative">
          <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes or categories…" className="pl-10 rounded-2xl h-11" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          <Select value={cat} onValueChange={setCat}>
            <SelectTrigger className="rounded-2xl h-11"><SelectValue placeholder="Category" /></SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="all">All categories</SelectItem>
              {state.categories.map((c) => <SelectItem key={c.id} value={c.id}>{c.emoji} {c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="rounded-2xl h-11"><SelectValue placeholder="Month" /></SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="all">All months</SelectItem>
              {months.map((m) => <SelectItem key={m} value={m}>{prettyMonth(m)}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={sort} onValueChange={(v) => setSort(v as any)}>
            <SelectTrigger className="rounded-2xl h-11 col-span-2 sm:col-span-1"><SelectValue /></SelectTrigger>
            <SelectContent className="rounded-2xl">
              <SelectItem value="new">Newest first</SelectItem>
              <SelectItem value="old">Oldest first</SelectItem>
              <SelectItem value="high">Highest amount</SelectItem>
              <SelectItem value="low">Lowest amount</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center">
          <div className="text-6xl mb-3">💸</div>
          <p className="text-muted-foreground">No expenses match — try tapping the ✨ button to log one.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {filtered.map((e) => {
              const c = catMap.get(e.categoryId);
              return (
                <motion.li
                  key={e.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="glass-card rounded-2xl p-4 flex items-center gap-4"
                >
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl">{c?.emoji ?? "❓"}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-semibold truncate">{c?.name ?? "Uncategorized"}</div>
                      <div className="font-bold shrink-0">{formatMoney(e.amount, state.settings.currency)}</div>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {new Date(e.date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      {e.note ? ` · ${e.note}` : ""}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground hover:text-destructive" onClick={() => handleDelete(e.id)}>
                    <Trash2 className="size-4" />
                  </Button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </div>
  );
}