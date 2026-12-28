import assert from "node:assert/strict";
import { test } from "node:test";
import { pairClips, summarize } from "./stage-clip.mjs";

const clip = (width, dx, dy = 0, at = {}) => ({
  width, page: "layouts", stage: 1, spec: "s", path: "0/1", tag: "div", cls: "", data: {}, dx, dy, cw: 100, ch: 20, kind: "box", nested: false, ...at,
});
const count = (width, page, stages) => ({ width, page, stages, clips: 0 });
const candOf = (...rows) => {
  const { pairs } = pairClips(rows);
  assert.equal(pairs.length, 1);
  return pairs[0].cand;
};

test("the same amount at both widths is same, within 1px", () => {
  assert.equal(candOf(clip(390, 40, 8), clip(1440, 40, 8)), "same");
  assert.equal(candOf(clip(390, 41, 7), clip(1440, 40, 8)), "same");
});

test("only at 390, or more there on either axis, is narrow", () => {
  assert.equal(candOf(clip(390, 40)), "narrow");
  assert.equal(candOf(clip(390, 42), clip(1440, 40)), "narrow");
  assert.equal(candOf(clip(390, 0, 30), clip(1440, 0, 10)), "narrow");
});

test("only at 1440, or more there, is wide", () => {
  assert.equal(candOf(clip(1440, 40)), "wide");
  assert.equal(candOf(clip(390, 40), clip(1440, 42)), "wide");
});

test("clips pair by page, stage and path", () => {
  const { pairs } = pairClips([clip(390, 5), clip(1440, 5, 0, { path: "0/2" }), clip(1440, 5, 0, { stage: 2 }), clip(1440, 5, 0, { page: "icons" })]);
  assert.deepEqual(pairs.map((p) => p.cand), ["narrow", "wide", "wide", "wide"]);
  assert.deepEqual([pairs[0].w390.dx, pairs[0].w1440], [5, null]);
});

test("nested is kept for each width", () => {
  const { pairs } = pairClips([clip(390, 152, 0, { nested: true }), clip(1440, 62, 0, { nested: false })]);
  assert.equal(pairs.length, 1);
  assert.deepEqual([pairs[0].w390.nested, pairs[0].w1440.nested], [true, false]);
});

const tinyThenEllipsis = [clip(390, 5, 0, { kind: "tiny" }), clip(1440, 40, 0, { kind: "ellipsis" })];

test("kind is kept for each width", () => {
  const { pairs } = pairClips(tinyThenEllipsis);
  assert.equal(pairs.length, 1);
  assert.deepEqual([pairs[0].w390.kind, pairs[0].w1440.kind, "kind" in pairs[0]], ["tiny", "ellipsis", false]);
});

// The summary's last two tables, as lines without their headings: the listed pairs, then the counts per stage.
const tables = (...rows) => {
  const blocks = summarize([count(390, "layouts", 1), count(1440, "layouts", 1), ...rows], false).split("\n\n");
  return blocks.slice(-2).map((block) => block.split("\n").slice(1));
};

test("the summary counts each width by its own kind", () => {
  const [listed, counted] = tables(...tinyThenEllipsis);
  assert.deepEqual(listed, []);
  assert.deepEqual(counted, ["layouts\t1\ts\ttiny\t1\t0", "layouts\t1\ts\tellipsis\t0\t1"]);
});

test("the summary lists a pair that is a box at either width", () => {
  const [listed, counted] = tables(clip(390, 40, 0, { kind: "ellipsis" }), clip(1440, 5), clip(390, 7, 0, { path: "0/2" }));
  assert.deepEqual(listed, [
    "layouts\t1\ts\t0/1\tellipsis/box\tno/no\t40/0\t5/0\tnarrow\tdiv",
    "layouts\t1\ts\t0/2\tbox/-\tno/-\t7/0\t-\tnarrow\tdiv",
  ]);
  assert.deepEqual(counted, ["layouts\t1\ts\tellipsis\t1\t0"]);
});

test("a page with another number of stages at the other width is reported", () => {
  const { pairs, stageCountMismatch } = pairClips([count(390, "icons", 3), count(390, "layouts", 4), count(1440, "icons", 3), count(1440, "layouts", 5)]);
  assert.deepEqual(pairs, []);
  assert.deepEqual(stageCountMismatch, [{ page: "layouts", w390: 4, w1440: 5 }]);
});
