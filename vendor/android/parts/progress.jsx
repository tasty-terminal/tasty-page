// Android part: progress (P10). A bar, and the places it is shown in:
//
//   ProgressBar   a thin bar. Without a value it is indeterminate: a third of its length slides from start to end and
//                 starts again, one pass per spinner-duration, and it stands still with reduced motion. With a value
//                 it fills that share. The specimens draw the slide at one moment.
//   ProgressRow   a row unit that says what is in progress, with Cancel at its end, for work started from a row.
//   ProgressBlock takes the place of the content while a screen opens or loads, as a Replace does (P3). Opening has no
//                 deadline, so Cancel is always there. Waiting in line for another connection names the screen and
//                 the host that hold the line, and gives both cancels.
//
// The track is surface-raised (raised), a ground the rules allow under the progress fill. An Android bar sits on the
// page ground (bg-app), so it takes this token in place of the desktop Progress's progress-track-bg (bg-app), which
// would match the page and hide the track's end. On raised the fill keeps 3:1 (Mocha 5.97, Latte 3.18), and raised
// differs from bg-app. The fill stays progress-fill-bg.
//
// The words do not change with time: opening that takes long says the same thing, because the app sets no deadline.
import React from "react";
import { FrameButton } from "./feedback.jsx";

const v = (name) => `var(--tasty-${name})`;

export const PROGRESS_TOKENS = [
  ["progress-height", "", "Bar thickness"],
  ["progress-radius", "", "Bar ends"],
  ["progress-fill-bg", "", "Fill, and the sliding part of an indeterminate bar"],
  ["surface-raised", "", "Track: a ground the rules allow under the progress fill. An Android bar sits on the page ground (bg-app), so it takes this token in place of the desktop Progress's progress-track-bg (bg-app)"],
  ["spinner-duration", "", "One pass of the indeterminate slide"],
  ["android-popup-row-height", "size-48", "ProgressRow height, and Cancel"],
];

// value: 0 to 1, or null for indeterminate. at: where the indeterminate part is drawn, 0 to 1 (specimens only).
export function ProgressBar({ value = null, at = 0.3 }) {
  const part = value === null ? { left: `${at * 66.7}%`, width: "33.3%" } : { left: 0, width: `${value * 100}%` };
  return (
    <div role="progressbar" aria-valuenow={value === null ? undefined : Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}
      style={{ position: "relative", height: v("progress-height"), borderRadius: v("progress-radius"), background: v("surface-raised"), overflow: "hidden" }}>
      <span style={{ position: "absolute", top: 0, bottom: 0, ...part, borderRadius: v("progress-radius"), background: v("progress-fill-bg") }} />
    </div>
  );
}

// A row in progress: label on the row, Cancel at the end, the bar on the row's bottom edge.
export function ProgressRow({ label, cancel, value = null }) {
  return (
    <div role="status" style={{ position: "relative", flex: "none", boxSizing: "border-box", height: v("android-popup-row-height"), display: "flex", alignItems: "center",
      gap: v("space-md"), padding: `0 ${v("space-sm")} 0 ${v("android-popup-padding-x")}` }}>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: v("android-popup-font-size"), color: v("text-primary") }}>{label}</span>
      {cancel && <span style={{ flex: "none", display: "inline-flex" }}>{cancel}</span>}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}><ProgressBar value={value} /></div>
    </div>
  );
}

// In place of the content. title: what is in progress. body: more about it, as the line owner. actions: FrameButtons,
// full width, the screen's own Cancel first.
export function ProgressBlock({ title, body, value = null, actions }) {
  return (
    <div role="status" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: `${v("space-xl")} ${v("android-popup-padding-x")}`, boxSizing: "border-box" }}>
      <div style={{ width: "100%", maxWidth: v("android-popup-max-width"), display: "flex", flexDirection: "column", alignItems: "center", gap: v("space-md"), textAlign: "center" }}>
        <span style={{ fontSize: v("android-popup-font-size"), lineHeight: v("line-height-ui"), fontWeight: v("font-weight-semibold"), color: v("text-primary") }}>{title}</span>
        <div style={{ alignSelf: "stretch" }}><ProgressBar value={value} /></div>
        {body && <span style={{ fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), color: v("text-secondary") }}>{body}</span>}
        {actions && <div style={{ alignSelf: "stretch", display: "flex", flexDirection: "column", gap: v("space-sm"), marginTop: v("space-xs") }}>{actions}</div>}
      </div>
    </div>
  );
}

export { FrameButton };
