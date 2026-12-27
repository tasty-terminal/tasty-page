import React from "react";
import { Icon } from "../core/Icon.jsx";
import { Tooltip } from "./Tooltip";

/**
 * Tasty HelpHint — an inline circular "?" glyph that sits right after a label
 * and explains it on hover. Hover-only (no click); muted at rest, brightens on
 * hover / keyboard focus. Anchors a Tooltip bubble carrying the explanation.
 * Cursor is `help`. The fixed description of one settings row or form field
 * goes here, cautions included; no caption under the row repeats it. The
 * bubble wraps at tooltip-max-width and is never cut.
 *
 * tone="warning" swaps the glyph for the warning triangle, for a setting that
 * brings a risk when it is on, so the risk shows before the bubble opens.
 * Same place and size, one ink in every state. Not for errors.
 *
 * <HelpHint label="Swap old scrollback to disk to reduce memory usage." />
 */

const CSS = `
.tasty-help-hint__glyph {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--tasty-help-hint-size);
  height: var(--tasty-help-hint-size);
  color: var(--tasty-help-hint-color);
  cursor: help;
  vertical-align: middle;
  outline: none;
  transition: color var(--tasty-motion-ui-fast) var(--tasty-ease-ui);
}
.tasty-help-hint__glyph svg { width: 100%; height: 100%; display: block; }
.tasty-help-hint:hover .tasty-help-hint__glyph,
.tasty-help-hint__glyph:hover,
.tasty-help-hint__glyph:focus-visible { color: var(--tasty-help-hint-color-hover); }
.tasty-help-hint__glyph.tasty-help-hint__glyph--warning,
.tasty-help-hint:hover .tasty-help-hint__glyph--warning { color: var(--tasty-help-hint-warning-color); }
@media (prefers-reduced-motion: reduce) { .tasty-help-hint__glyph { transition: none; } }
`;

let injected = false;
function ensureCss() {
  if (injected || typeof document === "undefined") return;
  const el = document.createElement("style");
  el.id = "tasty-help-hint-css";
  el.textContent = CSS;
  document.head.appendChild(el);
  injected = true;
}

const GLYPH = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10" />
    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
    <path d="M12 17h.01" />
  </svg>
);

// The words of a label that carries code runs, for the glyph's accessible name.
const textOf = (node) => (Array.isArray(node) ? node.map(textOf).join("")
  : typeof node === "string" || typeof node === "number" ? String(node)
  : React.isValidElement(node) ? textOf(node.props.children) : "");

export function HelpHint({ label, tone = "default", placement = "top", className = "", ...rest }) {
  ensureCss();
  const glyph = (
    <span className={"tasty-help-hint__glyph" + (tone === "warning" ? " tasty-help-hint__glyph--warning" : "")} tabIndex={0} role="img"
      aria-label={textOf(label) || "Help"} {...rest}>
      {tone === "warning" ? <Icon name="alertTriangle" /> : GLYPH}
    </span>
  );
  if (label == null) return glyph;
  return (
    <Tooltip content={label} placement={placement} className={["tasty-help-hint", className].filter(Boolean).join(" ")}>
      {glyph}
    </Tooltip>
  );
}
