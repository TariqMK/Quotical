// Defines the Fine-tune controls and builds them. Each control reads and writes one style value.

import { FONTS } from "./fonts.js";

const fontInfo = (family) => FONTS.find((f) => f.family === family);
const hasWeights = (family) => {
  const info = fontInfo(family);
  return !!info && info.max > info.min;
};
const hasItalic = (family) => !!fontInfo(family)?.italic;

const fontControls = (group, label = "Font") => [
  { path: `${group}.font`, label, type: "font" },
  {
    path: `${group}.weight`,
    label: "Weight",
    type: "range",
    step: 10,
    when: (s) => hasWeights(s[group].font),
    range: (s) => [fontInfo(s[group].font).min, fontInfo(s[group].font).max],
  },
  { path: `${group}.italic`, label: "Italic", type: "toggle", when: (s) => hasItalic(s[group].font) },
];

// Background shapes, with what each of their colours is used for.
const SHAPES = [
  { type: "none", name: "None", colors: [] },
  { type: "sun", name: "Circle", colors: ["Colour"] },
  { type: "arch", name: "Arch", colors: ["Colour"] },
  { type: "band", name: "Top band", colors: ["Colour"] },
  { type: "aura", name: "Blurred colours", colors: ["Glow 1", "Glow 2", "Glow 3"] },
  { type: "bubble", name: "Message bubble", colors: ["Bubble"] },
  { type: "search", name: "Search bar", colors: ["Bar", "Icon"] },
  { type: "notes", name: "Notes buttons", colors: ["Buttons"] },
  { type: "window", name: "Old desktop window", colors: ["Window", "Title bar", "Lines"] },
  { type: "sticky", name: "Sticky note", colors: ["Note", "Fold", "Tape"] },
  { type: "torn", name: "Torn paper", colors: ["Paper", "Torn edge"] },
  { type: "polaroid", name: "Instant photo", colors: ["Border", "Photo top", "Photo bottom"] },
  { type: "ticket", name: "Ticket", colors: ["Ticket", "Perforation"] },
  { type: "receipt", name: "Receipt", colors: ["Paper", "Barcode"] },
  { type: "newspaper", name: "Newspaper lines", colors: ["Lines"] },
  { type: "checker", name: "Checkerboard", colors: ["Squares 1", "Squares 2"] },
  { type: "airmail", name: "Postcard", colors: ["Stripes 1", "Stripes 2", "Stamp"] },
  { type: "library", name: "Library card", colors: ["Card", "Ruled lines", "Red lines"] },
  { type: "cinema", name: "Film scene", colors: ["Sun", "Far hills", "Near hills"] },
  { type: "player", name: "Music player", colors: ["Buttons", "Track", "Pause sign"] },
  { type: "burst", name: "Comic burst", colors: ["Rays", "Balloon", "Outline"] },
  { type: "stars", name: "Star chart", colors: ["Lines and moons", "Stars"] },
  { type: "rainbow", name: "Curved stripes", colors: ["Outer stripe", "Middle stripe", "Inner stripe"] },
];
const shapeColors = (s) => SHAPES.find((shape) => shape.type === s.decor.type)?.colors ?? [];
// One control for each colour slot and name, because a control's label is fixed.
const shapeColorControls = ["color", "color2", "color3"].flatMap((key, index) =>
  [...new Set(SHAPES.map((shape) => shape.colors[index]).filter(Boolean))].map((label) => ({
    path: `decor.${key}`,
    label,
    type: "color",
    when: (s) => shapeColors(s)[index] === label,
  })));

const ALIGN = [["left", "Left"], ["center", "Centre"], ["right", "Right"]];

// Background, texture and frame controls are the same in both modes.
const FILL_CONTROLS = [
  { path: "background.type", label: "Fill", type: "select", options: [["solid", "Solid"], ["linear", "Linear gradient"], ["radial", "Radial gradient"]] },
  { path: "background.color1", label: "Colour 1", type: "color" },
  { path: "background.color2", label: "Colour 2", type: "color", when: (s) => s.background.type !== "solid" },
  { path: "background.color3", label: "Colour 3", type: "optionalColor", when: (s) => s.background.type !== "solid" },
  { path: "background.angle", label: "Angle", type: "range", min: 0, max: 360, step: 5, when: (s) => s.background.type === "linear" },
];

