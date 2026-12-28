/**
 * What the contrast check runs inside a page. pageLib is serialised into the page, so it reads nothing from this module.
 * Colors round per channel to 8 bits and a translucent layer composites source-over, as RULES.md says.
 */
export function pageLib() {
  const selectParts = (rows, parts) => parts === null ? rows : rows.filter((row) => parts.includes(row.part));
  const validateParts = (value, rows) => {
    if (value === null) return { parts: null };
    const invalidFormat = "expected a JSON array of part names";
    let parts;
    try {
      parts = JSON.parse(value);
    } catch {
      return { error: invalidFormat };
    }
    if (!Array.isArray(parts) || parts.some((part) => typeof part !== "string")) return { error: invalidFormat };
    if (parts.length === 0) return { error: "expected at least one part name" };
    const unknown = parts.filter((part) => !rows.some((row) => row.part === part));
    if (unknown.length > 0) return { error: `unknown parts ${JSON.stringify(unknown)}` };
    return { parts };
  };
  const expectedTheme = (el, theme) => {
    const scoped = el.closest("[data-theme]");
    if (scoped === null || scoped === el.ownerDocument.documentElement) return theme;
    return scoped.getAttribute("data-theme") === "latte" ? "latte" : "mocha";
  };

  const parse = (s) => {
    let m = /rgba?\(([^)]+)\)/.exec(s);
    if (m) { const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] === undefined ? 1 : p[3]]; }
    m = /color\(srgb ([^)]+)\)/.exec(s);
    if (m) { const q = m[1].split(/[ /]+/).filter(Boolean).map(Number); return [q[0] * 255, q[1] * 255, q[2] * 255, q[3] === undefined ? 1 : q[3]]; }
    m = /^#([0-9a-f]{6})(?:([0-9a-f]{2})|@([+-]?(?:[0-9]*\.)?[0-9]+(?:e[+-]?[0-9]+)?))?$/i.exec(s);
    if (m) {
      const alpha = m[3] !== undefined ? Number(m[3]) : m[2] ? parseInt(m[2], 16) / 255 : 1;
      if (alpha >= 0 && alpha <= 1) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16), alpha];
    }
    return null;
  };
  const over = (t, u) => [0, 1, 2].map((i) => Math.floor(t[i] * t[3] + u[i] * (1 - t[3]) + 0.5)).concat(1);
  // Source-over that keeps the alpha and does not round, for what is put together before it lies on a ground.
  const blend = (t, u) => {
    const a = t[3] + u[3] * (1 - t[3]);
    return a > 0 ? [0, 1, 2].map((i) => (t[i] * t[3] + u[i] * u[3] * (1 - t[3])) / a).concat(a) : [0, 0, 0, 0];
  };
  const lum = (c) => {
    const f = (v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const hex = (c) => "#" + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const near = (a, b) => [0, 1, 2].every((i) => Math.abs(a[i] - b[i]) <= 1);

  // Covering pseudo-elements, top first: ::after paints over ::before.
  const overlays = (e) => ["::after", "::before"].map((pseudo) => {
    const p = getComputedStyle(e, pseudo);
    if (p.content === "none" || p.position !== "absolute") return null;
    // A bar or a ring is not the ground. Only a pseudo-element that covers its box is.
    const box = e.getBoundingClientRect();
    if (parseFloat(p.width) < box.width - 1 || parseFloat(p.height) < box.height - 1) return null;
    const c = parse(p.backgroundColor);
    return c && c[3] > 0 ? c : null;
  }).filter(Boolean);
  const opacityOf = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  // Content the browser does not render is not on screen, though its box and computed style are still there: a closed
  // details body sits in a slot whose content-visibility is hidden, and its color can lag behind a theme switch.
  // checkVisibility() with no options sees that; opacity and visibility are judged below, since opacity is composited.
  const rendered = (el) => typeof el.checkVisibility !== "function" || el.checkVisibility();
  // Text right inside a details sits in its content slot (::details-content), not in the details' own box: it shows
  // when the slot does, and it takes the slot's color. A closed details hides the slot by default (content-visibility
  // hidden); author CSS can show it (content-visibility visible, or display contents, which leaves no box for
  // content-visibility to hide) or hide it (display none). Where the browser reports no slot style, a details without
  // the open attribute counts as hidden and the text takes the details' color.
  const slotStyle = (el) => {
    if (el.tagName.toLowerCase() !== "details") return null;
    const s = getComputedStyle(el, "::details-content");
    // A browser without the slot pseudo-element returns an empty style for it.
    return s.contentVisibility ? s : null;
  };
  const inClosedSlot = (el) => {
    if (el.tagName.toLowerCase() !== "details") return false;
    const s = slotStyle(el);
    if (!s) return el.getAttribute("open") === null;
    // visibility inherits into the slot, so a hidden slot hides its text whatever its box does.
    if (s.visibility === "hidden" || s.visibility === "collapse") return true;
    return s.display === "none" || (s.display !== "contents" && s.contentVisibility === "hidden");
  };
  // The slot's own fill, which paints under the text right inside a details.
  const slotFill = (el) => {
    const c = parse(slotStyle(el)?.backgroundColor || "");
    return c && c[3] > 0 ? c : null;
  };
  // The color a text node right inside el is drawn in.
  const textColorOf = (el) => (slotStyle(el)?.color || getComputedStyle(el).color);
  const visible = (el) => {
    if (!rendered(el)) return false;
    const s = getComputedStyle(el);
    if (s.visibility !== "visible" || s.display === "none") return false;
    // Fully transparent is not on screen. Any other opacity is measured, composited.
    if (opacityOf(el) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  // The paints of one shape: its stroke, then its fill (a line has no fill), each through its own stroke-opacity or
  // fill-opacity. A shape that is hidden, not rendered, fully transparent, has no box, or sits in a defs-like container paints nothing.
  // paint names the one property to read ("stroke" or "fill"), so the other is neither read nor counted as a paint server.
  const SHAPES = "path, circle, rect, line, polyline, polygon, ellipse, use, text";
  const isShape = (el) => el.namespaceURI === "http://www.w3.org/2000/svg" && el.matches(SHAPES);
  const shapeShown = (shape) => {
    if (shape.closest("defs, clipPath, mask, symbol, pattern, marker") || !rendered(shape)) return false;
    const s = getComputedStyle(shape);
    if (s.display === "none" || s.visibility !== "visible" || opacityOf(shape) === 0) return false;
    const r = shape.getBoundingClientRect();
    return !(r.width === 0 && r.height === 0);
  };
  // onUnread, when given, hears each value parse() cannot read, which is otherwise left out like a paint of nothing.
  const shapeInks = (shape, onPaintServer, paint, onUnread) => {
    if (!shapeShown(shape)) return [];
    const s = getComputedStyle(shape);
    const inks = [];
    const add = (value, alpha) => {
      if (value === "none") return;
      if (value.startsWith("url(")) { onPaintServer(); return; }
      const ink = parse(value);
      if (!ink && onUnread) onUnread(value);
      if (ink && ink[3] * alpha > 0) inks.push({ shape, ink: [ink[0], ink[1], ink[2], ink[3] * alpha] });
    };
    if (paint !== "fill" && s.strokeWidth !== "0px") add(s.stroke, Number(s.strokeOpacity));
    if (paint !== "stroke" && shape.tagName.toLowerCase() !== "line") add(s.fill, Number(s.fillOpacity));
    return inks;
  };
  // Each stroke and fill the svg itself paints, in document order. A nested svg reports its own. What a defs entry or a
  // use target holds is not walked: a use counts through its own inherited paint.
  const svgInks = (svg, onPaintServer, paint, onUnread) => [...svg.querySelectorAll(SHAPES)]
    .filter((shape) => shape.closest("svg") === svg)
    .flatMap((shape) => shapeInks(shape, onPaintServer, paint, onUnread));
  // The paints a row reads on the element it picked: an svg reads its own shapes, a shape reads itself, and any other
  // element reads every svg inside it, nested ones included, in document order.
  const rowInks = (el, onPaintServer, paint, onUnread) => {
    if (el.tagName.toLowerCase() === "svg") return svgInks(el, onPaintServer, paint, onUnread);
    if (isShape(el)) return shapeInks(el, onPaintServer, paint, onUnread);
    return [...el.querySelectorAll("svg")].flatMap((svg) => svgInks(svg, onPaintServer, paint, onUnread));
  };
  // Whether a row can read the element: a shape is on screen with a box in one direction, like a horizontal line.
  const rowShown = (el) => (isShape(el) ? shapeShown(el) : visible(el));
  const inkOn = (ink, el, ground) => over([ink[0], ink[1], ink[2], ink[3] * opacityOf(el)], ground);

  const lowest = (ink, el, grounds) => grounds.reduce((best, ground) => {
    const got = inkOn(ink, el, ground);
    const rt = ratio(got, ground);
    return !best || rt < best.ratio ? { ratio: rt, got, ground } : best;
  }, null);

  // The dashed annotation marks a specimen draws only to explain it (RULES.md "Annotation marks"): an outline or a border
  // side that is dashed, wider than 0 and painted in the color --tasty-specimen-annotation-border resolves to on that
  // element. The token resolves through a child probe's computed color, because the custom property itself can stay a
  // color-mix() string. A mark is one element however many sides it dashes. An outline with a negative offset stands on
  // the element's own fill, an outline outside on the ground under the element. A border stands on the element's own
  // fill when the background reaches under it (background-clip border-box), else on the ground under the element.
  // Each paint is judged at 3:1 on its ground, a border on the side with the lowest ratio. A ground that is a picture, or
  // of more than one color, is counted, not judged: a line across a gradient meets colors no stop holds, and a line
  // across a layer that leaves part of the line bare (layersOf()) meets it and the ground beside it (compose()).
  // The ground is read layer by layer (markGrounds): under a border only the background layers whose own clip is
  // border-box count, and a layer that surely covers the line in opaque color hides every layer and ancestor below it.
  const MARK_TOKEN = "var(--tasty-specimen-annotation-border)";
  const SIDES = ["Top", "Right", "Bottom", "Left"];
  const sameColor = (a, b) => near(a, b) && Math.abs(a[3] - b[3]) < 0.01;
  const markToken = (el) => {
    const probe = el.ownerDocument.createElement("span");
    probe.style.color = MARK_TOKEN;
    el.appendChild(probe);
    try {
      return parse(getComputedStyle(probe).color);
    } finally {
      el.removeChild(probe);
    }
  };
  // A computed list split at its top-level commas, one entry per layer. A parenthesis inside a quoted string, as a data
  // URL can hold, does not nest.
  const splitLayers = (v) => {
    const out = [];
    let depth = 0, quote = "", escaped = false, cur = "";
    for (const ch of v) {
      if (escaped) escaped = false;
      else if (quote) { if (ch === "\\") escaped = true; else if (ch === quote) quote = ""; }
      else if (ch === '"' || ch === "'") quote = ch;
      else if (ch === "(") depth += 1;
      else if (ch === ")") depth -= 1;
      if (ch === "," && depth === 0 && !quote) { out.push(cur.trim()); cur = ""; } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const listAt = (v, i, fallback) => { const l = v ? splitLayers(v) : [fallback]; return l[i % l.length]; };
  const GRADIENT = /^(repeating-)?(linear|radial|conic)-gradient$/;
  const STOP = /^(?:rgba?|color|oklch|oklab|lab|lch|hsla?|hwb)\([^()]*\)(?=\s|$)/;
  let colorContext;
  // A color the canvas can resolve, as rgba in sRGB with each channel clipped to the gamut, or null. A rejected
  // fillStyle keeps its old value; a successful conversion serializes as color(srgb ...).
  const viaCanvas = (value) => {
    if (typeof OffscreenCanvas === "undefined") return null;
    colorContext ??= new OffscreenCanvas(1, 1).getContext("2d");
    if (!colorContext) return null;
    colorContext.fillStyle = "#000";
    colorContext.fillStyle = `color(from ${value} srgb r g b / alpha)`;
    if (!colorContext.fillStyle.startsWith("color(srgb ")) return null;
    const rgba = parse(colorContext.fillStyle);
    if (!rgba?.every(Number.isFinite)) return null;
    return rgba.map((v, i) => i === 3 ? v : Math.min(255, Math.max(0, v)));
  };
  // A hue is powerless when a polar color has no chroma, and Chromium then writes it as none: color-mix(in oklch, white,
  // black) computes to oklch(0.499997 0.0000248993 none). Below these limits (oklch chroma 0.0002, lch chroma 0.05) any
  // hue moves an 8-bit sRGB channel by under 0.3, inside near()'s 1, so the hue is read as 0. A percentage takes the
  // reference range of its component (oklch 0.4, lch 150). Chromium computes hsl() and hwb(), and a color-mix() in either
  // space, to an sRGB form (rgb() or color(srgb ...)), so a computed stop holds no hsl or hwb hue to read.
  const POLAR = /^(oklch|lch)\(([^()/]*)(\/[^()]*)?\)$/;
  const powerlessHue = (value) => {
    const m = POLAR.exec(value);
    if (!m) return value;
    const parts = m[2].trim().split(/\s+/);
    if (parts.length !== 3 || parts[2] !== "none") return value;
    const num = (part, range) => (part.endsWith("%") ? (parseFloat(part) / 100) * range : Number(part));
    const flat = m[1] === "oklch" ? num(parts[1], 0.4) < 0.0002 : num(parts[1], 150) < 0.05;
    if (!flat) return value;
    parts[2] = "0";
    return `${m[1]}(${parts.join(" ")}${m[3] ? ` ${m[3].trim()}` : ""})`;
  };
  const stopColor = (stop) => {
    const value = powerlessHue(stop);
    // Any other missing component can take its value from the adjacent stop.
    if (/\bnone\b/.test(value)) return null;
    const rgba = parse(value);
    if (!rgba) return viaCanvas(value);
    if (!rgba.every(Number.isFinite)) return null;
    return rgba.map((v, i) => i === 3 ? v : Math.min(255, Math.max(0, v)));
  };
  // Between two neighbouring stops a gradient paints every color on the way from one to the other in its color
  // interpolation method. Stops alone do not bound that way: in srgb and the other gamma-encoded rgb spaces each
  // channel moves straight in encoded values, so luminance can fall far below both stops (rgb(249 1 48) to
  // rgb(7 172 22) paints rgb(149 71 37), 3.21 against black, where both stops are above 5), and a polar space turns the
  // hue through colors neither stop holds. So the way is read as color-mix() in the same method at MID_STEPS points
  // per pair. color-mix() interpolates as a gradient does: premultiplied alpha, the hue method, and a missing or
  // powerless component taken from the other color.
  // Without a method, a gradient whose stops are all legacy colors (rgb() once computed) interpolates in srgb and any
  // other in oklab (CSS Color 4, "Color Space for Interpolation"), and Chromium paints them so.
  // Positions and hints only move where on the box each color of the way falls, not which colors it holds, so the
  // whole way is read even where a position puts part of it outside the box, as its stops are. Only where nothing of
  // it is painted is it left out: the second stop at or before the first (a hard edge), or a hint on either stop.
  // Steps: against 3000 random pairs of sRGB colors per space, the lowest ratio read at 16 points per pair was at most
  // 1.7% above the lowest along the way (srgb, srgb-linear, display-p3, oklab, oklch shorter and longer hue), and at
  // 128 points at most 1.8% for hsl and hwb, whose hue walks the edges of the RGB cube. 8-bit rounding alone makes
  // about 1.2%. A pair that is one color takes no points, except along the longer hue, which turns a full circle.
  const MID_STEPS = 16;
  const MID_STEPS_RGB_HUE = 128;
  // In oklch and lch Chromium 149 does not paint next to a stop of little chroma what color-mix() mixes: from white,
  // rgb(150 150 150) or oklch(0.7 0 30) to blue, from rgb(138 138 150) (oklch chroma 0.018) along an increasing hue,
  // channels differ by up to 230 of 255. From these chromas up (oklch 0.022, lch 4.4) every pair measured stayed within
  // 1.5, so below them a pair is a picture. hsl and hwb matched color-mix() for grays and white too.
  const HUE_CHROMA = { oklch: 0.03, lch: 8 };
  const chromaIn = (space, text) => {
    if (!viaCanvas(text)) return NaN;
    colorContext.fillStyle = `${space}(from ${text} l c h)`;
    const m = /^[a-z]+\((\S+) (\S+) /.exec(colorContext.fillStyle);
    return m && colorContext.fillStyle.startsWith(`${space}(`) ? Number(m[2]) : NaN;
  };
  const METHOD = /(?:^|\s)in\s+([a-z0-9-]+)(?:\s+(shorter|longer|increasing|decreasing)\s+hue)?(?=\s|$)/;
  const LEGACY = /^(?:rgba?|hsla?|hwb)\(/;
  // A computed position, or null where it is not one number and unit (a calc(), for one).
  const position = (token) => {
    const m = token === undefined ? null : /^(-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)([a-z%]*)$/i.exec(token);
    return m ? { v: Number(m[1]), unit: m[2].toLowerCase() } : null;
  };
  // b surely at or before a: the same unit, or b at zero after a position that is not negative.
  const notAfter = (b, a) => !!a && !!b && ((a.unit === b.unit && b.v <= a.v) || (b.v === 0 && a.v >= 0));
  const samePlace = (a, b) => notAfter(a, b) && notAfter(b, a);
  const sameColor4 = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-6);
  const readGradient = (image) => {
    const open = image.indexOf("(");
    const kind = image.slice(0, open);
    if (!GRADIENT.test(kind)) return null;
    const stops = [];
    let method = null, hint = null;
    const accepts = (args) => globalThis.CSS?.supports("background-image", `${kind}(${args})`);
    for (const [i, part] of splitLayers(image.slice(open + 1, -1)).entries()) {
      const stop = STOP.exec(part);
      if (stop) {
        const color = stopColor(stop[0]);
        if (!color) return null;
        const rest = part.slice(stop[0].length).trim();
        const places = rest && !/[()]/.test(rest) ? rest.split(/\s+/) : [];
        stops.push({ text: stop[0], color, hint, first: places.length ? position(places[0]) : null, last: places.length ? position(places.at(-1)) : null, placed: rest !== "" });
        hint = null;
      } else {
        // A hint fits after a color. A gradient's direction, shape or interpolation method fits only at the start.
        if (accepts(`red ${part}, blue`)) { hint = position(part); continue; }
        if (i === 0 && accepts(`${part}, red, blue`) && !accepts(`red, ${part}, blue`)) { method = METHOD.exec(part); continue; }
        return null;
      }
    }
    // A gradient of one stop, such as linear-gradient(red), paints that one color.
    if (stops.length === 0) return null;
    // The first stop without a position is at 0%, the last at 100%.
    const ends = [stops[0], stops.at(-1)];
    if (!ends[0].placed) ends[0].first = ends[0].last = { v: 0, unit: "%" };
    if (!ends[1].placed) ends[1].first = ends[1].last = { v: 100, unit: "%" };
    const space = method ? method[1] : stops.every((s) => LEGACY.test(s.text)) ? "srgb" : "oklab";
    const how = method?.[2] ? `${space} ${method[2]} hue` : space;
    const steps = /^(hsl|hwb)$/.test(space) ? MID_STEPS_RGB_HUE : MID_STEPS;
    const colors = [stops[0].color];
    for (let k = 1; k < stops.length; k += 1) {
      const a = stops[k - 1], b = stops[k];
      const edge = notAfter(b.first, a.last) || (b.hint && (samePlace(b.hint, a.last) || samePlace(b.hint, b.first)));
      if (!edge && (method?.[2] === "longer" || !sameColor4(a.color, b.color))) {
        const least = HUE_CHROMA[space];
        if (least !== undefined && !(chromaIn(space, a.text) >= least && chromaIn(space, b.text) >= least)) return null;
        for (let j = 1; j < steps; j += 1) {
          const p = (j / steps) * 100;
          const mid = viaCanvas(`color-mix(in ${how}, ${a.text} ${100 - p}%, ${b.text})`);
          if (!mid) return null;
          colors.push(mid);
        }
      }
      colors.push(b.color);
    }
    return colors;
  };
  // Many elements read the same computed gradient, through their ancestors. The result is not changed by its readers.
  const gradientCache = new Map();
  const gradientStops = (image) => {
    if (!gradientCache.has(image)) gradientCache.set(image, readGradient(image));
    return gradientCache.get(image);
  };
  // What one element paints, top layer first: a covering pseudo-element, each background image, then the background
  // color. A picture is null; any other layer is its colors, whether it leaves bare part of the place it is read for
  // and whether it hides what lies below it. underBorder keeps only the layers clipped to the border box (the color
  // takes the clip of the last layer, as CSS does) and leaves out the element's own pseudo-elements, which a box inset
  // from the border does not put under it.
  // An image layer hides only when it surely covers the box in opaque color: clipped to the border box, auto-sized and
  // repeated, and with every stop read and opaque. Whether it leaves a place bare is told apart from that, since a
  // layer that leaves nothing bare but does not hide is read over the grounds below and not beside them. Along each
  // axis a gradient paints its whole clip area when it repeats (repeat or round), and its whole positioning area
  // (background-origin) when it is as large as that area (auto, 100%, cover or contain, a gradient having no size of
  // its own) and placed at a percentage or 0.
  // For text the place is where the text stands (textPlace()), measured against the element's boxes: a layer leaves
  // it bare when any of it lies outside the layer's clip box, or, along an axis the layer does not repeat, outside its
  // positioning area. A position or a negative margin can put text on an ancestor's padding, or outside its box, and
  // the color and a covering pseudo-element (taken as the border box) leave such text bare too. A layer that leaves the
  // text bare does not hide what lies below it. A layer clipped to the text is left as it was read before: bare when
  // an image, painting when the color. Where the place or a box is not known (generated text, which has no node to
  // measure, and the cases shown() and boxesOf() name) the text is taken to stand in the content box of each element,
  // which every clip and origin box holds.
  // A mark (line) may lie on the border or the padding, so for a mark the layer must also be clipped to the border box
  // and, unless it repeats, placed from it; the color and a covering pseudo-element leave nothing bare. Both the ground
  // under text (groundsOf) and the ground under a mark (markGrounds) read it.
  const axes = (v) => {
    const t = v.split(/\s+/);
    if (t.length === 2) return t;
    return t[0] === "repeat-x" ? ["repeat", "no-repeat"] : t[0] === "repeat-y" ? ["no-repeat", "repeat"] : [t[0], t[0]];
  };
  // The screen scale of e along x and y: the product of the scales its own transform and its ancestors' put on it.
  // null when one of them also turns, skews, mirrors or (without zoomed) zooms it, or moves it in depth (a z translation, by transform or
  // by the translate property, which a perspective above draws larger or smaller), which a scale per axis does not
  // describe. A translation in the plane only moves it. A scale along z, and a transform about an origin off the plane
  // (transform-origin with a z), move it in depth too, so they are not known either.
  // zoomed: a zoom counts as a scale. Chromium gives every client rectangle in viewport pixels under a zoom too, and the
  // computed lengths before it, so a place on screen takes the zoom of the element (zoomOf()). A ring is not checked
  // against the paint there, so its readers leave zoomed out.
  const zoomOf = (e) => e.currentCSSZoom ?? 1;
  const scaleOf = (e, zoomed = false) => {
    let sx = 1, sy = 1;
    if (zoomed) {
      const z = zoomOf(e);
      if (!(z > 0)) return null;
      sx = sy = z;
    }
    for (let a = e; a; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.zoom && s.zoom !== "1" && s.zoom !== "normal" && !(zoomed && a.currentCSSZoom)) return null;
      // A box-less element's transform does not reach its descendants.
      if (s.display === "contents") continue;
      if (s.rotate && s.rotate !== "none") return null;
      if (s.translate && s.translate !== "none" && parseFloat(s.translate.split(/\s+/)[2] ?? "0") !== 0) return null;
      const moved = (s.transform && s.transform !== "none") || (s.scale && s.scale !== "none");
      if (moved && parseFloat(s.transformOrigin?.split(/\s+/)[2] ?? "0") !== 0) return null;
      if (s.scale && s.scale !== "none") {
        const [x, y = x, z = 1] = s.scale.split(/\s+/).map(Number);
        if (!(x > 0 && y > 0) || z !== 1) return null;
        sx *= x; sy *= y;
      }
      if (s.transform && s.transform !== "none") {
        let m;
        try { m = new DOMMatrixReadOnly(s.transform); } catch { return null; }
        if (m.b || m.c || m.m13 || m.m23 || m.m31 || m.m32 || m.m14 || m.m24 || m.m34 || m.m43 || m.m33 !== 1 || m.m44 !== 1 || !(m.a > 0 && m.d > 0)) return null;
        sx *= m.a; sy *= m.d;
      }
    }
    return [sx, sy];
  };
  // Which side of a box broken into several fragments starts it and which ends it: an inline box broken across lines
  // along its inline axis (left to right, or top to bottom in vertical writing, the other way in rtl), a block box
  // broken across columns or pages along its block axis (top to bottom, or right to left in vertical-rl). The other two
  // sides belong to every fragment, and with box-decoration-break: clone all four do. null where that is not known.
  const breakSides = (s) => {
    const vertical = s.writingMode === "vertical-rl" || s.writingMode === "vertical-lr";
    if (!vertical && s.writingMode !== "horizontal-tb") return null;
    if (s.display === "inline") {
      const sides = vertical ? ["Top", "Bottom"] : ["Left", "Right"];
      return s.direction === "rtl" ? sides.reverse() : sides;
    }
    if (!/^(block|list-item|flow-root)$/.test(s.display)) return null;
    return !vertical ? ["Top", "Bottom"] : s.writingMode === "vertical-rl" ? ["Right", "Left"] : ["Left", "Right"];
  };
  // The boxes of e in viewport pixels, one per fragment (a box broken across lines or columns has several): its border
  // box, or that box less its border (padding-box) or less its border and padding (content-box), at the scale e is
  // drawn at (scaleOf()). A fragment carries a start or end side only as breakSides() says. null where the scale or the
  // sides are not known.
  const boxesOf = (e, which) => {
    const frags = [...e.getClientRects()];
    if (which === "border-box" || frags.length === 0) return frags;
    const scale = scaleOf(e, true);
    if (!scale) return null;
    const s = getComputedStyle(e);
    const inset = Object.fromEntries(SIDES.map((d, k) => [d, (parseFloat(s[`border${d}Width`]) + (which === "content-box" ? parseFloat(s[`padding${d}`]) : 0)) * scale[k % 2 === 0 ? 1 : 0]]));
    let ends = [null, null];
    if (frags.length > 1 && (s.boxDecorationBreak || s.webkitBoxDecorationBreak) !== "clone") {
      ends = breakSides(s);
      if (!ends) return null;
    }
    return frags.map((f, i) => {
      const on = (d) => (d === ends[0] ? i === 0 : d === ends[1] ? i === frags.length - 1 : true) ? inset[d] : 0;
      return { left: f.left + on("Left"), right: f.right - on("Right"), top: f.top + on("Top"), bottom: f.bottom - on("Bottom") };
    });
  };
  // Half a pixel either way, so a glyph box on the edge of a box it sits in, rounded apart, still lies in it. A text
  // rectangle may also reach past a box by its slack along an axis (nodeRects()).
  const EDGE = 0.5;
  const along = (p, b, k) => {
    const d = EDGE + (p.slack?.[k] ?? 0);
    return k === 0 ? p.left >= b.left - d && p.right <= b.right + d : p.top >= b.top - d && p.bottom <= b.bottom + d;
  };
  // Whether every rectangle of the place lies in one of the boxes, along the given axes. An element with no box (display
  // contents) is read as before, as if it held the place.
  const holds = (boxes, place, ks = [0, 1]) => boxes.length === 0 || place.every((p) => boxes.some((b) => ks.every((k) => along(p, b, k))));
  // The rectangles of a place that stay on screen, or null when that is not known. el is the element whose text or box
  // the rectangles are, and from the first element whose overflow can clip them. Along an axis whose overflow is not
  // visible an element that is not inline shows its content only inside its padding box; with text-overflow other than
  // clip it also cuts the text on its own lines (not inside a block or an out-of-flow box below it) to its content box
  // along the inline axis, where it draws the ellipsis. The rectangles are measured on screen, so where el or an
  // ancestor is drawn turned or skewed (scaleOf()), or clipped by clip or clip-path (visually hidden text among it),
  // the place is not known. Nor is it when every rectangle is clipped away: such text is not on screen where it is laid
  // out (text scrolled out of view, or positioned out of an ancestor that is not its containing block, which this does
  // not tell apart), so the layers are read as before.
  const inFlow = (s) => !/^(absolute|fixed)$/.test(s.position) && (!s.cssFloat || s.cssFloat === "none");
  const inFlowInline = (s) => /^(inline|contents)$/.test(s.display) && inFlow(s);
  // An inline element whose overflow does clip: an svg viewport or a replaced element. A non-replaced HTML inline's
  // overflow has no effect.
  const REPLACED = /^(img|video|canvas|iframe|embed|object|audio|input|textarea|select)$/i;
  // none: what to return when every rectangle is clipped away.
  const shown = (rects, el, from, none = null) => {
    if (!scaleOf(el, true)) return null;
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if ((s.clip && s.clip !== "auto") || (s.clipPath && s.clipPath !== "none")) return null;
    }
    // Whether the rectangles are still on the lines of the element reached: text is, until a block or an out-of-flow box.
    let onLines = el === from || inFlowInline(getComputedStyle(el)) || /^inline/.test(getComputedStyle(el).display);
    let out = rects.map((r) => ({ left: r.left, right: r.right, top: r.top, bottom: r.bottom, slack: r.slack })).filter((r) => r.right > r.left && r.bottom > r.top);
    const cut = (b, x, y) => {
      out = out.map((r) => ({
        left: x ? Math.max(r.left, b.left) : r.left, right: x ? Math.min(r.right, b.right) : r.right,
        top: y ? Math.max(r.top, b.top) : r.top, bottom: y ? Math.min(r.bottom, b.bottom) : r.bottom, slack: r.slack,
      })).filter((r) => r.right > r.left && r.bottom > r.top);
    };
    // An atomic inline (inline-block and the like) on those lines: the ellipsis does not cut its own text, but hides the
    // whole box when the box reaches past the end of the line.
    let atom = null;
    for (let e = from; e && out.length; e = e.parentElement) {
      const s = getComputedStyle(e);
      const lines = onLines;
      onLines = lines && inFlowInline(s);
      if (lines && !onLines && !atom && /^inline-/.test(s.display) && inFlow(s)) atom = e;
      const x = s.overflowX !== "visible", y = s.overflowY !== "visible";
      if ((!x && !y) || (s.display === "inline" && e.namespaceURI !== "http://www.w3.org/2000/svg" && !REPLACED.test(e.tagName))) continue;
      const [b] = boxesOf(e, "padding-box") ?? [];
      if (!b) return null;
      cut(b, x, y);
      const vertical = /^(vertical|sideways)/.test(s.writingMode || "");
      if ((lines || atom) && s.textOverflow && s.textOverflow !== "clip" && (vertical ? y : x)) {
        const [c] = boxesOf(e, "content-box") ?? [];
        if (!c) return null;
        if (!lines) {
          const a = atom.getBoundingClientRect();
          const past = vertical ? a.bottom > c.bottom + EDGE : s.direction === "rtl" ? a.left < c.left - EDGE : a.right > c.right + EDGE;
          if (past) return null;
        } else cut(c, !vertical, vertical);
      }
      if (!lines && !inFlowInline(s)) atom = null;
    }
    return out.length ? out : none;
  };
  // Where the text of a node stands: one rectangle per line, from its first to its last character that is not white
  // space. A text rectangle is the font's content area, which can be taller than the line: CSS centres the line-height
  // on it, so the rectangle is cut to the line-height when that is a length and smaller. What the rectangle still holds
  // beyond the font size is the font's own space above and below the glyphs, which a box cut short (a fixed height
  // under line-height normal) can leave outside it with no ink there; past a box by no more than that, top or bottom,
  // horizontal text is read as in it (its slack).
  const nodeRects = (node) => {
    const text = node.textContent;
    const start = text.search(/\S/);
    if (start < 0) return [];
    const range = node.ownerDocument.createRange();
    range.setStart(node, start);
    range.setEnd(node, text.replace(/\s+$/, "").length);
    const ps = getComputedStyle(node.parentElement);
    const zoom = zoomOf(node.parentElement);
    const lh = parseFloat(ps.lineHeight) * zoom, size = parseFloat(ps.fontSize) * zoom;
    const vertical = /^(vertical|sideways)/.test(ps.writingMode || "");
    return [...range.getClientRects()].map((r) => {
      const cut = lh < r.height ? (r.height - lh) / 2 : 0;
      const spare = vertical ? 0 : Math.max(0, r.height - 2 * cut - size) || 0;
      return { left: r.left, right: r.right, top: r.top + cut, bottom: r.bottom - cut, slack: [0, spare] };
    });
  };
  // The place a reading stands on, as on-screen rectangles (shown()), or null where it is not known: a text node's
  // lines; the text under an element, or the element's border box when it holds none, or an svg or a shape; the content
  // box of an input, where its value or placeholder is drawn. Generated text has no node to measure, so its place is
  // null. Under an element, text with no box is left out, and any text whose place is not known leaves the element's
  // place not known.
  const textPlace = (node) => shown(nodeRects(node), node.parentElement, node.parentElement);
  // The box of an element on screen. A shape's box leaves its stroke out, so a horizontal or vertical line has none
  // along one axis: there it is as wide as the stroke is drawn (getScreenCTM() holds the scale), if it has one.
  const drawnBox = (el) => {
    const r = el.getBoundingClientRect();
    if ((r.width > 0) === (r.height > 0) || !isShape(el)) return r;
    const s = getComputedStyle(el), m = el.getScreenCTM?.();
    if (!m || !s.stroke || s.stroke === "none" || !/^[\d.]+px$/.test(s.strokeWidth)) return r;
    const half = (x, y) => (parseFloat(s.strokeWidth) / 2) * (s.vectorEffect === "non-scaling-stroke" ? 1 : Math.hypot(x, y));
    const dx = r.width > 0 ? 0 : half(m.a, m.c), dy = r.height > 0 ? 0 : half(m.b, m.d);
    return { left: r.left - dx, right: r.right + dx, top: r.top - dy, bottom: r.bottom + dy };
  };
  const boxPlace = (el) => shown([drawnBox(el)], el, el.parentElement);
  const elementPlace = (el, pseudo) => {
    if (pseudo) return null;
    const tag = el.tagName.toLowerCase();
    if (tag === "input" || tag === "textarea") {
      const boxes = boxesOf(el, "content-box");
      return boxes && shown(boxes, el, el.parentElement);
    }
    if (el.namespaceURI !== "http://www.w3.org/2000/svg") {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const rects = [];
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim() || n.parentElement.closest("svg")) continue;
        const lines = nodeRects(n);
        if (lines.length === 0) continue;
        const place = shown(lines, n.parentElement, n.parentElement);
        if (!place) return null;
        rects.push(...place);
      }
      if (rects.length) return rects;
    }
    return boxPlace(el);
  };
  // The root's background, or the body's when the root has none, paints the whole canvas.
  const onCanvas = (e) => {
    const { documentElement: root, body } = e.ownerDocument;
    if (e === root) return true;
    if (e !== body) return false;
    const r = getComputedStyle(root);
    return r.backgroundImage === "none" && !(parse(r.backgroundColor)?.[3] > 0);
  };
  // strict: e is not an ancestor of the text (sideLayers()), so its inline box is measured across its lines too.
  const layersOf = (e, underBorder, line, place, strict = false) => {
    const s = getComputedStyle(e);
    const images = s.backgroundImage && s.backgroundImage !== "none" ? splitLayers(s.backgroundImage) : [];
    const clipAt = (i) => listAt(s.backgroundClip, i, "border-box");
    const reaches = (i) => !underBorder || clipAt(i) === "border-box";
    const boxes = new Map();
    // Whether the text lies in the given box along the given axes. Without a place, for the canvas, and where the box is
    // not known (boxesOf()), it does. An inline box is as tall as its own font's content area, and a child in a larger
    // font (a sup, a bigger word) reaches past it with glyph space, not ink, so across its lines it is not measured.
    const across = s.display === "inline" && !strict ? (/^(vertical|sideways)/.test(s.writingMode || "") ? 0 : 1) : -1;
    const inBox = (which, ks = [0, 1]) => {
      ks = ks.filter((k) => k !== across);
      if (ks.length === 0) return true;
      if (!place || which === "text") return true;
      if (!boxes.has("canvas")) boxes.set("canvas", onCanvas(e));
      if (boxes.get("canvas")) return true;
      if (!boxes.has(which)) boxes.set(which, boxesOf(e, which));
      const b = boxes.get(which);
      return !b || holds(b, place, ks);
    };
    const paintsAll = (i) => {
      const size = listAt(s.backgroundSize, i, "auto");
      const full = /^(cover|contain)$/.test(size) ? [true, true] : [...size.split(/\s+/), "auto"].slice(0, 2).map((t) => t === "auto" || t === "100%");
      const repeat = axes(listAt(s.backgroundRepeat, i, "repeat")).map((t) => /^(repeat|round)$/.test(t));
      const flush = [listAt(s.backgroundPositionX, i, "0%"), listAt(s.backgroundPositionY, i, "0%")].map((t) => /^-?(\d+\.?\d*|\.\d+)%$/.test(t) || t === "0px");
      const origin = listAt(s.backgroundOrigin, i, "padding-box");
      const fromBorder = !line || origin === "border-box";
      const clip = line ? clipAt(i) === "border-box" : clipAt(i) !== "text" && inBox(clipAt(i));
      return clip && [0, 1].every((k) => repeat[k] || (full[k] && flush[k] && fromBorder && (line || inBox(origin, [k]))));
    };
    const whole = inBox("border-box");
    const out = underBorder ? [] : overlays(e).map((c) => ({ colors: [c], bare: !whole, hides: whole && c[3] >= 1 }));
    images.forEach((img, i) => {
      if (img === "none" || !reaches(i)) return;
      const colors = gradientStops(img);
      if (!colors) { out.push(null); return; }
      const covers = whole && clipAt(i) === "border-box" && /^auto( auto)?$/.test(listAt(s.backgroundSize, i, "auto")) && /^repeat( repeat)?$/.test(listAt(s.backgroundRepeat, i, "repeat"));
      out.push({ colors, bare: !covers && !paintsAll(i), hides: covers && colors.every((c) => c[3] >= 1) });
    });
    const last = Math.max(images.length - 1, 0);
    const c = parse(s.backgroundColor);
    if (c && c[3] > 0 && reaches(last)) {
      const painted = inBox(clipAt(last));
      out.push({ colors: [c], bare: !painted, hides: painted && c[3] >= 1 });
    }
    return out;
  };
  // Every ground the layers make (top first), each composited source-over from white up: a layer of several colors puts
  // each of them on each ground below, so layers of several translucent colors multiply the grounds. A layer that
  // leaves part of the place bare (layersOf()) also keeps each ground below as it is. A layer with an area, the
  // rectangles of the place that another element's partial fill covers (sideLayers()), paints only on the grounds that
  // reach into that area, and what it makes there lies where the two meet, so fills that do not touch are not put on
  // each other. Where such a layer surely paints all of its area (fills), a ground below keeps only the part of its own
  // area outside it, and none is left of a ground it covers. Pieces of one color that touch along a whole side are one
  // area here (joined()), whether left by the layer, made by it or its own. A shallow piece is carried through the layers
  // that remain, since a later one can paint its color beside it, and depth is measured once, when all are painted: a
  // color with no piece deeper than deep() asks for is no ground. A ground without an area lies anywhere in the place,
  // and so does what a layer without one makes of it, so nothing is taken from it. Equal 8-bit grounds count once, and
  // an opaque layer paints the same colors on any ground, but across translucent layers the count still multiplies: a
  // two-stop gradient reads 17 colors (129 in hsl or hwb), so two translucent ones over a third gradient pair up to 4913
  // colors and three up to 83521. A layer makes at most MAX_PAIRS grounds, those it paints and those it leaves bare:
  // past that it is put on as many of the grounds below as fit, the first of them, and the ground is reported as a
  // picture, unless an opaque layer that leaves nothing bare paints over them all again. Scan time per text on such
  // grounds, Chromium 149 on the build machine, without the limit: two translucent gradients over a third 9.5 ms, three
  // 87 ms, a translucent hsl gradient over another 360 ms. A page has hundreds of texts and is scanned in two themes and
  // two widths, so the limit keeps the first case and reports the other two, which then take 19 ms and 18 ms.
  const MAX_PAIRS = 8192;
  // Whether a rectangle reaches into another along both axes by more than a place may reach out of a box (along()).
  const deep = (p, b) => {
    const dx = EDGE + (p.slack?.[0] ?? 0), dy = EDGE + (p.slack?.[1] ?? 0);
    return Math.min(p.right, b.right) - Math.max(p.left, b.left) > dx && Math.min(p.bottom, b.bottom) - Math.max(p.top, b.top) > dy;
  };
  // Whether two rectangles share any space at all.
  const overlap = (p, b) => Math.min(p.right, b.right) > Math.max(p.left, b.left) && Math.min(p.bottom, b.bottom) > Math.max(p.top, b.top);
  // The rectangles where those of a place, or of an area in it, meet others that deep, each with its line's slack.
  const shared = (place, boxes, meets = deep) => place.flatMap((p) => boxes.filter((b) => meets(p, b)).map((b) => ({
    left: Math.max(p.left, b.left), right: Math.min(p.right, b.right), top: Math.max(p.top, b.top), bottom: Math.min(p.bottom, b.bottom), slack: p.slack,
  })));
  // What is left of an area without the rectangles of another: around each cut up to four pieces of each rectangle, those
  // above and below it at full width and those beside it at full height. They overlap at the corners, so any rectangle in
  // what is left lies in one of them. One that lies in another is dropped. A shallow piece stays, since it can be one with
  // another of its color: compose() drops it after all layers are painted.
  const without = (area, cuts) => cuts.reduce((left, c) => joined([], left.flatMap((r) => {
    if (!overlap(r, c)) return [r];
    return [{ ...r, bottom: Math.max(r.top, c.top) }, { ...r, top: Math.min(r.bottom, c.bottom) }, { ...r, right: c.left }, { ...r, left: c.right }].filter((b) => overlap(b, b));
  })), area);
  // Two areas as one, without the rectangles that lie in another of them. Two rectangles of one width that touch or
  // overlap one above the other, or of one height side by side, become one when their slack is the same, until no two do.
  // Others that touch, such as the two parts of an L, stay apart. No area is anywhere in the place.
  const joined = (a, b) => {
    if (a === null || b === null) return null;
    const inside = (r, o) => r.left >= o.left && r.right <= o.right && r.top >= o.top && r.bottom <= o.bottom;
    const level = (r, o) => [0, 1].every((k) => (r.slack?.[k] ?? 0) === (o.slack?.[k] ?? 0));
    const line = (r, o, from, to, start, end) => r[from] === o[from] && r[to] === o[to] && r[start] <= o[end] && r[end] >= o[start];
    const meet = (r, o) => level(r, o) && (line(r, o, "left", "right", "top", "bottom") || line(r, o, "top", "bottom", "left", "right"));
    const put = (all, r) => {
      if (all.some((o) => inside(r, o))) return all;
      const rest = all.filter((o) => !inside(o, r)), o = rest.find((x) => meet(r, x));
      if (!o) return [...rest, r];
      return put(rest.filter((x) => x !== o), { ...r, left: Math.min(r.left, o.left), right: Math.max(r.right, o.right), top: Math.min(r.top, o.top), bottom: Math.max(r.bottom, o.bottom) });
    };
    return [...a, ...b].reduce((all, r) => put(all, r), []);
  };
  const compose = (layers) => {
    let grounds = [{ v: [255, 255, 255, 1], area: null }], capped = false, cut = false;
    for (let i = layers.length - 1; i >= 0; i -= 1) {
      const { colors, bare, area = null, fills = false } = layers[i];
      const opaque = colors.every((c) => c[3] >= 1), cuts = fills && area !== null;
      // Grounds each kept ground adds, and those the layer adds once whatever lies below.
      const each = (opaque ? 0 : colors.length) + (bare ? 1 : 0);
      const once = opaque ? colors.length : 0;
      let under = grounds;
      if (once + grounds.length * each > MAX_PAIRS) {
        under = grounds.slice(0, Math.max(1, Math.floor((MAX_PAIRS - once) / Math.max(each, 1))));
        if (under.length < grounds.length) capped = true;
      }
      if (opaque && !bare) capped = false;
      const next = new Map();
      const add = (v, at) => {
        const key = hex(v), same = next.get(key);
        next.set(key, { v, area: joined(same ? same.area : [], at) });
      };
      for (const c of opaque ? colors : []) add(over(c, under[0].v), area);
      for (const g of bare ? under : []) {
        const left = cuts && g.area !== null ? without(g.area, area) : g.area;
        if (left === null || left.length) add(g.v, left);
      }
      for (const g of opaque ? [] : under) {
        const at = area === null ? g.area : g.area === null ? area : shared(g.area, area, cuts ? overlap : deep);
        if (at === null || at.length) for (const c of colors) add(over(c, g.v), at);
      }
      grounds = [...next.values()];
      cut ||= cuts;
    }
    if (cut) grounds = grounds.map((g) => (g.area === null ? g : { ...g, area: g.area.filter((b) => deep(b, b)) })).filter((g) => g.area === null || g.area.length);
    return { grounds: grounds.map((g) => g.v), capped };
  };
  // The paint order of the page, from a DOMSnapshot the runner takes (installPaint()): for each element, in the order of
  // querySelectorAll("*"), the number of the paint layer it is drawn in, or -1 without a box. The page's own scripts
  // cannot read that number. Without it (setPaint() not called) the ground is read from ancestors alone.
  // painters: the elements that paint a fill, with their boxes as they were when the snapshot was taken, listed under
  // every BAND pixels of height they cross, so a reading looks only at those near it.
  const BAND = 64;
  let paint = null;
  const hasPaint = () => paint !== null;
  const setPaint = ({ names, orders }) => {
    paint = null;
    const all = [...document.querySelectorAll("*")];
    const at = all.length === names.length ? all.findIndex((e, i) => e.nodeName !== names[i]) : Math.min(all.length, names.length);
    if (at >= 0) throw new Error(`the paint snapshot does not match the page: ${names.length} elements, the page has ${all.length}, first difference at ${at}`);
    const index = new Map(all.map((e, i) => [e, i]));
    const painters = new Map();
    all.filter((e) => {
      if (orders[index.get(e)] < 0) return false;
      const s = getComputedStyle(e);
      return (s.backgroundImage !== "none" || parse(s.backgroundColor)?.[3] > 0 || overlays(e).length > 0) && visible(e);
    }).forEach((e) => {
      const painter = { el: e, box: e.getBoundingClientRect(), shown: undefined };
      for (let k = Math.floor(painter.box.top / BAND); k <= Math.floor(painter.box.bottom / BAND); k += 1) {
        if (!painters.has(k)) painters.set(k, []);
        painters.get(k).push(painter);
      }
    });
    paint = { count: all.length, orders, index, painters, stacks: new Map() };
  };
  const freshPaint = () => {
    const now = paint === null ? 0 : document.querySelectorAll("*").length;
    if (paint !== null && now !== paint.count) throw new Error(`the paint snapshot is stale: it holds ${paint.count} elements, the page has ${now}`);
  };
  const paintersAt = (rects) => {
    const found = new Set();
    for (const r of rects) {
      for (let k = Math.floor(r.top / BAND); k <= Math.floor(r.bottom / BAND); k += 1) {
        for (const c of paint.painters.get(k) ?? []) if (c.box.left < r.right && c.box.right > r.left && c.box.top < r.bottom && c.box.bottom > r.top) found.add(c);
      }
    }
    return found;
  };
  // Whether a painter that is neither an ancestor nor a descendant meets the box of a text node, a shape or an input. It
  // is quick to tell, and most meet none, so their place need not be worked out for sideLayers().
  const meetsPainter = (node) => {
    if (paint === null) return false;
    const isText = node.nodeType === 3;
    const range = isText ? document.createRange() : null;
    if (isText) range.selectNodeContents(node);
    const el = isText ? node.parentElement : node;
    return [...paintersAt([isText ? range.getBoundingClientRect() : drawnBox(node)])].some((c) => !c.el.contains(el) && !el.contains(c.el));
  };
  // How an element takes part in the paint order. context: it makes a stacking context. stacked: its layer is drawn
  // whole, at its place in the stacking context. atom: 2 for a float and 3 for an inline-block, a flex or grid item or an
  // inline replaced element, which draws all it holds at once in that step of its layer; 0 for any other box. own: the
  // step its own background is drawn in, 1 for a block and 3 for an inline box. The root is a context. The body is
  // one here while its background is the canvas (onCanvas()), which is painted before any negative z-index. Where the root
  // paints its own, the body is a box like any other.
  const LAYER_CHANGE = /(?:^|[\s,])(?:transform|translate|rotate|scale|perspective|filter|backdrop-filter|opacity|mix-blend-mode|clip-path|mask|mask-image|isolation|z-index|position|contain|view-transition-name)(?=$|[\s,])/;
  const stackOf = (e) => {
    const known = paint.stacks.get(e);
    if (known) return known;
    const s = getComputedStyle(e);
    let p = e.parentElement;
    while (p && getComputedStyle(p).display === "contents") p = p.parentElement;
    const item = !!p && /(?:flex|grid)$/.test(getComputedStyle(p).display);
    const positioned = s.position !== "static";
    const set = (v, plain) => !!v && v !== plain;
    const z = positioned || item ? parseInt(s.zIndex, 10) : NaN;
    const context = p === null || onCanvas(e) || !Number.isNaN(z) || /^(?:fixed|sticky)$/.test(s.position) || Number(s.opacity) < 1
      || set(s.mixBlendMode, "normal") || s.isolation === "isolate" || set(s.clipPath, "none") || set(s.maskImage, "none") || set(s.viewTransitionName, "none")
      || set(s.transform, "none") || set(s.translate, "none") || set(s.rotate, "none") || set(s.scale, "none") || set(s.perspective, "none")
      || set(s.filter, "none") || set(s.backdropFilter, "none") || /\b(?:layout|paint|strict|content)\b/.test(s.contain || "") || LAYER_CHANGE.test(s.willChange || "");
    const flow = !/^(?:absolute|fixed)$/.test(s.position);
    const float = flow && !item && set(s.cssFloat, "none");
    const inline = /^inline/.test(s.display);
    const atom = float ? 2 : flow && (item || (inline && s.display !== "inline") || (s.display === "inline" && (REPLACED.test(e.tagName) || e.tagName.toLowerCase() === "svg"))) ? 3 : 0;
    const res = { context, z: Number.isNaN(z) ? 0 : z, stacked: context || positioned, atom, own: inline ? 3 : 1, reordered: item && set(s.order, "0") };
    paint.stacks.set(e, res);
    return res;
  };
  // Whether a is painted before b: true, false, or null where that is not told. Each is { el, ink }: the element's own
  // background and border, or with ink what is drawn on it, its text or its shape.
  // An ancestor's background comes before what it holds, but for a negative z-index in no nearer stacking context.
  // Otherwise the two part below their nearest common ancestor. A side whose outermost stacking context there has a
  // negative z-index goes first: the snapshot numbers a layer before the layers inside it, those with a negative z-index
  // too, though they are drawn under its content. Past that the snapshot's number of the nearest stacked element
  // decides. Within one layer the steps of CSS 2 appendix E do, block backgrounds, floats, then inline content, and
  // the document order within a step. A box whose overflow clips has a number of its own but is drawn with the layer
  // around it, so only stacked elements count.
  const before = (a, b) => {
    const negative = (e, end) => {
      let z = 0;
      for (let x = e; x && x !== end; x = x.parentElement) { const k = stackOf(x); if (k.context) z = k.z; }
      return z < 0;
    };
    if (a.el === b.el) return !a.ink && b.ink ? true : a.ink && !b.ink ? false : null;
    if (a.el.contains(b.el)) return !(negative(b.el, a.el) && !stackOf(a.el).context);
    if (b.el.contains(a.el)) return negative(a.el, b.el) && !stackOf(b.el).context;
    let common = a.el.parentElement;
    while (common && !common.contains(b.el)) common = common.parentElement;
    const under = negative(a.el, common), upper = negative(b.el, common);
    if (under !== upper) return under;
    const layer = (e) => { let x = e; while (x.parentElement && !stackOf(x).stacked) x = x.parentElement; return x; };
    const la = layer(a.el), lb = layer(b.el);
    if (la !== lb) {
      const na = paint.orders[paint.index.get(la)] ?? -1, nb = paint.orders[paint.index.get(lb)] ?? -1;
      return na < 0 || nb < 0 || na === nb ? null : na < nb;
    }
    const step = ({ el, ink }) => {
      let at = { step: ink ? 3 : stackOf(el).own, el };
      for (let x = el; x && x !== common; x = x.parentElement) if (stackOf(x).atom) at = { step: stackOf(x).atom, el: x };
      return at;
    };
    const sa = step(a), sb = step(b);
    if (sa.step !== sb.step) return sa.step < sb.step;
    if (stackOf(sa.el).reordered || stackOf(sb.el).reordered) return null;
    return paint.index.get(sa.el) < paint.index.get(sb.el);
  };
  // Whether what the clips on e's chain of containing blocks leave of it is surely nothing, so that a painter scrolled
  // out of its box is told apart from one that shown() cannot place.
  const offScreen = (e) => {
    const { holders, unknown } = clipHolders(e);
    if (unknown) return false;
    return holders.some((h) => {
      const s = getComputedStyle(h), [b] = boxesOf(h, "padding-box") ?? [];
      const x = s.overflowX !== "visible", y = s.overflowY !== "visible";
      return !!b && [...e.getClientRects()].every((r) => (x && (r.right <= b.left || r.left >= b.right)) || (y && (r.bottom <= b.top || r.top >= b.bottom)));
    });
  };
  // Whether the stroke or the fill of a shape has ink in one of the rectangles, tried at points a pixel apart, or further
  // where there would be more than INK_SAMPLES. True where the shape cannot be asked, as an svg text cannot.
  const INK_SAMPLES = 20000;
  const inkIn = (shape, rects) => {
    const m = typeof shape.isPointInStroke === "function" ? shape.getScreenCTM()?.inverse() : null;
    if (!m) return true;
    const s = getComputedStyle(shape);
    const stroke = s.stroke !== "none" && parseFloat(s.strokeWidth) > 0, fill = s.fill !== "none";
    return rects.some((r) => {
      const w = r.right - r.left, h = r.bottom - r.top;
      const step = Math.max(Math.min(1, w / 2, h / 2), Math.sqrt((w * h) / INK_SAMPLES));
      for (let y = r.top + step / 2; y < r.bottom; y += step) {
        for (let x = r.left + step / 2; x < r.right; x += step) {
          const p = new DOMPoint(x, y).matrixTransform(m);
          if ((stroke && shape.isPointInStroke(p)) || (fill && shape.isPointInFill(p))) return true;
        }
      }
      return false;
    });
  };
  // The painters of sideLayers(), top first, with the opacities they are drawn through applied: { el, groups, layers } in,
  // groups the elements with an opacity below 1 from the outermost in, and { el, layers } out. Such an element is drawn
  // whole, with all it holds, and then once through its opacity. So the layers inside it, those of a group in it put
  // together first, become one layer over nothing, and the opacity goes on that. One layer alone, and layers that do not
  // meet, take the opacity as they are. Layers that meet are put together when each surely paints the same area in one
  // color. Any others would need every part of the place told apart, so they are a picture (null).
  const foldGroups = (items) => {
    const out = [], seen = new Set();
    for (const item of items) {
      const [group] = item.groups;
      if (!group) { out.push({ el: item.el, layers: item.layers }); continue; }
      if (seen.has(group)) continue;
      seen.add(group);
      const inside = foldGroups(items.filter((x) => x.groups[0] === group).map((x) => ({ ...x, groups: x.groups.slice(1) }))).flatMap((x) => x.layers);
      out.push({ el: item.el, layers: throughOpacity(inside, Number(getComputedStyle(group).opacity)) });
    }
    return out;
  };
  const throughOpacity = (layers, opacity) => {
    const faint = (l) => l && { ...l, colors: l.colors.map((v) => [v[0], v[1], v[2], v[3] * opacity]), hides: false };
    const meet = (a, b) => !a?.area || !b?.area || a.area.some((p) => b.area.some((q) => Math.min(p.right, q.right) > Math.max(p.left, q.left) && Math.min(p.bottom, q.bottom) > Math.max(p.top, q.top)));
    if (!layers.some((a, i) => layers.slice(i + 1).some((b) => meet(a, b)))) return layers.map(faint);
    const [first] = layers;
    const same = (a, b) => a === b || (a !== null && b !== null && a.length === b.length && a.every((p, i) => ["left", "right", "top", "bottom"].every((k) => p[k] === b[i][k])));
    if (!layers.every((l) => l && l.fills && l.colors.length === 1 && same(l.area, first.area))) return [null];
    return [faint({ ...first, colors: [layers.map((l) => l.colors[0]).reduceRight((under, c) => blend(c, under), [0, 0, 0, 0])] })];
  };
  // What elements that are neither ancestors nor descendants of el paint under the place, top first: { el, layers },
  // the layers as layersOf() gives them. ink: the place holds el's text or shape, not its own background or border.
  // An element counts when what stays of its box on screen reaches into a rectangle of the place, along both axes, by
  // more than the place may reach out of a box (along()): an inline chip on the next line that meets only the space
  // above or below the glyphs is not under them. What is painted over the place is left out: a scrim or a popup is not a
  // ground. Where the order or the painter's box on screen is not known it is left out too and counted (unknown).
  // The place of an svg shape is its box, which a ring or an open path leaves mostly without ink, so there a painter
  // under part of the box counts only when the stroke or the fill crosses it (inkIn()).
  // A painter that covers part of the place leaves the rest bare, and its layers carry the part it covers as their area
  // (compose()), with fills where the layer surely paints all of that part. An opacity below the common ancestor is
  // applied once to all that is painted inside its element (foldGroups()).
  const sideLayers = (el, ink, place) => {
    const res = { sides: [], unknown: 0 };
    if (paint === null || !place) return res;
    for (const c of paintersAt(place)) {
      if (!place.some((p) => deep(p, c.box)) || c.el.contains(el) || el.contains(c.el)) continue;
      const first = before({ el: c.el, ink: false }, { el, ink });
      if (first === false) continue;
      if (c.shown === undefined) c.shown = shown([...c.el.getClientRects()], c.el, c.el.parentElement, offScreen(c.el) ? [] : null);
      if (first === null || c.shown === null) { res.unknown += 1; continue; }
      if (!place.some((p) => c.shown.some((b) => deep(p, b)))) continue;
      const whole = holds(c.shown, place);
      if (!whole && ink && isShape(el)) {
        const met = place.flatMap((p) => c.shown.map((b) => ({ left: Math.max(p.left, b.left), right: Math.min(p.right, b.right), top: Math.max(p.top, b.top), bottom: Math.min(p.bottom, b.bottom) }))).filter((r) => r.right > r.left && r.bottom > r.top);
        if (!inkIn(el, met)) continue;
      }
      const area = whole ? null : shared(place, c.shown);
      const groups = [];
      for (let x = c.el; x && !x.contains(el); x = x.parentElement) if (Number(getComputedStyle(x).opacity) < 1) groups.unshift(x);
      // Read over the part it covers, so that bare tells whether the layer paints all of that part.
      const layers = layersOf(c.el, false, false, area ?? place, true).map((l) => l && { colors: l.colors, bare: l.bare || !whole, fills: !l.bare, hides: l.hides && whole, area });
      res.sides.push({ el: c.el, groups, layers });
    }
    res.sides.sort((x, y) => (before({ el: x.el, ink: false }, { el: y.el, ink: false }) ? 1 : -1));
    res.sides = foldGroups(res.sides);
    return res;
  };
  // The ancestors of el from start up, each with the sides painted between its background and what stands above it.
  const withSides = (start, sides) => {
    const steps = [];
    let i = 0;
    for (let e = start; e; e = e.parentElement) {
      const upper = [];
      while (i < sides.length && before({ el: e, ink: false }, { el: sides[i].el, ink: false })) upper.push(sides[i++]);
      steps.push({ e, sides: upper });
    }
    if (i < sides.length) steps.push({ e: null, sides: sides.slice(i) });
    return steps;
  };
  // The ground under el in CSS paint order: its own layers when own (only those reaching under a border for a border),
  // then its ancestors', down to the first layer that hides the rest. side: what other elements paint under the place
  // (sideLayers()) goes between them, where it is painted; sides counts those read. faded: under an element that is not fully opaque,
  // or one inside such an element, what lies below shows through, so no layer there hides it. A picture above that
  // layer, or more pairs than MAX_PAIRS (compose()), makes the ground a picture. place: where the text stands, or null
  // (layersOf()).
  const groundUnder = (el, own, border, faded, place = null, side = false) => {
    const layers = [];
    let picture = false, sides = 0;
    const found = side ? sideLayers(el, own, place) : { sides: [], unknown: 0 };
    walk: for (const { e, sides: upper } of withSides(own ? el : el.parentElement, found.sides)) {
      for (const layer of upper.flatMap((x) => x.layers)) {
        sides += 1;
        if (layer === null) { picture = true; continue; }
        layers.push(layer);
        if (layer.hides) break walk;
      }
      if (e === null) break;
      const opaque = !faded || opacityOf(e) === 1;
      for (const layer of layersOf(e, border && e === el, faded, place)) {
        if (layer === null) { picture = true; continue; }
        layers.push(layer);
        if (layer.hides && opaque) break walk;
      }
    }
    const { grounds, capped } = compose(layers);
    return { grounds, picture: picture || capped, sides, unknown: found.unknown };
  };
  // The ground under an element as every value it can read: a gradient contributes each color it paints, its stops
  // and the way between them as readGradient() reads it, so the lowest ratio across the result is the lowest it
  // paints. A picture has no value, so it is reported. A layer hides what lies below it whatever the opacity above it,
  // since inkOn() composites the ink, not the ground, through that opacity. place: where the text or the shape stands
  // (textPlace(), elementPlace()), or null where that is not known. side: also read what elements that are not ancestors
  // paint under it.
  const groundsOf = (el, includeSelf = true, place = null, side = false) => groundUnder(el, includeSelf, false, false, place, side);
  const markGrounds = (el, own, border) => groundUnder(el, own, border, true);
  const measureMarks = (scope, left, label) => {
    const res = { marks: 0, judged: 0, picture: 0, below: [] };
    for (const el of scope.querySelectorAll("*")) {
      const s = getComputedStyle(el);
      const paints = [];
      if (s.outlineStyle === "dashed" && parseFloat(s.outlineWidth) > 0) paints.push({ name: "outline", colors: [s.outlineColor], own: parseFloat(s.outlineOffset) < 0 });
      const sides = SIDES.filter((d) => s[`border${d}Style`] === "dashed" && parseFloat(s[`border${d}Width`]) > 0);
      if (paints.length === 0 && sides.length === 0) continue;
      if (left(el) || !visible(el)) continue;
      const token = markToken(el);
      if (!token) continue;
      const matched = paints.filter((p) => { const c = parse(p.colors[0]); return c && sameColor(c, token); });
      const borderSides = sides.filter((d) => { const c = parse(s[`border${d}Color`]); return c && sameColor(c, token); });
      if (borderSides.length) matched.push({ name: borderSides.map((d) => d.toLowerCase()).join(","), colors: borderSides.map((d) => s[`border${d}Color`]), own: true, border: true });
      if (matched.length === 0) continue;
      res.marks += 1;
      for (const m of matched) {
        const { grounds, picture } = markGrounds(el, m.own, m.border === true);
        if (picture || grounds.length > 1) { res.picture += 1; continue; }
        res.judged += 1;
        const low = m.colors.map((c) => lowest(parse(c), el, grounds)).reduce((x, y) => (y.ratio < x.ratio ? y : x));
        if (low.ratio < 3) res.below.push({ kind: "edge", ratio: +low.ratio.toFixed(2), grade: 3, got: hex(low.got), ground: hex(low.ground), spec: label(el), text: `annotation ${m.name}` });
      }
    }
    return res;
  };

  // A row that reads several paints: every paint is judged on its own lowest ground, against the token on that ground
  // and against the grade. inks are already composited through the opacity above each shape. want is the token value
  // (null when the row has none to compare) and grade is null when the row has none. The record of a token failure
  // is the first paint off the token; the record of a grade failure, or of a pass, is the paint with the lowest ratio.
  const judgeInks = (inks, grounds, want, grade) => {
    let off = 0, first = null, worst = null;
    for (const ink of inks) {
      const low = grounds.reduce((best, ground) => {
        const got = over(ink, ground);
        const rt = ratio(got, ground);
        return !best || rt < best.ratio ? { ratio: rt, got, ground } : best;
      }, null);
      if (want && !near(low.got, over(want, low.ground))) { off += 1; if (!first) first = low; }
      if (!worst || low.ratio < worst.ratio) worst = low;
    }
    const show = (v) => v && { ratio: +v.ratio.toFixed(2), got: hex(v.got), ground: hex(v.ground) };
    return {
      inks: inks.length, off, tokenOk: want ? off === 0 : null,
      gradeOk: grade === null || grade === undefined || !worst || worst.ratio >= grade,
      mismatch: show(first), worst: show(worst),
    };
  };

  // A gallery contract row whose part is an svg: the row's status and the paint it reports. No paint reports none.
  const judgeSvgPart = (el, paint, ground, want, grade, onPaintServer) => {
    const inks = rowInks(el, onPaintServer, paint);
    if (inks.length === 0) return { status: "mismatch", got: "none", ground: hex(ground), inks: 0, off: 0 };
    const j = judgeInks(inks.map(({ ink, shape }) => [ink[0], ink[1], ink[2], ink[3] * opacityOf(shape)]), [ground], want, grade);
    const status = j.off ? "mismatch" : j.gradeOk ? "ok" : "below";
    return { ...(j.off ? j.mismatch : j.worst), status, ...(status === "ok" ? {} : { inks: j.inks, off: j.off }) };
  };

  // A gallery contract row with no token on an svg part: the part paints nothing. It passes when every paint the row
  // reads is none or has no alpha left; a paint server or a value parse() cannot read is not known to paint nothing.
  const judgeNoSvgPaint = (el, paint, ground, onPaintServer) => {
    let unread = null;
    const inks = rowInks(el, () => { onPaintServer(); if (unread === null) unread = "a paint server"; }, paint, (value) => { if (unread === null) unread = value; });
    const base = { ground: hex(ground), expect: "none" };
    if (inks.length) return { ...base, status: "mismatch", got: hex(over([inks[0].ink[0], inks[0].ink[1], inks[0].ink[2], inks[0].ink[3] * opacityOf(inks[0].shape)], ground)), inks: inks.length };
    if (unread !== null) return { ...base, status: "mismatch", got: `unread ${String(unread).slice(0, 40)}` };
    return { ...base, status: "ok", got: "none" };
  };

  const outsideGallery = (el) => el.closest("[data-gallery-page]") === null;
  const where = (el) => {
    const name = (e) => e.tagName.toLowerCase() + (typeof e.className === "string" && e.className.trim() ? "." + e.className.trim().split(/\s+/)[0] : "");
    return el.parentElement ? `${name(el.parentElement)} > ${name(el)}` : name(el);
  };

  // A selector row from the rule file, without its state.
  const alternatives = (selector) => {
    const out = [];
    let depth = 0, cur = "";
    for (const ch of selector) {
      if (ch === "(" || ch === "[") depth += 1;
      if (ch === ")" || ch === "]") depth -= 1;
      if (ch === "," && depth === 0) { out.push(cur.trim()); cur = ""; } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  };
  const pseudoOf = (alt) => (/::(before|after|placeholder)$/.exec(alt) || [])[0] || null;
  const bare = (alt) => alt.replace(/::(before|after|placeholder)$/, "").replace(/:(hover|active|focus-visible|focus)/g, "");
  const pick = (alt) => [...document.querySelectorAll(bare(alt))].filter(outsideGallery);

  // The paint a row names on an element, and what it stands on.
  const paintOf = (row, el, pseudo) => {
    const cs = getComputedStyle(el, pseudo || undefined);
    const edgeInk = () => {
      if (row.id === "focus") return parse(el.tagName === "INPUT" ? cs.borderTopColor : cs.outlineColor);
      for (const side of ["Top", "Bottom", "Left", "Right"]) if (parseFloat(cs[`border${side}Width`]) > 0) return parse(cs[`border${side}Color`]);
      return null;
    };
    // A focus ring drawn inside its element (a negative outline-offset) lies on the element's own fill, as an annotation
    // outline does (measureMarks()). An input's focus border and every other edge row read from the parent.
    const inset = row.id === "focus" && el.tagName !== "INPUT" && parseFloat(cs.outlineOffset) < 0;
    if (row.kind === "edge") return { ink: edgeInk(), ground: groundsOf(el, inset, boxPlace(el)) };
    let ink;
    if (row.kind === "glyph") {
      if (pseudo) ink = parse(cs.borderLeftColor);
      else {
        const inks = rowInks(el, () => {});
        if (inks.length) return { inks, ground: groundsOf(el, true, boxPlace(el), true) };
        ink = parse(cs.color);
      }
    } else if (row.kind === "mark" && !el.textContent.trim()) ink = parse(cs.backgroundColor);
    else ink = parse(cs.color);
    const ground = groundsOf(el, true, elementPlace(el, pseudo), true);
    const own = pseudo ? parse(cs.backgroundColor) : null;
    if (own && own[3] > 0) ground.grounds = ground.grounds.map((g) => over(own, g));
    return { ink, ground };
  };

  const judgeRow = (row, el, pseudo, tokens, theme) => {
    const { ink, inks, ground } = paintOf(row, el, pseudo);
    const want = tokens[row.token] && tokens[row.token][theme] ? parse(tokens[row.token][theme]) : null;
    if (inks) {
      // Every paint of the svg counts. A below record reads the lowest paint, a wrong ink record the first one off.
      const j = judgeInks(inks.map(({ ink: i, shape }) => [i[0], i[1], i[2], i[3] * opacityOf(shape)]), ground.grounds, want, row.grade);
      const shown = j.off ? j.mismatch : j.worst;
      return {
        ...shown, low: j.worst, inks: j.inks, off: j.off, picture: ground.picture,
        inkOk: want ? j.tokenOk : false,
        below: row.grade !== null && !j.gradeOk,
        at: where(el),
      };
    }
    if (!ink || ink[3] === 0) return null;
    const low = lowest(ink, el, ground.grounds);
    return {
      ratio: +low.ratio.toFixed(2), got: hex(low.got), ground: hex(low.ground), picture: ground.picture,
      inkOk: want ? near(low.got, over(want, low.ground)) : false,
      below: row.grade !== null && low.ratio < row.grade,
      at: where(el),
    };
  };

  // The rows of the given states against whatever the page shows now.
  const directText = (el) => [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
  // A text row reads an element that shows text. A family row spans a whole drawing, so it reads the element holding the text.
  const showsText = (row, el, pseudo, family) => pseudo || el.tagName === "INPUT" || (family ? directText(el) : el.textContent.trim() !== "");
  const sameState = (row, o) => o.state === row.state || (row.state === "rest" && o.state === "selected");
  const measureRows = (rows, allRows, family, tokens, theme) => (freshPaint(), rows).map((row) => {
    const res = { id: row.id, found: [], measured: 0, inkHits: 0, results: [] };
    for (const alt of alternatives(row.selector)) {
      const pseudo = pseudoOf(alt);
      const els = pick(alt);
      if (els.length) res.found.push(alt);
      for (const el of els) {
        if (!rowShown(el)) continue;
        if (row.kind === "text" && !showsText(row, el, pseudo, family.includes(row.id))) continue;
        // A graded row does not read the mark or an ornament inside it. Those have their own rows.
        if (row.grade !== null && el.closest("[data-audit-exempt], [data-ink-grade]")) continue;
        const r = judgeRow(row, el, pseudo, tokens, theme);
        if (!r) continue;
        res.measured += 1;
        if (r.inkOk) res.inkHits += 1;
        if (r.below || !r.inkOk || r.picture) {
          // Another row may name this element: .site-nav a also matches the current link. Only a row that reads the same paint
          // in the same state counts: the same kind and pseudo element, and the same state, or a selected row for an element a
          // rest row reads. A selected item's own ink is not excused by the rest ink. The focus row does not count: its ring is
          // drawn only on focus, and its outline color would excuse a frame's text at rest.
          r.otherRow = allRows.some((o) => o !== row && o.kind === row.kind && o.state !== "focus" && sameState(row, o)
            && alternatives(o.selector).some((a) => pseudoOf(a) === pseudo && el.matches(bare(a)) && (judgeRow(o, el, pseudo, tokens, theme) || {}).inkOk));
          res.results.push(r);
        }
      }
    }
    return res;
  });

  // Everything on screen outside a gallery specimen, whether a row names it or not.
  const scan = (scope, { exemptIds, noGradeInks, grades }) => {
    const out = { text: 0, glyph: 0, inputs: 0, svgs: 0, pseudo: 0, below: [], exemptUses: {}, badExempt: [], gradeNone: {}, picture: [], paintServer: 0, sideUnder: 0, sideUnknown: 0 };
    freshPaint();
    const exemptOf = (el) => { const e = el.closest("[data-audit-exempt]"); return e ? e.getAttribute("data-audit-exempt") : null; };
    scope.querySelectorAll("[data-audit-exempt]").forEach((e) => {
      if (!outsideGallery(e)) return;
      const id = e.getAttribute("data-audit-exempt");
      if (!exemptIds.includes(id)) out.badExempt.push({ id, at: where(e) });
      out.exemptUses[id] = (out.exemptUses[id] || 0) + 1;
    });
    const textGrade = (el) => {
      const s = getComputedStyle(el);
      const px = parseFloat(s.fontSize);
      const bold = Number(s.fontWeight) >= 700;
      return px >= grades.displayMinPx || (bold && px >= grades.displayBoldMinPx) ? grades.display : grades.text;
    };
    const judge = (kind, el, ink, grade, text, pseudo, layer, place = null) => {
      if (kind === "text") out.text += 1; else if (kind === "glyph") out.glyph += 1; else out.inputs += 1;
      if (pseudo) out.pseudo += 1;
      const { grounds, picture, sides, unknown } = groundsOf(el, true, place, true);
      if (sides) out.sideUnder += 1;
      if (unknown) out.sideUnknown += 1;
      const own = pseudo ? parse(getComputedStyle(el, pseudo).backgroundColor) : null;
      const mine = own && own[3] > 0 ? grounds.map((g) => over(own, g)) : grounds;
      const used = layer ? mine.map((g) => over(layer, g)) : mine;
      const low = lowest(ink, el, used);
      const marked = el.closest("[data-ink-grade]");
      const native = el.closest(":disabled, [aria-disabled='true']");
      if (marked || native) {
        const why = marked ? marked.getAttribute("data-ink-why") : "disabled";
        // Disabled frees the disabled tokens from a grade, not every ink under a disabled ancestor.
        const free = why !== "disabled" || noGradeInks.some((v) => { const c = parse(v); return c && near(over(c, low.ground), over(ink, low.ground)); });
        if (free) { out.gradeNone[why] = (out.gradeNone[why] || 0) + 1; return; }
      }
      if (picture) { out.picture.push({ at: where(el), text }); return; }
      if (low.ratio < grade) out.below.push({ kind, ratio: +low.ratio.toFixed(2), grade, got: hex(low.got), ground: hex(low.ground), at: where(el), text });
    };
    const skip = (el) => !outsideGallery(el) || el.closest("script, style, noscript, template") !== null;
    const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const t = n.textContent.trim();
      if (!t) continue;
      const el = n.parentElement;
      // Text right inside a closed details is in its hidden slot, though the details itself is rendered.
      if (inClosedSlot(el)) continue;
      if (el.closest("svg") || skip(el) || exemptOf(el) || !visible(el)) continue;
      const ink = parse(textColorOf(el));
      if (!ink || ink[3] === 0) continue;
      judge("text", el, ink, textGrade(el), t.slice(0, 40), undefined, slotFill(el), textPlace(n));
    }
    // Generated text such as a figure label has no text node.
    scope.querySelectorAll("*").forEach((el) => {
      if (el.closest("svg") || skip(el) || exemptOf(el) || !visible(el)) return;
      for (const pseudo of ["::before", "::after"]) {
        const cs = getComputedStyle(el, pseudo);
        if (cs.content === "none" || cs.content === "normal" || cs.content === '""' || cs.display === "none") continue;
        const ink = parse(cs.color);
        if (ink && ink[3] > 0) judge("text", el, ink, grades.text, cs.content.slice(0, 40), pseudo);
      }
    });
    scope.querySelectorAll("input:not([type=checkbox]):not([type=radio]), textarea").forEach((el) => {
      if (skip(el) || exemptOf(el) || !visible(el)) return;
      const empty = !el.value;
      if (empty && !el.placeholder) return;
      const ink = parse(getComputedStyle(el, empty ? "::placeholder" : undefined).color);
      if (ink && ink[3] > 0) judge("input", el, ink, grades.text, (el.value || el.placeholder).slice(0, 40), undefined, undefined, elementPlace(el));
    });
    scope.querySelectorAll("svg").forEach((el) => {
      if (skip(el) || exemptOf(el) || !visible(el)) return;
      out.svgs += 1;
      svgInks(el, () => { out.paintServer += 1; }).forEach(({ shape, ink }) => {
        const isText = shape.tagName.toLowerCase() === "text";
        judge(isText ? "text" : "glyph", shape, ink, isText ? grades.text : grades.nonText, isText ? shape.textContent.trim().slice(0, 40) : where(el), undefined, undefined, elementPlace(shape));
      });
    });
    return out;
  };

  // For a pointer or press row: which element takes the pointer, and which is measured.
  const aim = (alt) => {
    const m = /^(.*?):(hover|active)(.*)$/.exec(bare.length ? alt : alt);
    const head = m ? m[1] : bare(alt);
    const tail = m ? m[3] : "";
    const candidates = [...document.querySelectorAll(head)].filter((e) => outsideGallery(e) && (m ? rowShown(e) : true));
    const el = candidates.find((e) => !e.matches("[aria-current]")) || candidates[0];
    if (!el) return null;
    const pseudo = pseudoOf(alt);
    const part = tail.replace(/::(before|after|placeholder)$/, "").trim();
    const target = part ? el.querySelector(part) : el;
    if (!target) return null;
    const pointer = m ? el : el.parentElement;
    pointer.scrollIntoView({ block: "center", behavior: "instant" });
    const r = pointer.getBoundingClientRect();
    window.__aimed = { pointer, target, pseudo };
    // With no pointer state in the selector the row is shown by the box around it, so aim at that box's corner.
    return m ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: r.left + 2, y: r.top + 2 };
  };
  const measureAimed = (row, tokens, theme) => {
    // An edge row reads ancestors alone, so it can run on the snapshot of an earlier row.
    if (row.kind !== "edge") freshPaint();
    const { pointer, target, pseudo } = window.__aimed;
    const reached = pointer.matches(":hover");
    if (!reached || !rowShown(target)) return { reached, measured: false };
    const r = judgeRow(row, target, pseudo, tokens, theme);
    return r ? { reached, measured: true, ...r } : { reached, measured: false };
  };
  // Whether a focus ring stays inside the overflow clips around its element. A rounded rectangle is { left, top, right,
  // bottom, radii }, in viewport pixels, with radii the [horizontal, vertical] radius of its top left, top right, bottom
  // right and bottom left corners, or null for square corners. axes: along which of x and y it bounds a point; only a
  // rectangle bounding both has its corners rounded.
  const inRound = (x, y, b, axes = [true, true]) => {
    if (axes[0] && (x < b.left || x > b.right)) return false;
    if (axes[1] && (y < b.top || y > b.bottom)) return false;
    if (!(axes[0] && axes[1]) || !b.radii) return true;
    const corners = [[b.left, b.top, 1, 1], [b.right, b.top, -1, 1], [b.right, b.bottom, -1, -1], [b.left, b.bottom, 1, -1]];
    return corners.every(([cx, cy, dx, dy], i) => {
      const [rx, ry] = b.radii[i];
      if (!(rx > 0 && ry > 0)) return true;
      const ox = cx + dx * rx, oy = cy + dy * ry;
      if ((x - ox) * dx >= 0 || (y - oy) * dy >= 0) return true;
      return ((x - ox) / rx) ** 2 + ((y - oy) / ry) ** 2 <= 1;
    });
  };
  // The pixels of a ring's band, the centres of the screen's pixels inside one band's outer edge and outside that band's
  // inner edge, counted once however many bands hold them, and how many of them lie outside one clip or more (lost).
  // per: how many each clip takes on its own, so the counts can add up to more than lost where two clips take the same
  // pixel. bands: [{ inner, outer }]; clips: [{ rect, axes }], one for each clipping ancestor.
  const ringClipLoss = (bands, clips) => {
    const per = clips.map(() => 0);
    if (bands.length === 0) return { band: 0, lost: 0, per };
    const edge = (side, pick) => pick(...bands.map((b) => b.outer[side]));
    const x0 = Math.floor(edge("left", Math.min)), x1 = Math.ceil(edge("right", Math.max));
    const y0 = Math.floor(edge("top", Math.min)), y1 = Math.ceil(edge("bottom", Math.max));
    let band = 0, lost = 0;
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        const px = x + 0.5, py = y + 0.5;
        if (!bands.some((b) => inRound(px, py, b.outer) && !inRound(px, py, b.inner))) continue;
        band += 1;
        let out = false;
        clips.forEach((c, i) => { if (!inRound(px, py, c.rect, c.axes)) { per[i] += 1; out = true; } });
        if (out) lost += 1;
      }
    }
    return { band, lost, per };
  };
  const CORNERS = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"];
  // A corner's computed radius as [horizontal, vertical] in the element's own pixels, or null where it is not a length.
  // box: the element's border box { w, h } in its own pixels, which turns a percentage into a length, of w across and
  // of h down; without it a percentage is not a length either.
  const RADIUS_PX = /^(?:\d+(?:\.\d+)?(?:e[+-]?\d+)?px|0)$/, RADIUS_PCT = /^\d+(?:\.\d+)?(?:e[+-]?\d+)?%$/;
  const radiusOf = (s, corner, box = null) => {
    const parts = (s[`border${corner}Radius`] || "0px").trim().split(/\s+/);
    const used = (p, side) => (RADIUS_PX.test(p) ? parseFloat(p) : box && RADIUS_PCT.test(p) ? (parseFloat(p) / 100) * side : null);
    const [ph, pv = ph] = parts;
    const h = used(ph, box?.w), v = used(pv, box?.h);
    return h === null || v === null ? null : [h, v];
  };
  // The band a focus outline paints, one { inner, outer } for each fragment of the element's box: the border box grown
  // by the outline's offset, and by its offset and width. A ring around square corners is square; around rounded ones
  // it takes the radius grown the same way, which is checked against Chromium's paint only for one radius at every
  // corner, no more than half of each side so CSS does not cut it down, and an offset that is not negative
  // (contrast-browser.test.mjs), so any other rounded ring is not known.
  const ringBand = (el) => {
    const scale = scaleOf(el);
    if (!scale) return { unknown: `${where(el)} is turned or skewed` };
    const frags = boxesOf(el, "border-box") ?? [];
    if (frags.length === 0) return { unknown: `${where(el)} has no box` };
    const s = getComputedStyle(el);
    const width = parseFloat(s.outlineWidth) || 0, offset = parseFloat(s.outlineOffset) || 0;
    const radii = CORNERS.map((c) => radiusOf(s, c));
    if (radii.some((r) => !r)) return { unknown: `a corner radius of ${where(el)} is not a length` };
    let r = 0;
    if (radii.some(([h, v]) => h > 0 || v > 0)) {
      r = radii[0][0];
      if (!radii.every(([h, v]) => h === r && v === r) || offset < 0) return { unknown: `the rounded ring of ${where(el)} is a shape not checked against the paint` };
    }
    const [sx, sy] = scale;
    // Screen coordinates carry float error. Within the slack the radius is taken at the size CSS uses.
    const RADIUS_SLACK = 0.01;
    if (r > 0 && frags.some((f) => 2 * r > (f.right - f.left) / sx + RADIUS_SLACK || 2 * r > (f.bottom - f.top) / sy + RADIUS_SLACK)) return { unknown: `the corner radius of ${where(el)} is cut down to fit its box, a ring not checked against the paint` };
    if (r > 0) r = Math.min(r, ...frags.flatMap((f) => [(f.right - f.left) / sx / 2, (f.bottom - f.top) / sy / 2]));
    const grow = (f, d, radius) => ({
      left: f.left - d * sx, right: f.right + d * sx, top: f.top - d * sy, bottom: f.bottom + d * sy,
      radii: radius > 0 ? CORNERS.map(() => [radius * sx, radius * sy]) : null,
    });
    return { bands: frags.map((f) => ({ inner: grow(f, offset, r && Math.max(0, r + offset)), outer: grow(f, offset + width, r && Math.max(0, r + offset + width)) })) };
  };
  // Which ancestors clip el: those on its chain of containing blocks whose overflow is not visible on an axis, or that
  // contain paint. An absolute box skips ancestors up to one that holds it (positioned, or with a transform, perspective,
  // filter or containment), a fixed box up to one that holds it without position. An ancestor with a property that may
  // also hold such a box (the separate transform properties, backdrop-filter, will-change, container-type,
  // content-visibility) leaves the chain not known from there; that matters only where that ancestor or one above it
  // can clip. The root, and the body whose overflow goes to the viewport, clip nothing here, nor does a box-less
  // ancestor or a non-replaced inline one.
  const CONTAIN_PAINT = /\b(?:paint|strict|content)\b/;
  const holdsFixed = (s) => (s.transform && s.transform !== "none") || (s.perspective && s.perspective !== "none") ||
    (s.filter && s.filter !== "none") || /\b(?:layout|paint|strict|content)\b/.test(s.contain || "");
  const holdsAbsolute = (s) => s.position !== "static" || holdsFixed(s);
  const UNSURE_HOLDERS = [["translate", "none"], ["rotate", "none"], ["scale", "none"], ["backdropFilter", "none"], ["willChange", "auto"], ["containerType", "normal"], ["contentVisibility", "visible"]];
  const mayHold = (s) => UNSURE_HOLDERS.some(([k, plain]) => s[k] && s[k] !== plain);
  const mayClip = (s) => s.overflowX !== "visible" || s.overflowY !== "visible" || CONTAIN_PAINT.test(s.contain || "");
  const clipHolders = (el) => {
    const root = document.documentElement;
    const rs = root && getComputedStyle(root);
    const bodyToViewport = rs && rs.overflowX === "visible" && rs.overflowY === "visible";
    const plain = (a) => a === root || (a === document.body && bodyToViewport);
    const holders = [];
    let pos = getComputedStyle(el).position;
    for (let a = el.parentElement; a && a !== root; a = a.parentElement) {
      const s = getComputedStyle(a);
      if (s.display === "contents") continue;
      if (pos === "absolute" || pos === "fixed") {
        if (!(pos === "absolute" ? holdsAbsolute(s) : holdsFixed(s))) {
          if (!mayHold(s)) continue;
          for (let b = a; b && b !== root; b = b.parentElement) {
            const bs = getComputedStyle(b);
            if (bs.display === "contents") continue;
            if (!plain(b) && mayClip(bs)) return { holders, unknown: `whether ${where(a)} holds an ${pos} box is not known` };
          }
          return { holders };
        }
      }
      pos = s.position;
      if (plain(a) || !mayClip(s)) continue;
      if (s.display === "inline" && a.namespaceURI !== "http://www.w3.org/2000/svg" && !REPLACED.test(a.tagName)) continue;
      holders.push(a);
    }
    return { holders };
  };
  // The clip of one ancestor: its padding box, less a scrollbar where one takes room, rounded by its inner radii where
  // it clips both axes. A scrollbar takes room where the box scrolls along that axis and its offset and client sizes,
  // less the rounded border, differ by 2px or more: a 1px difference can come of rounding the two sizes apart.
  const clipOf = (a) => {
    const s = getComputedStyle(a);
    const paint = CONTAIN_PAINT.test(s.contain || "");
    if (!paint && ((s.overflowX === "clip" && s.overflowY === "visible") || (s.overflowX === "visible" && s.overflowY === "clip"))) return { unknown: `${where(a)} clips one axis and shows the other` };
    if (s.overflowClipMargin && s.overflowClipMargin !== "0px") return { unknown: `${where(a)} has an overflow clip margin` };
    const scale = scaleOf(a);
    const boxes = boxesOf(a, "padding-box");
    if (!scale || !boxes || boxes.length === 0) return { unknown: `the box of ${where(a)} is not known` };
    if (boxes.length > 1) return { unknown: `${where(a)} is broken into ${boxes.length} boxes` };
    const [sx, sy] = scale;
    const axes = [s.overflowX !== "visible" || paint, s.overflowY !== "visible" || paint];
    const border = (d) => parseFloat(s[`border${d}Width`]) || 0;
    const rect = { ...boxes[0], radii: null };
    const scrolls = (o, more) => o === "scroll" || (o === "auto" && more);
    const barY = a.offsetWidth - a.clientWidth - Math.round(border("Left") + border("Right"));
    const barX = a.offsetHeight - a.clientHeight - Math.round(border("Top") + border("Bottom"));
    if (barY >= 2 && scrolls(s.overflowY, a.scrollHeight > a.clientHeight)) {
      if (s.direction === "rtl") rect.left += barY * sx; else rect.right -= barY * sx;
    }
    if (barX >= 2 && scrolls(s.overflowX, a.scrollWidth > a.clientWidth)) rect.bottom -= barX * sy;
    if (axes[0] && axes[1]) {
      const [f] = a.getClientRects();
      const w = (f.right - f.left) / sx, h = (f.bottom - f.top) / sy;
      const radii = CORNERS.map((c) => radiusOf(s, c, { w, h }));
      if (radii.some((r) => !r)) return { unknown: `a corner radius of ${where(a)} is not a length` };
      if (radii.some(([h, v]) => h > 0 || v > 0)) {
        // Radii that add up to more than a side are scaled down together, as CSS does.
        const [tl, tr, br, bl] = radii;
        const sums = [[w, tl[0] + tr[0]], [w, bl[0] + br[0]], [h, tl[1] + bl[1]], [h, tr[1] + br[1]]];
        const k = Math.min(1, ...sums.filter(([, sum]) => sum > 0).map(([side, sum]) => side / sum));
        const sides = [["Left", "Top"], ["Right", "Top"], ["Right", "Bottom"], ["Left", "Bottom"]];
        rect.radii = radii.map(([rh, rv], i) => [Math.max(0, rh * k - border(sides[i][0])) * sx, Math.max(0, rv * k - border(sides[i][1])) * sy]);
      }
    }
    return { by: a, rect, axes };
  };
  // Whether el's focus outline is cut by an ancestor's overflow clip: null where no ancestor clips it or none of its
  // band is lost; { lost, band, by } where some is, lost counting the band pixels outside one clip or more and by naming
  // the ancestor that takes the most; { unknown } where an ancestor can clip it but what it cuts cannot be worked out.
  const ringClip = (el) => {
    const { holders, unknown } = clipHolders(el);
    if (unknown) return { unknown };
    if (holders.length === 0) return null;
    const last = holders[holders.length - 1];
    for (let e = el; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if ((s.clip && s.clip !== "auto") || (s.clipPath && s.clipPath !== "none") || (s.maskImage && s.maskImage !== "none")) return { unknown: `${where(e)} is clipped or masked` };
      if (e === last) break;
    }
    const ring = ringBand(el);
    if (ring.unknown) return ring;
    const clips = [];
    for (const a of holders) {
      const c = clipOf(a);
      if (c.unknown) return c;
      clips.push(c);
    }
    const { band, lost, per } = ringClipLoss(ring.bands, clips);
    if (lost === 0) return null;
    return { lost, band, by: where(clips[per.indexOf(Math.max(...per))].by) };
  };
  // A reading of an outline that paints carries its clip: not an input, which shows focus by its border, and an outline
  // whose color, through the element's and its ancestors' opacity, is not transparent. The reading is kept as it is.
  const withClip = (el, r) => {
    if (!r || el.tagName === "INPUT") return r;
    const cs = getComputedStyle(el);
    const ink = parse(cs.outlineColor);
    if (cs.outlineStyle === "none" || !(parseFloat(cs.outlineWidth) > 0) || !ink || !(ink[3] * opacityOf(el) > 0)) return r;
    const clipped = ringClip(el);
    return clipped ? { ...r, clipped } : r;
  };
  // frames: the selectors of the scroll frames this page samples. A frame must show its ring: a focus-visible outline that
  // is not none and has a width. A frame with the ring off or no paint is a wrong ink record, not a skip, so the next frame
  // of its kind cannot hide it. Other stops keep the row's reading, as an input shows focus by its border.
  // framesOnly: past the ordinary stops, any other stop is left unjudged. A reading of a painted outline carries
  // clipped where an ancestor's overflow cuts the ring (withClip(), ringClip()).
  const measureFocus = (row, tokens, theme, frames = [], framesOnly = false) => {
    const el = document.activeElement;
    if (!el || el === document.body || !outsideGallery(el) || !el.matches(row.selector)) return null;
    const frame = frames.find((f) => el.matches(f)) ?? null;
    if (!frame) return framesOnly ? null : withClip(el, judgeRow(row, el, null, tokens, theme));
    const cs = getComputedStyle(el);
    const ringOn = el.matches(":focus-visible") && cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0;
    const r = ringOn ? judgeRow(row, el, null, tokens, theme) : null;
    return r ? withClip(el, { ...r, frame }) : { frame, at: where(el), got: "none", ground: "none", ratio: 0, inkOk: false, below: false };
  };

  return { selectParts, validateParts, expectedTheme, parse, over, ratio, hex, near, overlays, opacityOf, visible, svgInks, shapeInks, rowInks, rowShown, judgeInks, judgeSvgPart, judgeNoSvgPaint, inkOn, measureRows, scan, alternatives, pseudoOf, bare, pick, aim, measureAimed, measureFocus, inRound, ringClipLoss, ringBand, ringClip, measureMarks, inClosedSlot, textColorOf, slotFill, compose, setPaint, hasPaint, freshPaint, sideLayers, withSides, meetsPainter, textPlace, elementPlace, boxPlace };
}

