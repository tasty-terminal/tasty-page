import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { chromium } from "playwright-core";
import { browserPath } from "./lib/browser-test.mjs";
import { installPageLib } from "./contrast-page.mjs";
import { measureGallery } from "./contrast-gallery.mjs";
import { emptySiteTally, measurePointer, recordAlts, recordReading, walkFocus } from "./contrast-site.mjs";

let browser;
before(async () => { browser = await chromium.launch({ executablePath: browserPath() }); });
after(() => browser?.close());

async function fixture(t, html) {
  const tab = await browser.newPage();
  t.after(() => tab.close());
  await tab.setContent(html);
  await installPageLib(tab);
  return tab;
}

test("scan reads each computed gradient stop on the text's ground", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  const cases = [
    ["rgb(32 64 128)", "#204080"], ["rgba(0, 0, 0, 0.5)", "#808080"],
    ["hsl(120 100% 25%)", "#008000"], ["hwb(120 0% 50%)", "#008000"],
    ["oklch(0 0 0 / 0.25)", "#bfbfbf"], ["oklch(from #204080 l c h)", "#204080"],
    ["oklab(from #204080 l a b)", "#204080"], ["lab(from #204080 l a b)", "#204080"],
    ["lch(from #204080 l c h)", "#204080"],
    ["color(display-p3 1 0 0)", "#ff0000"],
  ];
  for (const space of ["srgb", "srgb-linear", "display-p3", "display-p3-linear", "a98-rgb", "prophoto-rgb", "rec2020", "xyz", "xyz-d50", "xyz-d65"]) {
    cases.push([`color(from #204080 ${space} ${space.startsWith("xyz") ? "x y z" : "r g b"})`, "#204080"]);
  }
  const result = await tab.evaluate((colors) => {
    for (const color of colors) {
      const p = document.createElement("p");
      p.textContent = color;
      p.style.backgroundImage = `linear-gradient(to right, oklch(1 0 0), 40%, ${color} 75% 100%)`;
      document.body.append(p);
      if (getComputedStyle(p).backgroundImage === "none") throw new Error(`Invalid gradient for ${color}`);
    }
    // A grade above 21 records the lowest ground for every sample.
    return window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
  }, cases.map(([color]) => color));
  assert.deepEqual(result.picture, []);
  assert.deepEqual(result.below.map((r) => [r.text, r.ground]), cases.map(([color, ground]) => [color.slice(0, 40), ground]));
});

test("scan reads a gradient of one stop as that color", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'><p style='background-image: linear-gradient(rgb(32 64 128))'>one</p></body>");
  const result = await tab.evaluate(() => {
    if (getComputedStyle(document.querySelector("p")).backgroundImage !== "linear-gradient(rgb(32, 64, 128))") throw new Error("Unexpected computed gradient");
    return window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
  });
  assert.deepEqual([result.picture, result.below.map((r) => r.ground)], [[], ["#204080"]]);
});

test("scan reads a none hue of a color without chroma as hue 0, and reports any other none", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  const cases = [
    ["color-mix(in oklch, white, black)", "#636363"], ["oklch(0.5 0 none)", "#636363"],
    ["color-mix(in lch, white, black)", "#777777"], ["lch(50 0 none / 0.5)", "#bbbbbb"],
    // Chromium computes these two to color(srgb 0.5 0.5 0.5), so they keep no none and do not reach the none path.
    ["color-mix(in hsl, white, black)", "#808080"], ["color-mix(in hwb, white, black)", "#808080"],
    ["oklch(0.5 0.1 none)", null], ["lch(50 10 none)", null], ["oklch(none 0 0)", null],
  ];
  const result = await tab.evaluate((colors) => colors.map((color) => {
    document.body.replaceChildren();
    const p = document.createElement("p");
    p.textContent = "sample";
    p.style.backgroundImage = `linear-gradient(${color})`;
    document.body.append(p);
    const computed = getComputedStyle(p).backgroundImage;
    if (computed === "none") throw new Error(`Invalid gradient for ${color}`);
    const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
    return [color, scan.picture.length ? null : scan.below.map((r) => r.ground)[0], computed];
  }), cases.map(([color]) => color));
  assert.deepEqual(result.map(([color, ground]) => [color, ground]), cases, JSON.stringify(result));
  // The fixture reaches the none path only if Chromium writes the none it reads.
  assert.match(result[0][2], /^linear-gradient\(oklch\([^)]* none\)\)$/);
  assert.match(result[2][2], /^linear-gradient\(lch\([^)]* none\)\)$/);
});