const TEXTURE_CONTROLS = [
  { heading: "Texture" },
  { path: "texture.type", label: "Texture", type: "select", options: [["none", "None"], ["grain", "Paper grain"], ["page", "Book page"], ["dots", "Dots"], ["lines", "Ruled lines"], ["grid", "Grid"], ["gingham", "Gingham"]] },
  { path: "texture.opacity", label: "Strength", type: "range", min: 0.02, max: 0.6, step: 0.01, when: (s) => s.texture.type !== "none" },
  { path: "texture.color", label: "Colour", type: "color", when: (s) => !["none", "grain"].includes(s.texture.type) },
];

const FRAME_CONTROLS = [
  { path: "frame.type", label: "Frame", type: "select", options: [["none", "None"], ["line", "Line"], ["double", "Double line"], ["corners", "Corners"], ["card", "Card"]] },
  { path: "frame.inset", label: "Inset", type: "range", min: 0, max: 240, step: 2, when: (s) => s.frame.type !== "none" },
  { path: "frame.color", label: "Colour", type: "color", when: (s) => !["none", "card"].includes(s.frame.type) },
  { path: "frame.width", label: "Thickness", type: "range", min: 0.5, max: 24, step: 0.5, when: (s) => !["none", "card"].includes(s.frame.type) },
  { path: "frame.cardColor", label: "Card colour", type: "color", when: (s) => s.frame.type === "card" },
  { path: "frame.cardOpacity", label: "Card opacity", type: "range", min: 0.1, max: 1, step: 0.01, when: (s) => s.frame.type === "card" },
  { path: "frame.radius", label: "Corner radius", type: "range", min: 0, max: 120, step: 1, when: (s) => s.frame.type === "card" },
  { path: "frame.cardShadow", label: "Shadow", type: "range", min: 0, max: 0.6, step: 0.01, when: (s) => s.frame.type === "card" },
];

export const CONTROL_GROUPS = [
  {
    title: "Quote text",
    controls: [
      ...fontControls("quote"),
      { path: "quote.color", label: "Colour", type: "color" },
      { path: "quote.size", label: "Largest size", type: "range", min: 30, max: 240, step: 1 },
      { path: "quote.lineHeight", label: "Line height", type: "range", min: 0.9, max: 1.9, step: 0.01 },
      { path: "quote.letterSpacing", label: "Letter spacing", type: "range", min: -0.05, max: 0.3, step: 0.005 },
      { path: "quote.uppercase", label: "Capitals", type: "toggle" },
      { path: "quote.balance", label: "Even lines", type: "toggle" },
      {
        path: "quote.emphasis",
        label: "*Stars* style",
        type: "select",
        options: [["italic", "Italic"], ["bold", "Bold"], ["color", "Colour"]],
      },
      { path: "quote.emphasisColor", label: "*Stars* colour", type: "color", when: (s) => s.quote.emphasis === "color" },
      { path: "quote.band", label: "Highlight every line", type: "optionalColor", fallback: "#d8dd3f", toggleLabel: "Highlight every line" },
      { heading: "Text shadow" },
      { path: "quote.shadowBlur", label: "Blur", type: "range", min: 0, max: 80, step: 1 },
      { path: "quote.shadowY", label: "Offset", type: "range", min: -20, max: 40, step: 1 },
      { path: "quote.shadowColor", label: "Colour", type: "color", when: (s) => s.quote.shadowBlur > 0 || s.quote.shadowY !== 0 },
    ],
  },
  {
    title: "Author and source",
    open: false,
    controls: [
      { heading: "Author" },
      ...fontControls("author"),
      { path: "author.color", label: "Colour", type: "color" },
      { path: "author.size", label: "Size", type: "range", min: 14, max: 90, step: 1 },
      { path: "author.letterSpacing", label: "Letter spacing", type: "range", min: 0, max: 0.4, step: 0.01 },
      { path: "author.uppercase", label: "Capitals", type: "toggle" },
      { path: "author.dash", label: "Dash before", type: "toggle" },
      { path: "author.gap", label: "Gap above", type: "range", min: 0, max: 160, step: 2 },
      { path: "author.pin", label: "Keep at the bottom", type: "toggle" },
      { heading: "Source" },
      ...fontControls("source"),
      { path: "source.color", label: "Colour", type: "color" },
      { path: "source.size", label: "Size", type: "range", min: 14, max: 90, step: 1 },
      { heading: "Divider line" },
      { path: "rule.type", label: "Line", type: "select", options: [["none", "None"], ["short", "Short line"]] },
      { path: "rule.color", label: "Colour", type: "color", when: (s) => s.rule.type !== "none" },
      { path: "rule.width", label: "Length", type: "range", min: 20, max: 400, step: 5, when: (s) => s.rule.type !== "none" },
      { path: "rule.thickness", label: "Thickness", type: "range", min: 1, max: 12, step: 0.5, when: (s) => s.rule.type !== "none" },
    ],
  },
  {
    title: "Background",
    open: false,
    controls: [
      ...FILL_CONTROLS,
      ...TEXTURE_CONTROLS,
      { heading: "Shape" },
      { path: "decor.type", label: "Shape", type: "select", options: SHAPES.map((shape) => [shape.type, shape.name]) },
      ...shapeColorControls,
      { path: "decor.opacity", label: "Opacity", type: "range", min: 0.05, max: 1, step: 0.01, when: (s) => s.decor.type !== "none" },
    ],
  },
  {
    title: "Quote mark",
    open: false,
    controls: [
      { path: "mark.type", label: "Mark", type: "select", options: [["none", "None"], ["top", "Above the text"], ["inline", "Around the text"], ["bar", "Bar beside the text"]] },
      { path: "mark.font", label: "Font", type: "font", when: (s) => s.mark.type === "top" },
      { path: "mark.size", label: "Size", type: "range", min: 60, max: 500, step: 5, when: (s) => s.mark.type === "top" },
      { path: "mark.color", label: "Colour", type: "color", when: (s) => ["top", "bar"].includes(s.mark.type) },
      { path: "mark.opacity", label: "Opacity", type: "range", min: 0.05, max: 1, step: 0.01, when: (s) => ["top", "bar"].includes(s.mark.type) },
    ],
  },
  {
    title: "Frame",
    open: false,
    controls: [
      ...FRAME_CONTROLS,
    ],
  },
  {
    title: "Layout",
    open: false,
    controls: [
      { path: "layout.align", label: "Align", type: "select", options: ALIGN },
      { path: "layout.vAlign", label: "Position", type: "select", options: [["top", "Top"], ["center", "Middle"], ["bottom", "Bottom"]] },
      { path: "layout.margin", label: "Margin", type: "range", min: 20, max: 300, step: 2 },
      { path: "layout.textWidth", label: "Text width %", type: "range", min: 40, max: 100, step: 1 },
    ],
  },
];

