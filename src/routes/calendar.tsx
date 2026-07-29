import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useBudget, formatMoney, monthKey, prettyMonth, shiftMonth } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { startOfMonth, endOfMonth, eachDayOfInterval, getDay, isSameDay } from "date-fns";

export const Route = createFileRoute("/calendar")({
  head: () => ({ meta: [{ title: "Calendar — Budget Bestie 🌸" }, { name: "description", content: "Spending calendar and heatmap." }] }),
  component: CalendarPage,
});

function CalendarPage() {
  const { state, currentMonth, setCurrentMonth, expensesForMonth } = useBudget();
  const [selected, setSelected] = useState<Date | null>(null);

  const [y, m] = currentMonth.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const days = eachDayOfInterval({ start: startOfMonth(first), end: endOfMonth(first) });
  const leadingBlanks = getDay(startOfMonth(first));

  const monthExpenses = expensesForMonth(currentMonth);
  const byDay = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    monthExpenses.forEach((e) => {
      const k = new Date(e.date).toDateString();
      const cur = map.get(k) ?? { total: 0, count: 0 };
      cur.total += e.amount; cur.count += 1;
      map.set(k, cur);
    });
    return map;
  }, [monthExpenses]);

  const max = Math.max(1, ...Array.from(byDay.values()).map((v) => v.total));
  const catMap = new Map(state.categories.map((c) => [c.id, c]));
  const selectedList = selected ? monthExpenses.filter((e) => isSameDay(new Date(e.date), selected)) : [];

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold">Calendar 📅</h1>
          <p className="text-muted-foreground mt-1">Where the money went, visualized.</p>
        </div>
        <div className="flex items-center gap-1 rounded-2xl glass-card p-1">
          <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setCurrentMonth(shiftMonth(currentMonth, -1))}><ChevronLeft className="size-4" /></Button>
          <div className="px-2 text-sm font-semibold min-w-[110px] text-center">{prettyMonth(currentMonth)}</div>
          <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => setCurrentMonth(shiftMonth(currentMonth, 1))}><ChevronRight className="size-4" /></Button>
        </div>
      </header>

      <div className="glass-card rounded-3xl p-4 sm:p-6">
        <div className="grid grid-cols-7 gap-1 text-xs text-muted-foreground text-center mb-2">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <div key={i}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: leadingBlanks }).map((_, i) => <div key={`b${i}`} />)}
          {days.map((d) => {
            const info = byDay.get(d.toDateString());
            const intensity = info ? Math.min(1, info.total / max) : 0;
            const isSel = selected && isSameDay(selected, d);
            return (
              <motion.button
                key={d.toISOString()}
                whileTap={{ scale: 0.94 }}
                onClick={() => setSelected(d)}
                className={`aspect-square rounded-xl text-xs flex flex-col items-center justify-center transition-all ${isSel ? "ring-2 ring-primary" : ""}`}
                style={{ backgroundColor: info ? `color-mix(in oklab, var(--primary) ${15 + intensity * 60}%, transparent)` : "color-mix(in oklab, var(--muted) 60%, transparent)" }}
              >
                <div className="font-semibold">{d.getDate()}</div>
                {info && <div className="text-[9px] opacity-80">{info.count}</div>}
              </motion.button>
            );
          })}
        </div>
      </div>

      {selected && (
        <div className="glass-card rounded-3xl p-5">
          <h2 className="font-bold">{selected.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}</h2>
          {selectedList.length === 0 ? (
            <p className="text-muted-foreground text-sm mt-2">No expenses this day. She's mysterious. She spends nothing.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {selectedList.map((e) => {
                const c = catMap.get(e.categoryId);
                return (
                  <li key={e.id} className="flex items-center gap-3 p-2 rounded-2xl bg-secondary/40">
                    <div className="text-2xl">{c?.emoji ?? "❓"}</div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm truncate">{c?.name ?? "—"}</div>
                      {e.note && <div className="text-xs text-muted-foreground truncate">{e.note}</div>}
                    </div>
                    <div className="font-bold text-sm">{formatMoney(e.amount, state.settings.currency)}</div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}