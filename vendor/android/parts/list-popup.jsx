// Android part: the list popup. Every menu on Android uses this one form: a list in the middle of the window over a
// scrim, not a context menu at the finger as on the desktop. That covers a long press (the tab menu) and the logo
// (the Tasty menu). An open on-screen keyboard stays open and is never pushed away: the popup centres in the window
// area above it, and its rows scroll when that area is short. At least one whole row shows in any area that can hold one:
// what stays above the rows gives way first, in the order fitRows has. The list opens at its top, or as far down as it
// takes to show a row that can be picked: a heading or a row that is not available is never all there is to see. That is
// settled again when the height of an open list changes, but only when no row that can be picked is left in view. In an area
// too short for the popup's border, one row and the row under the list when there is one, and only there, the on-screen
// keyboard closes.
//
// Whole rows only. Every item in the list is one row unit tall: an action row, a row in effect, a disabled row and a
// group heading alike. A group rule is drawn on the top edge of the group's first row, inside it, so it adds no height.
// The list area is a whole number of rows tall, and scrolling comes to rest on row edges, so a row is never shown in
// part.
//
// A list that scrolls says so. While any row is out of view, a scroll lane stands at the right of the list: a chevron
// at each end, lit when rows lie that way and dimmed when that end is reached, and a thumb between them for the share
// in view and the place. It shows the whole time the list can scroll, not only during a scroll, and never covers a row.
//
// A menu the user made (Easy controls) has no title: it starts with its description when it has one, and with its rows
// when it does not. A menu it opens takes its place in the same popup and starts with a back row that names the item
// that opened it. Rows from different sources can be told apart by two rules: a group rule across the whole width, and
// a thin rule inset at both sides between rows of one source.
//
// One list does not stand in the middle: the workspaces, which drop down from their button in the tab bar. The rest is
// the same form, with New workspace in a row of its own under the list.
//
// Drawn here, not taken from vendor/components, because its shape differs from the desktop menu. Colors and type are
// canon tokens, and its sizes are the --tasty-android-popup-* tokens in tokens/components.css, listed below for the
// gallery tables. Icons come from vendor/icons through Icon.
import { pressable } from "./press.js";
import React, { useLayoutEffect, useRef, useState } from "react";
import { Icon } from "../../components/index.js";

// Token, the canon token it reads, and what it sets.
export const LIST_POPUP_TOKENS = [
  ["android-popup-max-width", "size-320", "Widest the popup gets. Narrower areas keep the side margin instead"],
  ["android-popup-wide-width", "size-480", "Widest a popup with a long text and a list gets, such as what a save removes, so it stays short where the window has the width"],
  ["android-popup-margin", "space-lg", "Space between the popup and the edge of the area it sits in, on every side"],
  ["android-popup-title-height", "size-48", "Title row, its rule included: the name of what was pressed"],
  ["android-popup-row-height", "size-48", "The row unit. Every list item is one unit; an action row is also its target"],
  ["android-popup-padding-x", "space-lg", "Inset of the title, headings and row labels"],
  ["android-popup-font-size", "font-size-max", "Title and row labels"],
  ["android-popup-lane-width", "size-24", "Scroll lane at the right of a list that scrolls. The rows give up this width"],
  ["android-popup-lane-glyph", "icon-size-md", "Chevron at each end of the lane"],
  ["android-popup-thumb-width", "space-xs", "Thumb in the lane"],
];

const ruleAbove = { borderTop: "var(--tasty-border-width) solid var(--tasty-menu-separator)" };
const glyphSlot = { flex: "none", display: "inline-flex", width: "var(--tasty-icon-size-md)" };

