// Android part: the view switch (P7). A strip of views under a page's head, one row unit tall, each view an equal share
// of the width and its own target. The selected view's name is in the primary ink and carries an edge at the bottom;
// the others are in the secondary ink. A view that cannot be used stays in place in the disabled ink, and the reason
// is a line under the strip, so the strip never changes its shape. A name is one line, cut at its end.
//
// The strip sits on the page ground (bg-app) over a menu-separator rule, as the title row sits over its rule. A view under
// a finger takes overlay-active, and its inks take the step the rules give on that ground, as a pressed list row does:
// a name in the secondary ink reads text-secondary-raised, and the selected view's edge reads accent-primary-raised.
import React from "react";

const v = (name) => `var(--tasty-${name})`;

export const VIEW_SWITCH_TOKENS = [
  ["android-popup-row-height", "size-48", "Strip height, and each view's target"],
  ["android-popup-font-size", "font-size-max", "View name"],
  ["space-sm", "", "Inset of a name inside its view"],
  ["selection-edge-width", "", "The selected view's edge, at its bottom, in accent-primary"],
  ["overlay-active", "", "A view under a finger"],
  ["text-secondary-raised", "", "A view's name that is not selected, under a finger"],
  ["accent-primary-raised", "", "The selected view's edge under a finger"],
  ["android-popup-padding-x", "space-lg", "Inset of the reason lines under the strip"],
  ["font-size-caption", "", "Reason lines under the strip"],
  ["space-xs", "", "Gap between reason lines"],
];

// views: [{ key, label, off }]; off is true when the view cannot be used. selected: the key shown. pressed: a key under
// a finger. reasons: Reason parts, one per view that is off, drawn under the strip.
export function ViewSwitch({ views, selected, pressed, reasons = null }) {
  return (
    <div style={{ flex: "none", display: "flex", flexDirection: "column", borderBottom: `${v("border-width")} solid ${v("menu-separator")}` }}>
      <div role="tablist" style={{ display: "flex", height: v("android-popup-row-height") }}>
        {views.map((view) => {
          const on = view.key === selected && !view.off;
          const down = pressed === view.key && !view.off;
          return (
            <span key={view.key} role="tab" aria-selected={on} aria-disabled={view.off || undefined}
              {...(view.off ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
              style={{ position: "relative", flex: "1 1 0", minWidth: 0, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center",
                padding: `0 ${v("space-sm")}`, background: down ? v("overlay-active") : "transparent" }}>
              <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: v("android-popup-font-size"), lineHeight: v("line-height-ui"),
                fontWeight: on ? v("font-weight-semibold") : undefined, color: view.off ? v("text-disabled") : on ? v("text-primary") : v(down ? "text-secondary-raised" : "text-secondary") }}>{view.label}</span>
              {on && <span aria-hidden="true" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: v("selection-edge-width"), background: v(down ? "accent-primary-raised" : "accent-primary") }} />}
            </span>
          );
        })}
      </div>
      {reasons && <div style={{ display: "flex", flexDirection: "column", gap: v("space-xs"), padding: `0 ${v("android-popup-padding-x")} ${v("space-sm")}` }}>{reasons}</div>}
    </div>
  );
}
