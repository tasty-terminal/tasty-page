import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launchBrowser } from "./lib/browser-launch.mjs";
import { browserPath } from "./lib/browser-test.mjs";
import { installPageLib } from "./contrast-page.mjs";
import { measureGallery } from "./contrast-gallery.mjs";
import { emptySiteTally, measurePointer, measureRest, measureToc, recordAlts, recordReading, walkFocus } from "./contrast-site.mjs";

let browser;
before(async () => { browser = await launchBrowser({ executablePath: browserPath() }); });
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
    // The white end makes the gradient interpolate in oklab, premultiplied: near a translucent stop it paints a darker
    // color than the stop over white.
    ["rgb(32 64 128)", "#204080"], ["rgba(0, 0, 0, 0.5)", "#7a7a7a"],
    ["hsl(120 100% 25%)", "#008000"], ["hwb(120 0% 50%)", "#008000"],
    ["oklch(0 0 0 / 0.25)", "#bbbbbb"], ["oklch(from #204080 l c h)", "#204080"],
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

test("scan reads a gradient after its direction, shape or interpolation method", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  // Each shape reads as the linear gradient of the same stops and method.
  const pairs = [
    ["linear-gradient(in oklab, rgb(32 64 128), white)", "linear-gradient(to right in oklab, rgb(32 64 128), white)"],
    ["linear-gradient(to right in srgb-linear, rgb(32 64 128), white)", "linear-gradient(in srgb-linear, rgb(32 64 128), white)"],
    ["radial-gradient(circle at 50% 50%, rgb(32 64 128), white)", "linear-gradient(rgb(32 64 128), white)"],
    ["conic-gradient(from 90deg, rgb(32 64 128), white)", "linear-gradient(rgb(32 64 128), white)"],
    ["linear-gradient(in hsl, rgb(32 64 128), rgb(200 180 40))", "linear-gradient(to right in hsl shorter hue, rgb(32 64 128), rgb(200 180 40))"],
    ["linear-gradient(in oklch longer hue, rgb(32 64 128), rgb(200 180 40))", "linear-gradient(to right in oklch longer hue, rgb(32 64 128), rgb(200 180 40))"],
    ["radial-gradient(circle in lch, rgb(32 64 128), rgb(200 180 40))", "linear-gradient(in lch, rgb(32 64 128), rgb(200 180 40))"],
    ["conic-gradient(from 90deg in hwb, rgb(32 64 128), rgb(200 180 40))", "linear-gradient(in hwb, rgb(32 64 128), rgb(200 180 40))"],
  ];
  const result = await tab.evaluate((images) => images.map((image) => {
    document.body.replaceChildren();
    const p = document.createElement("p");
    p.textContent = "sample";
    p.style.backgroundImage = image;
    document.body.append(p);
    if (getComputedStyle(p).backgroundImage === "none") throw new Error(`Invalid gradient ${image}`);
    const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
    return scan.picture.length ? "picture" : `${scan.below[0].ground} ${scan.below[0].ratio}`;
  }), pairs.flat());
  const got = pairs.map((_, i) => [result[2 * i], result[2 * i + 1]]);
  assert.deepEqual(got.map(([a]) => a === "picture"), pairs.map(() => false), JSON.stringify(got));
  assert.deepEqual(got.map(([a]) => a), got.map(([, b]) => b));
});

// The lowest ratio of ink on what a gradient paints along a 1000px strip, read from a screenshot over a background
// color, white unless color names another.
async function paintedLowest(tab, image, ink, color = "white") {
  await tab.evaluate(({ img, color }) => {
    const strip = document.createElement("div");
    strip.id = "strip";
    strip.style.cssText = "width: 1000px; height: 4px";
    strip.style.backgroundColor = color;
    strip.style.backgroundImage = img;
    document.body.append(strip);
  }, { img: image, color });
  const png = await tab.locator("#strip").screenshot();
  return tab.evaluate(async ({ b64, ink }) => {
    document.getElementById("strip").remove();
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d");
    ctx.drawImage(img, 0, 0);
    const px = ctx.getImageData(0, 1, img.width, 1).data;
    const lum = (c) => {
      const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
    };
    const li = lum(ink);
    let low = Infinity;
    for (let x = 0; x < img.width; x += 1) {
      const l = lum([px[4 * x], px[4 * x + 1], px[4 * x + 2]]);
      low = Math.min(low, (Math.max(l, li) + 0.05) / (Math.min(l, li) + 0.05));
    }
    return low;
  }, { b64: png.toString("base64"), ink });
}

