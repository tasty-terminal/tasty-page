import React from "react";
import { flushSync } from "react-dom";
import { Icon } from "../../../components/core/Icon.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Input } from "../../../components/forms/Input.jsx";
import { isCloseEscape } from "./shared.jsx";

// Tasty UI kit — terminal search bar (Ctrl+F / ⌘F, top-right of the surface it opened on, the focused one).
// Mirrors tasty-terminal/tasty → src/adapters/ui/search_bar.rs
//   PopupDef: id "search_bar", 360×28, headless, sticky_focus false, outside_click Unfocus: stays open on a press
//   outside it, and a press in the surface outside the bar hands key focus to the terminal.


// ── Search bar — mirrors src/adapters/ui/search_bar.rs (popup id "search_bar") ──
// Headless popup floating at the top-right of the terminal surface it opened on, which was the focused one. It stays
// on that surface when the surface loses key focus (TerminalPane in work.jsx).
// One horizontal row, 4px gaps: input (flex — FILLS the bar, min 60px; DESIGN
// CANONICAL, see search_bar.rs note below) · status text
// (error > no-matches > {current}/{total}) · ▲▼ (only when matches exist) ·
// Aa / .* / ab option toggles · │ divider · ✕ close (Esc). Enter next, Shift+Enter prev, ↑↓ navigate,
// Esc closes while key focus is anywhere in the bar. Does NOT close on outside click; the press takes key focus out of the bar, which stays open.
// Its border shows popup focus (RULES.md "Popup focus"): popup-border-focused while focus is inside the bar,
// popup-border-unfocused once it is elsewhere. A press on the bar's own frame (padding, counter, divider, a disabled
// arrow) takes the focus back for the field when the focus was outside the bar, and leaves it on the control that has
// it when the bar already holds it, as a press inside a popup's frame gives it key focus.
// INPUT WIDTH (canonical): flex:1 — the input grows to fill the bar after the
// fixed-width counter (40px) and always-visible buttons are laid out. The Rust
// search_bar.rs:24-32 desired_width(200.0) is a fixed-width approximation to
// reconcile toward the flexible design, not a design constraint.
// An option toggle (Aa, .*, ab). It is a component of its own, defined once: a component made inside SearchBar would be
// a new type on every render, so React would replace its button whenever the options or the focus changed, and the
// button that took the press (and with it the key focus) would leave the page without a blur the bar could see.
function SearchToggle({ label, active, title, onClick }) {
  return (
    <IconButton size="sm" active={active} aria-label={title} title={title} onClick={onClick}>
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-search-bar-toggle-font-size)", fontWeight: "var(--tasty-font-weight-normal)", lineHeight: 1,
        color: active ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted-raised)" }}>{label}</span>
    </IconButton>
  );
}

