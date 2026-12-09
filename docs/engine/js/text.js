// Cleans pasted text and splits it into paragraphs of words, with *emphasis* and highlights marked.

const WRAPPING_QUOTES = [
  ['"', '"'],
  ["“", "”"],
  ["„", "”"],
  ["'", "'"],
  ["‘", "’"],
  ["«", "»"],
];

// Replaces straight quotes and typed dashes with the characters a typesetter would use.
export function smartenPunctuation(text) {
  return text
    .replace(/(^|[\s([{—–-])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s([{—–“-])'/g, "$1‘")
    .replace(/'/g, "’")
    .replace(/\s*---?\s*/g, " — ")
    .replace(/\.\.\./g, "…");
}

function stripWrappingQuotes(text) {
  for (const [open, close] of WRAPPING_QUOTES) {
    if (text.length > 2 && text.startsWith(open) && text.endsWith(close)) {
      const inner = text.slice(open.length, -close.length);
      if (!inner.includes(open) && !inner.includes(close)) return inner.trim();
    }
  }
  return text;
}

// Prepares pasted text for layout. The quote marks come from the style, so pasted ones go.
export function cleanQuote(raw) {
  const text = String(raw ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return smartenPunctuation(stripWrappingQuotes(text));
}

export function cleanLine(raw) {
  return smartenPunctuation(String(raw ?? "").replace(/\s+/g, " ").trim());
}

// The preset highlight colours. A mark is [yellow: these words] or [#7fd1ae: these words].
export const HIGHLIGHTS = {
  yellow: "#ffe14d",
  green: "#8fe388",
  blue: "#8fd0ff",
  pink: "#ff9ecb",
  orange: "#ffb35c",
  red: "#ff6b5e",
};
const HIGHLIGHT_NAMES = Object.keys(HIGHLIGHTS).join("|");
const MARK = new RegExp(
  `(\\[(${HIGHLIGHT_NAMES}|#[0-9a-f]{6})[^\\S\\n]*:[^\\S\\n]*)([^\\[\\]\\n]*[^\\[\\]\\s])([^\\S\\n]*\\])`,
  "gi",
);

// Removes the marks. Returns the plain text, the colour of each plain character (or null),
// and the plain position of each raw position. Text in brackets that is not a mark stays.
function decodeHighlights(text) {
  let plain = "";
  const colors = [];
  const toPlain = new Array(text.length + 1);
  let raw = 0;
  const skip = (until) => {
    for (; raw < until; raw += 1) toPlain[raw] = plain.length;
  };
  const copy = (until, color) => {
    for (; raw < until; raw += 1) {
      toPlain[raw] = plain.length;
      plain += text[raw];
      colors.push(color);
    }
  };
  for (const match of text.matchAll(MARK)) {
    copy(match.index, null);
    const name = match[2].toLowerCase();
    skip(match.index + match[1].length);
    copy(raw + match[3].length, HIGHLIGHTS[name] ?? name);
    skip(raw + match[4].length);
  }
  copy(text.length, null);
  toPlain[text.length] = plain.length;
  return { plain, colors, toPlain };
}

export function stripHighlights(text) {
  return decodeHighlights(text).plain;
}

// Writes marks around each run of one colour. Marks stop at line ends and around spaces at the
// edge of a run. The result also gives the raw range that covers the plain range start to end.
function encodeHighlights(plain, colors, start, end) {
  const nameOf = (color) => Object.keys(HIGHLIGHTS).find((name) => HIGHLIGHTS[name] === color) ?? color;
  let out = "";
  let open = null;
  let rawStart = 0;
  let rawEnd = 0;
  for (let i = 0; i <= plain.length; i += 1) {
    const char = plain[i];
    let next = i;
    while (next < plain.length && /[^\S\n]/.test(plain[next])) next += 1;
    const nextColor = next < plain.length && plain[next] !== "\n" ? colors[next] : null;
    if (open && nextColor !== open) {
      out += "]";
      open = null;
    }
    if (i === end) rawEnd = out.length;
    if (i === start) rawStart = out.length;
    if (i === plain.length) break;
    if (!open && next === i && colors[i] && char !== "\n") {
      open = colors[i];
      out += `[${nameOf(open)}: `;
    }
    out += char;
  }
  return { text: out, start: rawStart, end: rawEnd };
}

// Sets the highlight of the selected raw range. A null colour removes it. Returns the new text
// and the range to select, or null when the selection holds no words.
export function applyHighlight(text, rawStart, rawEnd, color) {
  const { plain, colors, toPlain } = decodeHighlights(text);
  let start = toPlain[rawStart];
  let end = toPlain[rawEnd];
  while (start < end && /\s/.test(plain[start])) start += 1;
  while (end > start && /\s/.test(plain[end - 1])) end -= 1;
  if (start >= end) return null;
  for (let i = start; i < end; i += 1) {
    // A mark cannot hold brackets, so those characters stay out of it.
    colors[i] = /[[\]]/.test(plain[i]) ? null : (HIGHLIGHTS[color] ?? color);
  }
  return encodeHighlights(plain, colors, start, end);
}

// Returns paragraphs as arrays of words, each with {text, em, look, u, hl} parts. em is true for
// a quote's *emphasis*, which the style draws as italic, bold or colour. look holds "e" for that
// emphasis and "b" for **bold**. u is true for __underlined__ words. hl is a highlight colour or
// null. A blank line sets paragraph.gap to true.
export function parseParagraphs(text) {
  const paragraphs = [];
  let gapBefore = false;
  for (const line of text.split("\n")) {
    if (!line.trim()) {
      gapBefore = true;
      continue;
    }
    const words = [];
    const { plain, colors } = decodeHighlights(line);
    const toggles = emphasisToggles(plain);
    let em = false;
    let bold = false;
    let underline = false;
    let hl = null;
    let wordText = "";
    let parts = [];
    const endPart = () => {
      if (wordText) {
        const look = (em ? "e" : "") + (bold ? "b" : "");
        parts.push({ text: wordText, em, look, u: underline, hl });
      }
      wordText = "";
    };
    const endWord = () => {
      endPart();
      if (parts.length) words.push({ parts, text: parts.map((p) => p.text).join("") });
      parts = [];
    };
    for (let i = 0; i < plain.length; i += 1) {
      const char = plain[i];
      const toggle = toggles.get(i);
      if (toggle) {
        endPart();
        if (toggle === "i") em = !em;
        else if (toggle === "b") bold = !bold;
        else underline = !underline;
        i += MARKERS[toggle].length - 1;
      } else if (/\s/.test(char)) {
        endWord();
      } else {
        if (colors[i] !== hl) {
          endPart();
          hl = colors[i];
        }
        wordText += char;
      }
    }
    endWord();
    if (words.length) {
      paragraphs.push({ words, gap: gapBefore && paragraphs.length > 0 });
      gapBefore = false;
    }
  }
  return paragraphs;
}

// Puts a highlight colour behind every word, as the style's "Highlight every line" does.
// Words with their own highlight keep their colour. An empty colour changes nothing.
export function highlightAll(paragraphs, color) {
  if (!color) return paragraphs;
  for (const paragraph of paragraphs) {
    for (const word of paragraph.words) {
      for (const part of word.parts) part.hl ??= color;
    }
  }
  return paragraphs;
}

// True when the text starts with a right-to-left letter (Arabic, Hebrew and similar).
export function isRtl(text) {
  const strong = text.match(/[A-Za-zÀ-ɏͰ-῿֐-ࣿיִ-ﻼ]/);
  return !!strong && /[֐-ࣿיִ-ﻼ]/.test(strong[0]);
}

// Builds a file name from the first words of the quote.
export function suggestFilename(quote, author) {
  const words = stripHighlights(cleanQuote(quote))
    .replace(/[*“”‘’]/g, "")
    .split(/\s+/)
    .slice(0, 6)
    .join("-")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}-]/gu, "");
  const by = cleanLine(author).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return [words || "quote", by].filter(Boolean).join("--").slice(0, 80);
}

// Article text for a carousel

// A line that holds only [slide] starts a new slide.
const SLIDE_BREAK = /^[^\S\n]*\[slide\][^\S\n]*$/im;
export const SLIDE_MARK = "[slide]";

// Prepares pasted article text. Unlike a quote, quote marks around the whole text stay.
export function cleanArticle(raw) {
  return smartenPunctuation(
    String(raw ?? "")
      .replace(/\r\n?/g, "\n")
      .replace(/[^\S\n]+/g, " ")
      .replace(/ ?\n ?/g, "\n")
      .trim(),
  );
}

// Splits cleaned article text at [slide] lines. Returns one text for each forced section.
export function splitSlides(text) {
  return text
    .split(new RegExp(SLIDE_BREAK.source, "gim"))
    .map((section) => section.trim());
}

// The text marks for each kind of emphasis: b for **bold**, i for *italic* (a quote's *emphasis*)
// and u for __underline__.
const MARKERS = { b: "**", i: "*", u: "__" };

// Finds where pairs of a two-character mark (** or __) start. A mark with no partner stays as
// literal characters. Returns the start positions in use and the one left unpaired, or -1.
function pairedDoubles(plain, char) {
  const doubles = [];
  for (let i = 0; i < plain.length - 1; i += 1) {
    if (plain[i] === char && plain[i + 1] === char) {
      doubles.push(i);
      i += 1;
    }
  }
  const unpaired = doubles.length % 2 ? doubles.pop() : -1;
  return { doubles, unpaired };
}

// Finds the characters that switch bold (**), italic (*) and underline (__) on and off. A mark
// with no partner stays as literal characters. Returns a Map from position to "b", "i" or "u".
function emphasisToggles(plain) {
  const toggles = new Map();
  const bold = pairedDoubles(plain, "*");
  bold.doubles.forEach((i) => toggles.set(i, "b"));
  pairedDoubles(plain, "_").doubles.forEach((i) => toggles.set(i, "u"));
  const singles = [];
  for (let i = 0; i < plain.length; i += 1) {
    if (toggles.get(i) === "b" || i === bold.unpaired) i += 1;
    else if (plain[i] === "*") singles.push(i);
  }
  if (singles.length % 2) singles.pop();
  singles.forEach((i) => toggles.set(i, "i"));
  return toggles;
}

// The stretches of text that emphasis marks pair within: one line of a quote, or one block of
// an article (lines up to a blank line). Returns [start, end] ranges.
function emphasisScopes(plain, scope) {
  const separator = scope === "line" ? /\n/g : /\n[^\S\n]*\n\s*/g;
  const ranges = [];
  let start = 0;
  for (const match of plain.matchAll(separator)) {
    ranges.push([start, match.index]);
    start = match.index + match[0].length;
  }
  ranges.push([start, plain.length]);
  return ranges;
}

// Turns bold, italic or underline on for the selected raw range, or off when every selected
// word already has it. kind is "b", "i" or "u". scope is "line" for a quote, where marks pair
// within one line, or "block" for article text. Highlights are kept. Returns the new text and
// the range to select, or null when the selection holds no words.
export function applyEmphasis(text, rawStart, rawEnd, kind, { scope = "block" } = {}) {
  const decoded = decodeHighlights(text);
  const source = decoded.plain;

  // Take the marks out, noting the emphasis and colour of each character that stays.
  let plain = "";
  const colors = [];
  const looks = [];
  const toPlain = new Array(source.length + 1);
  const toggleAt = new Map();
  for (const [from, to] of emphasisScopes(source, scope)) {
    for (const [i, kind] of emphasisToggles(source.slice(from, to))) toggleAt.set(from + i, kind);
  }
  // Marks pair up within each scope, so every kind is off again where a scope ends.
  const on = { b: false, i: false, u: false };
  for (let i = 0; i < source.length; i += 1) {
    toPlain[i] = plain.length;
    const toggle = toggleAt.get(i);
    if (toggle) {
      on[toggle] = !on[toggle];
      for (let k = 1; k < MARKERS[toggle].length; k += 1) toPlain[i + k] = plain.length;
      i += MARKERS[toggle].length - 1;
      continue;
    }
    plain += source[i];
    colors.push(decoded.colors[i]);
    looks.push({ ...on });
  }
  toPlain[source.length] = plain.length;

  const clamp = (n) => Math.min(text.length, Math.max(0, n));
  let start = toPlain[decoded.toPlain[clamp(rawStart)]];
  let end = toPlain[decoded.toPlain[clamp(rawEnd)]];
  while (start < end && /\s/.test(plain[start])) start += 1;
  while (end > start && /\s/.test(plain[end - 1])) end -= 1;
  if (start >= end) return null;

  const words = [];
  for (let i = start; i < end; i += 1) if (!/\s/.test(plain[i])) words.push(i);
  const turnOn = !words.every((i) => looks[i][kind]);
  for (let i = start; i < end; i += 1) looks[i][kind] = turnOn;

  // Write the marks back. They open just before the first character that needs them and close
  // straight after the last one, before any spaces, and every mark closes at a line end.
  const ORDER = ["u", "b", "i"];
  let out = "";
  const outColors = [];
  const open = { b: false, i: false, u: false };
  let lastEnd = 0;
  let lastColor = null;
  let rawSelStart = 0;
  let rawSelEnd = null;
  const closeAt = (want) => {
    const closers = [...ORDER].reverse().filter((k) => open[k] && !want[k]);
    if (!closers.length) return;
    const marks = closers.map((k) => MARKERS[k]).join("");
    out = out.slice(0, lastEnd) + marks + out.slice(lastEnd);
    outColors.splice(lastEnd, 0, ...Array(marks.length).fill(lastColor));
    if (rawSelEnd !== null && rawSelEnd === lastEnd) rawSelEnd += marks.length;
    lastEnd += marks.length;
    closers.forEach((k) => (open[k] = false));
  };
  const none = { b: false, i: false, u: false };
  for (let i = 0; i <= plain.length; i += 1) {
    const char = plain[i];
    if (i === plain.length || char === "\n") {
      closeAt(none);
      if (i === plain.length) break;
      out += char;
      outColors.push(colors[i]);
    } else if (/\s/.test(char)) {
      out += char;
      outColors.push(colors[i]);
    } else {
      closeAt(looks[i]);
      if (i === start) rawSelStart = out.length;
      for (const k of ORDER) {
        if (looks[i][k] && !open[k]) {
          out += MARKERS[k];
          outColors.push(...Array(MARKERS[k].length).fill(colors[i]));
          open[k] = true;
        }
      }
      out += char;
      outColors.push(colors[i]);
      lastEnd = out.length;
      lastColor = colors[i];
      if (i === end - 1) rawSelEnd = out.length;
    }
  }
  return encodeHighlights(out, outColors, rawSelStart, rawSelEnd);
}

// Returns paragraphs of words, each word with {text, look, u, hl} parts. look is "", "b", "i" or
// "bi", and u is true for __underlined__ words. A blank line starts a new block and sets gap.
// Inside a block, single line breaks join into one paragraph, unless keepLineBreaks is true: then each line is its own paragraph with
// the same block number, so a stanza stays together.
export function parseArticle(text, { keepLineBreaks = false } = {}) {
  const paragraphs = [];
  const blocks = text.split(/\n[^\S\n]*\n\s*/).map((b) => b.trim()).filter(Boolean);
  blocks.forEach((rawBlock, block) => {
    const joined = keepLineBreaks ? rawBlock : rawBlock.replace(/\n/g, " ");
    const { plain, colors } = decodeHighlights(joined);
    const toggles = emphasisToggles(plain);
    let bold = false;
    let italic = false;
    let underline = false;
    let hl = null;
    let words = [];
    let parts = [];
    let wordText = "";
    const look = () => (bold ? "b" : "") + (italic ? "i" : "");
    const endPart = () => {
      if (wordText) parts.push({ text: wordText, look: look(), u: underline, hl });
      wordText = "";
    };
    const endWord = () => {
      endPart();
      if (parts.length) words.push({ parts, text: parts.map((p) => p.text).join("") });
      parts = [];
    };
    const endParagraph = () => {
      endWord();
      if (words.length) {
        const first = !paragraphs.some((p) => p.block === block);
        paragraphs.push({ words, block, gap: first && paragraphs.length > 0 });
      }
      words = [];
    };
    for (let i = 0; i < plain.length; i += 1) {
      const char = plain[i];
      const toggle = toggles.get(i);
      if (toggle) {
        endPart();
        if (toggle === "b") bold = !bold;
        else if (toggle === "i") italic = !italic;
        else underline = !underline;
        i += MARKERS[toggle].length - 1;
      } else if (char === "\n") {
        endParagraph();
      } else if (/\s/.test(char)) {
        endWord();
      } else {
        if (colors[i] !== hl) {
          endPart();
          hl = colors[i];
        }
        wordText += char;
      }
    }
    endParagraph();
  });
  return paragraphs;
}