// Fine-tune controls for carousel styles.
export const CAROUSEL_CONTROL_GROUPS = [
  {
    title: "Body text",
    controls: [
      ...fontControls("body"),
      { path: "body.color", label: "Colour", type: "color" },
      { path: "body.size", label: "Size", type: "range", min: 14, max: 64, step: 1 },
      { path: "body.lineHeight", label: "Line height", type: "range", min: 1, max: 2.4, step: 0.01 },
      { path: "body.letterSpacing", label: "Letter spacing", type: "range", min: -0.05, max: 0.2, step: 0.005 },
      { path: "body.paragraphGap", label: "Paragraph gap", type: "range", min: 0, max: 1.5, step: 0.01 },
    ],
  },
  {
    title: "Title and subtitle",
    open: false,
    controls: [
      { heading: "Title" },
      ...fontControls("title"),
      { path: "title.color", label: "Colour", type: "color" },
      { path: "title.size", label: "Size", type: "range", min: 24, max: 160, step: 1 },
      { path: "title.lineHeight", label: "Line height", type: "range", min: 0.9, max: 1.8, step: 0.01 },
      { path: "title.letterSpacing", label: "Letter spacing", type: "range", min: -0.05, max: 0.3, step: 0.005 },
      { path: "title.uppercase", label: "Capitals", type: "toggle" },
      { heading: "Subtitle" },
      ...fontControls("subtitle"),
      { path: "subtitle.color", label: "Colour", type: "color" },
      { path: "subtitle.size", label: "Size", type: "range", min: 12, max: 64, step: 1 },
      { path: "subtitle.lineHeight", label: "Line height", type: "range", min: 1, max: 2.4, step: 0.01 },
      { path: "subtitle.letterSpacing", label: "Letter spacing", type: "range", min: 0, max: 0.4, step: 0.01 },
      { path: "subtitle.uppercase", label: "Capitals", type: "toggle" },
      { path: "subtitle.gap", label: "Gap above", type: "range", min: 0, max: 80, step: 1 },
      { heading: "Spacing" },
      { path: "body.gap", label: "Gap below", type: "range", min: 0, max: 200, step: 2 },
    ],
  },
  {
    title: "Page numbers",
    open: false,
    controls: [
      { path: "pageNumber.position", label: "Position", type: "select", options: [["none", "None"], ...ALIGN] },
      { path: "pageNumber.font", label: "Font", type: "font", when: (s) => s.pageNumber.position !== "none" },
      { path: "pageNumber.color", label: "Colour", type: "color", when: (s) => s.pageNumber.position !== "none" },
      { path: "pageNumber.size", label: "Size", type: "range", min: 10, max: 48, step: 1, when: (s) => s.pageNumber.position !== "none" },
    ],
  },
  {
    title: "Background",
    open: false,
    controls: [...FILL_CONTROLS, ...TEXTURE_CONTROLS],
  },
  {
    title: "Frame",
    open: false,
    controls: FRAME_CONTROLS,
  },
  {
    title: "Layout",
    open: false,
    controls: [
      { path: "layout.align", label: "Align", type: "select", options: ALIGN },
      {
        path: "layout.vAlign",
        label: "Position",
        type: "select",
        options: [["top", "Top"], ["body", "Centre the body"], ["all", "Centre everything"]],
      },
      { path: "layout.marginX", label: "Side margins", type: "range", min: 20, max: 300, step: 2 },
      { path: "layout.marginTop", label: "Top margin", type: "range", min: 20, max: 300, step: 2 },
      { path: "layout.marginBottom", label: "Bottom margin", type: "range", min: 20, max: 300, step: 2 },
    ],
  },
];

