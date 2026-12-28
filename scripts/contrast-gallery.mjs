// The gallery page measurement. It runs in the page through tab.evaluate, so it reads only its arguments, the page and
// window.__contrast (contrast-page.mjs), and the tests can run it against a stand-in DOM.

// Runs in the page. Colors round per channel to 8 bits and a translucent layer composites source-over, as RULES.md says.
export function measureGallery({ rows, tokens, grades, partMap, exemptIds, noGradeTokens, theme }) {
  const { selectParts, validateParts, expectedTheme, parse, over, ratio, hex, near, overlays, visible, inkOn, inClosedSlot, textColorOf, slotFill, compose, hasPaint, freshPaint, sideLayers, withSides, meetsPainter, textPlace, elementPlace, boxPlace } = window.__contrast;
  freshPaint();
  // The ground under an element: its own fill and overlays, then each ancestor's, down to the first opaque fill, with
  // what other elements paint under the place in between (sideLayers() in contrast-page.mjs). color is the one
  // ground of the layers over the whole place, each with its first color. alts holds the other grounds, when a layer covers
  // only part of the place or has several colors: compose() in contrast-page.mjs puts every color of a layer on each
  // ground below it, and keeps the grounds below a partial one. A partial fill of another element carries the area it
  // covers, so partial fills are read together only where they lie on each other, and one that surely paints all of its
  // area takes that area from the partial fills below it. Pieces of one color are joined before their depth is measured,
  // so a band of one color counts even where another fill covers a part of it. Fills under one opacity that sideLayers()
  // cannot put together exactly come as null, a picture.
  // The grounds can double with each partial layer, so past its limit (MAX_PAIRS, 8192, set there by scan time) the ground
  // is a picture. place is null where it is not known or no snapshot was taken, and then ancestors alone are read.
  // includeSelf false reads under el's own box, not under its text.
  const groundOf = (el, includeSelf = true, place = null) => {
    const layers = [];
    let picture = false, sides = 0;
    const found = sideLayers(el, includeSelf, place);
    walk: for (const { e, sides: upper } of withSides(includeSelf ? el : el.parentElement, found.sides)) {
      for (const layer of upper.flatMap((x) => x.layers)) {
        sides += 1;
        if (layer === null) { picture = true; continue; }
        layers.push(layer);
        if (layer.hides) break walk;
      }
      if (e === null) break;
      const s = getComputedStyle(e);
      if (s.backgroundImage !== "none") picture = true;
      overlays(e).forEach((c) => layers.push({ colors: [c], bare: false }));
      const c = parse(s.backgroundColor);
      if (c && c[3] > 0) { layers.push({ colors: [c], bare: false }); if (c[3] >= 1) break; }
    }
    const color = layers.filter((l) => !l.bare).reduceRight((under, l) => over(l.colors[0], under), [255, 255, 255, 1]);
    let alts = [];
    if (layers.some((l) => l.bare || l.colors.length > 1)) {
      const { grounds, capped } = compose(layers);
      if (capped) picture = true;
      alts = grounds.filter((g) => hex(g) !== hex(color));
      // A partial fill of the ground's own color is still listed (sidePartial).
      if (alts.length === 0) alts = [color];
    }
    return { color, alts, picture, sides, unknown: found.unknown };
  };
  // The place of a reading outside the cells, only where another element's fill meets it: nothing else here reads it.
  const placeOf = (read, node) => (meetsPainter(node) ? read(node) : null);
  const out = { cells: 0, rows: [], diagnostics: [], text: 0, svgs: 0, emptySvgs: 0, glyph: 0, inputs: 0, below: [], exemptUses: {}, badExempt: [], gradeNone: [], picture: 0, paintServer: 0, sideUnder: 0, sideUnknown: 0, sidePartial: [] };
  const svgInks = (svg) => window.__contrast.svgInks(svg, () => { out.paintServer += 1; });

  const label = (el) => {
    const spec = el.closest("[data-spec]");
    return spec ? spec.getAttribute("data-spec") : "";
  };

  // Frozen cells
  const cells = Array.from(document.querySelectorAll("[data-gallery-page] [data-contract]"));
  out.cells = cells.length;
  cells.forEach((cell) => {
    const { contract, state, host } = cell.dataset;
    const spec = label(cell);
    const view = cell.closest("[data-view]")?.getAttribute("data-view") ?? "";
    const location = { contract, state, host, spec, view };
    const matching = rows.filter((r) => r.component === contract && r.state === state && r.host === host);
    const value = cell.getAttribute("data-parts");
    const { parts, error } = validateParts(value, matching);
    if (error) {
      out.diagnostics.push({ ...location, value, error });
      return;
    }
    const name = expectedTheme(cell, theme);
    selectParts(matching, parts).forEach((r) => {
      const map = (partMap[contract] && partMap[contract][r.part]) || {};
      const sel = map.sel || `[data-part="${r.part}"]`;
      const el = sel === ":cell" ? cell : cell.querySelector(sel);
      const want = tokens[r.token] && tokens[r.token][name];
      const role = grades[r.role] || {};
      const base = { ...location, part: r.part, token: r.token, role: r.role, grade: role.grade };
      if (!el) { out.rows.push({ ...base, status: "unlocated" }); return; }
      const cs = getComputedStyle(el, map.pseudo);
      let prop = map.prop;
      if (!prop) {
        if (r.part === "ring") prop = "outlineColor";
        else if (role.kind === "edge") {
          const bw = parseFloat(cs.borderTopWidth) > 0 ? "borderTopColor" : parseFloat(cs.borderBottomWidth) > 0 ? "borderBottomColor" : parseFloat(cs.borderLeftWidth) > 0 ? "borderLeftColor" : parseFloat(cs.borderRightWidth) > 0 ? "borderRightColor" : "backgroundColor";
          prop = bw;
        } else if (el.tagName.toLowerCase() === "svg" || el.querySelector("svg")) prop = "svg";
        else prop = "color";
      }
      const shadow = () => { const m = /(rgba?\([^)]+\)|color\([^)]+\))/.exec(cs.boxShadow); return m ? parse(m[1]) : null; };
      // An edge, a ring or a filled part stands on what is under it, not on itself.
      const ownFill = /^(border|outline|shadow|backgroundColor)/.test(prop);
      const under = ownFill ? groundOf(el, false, hasPaint() ? boxPlace(el) : null) : groundOf(el, true, hasPaint() ? elementPlace(el, map.pseudo) : null);
      const ground = under.color;
      if (under.sides) out.sideUnder += 1;
      if (under.unknown) out.sideUnknown += 1;
      // The row compares its token on one ground, so what covers part of it is listed, not judged.
      if (under.alts.length) out.sidePartial.push({ ...base, ground: hex(ground), partial: [...new Set(under.alts.map(hex))] });
      // A row with no token says the part paints nothing in this state (contrast-page.test.mjs, "a contract row without
      // a token"). A value parse() cannot read is a read failure, not nothing. A shadow is nothing only when the
      // computed value is none: any layer list, transparent or not, is reported as it stands.
      if (r.token === null) {
        if (prop === "svg") {
          out.rows.push({ ...base, ...window.__contrast.judgeNoSvgPaint(el, map.paint, ground, () => { out.paintServer += 1; }) });
          return;
        }
        if (prop === "shadow") {
          const none = cs.boxShadow === "none";
          out.rows.push({ ...base, status: none ? "ok" : "mismatch", got: none ? "none" : String(cs.boxShadow), expect: "none", ground: hex(ground) });
          return;
        }
        const nothing = prop === "outlineColor" && (cs.outlineStyle === "none" || parseFloat(cs.outlineWidth) === 0);
        const raw = nothing ? null : parse(cs[prop]);
        const none = nothing || (raw !== null && raw[3] === 0);
        const got = none ? "none" : raw ? hex(inkOn(raw, el, ground)) : `unread ${String(cs[prop]).slice(0, 40)}`;
        out.rows.push({ ...base, status: none ? "ok" : "mismatch", got, expect: "none", ground: hex(ground) });
        return;
      }
      if (r.part === "ring" && prop === "outlineColor" && cs.outlineStyle === "none") { out.rows.push({ ...base, status: "mismatch", got: "none", expect: want }); return; }
      let row;
      if (prop === "svg") {
        // Every paint the part draws is judged: the svg's own shapes, the shape the row picks, or every svg inside
        // the element (judgeSvgPart in contrast-page.mjs). map.paint keeps only the stroke or only the fill.
        const res = window.__contrast.judgeSvgPart(el, map.paint, ground, want ? parse(want) : null, role.grade || null, () => { out.paintServer += 1; });
        row = { ...base, ...res, expect: want };
      } else {
        const raw = prop === "shadow" ? shadow() : parse(cs[prop]);
        if (!raw || raw[3] === 0) { out.rows.push({ ...base, status: "mismatch", got: "none", expect: want, ground: hex(ground) }); return; }
        const got = inkOn(raw, el, ground);
        const exp = want && parse(want) ? over(parse(want), ground) : null;
        const rt = ratio(got, ground);
        row = { ...base, got: hex(got), expect: want, ground: hex(ground), ratio: +rt.toFixed(2) };
        if (exp && !near(got, exp)) row.status = "mismatch";
        else if (role.grade && rt < role.grade) row.status = "below";
        else row.status = "ok";
      }
      out.rows.push(row);
    });
  });

  // Everything else on the page
  const scope = document.querySelector("[data-gallery-page]");
  const skip = (el) => el.closest("[data-contract]") !== null;
  const exemptOf = (el) => {
    const e = el.closest("[data-audit-exempt]");
    return e ? e.getAttribute("data-audit-exempt") : null;
  };
  scope.querySelectorAll("[data-audit-exempt]").forEach((e) => {
    const id = e.getAttribute("data-audit-exempt");
    if (!exemptIds.includes(id)) out.badExempt.push({ id, spec: label(e) });
    out.exemptUses[id] = (out.exemptUses[id] || 0) + 1;
  });
  // A specimen can pin the other theme on its own box, so the no-grade values follow the nearest data-theme.
  const noGradeValues = (el) => {
    const name = expectedTheme(el, theme);
    return noGradeTokens.map((t) => tokens[t] && tokens[t][name]).filter(Boolean).map((v) => parse(v)).filter(Boolean);
  };
  // layer is a fill painted between the element's ground and its ink, such as a details slot's own background.
  // place: where the ink stands (textPlace(), elementPlace()). Of the grounds there, the one with the lowest ratio counts.
  const judge = (kind, el, ink, grade, text, layer, place = null) => {
    if (kind === "text") out.text += 1; else if (kind === "glyph") out.glyph += 1; else out.inputs += 1;
    const marked = el.closest("[data-ink-grade]");
    const native = el.closest(":disabled, [aria-disabled='true']");
    const { color, alts, picture, sides, unknown } = groundOf(el, true, place);
    if (sides) out.sideUnder += 1;
    if (unknown) out.sideUnknown += 1;
    const { ground, got, rt } = [color, ...alts].map((under) => {
      const g = layer ? over(layer, under) : under;
      const drawn = inkOn(ink, el, g);
      return { ground: g, got: drawn, rt: ratio(drawn, g) };
    }).reduce((low, x) => (x.rt < low.rt ? x : low));
    if (marked || native) {
      const why = marked ? marked.getAttribute("data-ink-why") : "disabled";
      // Disabled frees the disabled tokens from a grade, not every ink under a disabled ancestor.
      const noGrade = why !== "disabled" || noGradeValues(el).some((v) => near(over(v, ground), over(ink, ground)));
      if (noGrade) { out.gradeNone.push({ why, spec: label(el) }); return; }
    }
    if (picture) { out.picture += 1; return; }
    if (rt < grade) out.below.push({ kind, ratio: +rt.toFixed(2), grade, got: hex(got), ground: hex(ground), spec: label(el), text });
  };
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.textContent.trim();
    if (!t) continue;
    const el = n.parentElement;
    // Text right inside a closed details is in its hidden slot, as in the site scan.
    if (inClosedSlot(el)) continue;
    if (el.closest("svg") || skip(el) || exemptOf(el) || !visible(el)) continue;
    const ink = parse(textColorOf(el));
    if (!ink || ink[3] === 0) continue;
    judge("text", el, ink, 4.5, t.slice(0, 40), slotFill(el), placeOf(textPlace, n));
  }
  scope.querySelectorAll("input:not([type=checkbox]):not([type=radio]), textarea").forEach((el) => {
    if (skip(el) || exemptOf(el) || !visible(el)) return;
    const empty = !el.value;
    const ink = parse(getComputedStyle(el, empty && el.placeholder ? "::placeholder" : undefined).color);
    if (empty && !el.placeholder) return;
    if (ink) judge("input", el, ink, 4.5, (el.value || el.placeholder).slice(0, 40), undefined, placeOf(elementPlace, el));
  });
  scope.querySelectorAll("svg").forEach((el) => {
    if (skip(el) || exemptOf(el) || !visible(el)) return;
    out.svgs += 1;
    const inks = svgInks(el);
    if (inks.length === 0) out.emptySvgs += 1;
    inks.forEach(({ shape, ink }) => {
      const isText = shape.tagName.toLowerCase() === "text";
      judge(isText ? "text" : "glyph", shape, ink, isText ? 4.5 : 3, isText ? shape.textContent.trim().slice(0, 40) : el.getAttribute("aria-label") || shape.getAttribute("class") || "svg", undefined, placeOf(elementPlace, shape));
    });
  });
  // The dashed annotation marks (measureMarks in contrast-page.mjs), outside the frozen cells and exemptions.
  const marks = window.__contrast.measureMarks(scope, (el) => skip(el) || exemptOf(el) !== null, label);
  out.marks = marks.marks;
  out.marksJudged = marks.judged;
  out.marksPicture = marks.picture;
  marks.below.forEach((b) => out.below.push(b));
  out.hscroll = document.documentElement.scrollWidth > document.documentElement.clientWidth;
  return out;
}