test("scan reads stops after a rectangular interpolation or a shape, and reports polar interpolation", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  const read = [
    "linear-gradient(in oklab, rgb(32 64 128), white)", "linear-gradient(to right in srgb-linear, rgb(32 64 128), white)",
    "radial-gradient(circle at 50% 50%, rgb(32 64 128), white)", "conic-gradient(from 90deg, rgb(32 64 128), white)",
  ];
  const polar = [
    "linear-gradient(in hsl, rgb(32 64 128), white)", "linear-gradient(in oklch longer hue, rgb(32 64 128), white)",
    "radial-gradient(circle in lch, rgb(32 64 128), white)", "conic-gradient(from 90deg in hwb, rgb(32 64 128), white)",
  ];
  const result = await tab.evaluate((images) => images.map((image) => {
    document.body.replaceChildren();
    const p = document.createElement("p");
    p.textContent = "sample";
    p.style.backgroundImage = image;
    document.body.append(p);
    if (getComputedStyle(p).backgroundImage === "none") throw new Error(`Invalid gradient ${image}`);
    const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
    return scan.picture.length ? "picture" : scan.below[0].ground;
  }), [...read, ...polar]);
  assert.deepEqual(result, [...read.map(() => "#204080"), ...polar.map(() => "picture")]);
});

test("measureMarks reads an opaque gradient above a multicolor ground", async (t) => {
  const tab = await fixture(t, `<p style="--tasty-specimen-annotation-border: #204080;
    outline: 1px dashed #204080; outline-offset: -1px;
    background-image: linear-gradient(oklch(from #204080 l c h), color(from #204080 display-p3 r g b)),
      linear-gradient(black, white)">mark</p>`);
  const r = await tab.evaluate(() => window.__contrast.measureMarks(document.body, () => false, () => "mark"));
  assert.deepEqual([r.marks, r.judged, r.picture, r.below[0]?.ground], [1, 1, 0, "#204080"]);
});

test("measureMarks lets an image through a gradient layer only where a stop is transparent", async (t) => {
  const tab = await fixture(t, "<body></body>");
  const result = await tab.evaluate((tops) => tops.map((top) => {
    document.body.innerHTML = `<p style="--tasty-specimen-annotation-border: rgb(148, 148, 148);
      outline: 1px dashed rgb(148, 148, 148); outline-offset: -1px;
      background-image: linear-gradient(${top}, oklch(1 0 0)), url(x.png)">mark</p>`;
    const r = window.__contrast.measureMarks(document.body, () => false, () => "mark");
    return [r.judged, r.picture];
  }), ["oklch(1 0 0)", "oklch(0 0 0 / 0)"]);
  assert.deepEqual(result, [[1, 0], [0, 1]]);
});

test("scan and measureMarks report an unreadable gradient stop with a missing component", async (t) => {
  const tab = await fixture(t, `<p style="--tasty-specimen-annotation-border: black;
    outline: 1px dashed black; outline-offset: -1px;
    background-image: linear-gradient(in srgb, red, color(srgb none 0 0))">sample</p>`);
  const result = await tab.evaluate(() => {
    const lib = window.__contrast;
    const scan = lib.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 4.5 } });
    const marks = lib.measureMarks(document.body, () => false, () => "mark");
    const row = { id: "sample", kind: "text", selector: "p", token: "ink", grade: 4.5, state: "rest" };
    const [measured] = lib.measureRows([row], [row], [], { ink: { mocha: "#000000" } }, "mocha");
    return [scan.picture.map((r) => r.text), scan.below, marks.picture, marks.judged, measured.results.map((r) => r.picture)];
  });
  assert.deepEqual(result, [["sample"], [], 1, 0, [true]]);
});

test("measureGallery counts the direct text of a details when its body opens", async (t) => {
  const tab = await fixture(t, `<main data-gallery-page style="color: #ccc; background: white">
    <details><summary>Title</summary>Body</details></main>`);
  const args = { rows: [], tokens: {}, grades: {}, partMap: {}, exemptIds: [], noGradeTokens: [], theme: "mocha" };
  const closed = await tab.evaluate(measureGallery, args);
  assert.deepEqual([closed.text, closed.below.map((r) => r.text)], [1, ["Title"]]);
  await tab.locator("details").evaluate((el) => { el.open = true; });
  const open = await tab.evaluate(measureGallery, args);
  assert.deepEqual([open.text, open.below.map((r) => r.text)], [2, ["Title", "Body"]]);
});