test("scan reads the colors a gradient paints between two stops", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black; margin: 0'></body>");
  // [image, whether the lowest ratio is below 4.5]. Every stop here is above 4.5 on black; the colors between them
  // need not be.
  const cases = [
    // sRGB, the default for legacy stops: stops 5.07 and 6.92, painted (149, 71, 37) 3.21.
    ["linear-gradient(to right, rgb(249 1 48), rgb(7 172 22))", true],
    // Stops 5.25 and 5.24, middle #804a00 2.89.
    ["linear-gradient(to right, red, rgb(0 148 0))", true],
    ["linear-gradient(to right in srgb, color(srgb 0.976 0.004 0.188), rgb(7 172 22))", true],
    ["linear-gradient(to right in display-p3, rgb(249 1 48), rgb(7 172 22))", true],
    // A stop that is not legacy makes the default oklab.
    ["linear-gradient(to right, color(srgb 0.976 0.004 0.188), rgb(7 172 22))", false],
    // A polar space turns the hue through colors neither stop holds.
    ["linear-gradient(to right in hsl longer hue, red, rgb(0 148 0))", true],
    ["linear-gradient(to right in oklch longer hue, red, rgb(0 148 0))", false],
    ["linear-gradient(to right in hwb increasing hue, rgb(0 148 0), red)", true],
    ["linear-gradient(to right in lch decreasing hue, red, rgb(0 148 0))", false],
    ["linear-gradient(to right in oklch longer hue, rgb(0 148 0), rgb(0 148 0))", true],
    // A hint moves the colors along the box; translucent stops interpolate premultiplied.
    ["linear-gradient(to right, rgb(249 1 48), 20%, rgb(7 172 22))", true],
    ["linear-gradient(to right, rgb(249 1 48 / 0.7), rgb(7 172 22))", false],
    ["linear-gradient(to right in oklch, rgb(249 1 48), rgb(7 172 22 / 0.5))", false],
    ["linear-gradient(to right, oklch(1 0 0), rgba(0, 0, 0, 0.5))", false],
    // A hard edge, a stop at zero after a later one, and a hint on a stop paint nothing between the two.
    ["linear-gradient(to right, rgb(249 1 48) 50%, rgb(7 172 22) 50%)", false],
    ["linear-gradient(to right, rgb(249 1 48) 40%, rgb(7 172 22) 0)", false],
    ["linear-gradient(to right, rgb(249 1 48) 30%, 30%, rgb(7 172 22) 70%)", false],
    ["linear-gradient(to right, rgb(249 1 48) 30%, 70%, rgb(7 172 22) 70%)", false],
  ];
  // In oklch and lch, next to a stop of little chroma Chromium paints other colors than color-mix() mixes.
  const pictures = [
    "linear-gradient(to right in oklch, white, blue)", "linear-gradient(to right in lch, rgb(150 150 150), blue)",
    "linear-gradient(to right in oklch increasing hue, rgb(138 138 150), blue)", "linear-gradient(to right in oklch, oklch(0.7 0 30), blue)",
  ];
  const black = [0, 0, 0];
  const rows = [];
  for (const [image, low] of cases) {
    const scanned = await tab.evaluate((img) => {
      document.body.replaceChildren();
      const p = document.createElement("p");
      p.textContent = "sample";
      p.style.backgroundImage = img;
      document.body.append(p);
      if (getComputedStyle(p).backgroundImage === "none") throw new Error(`Invalid gradient ${img}`);
      // A grade above 21 records the lowest ground.
      const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
      if (scan.picture.length) return null;
      document.body.replaceChildren();
      return scan.below[0].ratio;
    }, image);
    rows.push({ image, low, scanned, painted: await paintedLowest(tab, image, black) });
  }
  const all = JSON.stringify(rows, null, 1);
  // The scan reads the way at steps, so it may sit a little above the lowest painted pixel, never well below it.
  assert.deepEqual(rows.filter((r) => !(r.scanned >= r.painted * 0.97 && r.scanned <= r.painted * 1.03)), [], all);
  assert.deepEqual(rows.filter((r) => (r.painted < 4.5) !== r.low), [], all);
  const reported = await tab.evaluate((images) => images.map((img) => {
    document.body.replaceChildren();
    const p = document.createElement("p");
    p.textContent = "sample";
    p.style.backgroundImage = img;
    document.body.append(p);
    return window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } }).picture.length;
  }), pictures);
  assert.deepEqual(reported, pictures.map(() => 1));
});

// Each background image is a layer of its own, painted over the ones after it and the background color: a translucent
// gradient darkens the gradient under it, and an opaque one that covers the box leaves nothing below it to read.
test("scan composites each background image over the layers under it", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black; margin: 0'></body>");
  // [background image, background color, whether the lowest ratio is below 4.5]
  const cases = [
    // Black at 0.3 to 0.4 over grays 160 to 150: each image over white alone reads above 7, the two together
    // paint rgb(90 90 90) at the right end, 3.04. The scan pairs every color of one layer with every color of the
    // other, so the darkest ends meet here to keep it level with the pixels.
    ["linear-gradient(to right, rgb(0 0 0 / 0.3), rgb(0 0 0 / 0.4)), linear-gradient(to left, rgb(150 150 150), rgb(160 160 160))", "white", true],
    // An opaque near-white gradient covers a translucent black one and a dark background color: read alone on the
    // dark color, the translucent one makes grounds near rgb(20 20 20).
    ["linear-gradient(to right, white, rgb(240 240 240)), linear-gradient(to right, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.3))", "rgb(20 20 20)", false],
  ];
  const black = [0, 0, 0];
  const rows = [];
  for (const [image, color, low] of cases) {
    const scanned = await tab.evaluate(({ img, color }) => {
      document.body.replaceChildren();
      const p = document.createElement("p");
      p.textContent = "sample";
      p.style.backgroundColor = color;
      p.style.backgroundImage = img;
      document.body.append(p);
      if (getComputedStyle(p).backgroundImage === "none") throw new Error(`Invalid gradient ${img}`);
      // A grade above 21 records the lowest ground.
      const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
      document.body.replaceChildren();
      return scan.picture.length ? null : scan.below[0].ratio;
    }, { img: image, color });
    rows.push({ image, color, low, scanned, painted: await paintedLowest(tab, image, black, color) });
  }
  const all = JSON.stringify(rows, null, 1);
  assert.deepEqual(rows.filter((r) => !(r.scanned >= r.painted * 0.97 && r.scanned <= r.painted * 1.03)), [], all);
  assert.deepEqual(rows.filter((r) => (r.scanned < 4.5) !== r.low || (r.painted < 4.5) !== r.low), [], all);
});

// Below an opaque gradient that covers the box nothing is read, so a picture under it is not reported. A ground past
// the limit is: two translucent gradients over an opaque one pair 4913 colors, a third pairs more than 8192.
test("scan stops at an opaque covering image and reports grounds past the limit", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  const translucent = (n) => `linear-gradient(to right, rgb(${n} 0 0 / 0.3), rgb(0 ${n} 255 / 0.6))`;
  const result = await tab.evaluate((images) => images.map((img) => {
    document.body.innerHTML = `<div style="background-image: url(x.png)"><p>sample</p></div>`;
    document.querySelector("p").style.backgroundImage = img;
    const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
    return [scan.picture.length, scan.below.length];
  }), [
    "linear-gradient(to right, white, rgb(240 240 240)), linear-gradient(to right, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.3))",
    "linear-gradient(to right, rgb(0 0 0 / 0.2), rgb(0 0 0 / 0.3)), linear-gradient(to right, white, rgb(240 240 240))",
    `${translucent(255)}, ${translucent(128)}, linear-gradient(to right, white, rgb(240 240 240))`,
    `${translucent(255)}, ${translucent(128)}, ${translucent(64)}, linear-gradient(to right, white, rgb(240 240 240))`,
  ]);
  assert.deepEqual(result, [[0, 1], [0, 1], [0, 1], [1, 0]]);
});

