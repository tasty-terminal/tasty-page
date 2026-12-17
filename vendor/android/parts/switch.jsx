// Android part: the switch at the end of a setting row (P16), the first on/off setting's part. The row is the target and
// a tap turns it; the switch only shows the state, so it has no target or focus ring of its own (the row takes focus
// from a hardware keyboard). Its sizes and colors are the desktop Switch's tokens, read as they are: the track is
// switch-track-width by switch-track-height, the thumb switch-thumb-size. Off: the track in switch-track-bg with the
// thumb at the start in switch-thumb-bg. On: the track in switch-track-bg-on with the thumb at the end in
// switch-thumb-bg-on. The thumb's place says the state, so the state is not told by color alone.
import React from "react";

const v = (name) => `var(--tasty-${name})`;

export const SWITCH_TOKENS = [
  ["switch-track-width", "", "Track width"],
  ["switch-track-height", "", "Track height"],
  ["switch-thumb-size", "", "Thumb"],
  ["switch-thumb-inset", "", "Thumb inset from the track edge"],
  ["switch-radius", "", "Track and thumb corners"],
  ["switch-track-bg", "", "Track, off"],
  ["switch-track-bg-on", "", "Track, on"],
  ["switch-thumb-bg", "", "Thumb, off"],
  ["switch-thumb-bg-on", "", "Thumb, on"],
];

// on: the state. disabled: the row cannot be used; the track and thumb take the disabled fills.
export function RowSwitch({ on, disabled }) {
  const track = disabled ? v("state-disabled-fill") : on ? v("switch-track-bg-on") : v("switch-track-bg");
  const thumb = disabled ? v("state-disabled-fg") : on ? v("switch-thumb-bg-on") : v("switch-thumb-bg");
  return (
    <span role="switch" aria-checked={on} aria-disabled={disabled || undefined} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ position: "relative", flex: "none", display: "inline-block", width: v("switch-track-width"), height: v("switch-track-height"), borderRadius: v("switch-radius"), background: track }}>
      <span aria-hidden="true" style={{ position: "absolute", top: v("switch-thumb-inset"), left: on ? `calc(100% - ${v("switch-thumb-inset")} - ${v("switch-thumb-size")})` : v("switch-thumb-inset"),
        width: v("switch-thumb-size"), height: v("switch-thumb-size"), borderRadius: v("switch-radius"), background: thumb }} />
    </span>
  );
}
