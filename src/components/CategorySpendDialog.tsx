import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ProgressRing } from "@/components/ProgressRing";
import { useBudget, formatMoney } from "@/lib/store";
import { toast } from "sonner";
import { lines, say } from "@/lib/humor";
import type { Category } from "@/lib/types";

interface Props {
  category: Category | null;
  spent: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CategorySpendDialog({ category, spent, open, onOpenChange }: Props) {
  const { state, addExpense } = useBudget();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setAmount("");
      setNote("");
    }
  }, [open, category?.id]);

  if (!category) return null;

  const budget = category.budget;
  const pct = budget > 0 ? spent / budget : 0;
  const remaining = budget - spent;
  const over = pct > 1;
  const currency = state.settings.currency;

  const submit = () => {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    addExpense({
      categoryId: category.id,
      amount: amt,
      date: new Date().toISOString(),
      note: note.trim() || undefined,
    });
    toast.success(say(lines.expenseAdded(formatMoney(amt, currency), category.name), state.settings));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl glass-card border-0 max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <span>{category.emoji}</span>
            {category.name}
          </DialogTitle>
          <DialogDescription>Log what you spent from this month&apos;s limit.</DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-4 rounded-2xl bg-muted/40 p-4">
          <ProgressRing
            progress={Math.min(1, pct)}
            size={72}
            stroke={7}
            color={over ? "var(--destructive)" : "var(--primary)"}
          >
            <span className="text-lg font-bold">{Math.round(pct * 100)}%</span>
          </ProgressRing>
          <div className="flex-1 grid grid-cols-3 gap-2 text-center sm:text-left">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Limit</div>
              <div className="text-sm font-semibold">{formatMoney(budget, currency)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Spent</div>
              <div className="text-sm font-semibold">{formatMoney(spent, currency)}</div>
            </div>
            <div>
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Left</div>
              <div className={`text-sm font-semibold ${over ? "text-destructive" : ""}`}>
                {over ? formatMoney(-remaining, currency) : formatMoney(remaining, currency)}
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Amount spent</Label>
            <Input
              inputMode="decimal"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="rounded-2xl h-14 text-2xl font-bold text-center"
              autoFocus
              onKeyDown={(e) => e.key === "Enter" && submit()}
            />
          </div>
          <div className="space-y-2">
            <Label>Note (optional)</Label>
            <Textarea
              placeholder="What was it for?"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="rounded-2xl min-h-[60px]"
            />
          </div>
          <Button
            onClick={submit}
            className="w-full h-12 rounded-2xl gradient-primary text-primary-foreground text-base font-semibold border-0"
          >
            Add to {category.name}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
