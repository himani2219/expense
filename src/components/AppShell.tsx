import { useEffect, useState } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Home, Menu, Plus, Receipt, Sparkles } from "lucide-react";

import { AddExpenseDialog } from "@/components/AddExpenseDialog";
import { NewMonthDialog } from "@/components/NewMonthDialog";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useBudget, monthKey } from "@/lib/store";
import { cn } from "@/lib/utils";

const MAIN_NAV = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/expenses", icon: Receipt, label: "Expenses" },
  { to: "/insights", icon: Sparkles, label: "Insights" },
  { to: "/calendar", icon: CalendarDays, label: "Calendar" },
] as const;

const MORE_NAV = [
  { to: "/wishlist", label: "Wishlist" },
  { to: "/goals", label: "Goals" },
  { to: "/subscriptions", label: "Subscriptions" },
  { to: "/achievements", label: "Achievements" },
  { to: "/settings", label: "Settings" },
] as const;

export function AppShell() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { state, markMonthSeen } = useBudget();
  const [addOpen, setAddOpen] = useState(false);
  const [newMonthOpen, setNewMonthOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => {
    const m = monthKey();
    if (!state.settings.seenMonths.includes(m)) {
      setNewMonthOpen(true);
    }
  }, [state.settings.seenMonths]);

  const handleNewMonthClose = (open: boolean) => {
    setNewMonthOpen(open);
    if (!open) markMonthSeen(monthKey());
  };

  const isMoreActive = MORE_NAV.some((item) => item.to === pathname);

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 container max-w-5xl mx-auto w-full px-4 pt-6 pb-28">
        <Outlet />
      </main>

      <Button
        size="icon"
        className="fixed bottom-20 right-4 z-50 size-14 rounded-full shadow-glow gradient-primary text-primary-foreground border-0 hover:opacity-90"
        onClick={() => setAddOpen(true)}
        aria-label="Add expense"
      >
        <Plus className="size-7" />
      </Button>

      <nav className="fixed bottom-0 inset-x-0 z-40 glass-card border-t rounded-t-3xl px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="container max-w-5xl mx-auto flex items-center justify-around h-16">
          {MAIN_NAV.map(({ to, icon: Icon, label }) => (
            <Link
              key={to}
              to={to}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl text-xs font-medium transition-colors min-w-[64px]",
                pathname === to ? "text-primary" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-5" />
              <span>{label}</span>
            </Link>
          ))}

          <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className={cn(
                  "flex flex-col items-center gap-0.5 px-3 py-1 rounded-2xl text-xs font-medium transition-colors min-w-[64px]",
                  isMoreActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Menu className="size-5" />
                <span>More</span>
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="rounded-t-3xl">
              <SheetHeader>
                <SheetTitle>Explore</SheetTitle>
              </SheetHeader>
              <div className="grid gap-2 mt-4">
                {MORE_NAV.map(({ to, label }) => (
                  <Link
                    key={to}
                    to={to}
                    onClick={() => setMoreOpen(false)}
                    className={cn(
                      "rounded-2xl px-4 py-3 text-sm font-medium transition-colors",
                      pathname === to ? "bg-primary/10 text-primary" : "hover:bg-muted",
                    )}
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>

      <AddExpenseDialog open={addOpen} onOpenChange={setAddOpen} />
      <NewMonthDialog open={newMonthOpen} onOpenChange={handleNewMonthClose} />
    </div>
  );
}
