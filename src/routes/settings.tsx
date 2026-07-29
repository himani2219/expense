import { createFileRoute } from "@tanstack/react-router";
import { useBudget } from "@/lib/store";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import type { ThemeName } from "@/lib/types";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "Settings — Budget Bestie 🌸" }, { name: "description", content: "Themes, preferences and data." }] }),
  component: SettingsPage,
});

const THEMES: { id: ThemeName; label: string; swatch: string[] }[] = [
  { id: "sakura", label: "Sakura Pink 🌸", swatch: ["oklch(0.85 0.09 350)", "oklch(0.78 0.14 355)", "oklch(0.88 0.08 30)"] },
  { id: "lavender", label: "Lavender Dream 💜", swatch: ["oklch(0.82 0.12 300)", "oklch(0.72 0.14 300)", "oklch(0.85 0.09 260)"] },
  { id: "matcha", label: "Matcha Café 🍵", swatch: ["oklch(0.82 0.1 140)", "oklch(0.72 0.12 145)", "oklch(0.85 0.08 80)"] },
  { id: "mocha", label: "Mocha Girl 🤎", swatch: ["oklch(0.7 0.08 45)", "oklch(0.55 0.09 30)", "oklch(0.85 0.06 30)"] },
  { id: "midnight", label: "Midnight Princess 🌙", swatch: ["oklch(0.35 0.1 290)", "oklch(0.78 0.14 340)", "oklch(0.55 0.15 320)"] },
];

function SettingsPage() {
  const { state, updateSettings, exportData, importData, resetMonth, resetAll, currentMonth } = useBudget();

  const doExport = () => {
    const blob = new Blob([exportData()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `budget-bestie-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(url);
    toast.success("Exported ✨");
  };

  const doImport = () => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "application/json";
    input.onchange = () => {
      const f = input.files?.[0]; if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        const ok = importData(String(reader.result ?? ""));
        toast[ok ? "success" : "error"](ok ? "Imported! 🌸" : "That file didn't work");
      };
      reader.readAsText(f);
    };
    input.click();
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <header>
        <h1 className="text-3xl font-extrabold">Settings ⚙️</h1>
        <p className="text-muted-foreground mt-1">Make Bestie yours.</p>
      </header>

      <section className="glass-card rounded-3xl p-5 space-y-4">
        <h2 className="font-bold">Profile</h2>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2"><Label>Your name</Label><Input value={state.settings.name} onChange={(e) => updateSettings({ name: e.target.value })} placeholder="Bestie" className="rounded-2xl h-11" /></div>
          <div className="space-y-2"><Label>Currency symbol</Label><Input value={state.settings.currency} onChange={(e) => updateSettings({ currency: e.target.value })} className="rounded-2xl h-11" /></div>
        </div>
      </section>

      <section className="glass-card rounded-3xl p-5 space-y-4">
        <h2 className="font-bold">Vibes</h2>
        <div className="flex items-center justify-between">
          <div>
            <Label>Humor mode</Label>
            <div className="text-xs text-muted-foreground">Sassy Gen Z bestie ↔ professional</div>
          </div>
          <Switch checked={state.settings.humor} onCheckedChange={(v) => updateSettings({ humor: v })} />
        </div>
        <div className="flex items-center justify-between">
          <div>
            <Label>Dark mode</Label>
            <div className="text-xs text-muted-foreground">Force dark palette (Midnight is always dark)</div>
          </div>
          <Switch checked={state.settings.dark} onCheckedChange={(v) => updateSettings({ dark: v })} />
        </div>
        <div>
          <Label className="mb-3 block">Theme</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {THEMES.map((t) => (
              <button key={t.id} onClick={() => updateSettings({ theme: t.id })} className={`flex items-center gap-3 rounded-2xl p-3 border transition-all ${state.settings.theme === t.id ? "border-primary ring-2 ring-primary/30" : "border-border/40 hover:bg-secondary/40"}`}>
                <div className="flex -space-x-1.5">
                  {t.swatch.map((c, i) => <div key={i} className="size-6 rounded-full border-2 border-background" style={{ background: c }} />)}
                </div>
                <span className="font-medium text-sm">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="glass-card rounded-3xl p-5 space-y-3">
        <h2 className="font-bold">Data</h2>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" className="rounded-2xl" onClick={doExport}>Export data</Button>
          <Button variant="outline" className="rounded-2xl" onClick={doImport}>Import data</Button>
        </div>
        <div className="flex gap-2 flex-wrap pt-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" className="rounded-2xl text-destructive border-destructive/30">Reset this month</Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-3xl">
              <AlertDialogHeader><AlertDialogTitle>Reset {currentMonth}?</AlertDialogTitle><AlertDialogDescription>Removes categories & expenses for the current month.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel className="rounded-2xl">Cancel</AlertDialogCancel><AlertDialogAction className="rounded-2xl bg-destructive text-destructive-foreground" onClick={() => { resetMonth(currentMonth); toast("Fresh start ✨"); }}>Reset</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="rounded-2xl">Reset everything</Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-3xl">
              <AlertDialogHeader><AlertDialogTitle>Reset everything?</AlertDialogTitle><AlertDialogDescription>This wipes ALL your data. Cannot be undone.</AlertDialogDescription></AlertDialogHeader>
              <AlertDialogFooter><AlertDialogCancel className="rounded-2xl">Never mind</AlertDialogCancel><AlertDialogAction className="rounded-2xl bg-destructive text-destructive-foreground" onClick={() => { resetAll(); toast("Wiped clean 🌸"); }}>Yes, wipe it</AlertDialogAction></AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>
    </div>
  );
}