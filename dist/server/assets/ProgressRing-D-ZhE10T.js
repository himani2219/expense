import { jsxs, jsx } from "react/jsx-runtime";
import { motion } from "framer-motion";
function ProgressRing({ progress, size = 88, stroke = 8, color = "var(--primary)", bg = "color-mix(in oklab, var(--primary) 15%, transparent)", children }) {
  const clamped = Math.max(0, Math.min(1, progress));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return /* @__PURE__ */ jsxs("div", { className: "relative inline-flex items-center justify-center", style: { width: size, height: size }, children: [
    /* @__PURE__ */ jsxs("svg", { width: size, height: size, className: "-rotate-90", children: [
      /* @__PURE__ */ jsx("circle", { cx: size / 2, cy: size / 2, r, strokeWidth: stroke, stroke: bg, fill: "none" }),
      /* @__PURE__ */ jsx(
        motion.circle,
        {
          cx: size / 2,
          cy: size / 2,
          r,
          strokeWidth: stroke,
          stroke: color,
          strokeLinecap: "round",
          fill: "none",
          strokeDasharray: c,
          initial: { strokeDashoffset: c },
          animate: { strokeDashoffset: c * (1 - clamped) },
          transition: { duration: 0.9, ease: "easeOut" }
        }
      )
    ] }),
    /* @__PURE__ */ jsx("div", { className: "absolute inset-0 grid place-items-center text-center", children })
  ] });
}
export {
  ProgressRing as P
};
