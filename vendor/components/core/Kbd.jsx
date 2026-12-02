import React from "react";

/**
 * Tasty Kbd — renders a keyboard shortcut. Keybindings are a
 * first-class concept in Tasty (everything is rebindable), so this
 * appears throughout settings, menus, and the command palette.
 */

const CSS = `
.tasty-kbd { display: inline-flex; align-items: center; gap: var(--tasty-kbd-gap); }
.tasty-kbd kbd {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: var(--tasty-kbd-size);
  height: var(--tasty-kbd-size);
  /* The app draws the edge inside the cap: width = label + 2 × kbd-padding-x, at least kbd-size. Here the box is
     border-box, so the side padding gives back the 1px side borders. */
  padding: 0 calc(1 * var(--tasty-kbd-padding-x) + -1 * var(--tasty-border-width));
  border: var(--tasty-border-width) solid var(--tasty-border-strong);
  border-bottom-width: var(--tasty-kbd-shadow-depth);
  border-radius: var(--tasty-radius-sm);
  background: var(--tasty-surface-raised);
  font-family: var(--tasty-font-mono);
  font-size: var(--tasty-kbd-font-size);
  font-weight: var(--tasty-font-weight-medium);
  line-height: var(--tasty-line-height-tight);
  color: var(--tasty-kbd-fg);
}
.tasty-kbd__plus { color: var(--tasty-kbd-plus-fg); font-size: var(--tasty-font-size-micro); font-family: var(--tasty-font-mono); }
.tasty-kbd[data-ground="active"] .tasty-kbd__plus { color: var(--tasty-kbd-plus-fg-active); }
`;

let injected = false;
function ensureCss() {
  if (injected || typeof document === "undefined") return;
  const el = document.createElement("style");
  el.id = "tasty-kbd-css";
  el.textContent = CSS;
  document.head.appendChild(el);
  injected = true;
}

// A "+"-joined string as its keys, each trimmed, so a separator may have spaces around it (Ctrl + K draws Ctrl and K).
// A "+" right at the start or right after a separating "+" is the key itself, as the app keeps it (tasty
// crates/tasty-settings/src/keybindings/crud.rs:893): Ctrl++ draws Ctrl and +, and a chord step keeps it too
// (Ctrl++ Ctrl+K draws Ctrl, + Ctrl, K, a space inside a cap as before). A "+" with a space before it always separates.
function splitKeys(keys) {
  const text = String(keys).trim();
  const list = [];
  let cur = "", keyHere = true;
  for (const c of text) {
    if (c === "+" && !keyHere) { list.push(cur.trim()); cur = ""; keyHere = true; }
    else { cur += c; keyHere = false; }
  }
  list.push(cur.trim());
  return list;
}

export function Kbd({ keys = [], ground, className = "", ...rest }) {
  ensureCss();
  const list = Array.isArray(keys) ? keys : splitKeys(keys);
  return (
    <span className={["tasty-kbd", className].filter(Boolean).join(" ")} data-ground={ground} {...rest}>
      {list.map((k, i) => (
        <React.Fragment key={i}>
          {i > 0 && <span className="tasty-kbd__plus">+</span>}
          <kbd>{k}</kbd>
        </React.Fragment>
      ))}
    </span>
  );
}