// Fine-tune controls for post styles.
export const POST_CONTROL_GROUPS = [
  {
    title: "Post text",
    controls: [
      ...fontControls("body"),
      { path: "body.color", label: "Colour", type: "color" },
      { path: "body.size", label: "Largest size", type: "range", min: 20, max: 120, step: 1 },
      { path: "body.lineHeight", label: "Line height", type: "range", min: 1, max: 2, step: 0.01 },
      { path: "body.letterSpacing", label: "Letter spacing", type: "range", min: -0.05, max: 0.2, step: 0.005 },
    ],
  },
  {
    title: "Name and details",
    open: false,
    controls: [
      { heading: "Name" },
      { path: "profile.font", label: "Font", type: "font" },
      {
        path: "profile.weight",
        label: "Weight",
        type: "range",
        step: 10,
        when: (s) => hasWeights(s.profile.font),
        range: (s) => [fontInfo(s.profile.font).min, fontInfo(s.profile.font).max],
      },
      { path: "profile.color", label: "Colour", type: "color" },
      { path: "profile.size", label: "Size", type: "range", min: 18, max: 60, step: 1 },
      { heading: "Details" },
      { path: "muted", label: "Handle and icons", type: "color" },
      { path: "badge", label: "Verified badge", type: "color" },
      { heading: "Picture" },
      { path: "avatar.shape", label: "Shape", type: "select", options: [["circle", "Circle"], ["rounded", "Rounded square"]] },
      { path: "avatar.color", label: "Colour without picture", type: "color" },
    ],
  },
  {
    title: "Card",
    open: false,
    controls: [
      { path: "card.color", label: "Colour", type: "color" },
      { path: "card.radius", label: "Corner radius", type: "range", min: 0, max: 80, step: 1 },
      { path: "card.padding", label: "Padding", type: "range", min: 20, max: 120, step: 2 },
      { path: "card.shadow", label: "Shadow", type: "range", min: 0, max: 0.6, step: 0.01 },
      { path: "card.borderWidth", label: "Border", type: "range", min: 0, max: 8, step: 0.5 },
      { path: "card.border", label: "Border colour", type: "color", when: (s) => s.card.borderWidth > 0 },
      { path: "divider", label: "Divider colour", type: "color", when: (s) => ["short", "work"].includes(s.kind) },
      { heading: "Photo square", when: (s) => s.kind === "photo" },
      { path: "media.type", label: "Fill", type: "select", options: [["solid", "Solid"], ["linear", "Linear gradient"], ["radial", "Radial gradient"]], when: (s) => s.kind === "photo" },
      { path: "media.color1", label: "Colour 1", type: "color", when: (s) => s.kind === "photo" },
      { path: "media.color2", label: "Colour 2", type: "color", when: (s) => s.kind === "photo" && s.media.type !== "solid" },
      { path: "media.angle", label: "Angle", type: "range", min: 0, max: 360, step: 5, when: (s) => s.kind === "photo" && s.media.type === "linear" },
    ],
  },
  {
    title: "Background",
    open: false,
    controls: [...FILL_CONTROLS, ...TEXTURE_CONTROLS],
  },
  {
    title: "Layout",
    open: false,
    controls: [
      { path: "kind", label: "Post layout", type: "select", options: [["short", "Short post"], ["work", "Work post"], ["thread", "Thread post"], ["photo", "Photo post"]] },
      { path: "layout.margin", label: "Margin", type: "range", min: 20, max: 300, step: 2 },
    ],
  },
];

