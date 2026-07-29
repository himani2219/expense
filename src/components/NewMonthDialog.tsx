import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useBudget, monthKey, prettyMonth, shiftMonth } from "@/lib/store";

export function NewMonthDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { copyCategoriesFrom, categoriesForMonth } = useBudget();
  const m = monthKey();
  const prev = shiftMonth(m, -1);
  const prevHas = categoriesForMonth(prev).length > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl glass-card border-0 max-w-md text-center">
        <DialogHeader>
          <div className="text-5xl mb-2">🌸</div>
          <DialogTitle className="text-2xl">Ready for a fresh month?</DialogTitle>
          <DialogDescription>
            {prettyMonth(m)} is here. Let's set up your budgets, bestie.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2 mt-2">
          <Button
            disabled={!prevHas}
            className="h-12 rounded-2xl gradient-primary text-primary-foreground border-0 hover:opacity-90"
            onClick={() => { copyCategoriesFrom(prev, m); onOpenChange(false); }}
          >
            Copy last month's budgets
          </Button>
          <Button variant="ghost" className="h-12 rounded-2xl" onClick={() => onOpenChange(false)}>
            Start fresh ✨
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
