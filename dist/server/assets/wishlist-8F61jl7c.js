import { jsxs, jsx } from "react/jsx-runtime";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { u as useBudget, B as Button, f as formatMoney, I as Input, D as Dialog, b as DialogContent, c as DialogHeader, d as DialogTitle, L as Label, g as DialogFooter } from "./router-O72PLcAm.js";
import "@tanstack/react-query";
import "@tanstack/react-router";
import "sonner";
import "@radix-ui/react-dialog";
import "clsx";
import "tailwind-merge";
import "@radix-ui/react-label";
import "class-variance-authority";
import "@radix-ui/react-slot";
import "@radix-ui/react-select";
function WishlistPage() {
  const {
    state,
    addWishlist,
    updateWishlist,
    deleteWishlist
  } = useBudget();
  const [open, setOpen] = useState(false);
  const [emoji, setEmoji] = useState("💖");
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const submit = () => {
    const p = Number(price);
    if (!name.trim() || !p) return;
    addWishlist({
      emoji: emoji || "💖",
      name: name.trim(),
      price: p
    });
    setOpen(false);
    setEmoji("💖");
    setName("");
    setPrice("");
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("header", { className: "flex items-center justify-between gap-3 flex-wrap", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-3xl font-extrabold", children: "Wishlist 🌸" }),
        /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-1", children: "Manifest your next obsession." })
      ] }),
      /* @__PURE__ */ jsxs(Button, { className: "rounded-2xl gradient-primary text-primary-foreground border-0", onClick: () => setOpen(true), children: [
        /* @__PURE__ */ jsx(Plus, { className: "size-4 mr-1" }),
        " New item"
      ] })
    ] }),
    state.wishlist.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-10 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "text-6xl mb-3", children: "💖" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground", children: "Nothing on the wishlist yet, bestie." })
    ] }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4", children: /* @__PURE__ */ jsx(AnimatePresence, { children: state.wishlist.map((w) => {
      const pct = w.price > 0 ? Math.min(1, w.saved / w.price) : 0;
      const remaining = Math.max(0, w.price - w.saved);
      return /* @__PURE__ */ jsxs(motion.div, { layout: true, initial: {
        opacity: 0,
        scale: 0.96
      }, animate: {
        opacity: 1,
        scale: 1
      }, exit: {
        opacity: 0
      }, className: "glass-card rounded-3xl p-5", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-3", children: [
          /* @__PURE__ */ jsx("div", { className: "grid size-14 place-items-center rounded-2xl bg-secondary text-3xl", children: w.emoji }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsx("h3", { className: `font-bold truncate ${w.purchased ? "line-through text-muted-foreground" : ""}`, children: w.name }),
              /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "size-7 rounded-lg text-muted-foreground hover:text-destructive", onClick: () => deleteWishlist(w.id), children: /* @__PURE__ */ jsx(Trash2, { className: "size-3.5" }) })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "text-sm text-muted-foreground", children: [
              formatMoney(w.saved, state.settings.currency),
              " of ",
              formatMoney(w.price, state.settings.currency)
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "mt-4 h-2 rounded-full bg-muted overflow-hidden", children: /* @__PURE__ */ jsx(motion.div, { className: "h-full gradient-primary", initial: {
          width: 0
        }, animate: {
          width: `${pct * 100}%`
        }, transition: {
          duration: 0.8
        } }) }),
        /* @__PURE__ */ jsxs("div", { className: "mt-3 flex items-center gap-2", children: [
          /* @__PURE__ */ jsx(Input, { inputMode: "decimal", placeholder: "Add saved", className: "rounded-2xl h-10", onKeyDown: (e) => {
            if (e.key === "Enter") {
              const v = Number(e.target.value);
              if (v > 0) {
                updateWishlist(w.id, {
                  saved: w.saved + v
                });
                e.target.value = "";
              }
            }
          } }),
          /* @__PURE__ */ jsxs(Button, { variant: "outline", className: "rounded-2xl", onClick: () => updateWishlist(w.id, {
            purchased: !w.purchased
          }), children: [
            /* @__PURE__ */ jsx(Sparkles, { className: "size-4 mr-1" }),
            " ",
            w.purchased ? "Undo" : "Got it!"
          ] })
        ] }),
        pct >= 1 && !w.purchased && /* @__PURE__ */ jsx("div", { className: "mt-3 text-sm text-center text-primary font-semibold", children: "Fully funded ✨ time to treat yourself" }),
        /* @__PURE__ */ jsx("div", { className: "mt-2 text-xs text-muted-foreground", children: remaining > 0 ? `${formatMoney(remaining, state.settings.currency)} to go` : "You made it 🎉" })
      ] }, w.id);
    }) }) }),
    /* @__PURE__ */ jsx(Dialog, { open, onOpenChange: setOpen, children: /* @__PURE__ */ jsxs(DialogContent, { className: "rounded-3xl glass-card border-0 max-w-md", children: [
      /* @__PURE__ */ jsx(DialogHeader, { children: /* @__PURE__ */ jsx(DialogTitle, { children: "New wishlist item 💖" }) }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-[80px_1fr] gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Emoji" }),
            /* @__PURE__ */ jsx(Input, { value: emoji, onChange: (e) => setEmoji(e.target.value), maxLength: 2, className: "rounded-2xl h-12 text-center text-2xl" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Name" }),
            /* @__PURE__ */ jsx(Input, { value: name, onChange: (e) => setName(e.target.value), placeholder: "AirPods Max", className: "rounded-2xl h-12" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(Label, { children: "Price" }),
          /* @__PURE__ */ jsx(Input, { inputMode: "decimal", value: price, onChange: (e) => setPrice(e.target.value), className: "rounded-2xl h-12" })
        ] })
      ] }),
      /* @__PURE__ */ jsxs(DialogFooter, { children: [
        /* @__PURE__ */ jsx(Button, { variant: "ghost", className: "rounded-2xl", onClick: () => setOpen(false), children: "Cancel" }),
        /* @__PURE__ */ jsx(Button, { className: "rounded-2xl gradient-primary text-primary-foreground border-0", onClick: submit, children: "Save" })
      ] })
    ] }) })
  ] });
}
export {
  WishlistPage as component
};