// A row. rule: this row starts a group, with a rule across the whole width. thin: this row follows a row of the same
// source, with a thin rule inset at both sides (the merged menu of the … button). disabled: shown in place and not
// tappable, never hidden, so rows do not move between openings. current: the one row already in effect, such as the
// workspace on screen. icon: a leading glyph, the icon of the button the row stands for. indent: keep the glyph's room
// empty, so the label lines up with rows that have one. chevron: the row opens another menu in its place.
// quiet: the row runs nothing and only closes the menu, such as Cancel, so its label is in secondary ink.
// value: a word at the row's end, such as the bar a widget is on now. lead: a node before the label at its own width,
// such as the small picture of a layout.
// label may be a React node; iconNode replaces the named glyph with one the user added.
export function ListPopupRow({ label, pressed, disabled, current, rule, thin, icon, iconNode, indent, chevron, quiet, value, lead, onPress }) {
  const ink = disabled ? "var(--tasty-text-disabled)" : quiet ? "var(--tasty-text-secondary)" : "var(--tasty-text-primary)";
  return (
    <div role="menuitem" {...pressable(onPress, disabled)} aria-disabled={disabled || undefined} aria-current={current || undefined} aria-haspopup={chevron ? "menu" : undefined} data-popup-item=""
      {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ position: "relative", flex: "none", boxSizing: "border-box", height: "var(--tasty-android-popup-row-height)", display: "flex", alignItems: "center", gap: icon || iconNode || indent || lead ? "var(--tasty-space-md)" : "var(--tasty-space-sm)",
        padding: "0 var(--tasty-android-popup-padding-x)", fontSize: "var(--tasty-android-popup-font-size)", scrollSnapAlign: "start",
        color: ink, fontWeight: current ? "var(--tasty-font-weight-semibold)" : undefined,
        background: pressed && !disabled ? "var(--tasty-overlay-active)" : "transparent", ...(rule ? ruleAbove : null) }}>
      {thin && !rule && <span aria-hidden="true" style={{ position: "absolute", top: 0, left: "var(--tasty-android-popup-padding-x)", right: "var(--tasty-android-popup-padding-x)", height: "var(--tasty-border-width)", background: "var(--tasty-separator)" }} />}
      {lead}
      {(icon || iconNode) && <span style={{ ...glyphSlot, color: disabled ? "var(--tasty-text-disabled)" : "var(--tasty-text-secondary)" }}>{iconNode || <Icon name={icon} size="var(--tasty-icon-size-md)" />}</span>}
      {indent && !icon && !iconNode && <span aria-hidden="true" style={glyphSlot} />}
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
      {value && <span style={{ flex: "none", maxWidth: "50%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-body)", color: disabled ? "var(--tasty-text-muted)" : "var(--tasty-text-secondary)" }}>{value}</span>}
      {current && <span style={{ flex: "none", display: "inline-flex", color: "var(--tasty-accent-primary)" }}><Icon name="check" size="var(--tasty-icon-size-md)" /></span>}
      {chevron && <span style={{ flex: "none", display: "inline-flex", color: disabled ? "var(--tasty-text-disabled)" : "var(--tasty-text-secondary)" }}><Icon name="chevronRight" size="var(--tasty-icon-size-md)" /></span>}
    </div>
  );
}