// A background image that does not cover the box (a size or a repeat other than the default) leaves the layers below
// it bare where it paints nothing, so text may stand on either. Here a 10px tile or a 4px band of white, translucent
// or opaque, lies over #666: most of the text is on #666, 3.66 against black. A mark across such a ground meets both.
test("scan and measureMarks read the ground beside an image that does not cover the box", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  const result = await tab.evaluate((images) => images.map((img) => {
    document.body.innerHTML = `<p style="--tasty-specimen-annotation-border: black; outline: 1px dashed black;
      outline-offset: -1px; background: ${img}, #666">sample</p>`;
    if (getComputedStyle(document.querySelector("p")).backgroundImage === "none") throw new Error(`Invalid background ${img}`);
    const lib = window.__contrast;
    // A grade above 21 records the lowest ground.
    const scan = lib.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
    const marks = lib.measureMarks(document.body, () => false, () => "mark");
    return [scan.picture.length, scan.below[0]?.ground, scan.below[0]?.ratio, marks.judged, marks.picture];
  }), [
    "linear-gradient(rgb(255 255 255 / 0.6), rgb(255 255 255 / 0.6)) 0 0 / 10px 10px no-repeat",
    "linear-gradient(white, white) 0 0 / 10px 10px no-repeat",
    "linear-gradient(white, white) 0 0 / 100% 4px repeat-x",
  ]);
  assert.deepEqual(result, result.map(() => [0, "#666666", 3.66, 0, 1]));
});

// A gradient as large as its positioning area and placed at its start paints all of it whatever its repeat, and the
// text stands in the content box whatever the clip, so nothing beside it is read: white over black reads white. Moved
// off its start by a length, it leaves a strip of black.
test("scan reads nothing beside a gradient that paints the whole text box", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  const result = await tab.evaluate((images) => images.map((img) => {
    document.body.innerHTML = `<p style="padding: 8px; background: ${img}, black">sample</p>`;
    if (getComputedStyle(document.querySelector("p")).backgroundImage === "none") throw new Error(`Invalid background ${img}`);
    // A grade above 21 records the lowest ground.
    const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
    return [scan.picture.length, scan.below[0]?.ground, scan.below[0]?.ratio];
  }), [
    "linear-gradient(white, white) no-repeat",
    "linear-gradient(white, white) padding-box",
    "linear-gradient(white, white) 0 0 / cover no-repeat",
    "linear-gradient(white, white) 0 0 / 100% 100% no-repeat",
    "linear-gradient(white, white) 10px 0 / 100% 100% no-repeat",
  ]);
  assert.deepEqual(result, [[0, "#ffffff", 21], [0, "#ffffff", 21], [0, "#ffffff", 21], [0, "#ffffff", 21], [0, "#000000", 1]]);
});

// Past the limit an opaque layer that leaves the text box partly bare keeps the ground a picture: beside it lie the
// grounds cut off below, which it does not paint over.
test("scan keeps a picture under an opaque layer that leaves the box partly bare past the limit", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  const translucent = (n) => `linear-gradient(to right, rgb(${n} 0 0 / 0.3), rgb(0 ${n} 255 / 0.6))`;
  const opaque = "linear-gradient(to right, white, rgb(240 240 240))";
  const result = await tab.evaluate((cases) => cases.map(([tile, below]) => {
    document.body.innerHTML = "<p>sample</p>";
    const p = document.querySelector("p");
    p.style.backgroundImage = [tile, ...below].join(", ");
    p.style.backgroundSize = ["10px 10px", ...below.map(() => "auto")].join(", ");
    p.style.backgroundRepeat = ["no-repeat", ...below.map(() => "repeat")].join(", ");
    if (getComputedStyle(p).backgroundImage === "none") throw new Error(`Invalid gradient ${tile}`);
    const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
    return [scan.picture.length, scan.below.length];
  }), [
    ["linear-gradient(white, white)", [translucent(255), translucent(128), translucent(64), opaque]],
  ]);
  assert.deepEqual(result, [[1, 0]]);
});

// ::after paints over ::before. Black at 0.5 under white at 0.25 reads rgb(160 160 160) (Chromium paints 159); the
// other way round it would be rgb(128 128 128).
test("scan composites a covering ::after over a covering ::before", async (t) => {
  const tab = await fixture(t, `<style>body { background: white; color: black; margin: 0 }
    .pair { position: relative; margin: 0; height: 20px }
    .pair::before, .pair::after { content: ""; position: absolute; inset: 0 }
    .pair::before { background: rgb(0 0 0 / 0.5) } .pair::after { background: rgb(255 255 255 / 0.25) }</style>
    <p class="pair">sample</p><div class="pair" id="bare"></div>`);
  const png = await tab.locator("#bare").screenshot();
  const painted = await tab.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const ctx = new OffscreenCanvas(img.width, img.height).getContext("2d");
    ctx.drawImage(img, 0, 0);
    return [...ctx.getImageData(1, 1, 1, 1).data.slice(0, 3)];
  }, png.toString("base64"));
  const ground = await tab.evaluate(() => {
    document.getElementById("bare").remove();
    // A grade above 21 records the lowest ground.
    return window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } }).below.map((r) => r.ground);
  });
  assert.ok(painted.every((v) => Math.abs(v - 160) <= 1), `painted ${painted}`);
  assert.deepEqual(ground, ["#a0a0a0"]);
});

