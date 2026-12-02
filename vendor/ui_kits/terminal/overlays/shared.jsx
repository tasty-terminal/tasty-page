import React from "react";
import * as _TDS from "../../../components/index.js";

// Tasty UI kit — shared overlay scaffolding: modal Scrim + Spinner fallback.
// Every popup in this folder composes these. Load BEFORE the other overlay files.

// Spinner is a newly-added DS component. Until the bundle recompiles to include
// it (first turn after it was added), fall back to an equivalent local copy so
// this kit never hard-crashes. Once present, the DS component is used verbatim.
const Spinner = _TDS.Spinner || (() => {
  if (typeof document !== "undefined" && !document.getElementById("tasty-fallback-spin-css")) {
    const el = document.createElement("style");
    el.id = "tasty-fallback-spin-css";
    el.textContent = "@keyframes tasty-fallback-spin{to{transform:rotate(360deg)}}";
    document.head.appendChild(el);
  }
  return function Spinner({ size = 16, stroke = 2 }) {
    const r = 12 - stroke;
    return (
      <span style={{ width: size, height: size, display: "inline-block", flex: "none", color: "var(--tasty-text-muted)" }} role="status" aria-label="Loading">
        <svg viewBox="0 0 24 24" fill="none" style={{ width: "100%", height: "100%", animation: "tasty-fallback-spin 0.9s linear infinite" }}>
          <circle cx="12" cy="12" r={r} stroke="currentColor" strokeWidth={stroke} opacity="0.22" />
          <path d={`M12 ${12 - r} a ${r} ${r} 0 0 1 ${r} ${r}`} stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" />
        </svg>
      </span>
    );
  };
})();

// The Esc that closes or steps back a popup or a window: Escape with no modifier, as the app reads a popup's basic Esc
// and a window's Esc (tasty docs/design/policies/key-mapping.md, popup basic keys: the modifiers must match exactly).
// Shift+Esc, Ctrl+Esc, Alt+Esc and Cmd+Esc close nothing. The kit shell and every popup and child control it opens read
// this one test to decide whether to close, so a child never closes on an Esc that the shell would not close on, and
// the other way round. This test says nothing about how far the key travels: a child open in a window ends every Esc,
// modified ones included (endChildEscape below).
function isCloseEscape(e) {
  return e.key === "Escape" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey;
}
// A child control open in a window (a menu, a chooser, a filter, a confirm, a picker, an add bar, a rename field) takes
// every Esc while it is open, with or without a modifier, and ends it there, so no host Esc behind it (the kit shell's,
// the landing's) closes the window and drops its draft. Ending the key and closing are two steps: every Esc ends here,
// and only the Esc isCloseEscape names closes the child; a modified Esc ends here and closes nothing. Returns whether the key was an Esc, so a handler stops reading it there.
function endChildEscape(e, close) {
  if (e.key !== "Escape") return false;
  e.preventDefault();
  e.stopImmediatePropagation?.();
  e.stopPropagation();
  if (isCloseEscape(e)) close();
  return true;
}

// A binding's keycap as a window on `os` draws it. A modifier is read without regard to case, as the app reads it
// (ctrl+ALT+g draws as Ctrl+Alt+G does). Off macOS ctrl, alt and shift draw as Ctrl, Alt and Shift, and the option
// token as the key in that place on the platform: Win on Windows ("windows"), Super elsewhere, a window with no os
// included (tasty crates/tasty-settings/src/keybindings/crud.rs:946-957). The kit tells Windows from Linux only
// by the os it is given; the kit shell gives its Settings window and its palette the host platform, so both draw Win
// on Windows and Super on Linux. Off macOS the modifiers keep the order they are written in. On macOS ("macos") the
// binding's alt token reads as Command (tasty docs/design/policies/key-mapping.md:373) and is drawn
// in the kit's Cmd style, the option token as Option, and the
// modifiers sort Ctrl, Option, Shift, Cmd before the key, the order of the Settings keybinding rows and the plugin
// command keycaps (gallery overlays-windows, plugin command keycap). The app draws the alt token as the text Alt by
// default and lets the user pick another style (key-mapping.md:379); the kit draws Cmd. The key is drawn as the app
// draws it on every platform: the plus, minus and equals names as +, - and =, and any other name with its first
// letter in upper case (g → G, f5 → F5, space → Space; crud.rs:959-974). A + that is the key itself stays the key
// (Ctrl++). A chord's steps, split on spaces, are each drawn so. "None" and an empty value stay as they are.
const KEYCAP_ORDER = ["Ctrl", "Option", "Shift", "Cmd"];
const KEYCAP_MODS = { ctrl: "Ctrl", alt: "Alt", shift: "Shift", option: "Super", cmd: "Cmd" };
const KEYCAP_MODS_WINDOWS = { ...KEYCAP_MODS, option: "Win" };
const KEYCAP_MODS_MAC = { ...KEYCAP_MODS, alt: "Cmd", option: "Option" };
const KEYCAP_KEY_NAMES = { plus: "+", minus: "-", equals: "=" };
const keycapKey = (key) => KEYCAP_KEY_NAMES[key.toLowerCase()] ?? key.charAt(0).toUpperCase() + key.slice(1);
function bindingKeycap(combo, os) {
  if (!combo || combo === "None") return combo;
  const mac = os === "macos";
  const names = mac ? KEYCAP_MODS_MAC : os === "windows" ? KEYCAP_MODS_WINDOWS : KEYCAP_MODS;
  return String(combo).split(" ").map((step) => {
    let body = step, key = null;
    if (body === "+") return body;
    if (body.endsWith("++")) { key = "+"; body = body.slice(0, -2); }
    const parts = body.split("+");
    if (key === null) key = parts.pop();
    key = keycapKey(key);
    const mods = parts.map((m) => names[m.toLowerCase()] ?? m);
    if (mac) {
      const rank = (m) => { const i = KEYCAP_ORDER.indexOf(m); return i < 0 ? KEYCAP_ORDER.length : i; };
      mods.sort((a, b) => rank(a) - rank(b));
    }
    return [...mods, key].join("+");
  }).join(" ");
}

