import assert from "node:assert/strict";
import { test } from "node:test";
import { placeTooltip, tooltipCandidates, tooltipMaxWidth } from "../vendor/components/feedback/tooltip-place.js";

// A 1000 × 600 window, a 4px gap, a 100 × 40 bubble unless a case says otherwise.
const bounds = { width: 1000, height: 600 };
const size = { width: 100, height: 40 };
const offset = 4;
const at = (left, top, width = 20, height = 20) => ({ left, top, right: left + width, bottom: top + height });
const place = (anchor, extra = {}) => placeTooltip({ anchor, size, bounds, offset, ...extra });

test("only a top anchor has a second candidate", () => {
  assert.deepEqual(tooltipCandidates("top"), ["top", "bottom"]);
  for (const p of ["bottom", "left", "right"]) assert.deepEqual(tooltipCandidates(p), [p]);
});

test("each side places the bubble beside the anchor when it fits, centred on the cross axis", () => {
  const a = at(500, 300);
  assert.deepEqual(place(a, { placement: "top" }), { side: "top", x: 460, y: 256 });
  assert.deepEqual(place(a, { placement: "bottom" }), { side: "bottom", x: 460, y: 324 });
  assert.deepEqual(place(a, { placement: "left" }), { side: "left", x: 396, y: 290 });
  assert.deepEqual(place(a, { placement: "right" }), { side: "right", x: 524, y: 290 });
});

test("align end puts the bubble's end edge on the anchor's end edge", () => {
  const a = at(500, 300);
  assert.deepEqual(place(a, { placement: "bottom", align: "end" }), { side: "bottom", x: 420, y: 324 });
  assert.deepEqual(place(a, { placement: "top", align: "end" }), { side: "top", x: 420, y: 256 });
  assert.deepEqual(place(a, { placement: "right", align: "end" }), { side: "right", x: 524, y: 280 });
  assert.deepEqual(place(a, { placement: "left", align: "end" }), { side: "left", x: 396, y: 280 });
});

test("a top bubble that does not fit above opens below", () => {
  assert.deepEqual(place(at(500, 10), { placement: "top" }), { side: "bottom", x: 460, y: 34 });
});

test("the cross axis is clamped before the main axis is judged, so a corner anchor still flips", () => {
  // Top-left corner: centred, the bubble runs past the left edge on both candidates. Clamped first, bottom fits.
  assert.deepEqual(place(at(0, 0), { placement: "top" }), { side: "bottom", x: 0, y: 24 });
  // Bottom-right corner: top fits once x is clamped to the right edge.
  assert.deepEqual(place(at(980, 580), { placement: "top" }), { side: "top", x: 900, y: 536 });
});

test("the cross axis is clamped to the window edges, with no gap", () => {
  assert.deepEqual(place(at(990, 300), { placement: "bottom" }), { side: "bottom", x: 900, y: 324 });
  assert.deepEqual(place(at(500, 0, 20, 10), { placement: "right" }), { side: "right", x: 524, y: 0 });
  assert.deepEqual(place(at(500, 590, 20, 10), { placement: "left" }), { side: "left", x: 396, y: 560 });
});

test("other placements keep their side and clamp the main axis when they do not fit", () => {
  assert.deepEqual(place(at(500, 580), { placement: "bottom" }), { side: "bottom", x: 460, y: 560 });
  assert.deepEqual(place(at(50, 300), { placement: "left" }), { side: "left", x: 0, y: 290 });
  assert.deepEqual(place(at(950, 300), { placement: "right" }), { side: "right", x: 900, y: 290 });
});

test("when neither top nor bottom fits, top is used, clamped to the window", () => {
  const tall = { width: 100, height: 400 };
  const r = placeTooltip({ anchor: at(500, 250, 20, 100), size: tall, bounds, offset, placement: "top" });
  assert.deepEqual(r, { side: "top", x: 460, y: 0 });
});

test("an axis on which the bubble is larger than the window starts at 0", () => {
  const huge = { width: 1200, height: 700 };
  assert.deepEqual(placeTooltip({ anchor: at(500, 300), size: huge, bounds, offset, placement: "top" }), { side: "top", x: 0, y: 0 });
  assert.deepEqual(placeTooltip({ anchor: at(500, 300), size: huge, bounds, offset, placement: "right" }), { side: "right", x: 0, y: 0 });
});

test("the wrap width drops below the token width only when the room is narrower", () => {
  const a = at(500, 300);
  assert.equal(tooltipMaxWidth({ anchor: a, bounds, offset, placement: "top", tokenWidth: 240 }), null);
  assert.equal(tooltipMaxWidth({ anchor: a, bounds: { width: 200, height: 600 }, offset, placement: "bottom", tokenWidth: 240 }), 192);
  assert.equal(tooltipMaxWidth({ anchor: at(100, 300), bounds, offset, placement: "left", tokenWidth: 240 }), 96);
  assert.equal(tooltipMaxWidth({ anchor: at(900, 300), bounds, offset, placement: "right", tokenWidth: 240 }), 76);
  assert.equal(tooltipMaxWidth({ anchor: at(0, 300), bounds, offset, placement: "left", tokenWidth: 240 }), 0);
});