// Text that a position or a negative margin puts outside a layer's clip box stands beside that layer, on what lies
// below: here the black of the padding beside white clipped to the content box, or the black of an ancestor beside a
// white box the text is moved out of. Text in the content box stands on the white. Each case names the grounds its
// texts read, and whether the walk stopped there; a case whose truth is white is one that reads as before.
const WHITE_IN_CONTENT = "linear-gradient(white, white) content-box, black";
const ON_BLACK = "black";
const ON_WHITE = "white";
const PLACED = [
  ["abs-in-padding", ON_BLACK, `<div style="position: relative; padding: 20px; background: ${WHITE_IN_CONTENT}"><span style="position: absolute; top: 2px; left: 2px">x</span></div>`],
  ["color-content-box", ON_BLACK, `<div style="background: black"><div style="position: relative; padding: 20px; background: white content-box"><span style="position: absolute; top: 2px; left: 2px">x</span></div></div>`],
  ["negative-margin", ON_BLACK, `<div style="padding: 20px; background: ${WHITE_IN_CONTENT}"><p style="margin: 0 0 0 -16px">x</p></div>`],
  ["color-out-of-box", ON_BLACK, `<div style="background: black; padding-bottom: 40px"><div style="height: 10px; background: white"><span style="position: relative; top: 20px">x</span></div></div>`],
  ["image-out-of-box", ON_BLACK, `<div style="background: black; padding-bottom: 40px"><div style="height: 10px; background-image: linear-gradient(white, white)"><span style="position: relative; top: 20px">x</span></div></div>`],
  ["overlay-out-of-box", ON_BLACK, `<style>.ov { position: relative; height: 10px } .ov::before { content: ""; position: absolute; inset: 0; background: white }</style><div style="background: black; padding-bottom: 40px"><div class="ov"><span style="position: relative; top: 20px; z-index: 1">x</span></div></div>`],
  ["no-repeat-out-of-box", ON_BLACK, `<div style="background: black; padding-bottom: 40px"><div style="height: 10px; border: 0 solid; background: linear-gradient(white, white) no-repeat"><span style="position: relative; top: 20px">x</span></div></div>`],
  ["no-repeat-origin-padding", ON_BLACK, `<div style="background: black"><div style="position: relative; border-left: 20px solid transparent; background: linear-gradient(white, white) no-repeat border-box; background-origin: padding-box; background-size: 100% 100%"><span style="position: absolute; left: -18px">x</span>&nbsp;</div></div>`],
  ["input-in-padding", ON_BLACK, `<div style="padding: 20px; background: ${WHITE_IN_CONTENT}"><input style="margin-left: -16px; border: 0; padding: 0; background: transparent; color: black" value="x"></div>`],
  ["overflowing-text", ON_BLACK, `<div style="background: black"><div style="width: 20px; background: white; white-space: nowrap">xxxxxxxxxx</div></div>`],
  ["overflow-hidden-in-padding", ON_BLACK, `<div style="background: black"><div style="width: 50px; padding: 10px; background: white content-box; overflow: hidden; white-space: nowrap">xxxxxxxxxxxxxxxxxxxxxxxxxxxx</div></div>`],
  ["ellipsis-child-block", ON_BLACK, `<div style="background: black"><div style="width: 80px; padding: 10px; background: white content-box; overflow: hidden; text-overflow: ellipsis"><p style="margin: 0 0 0 -8px">x</p></div></div>`],
  ["atom-past-clip", ON_BLACK, `<div style="background: black"><div style="width: 80px; padding: 20px; background: white content-box; white-space: nowrap; overflow: hidden; text-overflow: clip"><span style="display: inline-block; width: 70px"></span><span style="display: inline-block; width: 40px">XX</span></div></div>`],
  ["svg-overflow-visible", ON_BLACK, `<div style="background: black; padding: 20px"><div style="width: 24px; height: 28px; background: white; line-height: 0"><svg width="24" height="28" style="display: inline; vertical-align: top; overflow: visible"><text x="6" y="18">XXXXX</text></svg></div></div>`],
  ["scale-2-in-padding", ON_BLACK, `<div style="background: black; padding: 60px"><div style="transform: scale(2); transform-origin: 0 0; padding: 20px; background: white content-box; position: relative; width: 40px; height: 40px"><span style="position: absolute; top: 12px; left: 12px; font-size: 6px">x</span></div></div>`],
  ["content-box", ON_WHITE, `<div style="position: relative; padding: 20px; background: ${WHITE_IN_CONTENT}"><span>x</span></div>`],
  ["color-content-box-in", ON_WHITE, `<div style="background: black"><div style="padding: 20px; background: white content-box"><span>x</span></div></div>`],
  ["overflow-hidden-clips", ON_WHITE, `<div style="background: black"><div style="width: 20px; overflow: hidden; background: white; white-space: nowrap">xxxxxxxxxx</div></div>`],
  ["ellipsis", ON_WHITE, `<div style="background: black"><div style="width: 50px; padding: 10px; background: white content-box; overflow: hidden; white-space: nowrap; text-overflow: ellipsis">xxxxxxxxxxxxxxxxxxxxxxxxxxxx</div></div>`],
  ["small-line-height", ON_WHITE, `<div style="background: black"><div style="background: white content-box; padding: 10px; line-height: 12px; font-size: 16px">x<br>y</div></div>`],
  ["scale-half-padding", ON_WHITE, `<div style="transform: scale(0.5); transform-origin: 0 0; padding: 20px; background: ${WHITE_IN_CONTENT}"><span>x</span></div>`],
  ["scale-half-border", ON_WHITE, `<div style="background: black"><div style="transform: scale(0.5); transform-origin: 0 0; border: 8px solid black; background: white padding-box; width: 200px"><p style="margin: 0">x</p></div></div>`],
  ["rotated", ON_WHITE, `<div style="transform: rotate(90deg); padding: 20px; background: ${WHITE_IN_CONTENT}"><span>x</span></div>`],
  ["mirrored", ON_WHITE, `<div style="transform: scaleX(-1); padding: 20px; background: ${WHITE_IN_CONTENT}"><span>x</span></div>`],
  ["depth-half-padding", ON_WHITE, `<div style="perspective: 200px; perspective-origin: 0 0"><div style="transform: translateZ(-200px); transform-origin: 0 0; padding: 20px; width: 200px; background: ${WHITE_IN_CONTENT}"><span>x</span></div></div>`],
  ["depth-half-border", ON_WHITE, `<div style="background: black; perspective: 200px; perspective-origin: 0 0"><div style="transform: translateZ(-200px); transform-origin: 0 0; border: 8px solid black; width: 200px; background: white padding-box"><span>x</span></div></div>`],
  ["depth-translate-property", ON_WHITE, `<div style="perspective: 200px; perspective-origin: 0 0"><div style="translate: 0 0 -200px; transform-origin: 0 0; padding: 20px; width: 200px; background: ${WHITE_IN_CONTENT}"><span>x</span></div></div>`],
  ["depth-ancestor", ON_WHITE, `<div style="perspective: 100px; perspective-origin: 0 0"><div style="transform: translateZ(-100px); transform-origin: 0 0"><div style="padding: 20px; background: ${WHITE_IN_CONTENT}"><span>x</span></div></div></div>`],
  ["visually-hidden", ON_WHITE, `<div style="background: black"><div style="position: relative; padding: 20px; background: white content-box"><span style="position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0">hidden</span>v</div></div>`],
  ["clip-path-hidden", ON_WHITE, `<div style="position: relative; padding: 20px; background: ${WHITE_IN_CONTENT}"><span style="position: absolute; top: 2px; left: 2px; clip-path: inset(50%)">x</span><span>y</span></div>`],
  ["sup-in-mark", ON_WHITE, `<p style="background: black; line-height: 2"><mark style="background: white">a<sup style="color: transparent">2</sup></mark></p>`],
  ["atom-hidden-by-ellipsis", ON_WHITE, `<div style="background: black"><div style="width: 60px; padding: 10px; background: white content-box; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">aa <span style="display: inline-block">xxxxxxxxxxxx</span></div></div>`],
  ["atom-hidden-short-tail", ON_WHITE, `<div style="background: black"><div style="width: 60px; padding: 10px; background: white content-box; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">aaaaaaa<span style="display: inline-block">xx</span></div></div>`],
  ["atom-past-ellipsis", ON_WHITE, `<div style="background: black"><div style="width: 80px; padding: 20px; background: white content-box; white-space: nowrap; overflow: hidden; text-overflow: ellipsis"><span style="display: inline-block; width: 70px"></span><span style="display: inline-block; width: 40px">XX</span></div></div>`],
  ["svg-overflow-hidden", ON_WHITE, `<div style="background: black; padding: 20px"><div style="width: 24px; height: 28px; background: white; line-height: 0"><svg width="24" height="28" style="display: inline; vertical-align: top; overflow: hidden"><text x="6" y="18">XXXXX</text></svg></div></div>`],
  ["svg-overflow-clip", ON_WHITE, `<div style="background: black; padding: 20px"><div style="width: 24px; height: 28px; background: white; line-height: 0"><svg width="24" height="28" style="display: inline; vertical-align: top; overflow: clip"><text x="6" y="18">XXXXX</text></svg></div></div>`],
  ["scale-z-about-depth", ON_WHITE, `<div style="perspective: 200px; perspective-origin: 0 0"><div style="scale: 1 1 2; transform-origin: 0 0 200px; padding: 20px; width: 150px; background: ${WHITE_IN_CONTENT}"><span>x</span></div></div>`],
  ["fixed-height-16", ON_WHITE, `<div style="background: black"><div style="height: 16px; font: 16px Arial, sans-serif; line-height: normal; background: white">XX</div></div>`],
  ["fixed-height-17", ON_WHITE, `<div style="background: black"><div style="height: 17px; font: 16px Arial, sans-serif; line-height: normal; background: white">XX</div></div>`],
  ["vertical-inline", ON_WHITE, `<div style="writing-mode: vertical-rl; background: black; height: 90px"><span style="background: white content-box; padding: 20px 0">aaa bbb ccc ddd eee fff</span></div>`],
  ["vertical-inline-padding", ON_WHITE, `<div style="writing-mode: vertical-rl; background: black; height: 60px"><span style="background: white content-box; padding: 10px">xx xx xx xx xx</span></div>`],
  ["columns", ON_WHITE, `<div style="columns: 2; column-gap: 0; width: 200px; height: 100px; background: black"><div style="background: white content-box; padding-top: 30px">a<br>b<br>c<br>d<br>e<br>f<br>g<br>h</div></div>`],
];
test("scan reads the ground beside a layer whose clip box the text stands outside", async (t) => {
  const tab = await fixture(t, "<body style='background: white; color: black'></body>");
  const result = await tab.evaluate((cases) => cases.map(([name, , html]) => {
    document.body.innerHTML = html;
    // A grade above 21 records the lowest ground.
    const scan = window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } });
    return [name, scan.picture.length, [...new Set(scan.below.map((r) => r.ground))].join(" ")];
  }), PLACED);
  const want = PLACED.map(([name, truth]) => [name, 0, truth === ON_BLACK ? "#000000" : "#ffffff"]);
  assert.deepEqual(result, want, JSON.stringify(result.filter((r, i) => r[2] !== want[i][2])));
});