// ── Popup focus border (vendor/RULES.md "Popup focus"). Only for a shell whose border shows focus: a popup scoped
// narrower than the window, shown in its scope, that takes key focus, and whose border is not its own mark.
// focused: the popup holds key focus → popup-border-focused; otherwise popup-border-unfocused. Only the color changes,
// so nothing in the popup moves. A shell whose border does not show focus (window scope, a popup shown over the window
// and its child, a passive menu or list, the file picker's remote border mode) draws its own token and calls neither.
function popupBorderColor(focused) {
  return focused ? "var(--tasty-popup-border-focused)" : "var(--tasty-popup-border-unfocused)";
}
// The data attribute a focus-showing shell carries, so a specimen's state can be read from the page. At most one
// shell in a window mock carries "focused" (RULES.md "One focus").
function popupFocusAttr(focused) {
  return { "data-popup-focus": focused ? "focused" : "unfocused" };
}

// As the app's popup clamp_to_screen: a window is drawn at its own size, cut down to the room the scrim leaves, and
// placed inside it. The room is the scrim's content box: the box under the window fills it, so its size is known,
// and the window itself takes max-width and max-height of that room. The room is a column, so a window whose own
// max-height is set inline (ports) still shrinks along it. A window wider or taller than the room shrinks
// to it, both ways, and its frame clips the content; a window whose body is a flex column with a scrolling middle
// (settings) keeps its footer at the bottom edge. The window keeps its own width and height wherever it fits.
const SCRIM_CSS = `
.tasty-kit-scrim__room { flex: 1 1 0; align-self: stretch; min-width: 0; min-height: 0; display: flex; flex-direction: column; align-items: center; }
.tasty-kit-scrim__room > * { max-width: 100%; max-height: 100%; min-width: 0; min-height: 0; }
`;
function ensureScrimCss() {
  if (typeof document === "undefined" || document.getElementById("tasty-kit-scrim-css")) return;
  const el = document.createElement("style");
  el.id = "tasty-kit-scrim-css";
  el.textContent = SCRIM_CSS;
  document.head.appendChild(el);
}

function Scrim({ onClose, children, align = "center" }) {
  ensureScrimCss();
  // A click on the scrim or on the empty room around the window closes; a click inside the window does not.
  const closeOnSelf = (e) => { e.stopPropagation(); if (e.target === e.currentTarget && onClose) onClose(e); };
  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)",
      backdropFilter: "blur(var(--tasty-scrim-blur))", display: "flex",
      paddingTop: align === "top" ? "var(--tasty-overlay-top-offset)" : 0, zIndex: 50 }}>
      <ScrimRoom onClick={closeOnSelf} align={align}>{children}</ScrimRoom>
    </div>
  );
}

// The room inside the scrim that holds and bounds the window (max 100% of the room, as clamp_to_screen). The gallery
// sets one in a box of a chosen size to draw a window on a small screen with the kit's own layout.
function ScrimRoom({ align = "center", style, children, ...rest }) {
  ensureScrimCss();
  return <div className="tasty-kit-scrim__room" {...rest} style={{ justifyContent: align === "top" ? "flex-start" : "center", ...style }}>{children}</div>;
}

export { Scrim, ScrimRoom, Spinner, bindingKeycap, endChildEscape, isCloseEscape, popupBorderColor, popupFocusAttr };
