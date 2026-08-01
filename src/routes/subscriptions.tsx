import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Bell, BellOff, Receipt, Zap } from "lucide-react";
import { differenceInCalendarDays, startOfDay } from "date-fns";
import { useBudget, formatMoney } from "@/lib/store";
import { monthlyEquivalent } from "@/lib/subscriptions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Frequency } from "@/lib/types";
import { EmojiPicker } from "@/components/EmojiPicker";
import { SUBSCRIPTION_EMOJIS } from "@/lib/emojis";

export const Route = createFileRoute("/subscriptions")({
  head: () => ({ meta: [{ title: "Subscriptions — Budget Bestie 🌸" }, { name: "description", content: "Track recurring subscriptions." }] }),
  component: SubsPage,
});

function SubsPage() {
  const {
    state,
    currentMonth,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    subscriptionMonthlyTotal,
    subscriptionSpendInMonth,
    subscriptionsDueCount,
    processDueSubscriptions,
    logSubscriptionCharge,
  } = useBudget();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ emoji: "🔔", name: "", amount: "", renewalDate: new Date().toISOString().slice(0, 10), frequency: "monthly" as Frequency, reminder: true });

  const monthlyTotal = subscriptionMonthlyTotal();
  const loggedThisMonth = subscriptionSpendInMonth(currentMonth);
  const dueCount = subscriptionsDueCount();

  const sorted = useMemo(
    () => [...state.subscriptions].sort((a, b) => new Date(a.renewalDate).getTime() - new Date(b.renewalDate).getTime()),
    [state.subscriptions],
  );

  const submit = () => {
    const amt = Number(form.amount);
    if (!form.name.trim() || !amt) return;
    addSubscription({ emoji: form.emoji || "🔔", name: form.name.trim(), amount: amt, renewalDate: new Date(form.renewalDate).toISOString(), frequency: form.frequency, reminder: form.reminder });
    setOpen(false);
    setForm({ emoji: "🔔", name: "", amount: "", renewalDate: new Date().toISOString().slice(0, 10), frequency: "monthly", reminder: true });
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-extrabold">Subscriptions 🔔</h1>
          <p className="text-muted-foreground mt-1">Recurring charges auto-log to your expense dashboard.</p>
        </div>
        <Button className="rounded-2xl gradient-primary text-primary-foreground border-0" onClick={() => setOpen(true)}>
          <Plus className="size-4 mr-1" /> New
        </Button>
      </header>

      {state.subscriptions.length > 0 && (
        <section className="glass-card rounded-3xl p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Monthly burn</div>
            <div className="text-2xl font-bold mt-1">{formatMoney(monthlyTotal, state.settings.currency)}</div>
            <div className="text-xs text-muted-foreground mt-0.5">normalized across weekly/yearly</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">Logged this month</div>
            <div className="text-2xl font-bold mt-1">{formatMoney(loggedThisMonth, state.settings.currency)}</div>
            <Link to="/expenses" className="text-xs text-primary hover:underline mt-0.5 inline-block">View in expenses →</Link>
          </div>
          <div className="flex flex-col justify-between gap-2">
            <div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Due to log</div>
              <div className="text-2xl font-bold mt-1">{dueCount}</div>
            </div>
            {dueCount > 0 && (
              <Button variant="outline" className="rounded-2xl w-full sm:w-auto" onClick={() => processDueSubscriptions()}>
                <Zap className="size-4 mr-1.5" /> Log all due
              </Button>
            )}
          </div>
        </section>
      )}

      {state.subscriptions.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center">
          <div className="text-6xl mb-3">🔔</div>
          <p className="text-muted-foreground">Add your first sub — Spotify, Netflix, gym…</p>
          <p className="text-muted-foreground text-sm mt-2">Charges auto-log to a Subscriptions category on your dashboard.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence>
            {sorted.map((s) => {
              const days = differenceInCalendarDays(startOfDay(new Date(s.renewalDate)), startOfDay(new Date()));
              const due = days <= 0;
              const monthly = monthlyEquivalent(s);
              return (
                <motion.li key={s.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass-card rounded-2xl p-4 flex items-center gap-3 sm:gap-4 flex-wrap sm:flex-nowrap">
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl">{s.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-semibold truncate">{s.name}</div>
                      <div className="font-bold shrink-0">
                        {formatMoney(s.amount, state.settings.currency)}
                        <span className="text-xs text-muted-foreground font-normal">/{s.frequency === "monthly" ? "mo" : s.frequency === "yearly" ? "yr" : "wk"}</span>
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground flex flex-wrap gap-x-2 gap-y-0.5">
                      <span>{days > 0 ? `renews in ${days} day${days === 1 ? "" : "s"}` : days === 0 ? "renews today" : `due ${-days} day${days === -1 ? "" : "s"} ago`}</span>
                      <span>·</span>
                      <span>≈ {formatMoney(monthly, state.settings.currency)}/mo</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 ml-auto">
                    <Button
                      variant={due ? "default" : "outline"}
                      size="sm"
                      className={`rounded-xl ${due ? "gradient-primary text-primary-foreground border-0" : ""}`}
                      onClick={() => logSubscriptionCharge(s.id)}
                    >
                      <Receipt className="size-3.5 mr-1" /> Log
                    </Button>
                    <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => updateSubscription(s.id, { reminder: !s.reminder })}>
                      {s.reminder ? <Bell className="size-4 text-primary" /> : <BellOff className="size-4 text-muted-foreground" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground hover:text-destructive" onClick={() => deleteSubscription(s.id)}>
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl glass-card border-0 max-w-md">
          <DialogHeader><DialogTitle>New subscription 🔔</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <EmojiPicker value={form.emoji} onChange={(emoji) => setForm({ ...form, emoji })} options={SUBSCRIPTION_EMOJIS} />
            <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Spotify" className="rounded-2xl h-12" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Amount</Label><Input inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="rounded-2xl h-12" /></div>
              <div className="space-y-2"><Label>Frequency</Label>
                <Select value={form.frequency} onValueChange={(v) => setForm({ ...form, frequency: v as Frequency })}>
                  <SelectTrigger className="rounded-2xl h-12"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-2xl">
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2"><Label>Next renewal</Label><Input type="date" value={form.renewalDate} onChange={(e) => setForm({ ...form, renewalDate: e.target.value })} className="rounded-2xl h-12" /></div>
            <p className="text-xs text-muted-foreground">When due, this logs an expense under Subscriptions on your home dashboard.</p>
          </div>
          <DialogFooter>
            <Button variant="ghost" className="rounded-2xl" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="rounded-2xl gradient-primary text-primary-foreground border-0" onClick={submit}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
