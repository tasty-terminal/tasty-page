// Android part: a form of several fields (P5), and the action bar at the bottom of a page. Each field has its label
// above it and its reason under it. The field is the input popup's field: one row unit tall, input-bg, a 1 px
// input-border, and when focused the border-focus edge with a 1 px ring flush outside it. A refused field draws the
// same two lines in input-border-invalid, and its reason says why in danger ink with a glyph, so the refusal is not
// told by color alone.
//
// The action bar stays at the bottom of the page and above an open on-screen keyboard; the fields scroll above it.
// Tasty neither opens nor closes the keyboard, and does nothing special when the space is short.
import React from "react";
import { Reason } from "./feedback.jsx";

const v = (name) => `var(--tasty-${name})`;

export const FORM_TOKENS = [
  ["android-popup-row-height", "size-48", "Field height, and each bar button"],
  ["android-popup-padding-x", "space-lg", "Form inset at each side, and the gap between fields"],
  ["android-popup-font-size", "font-size-max", "Field text"],
  ["font-size-caption", "", "Label and reason"],
  ["input-padding-x", "", "Text inset in the field"],
  ["space-xs", "", "Label to field, field to reason"],
  ["space-sm", "", "Bar inset, and the gap between bar buttons"],
];

// value, placeholder: the field's text. focused: has focus. invalid: refused; reason says why. mono: a value such as a
// host name. caret: mark where the system caret stands. end: a button at the field's end, such as Show in secret.jsx. A
// field in a popup, whose title names it, has no label drawn (bare) and keeps it as its description.
export function FormField({ label, value, placeholder, focused, invalid, reason, mono, caret, end, bare }) {
  const edge = invalid ? v("input-border-invalid") : focused ? v("input-border-focus") : v("input-border");
  const ring = invalid || focused;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: v("space-xs") }}>
      {!bare && <span style={{ fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), fontWeight: v("font-weight-semibold"), color: v("text-secondary") }}>{label}</span>}
      <div role="textbox" aria-label={label} aria-invalid={invalid || undefined} aria-readonly="true"
        style={{ boxSizing: "border-box", height: v("android-popup-row-height"), display: "flex", alignItems: "center", padding: `0 ${v("input-padding-x")}`,
          background: v("input-bg"), color: v("input-fg"), fontSize: v("android-popup-font-size"), borderRadius: v("input-radius"), border: `${v("border-width")} solid ${edge}`,
          boxShadow: ring ? `0 0 0 ${v("border-width")} ${edge}` : "none", overflow: "hidden", whiteSpace: "pre", fontFamily: mono && value ? v("font-mono") : undefined }}>
        {value
          ? <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{value}</span>
          : <span style={{ color: v("input-placeholder"), overflow: "hidden", textOverflow: "ellipsis" }}>{placeholder}</span>}
        {caret && <span aria-hidden="true" style={{ flex: "none", width: v("selection-edge-width"), height: "1.2em", background: v("text-primary") }} />}
        {end}
      </div>
      {reason && <Reason tone={invalid ? "error" : "muted"}>{reason}</Reason>}
    </div>
  );
}

// The fields, in a column with the form's inset.
export function Form({ children }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: v("android-popup-padding-x"), padding: v("android-popup-padding-x") }}>{children}</div>;
}

// The bottom action bar: bg-panel over a menu-separator rule, buttons right-aligned, the confirming one last, as in the
// input popup. Buttons that do not fit on one line wrap; none is shortened.
export function FormBar({ children }) {
  return (
    <div style={{ flex: "none", display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: v("space-sm"), padding: v("space-sm"), background: v("bg-panel"),
      borderTop: `${v("border-width")} solid ${v("menu-separator")}` }}>{children}</div>
  );
}