export const installPageLib = (tab) => tab.addScriptTag({ content: `window.__contrast = (${pageLib})();` });

// The elements of a DOMSnapshot in the order of querySelectorAll("*") on its page, with the paint order of each, -1 for
// one without a layout node. The snapshot also lists what that call leaves out: generated boxes (pseudoType), what is in a
// shadow root (shadowRootType) and a template's content (under a nodeType 11). A frame's document is a document of its own.
export function elementOrders({ documents, strings }) {
  const { nodes, layout } = documents[0];
  const orderAt = new Map(layout.nodeIndex.map((node, i) => [node, layout.paintOrders[i]]));
  const extra = new Set([...(nodes.pseudoType?.index ?? []), ...(nodes.shadowRootType?.index ?? [])]);
  const outside = [];
  const names = [], orders = [];
  nodes.nodeType.forEach((type, i) => {
    outside[i] = type === 11 || extra.has(i) || (nodes.parentIndex[i] >= 0 && outside[nodes.parentIndex[i]]);
    if (type !== 1 || outside[i]) return;
    names.push(strings[nodes.nodeName[i]]);
    orders.push(orderAt.get(i) ?? -1);
  });
  return { names, orders };
}

// Gives the page library the paint order of what the tab shows now, so call it after installPageLib(), which starts the
// library anew, and right before the measurement. The page can change between the snapshot and the reading of it, so a
// snapshot that does not match is taken once more.
export async function installPaint(tab) {
  const session = await tab.context().newCDPSession(tab);
  try {
    for (let i = 0; ; i += 1) {
      const paint = elementOrders(await session.send("DOMSnapshot.captureSnapshot", { computedStyles: [], includePaintOrder: true }));
      try {
        await tab.evaluate((p) => window.__contrast.setPaint(p), paint);
        return;
      } catch (error) {
        if (i > 0) throw error;
      }
    }
  } finally {
    await session.detach();
  }
}

