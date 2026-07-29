import { jsxs, jsx } from "react/jsx-runtime";
import { L as Label, n as cn, I as Input } from "./router-XtnAX_Us.js";
function EmojiPicker({ label = "Emoji", value, onChange, options, allowCustom = true }) {
  return /* @__PURE__ */ jsxs("div", { className: "space-y-2", children: [
    /* @__PURE__ */ jsx(Label, { children: label }),
    /* @__PURE__ */ jsx("div", { className: "flex flex-wrap gap-1.5 max-h-28 overflow-y-auto rounded-2xl border border-border/60 bg-muted/30 p-2", children: options.map((option) => /* @__PURE__ */ jsx(
      "button",
      {
        type: "button",
        "aria-label": `Use ${option} emoji`,
        onClick: () => onChange(option),
        className: cn(
          "size-9 shrink-0 rounded-xl text-lg grid place-items-center transition-all",
          value === option ? "bg-primary text-primary-foreground scale-110 shadow-sm" : "bg-background hover:bg-accent"
        ),
        children: option
      },
      option
    )) }),
    allowCustom && /* @__PURE__ */ jsx(
      Input,
      {
        value,
        onChange: (e) => onChange(e.target.value),
        maxLength: 4,
        placeholder: "Or type your own",
        className: "rounded-2xl h-11 text-center text-xl"
      }
    )
  ] });
}
const CATEGORY_EMOJIS = [
  "🌸",
  "💅",
  "💄",
  "👗",
  "🛍️",
  "☕",
  "🍜",
  "🍕",
  "🥗",
  "💪",
  "🏊",
  "🧘",
  "✈️",
  "🎬",
  "📚",
  "🎮",
  "🐾",
  "🏠",
  "🚗",
  "💳",
  "💰",
  "🎁",
  "💊",
  "📱",
  "🎵",
  "🌿",
  "✨",
  "💖",
  "🎯",
  "🔔"
];
const GOAL_EMOJIS = [
  "🎯",
  "✈️",
  "🏠",
  "🚗",
  "💍",
  "📱",
  "💻",
  "👜",
  "🎓",
  "💰",
  "🌸",
  "✨",
  "💖",
  "🏖️",
  "🎸",
  "📷",
  "🛋️",
  "🐾",
  "👶",
  "🌴"
];
const WISHLIST_EMOJIS = [
  "💖",
  "👜",
  "👠",
  "💄",
  "📱",
  "💻",
  "🎧",
  "⌚",
  "🌸",
  "✨",
  "🛍️",
  "🎁",
  "📚",
  "🎮",
  "🏠",
  "✈️",
  "🍰",
  "☕",
  "💅",
  "🕯️"
];
const SUBSCRIPTION_EMOJIS = [
  "🔔",
  "📺",
  "🎵",
  "☁️",
  "💪",
  "📱",
  "🎮",
  "📰",
  "🍿",
  "💳",
  "✨",
  "🌸",
  "💻",
  "🎧",
  "📚",
  "🏋️",
  "🐾",
  "🍜",
  "☕",
  "💰"
];
export {
  CATEGORY_EMOJIS as C,
  EmojiPicker as E,
  GOAL_EMOJIS as G,
  SUBSCRIPTION_EMOJIS as S,
  WISHLIST_EMOJIS as W
};