// The canvas the root's background paints holds text the root's box does not: text below the end of the page stands on
// it. When the root has no background the body's paints the canvas. A row reads the same place as the scan.
test("scan reads the canvas under text past the root's box, and a row reads the place of its text", async (t) => {
  const far = `<span style="position: absolute; top: 2000px">x</span>`;
  const grounds = [];
  for (const [html, body] of [["background: black", ""], ["", "background: black"]]) {
    const tab = await fixture(t, `<!doctype html><html style="${html}"><body style="margin: 0; color: #777; ${body}">${far}</body></html>`);
    // Grey reads 4.69 on black and 4.48 on white: a white ground left beside the canvas would be the lowest.
    grounds.push(await tab.evaluate(() => window.__contrast.scan(document.body, { exemptIds: [], noGradeInks: [], grades: { text: 22 } }).below.map((r) => r.ground)));
  }
  assert.deepEqual(grounds, [["#000000"], ["#000000"]]);
  const tab = await fixture(t, `<body style='background: white; color: black'>${PLACED[0][2].replace("<span ", "<span id='t' ")}</body>`);
  const row = await tab.evaluate(() => {
    const r = { id: "t", kind: "text", selector: "#t", token: "ink", grade: 22, state: "rest" };
    return window.__contrast.measureRows([r], [r], [], { ink: { mocha: "#000000" } }, "mocha")[0].results.map((x) => x.ground);
  });
  assert.deepEqual(row, ["#000000"]);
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
  assert.deepEqual(tally.picture, Array.from({ length: tally.rows.focus.measured }, () => ({ at: "div > button", text: "focus", page: "fixture/", viewport: "focus wide" })));
});