// The Node runner indexes contract definitions and browser results by the same row identity.
const contractRowKey = ({ component, contract, state, host, part }) => `${component ?? contract}|${state}|${host}|${part}`;

export function missingCellRows(contractRows, measuredRows) {
  // Every measurement result covers the row, including an unlocated part.
  const seen = new Set(measuredRows.map(contractRowKey));
  return [...new Set(contractRows.map(contractRowKey))].filter((key) => !seen.has(key));
}

const SETTLE_LIMIT_MS = 30000;

// A style change reaches the computed value only through the frames of its transition. The reduced motion rule leaves a
// 0.01ms transition on every property, so this holds for all of them, and a loaded machine can take far longer than that
// to draw the next frame. Until then a read returns the old ink, or an oklab() value when the ink comes from color-mix,
// which parse cannot read. So wait for the condition, not for a time. An endless animation, such as a blinking cursor,
// has no end to wait for, so it is left out. A page that never settles fails the check.
export const stylesSettled = (tab) => tab.evaluate(async (limit) => {
  const deadline = performance.now() + limit;
  for (;;) {
    const running = document.getAnimations().filter((a) => a.playState === "running" && a.effect.getComputedTiming().endTime !== Infinity);
    if (running.length === 0) return;
    if (performance.now() > deadline) throw new Error(`styles still moving after ${limit}ms: ${running.slice(0, 5).map((a) => a.transitionProperty || a.animationName).join(", ")}`);
    await new Promise(requestAnimationFrame);
  }
}, SETTLE_LIMIT_MS);
