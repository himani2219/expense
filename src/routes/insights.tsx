import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { motion } from "framer-motion";
import { useBudget, formatMoney, monthKey, prettyMonth, shiftMonth } from "@/lib/store";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from "recharts";

export const Route = createFileRoute("/insights")({
  head: () => ({ meta: [{ title: "Insights — Budget Bestie 🌸" }, { name: "description", content: "Spending insights and trends." }] }),
  component: InsightsPage,
});

const COLORS = ["oklch(0.78 0.14 355)", "oklch(0.75 0.13 320)", "oklch(0.72 0.13 30)", "oklch(0.72 0.12 145)", "oklch(0.72 0.14 260)", "oklch(0.7 0.12 60)"];

function InsightsPage() {
  const { state, currentMonth, categoriesForMonth, expensesForMonth, spentByCategory, subscriptionMonthlyTotal, subscriptionSpendInMonth } = useBudget();

  const cats = categoriesForMonth(currentMonth);
  const monthExp = expensesForMonth(currentMonth);
  const prevMonth = shiftMonth(currentMonth, -1);
  const prevExp = expensesForMonth(prevMonth);

  const totalThis = monthExp.reduce((a, b) => a + b.amount, 0);
  const totalPrev = prevExp.reduce((a, b) => a + b.amount, 0);

  const pieData = cats.map((c) => ({ name: c.name, value: spentByCategory(c.id, currentMonth), emoji: c.emoji })).filter((d) => d.value > 0);

  const daysInMonth = new Date(Number(currentMonth.split("-")[0]), Number(currentMonth.split("-")[1]), 0).getDate();
  const dailySpend = useMemo(() => {
    const arr = Array.from({ length: daysInMonth }, (_, i) => ({ day: i + 1, amount: 0 }));
    monthExp.forEach((e) => { const d = new Date(e.date).getDate(); arr[d - 1].amount += e.amount; });
    return arr;
  }, [monthExp, daysInMonth]);

  const activeDays = dailySpend.filter((d) => d.amount > 0).length;
  const noSpendDays = dailySpend.filter((d) => d.amount === 0).length;
  const avgDaily = activeDays > 0 ? totalThis / activeDays : 0;

  const biggest = pieData.slice().sort((a, b) => b.value - a.value)[0];
  const highest = monthExp.slice().sort((a, b) => b.amount - a.amount)[0];
  const savedVsPrev = totalPrev - totalThis;

  const overCats = cats.filter((c) => spentByCategory(c.id, currentMonth) > c.budget);
  const underCats = cats.filter((c) => spentByCategory(c.id, currentMonth) < c.budget * 0.6 && c.budget > 0);

  const catMap = new Map(state.categories.map((c) => [c.id, c]));

  const insights: { title: string; body: string; emoji: string }[] = [];
  if (biggest) insights.push({ emoji: "🌟", title: "Biggest category", body: `${biggest.emoji} ${biggest.name} — ${formatMoney(biggest.value, state.settings.currency)}` });
  if (highest) insights.push({ emoji: "💸", title: "Priciest expense", body: `${catMap.get(highest.categoryId)?.emoji ?? ""} ${catMap.get(highest.categoryId)?.name ?? "—"} — ${formatMoney(highest.amount, state.settings.currency)}${highest.note ? ` · ${highest.note}` : ""}` });
  if (prevExp.length > 0) insights.push({ emoji: savedVsPrev >= 0 ? "✨" : "💀", title: savedVsPrev >= 0 ? "Saved vs last month" : "Over last month", body: `${formatMoney(Math.abs(savedVsPrev), state.settings.currency)} ${savedVsPrev >= 0 ? "less spent than " : "more than "}${prettyMonth(prevMonth)}` });
  insights.push({ emoji: "📊", title: "Average daily", body: activeDays > 0 ? formatMoney(avgDaily, state.settings.currency) : "No spend yet" });
  insights.push({ emoji: "🌙", title: "No-spend days", body: `${noSpendDays} day${noSpendDays === 1 ? "" : "s"} — she's mysterious.` });
  if (overCats.length) insights.push({ emoji: "🔥", title: "Overspent", body: overCats.map((c) => `${c.emoji} ${c.name}`).join(", ") });
  if (underCats.length) insights.push({ emoji: "🌱", title: "Under budget queen", body: underCats.map((c) => `${c.emoji} ${c.name}`).join(", ") });
  if (state.subscriptions.length > 0) {
    insights.push({
      emoji: "🔔",
      title: "Subscription burn",
      body: `${formatMoney(subscriptionMonthlyTotal(), state.settings.currency)}/mo recurring · ${formatMoney(subscriptionSpendInMonth(currentMonth), state.settings.currency)} logged this month`,
    });
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-extrabold">Spending insights ✨</h1>
        <p className="text-muted-foreground mt-1">{prettyMonth(currentMonth)} · your money story</p>
      </header>

      {pieData.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center"><div className="text-6xl mb-3">📊</div><p className="text-muted-foreground">Log some expenses to unlock insights.</p></div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-card rounded-3xl p-5">
              <h2 className="font-bold mb-2">Where the money went</h2>
              <div className="h-56">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={pieData} dataKey="value" innerRadius={45} outerRadius={80} paddingAngle={3}>
                      {pieData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip formatter={(v) => formatMoney(Number(v ?? 0), state.settings.currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="mt-2 text-sm space-y-1">
                {pieData.map((d, i) => (
                  <li key={d.name} className="flex items-center gap-2">
                    <span className="size-3 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                    <span className="flex-1">{d.emoji} {d.name}</span>
                    <span className="font-semibold">{formatMoney(d.value, state.settings.currency)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="glass-card rounded-3xl p-5">
              <h2 className="font-bold mb-2">Daily spend</h2>
              <div className="h-56">
                <ResponsiveContainer>
                  <BarChart data={dailySpend}>
                    <XAxis dataKey="day" fontSize={10} stroke="currentColor" tickLine={false} axisLine={false} />
                    <Tooltip formatter={(v) => formatMoney(Number(v ?? 0), state.settings.currency)} />
                    <Bar dataKey="amount" fill="oklch(0.78 0.14 355)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {insights.map((ins, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-card rounded-3xl p-5">
                <div className="text-3xl">{ins.emoji}</div>
                <div className="mt-2 text-sm uppercase tracking-wider text-muted-foreground">{ins.title}</div>
                <div className="mt-1 font-semibold">{ins.body}</div>
              </motion.div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}