export function getPath(object, path) {
  return path.split(".").reduce((value, key) => value?.[key], object);
}

export function setPath(object, path, value) {
  const keys = path.split(".");
  const last = keys.pop();
  keys.reduce((target, key) => target[key], object)[last] = value;
}

function formatNumber(value, step) {
  const decimals = step < 0.01 ? 3 : step < 0.1 ? 2 : step < 1 ? 1 : 0;
  return Number(value).toFixed(decimals);
}

// Rounds to the number of decimals the step shows, so 0.1 + 0.2 does not become 0.30000000000000004.
function roundToStep(value, step) {
  return Number(formatNumber(value, step));
}

// A number box with small up and down buttons, shown beside a slider. Typed values are kept
// within min and max but not snapped to the step, so a margin with step 2 can still be 35.
// The arrow keys step the value; Shift steps ten times as far. Holding a button repeats.
function buildNumber(value, { min, max, step }, onChange) {
  const wrap = document.createElement("div");
  wrap.className = "control-number";
  const input = document.createElement("input");
  input.type = "text";
  input.inputMode = "decimal";
  input.spellcheck = false;
  input.autocomplete = "off";
  let current = Number(value);

  const show = (next) => {
    current = next;
    input.value = formatNumber(next, step);
  };
  const set = (next) => {
    const clamped = Math.min(max, Math.max(min, roundToStep(next, step)));
    const changed = clamped !== current;
    show(clamped);
    if (changed) onChange(clamped);
  };
  const nudge = (direction, times = 1) => set(current + direction * step * times);

  input.addEventListener("change", () => {
    const typed = Number(input.value.trim().replace(",", "."));
    if (input.value.trim() === "" || !Number.isFinite(typed)) show(current);
    else set(typed);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      nudge(event.key === "ArrowUp" ? 1 : -1, event.shiftKey ? 10 : 1);
    } else if (event.key === "Enter") {
      input.blur();
    } else if (event.key === "Escape") {
      show(current);
      input.blur();
    }
  });
  input.addEventListener("focus", () => input.select());

  const arrows = document.createElement("div");
  arrows.className = "control-steppers";
  for (const [direction, name, path] of [
    [1, "Increase", "M3 6.5 6 3.5 9 6.5"],
    [-1, "Decrease", "M3 4.5 6 7.5 9 4.5"],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.tabIndex = -1;
    button.setAttribute("aria-label", name);
    button.innerHTML = `<svg viewBox="0 0 12 11" aria-hidden="true"><path d="${path}"/></svg>`;
    let timer = null;
    const stop = () => {
      clearTimeout(timer);
      timer = null;
    };
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      // Stops the surrounding label from moving focus to the slider.
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      nudge(direction, event.shiftKey ? 10 : 1);
      const repeat = (delay) => {
        timer = setTimeout(() => {
          // The pane is rebuilt when a value changes which controls show.
          if (!button.isConnected) return stop();
          nudge(direction, event.shiftKey ? 10 : 1);
          repeat(Math.max(40, delay * 0.8));
        }, delay);
      };
      repeat(400);
    });
    button.addEventListener("pointerup", stop);
    button.addEventListener("pointercancel", stop);
    button.addEventListener("lostpointercapture", stop);
    // The label would otherwise pass the click on to the slider.
    button.addEventListener("click", (event) => event.preventDefault());
    arrows.append(button);
  }

  show(current);
  wrap.append(input, arrows);
  return { wrap, input, show };
}

function buildFontSelect(value) {
  const select = document.createElement("select");
  const groups = new Map();
  for (const font of FONTS) {
    if (!groups.has(font.group)) {
      const optgroup = document.createElement("optgroup");
      optgroup.label = font.group;
      groups.set(font.group, optgroup);
      select.append(optgroup);
    }
    groups.get(font.group).append(new Option(font.family, font.family));
  }
  select.value = value;
  return select;
}