test("recordAlts keeps a hidden first summary that its closed details shows on hover", async (t) => {
  const tab = await fixture(t, `<style>.on-hover { display: none } :hover > .on-hover { display: block }</style>
    <details style="padding: 8px"><summary id="first" class="on-hover">Title</summary><summary id="later" class="on-hover">Later</summary></details>`);
  const rules = { rows: [{ id: "pointer", state: "hover", selector: "#first:hover, #later:hover" }] };
  const tally = { altsFound: {} };
  await recordAlts(tab, tally, rules, "fixture/", () => 0);
  assert.deepEqual(Object.keys(tally.altsFound), ["pointer\n#first:hover"]);
});

// A contents list as the guide layout draws it, marked by an observer with site.js's band, and a heading at top px.
const tocPage = (top) => `<style>body { margin: 0; background: #ffffff; color: #000000; font: 16px sans-serif }
    .toc { position: fixed; top: 0; right: 0; width: 200px }
    .toc a { display: block; color: #555555; border-left: 2px solid transparent; padding-left: 8px }
    .toc a[data-active] { color: #0033cc; border-left-color: #0033cc }</style>
  <nav class="toc"><a href="#a">First</a><a href="#b">Second</a></nav>
  <main style="width: 600px"><div style="height: ${top}px"></div><h2 id="a" style="margin: 0">First</h2><div style="height: 3000px"></div><h2 id="b">Second</h2><div style="height: 3000px"></div></main>
  <script>
    const links = [...document.querySelectorAll(".toc a")];
    const shown = new Set();
    new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? shown.add(e.target.id) : shown.delete(e.target.id)));
      const first = ["a", "b"].find((id) => shown.has(id));
      links.forEach((l) => l.toggleAttribute("data-active", l.getAttribute("href") === "#" + first));
    }, { rootMargin: "-72px 0px -70% 0px", threshold: 0 }).observe(document.getElementById("a"));
  </script>`;
const tocRules = {
  rows: [
    { id: "toc", kind: "text", selector: ".toc a", state: "rest", token: "muted", grade: 4.5 },
    { id: "toc-active", kind: "text", selector: ".toc a[data-active]", state: "selected", token: "accent", grade: 4.5 },
    { id: "toc-bar", kind: "edge", selector: ".toc a[data-active]", state: "selected", token: "accent", grade: 3 },
  ],
  family: new Set(["toc-active", "toc-bar"]),
  tokens: { muted: { mocha: "#555555" }, accent: { mocha: "#0033cc" } },
  noGrade: () => [], exemptIds: [], grades: { text: 4.5, display: 3, displayMinPx: 24, displayBoldMinPx: 18.66, nonText: 3 },
};

test("the current contents entry is left to measureToc, which scrolls a heading into the band wherever the page opens", async (t) => {
  const counts = (tally) => ["toc", "toc-active", "toc-bar"].map((id) => tally.rows[id].measured);
  // The first heading opens inside the band, so the page shows a current entry before anything scrolls.
  const inBand = await fixture(t, tocPage(150));
  await inBand.waitForSelector(".toc a[data-active]");
  const rest = emptySiteTally(tocRules);
  await measureRest(inBand, rest, tocRules, "mocha", "fixture/", "wide");
  assert.deepEqual(counts(rest), [2, 0, 0]);
  assert.equal(rest.passes["fixture/ [wide]"].rows, 2);
  assert.deepEqual([rest.rows.toc.mismatch, rest.rows.toc.below], [[], []], "the plain row keeps its exemption on the current entry's ink");
  // It opens past the band: no entry is current until measureToc scrolls the heading in.
  const past = await fixture(t, tocPage(400));
  assert.equal(await past.locator(".toc a[data-active]").count(), 0);
  for (const tab of [inBand, past]) {
    const tally = emptySiteTally(tocRules);
    await measureToc(tab, tally, tocRules, "mocha", "fixture/");
    assert.deepEqual(counts(tally), [0, 1, 1]);
    assert.deepEqual([tally.rows["toc-active"].inkHits, tally.rows["toc-bar"].inkHits], [1, 1]);
    assert.deepEqual(tally.passes["fixture/ [toc]"], { text: 0, glyph: 0, inputs: 0, rows: 2 });
    assert.deepEqual(tally.errors, []);
  }
});

test("measureFocus reads an inset ring on its element's own fill, and an outside ring and an input's border on the parent's", async (t) => {
  const tab = await fixture(t, `<style>body { margin: 0; background: #ffffff } button, input { background: #202020; color: #ffffff; margin: 8px }
    #inset:focus { outline: 2px solid #ffffff; outline-offset: -2px } #outside:focus { outline: 2px solid #ffffff; outline-offset: 2px }
    input { border: 2px solid #000000 } input:focus { outline: 2px solid #ffffff; outline-offset: -2px }</style>
    <button id="inset">Inset</button><button id="outside">Outside</button><input id="field" value="x">`);
  const row = { id: "focus", kind: "edge", selector: "button, input", token: "ring", grade: 3, state: "focus" };
  const read = (id) => tab.evaluate(({ id: x, row: r }) => {
    document.getElementById(x).focus();
    return window.__contrast.measureFocus(r, { ring: { mocha: "#ffffff" } }, "mocha");
  }, { id, row });
  const pick = ({ got, ground, below }) => ({ got, ground, below });
  assert.deepEqual(pick(await read("inset")), { got: "#ffffff", ground: "#202020", below: false });
  assert.deepEqual(pick(await read("outside")), { got: "#ffffff", ground: "#ffffff", below: true });
  assert.deepEqual(pick(await read("field")), { got: "#000000", ground: "#ffffff", below: false });
});

