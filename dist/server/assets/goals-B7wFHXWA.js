import { jsxs, jsx } from "react/jsx-runtime";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, PartyPopper } from "lucide-react";
import { u as useBudget, B as Button, f as formatMoney, I as Input, D as Dialog, b as DialogContent, c as DialogHeader, d as DialogTitle, L as Label, g as DialogFooter } from "./router-O72PLcAm.js";
import { P as ProgressRing } from "./ProgressRing-D-ZhE10T.js";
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
function GoalsPage() {
  const {
    state,
    addGoal,
    updateGoal,
    deleteGoal
  } = useBudget();
  const [open, setOpen] = useState(false);
  const [emoji, setEmoji] = useState("🎯");
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [deadline, setDeadline] = useState("");
  const submit = () => {
    const t = Number(target);
    if (!name.trim() || !t) return;
    addGoal({
      emoji: emoji || "🎯",
      name: name.trim(),
      target: t,
      deadline: deadline || void 0
    });
    setOpen(false);
    setEmoji("🎯");
    setName("");
    setTarget("");
    setDeadline("");
  };
  return /* @__PURE__ */ jsxs("div", { className: "space-y-6", children: [
    /* @__PURE__ */ jsxs("header", { className: "flex items-center justify-between gap-3 flex-wrap", children: [
      /* @__PURE__ */ jsxs("div", { children: [
        /* @__PURE__ */ jsx("h1", { className: "text-3xl font-extrabold", children: "Savings goals 🎯" }),
        /* @__PURE__ */ jsx("p", { className: "text-muted-foreground mt-1", children: "Future you is obsessed with current you." })
      ] }),
      /* @__PURE__ */ jsxs(Button, { className: "rounded-2xl gradient-primary text-primary-foreground border-0", onClick: () => setOpen(true), children: [
        /* @__PURE__ */ jsx(Plus, { className: "size-4 mr-1" }),
        " New goal"
      ] })
    ] }),
    state.goals.length === 0 ? /* @__PURE__ */ jsxs("div", { className: "glass-card rounded-3xl p-10 text-center", children: [
      /* @__PURE__ */ jsx("div", { className: "text-6xl mb-3", children: "🎯" }),
      /* @__PURE__ */ jsx("p", { className: "text-muted-foreground", children: "Set your first goal." })
    ] }) : /* @__PURE__ */ jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4", children: /* @__PURE__ */ jsx(AnimatePresence, { children: state.goals.map((g) => {
      const pct = g.target > 0 ? Math.min(1, g.saved / g.target) : 0;
      const milestones = [0.25, 0.5, 0.75, 1];
      return /* @__PURE__ */ jsxs(motion.div, { layout: true, initial: {
        opacity: 0,
        scale: 0.96
      }, animate: {
        opacity: 1,
        scale: 1
      }, exit: {
        opacity: 0
      }, className: "glass-card rounded-3xl p-5", children: [
        /* @__PURE__ */ jsxs("div", { className: "flex items-start gap-4", children: [
          /* @__PURE__ */ jsx(ProgressRing, { progress: pct, size: 80, stroke: 8, children: /* @__PURE__ */ jsx("span", { className: "text-2xl", children: g.emoji }) }),
          /* @__PURE__ */ jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsxs("div", { className: "flex items-center justify-between gap-2", children: [
              /* @__PURE__ */ jsx("h3", { className: "font-bold truncate", children: g.name }),
              /* @__PURE__ */ jsx(Button, { variant: "ghost", size: "icon", className: "size-7 rounded-lg text-muted-foreground hover:text-destructive", onClick: () => deleteGoal(g.id), children: /* @__PURE__ */ jsx(Trash2, { className: "size-3.5" }) })
            ] }),
            /* @__PURE__ */ jsxs("div", { className: "text-sm text-muted-foreground", children: [
              formatMoney(g.saved, state.settings.currency),
              " / ",
              formatMoney(g.target, state.settings.currency)
            ] }),
            g.deadline && /* @__PURE__ */ jsxs("div", { className: "text-xs text-muted-foreground mt-0.5", children: [
              "by ",
              new Date(g.deadline).toLocaleDateString(void 0, {
                month: "short",
                day: "numeric",
                year: "numeric"
              })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsx("div", { className: "mt-4 flex gap-1", children: milestones.map((m) => /* @__PURE__ */ jsx("div", { className: `h-1.5 flex-1 rounded-full ${pct >= m ? "gradient-primary" : "bg-muted"}` }, m)) }),
        /* @__PURE__ */ jsx("div", { className: "mt-3 flex items-center gap-2", children: /* @__PURE__ */ jsx(Input, { inputMode: "decimal", placeholder: "Add saved", className: "rounded-2xl h-10", onKeyDown: (e) => {
          if (e.key === "Enter") {
            const v = Number(e.target.value);
            if (v > 0) {
              const nextSaved = g.saved + v;
              updateGoal(g.id, {
                saved: nextSaved,
                completed: nextSaved >= g.target
              });
              e.target.value = "";
            }
          }
        } }) }),
        pct >= 1 && /* @__PURE__ */ jsxs(motion.div, { initial: {
          scale: 0.9,
          opacity: 0
        }, animate: {
          scale: 1,
          opacity: 1
        }, className: "mt-3 flex items-center gap-2 text-primary font-semibold", children: [
          /* @__PURE__ */ jsx(PartyPopper, { className: "size-4" }),
          " Goal unlocked! 🎉"
        ] })
      ] }, g.id);
    }) }) }),
    /* @__PURE__ */ jsx(Dialog, { open, onOpenChange: setOpen, children: /* @__PURE__ */ jsxs(DialogContent, { className: "rounded-3xl glass-card border-0 max-w-md", children: [
      /* @__PURE__ */ jsx(DialogHeader, { children: /* @__PURE__ */ jsx(DialogTitle, { children: "New savings goal 🎯" }) }),
      /* @__PURE__ */ jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-[80px_1fr] gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Emoji" }),
            /* @__PURE__ */ jsx(Input, { value: emoji, onChange: (e) => setEmoji(e.target.value), maxLength: 2, className: "rounded-2xl h-12 text-center text-2xl" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Name" }),
            /* @__PURE__ */ jsx(Input, { value: name, onChange: (e) => setName(e.target.value), placeholder: "Tokyo trip", className: "rounded-2xl h-12" })
          ] })
        ] }),
        /* @__PURE__ */ jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Target" }),
            /* @__PURE__ */ jsx(Input, { inputMode: "decimal", value: target, onChange: (e) => setTarget(e.target.value), className: "rounded-2xl h-12" })
          ] }),
          /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsx(Label, { children: "Deadline" }),
            /* @__PURE__ */ jsx(Input, { type: "date", value: deadline, onChange: (e) => setDeadline(e.target.value), className: "rounded-2xl h-12" })
          ] })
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
  GoalsPage as component
};
