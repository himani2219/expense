import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Bell, BellOff } from "lucide-react";
import { useBudget, formatMoney } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { differenceInCalendarDays } from "date-fns";
import type { Frequency } from "@/lib/types";

export const Route = createFileRoute("/subscriptions")({
  head: () => ({ meta: [{ title: "Subscriptions — Budget Bestie 🌸" }, { name: "description", content: "Track recurring subscriptions." }] }),
  component: SubsPage,
});

function SubsPage() {
  const { state, addSubscription, updateSubscription, deleteSubscription } = useBudget();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ emoji: "🔔", name: "", amount: "", renewalDate: new Date().toISOString().slice(0, 10), frequency: "monthly" as Frequency, reminder: true });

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
          <p className="text-muted-foreground mt-1">The silent money drains.</p>
        </div>
        <Button className="rounded-2xl gradient-primary text-primary-foreground border-0" onClick={() => setOpen(true)}><Plus className="size-4 mr-1" /> New</Button>
      </header>

      {state.subscriptions.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center"><div className="text-6xl mb-3">🔔</div><p className="text-muted-foreground">Add your first sub — Spotify, Netflix, gym…</p></div>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence>
            {state.subscriptions.map((s) => {
              const days = differenceInCalendarDays(new Date(s.renewalDate), new Date());
              return (
                <motion.li key={s.id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="glass-card rounded-2xl p-4 flex items-center gap-4">
                  <div className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl">{s.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-semibold truncate">{s.name}</div>
                      <div className="font-bold shrink-0">{formatMoney(s.amount, state.settings.currency)}<span className="text-xs text-muted-foreground font-normal">/{s.frequency === "monthly" ? "mo" : s.frequency === "yearly" ? "yr" : "wk"}</span></div>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {days > 0 ? `renews in ${days} day${days === 1 ? "" : "s"}` : days === 0 ? "renews today" : `overdue ${-days} day${days === -1 ? "" : "s"}`}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => updateSubscription(s.id, { reminder: !s.reminder })}>
                    {s.reminder ? <Bell className="size-4 text-primary" /> : <BellOff className="size-4 text-muted-foreground" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="rounded-xl text-muted-foreground hover:text-destructive" onClick={() => deleteSubscription(s.id)}><Trash2 className="size-4" /></Button>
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
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <div className="space-y-2"><Label>Emoji</Label><Input value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })} maxLength={2} className="rounded-2xl h-12 text-center text-2xl" /></div>
              <div className="space-y-2"><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Spotify" className="rounded-2xl h-12" /></div>
            </div>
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