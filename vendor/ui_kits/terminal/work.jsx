import React from "react";
import { Icon as MdI } from "../../components/core/Icon.jsx";
import { IconButton } from "../../components/core/IconButton.jsx";
import { Kbd } from "../../components/core/Kbd.jsx";
import { useFreshPress } from "../../components/core/fresh-press.js";
import { Tag } from "../../components/core/Tag.jsx";
import { StatusDot } from "../../components/feedback/StatusDot.jsx";
import { Input } from "../../components/forms/Input.jsx";
import { Tab } from "../../components/navigation/Tab.jsx";
import { ic, Icon as KIcon } from "./chrome.jsx";
import { SearchBar } from "./overlays/search_bar.jsx";
import { surfaceBed } from "./surface_focus.jsx";

// Tasty UI kit — work area (tab strip, terminal/markdown surfaces, status bar).

 // SearchBar ← overlays/search_bar.jsx


// colored terminal line helpers
const C = {
  // The kit draws these lines itself, so they read the text cells for the terminal ground. RULES.md section 15.
  blue: "var(--tasty-accent-primary-raised)", green: "var(--tasty-accent-success-raised)", mauve: "var(--tasty-accent-agent-raised)",
  yellow: "var(--tasty-accent-warning-raised)", peach: "var(--tasty-accent-attention-raised)", red: "var(--tasty-accent-danger-raised)",
  teal: "var(--tasty-accent-info-raised)", dim: "var(--tasty-text-muted)", text: "var(--tasty-text-primary)",
};
const S = (color) => (txt, key) => <span key={key} style={{ color }}>{txt}</span>;

// ── Status resolution ──────────────────────────────────────────────
// resolveStatus collapses owner×activity into the 5-color StatusDot vocabulary
// (error→waiting→running→agent→idle). This is a WORKSPACE-level signal: the
// sidebar StatusDot, port_scanner, and plugins produce these. The TAB STRIP
// does NOT — it mirrors the product surface model, which exposes one activity
// bool per surface (`busy`). So tabBusy() reduces activity to busy/idle and the
// tab draws one dot; `attached` (claimed by another client) is orthogonal.
function resolveStatus(owner, activity) {
  if (activity === "error") return "error";
  if (activity === "waiting") return "waiting";
  if (activity === "running") return "running";
  return owner === "agent" ? "agent" : "idle";
}
const tabBusy = (activity) => activity === "running" || activity === "waiting" || activity === "error";
const shouldPulse = (status) => status === "running" || status === "agent" || status === "waiting";

// One scroll arrow of an overflowing strip, drawn as the gallery's (Layouts, Pane tab strip). It is a pointer control
// out of the Tab order, and a press on it leaves the DOM focus where it was. A disabled arrow is marked by aria-disabled
// and not by disabled, as a press on a disabled button would still take the focus away from the pane.
// Its ink changes in the frame its disabled mark does, also where a page stretches every transition for reduced motion,
// so the arrow and its glyph take no transition.
const TAB_ARROW_CSS = `.tasty-tab-scroll-arrow, .tasty-tab-scroll-arrow * { transition-property: none; }`;
let tabArrowCssInjected = false;
function ensureTabArrowCss() {
  if (tabArrowCssInjected || typeof document === "undefined") return;
  const el = document.createElement("style");
  el.id = "tasty-tab-scroll-arrow-css";
  el.textContent = TAB_ARROW_CSS;
  document.head.appendChild(el);
  tabArrowCssInjected = true;
}
function TabScrollArrow({ dir, disabled, onPress }) {
  ensureTabArrowCss();
  const [hover, setHover] = React.useState(false);
  return (
    <button type="button" className="tasty-tab-scroll-arrow" tabIndex={-1} aria-label={`Scroll tabs ${dir}`} aria-disabled={disabled || undefined}
      onMouseDown={(e) => e.preventDefault()} onClick={disabled ? undefined : onPress}
      onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)}
      style={{ flex: "none", width: "var(--tasty-tab-scroll-arrow-width)", height: "var(--tasty-tab-height)", display: "inline-flex", alignItems: "center", justifyContent: "center",
        appearance: "none", border: 0, borderRadius: 0, padding: 0, margin: 0, cursor: disabled ? "default" : "pointer",
        background: hover && !disabled ? "var(--tasty-tab-scroll-arrow-hover-bg)" : "transparent",
        color: disabled ? "var(--tasty-tab-scroll-arrow-fg-disabled)" : "var(--tasty-tab-scroll-arrow-fg)" }}>
      <MdI name={dir === "left" ? "chevronLeft" : "chevronRight"} size="var(--tasty-tab-scroll-arrow-glyph-size)" />
    </button>
  );
}

