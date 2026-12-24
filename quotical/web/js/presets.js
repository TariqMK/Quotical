// The default style values and the built-in preset styles.

export const DEFAULT_STYLE = {
  background: { type: "solid", color1: "#f6f1e7", color2: "#e8dfcd", color3: "", angle: 160 },
  texture: { type: "none", opacity: 0.1, color: "#000000" },
  // Some shapes use two or three colours. The Fine-tune controls name them.
  decor: { type: "none", color: "#d9482b", color2: "#f0b545", color3: "#27514a", opacity: 1 },
  frame: {
    type: "none",
    color: "#1c1a17",
    width: 3,
    inset: 44,
    radius: 28,
    cardColor: "#ffffff",
    cardOpacity: 1,
    cardShadow: 0.18,
  },
  layout: { margin: 110, align: "center", vAlign: "center", textWidth: 100 },
  quote: {
    font: "Fraunces",
    weight: 400,
    italic: false,
    color: "#1c1a17",
    size: 84,
    lineHeight: 1.28,
    letterSpacing: 0,
    uppercase: false,
    balance: true,
    shadowBlur: 0,
    shadowY: 0,
    shadowColor: "#000000",
    emphasis: "italic",
    emphasisColor: "#d9482b",
    // A highlight colour behind every line of the quote, like a highlighter pen. "" for none.
    // Words with their own highlight keep it.
    band: "",
  },
  mark: { type: "none", font: "Fraunces", color: "#d9482b", size: 200, opacity: 1 },
  rule: { type: "none", color: "#1c1a17", width: 80, thickness: 3 },
  author: {
    font: "Inter",
    weight: 500,
    italic: false,
    color: "#1c1a17",
    size: 30,
    letterSpacing: 0.02,
    uppercase: false,
    dash: true,
    gap: 56,
    // Keeps the author and source at the bottom margin, apart from the quote.
    pin: false,
  },
  source: { font: "Inter", weight: 400, italic: false, color: "#6d675c", size: 26 },
};

export function isPlainObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Copies base and applies overrides, one level of nesting at a time.
export function mergeDeep(base, overrides) {
  const out = {};
  for (const key of Object.keys(base)) {
    out[key] = isPlainObject(base[key]) ? mergeDeep(base[key], {}) : base[key];
  }
  for (const [key, value] of Object.entries(overrides ?? {})) {
    out[key] = isPlainObject(value) && isPlainObject(out[key]) ? mergeDeep(out[key], value) : value;
  }
  return out;
}

// Fills in any values missing from a saved style, so older saved styles keep working.
export function withDefaults(style) {
  return mergeDeep(DEFAULT_STYLE, style);
}

function preset(name, category, overrides) {
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return { ...withDefaults(overrides), id, name, category };
}

const ink = (color, muted = color) => ({
  quote: { color },
  author: { color },
  source: { color: muted },
  rule: { color },
  frame: { color },
});

function tone(color, muted, overrides) {
  return mergeDeep(ink(color, muted), overrides);
}

export const CATEGORIES = ["Classic", "Modern", "Bold", "Soft", "Retro"];

