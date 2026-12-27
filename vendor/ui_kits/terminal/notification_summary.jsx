import React from "react";
import * as DS_ns from "../../components/index.js";

// Tasty UI kit — LNB notification summary (2026-10-17).
// A small block directly ABOVE the Tools · Plugins · Accounts · Settings block of the sidebar.
// The whole block is ONE button: click (or the existing notifications shortcut) toggles the popup.
// It is a separate axis from surface attention — workspace rows get no new badge.
//
//   expanded (212):  [bell] Notifications ............ [⊘ 2][△ 1][ⓘ 14]     line 1, 24 high
//                    [glyph] latest unread title (1 line, ellipsis) ... 2m   line 2, only if unread > 0
//
// Counts = unread per level of THIS window's list. 0 → no pill; > 99 → "99+"; all 0 → label in
// muted ink, no line 2. Arrival only updates counts + line 2:
// the popup never opens by itself and focus/selection/scroll stay where they are.
// Tooltip (title stand-in): "Notifications — 2 errors · 1 warning · 14 info" / "Notifications — no unread".
//
// 2026-12-09, the notifications widget of a bar (bay.jsx). axis "vertical" (a sidebar, the default) is the block above.
// axis "horizontal" (the top or bottom bar) is line 1 alone, as wide as its content: [bell] Notifications [pills]. A
// top or bottom bar holds one row, so line 2 is not drawn there; the popup it opens lists the latest. edge false leaves
// out the block's own 1px top separator, for a bar that draws the separators between its widgets itself. tabIndex -1
// takes the button out of the Tab order (the bar widgets take the pointer only).

const DS = () => DS_ns;
const LEVEL_GLYPH = { error: "alertCircle", warning: "alertTriangle", info: "info" };

function summaryLabel({ error = 0, warning = 0, info = 0 } = {}) {
  const { notificationCountLabel } = DS();
  const parts = [["error", error], ["warning", warning], ["info", info]].filter(([, n]) => n > 0)
    .map(([l, n]) => (notificationCountLabel ? notificationCountLabel(l, n) : n + " " + l));
  return "Notifications — " + (parts.length ? parts.join(" · ") : "no unread");
}

function useHover(force) {
  const [h, setH] = React.useState(false);
  return [force != null ? force : h, { onMouseEnter: () => setH(true), onMouseLeave: () => setH(false) }];
}

function NotificationSummary({ counts = {}, latest = null, open = false, hover: forceHover, onOpen, axis = "vertical", edge = true, tabIndex }) {
  const { Icon, NotificationBadgeGroup } = DS();
  const [hover, hov] = useHover(forceHover);
  const { error = 0, warning = 0, info = 0 } = counts;
  const any = error + warning + info > 0;
  const bg = open ? "var(--tasty-notification-summary-bg-open)" : hover ? "var(--tasty-notification-summary-bg-hover)" : "transparent";
  const lit = hover || open;
  const label = lit ? "var(--tasty-text-secondary-raised)" : "var(--tasty-notification-summary-label-fg)";
  const meta = lit ? "var(--tasty-text-muted-raised)" : "var(--tasty-notification-summary-meta-fg)";
  const across = axis === "horizontal";
  const line2 = !across && any && latest;
  return (
    <div style={{ padding: across ? "0" : "var(--tasty-notification-summary-pad)", borderTop: edge && !across ? "var(--tasty-border-width) solid var(--tasty-separator)" : "none",
      ...(across ? { height: "100%", display: "flex", alignItems: "center", minWidth: 0 } : null) }}>
      <button type="button" tabIndex={tabIndex} {...hov} onClick={(e) => onOpen && onOpen(e.currentTarget.getBoundingClientRect())}
        title={summaryLabel(counts)} aria-label={summaryLabel(counts)} aria-haspopup="dialog" aria-expanded={open} data-notification-summary=""
        style={{ appearance: "none", border: 0, font: "inherit", textAlign: "left", cursor: "pointer", width: across ? "auto" : "100%", display: "flex", flexDirection: "column",
          padding: line2 ? "0 var(--tasty-notification-summary-pad-x) var(--tasty-space-xs)" : "0 var(--tasty-notification-summary-pad-x)",
          borderRadius: "var(--tasty-radius)", background: bg, minWidth: 0 }}>
        <span style={{ display: "flex", alignItems: "center", gap: "var(--tasty-notification-summary-icon-gap)", height: "var(--tasty-notification-summary-row-height)", minWidth: 0 }}>
          <span style={{ display: "inline-flex", flex: "none", color: any ? label : "var(--tasty-notification-summary-label-fg-empty)" }}><Icon name="bell" size={16} /></span>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-body)",
            color: any ? label : "var(--tasty-notification-summary-label-fg-empty)" }} data-part="label">Notifications</span>
          {NotificationBadgeGroup && <NotificationBadgeGroup error={error} warning={warning} info={info} />}
        </span>
        {line2 && (
          <span style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", minWidth: 0, paddingLeft: "calc(var(--tasty-size-16) + var(--tasty-notification-summary-icon-gap))" }}>
            <span data-part="meta" style={{ display: "inline-flex", flex: "none", color: meta }}><Icon name={LEVEL_GLYPH[latest.level] || "info"} size={12} /></span>
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              fontSize: "var(--tasty-notification-summary-preview-font-size)", lineHeight: "var(--tasty-line-height-ui)", color: label }}>{latest.title}</span>
            {latest.time && <span style={{ flex: "none", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: meta }}>{latest.time}</span>}
          </span>
        )}
      </button>
    </div>
  );
}

const notificationSummaryLabel = summaryLabel;

export { NotificationSummary, notificationSummaryLabel };