function buildColor(value, onChange) {
  const wrap = document.createElement("div");
  wrap.className = "control-color";
  const swatch = document.createElement("input");
  swatch.type = "color";
  swatch.value = value || "#000000";
  const hex = document.createElement("input");
  hex.type = "text";
  hex.value = value;
  hex.spellcheck = false;
  hex.maxLength = 7;
  swatch.addEventListener("input", () => {
    hex.value = swatch.value;
    onChange(swatch.value);
  });
  hex.addEventListener("input", () => {
    if (/^#[0-9a-f]{6}$/i.test(hex.value)) {
      swatch.value = hex.value;
      onChange(hex.value.toLowerCase());
    }
  });
  wrap.append(swatch, hex);
  return { wrap, swatch, hex };
}

// Builds one control. Returns a row element, or null when it does not apply to this style.
function buildControl(control, style, onChange) {
  if (control.heading) {
    if (control.when && !control.when(style)) return null;
    const heading = document.createElement("div");
    heading.className = "subhead";
    heading.textContent = control.heading;
    return heading;
  }
  if (control.when && !control.when(style)) return null;

  const value = getPath(style, control.path);
  const row = document.createElement("label");
  row.className = "control";
  const label = document.createElement("span");
  label.textContent = control.label;
  row.append(label);
  const change = (next, structural = false) => onChange(control.path, next, structural);

  if (control.type === "range") {
    const [min, max] = control.range ? control.range(style) : [control.min, control.max];
    const wrap = document.createElement("div");
    wrap.className = "control-range";
    const range = document.createElement("input");
    range.type = "range";
    range.min = min;
    range.max = max;
    range.step = control.step;
    range.value = value;
    // Shadow and border values can change which controls show.
    const structural = control.path.startsWith("quote.shadow") || control.path === "card.borderWidth";
    const number = buildNumber(value, { min, max, step: control.step }, (next) => {
      range.value = next;
      change(next, structural);
    });
    range.addEventListener("input", () => {
      number.show(Number(range.value));
      change(Number(range.value), structural);
    });
    wrap.append(range, number.wrap);
    row.append(wrap);
  } else if (control.type === "toggle") {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!value;
    // A toggle can change which other controls show, such as the divider colour.
    box.addEventListener("change", () => change(box.checked, true));
    row.append(box);
  } else if (control.type === "select" || control.type === "font") {
    let select;
    if (control.type === "font") {
      select = buildFontSelect(value);
    } else {
      select = document.createElement("select");
      control.options.forEach(([key, text]) => select.append(new Option(text, key)));
      select.value = value;
    }
    select.addEventListener("change", () => change(select.value, true));
    row.append(select);
  } else if (control.type === "color") {
    row.append(buildColor(value, (next) => change(next)).wrap);
  } else if (control.type === "optionalColor") {
    const fallback = control.fallback ?? style.background.color2;
    const { wrap, swatch, hex } = buildColor(value || fallback, (next) => change(next));
    wrap.classList.add("optional");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = !!value;
    box.setAttribute("aria-label", control.toggleLabel ?? "Use a third colour");
    swatch.disabled = hex.disabled = !value;
    box.addEventListener("change", () => change(box.checked ? swatch.value : "", true));
    wrap.prepend(box);
    row.append(wrap);
  }
  row.dataset.path = control.path;
  return row;
}

// Fills the Fine-tune pane. Keeps open sections, scroll position and focus across rebuilds.
export function renderControls(container, style, onChange, groups = CONTROL_GROUPS) {
  const open = new Map(
    [...container.querySelectorAll("details")].map((d) => [d.dataset.title, d.open]),
  );
  const scroll = container.scrollTop;
  const focusPath = document.activeElement?.closest?.("[data-path]")?.dataset.path;
  const focusNumber = !!document.activeElement?.closest?.(".control-number");
  container.replaceChildren();

  for (const group of groups) {
    const details = document.createElement("details");
    details.className = "group";
    details.dataset.title = group.title;
    details.open = open.get(group.title) ?? group.open !== false;
    const summary = document.createElement("summary");
    summary.textContent = group.title;
    const body = document.createElement("div");
    body.className = "group-body";
    for (const control of group.controls) {
      const element = buildControl(control, style, onChange);
      if (element) body.append(element);
    }
    details.append(summary, body);
    container.append(details);
  }
  container.scrollTop = scroll;
  if (focusPath) {
    const row = container.querySelector(`[data-path="${focusPath}"]`);
    (focusNumber ? row?.querySelector(".control-number input") : row?.querySelector("select, input"))?.focus();
  }
}