test("recordAlts skips direct children in a closed details body", async (t) => {
  const tab = await fixture(t, `<style>.on-hover { display: none } :hover > .on-hover { display: inline }</style>
    <details><span id="body">Body</span><summary id="first">Title</summary><summary id="later">Later</summary></details>
    <div>Host <span id="hover" class="on-hover">Target</span></div>`);
  const rules = { rows: [{ id: "pointer", state: "hover", selector: "#first:hover, #body:hover, #later:hover, #hover:hover" }] };
  const found = async () => {
    const tally = { altsFound: {} };
    await recordAlts(tab, tally, rules, "fixture/", () => 0);
    return Object.keys(tally.altsFound);
  };
  const all = ["pointer\n#first:hover", "pointer\n#body:hover", "pointer\n#later:hover", "pointer\n#hover:hover"];
  assert.deepEqual(await found(), ["pointer\n#first:hover", "pointer\n#hover:hover"]);
  await tab.locator("details").evaluate((el) => { el.open = true; });
  assert.deepEqual(await found(), all);
  await tab.addStyleTag({ content: "details::details-content { content-visibility: visible }" });
  await tab.locator("details").evaluate((el) => { el.open = false; });
  assert.deepEqual(await found(), all);
});

// A ground that is a picture only while the pointer is on the element or the element has focus: the stop has a missing
// component, so it cannot be read.
const UNREADABLE = "linear-gradient(color(srgb none 0 0), red)";

test("a hover and a press reading record a picture ground", async (t) => {
  // In quirks mode a bare :hover matches no button, so measureAimed would not see the pointer arrive.
  const tab = await fixture(t, `<!doctype html><style>button { background: white; color: black; font-size: 32px }
    #hover:hover, #press:active { background-image: ${UNREADABLE} }</style>
    <button id="hover">Hover</button> <button id="press">Press</button>`);
  const row = (id, state) => ({ id, kind: "text", selector: `#${id}:${state === "press" ? "active" : "hover"}`, token: "ink", grade: 4.5, state });
  const rules = { rows: [row("hover", "hover"), row("press", "press")], tokens: { ink: { mocha: "#000000" } } };
  const tally = emptySiteTally(rules);
  for (const r of rules.rows) {
    const reading = await measurePointer(tab, tally.rows[r.id], r, r.selector, rules, "mocha");
    assert.deepEqual([reading.reached, reading.measured, reading.picture], [true, true, true], r.id);
    recordReading(tally, r, reading, "fixture/", r.state, r.id === "press");
  }
  assert.deepEqual(tally.picture, [
    { at: "body > button", text: "hover", page: "fixture/", viewport: "hover" },
    { at: "body > button", text: "press", page: "fixture/", viewport: "press" },
  ]);
  assert.deepEqual(rules.rows.map((r) => tally.rows[r.id].measured), [1, 1]);
});

test("walkFocus records a picture ground under a focused element", async (t) => {
  const tab = await fixture(t, `<style>#ring { background: white; padding: 8px } #ring:focus-within { background-image: ${UNREADABLE} }
    #ring button:focus { outline: 2px solid black }</style>
    <div id="ring"><button id="focus">Focus</button></div>`);
  const rules = { rows: [{ id: "focus", kind: "edge", selector: "#focus", token: "ring", grade: 3, state: "focus" }], tokens: { ring: { mocha: "#000000" } } };
  const tally = emptySiteTally(rules);
  await walkFocus(tab, tally, rules, "mocha", "fixture/");
  assert.ok(tally.rows.focus.measured > 0);
  assert.deepEqual(tally.picture, Array.from({ length: tally.rows.focus.measured }, () => ({ at: "div > button", text: "focus", page: "fixture/", viewport: "focus" })));
});

test("recordAlts keeps a hidden first summary that its closed details shows on hover", async (t) => {
  const tab = await fixture(t, `<style>.on-hover { display: none } :hover > .on-hover { display: block }</style>
    <details style="padding: 8px"><summary id="first" class="on-hover">Title</summary><summary id="later" class="on-hover">Later</summary></details>`);
  const rules = { rows: [{ id: "pointer", state: "hover", selector: "#first:hover, #later:hover" }] };
  const tally = { altsFound: {} };
  await recordAlts(tab, tally, rules, "fixture/", () => 0);
  assert.deepEqual(Object.keys(tally.altsFound), ["pointer\n#first:hover"]);
});