// focused: the pane holds key focus, and the app paints its strip raised (tab_bar/view.rs), mantle otherwise. The kit
// window has one pane and it is focused, so true is the default; a picture of an unfocused pane passes false. Each tab
// takes the same ground (Tab's ground), and the + IconButton sits on it (IconButton on raised). Split and search have
// no button on the strip and run from their shortcuts and the palette. The strip's right end keeps the room their
// buttons had (tab-strip-action-slot): an empty element, drawn in the strip fill with no hover, that never shrinks, so
// tabs that overflow clip before they push the + into it. It is part of the strip's empty area, as the app's tab bar
// takes a press there like any other empty spot of the strip.
// onPane, onPaneMenu: a press on the strip's empty area (anything but a tab or a button: the gap after the tabs, the
// room around the +, the right slot). A left click calls onPane, and the host gives the pane key focus; a right click
// calls onPaneMenu(event) in place of the browser's menu, and the host opens the pane menu (the app's pane context
// menu: New terminal, New markdown, New HTML, New image, the preset rows). A host that passes neither leaves the empty
// area doing nothing. The app
// draws no line under the strip (tab_bar/view.rs fills the strip and draws only the separators between and after tabs),
// so the strip ends at its own fill. A tab keeps its full width, as the app's (tab_bar/view.rs lays every tab at
// tab_width and clips the row to its viewport, which scrolls); no tab shrinks. The + is the run's last item and scrolls
// with the tabs. When the run passes the room left of the slot, a scroll arrow stands at each end of it, and a press
// moves the run by one tab; the arrow at an end the run has reached is disabled. The strip does not scroll to the active
// tab by itself: a host does, through the run (scrollLeft). data-tab-strip-run (the box that scrolls) and
// data-tab-strip-tabs (the tabs alone, without the +) are the host's hooks.
function TabStrip({ tabs, active, onSelect, onClose, onNew, focused = true, onPane, onPaneMenu }) {
  const ground = focused ? "raised" : "mantle";
  const empty = (e) => e.target instanceof Element && !e.target.closest(".tasty-tab, button");
  // A press counts on the empty area only when it starts there and ends there: a press that starts on the + or a tab
  // and is released on the empty area, or the other way round, is not a press on the empty area (the browser sends
  // its click to the strip, the nearest box holding both ends). Each press is kept by its pointer and button, so a
  // second pointer's press never stands in for the first's, and a cancelled press is dropped. Where it ends is read
  // from the element under the pointer at pointerup: a touch's pointerup still targets the element it started on.
  // The browser's own menu is held back on a right press from the empty area; the pane menu opens when that same
  // right press ends on the empty area.
  const stripRef = React.useRef(null);
  const presses = React.useRef(new Map());
  const leftDone = React.useRef(false);
  const emptyAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    return !!el && !!stripRef.current?.contains(el) && !el.closest(".tasty-tab, button");
  };
  const press = onPane || onPaneMenu ? {
    onPointerDown: (e) => { presses.current.set(e.pointerId, { button: e.button, empty: empty(e) }); leftDone.current = false; },
    onPointerCancel: (e) => { presses.current.delete(e.pointerId); },
    onPointerUp: (e) => {
      const p = presses.current.get(e.pointerId);
      presses.current.delete(e.pointerId);
      const ok = !!p && p.button === e.button && p.empty && emptyAt(e.clientX, e.clientY);
      if (e.button === 0) leftDone.current = ok;
      else if (e.button === 2 && ok && onPaneMenu) onPaneMenu(e);
    },
    onClick: onPane ? () => { if (leftDone.current) onPane(); leftDone.current = false; } : undefined,
    onContextMenu: onPaneMenu ? (e) => { if (empty(e)) e.preventDefault(); } : undefined,
  } : {};
  // The run overflows when it is wider than the strip less the slot. The arrows do not enter the sum, so drawing them
  // never changes the answer. The first render has no arrows, as the server's markup.
  const runRef = React.useRef(null);
  const tabsRef = React.useRef(null);
  const slotRef = React.useRef(null);
  const [scroll, setScroll] = React.useState({ over: false, atStart: true, atEnd: true });
  const measure = () => {
    const run = runRef.current;
    const over = run.scrollWidth > stripRef.current.clientWidth - slotRef.current.offsetWidth + 0.5;
    const atStart = run.scrollLeft <= 0.5;
    // scrollLeft keeps its fraction and the two widths are rounded, so the end can read up to 1px short.
    const atEnd = run.scrollLeft + run.clientWidth >= run.scrollWidth - 1;
    setScroll((p) => (p.over === over && p.atStart === atStart && p.atEnd === atEnd ? p : { over, atStart, atEnd }));
  };
  useBeforePaint(() => {
    const run = runRef.current;
    const sizes = new ResizeObserver(measure);
    for (const el of [stripRef.current, run, tabsRef.current, slotRef.current]) sizes.observe(el);
    run.addEventListener("scroll", measure, { passive: true });
    return () => { sizes.disconnect(); run.removeEventListener("scroll", measure); };
  }, []);
  useBeforePaint(measure, [scroll.over, tabs.length]);
  const step = (sign) => {
    const tab = tabsRef.current.querySelector(".tasty-tab");
    if (tab) runRef.current.scrollBy({ left: sign * tab.offsetWidth });
  };
  return (
    <div ref={stripRef} data-tab-strip="" style={{ display: "flex", alignItems: "stretch", background: focused ? "var(--tasty-tab-bg-raised)" : "var(--tasty-tab-bg)", flex: "none" }}
      {...press}>
      {scroll.over && <TabScrollArrow dir="left" disabled={scroll.atStart} onPress={() => step(-1)} />}
      <div ref={runRef} data-tab-strip-run="" style={{ display: "flex", flex: scroll.over ? 1 : "0 1 auto", minWidth: 0, overflow: "hidden" }}>
        <div ref={tabsRef} data-tab-strip-tabs="" style={{ display: "flex", flex: "none" }}>
          {tabs.map((t) => (
            <Tab key={t.id} label={t.title} icon={t.kind === "markdown" ? ic.md : ic.term}
              active={t.id === active} ground={ground} status={tabBusy(t.activity) ? "busy" : "idle"} attached={t.attached} notif={t.notif}
              style={{ flex: "none" }} onClick={() => onSelect(t.id)} onClose={() => onClose(t.id)} />
          ))}
        </div>
        {/* The run clips at the strip's height, which the + fills, so its focus ring sits inside, as a tab's does. */}
        <div style={{ flex: "none", display: "flex", alignItems: "center", padding: "0 var(--tasty-space-sm)" }}>
          <IconButton size="sm" aria-label="New tab" onClick={onNew} style={{ outlineOffset: "calc(-1 * var(--tasty-focus-ring-width))" }}>{ic.plus}</IconButton>
        </div>
      </div>
      {scroll.over && <TabScrollArrow dir="right" disabled={scroll.atEnd} onPress={() => step(1)} />}
      {!scroll.over && <div style={{ flex: 1 }} />}
      <div ref={slotRef} aria-hidden="true" data-tab-strip-slot="" style={{ flex: "none", width: "var(--tasty-tab-strip-action-slot)" }} />
    </div>
  );
}

