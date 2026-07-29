import { jsxs, jsx } from "react/jsx-runtime";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Bell, BellOff, Trash2 } from "lucide-react";
import { u as useBudget, B as Button, f as formatMoney, D as Dialog, b as DialogContent, c as DialogHeader, d as DialogTitle, L as Label, I as Input, S as Select, h as SelectTrigger, i as SelectValue, j as SelectContent, k as SelectItem, g as DialogFooter } from "./router-O72PLcAm.js";
import { differenceInCalendarDays } from "date-fns";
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
function SubsPage() {
  const {
    state,
    addSubscription,
    updateSubscription,
    deleteSubscription
  } = useBudget();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    emoji: "🔔",
    name: "",
    amount: "",
    renewalDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
    frequency: "monthly",
    reminder: true
  });
  const submit = () => {
    const amt = Number(form.amount);
    if (!form.name.trim() || !amt) return;
    addSubscription({
      emoji: form.emoji || "🔔",
      name: form.name.trim(),
      amount: amt,
      renewalDate: new Date(form.renewalDate).toISOString(),
      frequency: form.frequency,
      reminder: form.reminder
    });
    setOpen(false);
    setForm({
      emoji: "🔔",
      name: "",
      amount: "",
      renewalDate: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
      frequency: "monthly",
      reminder: true
    });
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("header", { className: "flex items-center justify-between gap-3 flex-wrap", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-3xl font-extrabold", children: "Subscriptions 🔔" }),
        /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-1", children: "The silent money drains." })
      ] }),
      /* @__PURE__ */ jsxs(Button, { className: "rounded-2xl gradient-primary text-primary-foreground border-0", onClick: () => setOpen(true), children: [
        /* @__PURE__ */ jsx(Plus, { className: "size-4 mr-1" }),
        " New"
      ] })
    ] }),
    state.subscriptions.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-10 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "text-6xl mb-3", children: "🔔" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground", children: "Add your first sub — Spotify, Netflix, gym…" })
    ] }) : /* @__PURE__ */ jsx("ul", { className: "space-y-2", children: /* @__PURE__ */ jsx(AnimatePresence, { children: state.subscriptions.map((s) => {
      const days = differenceInCalendarDays(new Date(s.renewalDate), /* @__PURE__ */ new Date());
      return /* @__PURE__ */ jsxs(motion.li, { layout: true, initial: {
        opacity: 0,
        y: 6
      }, animate: {
        opacity: 1,
        y: 0
      }, exit: {
        opacity: 0
      }, className: "glass-card rounded-2xl p-4 flex items-center gap-4", children: [
        /* @__PURE__ */ jsx("div", { className: "grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-2xl", children: s.emoji }),
        /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
          /* @__PURE__ */ jsxs("div", { className: "flex items-baseline justify-between gap-2", children: [
            /* @__PURE__ */ jsx("div", { className: "font-semibold truncate", children: s.name }),
            /* @__PURE__ */ jsxs("div", { className: "font-bold shrink-0", children: [
              formatMoney(s.amount, state.settings.currency),
              /* @__PURE__ */ jsxs("span", { className: "text-xs text-muted-foreground font-normal", children: [
                "/",
                s.frequency === "monthly" ? "mo" : s.frequency === "yearly" ? "yr" : "wk"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsx("div", { className: "text-xs text-muted-foreground", children: days > 0 ? `renews in ${days} day${days === 1 ? "" : "s"}` : days === 0 ? "renews today" : `overdue ${-days} day${days === -1 ? "" : "s"}` })
        ] }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "rounded-xl", onClick: () => updateSubscription(s.id, {
          reminder: !s.reminder
        }), children: s.reminder ? /* @__PURE__ */ jsx(Bell, { className: "size-4 text-primary" }) : /* @__PURE__ */ jsx(BellOff, { className: "size-4 text-muted-foreground" }) }),
        /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "rounded-xl text-muted-foreground hover:text-destructive", onClick: () => deleteSubscription(s.id), children: /* @__PURE__ */ jsx(Trash2, { className: "size-4" }) })
      ] }, s.id);
    }) }) }),
    /* @__PURE__ */ jsx(Dialog, { open, onOpenChange: setOpen, children: /* @__PURE__ */ jsxs(DialogContent, { className: "rounded-3xl glass-card border-0 max-w-md", children: [
      /* @__PURE__ */ jsx(DialogHeader, { children: /* @__PURE__ */ jsx(DialogTitle, { children: "New subscription 🔔" }) }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-[80px_1fr] gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Emoji" }),
            /* @__PURE__ */ jsx(Input, { value: form.emoji, onChange: (e) => setForm({
              ...form,
              emoji: e.target.value
            }), maxLength: 2, className: "rounded-2xl h-12 text-center text-2xl" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Name" }),
            /* @__PURE__ */ jsx(Input, { value: form.name, onChange: (e) => setForm({
              ...form,
              name: e.target.value
            }), placeholder: "Spotify", className: "rounded-2xl h-12" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Amount" }),
            /* @__PURE__ */ jsx(Input, { inputMode: "decimal", value: form.amount, onChange: (e) => setForm({
              ...form,
              amount: e.target.value
            }), className: "rounded-2xl h-12" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Frequency" }),
            /* @__PURE__ */ jsxs(Select, { value: form.frequency, onValueChange: (v) => setForm({
              ...form,
              frequency: v
            }), children: [
              /* @__PURE__ */ jsx(SelectTrigger, { className: "rounded-2xl h-12", children: /* @__PURE__ */ jsx(SelectValue, {}) }),
              /* @__PURE__ */ jsxs(SelectContent, { className: "rounded-2xl", children: [
                /* @__PURE__ */ jsx(SelectItem, { value: "weekly", children: "Weekly" }),
                /* @__PURE__ */ jsx(SelectItem, { value: "monthly", children: "Monthly" }),
                /* @__PURE__ */ jsx(SelectItem, { value: "yearly", children: "Yearly" })
              ] })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
          /* @__PURE__ */ jsx(Label, { children: "Next renewal" }),
          /* @__PURE__ */ jsx(Input, { type: "date", value: form.renewalDate, onChange: (e) => setForm({
            ...form,
            renewalDate: e.target.value
          }), className: "rounded-2xl h-12" })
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
  SubsPage as component
};
