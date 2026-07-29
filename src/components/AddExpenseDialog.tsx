import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useBudget, formatMoney } from "@/lib/store";
import { toast } from "sonner";
import { lines, say } from "@/lib/humor";

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  presetCategoryId?: string;
}

export function AddExpenseDialog({ open, onOpenChange, presetCategoryId }: Props) {
  const { state, currentMonth, categoriesForMonth, addExpense } = useBudget();
  const cats = categoriesForMonth(currentMonth);
  const [categoryId, setCategoryId] = useState(presetCategoryId ?? cats[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setCategoryId(presetCategoryId ?? cats[0]?.id ?? "");
      setAmount("");
      setNote("");
      setDate(new Date().toISOString().slice(0, 10));
    }
  }, [open]);

  const submit = () => {
    const amt = Number(amount);
    if (!categoryId || !amt || amt <= 0) {
      toast.error("Add a category and a valid amount");
      return;
    }
    addExpense({ categoryId, amount: amt, date: new Date(date).toISOString(), note: note.trim() || undefined });
    const cat = cats.find((c) => c.id === categoryId);
    toast.success(say(lines.expenseAdded(formatMoney(amt, state.settings.currency), cat?.name ?? ""), state.settings));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl glass-card border-0 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl">Add expense ✨</DialogTitle>
          <DialogDescription>Log something you spent — takes 5 seconds.</DialogDescription>
        </DialogHeader>
        {cats.length === 0 ? (
          <div className="rounded-2xl bg-muted/50 p-4 text-sm text-muted-foreground">
            Create a category first from the Home page 🌸
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="rounded-2xl h-12"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-2xl">
                  {cats.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.emoji} {c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Amount</Label>
                <Input inputMode="decimal" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} className="rounded-2xl h-12 text-lg font-semibold" />
              </div>
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-2xl h-12" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Note (optional)</Label>
              <Textarea placeholder="Zara sale 😭" value={note} onChange={(e) => setNote(e.target.value)} className="rounded-2xl min-h-[70px]" />
            </div>
            <Button onClick={submit} className="w-full h-12 rounded-2xl gradient-primary text-primary-foreground text-base font-semibold border-0 hover:opacity-90">
              Add expense
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