function Prompt({ branch }) {
  return (
    <div>
      <span style={{ color: C.green }}>~/tasty</span>{" "}
      <span style={{ color: C.blue }}>{branch || "main"}</span>{" "}
      <span style={{ color: C.dim }}>via</span>{" "}
      <span style={{ color: C.peach }}>🦀 v1.84</span>
    </div>
  );
}

// searchOpen: the search bar is open on this terminal. The bar belongs to the surface (a surface-scope popup), so it is
// drawn whether or not the terminal is focused: a press elsewhere or a popup that takes the keys (a window, the
// landing's sidebar drawer) only takes key focus from it, and it stays open with popup-border-unfocused (RULES.md
// section 4, When the popup lets go; the app's search_bar PopupDef has outside_click Unfocus). It stays at one place in
// the tree, so a change of focused never mounts it again: its query, options and match stay, and its field does not
// take the focus back. A host opens it only on a focused terminal, as the app's find opens it on the focused surface;
// a bar mounted on an unfocused terminal (a frame) leaves the focus where it is. searchDefaultQuery: the query such a
// frame starts with. The pane is its own stacking context (isolation), so the bar never rises above a scrim, a drawer
// or a popup over the pane.
// focused: the host's key focus for the pane. While the open bar holds key focus (its field, or a button Tab moved to)
// the pane paints unfocused with no cursor, as a surface under a popup that holds key focus does (RULES.md section 4,
// Under a popup that holds key focus; Popup focus, One focus). The bar tells the pane itself (SearchBar onKeyFocus), so
// a host passes nothing more. A press in the terminal takes key focus out of the bar and the pane paints focused in
// that frame, with the bar open on popup-border-unfocused. Once the bar closes, the pane paints from focused alone.
// The bed, the default ink and the cursor change in one frame (RULES.md section 4, Rules for the bed, No motion; Terminal
// cursor), and terminal content never animates (README Motion). So the pane and its content take no transition, also
// where a page stretches every transition for reduced motion: an inherited ink change would otherwise reach the lines a
// frame after the bed. The bar inside keeps its own controls' feedback.
const PANE_CSS = `.tasty-terminal-pane, .tasty-terminal-pane > [data-terminal-content], .tasty-terminal-pane > [data-terminal-content] * { transition-property: none; }`;
let paneCssInjected = false;
function ensurePaneCss() {
  if (paneCssInjected || typeof document === "undefined") return;
  const el = document.createElement("style");
  el.id = "tasty-terminal-pane-css";
  el.textContent = PANE_CSS;
  document.head.appendChild(el);
  paneCssInjected = true;
}

