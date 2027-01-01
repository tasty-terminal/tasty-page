// Android part: the feedback frame (P3), one frame for every remote screen. It takes the words (title and body), up to
// two buttons, an optional text sent by others (a RemoteText, P4) and a tone. It does not know which failure it shows.
// Three forms:
//
//   Replace  takes the place of the content: an empty list, a load that failed, a connection that failed. The buttons
//            stay where the content was, so the screen can open again from there.
//   Band     sits on top of the content and hides none of it: a past result (saved, copied) or a condition that still
//            holds (a problem on a host, a connection that may be lost). A band for a past result has a close button;
//            closing it changes nothing else. A band for a condition has none and goes when the condition goes.
//   Reason   a short reason inside a row or under a field: why a row cannot be used, why a field is refused.
//
// Tone picks the glyph and its hue: info, success, warning, error. The words carry the meaning; the hue repeats it.
// Buttons never shorten their words. In Replace they stack, full width, the main one first. In a band they sit in a
// row under the words, right-aligned, and wrap to a new line when they do not fit.
import { pressable } from "./press.js";
import React from "react";
import { Icon } from "../../components/index.js";
import { s } from "../strings/remote.js";

const v = (name) => `var(--tasty-${name})`;

// Tone: [glyph name, glyph ink on bg-app or bg-sidebar, edge of a band].
export const TONES = {
  empty: [null, "text-secondary", null],
  info: ["info", "accent-info-raised", "accent-info-raised"],
  success: ["check", "accent-success-raised", "accent-success-raised"],
  warning: ["alertTriangle", "accent-warning-glyph", "accent-warning-glyph"],
  error: ["alertCircle", "accent-danger", "accent-danger"],
};

export const FEEDBACK_TOKENS = [
  ["android-popup-row-height", "size-48", "Each button, a band's least height, a band's close button"],
  ["android-popup-max-width", "size-320", "Widest a Replace block gets; its buttons take this width"],
  ["android-popup-padding-x", "space-lg", "Band inset, and the inset around a Replace block"],
  ["android-popup-font-size", "font-size-max", "Replace title, button words"],
  ["font-size-body", "", "Replace body, band words"],
  ["font-size-caption", "", "Reason"],
  ["icon-size-lg", "", "Replace glyph"],
  ["icon-size-md", "", "Band glyph, close glyph"],
  ["icon-size-xs", "", "Reason glyph"],
  ["tint-edge-width", "", "A band's leading edge in its tone's hue"],
  ["space-sm", "", "Gap between buttons; gap from a band's words to its buttons"],
  ["space-md", "", "Gap inside a Replace block; a band's top and bottom inset"],
];

// A button of the frame. primary: the main action, filled. block: full width, for Replace.
export function FrameButton({ label, primary, disabled, pressed, focused, block, onPress }) {
  const fill = disabled && primary ? v("state-disabled-fill") : primary ? v("button-primary-bg") : "transparent";
  const ink = disabled ? v("state-disabled-fg") : primary ? v("button-primary-fg") : v("text-primary");
  return (
    <span role="button" {...pressable(onPress, disabled)} aria-disabled={disabled || undefined} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ position: "relative", flex: "none", boxSizing: "border-box", minHeight: v("android-popup-row-height"), display: "inline-flex", alignItems: "center",
        justifyContent: "center", textAlign: "center", padding: `0 ${v("android-popup-padding-x")}`, borderRadius: v("radius"), fontSize: v("android-popup-font-size"),
        lineHeight: v("line-height-ui"), fontWeight: v("font-weight-semibold"), background: fill, color: ink, width: block ? "100%" : undefined,
        border: `${v("border-width")} solid ${disabled && primary ? v("state-disabled-border") : primary ? "transparent" : v("border-default")}`,
        outline: focused ? `${v("focus-ring-width")} solid ${v("border-focus")}` : "none", outlineOffset: v("border-width") }}>
      {label}
      {pressed && !disabled && <span aria-hidden="true" style={{ position: "absolute", inset: 0, borderRadius: "inherit", background: v("overlay-active") }} />}
    </span>
  );
}

// Replace. glyph: for an empty list, a kind glyph (folder, key) instead of the tone's. actions: FrameButtons, main first.
export function Replace({ tone = "error", glyph, title, body, detail, actions }) {
  const [name, ink] = TONES[tone];
  const g = glyph || name;
  return (
    <div role={tone === "error" || tone === "warning" ? "alert" : "status"}
      style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: `${v("space-xl")} ${v("android-popup-padding-x")}`, boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: v("android-popup-max-width"), display: "flex", flexDirection: "column", alignItems: "center", gap: v("space-md"), textAlign: "center" }}>
        {g && <span style={{ display: "inline-flex", color: v(glyph ? "text-secondary" : ink) }}><Icon name={g} size={v("icon-size-lg")} /></span>}
        <span style={{ fontSize: v("android-popup-font-size"), lineHeight: v("line-height-ui"), fontWeight: v("font-weight-semibold"), color: v("text-primary") }}>{title}</span>
        {body && <span style={{ fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), color: v("text-secondary") }}>{body}</span>}
        {detail && <div style={{ alignSelf: "stretch", textAlign: "left" }}>{detail}</div>}
        {actions && <div style={{ alignSelf: "stretch", display: "flex", flexDirection: "column", gap: v("space-sm"), marginTop: v("space-xs") }}>{actions}</div>}
      </div>
    </div>
  );
}