// The focus ring's clip (ringClip() in contrast-page.mjs). Each button carries its outline in its own style, so the
// reading does not hang on :focus-visible, and is focused before measureFocus reads it, without the scroll focus()
// would make: a clipping box scrolls a button outside it into view, as Tab does on a page.
const clipRow = { id: "focus", kind: "edge", selector: "button", token: "ring", grade: 3, state: "focus" };
const RESET = "body { margin: 8px; background: #ffffff } button { all: unset; display: block; box-sizing: border-box; background: #ffffff }";
const clipOf = (tab, id) => tab.evaluate(({ x, row }) => {
  document.getElementById(x).focus({ preventScroll: true });
  const r = window.__contrast.measureFocus(row, { ring: { mocha: "#000000" } }, "mocha");
  return r && "clipped" in r ? r.clipped : null;
}, { x: id, row: clipRow });

test("ringClip: a ring outside a button at its clip's corner is clipped, and one inside is not", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .box { overflow: hidden; width: 100px; height: 40px; display: flex; justify-content: flex-end; align-items: flex-end }
    button { width: 40px; height: 20px; outline: 2px solid #000000 } #out { outline-offset: 2px } #in { outline-offset: -2px }</style>
    <div class="box"><button id="out">a</button></div><div class="box"><button id="in">b</button></div>`);
  const out = await clipOf(tab, "out");
  assert.ok(out && out.lost > 0 && out.lost < out.band, JSON.stringify(out));
  assert.equal(out.by, "body > div.box");
  assert.equal(await clipOf(tab, "in"), null);
});

test("ringClip: a rounded clip takes the corner of an inside ring, until the button stands one radius clear of it", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .box { overflow: hidden; border: 1px solid #000000; border-radius: 8px; width: 100px; height: 40px;
    display: flex; justify-content: flex-end; align-items: flex-end } .room { padding-inline-end: 8px }
    button { width: 40px; height: 20px; outline: 2px solid #000000; outline-offset: -2px }</style>
    <div class="box"><button id="corner">a</button></div><div class="box room"><button id="clear">b</button></div>`);
  const corner = await clipOf(tab, "corner");
  assert.ok(corner && corner.lost > 0, JSON.stringify(corner));
  assert.equal(await clipOf(tab, "clear"), null);
});

test("ringClip: only the clips on the containing block chain cut an absolutely placed button", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .outer { position: relative; width: 200px; height: 100px } .mid { overflow: hidden; width: 50px; height: 50px }
    .held { position: relative } button { position: absolute; left: 100px; top: 10px; width: 40px; height: 20px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="outer"><div class="mid"><button id="free">a</button></div></div>
    <div class="outer"><div class="mid held"><button id="held">b</button></div></div>`);
  assert.equal(await clipOf(tab, "free"), null);
  const held = await clipOf(tab, "held");
  assert.ok(held && held.lost === held.band, JSON.stringify(held));
});

test("ringClip: overflow on one axis clips both as computed, and an inline element's overflow clips nothing", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .row { overflow-x: auto; width: 200px; height: 30px; display: flex; align-items: flex-end }
    span.cut { overflow: hidden } button { width: 40px; height: 20px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="row"><button id="row">a</button></div><p style="margin: 20px"><span class="cut"><button id="inline" style="display: inline-block">b</button></span></p>`);
  const row = await clipOf(tab, "row");
  assert.ok(row && row.lost > 0, JSON.stringify(row));
  assert.equal(await clipOf(tab, "inline"), null);
});

test("ringClip: lengths follow the scale of an ancestor along each axis", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .scaled { transform: scale(2, 1); transform-origin: 0 0; width: 50px }
    .box { overflow: hidden; width: 50px; height: 30px; display: flex; justify-content: flex-end }
    button { width: 20px; height: 10px; margin-top: 10px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="scaled"><div class="box"><button id="b">a</button></div></div>`);
  // Past the clip's right edge the ring reaches 4px of its own, 8 on screen, over 18 rows; the 4 columns nearest the edge
  // hold the band only in the 4 rows above and below the inner edge. Read unscaled, the same count would be 44.
  const b = await clipOf(tab, "b");
  assert.equal(b && b.lost, 4 * 18 + 4 * 4, JSON.stringify(b));
});

test("ringClip: a scrollbar is taken off a clip only where it takes room, and a box's fraction of a pixel is kept", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .scroll { overflow-y: scroll; width: 100px; height: 40px } .scroll > div { height: 80px }
    .wide { width: 100px; height: 20px; outline: 2px solid #000000; outline-offset: -2px }
    .frac { overflow: hidden; width: 100.4px; height: 30.6px; border: 1.4px solid #000000; display: flex; justify-content: flex-end; align-items: flex-end }
    #frac { width: 40px; height: 20px; outline: 2px solid #000000; outline-offset: -2px }</style>
    <div class="scroll" id="sc"><div><button id="under" class="wide">a</button></div></div><div class="frac"><button id="frac">b</button></div>`);
  const bar = await tab.evaluate(() => { const s = document.getElementById("sc"); return s.offsetWidth - s.clientWidth; });
  t.diagnostic(`scrollbar width ${bar}`);
  const under = await clipOf(tab, "under");
  // A button as wide as the box runs under the scrollbar when there is one, so its inside ring is covered there.
  if (bar >= 2) assert.ok(under && under.lost > 0, JSON.stringify(under));
  else assert.equal(under, null);
  assert.equal(await clipOf(tab, "frac"), null);
});