function TerminalPane({ session, focused, searchOpen, onSearchClose, searchDefaultQuery }) {
  ensurePaneCss();
  const [barKeys, setBarKeys] = React.useState(false);
  // A closed bar holds no keys. React passes no blur from the removed bar, so its onKeyFocus is not told false; the pane
  // clears its own flag here, and paint never reads it while the bar is closed.
  React.useEffect(() => { if (!searchOpen) setBarKeys(false); }, [searchOpen]);
  const paintFocused = !!focused && !(searchOpen && barKeys);
  return (
    <div className="tasty-terminal-pane" style={{
      flex: 1, minWidth: 0, display: "flex", flexDirection: "column", position: "relative", isolation: "isolate",
      background: paintFocused ? "var(--tasty-surface-terminal-focused-bg)" : "var(--tasty-surface-terminal-unfocused-bg)",
      color: paintFocused ? "var(--tasty-surface-terminal-focused-fg)" : "var(--tasty-surface-terminal-unfocused-fg)",
      fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-body)", lineHeight: 1.6,
      border: "var(--tasty-border-width) solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)", overflow: "hidden",
    }}>
      {searchOpen && (
        <SearchBar lines={session.plainLines || []} onClose={onSearchClose} takeFocus={!!focused} defaultQuery={searchDefaultQuery}
          onKeyFocus={setBarKeys} />
      )}
      <div data-terminal-content="" className="tasty-scroll" style={{ padding: "var(--tasty-space-sm) var(--tasty-space-md)", overflow: "auto", flex: 1 }}>
        {session.lines.map((ln, i) => <div key={i}>{ln}</div>)}
        <div style={{ display: "flex", alignItems: "center" }}>
          <span style={{ color: C.mauve }}>❯&nbsp;</span>
          {paintFocused && <span style={{ width: "var(--tasty-size-8)", height: "var(--tasty-size-16)", background: "var(--tasty-surface-terminal-focused-fg)",
            display: "inline-block", animation: "tasty-blink 1.1s step-end infinite" }} />}
        </div>
      </div>
    </div>
  );
}