export const PRESETS = [
  // Classic: book pages and engraved stationery.
  preset("Book page", "Classic", {
    background: { color1: "#f6f1e7" },
    texture: { type: "grain", opacity: 0.08 },
    quote: { font: "EB Garamond", size: 86, lineHeight: 1.3 },
    mark: { type: "top", font: "EB Garamond", color: "#a2371f", size: 190 },
    author: { font: "EB Garamond", size: 36, letterSpacing: 0 },
    source: { font: "EB Garamond", italic: true, size: 32 },
  }),
  preset("Aged page", "Classic", tone("#2b1d10", "#5e4a30", {
    background: { type: "radial", color1: "#ecdfc0", color2: "#e0cda3", color3: "#a98a56" },
    texture: { type: "grain", opacity: 0.22 },
    rule: { type: "short", width: 70, thickness: 2 },
    quote: { font: "EB Garamond", weight: 500, size: 88, lineHeight: 1.32 },
    author: { font: "EB Garamond", weight: 500, size: 28, uppercase: true, letterSpacing: 0.14, dash: false },
    source: { font: "EB Garamond", italic: true, size: 32 },
    layout: { margin: 130 },
  })),
  // A photographed book page with every line marked by a highlighter pen.
  preset("Highlighted page", "Classic", tone("#24221e", "#55524b", {
    background: { type: "radial", color1: "#d5d0c8", color2: "#c7c1b9", color3: "#aba59c" },
    texture: { type: "page", opacity: 0.34, color: "#2b2925" },
    layout: { align: "left", margin: 250 },
    quote: { font: "EB Garamond", size: 66, lineHeight: 1.26, balance: false, band: "#d3d73c" },
    author: { font: "EB Garamond", size: 30, letterSpacing: 0, gap: 40 },
    source: { font: "EB Garamond", italic: true, size: 28 },
  })),
  preset("Engraved", "Classic", tone("#22303a", "#5a6a75", {
    background: { color1: "#f4f1ea" },
    frame: { type: "double", width: 2, inset: 44 },
    quote: { font: "Cormorant", weight: 500, size: 92, lineHeight: 1.2 },
    rule: { type: "short", width: 70, thickness: 2 },
    author: { font: "Cormorant", weight: 600, size: 30, uppercase: true, letterSpacing: 0.18, dash: false },
    source: { font: "Cormorant", italic: true, size: 32 },
    layout: { margin: 140 },
  })),
  preset("Midnight study", "Classic", tone("#efe6d2", "#a79c86", {
    background: { type: "radial", color1: "#22242e", color2: "#0f1016" },
    quote: { font: "Playfair Display", italic: true, size: 80, lineHeight: 1.32, emphasis: "color", emphasisColor: "#e5b567" },
    mark: { type: "top", font: "Playfair Display", color: "#e5b567", size: 190 },
    author: { font: "Instrument Sans", letterSpacing: 0.04 },
    source: { font: "Instrument Sans" },
  })),
  preset("Oxblood", "Classic", tone("#f3e5d6", "#cda99a", {
    background: { color1: "#5a1a1e" },
    texture: { type: "grain", opacity: 0.1 },
    frame: { type: "line", width: 2, inset: 40 },
    quote: { font: "DM Serif Display", size: 84, lineHeight: 1.22 },
    author: { font: "Lora", italic: true, weight: 400, size: 34, dash: true, letterSpacing: 0 },
    source: { font: "Lora", size: 26 },
    layout: { margin: 130 },
  })),
  preset("Margin note", "Classic", {
    background: { color1: "#fbf8f1" },
    layout: { align: "left", margin: 120 },
    quote: { font: "Newsreader", size: 80, lineHeight: 1.3, emphasis: "color", emphasisColor: "#a2371f" },
    mark: { type: "bar", color: "#a2371f" },
    author: { font: "Newsreader", weight: 500, size: 34, letterSpacing: 0 },
    source: { font: "Newsreader", italic: true, size: 32 },
  }),
  preset("Typewriter", "Classic", tone("#2b2925", "#6f695f", {
    background: { color1: "#ece5d5" },
    texture: { type: "grain", opacity: 0.14 },
    layout: { align: "left", margin: 120 },
    quote: { font: "Special Elite", size: 64, lineHeight: 1.45, balance: false, emphasis: "color", emphasisColor: "#a2371f" },
    author: { font: "Special Elite", weight: 400, size: 32, letterSpacing: 0 },
    source: { font: "Special Elite", size: 28 },
  })),

  preset("Postcard", "Classic", tone("#233047", "#5b6578", {
    background: { color1: "#f7f0e0" },
    texture: { type: "grain", opacity: 0.14 },
    decor: { type: "airmail", color: "#c8372d", color2: "#2c4f86", color3: "#d98e4a" },
    layout: { align: "left", vAlign: "bottom", margin: 120 },
    quote: { font: "Lora", italic: true, size: 80, lineHeight: 1.24, emphasis: "color", emphasisColor: "#b52e25" },
    author: { font: "Caveat", weight: 600, size: 52, letterSpacing: 0, gap: 40 },
    source: { font: "Caveat", size: 42 },
  })),
  preset("Library card", "Classic", tone("#2a2723", "#665f55", {
    background: { color1: "#7b5a3c" },
    texture: { type: "grain", opacity: 0.16 },
    decor: { type: "library", color: "#f5ecd6", color2: "#7fa3b8", color3: "#c4524a" },
    layout: { align: "left", margin: 215 },
    quote: { font: "Special Elite", size: 66, lineHeight: 1.34, balance: false, emphasis: "color", emphasisColor: "#a8322a" },
    author: { font: "Special Elite", weight: 400, dash: false, size: 32, letterSpacing: 0, gap: 40 },
    source: { font: "Special Elite", size: 27 },
  })),

  // Modern: plain type with exact spacing.
  preset("Plain white", "Modern", tone("#111214", "#6b6e75", {
    background: { color1: "#ffffff" },
    layout: { align: "left", margin: 110, vAlign: "bottom" },
    quote: { font: "Inter", weight: 500, size: 76, lineHeight: 1.18, letterSpacing: -0.025, emphasis: "color", emphasisColor: "#2456e6" },
    author: { size: 30, dash: false, weight: 600, letterSpacing: 0 },
  })),
  preset("Graphite", "Modern", tone("#f2f2f0", "#8f9094", {
    background: { color1: "#17181a" },
    layout: { align: "left", margin: 110 },
    quote: { font: "Manrope", weight: 500, size: 74, lineHeight: 1.22, letterSpacing: -0.02, emphasis: "color", emphasisColor: "#f2b84b" },
    author: { font: "Manrope", dash: false, weight: 600, letterSpacing: 0 },
    source: { font: "Manrope" },
  })),
  preset("Terminal", "Modern", tone("#c9f7c5", "#6fa56c", {
    background: { color1: "#0b0f0c" },
    texture: { type: "lines", opacity: 0.05, color: "#c9f7c5" },
    layout: { align: "left", margin: 100 },
    quote: { font: "JetBrains Mono", size: 58, lineHeight: 1.42, balance: false, emphasis: "color", emphasisColor: "#ffffff" },
    author: { font: "JetBrains Mono", weight: 400, size: 28, letterSpacing: 0 },
    source: { font: "JetBrains Mono", size: 24 },
  })),
  preset("Blueprint", "Modern", tone("#e7f0ff", "#9ebbe8", {
    background: { color1: "#14366f" },
    texture: { type: "grid", opacity: 0.12, color: "#ffffff" },
    frame: { type: "corners", width: 3, inset: 48 },
    layout: { align: "left", margin: 130 },
    quote: { font: "Space Grotesk", weight: 500, size: 70, lineHeight: 1.24, emphasis: "color", emphasisColor: "#ffd66b" },
    author: { font: "IBM Plex Mono", weight: 400, size: 26, letterSpacing: 0, uppercase: true },
    source: { font: "IBM Plex Mono", size: 24 },
  })),
  preset("Swiss", "Modern", tone("#111111", "#111111", {
    background: { color1: "#f2efe9" },
    decor: { type: "band", color: "#d62e1f" },
    layout: { align: "left", margin: 100, vAlign: "bottom", textWidth: 92 },
    quote: { font: "Instrument Sans", weight: 600, size: 84, lineHeight: 1.08, letterSpacing: -0.03, balance: false, emphasis: "color", emphasisColor: "#d62e1f" },
    author: { font: "Instrument Sans", dash: false, weight: 600, letterSpacing: 0, size: 28 },
    source: { font: "Instrument Sans", size: 28 },
  })),
  preset("Index card", "Modern", tone("#1f2328", "#6a7077", {
    background: { color1: "#d9dde2" },
    frame: { type: "card", cardColor: "#ffffff", radius: 24, inset: 76, cardShadow: 0.16 },
    layout: { margin: 170, align: "left" },
    quote: { font: "Outfit", weight: 400, size: 62, lineHeight: 1.3 },
    author: { font: "Outfit", dash: false, weight: 500, letterSpacing: 0 },
    source: { font: "Outfit" },
  })),
  // Everyday screens: a message, a search, a note and a receipt. No platform logos.
  preset("Text message", "Modern", tone("#ffffff", "#8a8a90", {
    background: { color1: "#f4f4f7" },
    decor: { type: "bubble", color: "#2673ea" },
    layout: { align: "left", margin: 150 },
    quote: { font: "Inter", weight: 400, size: 68, lineHeight: 1.26, letterSpacing: -0.015, emphasis: "bold" },
    author: { color: "#5c5c63", dash: false, weight: 500, size: 28, letterSpacing: 0, gap: 90 },
    source: { color: "#6d6d74", size: 26 },
  })),
  preset("Search bar", "Modern", tone("#202124", "#5a5f66", {
    background: { type: "linear", color1: "#dfe9fb", color2: "#f6e6f0", angle: 150 },
    decor: { type: "search", color: "#ffffff", color2: "#4a7be0" },
    layout: { margin: 140 },
    quote: { font: "Outfit", weight: 400, size: 60, lineHeight: 1.26, emphasis: "color", emphasisColor: "#2b62d1" },
    author: { font: "Outfit", dash: false, weight: 500, letterSpacing: 0, gap: 92 },
    source: { font: "Outfit" },
  })),
  preset("Phone note", "Modern", tone("#1d1d1f", "#6e6e73", {
    background: { color1: "#fffefa" },
    texture: { type: "grain", opacity: 0.04 },
    decor: { type: "notes", color: "#d99a00" },
    layout: { align: "left", vAlign: "top", margin: 150, textWidth: 100 },
    quote: { font: "Inter", weight: 600, size: 72, lineHeight: 1.24, letterSpacing: -0.02, balance: false, emphasis: "color", emphasisColor: "#a86f00" },
    author: { dash: false, weight: 400, letterSpacing: 0, size: 34, gap: 44 },
    source: { size: 30 },
  })),
  preset("Receipt", "Modern", tone("#26241f", "#5f5b52", {
    background: { color1: "#c9c3b8" },
    texture: { type: "grain", opacity: 0.1 },
    decor: { type: "receipt", color: "#fdfcf8", color2: "#26241f" },
    layout: { margin: 215 },
    rule: { type: "short", width: 400, thickness: 2 },
    quote: { font: "IBM Plex Mono", size: 52, lineHeight: 1.36, uppercase: true, emphasis: "color", emphasisColor: "#b5301c" },
    author: { font: "IBM Plex Mono", weight: 400, dash: false, uppercase: true, letterSpacing: 0, size: 28 },
    source: { font: "IBM Plex Mono", size: 25 },
  })),

  preset("Now playing", "Modern", tone("#ffffff", "#dccfe0", {
    background: { type: "linear", color1: "#7a3550", color2: "#2a1a35", angle: 180 },
    decor: { type: "player", color: "#ffffff", color2: "#8d6c86", color3: "#3c2140" },
    layout: { align: "left", margin: 120 },
    quote: { font: "Manrope", weight: 800, size: 84, lineHeight: 1.18, letterSpacing: -0.025, emphasis: "color", emphasisColor: "#ffb3c4" },
    author: { font: "Manrope", weight: 700, dash: false, letterSpacing: 0, size: 34, gap: 60 },
    source: { font: "Manrope", size: 28 },
  })),

  // Bold: poster type that fills the frame.
  preset("Poster", "Bold", tone("#111111", "#111111", {
    background: { color1: "#f5cf3a" },
    layout: { margin: 80, align: "left", textWidth: 100 },
    quote: { font: "Bebas Neue", size: 170, lineHeight: 1.0, letterSpacing: 0.005, balance: false, emphasis: "color", emphasisColor: "#d62e1f" },
    author: { font: "Inter", weight: 700, dash: false, letterSpacing: 0, size: 30 },
    source: { font: "Inter", weight: 400, size: 26 },
  })),
  preset("Headline", "Bold", tone("#ffffff", "#ffb3a8", {
    background: { color1: "#d62e1f" },
    layout: { margin: 80, align: "left", vAlign: "bottom" },
    quote: { font: "Oswald", weight: 600, size: 130, lineHeight: 1.1, uppercase: true, balance: false, emphasis: "color", emphasisColor: "#111111" },
    author: { font: "Oswald", weight: 400, dash: false, size: 34, uppercase: true, letterSpacing: 0.06 },
    source: { font: "Oswald", weight: 300, size: 28 },
  })),
  preset("Fat face", "Bold", tone("#16302b", "#3d5e56", {
    background: { color1: "#e8c9b6" },
    layout: { margin: 90 },
    quote: { font: "Abril Fatface", size: 112, lineHeight: 1.12, emphasis: "color", emphasisColor: "#b03a2e" },
    author: { font: "Lora", italic: true, weight: 400, size: 36, letterSpacing: 0 },
    source: { font: "Lora", size: 26 },
  })),
  preset("Night signal", "Bold", tone("#f6f3ec", "#a7a6a0", {
    background: { color1: "#0e0e10" },
    layout: { margin: 80, align: "left" },
    quote: { font: "Unbounded", weight: 600, size: 76, lineHeight: 1.2, letterSpacing: -0.01, balance: false, emphasis: "color", emphasisColor: "#ff5a36" },
    author: { font: "Inter", dash: false, weight: 600, letterSpacing: 0 },
  })),
  preset("Syne block", "Bold", tone("#0d2b52", "#0d2b52", {
    background: { color1: "#b7dcf5" },
    frame: { type: "line", width: 6, inset: 36 },
    layout: { margin: 100 },
    quote: { font: "Syne", weight: 800, size: 88, lineHeight: 1.12 },
    author: { font: "Syne", weight: 600, dash: false, letterSpacing: 0, size: 30 },
    source: { font: "Syne", weight: 400 },
  })),
  // Bright colours melting together on black, with grain.
  preset("Acid glow", "Bold", tone("#ffffff", "#e4dff0", {
    background: { color1: "#0c0a14" },
    decor: { type: "aura", color: "#d6177f", color2: "#4a22c9", color3: "#0d8a5f", opacity: 0.85 },
    texture: { type: "grain", opacity: 0.3 },
    layout: { align: "left", vAlign: "bottom", margin: 90 },
    quote: { font: "Syne", weight: 700, size: 92, lineHeight: 1.08, letterSpacing: -0.015, balance: false, emphasis: "color", emphasisColor: "#c9ff4d" },
    author: { font: "Space Grotesk", dash: false, weight: 500, letterSpacing: 0 },
    source: { font: "Space Grotesk" },
  })),

  preset("Comic burst", "Bold", tone("#17130f", "#17130f", {
    background: { color1: "#ffce2e" },
    texture: { type: "dots", opacity: 0.1, color: "#d3261c" },
    decor: { type: "burst", color: "#f0492e", color2: "#fffdf5", color3: "#17130f" },
    layout: { margin: 215 },
    quote: { font: "Bebas Neue", size: 150, lineHeight: 0.98, letterSpacing: 0.01, emphasis: "color", emphasisColor: "#d3261c" },
    author: { font: "Outfit", weight: 700, dash: false, letterSpacing: 0, size: 30, gap: 30 },
    source: { font: "Outfit", weight: 500 },
  })),

  // Soft: gentle colour and handwriting.
  preset("First light", "Soft", tone("#3b2a2a", "#7d6158", {
    background: { type: "linear", color1: "#ffe9cf", color2: "#fbc8bb", color3: "#d9b6d9", angle: 170 },
    quote: { font: "Fraunces", weight: 300, size: 84, emphasis: "italic" },
    author: { font: "Fraunces", weight: 400, letterSpacing: 0, size: 34 },
    source: { font: "Fraunces", italic: true, weight: 300, size: 30 },
  })),
  preset("Sea glass", "Soft", tone("#123a3d", "#3f6c6e", {
    background: { type: "linear", color1: "#d9f0e6", color2: "#a9d6d8", angle: 200 },
    quote: { font: "Lora", size: 76, lineHeight: 1.36, italic: true },
    author: { font: "Instrument Sans", weight: 500 },
    source: { font: "Instrument Sans" },
  })),
  preset("Lilac dusk", "Soft", tone("#f8f1ff", "#d0c1e8", {
    background: { type: "linear", color1: "#3b2a6b", color2: "#7a4c8f", color3: "#d98a8a", angle: 160 },
    quote: { font: "Newsreader", weight: 300, size: 86, lineHeight: 1.26, shadowBlur: 24, shadowY: 4, shadowColor: "#1f1238" },
    author: { font: "Newsreader", weight: 400, size: 34, letterSpacing: 0 },
    source: { font: "Newsreader", italic: true, size: 30 },
  })),
  preset("Handwritten", "Soft", tone("#26364a", "#5f7083", {
    background: { color1: "#fdfaf0" },
    texture: { type: "lines", opacity: 0.1, color: "#6b8fb8" },
    layout: { align: "left", margin: 110 },
    quote: { font: "Caveat", weight: 500, size: 112, lineHeight: 1.16, balance: false, emphasis: "color", emphasisColor: "#b03a2e" },
    author: { font: "Caveat", weight: 600, size: 52, letterSpacing: 0 },
    source: { font: "Caveat", weight: 400, size: 44 },
  })),
  preset("Wedding card", "Soft", tone("#51443a", "#8b7b6c", {
    background: { color1: "#f7f0e8" },
    frame: { type: "double", width: 1.5, inset: 52, color: "#b09a7a" },
    layout: { margin: 150 },
    quote: { font: "Pinyon Script", size: 104, lineHeight: 1.26 },
    author: { font: "Cormorant", weight: 500, size: 30, uppercase: true, letterSpacing: 0.2, dash: false },
    source: { font: "Cormorant", italic: true, size: 30 },
  })),
  preset("Note card", "Soft", tone("#3a2f28", "#7e6e62", {
    background: { type: "linear", color1: "#c8d8c0", color2: "#a4bea0", angle: 180 },
    frame: { type: "card", cardColor: "#fffdf7", radius: 12, inset: 72, cardShadow: 0.22 },
    layout: { margin: 150 },
    quote: { font: "Dancing Script", weight: 500, size: 84, lineHeight: 1.26 },
    author: { font: "Lora", weight: 400, size: 28, letterSpacing: 0 },
    source: { font: "Lora", italic: true, size: 26 },
  })),
  // Trends in soft colour and paper craft.
  preset("Aura", "Soft", tone("#3a2140", "#5f4364", {
    background: { color1: "#fdeee6" },
    decor: { type: "aura", color: "#ffb08a", color2: "#f39ac7", color3: "#b5a4f5" },
    texture: { type: "grain", opacity: 0.2 },
    layout: { margin: 130 },
    quote: { font: "Instrument Serif", size: 100, lineHeight: 1.12, letterSpacing: -0.01 },
    author: { font: "Instrument Sans", dash: false, weight: 500 },
    source: { font: "Instrument Sans" },
  })),
  preset("Sticky note", "Soft", tone("#33301f", "#625b36", {
    background: { color1: "#e9e4da" },
    texture: { type: "grain", opacity: 0.08 },
    decor: { type: "sticky", color: "#ffe46b", color2: "#e3c33d", color3: "#ffffff" },
    layout: { margin: 190 },
    quote: { font: "Caveat", weight: 600, size: 108, lineHeight: 1.1, emphasis: "color", emphasisColor: "#b8321f" },
    author: { font: "Caveat", weight: 600, size: 50, letterSpacing: 0, gap: 40 },
    source: { font: "Caveat", size: 42 },
  })),
  preset("Torn paper", "Soft", tone("#2c2622", "#6d6259", {
    background: { color1: "#b9604a" },
    decor: { type: "torn", color: "#faf5ea", color2: "#e4dac8" },
    texture: { type: "grain", opacity: 0.16 },
    layout: { margin: 210, textWidth: 100 },
    quote: { font: "Newsreader", weight: 400, size: 76, lineHeight: 1.2, emphasis: "color", emphasisColor: "#a8452f" },
    author: { font: "Newsreader", weight: 500, size: 32, letterSpacing: 0, gap: 40 },
    source: { font: "Newsreader", italic: true, size: 29 },
  })),
  preset("Picnic", "Soft", tone("#b3182f", "#a63a4b", {
    background: { color1: "#fff5f5" },
    texture: { type: "gingham", opacity: 0.36, color: "#ee6f8b" },
    frame: { type: "card", cardColor: "#fffaf7", radius: 60, inset: 120, cardShadow: 0.12 },
    layout: { margin: 195 },
    quote: { font: "DM Serif Display", size: 88, lineHeight: 1.1 },
    author: { font: "Outfit", dash: false, weight: 500, letterSpacing: 0, size: 28, gap: 44 },
    source: { font: "Outfit", size: 25 },
  })),

  preset("Star chart", "Soft", tone("#f4ecd9", "#c3bda9", {
    background: { type: "radial", color1: "#1d2a44", color2: "#111a30", color3: "#0a101f" },
    texture: { type: "grain", opacity: 0.2 },
    decor: { type: "stars", color: "#d8b878", color2: "#f7efdc" },
    layout: { margin: 190 },
    quote: { font: "Instrument Serif", size: 92, lineHeight: 1.12, letterSpacing: -0.005, emphasis: "color", emphasisColor: "#e6c587" },
    author: { font: "Cormorant", weight: 600, uppercase: true, dash: false, letterSpacing: 0.2, size: 27, gap: 48 },
    source: { font: "Cormorant", italic: true, size: 30 },
  })),

  // Retro: print-shop colour and simple shapes.
  preset("Sunset poster", "Retro", tone("#3a1a0e", "#3a1a0e", {
    background: { color1: "#f5e3c3" },
    texture: { type: "grain", opacity: 0.14 },
    decor: { type: "sun", color: "#ee7b3c" },
    quote: { font: "Fraunces", weight: 600, size: 78, lineHeight: 1.16 },
    author: { font: "Space Grotesk", weight: 500, letterSpacing: 0.02 },
    source: { font: "Space Grotesk", weight: 400 },
    layout: { margin: 130 },
  })),
  preset("Arch window", "Retro", tone("#f9ecd5", "#e3c6a1", {
    background: { color1: "#f2dcbc" },
    decor: { type: "arch", color: "#27514a" },
    texture: { type: "grain", opacity: 0.1 },
    layout: { margin: 210 },
    quote: { font: "Instrument Serif", size: 78, lineHeight: 1.16 },
    author: { font: "Instrument Sans", size: 24 },
    source: { font: "Instrument Sans", size: 22 },
  })),
  preset("Riso dots", "Retro", tone("#1d2b6b", "#1d2b6b", {
    background: { color1: "#ffd8cc" },
    texture: { type: "dots", opacity: 0.3, color: "#f0562f" },
    frame: { type: "line", width: 5, inset: 40 },
    layout: { margin: 120 },
    quote: { font: "DM Serif Display", size: 88, lineHeight: 1.16, emphasis: "color", emphasisColor: "#d6341a" },
    author: { font: "Space Grotesk", weight: 700, dash: false, letterSpacing: 0 },
    source: { font: "Space Grotesk", weight: 400 },
  })),
  preset("Seventies", "Retro", tone("#fbeed3", "#f0d4a6", {
    background: { color1: "#8f3b1d" },
    decor: { type: "sun", color: "#c75f22" },
    texture: { type: "grain", opacity: 0.12 },
    layout: { margin: 130 },
    quote: { font: "Abril Fatface", size: 84, lineHeight: 1.18 },
    author: { font: "Lora", italic: true, weight: 400, size: 34, letterSpacing: 0 },
    source: { font: "Lora", size: 26 },
  })),
  preset("Film title", "Retro", tone("#f4e7c6", "#b5a57e", {
    background: { type: "radial", color1: "#29241c", color2: "#0a0907" },
    texture: { type: "grain", opacity: 0.2 },
    quote: { font: "Cormorant", weight: 500, size: 90, lineHeight: 1.18, uppercase: true, letterSpacing: 0.06, shadowBlur: 30, shadowColor: "#c59a4a" },
    author: { font: "Cormorant", weight: 500, uppercase: true, letterSpacing: 0.3, size: 26, dash: false },
    source: { font: "Cormorant", italic: true, size: 28 },
    layout: { margin: 130 },
  })),
  // Printed things and early screens.
  preset("Front page", "Retro", tone("#1b1a18", "#57534b", {
    background: { color1: "#ebe5d6" },
    texture: { type: "grain", opacity: 0.2 },
    decor: { type: "newspaper", color: "#1b1a18" },
    layout: { margin: 140 },
    rule: { type: "short", width: 120, thickness: 2 },
    quote: { font: "Playfair Display", weight: 800, size: 104, lineHeight: 1.06, letterSpacing: -0.015 },
    author: { font: "Source Serif 4", weight: 600, uppercase: true, dash: false, letterSpacing: 0.1, size: 26 },
    source: { font: "Source Serif 4", italic: true, size: 28 },
  })),
  preset("Instant photo", "Retro", tone("#fffaf0", "#6b6259", {
    background: { color1: "#d8cfc2" },
    texture: { type: "grain", opacity: 0.16 },
    decor: { type: "polaroid", color: "#fbf9f4", color2: "#2f6272", color3: "#a9523a" },
    layout: { margin: 128, textWidth: 90 },
    quote: { font: "Fraunces", weight: 500, size: 80, lineHeight: 1.16, shadowBlur: 14, shadowY: 2, shadowColor: "#1c2a30" },
    author: { font: "Caveat", weight: 600, color: "#2c2823", size: 54, dash: false, letterSpacing: 0, gap: 90, pin: true },
    source: { font: "Caveat", size: 38 },
  })),
  preset("Ticket stub", "Retro", tone("#3b1512", "#6b3a30", {
    background: { color1: "#24443f" },
    texture: { type: "grain", opacity: 0.16 },
    decor: { type: "ticket", color: "#f2c98d", color2: "#a8553a" },
    layout: { margin: 125 },
    quote: { font: "Oswald", weight: 600, size: 104, lineHeight: 1.12, uppercase: true, emphasis: "color", emphasisColor: "#a92f1c" },
    author: { font: "Oswald", weight: 500, uppercase: true, dash: false, letterSpacing: 0.08, size: 34, gap: 110, pin: true },
    source: { font: "IBM Plex Mono", size: 25 },
  })),
  preset("Old desktop", "Retro", tone("#1f1b3a", "#554f78", {
    background: { type: "linear", color1: "#f7b6d8", color2: "#a9c8ff", angle: 160 },
    decor: { type: "window", color: "#fdf9ff", color2: "#b9a2f5", color3: "#1f1b3a" },
    layout: { align: "left", margin: 190 },
    quote: { font: "Space Grotesk", weight: 700, size: 78, lineHeight: 1.14, letterSpacing: -0.02, emphasis: "color", emphasisColor: "#c22a7c" },
    author: { font: "JetBrains Mono", weight: 500, dash: false, letterSpacing: 0, size: 27 },
    source: { font: "JetBrains Mono", size: 24 },
  })),
  preset("Checkerboard", "Retro", tone("#15130f", "#15130f", {
    background: { color1: "#ff9f45" },
    decor: { type: "checker", color: "#15130f", color2: "#fff6e6" },
    layout: { margin: 170, textWidth: 100 },
    quote: { font: "Unbounded", weight: 800, size: 74, lineHeight: 1.14, letterSpacing: -0.02, emphasis: "color", emphasisColor: "#8c1f0f" },
    author: { font: "Outfit", weight: 600, dash: false, letterSpacing: 0 },
    source: { font: "Outfit" },
  })),
  preset("Groovy stripes", "Retro", tone("#5a2413", "#7a4630", {
    background: { color1: "#fbecd0" },
    texture: { type: "grain", opacity: 0.12 },
    decor: { type: "rainbow", color: "#8f3018", color2: "#e2762f", color3: "#f0b545" },
    layout: { align: "left", margin: 230 },
    quote: { font: "Abril Fatface", size: 96, lineHeight: 1.1, emphasis: "color", emphasisColor: "#b8471f" },
    author: { font: "Outfit", weight: 600, dash: false, letterSpacing: 0 },
    source: { font: "Outfit" },
  })),
  preset("Film subtitle", "Retro", tone("#ffe14d", "#e9e4d8", {
    background: { type: "linear", color1: "#31586b", color2: "#d99a6c", angle: 180 },
    decor: { type: "cinema", color: "#ffd9a0", color2: "#5a4a58", color3: "#1e222c" },
    texture: { type: "grain", opacity: 0.24 },
    layout: { vAlign: "bottom", margin: 100, textWidth: 90 },
    quote: { font: "Instrument Sans", weight: 600, size: 58, lineHeight: 1.24, shadowBlur: 8, shadowY: 3, shadowColor: "#000000" },
    author: { font: "Instrument Sans", color: "#f2ede2", weight: 500, dash: false, letterSpacing: 0.04, size: 26, gap: 110, pin: true },
    source: { font: "Instrument Sans", size: 23 },
  })),
];
