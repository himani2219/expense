import { createFileRoute } from "@tanstack/react-router";
import { Cloud, CloudOff, ExternalLink, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import { useBudget } from "@/lib/store";
import { DRIVE_FOLDER_NAME } from "@/lib/drive-sync";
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
  { id: "sakura", label: "Sakura Pink 🌸", swatch: ["oklch(0.9 0.09 355)", "oklch(0.84 0.11 320)", "oklch(0.88 0.08 30)"] },
  { id: "lavender", label: "Lavender Dream 💜", swatch: ["oklch(0.82 0.12 300)", "oklch(0.72 0.14 300)", "oklch(0.85 0.09 260)"] },
  { id: "matcha", label: "Matcha Café 🍵", swatch: ["oklch(0.82 0.1 140)", "oklch(0.72 0.12 145)", "oklch(0.85 0.08 80)"] },
  { id: "mocha", label: "Mocha Girl 🤎", swatch: ["oklch(0.7 0.08 45)", "oklch(0.55 0.09 30)", "oklch(0.85 0.06 30)"] },
  { id: "midnight", label: "Midnight Princess 🌙", swatch: ["oklch(0.35 0.1 290)", "oklch(0.78 0.14 340)", "oklch(0.55 0.15 320)"] },
];

function SettingsPage() {
  const {
    state,
    updateSettings,
    exportData,
    importData,
    resetMonth,
    resetAll,
    currentMonth,
    syncStatus,
    googleConnected,
    googleConfigured,
    signInWithGoogle,
    signOutGoogle,
    syncNow,
    pullFromDrive,
    lastSyncAt,
    lastSyncError,
    driveFileUrl,
  } = useBudget();

  const syncLabel = {
    idle: "Ready",
    loading: "Loading…",
    syncing: "Syncing…",
    synced: "Synced to Google Drive",
    offline: "Saved on this device only",
    error: "Sync failed — see below",
    conflict: "Resolved conflict",
  }[syncStatus];

  const lastSyncLabel = lastSyncAt
    ? new Date(lastSyncAt).toLocaleString()
    : null;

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

      <section className="glass-card rounded-3xl p-5 space-y-4">
        <h2 className="font-bold">Google Drive sync</h2>

        <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
          <ShieldCheck className="size-5 text-emerald-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Your data is saved on this device</p>
            <p className="text-muted-foreground mt-1">
              Every change is stored in your browser immediately. Google Drive is an extra backup for syncing across devices — not the only copy.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border/40 bg-muted/30 p-4 text-sm space-y-2">
          <p className="font-medium">Download vs Google Drive sync</p>
          <ul className="text-muted-foreground space-y-1 list-disc pl-4">
            <li><strong>Download CSV/JSON</strong> saves a file to your phone or laptop — not Google Drive.</li>
            <li><strong>Save to Google Drive</strong> (Expenses page) puts a file in the <strong>{DRIVE_FOLDER_NAME}</strong> folder.</li>
            <li><strong>Sign in + Sync now</strong> backs up all budget data automatically into that same folder.</li>
          </ul>
        </div>

        <p className="text-sm text-muted-foreground">
          After syncing, open Google Drive and look for folder <strong>{DRIVE_FOLDER_NAME}</strong> in My Drive.
        </p>

        <div className="rounded-2xl border border-border/40 bg-muted/30 p-4 text-sm space-y-3">
          <p className="font-medium">Google sign-in blocked? (Error 403)</p>
          <p className="text-muted-foreground">
            Google renamed the menu. Test users are <strong>not</strong> on the old &quot;OAuth consent screen&quot; page anymore.
          </p>
          <ol className="text-muted-foreground space-y-1.5 list-decimal pl-4">
            <li>
              Open{" "}
              <a
                href="https://console.cloud.google.com/auth/audience"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                Google Cloud → Google Auth Platform → Audience
              </a>
            </li>
            <li>If you see &quot;Get started&quot;, complete the setup wizard first — choose <strong>External</strong> (not Internal)</li>
            <li>On the <strong>Audience</strong> tab, confirm Publishing status is <strong>Testing</strong></li>
            <li>Scroll to <strong>Test users</strong> → <strong>Add users</strong></li>
            <li>Add your Gmail (e.g. the one shown in the Google error)</li>
            <li>
              Then open{" "}
              <a
                href="https://console.cloud.google.com/auth/clients"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary underline"
              >
                Clients
              </a>
              {" "}→ your Web client → add <code className="text-xs bg-secondary px-1 rounded">https://expense-nine-nu.vercel.app</code> under Authorized JavaScript origins
            </li>
            <li>Save, wait 1–2 minutes, sign in again</li>
          </ol>
          <p className="text-xs text-muted-foreground">
            Can&apos;t find it? Hamburger menu → APIs &amp; Services → <strong>Google Auth Platform</strong> → <strong>Audience</strong>.
          </p>
        </div>

        {!googleConfigured ? (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
            <p className="font-medium">Google sign-in not configured on this site</p>
            <p className="text-muted-foreground mt-1">
              The site owner must add <code className="text-xs bg-secondary px-1 py-0.5 rounded">VITE_GOOGLE_CLIENT_ID</code> in Vercel environment variables. Until then, use <strong>Export data</strong> below as a backup.
            </p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3 rounded-2xl border border-border/40 p-3">
              {syncStatus === "loading" || syncStatus === "syncing" ? (
                <Loader2 className="size-5 animate-spin text-primary" />
              ) : googleConnected ? (
                <Cloud className="size-5 text-primary" />
              ) : (
                <CloudOff className="size-5 text-muted-foreground" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm">{googleConnected ? "Connected" : "Not connected"}</p>
                <p className="text-xs text-muted-foreground truncate">{syncLabel}</p>
                {lastSyncLabel && (
                  <p className="text-xs text-muted-foreground mt-0.5">Last synced: {lastSyncLabel}</p>
                )}
              </div>
              {googleConnected && (
                <Button variant="ghost" size="icon" className="rounded-xl shrink-0" onClick={() => void syncNow()} aria-label="Sync now">
                  <RefreshCw className="size-4" />
                </Button>
              )}
            </div>

            {lastSyncError && (
              <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
                <p className="font-medium text-destructive">Sync error</p>
                <p className="text-muted-foreground mt-1 break-words">{lastSyncError}</p>
                <p className="text-muted-foreground mt-2">Try <strong>Sync now</strong> or sign out and sign in again. Your data is still safe on this device.</p>
              </div>
            )}

            {driveFileUrl && googleConnected && (
              <a
                href={driveFileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline"
              >
                Open Budget Bestie folder in Google Drive
                <ExternalLink className="size-3.5" />
              </a>
            )}

            <p className="text-xs text-muted-foreground">
              Sync merges data from all your devices — it won&apos;t wipe your laptop backup. On a new device, tap <strong>Download from Drive</strong> first.
            </p>

            <div className="flex gap-2 flex-wrap">
              {googleConnected ? (
                <Button variant="outline" className="rounded-2xl" onClick={signOutGoogle}>
                  Sign out
                </Button>
              ) : (
                <Button className="rounded-2xl gradient-primary border-0" onClick={() => void signInWithGoogle()}>
                  Sign in with Google
                </Button>
              )}
              {googleConnected && (
                <>
                  <Button variant="outline" className="rounded-2xl" onClick={() => void pullFromDrive()}>
                    Download from Drive
                  </Button>
                  <Button variant="outline" className="rounded-2xl" onClick={() => void syncNow()}>
                    Sync now
                  </Button>
                </>
              )}
            </div>
          </>
        )}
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