// 2026-10-21 — address band = gallery Plugins › Markdown:
// [Folder (· Reload when remote)] gap 8 [field: kind glyph + path] gap 8 [Go]. remote = editable mirror field.
function MarkdownSurface({ focused, path = "~/work/tasty/README.md", remote = false, stale = false, children }) {

  return (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column",
      background: surfaceBed(focused), color: "var(--tasty-surface-markdown-focused-fg)",
      border: "var(--tasty-border-width) solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-md-address-bar-gap)", height: "var(--tasty-md-address-bar-height)", flex: "none",
        padding: "0 var(--tasty-md-address-bar-padding-x)", background: "var(--tasty-md-address-bar-bg)", borderBottom: "var(--tasty-border-width) solid var(--tasty-md-address-bar-border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-md-address-bar-nav-gap)", flex: "none" }}>
          <IconButton size="sm" aria-label={remote ? "Open a remote file" : "Open a file"} title={remote ? "Open a remote file…" : "Open a file…"}><MdI name="folderOpen" /></IconButton>
          {remote && (stale
            ? <button aria-label="The remote file changed — reload" title="The remote file changed — reload" style={{ width: "var(--tasty-icon-button-size-sm)", height: "var(--tasty-icon-button-size-sm)", display: "inline-flex", alignItems: "center", justifyContent: "center", padding: 0, border: 0,
                borderRadius: "var(--tasty-icon-button-radius)", background: "var(--tasty-md-address-stale-bg)", color: "var(--tasty-md-address-stale-fg)", cursor: "pointer" }}><MdI name="refresh" /></button>
            : <IconButton size="sm" aria-label="Reload" title="Reload"><MdI name="refresh" /></IconButton>)}
        </div>
        <div style={{ flex: 1, minWidth: "var(--tasty-md-address-field-min-width)", display: "flex", alignItems: "center", gap: "var(--tasty-input-gap)", height: "var(--tasty-input-height)", boxSizing: "border-box", padding: "0 var(--tasty-space-sm)",
          background: "var(--tasty-input-bg)", border: "var(--tasty-border-width) solid var(--tasty-input-border)", borderRadius: "var(--tasty-input-radius)" }}>
          <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-input-icon-fg)" }}><MdI name={remote ? "remote" : "file"} size="var(--tasty-icon-size-sm)" /></span>
          <span style={{ flex: 1, minWidth: 0, fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-input-font-size)", color: "var(--tasty-text-secondary)",
            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", direction: "rtl", textAlign: "left" }}><bdi>{path}</bdi></span>
        </div>
        <IconButton size="sm" aria-label="Go" title="Go"><MdI name="arrowRight" /></IconButton>
      </div>
      <div className="tasty-scroll" style={{ padding: "var(--tasty-space-lg) var(--tasty-space-xl)", overflow: "auto", lineHeight: 1.6, maxWidth: 620 }}>
        {children || <>
        <h1 style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-prose-h1)", margin: "0 0 var(--tasty-space-xs)" }}>Tasty</h1>
        <p style={{ color: "var(--tasty-text-secondary)", fontSize: "var(--tasty-font-size-body)", margin: "0 0 var(--tasty-space-lg)" }}>
          A cross-platform, GPU-accelerated terminal emulator purpose-built for AI coding agents.</p>
        <h2 style={{ fontSize: "var(--tasty-font-size-max)", margin: "0 0 var(--tasty-space-sm)", color: "var(--tasty-accent-primary-raised)" }}>Identity</h2>
        <p style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)", margin: 0 }}>
          User actions and agent actions are strictly separated. An agent can open and close a
          hundred surfaces without ever touching your focus, history, or selection.</p>
        </>}
      </div>
    </div>
  );
}

// paletteKeys: the palette shortcut the chip shows. A host passes the key it binds, so the chip never names a key that
// does not open the palette. The default is Ctrl+Shift+P, the app's toggle_command_palette, which opens the palette on
// every platform, macOS included: the kit app passes it, and the landing, which takes the same key, passes it as the
// keys array ["Ctrl", "Shift", "P"] on every platform.
// It is a Kbd keys value: a chord string, or an array of keys.
// leadInset: a CSS length the first cell shown starts at, in place of its own space-sm, while the bottom bar's reopen tab
// stands on the bar's left end (bar_reopen.jsx): the tab's end and space-xs, so the first cell shows whole. Not given,
// the first cell keeps its own padding.
const useBeforePaint = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