// takeFocus: the field takes key focus when the bar mounts. A host mounts the bar with it only on a focused terminal;
// a bar drawn on a terminal without key focus (a frame, or a host that mounts it under a popup) passes false, so the
// field does not take the focus from where it is. defaultQuery: the query the bar starts with, for such a frame.
// onKeyFocus: told once when key focus crosses the bar's edge, true on the way in (the field or one of its buttons)
// and false on the way out, in the same event, so the terminal under the bar changes its paint in the frame the bar's
// border does (TerminalPane). A move between the bar's own controls tells nothing. A bar removed while it holds the
// focus is not told false (React passes no blur from a removed tree), so a host that removes it clears its own record.
function SearchBar({ lines = [], onClose, takeFocus = true, defaultQuery = "", onKeyFocus }) {
  const [q, setQ] = React.useState(defaultQuery);
  const [matchCase, setMatchCase] = React.useState(false);   // "Aa" — default off (case-insensitive)
  const [regex, setRegex] = React.useState(false);           // ".*"
  const [wholeWord, setWholeWord] = React.useState(false);   // "ab"
  const [cur, setCur] = React.useState(0);

  const { count, error } = React.useMemo(() => {
    if (!q) return { count: 0, error: false };
    let pattern;
    try {
      let src = regex ? q : q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (wholeWord) src = "\\b(?:" + src + ")\\b";
      pattern = new RegExp(src, matchCase ? "g" : "gi");
    } catch (e) { return { count: 0, error: true }; }
    let n = 0;
    for (const ln of lines) { const m = ln.match(pattern); if (m) n += m.length; }
    return { count: n, error: false };
  }, [q, matchCase, regex, wholeWord, lines]);

  React.useEffect(() => { setCur(0); }, [q, matchCase, regex, wholeWord]);

  // Key focus: inside the bar (the field or one of its buttons) or elsewhere. The field takes it on open (autoFocus),
  // unless the host passes takeFocus false.
  // An inactive OS window changes nothing (RULES.md section 4, Key focus, not selection): when another window takes the
  // keys, the browser blurs the control that holds the focus with no relatedTarget while the document loses focus and
  // keeps that control as its active element. Such a leave is held: the bar keeps key focus, so its border and the
  // terminal under it stay as they were. The page may move its focus while the window is away (a host focusing the
  // pane, opening a popup, blurring to the body, or a child frame taking it) and the bar gets no second event, and the
  // focus that comes back may reach only a child frame's window. So a held leave is checked every animation frame until
  // the document has the focus again, and settled in that first frame: if the active element is then out of the bar,
  // the bar lets go before the frame paints; if it is in the bar, nothing changes. The check also settles an engine that
  // still names the bar's control during the blur of a move inside the page. It stops when it settles, when key focus
  // comes back into the bar and when the bar goes. A blur to another element of the page lets go in its own event.
  // The callback told is the one the host passed last, so a host that swaps or drops onKeyFocus while a leave is held
  // gets the change on its current callback, or none.
  const [focusIn, setFocusIn] = React.useState(false);
  const told = React.useRef(false);
  const keyFocus = React.useRef(onKeyFocus);
  keyFocus.current = onKeyFocus;
  const held = React.useRef(null); // cancels the frame check of a held leave
  const holdKeys = (v) => {
    setFocusIn(v);
    if (told.current !== v) { told.current = v; keyFocus.current?.(v); }
  };
  const dropHeld = () => { if (held.current) { held.current(); held.current = null; } };
  React.useEffect(() => dropHeld, []);
  const holdLeave = (bar) => {
    dropHeld();
    const doc = bar.ownerDocument, win = doc.defaultView;
    let frame;
    const check = () => {
      if (!doc.hasFocus()) { frame = win.requestAnimationFrame(check); return; }
      held.current = null;
      if (!bar.contains(doc.activeElement)) flushSync(() => holdKeys(false));
    };
    frame = win.requestAnimationFrame(check);
    held.current = () => win.cancelAnimationFrame(frame);
  };
  const onBarFocus = (e) => { dropHeld(); if (!e.currentTarget.contains(e.relatedTarget)) holdKeys(true); };
  const onBarBlur = (e) => {
    const bar = e.currentTarget, doc = bar.ownerDocument;
    if (bar.contains(e.relatedTarget)) return;
    if (!doc.hasFocus() || bar.contains(doc.activeElement)) { holdLeave(bar); return; }
    holdKeys(false);
  };
  const onBarPress = (e) => {
    if (e.button !== 0 || e.target.closest("button:not(:disabled), input")) return;
    e.preventDefault();
    const field = e.currentTarget.querySelector("input");
    if (!e.currentTarget.contains(document.activeElement) && field) field.focus({ preventScroll: true });
  };

  // Previous and Next keep the focus and step once per click, so they take keyRepeat: holding Enter on one keeps
  // stepping, as holding Enter in the field does (fresh-press.js).
  const next = () => { if (count) setCur((c) => (c + 1) % count); };
  const prev = () => { if (count) setCur((c) => (c - 1 + count) % count); };
  const onKey = (e) => {
    if (e.key === "Enter") { e.preventDefault(); if (e.shiftKey) prev(); else next(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); prev(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); next(); }
  };
  // Esc closes the bar wherever its key focus is (the field, an arrow, an option or close), as the app's focused popup
  // takes Esc in its own step. The bar reads it only while it holds the focus, so an Esc pressed elsewhere (the
  // terminal) never reaches it. The bar belongs to one surface, so the caller gives key focus back to that surface when
  // the bar closes, as the app's surface-scope popup does (RULES.md section 4, When the popup lets go).
  const onBarKey = (e) => {
    if (!isCloseEscape(e)) return;
    e.preventDefault();
    e.stopPropagation();
    onClose();
  };

  // status counter — always visible (fixed layout): "0/0" when empty/no
  // matches/invalid; red whenever a query has zero usable results.
  const hasQuery = q.length > 0;
  const counterText = count > 0 ? `${cur + 1}/${count}` : "0/0";
  const counterColor = hasQuery && (error || count === 0)
    ? "var(--tasty-accent-danger-raised)" : "var(--tasty-text-muted-raised)";

  return (
    <div role="search" data-popup-focus={focusIn ? "focused" : "unfocused"} onFocus={onBarFocus} onBlur={onBarBlur} onMouseDown={onBarPress} onKeyDown={onBarKey}
      style={{ position: "absolute", top: "var(--tasty-space-sm)", right: "var(--tasty-space-sm)", zIndex: 20,
      width: 360, maxWidth: "calc(100% - var(--tasty-space-md))",
      display: "flex", alignItems: "center", gap: 4, padding: 4,
      background: "var(--tasty-surface-raised)",
      border: `var(--tasty-border-width) solid ${focusIn ? "var(--tasty-popup-border-focused)" : "var(--tasty-popup-border-unfocused)"}`,
      borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-popover)",
      // The border changes in the frame focus changes (RULES.md Popup focus, Unfocused), so the shell never transitions,
      // also where a page stretches every transition for reduced motion.
      transitionProperty: "none",
      fontFamily: "var(--tasty-font-ui)" }}>
      <span style={{ flex: 1, minWidth: 60, display: "flex" }}>
        <Input block ground="raised" invalid={hasQuery && error} autoFocus={takeFocus} placeholder="Search..." value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} />
      </span>
      <span style={{ flex: "none", width: "var(--tasty-search-bar-counter-width)", textAlign: "center", fontSize: "var(--tasty-search-bar-counter-font-size)",
        color: counterColor, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>{counterText}</span>
      <IconButton size="sm" keyRepeat aria-label="Previous match" title="Previous match (Shift+Enter)"
        disabled={count === 0} onClick={prev}>
        <Icon name="chevronUp" size={14} />
      </IconButton>
      <IconButton size="sm" keyRepeat aria-label="Next match" title="Next match (Enter)"
        disabled={count === 0} onClick={next}>
        <Icon name="chevronDown" size={14} />
      </IconButton>
      <SearchToggle label="Aa" active={matchCase} title="Match case" onClick={() => setMatchCase((v) => !v)} />
      <SearchToggle label=".*" active={regex} title="Regular expression" onClick={() => setRegex((v) => !v)} />
      <SearchToggle label="ab" active={wholeWord} title="Match whole word" onClick={() => setWholeWord((v) => !v)} />
      {/* A divider on the raised bar reads the raised cell of the separator role (RULES.md section 6). It takes no margin:
          the row's gap on each side is its room, as in the app (search_bar.rs draw_divider). It is
          search-bar-divider-height tall, centered in the row. */}
      <span style={{ flex: "none", width: 1, height: "var(--tasty-search-bar-divider-height)", alignSelf: "center",
        background: "var(--tasty-border-strong)" }}></span>
      <IconButton size="sm" aria-label="Close search" title="Close (Esc)" onClick={onClose}>
        <Icon name="close" size={14} />
      </IconButton>
    </div>
  );
}

export { SearchBar };