// Band. title: an optional first line in semibold. closable: a past result the user can close. actions: FrameButtons.
// detail: more text under the words, or a RemoteText. The close button stands beside the title and the words only: detail
// and actions run under it to the band's inset, so in a narrow split they keep the width they need.
// busy: a ProgressBar on the band's bottom edge, while what the band names is under way.
export function Band({ tone = "info", title, text, detail, actions, closable, closePressed, busy = null, closeLabel = s("btn_dismiss"), onPress }) {
  const [name, ink, edge] = TONES[tone];
  return (
    <div role={tone === "error" || tone === "warning" ? "alert" : "status"}
      style={{ flex: "none", position: "relative", boxSizing: "border-box", minHeight: v("android-popup-row-height"), display: "flex", alignItems: "flex-start",
        gap: v("space-md"), padding: `${v("space-md")} ${v("android-popup-padding-x")}`,
        background: v("bg-sidebar"), borderBottom: `${v("border-width")} solid ${v("separator")}`, borderLeft: `${v("tint-edge-width")} solid ${v(edge)}` }}>
      <span style={{ flex: "none", display: "inline-flex", alignItems: "center", height: `calc(${v("font-size-body")} * ${v("line-height-ui")})`, color: v(ink) }}>
        <Icon name={name} size={v("icon-size-md")} />
      </span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: v("space-sm") }}>
        <div style={{ display: "flex", flexDirection: "column", ...(closable ? { minHeight: `calc(${v("android-popup-row-height")} - ${v("space-md")} - ${detail || actions ? v("space-sm") : v("space-md")})`, marginRight: `calc(${v("android-popup-row-height")} + ${v("space-md")} - ${v("android-popup-padding-x")})` } : null) }}>
          {title && <span style={{ fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), fontWeight: v("font-weight-semibold"), color: v("text-primary") }}>{title}</span>}
          {text && <span style={{ fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), color: v(title ? "text-secondary" : "text-primary") }}>{text}</span>}
        </div>
        {detail}
        {actions && <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: v("space-sm") }}>{actions}</div>}
      </div>
      {closable && (
        <span role="button" aria-label={closeLabel} {...pressable(onPress)} style={{ position: "absolute", top: 0, right: 0, width: v("android-popup-row-height"), height: v("android-popup-row-height"),
          display: "inline-flex", alignItems: "center", justifyContent: "center", color: v("icon-button-fg"), background: closePressed ? v("overlay-active") : "transparent" }}>
          <Icon name="close" size={v("icon-size-md")} />
        </span>
      )}
      {busy && <div style={{ position: "absolute", left: 0, right: 0, bottom: `calc(-1 * ${v("border-width")})` }}>{busy}</div>}
    </div>
  );
}

// Words that belong to the row above them, when its detail line has no room: what an import leaves out, what a slot holds.
// They wrap, and start where the row's name starts. lead: the row starts with a check box or a glyph. children: Reasons.
export function RowNote({ lead = false, children }) {
  return (
    <div style={{ flex: "none", display: "flex", flexDirection: "column", gap: v("space-xs"),
      padding: `0 ${v("android-popup-padding-x")} ${v("space-md")} ${lead ? `calc(${v("android-popup-padding-x")} + ${v("icon-size-md")} + ${v("space-md")})` : v("android-popup-padding-x")}` }}>{children}</div>
  );
}

// Reason, inside a row or under a field. tone: muted (a row that cannot be used), error (a field refused), warning.
export function Reason({ tone = "muted", children }) {
  const glyph = tone === "error" ? "alertCircle" : tone === "warning" ? "alertTriangle" : null;
  const ink = tone === "error" ? "accent-danger-raised" : tone === "warning" ? "accent-warning-raised" : "text-muted";
  const mark = tone === "error" ? "accent-danger" : "accent-warning-glyph";
  return (
    <span style={{ display: "flex", alignItems: "flex-start", gap: v("space-xs"), fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), color: v(ink) }}>
      {glyph && (
        <span style={{ flex: "none", display: "inline-flex", alignItems: "center", height: `calc(${v("font-size-caption")} * ${v("line-height-ui")})`, color: v(mark) }}>
          <Icon name={glyph} size={v("icon-size-xs")} />
        </span>
      )}
      <span style={{ minWidth: 0 }}>{children}</span>
    </span>
  );
}