// The back row of a menu opened from an item of another: a back glyph and the opening item's name, on the title row's
// ground and height. The whole row is the target and goes one menu back, as the system back does.
function BackHead({ label, pressed, backLabel }) {
  return (
    <div role="button" aria-label={backLabel} style={{ flex: "none", boxSizing: "border-box", height: "var(--tasty-android-popup-title-height)", display: "flex", alignItems: "center",
      paddingRight: "var(--tasty-android-popup-padding-x)", fontSize: "var(--tasty-android-popup-font-size)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)",
      color: "var(--tasty-text-primary)", background: pressed ? "var(--tasty-overlay-active)" : "transparent", borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)" }}>
      <span style={{ flex: "none", width: "var(--tasty-android-popup-row-height)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--tasty-icon-button-fg)" }}>
        <Icon name="chevronLeft" size="var(--tasty-icon-size-md)" />
      </span>
      <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
    </div>
  );
}

// The description of a menu the user made: the words above its rows. Body size, primary ink, wrapping to three lines
// at most and cut at the end of the third. It stays in view while the rows scroll, as a title does, and is left out when
// the area would have no room for a row with it.
export function MenuNote({ children }) {
  return (
    <div data-menu-note="" style={{ flex: "none", boxSizing: "border-box", padding: "var(--tasty-space-md) var(--tasty-android-popup-padding-x)", borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)",
      fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-primary)" }}>
      <span style={{ display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" }}>{children}</span>
    </div>
  );
}

// A group heading, such as Workspaces. One row unit, label at the bottom, not a target.
export function ListPopupHeading({ label, rule }) {
  return (
    <div role="presentation" data-popup-item="" style={{ flex: "none", boxSizing: "border-box", height: "var(--tasty-android-popup-row-height)", display: "flex", alignItems: "flex-end",
      padding: "0 var(--tasty-android-popup-padding-x) var(--tasty-space-sm)", scrollSnapAlign: "start", fontSize: "var(--tasty-font-size-caption)", fontWeight: "var(--tasty-font-weight-semibold)",
      color: "var(--tasty-text-secondary)", ...(rule ? ruleAbove : null) }}>{label}</div>
  );
}

// How many whole rows fit, at least one. free: the height of the area the popup sits in. The keyboard, the window and the
// font scale are the user's choice and stay as they are. When the title, the description and one row do not fit together,
// these give way in turn, and only as far as that row needs: the description; then the margin over and under the popup;
// then the title row or the back row. The row under the list never gives way. They come back as soon as the area has room for them.
// title: the height of the title row or the back row. note: that of the description. foot: that of the row under the list.
export function fitRows({ free, count, row, title, note = 0, foot = 0, margin, border }) {
  const room = free - 2 * border - foot;
  const rows = (above) => Math.floor((room - 2 * margin - above) / row);
  if (rows(title + note) >= 1) return { margin, rows: Math.min(rows(title + note), count), title: true, note: true };
  if (rows(title) >= 1) return { margin, rows: Math.min(rows(title), count), title: true, note: false };
  const withTitle = room - title >= row;
  return { margin: Math.max(0, Math.min(margin, Math.floor((room - (withTitle ? title : 0) - row) / 2))), rows: 1, title: withTitle, note: false };
}

// The scroll lane. above, below: rows lie that way. share: the part of the list in view. at: how far it is scrolled, 0 to 1.
// A chevron is lit in text-secondary when rows lie its way and dimmed to text-disabled at that end. Not a target: the
// list scrolls by swipe.
function LaneEnd({ dir, lit }) {
  return (
    <span aria-hidden="true" {...(lit ? null : { "data-ink-grade": "none", "data-ink-why": "disabled" })}
      style={{ flex: "none", height: "var(--tasty-android-popup-lane-width)", display: "flex", alignItems: "center", justifyContent: "center",
        color: lit ? "var(--tasty-text-secondary)" : "var(--tasty-text-disabled)" }}>
      <Icon name={dir === "up" ? "chevronUp" : "chevronDown"} size="var(--tasty-android-popup-lane-glyph)" />
    </span>
  );
}
export function ScrollLane({ above, below, share, at }) {
  return (
    <div data-scroll-lane={above && below ? "both" : above ? "above" : below ? "below" : "none"}
      style={{ flex: "none", width: "var(--tasty-android-popup-lane-width)", display: "flex", flexDirection: "column", background: "var(--tasty-surface-raised)" }}>
      <LaneEnd dir="up" lit={above} />
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
        <span style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", width: "var(--tasty-android-popup-thumb-width)", borderRadius: "var(--tasty-radius-sm)",
          background: "var(--tasty-text-muted)", height: `${share * 100}%`, top: `${at * (1 - share) * 100}%` }} />
      </div>
      <LaneEnd dir="down" lit={below} />
    </div>
  );
}

const px = (el, name) => parseFloat(getComputedStyle(el).getPropertyValue(name));

// The popup over a window. under is the app window's content, inert while the popup is open. keyboard is the height of
// an open on-screen keyboard in px, or 0: the keyboard stays where it is, outside the scrim, and the popup centres in
// what is left above it. scrollTo puts the list at a scroll position, for specimens that show a scrolled list; without it
// the list stands where the app opens it.
// expanded: for the gallery, show every row and let the frame grow instead of scrolling. onFit reports what the app
// would show in the frame's real free height: { count, rows }. sub: a second line in the title row, inside its height,
// for words that must stay in view while the rows scroll: what Back does in the Tasty menu that Back opened, or why a link's list
// has no Open while the connection opens.
// A menu the user made passes no title. back: { label, pressed } draws the back row of a menu opened from an item.
// note: the menu's description. backLabel: the back row's content description.
// foot: one row under the list that stays while the list scrolls. label: the list's content description when it has no title.
// drop: the list drops down from a button in the tab bar instead of standing in the middle: { top, right }, the tab bar's
// bottom edge and the room right of the tab bar, in px. It keeps the margin to the other edges.
export function ListPopup({ title, label, sub, back, backLabel, note, children, under, keyboard = 0, scrollTo, expanded = false, onFit, foot, drop, onDismiss, dismissLabel }) {
  const area = useRef(null);
  const body = useRef(null);
  const top = useRef(null);
  const words = useRef(null);
  const last = useRef(null);
  const placed = useRef(false);
  const [fit, setFit] = useState(null);
  const [grow, setGrow] = useState(0);
  const [pos, setPos] = useState({ top: 0, max: 0 });

  useLayoutEffect(() => {
    const el = area.current;
    const count = body.current.querySelectorAll(":scope > [data-popup-item]").length;
    const v = { row: px(el, "--tasty-android-popup-row-height"), title: top.current ? top.current.offsetHeight : 0, note: words.current ? words.current.offsetHeight : 0, foot: last.current ? last.current.offsetHeight : 0, margin: px(el, "--tasty-android-popup-margin"),
      border: px(el, "--tasty-border-width") };
    const over = drop ? drop.top + px(el, "--tasty-space-xs") - v.margin : 0;
    const real = fitRows({ free: el.clientHeight - over, count, ...v });
    if (onFit) onFit({ count, rows: real.rows });
    if (expanded) {
      const need = v.title + v.note + v.foot + count * v.row + 2 * v.border + 2 * v.margin + over;
      setGrow(Math.max(el.clientHeight, need));
      setFit({ count, margin: v.margin, rows: count, title: true, note: true });
    } else setFit({ count, ...real });
  }, [keyboard, expanded, note]);

  useLayoutEffect(() => {
    const el = body.current;
    if (!fit || !el) return;
    const row = px(el, "--tasty-android-popup-row-height");
    const free = [...el.querySelectorAll(":scope > [data-popup-item]")].map((i) => i.getAttribute("role") === "menuitem" && !i.hasAttribute("aria-disabled"));
    const from = Math.round(el.scrollTop / row);
    if (scrollTo !== undefined) el.scrollTop = scrollTo;
    else if (!placed.current || !free.slice(from, from + fit.rows).includes(true)) el.scrollTop = Math.max(0, free.indexOf(true) - fit.rows + 1) * row;
    placed.current = true;
    setPos({ top: el.scrollTop, max: el.scrollHeight - el.clientHeight });
  }, [fit, scrollTo]);

  const hidden = fit ? fit.count - fit.rows : 0;
  const onScroll = () => setPos({ top: body.current.scrollTop, max: body.current.scrollHeight - body.current.clientHeight });
  return (
    <div style={{ position: "relative", flex: 1, height: grow ? undefined : "100%", display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div ref={area} style={{ position: "relative", flex: grow ? "none" : 1, minHeight: 0, height: grow ? `${grow}px` : undefined }}>
        {/* Out of flow, so what lies under the scrim never sets the free height the popup is fitted to. */}
        <div data-audit-exempt="under-scrim" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{under}</div>
        <div style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)", display: "flex", alignItems: drop ? "flex-start" : "center", justifyContent: drop ? "flex-end" : "center",
          padding: drop ? `calc(${drop.top}px + var(--tasty-space-xs)) calc(${drop.right}px + var(--tasty-android-popup-margin)) var(--tasty-android-popup-margin) var(--tasty-android-popup-margin)` : fit ? `${fit.margin}px var(--tasty-android-popup-margin)` : "var(--tasty-android-popup-margin)", boxSizing: "border-box" }}>
          {onDismiss && <div role="button" aria-label={dismissLabel} {...pressable(onDismiss)} style={{ position: "absolute", inset: 0 }} />}
          <div role="menu" aria-label={typeof title === "string" && title ? title : label} style={{ position: onDismiss ? "relative" : undefined, width: "100%", maxWidth: "var(--tasty-android-popup-max-width)", display: "flex", flexDirection: "column", boxSizing: "content-box",
            background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: drop ? "var(--tasty-shadow-popover)" : "var(--tasty-shadow-modal)",
            fontFamily: "var(--tasty-font-ui)", overflow: "hidden", visibility: fit ? "visible" : "hidden" }}>
            {(title || back) && (!fit || fit.title) && (
              <div ref={top} style={{ flex: "none", display: "flex", flexDirection: "column" }}>
                {title && (
                  <div style={{ flex: "none", boxSizing: "border-box", height: "var(--tasty-android-popup-title-height)", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 var(--tasty-android-popup-padding-x)",
                    fontSize: "var(--tasty-android-popup-font-size)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)", borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)" }}>
                    <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>
                    {sub && <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-caption)", fontWeight: "var(--tasty-font-weight-normal)", color: "var(--tasty-text-secondary)" }}>{sub}</span>}
                  </div>
                )}
                {back && <BackHead label={back.label} pressed={back.pressed} backLabel={backLabel} />}
              </div>
            )}
            {note && (!fit || fit.note) && <div ref={words} style={{ flex: "none" }}><MenuNote>{note}</MenuNote></div>}
            <div style={{ display: "flex", flex: "none" }}>
              <div ref={body} onScroll={onScroll} data-popup-list="" style={{ flex: 1, minWidth: 0, height: fit ? `calc(${fit.rows} * var(--tasty-android-popup-row-height))` : undefined, overflowY: "auto",
                scrollbarWidth: "none", scrollSnapType: "y mandatory", display: "flex", flexDirection: "column" }}>{children}</div>
              {hidden > 0 && <ScrollLane above={pos.top > 1} below={pos.top < pos.max - 1} share={fit.rows / fit.count} at={pos.max ? pos.top / pos.max : 0} />}
            </div>
            {foot && <div ref={last} style={{ flex: "none" }}>{foot}</div>}
          </div>
        </div>
      </div>
      {keyboard > 0 && (
        // A stand-in for the system keyboard, which Tasty does not draw. It marks the space the popup leaves alone.
        <div style={{ flex: "none", height: `${keyboard}px`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box",
          background: "var(--tasty-bg-sidebar)", border: "var(--tasty-border-width) dashed var(--tasty-border-control)",
          fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>On-screen keyboard, stays open</div>
      )}
    </div>
  );
}
