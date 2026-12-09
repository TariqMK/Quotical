// Checks underline and bold marks and the bold, italic and underline buttons' text changes.

import assert from "node:assert/strict";
import { test } from "node:test";

import { applyEmphasis, parseArticle, parseParagraphs } from "../quotical/web/js/text.js";

const parts = (paragraphs) => paragraphs.flatMap((p) => p.words.flatMap((w) => w.parts));
// Selects the first match of words in text and applies kind.
const apply = (text, words, kind, options) => {
  const start = text.indexOf(words);
  assert.notEqual(start, -1, `"${words}" is in "${text}"`);
  return applyEmphasis(text, start, start + words.length, kind, options);
};

test("two underscores underline words in article text and combine with bold and italic", () => {
  assert.deepEqual(parts(parseArticle("a __under *it*__ b")).map((p) => [p.text, p.look, p.u]), [
    ["a", "", false], ["under", "", true], ["it", "i", true], ["b", "", false],
  ]);
});

test("an unpaired double underscore stays as characters", () => {
  assert.deepEqual(parts(parseArticle("snake__case")).map((p) => [p.text, p.u]), [["snake__case", false]]);
});

test("a quote has *emphasis*, **bold** and __underline__", () => {
  assert.deepEqual(parts(parseParagraphs("the *em* **b** __u__")).map((p) => [p.text, p.look, p.em, p.u]), [
    ["the", "", false, false], ["em", "e", true, false], ["b", "b", false, false], ["u", "", false, true],
  ]);
});

test("a button wraps the selected words and selects the result", () => {
  const result = apply("the quick brown fox", "quick brown", "b");
  assert.equal(result.text, "the **quick brown** fox");
  assert.equal(result.text.slice(result.start, result.end), "**quick brown**");
});

test("pressing a button again on styled words removes the style", () => {
  const once = apply("the quick brown fox", "quick brown", "u");
  const twice = applyEmphasis(once.text, once.start, once.end, "u");
  assert.equal(twice.text, "the quick brown fox");
});

test("a style is added to a part of a styled stretch without breaking the marks", () => {
  const bold = apply("the quick brown fox", "quick brown", "b").text;
  const result = apply(bold, "brown", "i");
  assert.deepEqual(parts(parseArticle(result.text)).map((p) => [p.text, p.look]), [
    ["the", ""], ["quick", "b"], ["brown", "bi"], ["fox", ""],
  ]);
});

test("spaces at the edges of the selection stay outside the marks", () => {
  assert.equal(applyEmphasis("  spaced  ", 0, 10, "u").text, "  __spaced__  ");
});

test("marks close at each line end in a quote", () => {
  const result = apply("line one\nline two", "one\nline", "b", { scope: "line" });
  assert.equal(result.text, "line **one**\n**line** two");
  assert.deepEqual(parts(parseParagraphs(result.text)).map((p) => [p.text, p.look]), [
    ["line", ""], ["one", "b"], ["line", "b"], ["two", ""],
  ]);
});

test("highlights stay when a style is added", () => {
  const result = apply("a [yellow: key words] here", "words] here", "b");
  assert.deepEqual(parts(parseArticle(result.text)).map((p) => [p.text, p.look, p.hl]), [
    ["a", "", null], ["key", "", "#ffe14d"], ["words", "b", "#ffe14d"], ["here", "b", null],
  ]);
});

test("a selection with no words changes nothing", () => {
  assert.equal(applyEmphasis("a  b", 1, 3, "b"), null);
});

test("a selection past the end of the text is kept within it", () => {
  assert.equal(applyEmphasis("one two", 0, 99, "i").text, "*one two*");
});
