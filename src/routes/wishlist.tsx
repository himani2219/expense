import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { useBudget, formatMoney } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

export const Route = createFileRoute("/wishlist")({
  head: () => ({ meta: [{ title: "Wishlist — Budget Bestie 🌸" }, { name: "description", content: "Save up for the things you love." }] }),
  component: WishlistPage,
});

function WishlistPage() {
  const { state, addWishlist, updateWishlist, deleteWishlist } = useBudget();
  const [open, setOpen] = useState(false);
  const [emoji, setEmoji] = useState("💖");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");

  const submit = () => {
    const p = Number(price);
    if (!name.trim() || !p) return;
    addWishlist({ emoji: emoji || "💖", name: name.trim(), price: p });
    setOpen(false); setEmoji("💖"); setName(""); setPrice("");
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-extrabold">Wishlist 🌸</h1>
          <p className="text-muted-foreground mt-1">Manifest your next obsession.</p>
        </div>
        <Button className="rounded-2xl gradient-primary text-primary-foreground border-0" onClick={() => setOpen(true)}>
          <Plus className="size-4 mr-1" /> New item
        </Button>
      </header>

      {state.wishlist.length === 0 ? (
        <div className="glass-card rounded-3xl p-10 text-center">
          <div className="text-6xl mb-3">💖</div>
          <p className="text-muted-foreground">Nothing on the wishlist yet, bestie.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <AnimatePresence>
            {state.wishlist.map((w) => {
              const pct = w.price > 0 ? Math.min(1, w.saved / w.price) : 0;
              const remaining = Math.max(0, w.price - w.saved);
              return (
                <motion.div key={w.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="glass-card rounded-3xl p-5">
                  <div className="flex items-start gap-3">
                    <div className="grid size-14 place-items-center rounded-2xl bg-secondary text-3xl">{w.emoji}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className={`font-bold truncate ${w.purchased ? "line-through text-muted-foreground" : ""}`}>{w.name}</h3>
                        <Button variant="ghost" size="icon" className="size-7 rounded-lg text-muted-foreground hover:text-destructive" onClick={() => deleteWishlist(w.id)}><Trash2 className="size-3.5" /></Button>
                      </div>
                      <div className="text-sm text-muted-foreground">{formatMoney(w.saved, state.settings.currency)} of {formatMoney(w.price, state.settings.currency)}</div>
                    </div>
                  </div>
                  <div className="mt-4 h-2 rounded-full bg-muted overflow-hidden">
                    <motion.div className="h-full gradient-primary" initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ duration: 0.8 }} />
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Input inputMode="decimal" placeholder="Add saved" className="rounded-2xl h-10" onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const v = Number((e.target as HTMLInputElement).value);
                        if (v > 0) { updateWishlist(w.id, { saved: w.saved + v }); (e.target as HTMLInputElement).value = ""; }
                      }
                    }} />
                    <Button variant="outline" className="rounded-2xl" onClick={() => updateWishlist(w.id, { purchased: !w.purchased })}>
                      <Sparkles className="size-4 mr-1" /> {w.purchased ? "Undo" : "Got it!"}
                    </Button>
                  </div>
                  {pct >= 1 && !w.purchased && <div className="mt-3 text-sm text-center text-primary font-semibold">Fully funded ✨ time to treat yourself</div>}
                  <div className="mt-2 text-xs text-muted-foreground">{remaining > 0 ? `${formatMoney(remaining, state.settings.currency)} to go` : "You made it 🎉"}</div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl glass-card border-0 max-w-md">
          <DialogHeader><DialogTitle>New wishlist item 💖</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-[80px_1fr] gap-3">
              <div className="space-y-2"><Label>Emoji</Label><Input value={emoji} onChange={(e) => setEmoji(e.target.value)} maxLength={2} className="rounded-2xl h-12 text-center text-2xl" /></div>
              <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="AirPods Max" className="rounded-2xl h-12" /></div>
            </div>
            <div className="space-y-2"><Label>Price</Label><Input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} className="rounded-2xl h-12" /></div>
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