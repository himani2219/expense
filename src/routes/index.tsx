import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Download, Plus, Trash2, Pencil } from "lucide-react";
import { useBudget, formatMoney, prettyMonth, shiftMonth, monthKey } from "@/lib/store";
import { saveMonthExpenses } from "@/lib/export-expenses";
import { isGoogleConfigured } from "@/lib/drive-auth";
import { toast } from "sonner";
import { ProgressRing } from "@/components/ProgressRing";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lines, say } from "@/lib/humor";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { EmojiPicker } from "@/components/EmojiPicker";
import { CategorySpendDialog } from "@/components/CategorySpendDialog";
import { CATEGORY_EMOJIS } from "@/lib/emojis";
import type { Category } from "@/lib/types";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Home — Budget Bestie 🌸" },
      { name: "description", content: "Your cozy monthly budget dashboard." },
    ],
  }),
  component: Index,
});

function Index() {
  const { state, currentMonth, setCurrentMonth, googleConnected, signInWithGoogle, categoriesForMonth, spentByCategory, addCategory, updateCategory, deleteCategory, copyCategoriesFrom, subscriptionMonthlyTotal, subscriptionSpendInMonth, subscriptionsDueCount, processDueSubscriptions } = useBudget();
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmDel, setConfirmDel] = useState<Category | null>(null);
  const [spendingCategory, setSpendingCategory] = useState<Category | null>(null);

  const cats = categoriesForMonth(currentMonth);
  const totals = useMemo(() => {
    const budget = cats.reduce((a, c) => a + c.budget, 0);
    const spent = cats.reduce((a, c) => a + spentByCategory(c.id, currentMonth), 0);
    return { budget, spent, remaining: budget - spent };
  }, [cats, currentMonth, spentByCategory]);

  const overallPct = totals.budget > 0 ? totals.spent / totals.budget : 0;
  const summaryTag = totals.budget === 0
    ? say(lines.empty, state.settings)
    : overallPct < 0.8
    ? say(lines.cute, state.settings)
    : overallPct <= 1
    ? say(lines.underBudget, state.settings)
    : say(lines.overBudget, state.settings);

  const prevMonth = shiftMonth(currentMonth, -1);
  const prevCats = categoriesForMonth(prevMonth);
  const prevHasCats = prevCats.length > 0;
  const showCopyFromPrev = cats.length === 0 && prevHasCats;

  const handleCopyFromPrev = () => {
    copyCategoriesFrom(prevMonth, currentMonth);
    toast.success(`Copied ${prevCats.length} categories from ${prettyMonth(prevMonth)}`);
  };

  const subMonthly = subscriptionMonthlyTotal();
  const subLogged = subscriptionSpendInMonth(currentMonth);
  const subDue = subscriptionsDueCount();

  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="space-y-1">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="min-w-0">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
              {say(lines.greeting(state.settings.name), state.settings)}
            </h1>
            <p className="text-muted-foreground mt-1">{summaryTag}</p>
          </div>
          <div className="flex items-center gap-1 rounded-2xl glass-card p-1">
            <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setCurrentMonth(shiftMonth(currentMonth, -1))}>
              <ChevronLeft className="size-4" />
            </Button>
            <div className="px-2 text-sm font-semibold min-w-[110px] text-center">{prettyMonth(currentMonth)}</div>
            <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setCurrentMonth(shiftMonth(currentMonth, 1))}>
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
        {showCopyFromPrev && (
          <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-primary/5 px-4 py-3">
            <p className="text-sm text-muted-foreground">
              No categories for {prettyMonth(currentMonth)} yet. Copy budgets from {prettyMonth(prevMonth)}?
            </p>
            <Button variant="outline" className="rounded-2xl shrink-0" onClick={handleCopyFromPrev}>
              Copy last month
            </Button>
          </div>
        )}
      </header>

      {/* Monthly summary */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center gap-6"
      >
        <ProgressRing progress={Math.min(1, overallPct)} size={128} stroke={12}>
          <div className="text-center">
            <div className="text-xs text-muted-foreground">used</div>
            <div className="text-xl font-bold">{Math.round(overallPct * 100)}%</div>
          </div>
        </ProgressRing>
        <div className="flex-1 grid grid-cols-3 gap-4 w-full">
          <Stat label="Budget" value={formatMoney(totals.budget, state.settings.currency)} />
          <Stat label="Spent" value={formatMoney(totals.spent, state.settings.currency)} />
          <Stat label="Left" value={formatMoney(Math.max(0, totals.remaining), state.settings.currency)} accent />
        </div>
        <Button
          variant="outline"
          className="rounded-2xl shrink-0 w-full sm:w-auto"
          onClick={async () => {
            const count = state.expenses.filter((e) => monthKey(e.date) === currentMonth).length;
            if (count === 0) {
              toast.error(`No expenses in ${prettyMonth(currentMonth)}`);
              return;
            }
            if (!googleConnected) {
              if (!isGoogleConfigured()) {
                toast.error("Sign in via Settings → Google Drive sync first");
                return;
              }
              await signInWithGoogle();
            }
            try {
              const result = await saveMonthExpenses(
                state.expenses,
                state.categories,
                currentMonth,
                state.settings.currency,
                "csv",
                { download: true, uploadToDrive: true },
              );
              toast.success("Downloaded & saved to Budget Bestie folder", {
                action: result.folderUrl
                  ? { label: "Open Drive", onClick: () => window.open(result.folderUrl, "_blank") }
                  : undefined,
              });
            } catch (error) {
              toast.error(error instanceof Error ? error.message : "Drive save failed");
            }
          }}
        >
          <Download className="size-4 mr-1.5" />
          Download & save to Drive
        </Button>
      </motion.section>

      {state.subscriptions.length > 0 && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
        >
          <div className="flex-1 grid grid-cols-2 sm:grid-cols-3 gap-4 w-full">
            <Stat label="Subs / month" value={formatMoney(subMonthly, state.settings.currency)} />
            <Stat label="Subs logged" value={formatMoney(subLogged, state.settings.currency)} accent />
            {subDue > 0 && (
              <div className="text-center sm:text-left col-span-2 sm:col-span-1">
                <div className="text-xs text-muted-foreground uppercase tracking-wider">Due</div>
                <div className="text-lg sm:text-xl font-bold text-primary">{subDue} to log</div>
              </div>
            )}
          </div>
          <div className="flex gap-2 w-full sm:w-auto shrink-0">
            {subDue > 0 && (
              <Button variant="outline" className="rounded-2xl flex-1 sm:flex-none" onClick={() => processDueSubscriptions()}>
                Log subs
              </Button>
            )}
            <Button variant="outline" className="rounded-2xl flex-1 sm:flex-none" asChild>
              <Link to="/subscriptions">Manage</Link>
            </Button>
          </div>
        </motion.section>
      )}

      {/* Category grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Categories</h2>
          <div className="flex gap-2">
            {showCopyFromPrev && (
              <Button variant="outline" className="rounded-2xl" onClick={handleCopyFromPrev}>
                Copy last month
              </Button>
            )}
            <Button className="rounded-2xl gradient-primary text-primary-foreground border-0" onClick={() => setCreating(true)}>
              <Plus className="size-4 mr-1" /> New
            </Button>
          </div>
        </div>

        {cats.length === 0 ? (
          <div className="glass-card rounded-3xl p-10 text-center">
            <div className="text-6xl mb-3">🌸</div>
            <h3 className="text-lg font-semibold">No categories yet</h3>
            <p className="text-muted-foreground text-sm mt-1">Create your first vibe. Beauty, Food, Swimming — whatever your heart wants.</p>
            {showCopyFromPrev ? (
              <Button className="mt-5 rounded-2xl gradient-primary text-primary-foreground border-0" onClick={handleCopyFromPrev}>
                Copy from {prettyMonth(prevMonth)}
              </Button>
            ) : (
              <Button className="mt-5 rounded-2xl gradient-primary text-primary-foreground border-0" onClick={() => setCreating(true)}>
                <Plus className="size-4 mr-1" /> Add category
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cats.map((c, i) => {
              const spent = spentByCategory(c.id, currentMonth);
              const pct = c.budget > 0 ? spent / c.budget : 0;
              const remaining = c.budget - spent;
              const over = pct > 1;
              return (
                <motion.div
                  key={c.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  whileHover={{ y: -3 }}
                  whileTap={{ scale: 0.98 }}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSpendingCategory(c)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSpendingCategory(c);
                    }
                  }}
                  className="glass-card rounded-3xl p-5 group relative cursor-pointer transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                >
                  <div className="flex items-start gap-4">
                    <ProgressRing progress={Math.min(1, pct)} size={72} stroke={7} color={over ? "var(--destructive)" : "var(--primary)"}>
                      <span className="text-2xl">{c.emoji}</span>
                    </ProgressRing>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold truncate">{c.name}</h3>
                        <div className="flex opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="icon" className="size-7 rounded-lg" onClick={(e) => { e.stopPropagation(); setEditing(c); }}><Pencil className="size-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="size-7 rounded-lg text-destructive" onClick={(e) => { e.stopPropagation(); setConfirmDel(c); }}><Trash2 className="size-3.5" /></Button>
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">of {formatMoney(c.budget, state.settings.currency)}</div>
                      <div className="mt-3 space-y-0.5">
                        <div className="text-lg font-bold">{formatMoney(spent, state.settings.currency)}</div>
                        <div className={`text-xs ${over ? "text-destructive" : "text-muted-foreground"}`}>
                          {over ? `${formatMoney(-remaining, state.settings.currency)} over` : `${formatMoney(remaining, state.settings.currency)} left`}
                        </div>
                      </div>
                      <div className="text-[10px] text-primary/70 mt-2 font-medium sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        Tap to log spend ✨
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </section>

      <CategorySpendDialog
        category={spendingCategory}
        spent={spendingCategory ? spentByCategory(spendingCategory.id, currentMonth) : 0}
        open={!!spendingCategory}
        onOpenChange={(open) => !open && setSpendingCategory(null)}
      />

      <CategoryDialog
        open={creating || !!editing}
        editing={editing}
        onClose={() => { setCreating(false); setEditing(null); }}
        onSave={(vals) => {
          if (editing) updateCategory(editing.id, vals);
          else addCategory(vals);
        }}
      />

      <AlertDialog open={!!confirmDel} onOpenChange={(o: boolean) => !o && setConfirmDel(null)}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{confirmDel?.name}"?</AlertDialogTitle>
            <AlertDialogDescription>This removes the category from this month. Past expenses stay in history.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-2xl">Nope</AlertDialogCancel>
            <AlertDialogAction className="rounded-2xl bg-destructive text-destructive-foreground" onClick={() => { if (confirmDel) deleteCategory(confirmDel.id); setConfirmDel(null); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="text-center sm:text-left">
      <div className="text-xs text-muted-foreground uppercase tracking-wider">{label}</div>
      <div className={`text-lg sm:text-xl font-bold ${accent ? "text-gradient" : ""}`}>{value}</div>
    </div>
  );
}

function CategoryDialog({ open, editing, onClose, onSave }: { open: boolean; editing: Category | null; onClose: () => void; onSave: (v: { emoji: string; name: string; budget: number }) => void }) {
  const [emoji, setEmoji] = useState(editing?.emoji ?? "🌸");
  const [name, setName] = useState(editing?.name ?? "");
  const [budget, setBudget] = useState<string>(editing?.budget.toString() ?? "");

  useMemo(() => {
    if (open) {
      setEmoji(editing?.emoji ?? "🌸");
      setName(editing?.name ?? "");
      setBudget(editing?.budget.toString() ?? "");
    }
  }, [open, editing]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="rounded-3xl glass-card border-0 max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit category" : "New category ✨"}</DialogTitle>
          <DialogDescription>Give it a vibe and a monthly budget.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <EmojiPicker value={emoji} onChange={setEmoji} options={CATEGORY_EMOJIS} />
          <div className="space-y-2">
            <Label>Name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Beauty" className="rounded-2xl h-12" />
          </div>
          <div className="space-y-2">
            <Label>Monthly budget</Label>
            <Input inputMode="decimal" value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="0" className="rounded-2xl h-12 text-lg font-semibold" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="ghost" className="rounded-2xl" onClick={onClose}>Cancel</Button>
          <Button className="rounded-2xl gradient-primary text-primary-foreground border-0" onClick={() => {
            const b = Number(budget);
            if (!name.trim() || !b || b < 0) return;
            onSave({ emoji: emoji || "🌸", name: name.trim(), budget: b });
            onClose();
          }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