function StatusBar({ surfaceId, theme = "Mocha", onTheme, onPalette, paletteKeys = "Ctrl+Shift+P", leadInset }) {
  const cell = { display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", padding: "0 var(--tasty-space-sm)", height: "100%",
    fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };
  const btn = { ...cell, flex: "none", whiteSpace: "nowrap", border: 0, background: "transparent", cursor: "pointer" };
  const fixed = { ...cell, flex: "none", whiteSpace: "nowrap" };
  // Room runs out in the status bar's drop order (vendor/RULES.md, status bar: items drop by the collapse order;
  // gallery Layouts, status bar drop order): first the shell and grid cell, whole, then the surface id, whole, then the
  // palette chip's keycap (the chip stays and a press still opens the palette), then the branch text (its glyph stays).
  // The theme toggle never drops. No cell clips to a sliver, and the bar does not clip, so the focus ring outside a
  // full-height button draws whole. Widths are read from the drawn items; an item that is out keeps the width it had
  // when it was last drawn, with the gap it took beside its neighbour.
  const ORDER = ["shell", "surface", "cap", "branch"];
  const barRef = React.useRef(null);
  const widths = React.useRef({});
  const [drop, setDrop] = React.useState(0);
  const out = (key) => ORDER.indexOf(key) < drop;
  useBeforePaint(() => {
    const bar = barRef.current;
    if (!bar) return undefined;
    const fit = () => {
      bar.querySelectorAll("[data-drop]").forEach((el) => {
        const parent = el.parentElement;
        const gap = parent === bar ? 0 : parseFloat(getComputedStyle(parent).columnGap) || 0;
        widths.current[el.getAttribute("data-drop")] = el.offsetWidth + gap;
      });
      let need = 0;
      for (const el of bar.children) if (!el.hasAttribute("data-spacer")) need += el.offsetWidth;
      ORDER.forEach((k, i) => { if (i < drop) need += widths.current[k] || 0; });
      let next = 0;
      while (next < ORDER.length && need > bar.clientWidth) need -= widths.current[ORDER[next++]] || 0;
      if (next !== drop) setDrop(next);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [drop, surfaceId, theme, paletteKeys, leadInset]);
  // The palette chip opens a popup that hands the focus back to it, so it clicks only on a new press (fresh-press.js).
  const palettePress = useFreshPress({ onClick: onPalette });
  // A pointer press on the chip or the theme toggle runs it and moves no focus, so key focus stays on the surface that
  // had it, as the app's status bar is no focus node (tasty src/adapters/ui/status_bar.rs:55; gallery Layouts, status
  // bar: no item moves focus). Tab still reaches both buttons, and a button the keyboard reached holds the focus.
  // data-keeps-focus tells a host's popup that a press there leaves the focus, and so the keys, where they are.
  const keepFocus = (e) => e.preventDefault();
  return (
    <div ref={barRef} style={{ display: "flex", alignItems: "center", height: "var(--tasty-control-height-tab)", flex: "none", minWidth: 0,
      background: "var(--tasty-bg-app)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <div data-status-first="" style={{ ...fixed, color: "var(--tasty-accent-success-raised)", padding: leadInset ? `0 var(--tasty-space-sm) 0 ${leadInset}` : cell.padding }}><span style={{ flex: "none", width: "var(--tasty-size-8)", height: "var(--tasty-size-8)",
        borderRadius: "var(--tasty-radius-pill)", background: "currentColor" }} />{!out("branch") && <span data-drop="branch">main</span>}</div>
      {!out("surface") && <div data-drop="surface" style={fixed}>{surfaceId}</div>}
      {!out("shell") && <div data-drop="shell" style={fixed}>bash · 80×24</div>}
      <div data-spacer="" style={{ flex: 1 }} />
      {/* right cluster (B8-J4 canonical: screenshot shows palette chip + theme toggle) */}
      <button type="button" style={btn} {...palettePress} onMouseDown={keepFocus} data-keeps-focus="" aria-label="Command palette"
        onMouseEnter={(e) => (e.currentTarget.style.color = "var(--tasty-text-secondary)")}
        onMouseLeave={(e) => (e.currentTarget.style.color = "var(--tasty-text-muted)")}>
        {!out("cap") && <span data-drop="cap" style={{ display: "inline-flex" }}><Kbd keys={paletteKeys} /></span>}palette
      </button>
      <button type="button" style={btn} onClick={onTheme} onMouseDown={keepFocus} data-keeps-focus="" aria-label="Toggle theme"
        onMouseEnter={(e) => (e.currentTarget.style.color = "var(--tasty-text-secondary)")}
        onMouseLeave={(e) => (e.currentTarget.style.color = "var(--tasty-text-muted)")}>
        <span style={{ display: "inline-flex", color: "var(--tasty-statusbar-theme-glyph)" }}>
          <MdI name={/latte/i.test(theme) ? "sun" : "theme"} size="var(--tasty-statusbar-glyph-size)" /></span>{" "}
        {theme ? theme.charAt(0).toUpperCase() + theme.slice(1) : "Mocha"}
      </button>
    </div>
  );
}

export { TabStrip, TerminalPane, MarkdownSurface, StatusBar, Prompt, C, S, resolveStatus, tabBusy, shouldPulse };
