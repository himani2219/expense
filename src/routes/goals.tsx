import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, PartyPopper } from "lucide-react";
import { useBudget, formatMoney } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ProgressRing } from "@/components/ProgressRing";

export const Route = createFileRoute("/goals")({
  head: () => ({ meta: [{ title: "Savings goals — Budget Bestie 🌸" }, { name: "description", content: "Track savings goals with milestones." }] }),
  component: GoalsPage,
});

function GoalsPage() {
  const { state, addGoal, updateGoal, deleteGoal } = useBudget();
  const [open, setOpen] = useState(false);
  const [emoji, setEmoji] = useState("🎯");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");

  const submit = () => {
    const t = Number(target);
    if (!name.trim() || !t) return;
    addGoal({ emoji: emoji || "🎯", name: name.trim(), target: t, deadline: deadline || undefined });
    setOpen(false); setEmoji("🎯"); setName(""); setTarget(""); setDeadline("");
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-extrabold">Savings goals 🎯</h1>
          <p className="text-muted-foreground mt-1">Future you is obsessed with current you.</p>
        </div>
        <Button className="rounded-2xl gradient-primary text-primary-foreground border-0" onClick={() => setOpen(true)}><Plus className="size-4 mr-1" /> New goal</Button>
      </header>

      {state.goals.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center"><div className="text-6xl mb-3">🎯</div><p className="text-muted-foreground">Set your first goal.</p></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AnimatePresence>
            {state.goals.map((g) => {
              const pct = g.target > 0 ? Math.min(1, g.saved / g.target) : 0;
              const milestones = [0.25, 0.5, 0.75, 1];
              return (
                <motion.div key={g.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="glass-card rounded-3xl p-5">
                  <div className="flex items-start gap-4">
                    <ProgressRing progress={pct} size={80} stroke={8}><span className="text-2xl">{g.emoji}</span></ProgressRing>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold truncate">{g.name}</h3>
                        <Button variant="ghost" size="icon" className="size-7 rounded-lg text-muted-foreground hover:text-destructive" onClick={() => deleteGoal(g.id)}><Trash2 className="size-3.5" /></Button>
                      </div>
                      <div className="text-sm text-muted-foreground">{formatMoney(g.saved, state.settings.currency)} / {formatMoney(g.target, state.settings.currency)}</div>
                      {g.deadline && <div className="text-xs text-muted-foreground mt-0.5">by {new Date(g.deadline).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</div>}
                    </div>
                  </div>
                  <div className="mt-4 flex gap-1">
                    {milestones.map((m) => (
                      <div key={m} className={`h-1.5 flex-1 rounded-full ${pct >= m ? "gradient-primary" : "bg-muted"}`} />
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Input inputMode="decimal" placeholder="Add saved" className="rounded-2xl h-10" onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const v = Number((e.target as HTMLInputElement).value);
                        if (v > 0) {
                          const nextSaved = g.saved + v;
                          updateGoal(g.id, { saved: nextSaved, completed: nextSaved >= g.target });
                          (e.target as HTMLInputElement).value = "";
                        }
                      }
                    }} />
                  </div>
                  {pct >= 1 && (
                    <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-3 flex items-center gap-2 text-primary font-semibold">
                      <PartyPopper className="size-4" /> Goal unlocked! 🎉
                    </motion.div>
                  )}
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl glass-card border-0 max-w-md">
          <DialogHeader><DialogTitle>New savings goal 🎯</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <div className="space-y-2"><Label>Emoji</Label><Input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={2} className="rounded-2xl h-12 text-center text-2xl" /></div>
              <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Tokyo trip" className="rounded-2xl h-12" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2"><Label>Target</Label><Input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} className="rounded-2xl h-12" /></div>
              <div className="space-y-2"><Label>Deadline</Label><Input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="rounded-2xl h-12" /></div>
            </div>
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