test("ringBand: the band computed for a ring matches the pixels Chromium paints", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .pad { padding: 20px; width: 100px; background: #ffffff }
    button { width: 60px; height: 24px; outline: 2px solid rgb(255, 0, 0); background: #ffffff }
    #r0o { outline-offset: 2px } #r0i { outline-offset: -2px } #r6 { border-radius: 6px; outline-offset: 2px }</style>
    <div class="pad"><button id="r0o">a</button></div><div class="pad"><button id="r0i">b</button></div><div class="pad"><button id="r6">c</button></div>`);
  for (const id of ["r0o", "r0i", "r6"]) {
    const box = await tab.evaluate((x) => { const r = document.getElementById(x).parentElement.getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; }, id);
    const png = (await tab.screenshot({ clip: box })).toString("base64");
    const res = await tab.evaluate(async ({ x, data, at }) => {
      const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
      const canvas = new OffscreenCanvas(img.width, img.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const px = ctx.getImageData(0, 0, img.width, img.height).data;
      const band = window.__contrast.ringBand(document.getElementById(x));
      if (band.unknown) return { unknown: band.unknown };
      const inside = (b, a, c) => window.__contrast.inRound(a, c, b);
      let ring = 0, extra = 0, missing = 0;
      for (let j = 0; j < img.height; j += 1) for (let i = 0; i < img.width; i += 1) {
        const k = (j * img.width + i) * 4;
        const red = px[k] >= 243 && px[k + 1] <= 12 && px[k + 2] <= 12;
        const white = px[k] >= 243 && px[k + 1] >= 243 && px[k + 2] >= 243;
        const cx = at.x + i + 0.5, cy = at.y + j + 0.5;
        const want = band.bands.some((b) => inside(b.outer, cx, cy)) && !band.bands.some((b) => inside(b.inner, cx, cy));
        if (red) ring += 1;
        if (red && !want) extra += 1;
        if (white && want) missing += 1;
      }
      return { ring, extra, missing };
    }, { x: id, data: png, at: box });
    assert.deepEqual([res.ring > 0, res.extra, res.missing], [true, 0, 0], `${id} ${JSON.stringify(res)}`);
  }
  // Shapes not checked against the paint are not known.
  const other = await tab.evaluate(() => {
    const b = document.getElementById("r6");
    b.style.borderRadius = "6px 2px";
    const odd = window.__contrast.ringBand(b).unknown;
    b.style.borderRadius = "6px";
    b.style.outlineOffset = "-2px";
    const inset = window.__contrast.ringBand(b).unknown;
    return [Boolean(odd), Boolean(inset)];
  });
  assert.deepEqual(other, [true, true]);
});

test("ringClip: an ancestor that may or may not hold an absolute button, and clips, leaves the clip not known", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .mid { overflow: hidden; width: 50px; height: 50px }
    button { position: absolute; left: 100px; top: 10px; width: 40px; height: 20px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="mid" style="will-change: transform"><button id="unsure">a</button></div><div class="mid"><button id="sure">b</button></div>`);
  const unsure = await clipOf(tab, "unsure");
  assert.ok(unsure && /holds/.test(unsure.unknown), JSON.stringify(unsure));
  assert.equal(await clipOf(tab, "sure"), null);
});

test("ringClip: a box-less wrapper that may hold an absolute button clips nothing, so the clip is known", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .outer { position: relative; width: 200px; height: 100px }
    .wrap { display: contents; will-change: transform; overflow: hidden }
    button { position: absolute; left: 40px; top: 20px; width: 40px; height: 20px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="outer"><div class="wrap"><button id="b">a</button></div></div>`);
  assert.equal(await clipOf(tab, "b"), null);
});

test("ringClip: a box-less wrapper's scale does not grow the ring of a button inside it", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .outer { position: relative; width: 200px; height: 100px; overflow: hidden }
    .wrap { display: contents; will-change: transform; overflow: hidden; scale: 2 }
    button { position: absolute; right: 6px; top: 20px; width: 40px; height: 20px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="outer"><div class="wrap"><button id="b">a</button></div></div>`);
  assert.equal(await clipOf(tab, "b"), null);
});

test("ringClip: a clip's percentage radius is used along each axis of its box", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .disc { overflow: hidden; width: 100px; height: 100px; border-radius: 50%;
    display: flex; justify-content: center; align-items: center }
    button { width: 24px; height: 24px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="disc"><button id="b">a</button></div>`);
  assert.equal(await clipOf(tab, "b"), null);
});

test("ringClip: a ring whose radius CSS cuts down to fit its box is not known", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .box { overflow: hidden; width: 100px; height: 40px; display: flex; justify-content: flex-end; align-items: center }
    button { width: 24px; height: 24px; border-radius: 999px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="box"><button id="pill">a</button></div>`);
  const pill = await clipOf(tab, "pill");
  assert.ok(pill && /cut down/.test(pill.unknown), JSON.stringify(pill));
});

test("ringClip: a radius of exactly half a side at a fractional place is not cut down", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .box { position: absolute; left: 0; top: 0; width: 80px; height: 80px; overflow: hidden }
    button { margin: 20px; width: 24px; height: 24px; border-radius: 12px; transform: translate(0.1px, 0.7px); outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="box"><button id="b">a</button></div>`);
  assert.equal(await clipOf(tab, "b"), null);
});

test("ringClip: a radius over half a side within the slack is taken at the size CSS uses", async (t) => {
  const tab = await fixture(t, `<style>${RESET} .box { position: absolute; top: 0; width: 80px; height: 80px; overflow: hidden }
    button { position: absolute; left: 2.5px; top: 2.5px; width: 24px; height: 24px; outline: 2px solid #000000; outline-offset: 2px }</style>
    <div class="box" style="left: 0"><button id="over" style="border-radius: 12.004px">a</button></div>
    <div class="box" style="left: 100px"><button id="half" style="border-radius: 12px">b</button></div>`);
  const over = await clipOf(tab, "over"), half = await clipOf(tab, "half");
  assert.ok(over && !over.unknown && half && half.lost > 0, JSON.stringify([over, half]));
  assert.deepEqual([over.lost, over.band], [half.lost, half.band]);
});
