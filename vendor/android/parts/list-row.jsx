// Android part: the list row of a page (P2). One row unit tall, like every Android list item: a name line, and under it
// an optional detail line in caption size, both inside the unit. A glyph can lead; marks, a value, a chevron or one
// icon button can end it. The README's list rules hold on a page as in a popup: whole rows, one unit each, a group
// heading is a row too, and a list that scrolls shows the lane.
//
// A row that cannot be used stays in place, its name in text-disabled. Its reason takes the detail line in text-muted,
// because a reason is read (vendor/RULES.md section 3, Disabled). Where a mark or band already gives the reason,
// the row keeps its detail and carries the reason in its description. A pressed row takes overlay-active, and each
// ink takes the step the rules give on that ground.
//
// Long names: an alias, a key name or a label is cut at its end. A path is cut at its start, so its last part stays.
// Marks never shrink, except beside an end button (below): the name gives way first. The half limit is on the end slot;
// a separate chevron sits outside it.
//
// The end, measured in this order. A button or chevron at the end takes its fixed width first and never shrinks: a
// RowButton keeps its whole row unit, the 48 dp target. The end then takes its marks or value, at most half the row
// inside its insets. The name and detail take the rest, which is never less than the other half less the leading glyph,
// so the name is not cut to nothing. When the marks do not fit in the half beside a button, they are cut at the end of
// their words (Mark cut), each keeping its box and glyph; two marks share the room. They are not moved to another line.
//
// A row whose label and detail are short words of the app and whose value can be long, such as Name and Action on a
// button's page, sets endWide: the two lines keep their own width and the value takes the rest of the row, so it is not
// cut at the half. A longer note does not go on the detail line of such a row but under it (RowNote).
import { pressable } from "./press.js";
import React from "react";
import { Icon } from "../../components/index.js";

export const LIST_ROW_TOKENS = [
  ["android-popup-row-height", "size-48", "Row height: the row unit, with one line or two"],
  ["android-popup-padding-x", "space-lg", "Inset at each side, and of a group heading"],
  ["android-popup-font-size", "font-size-max", "Name line"],
  ["font-size-caption", "", "Detail line, and the reason of a row that cannot be used"],
  ["icon-size-md", "", "Leading glyph, chevron, end button glyph"],
  ["space-md", "", "Gap between the leading glyph and the text, and before the end"],
  ["space-xs", "", "Gap between marks"],
  ["space-sm", "", "Gap between the name and a mark on the name line"],
];

const v = (name) => `var(--tasty-${name})`;
const cut = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

// A text line cut at its start, for a path.
export function PathText({ children, style, ...props }) {
  return <span {...props} style={{ ...cut, direction: "rtl", textAlign: "left", fontFamily: v("font-mono"), ...style }}><bdi>{children}</bdi></span>;
}

// lead: a RowCheck before the text. icon: leading glyph. name and detail: the two lines; mono or path draw a line in the mono face. end: marks, a value
// or an end button. nameEnd: a mark on the name line, after the name, when the detail line needs the row's whole width;
// the name gives way first, cut as it is without a mark: a path at its start, so its last part stays. chevron: the row opens another page. disabled: shown in place; reason replaces the detail line
// unless reasonKeepsDetail puts it in the row description alone.
// pressed: a finger on it. rule: the row starts a group without a heading.
export function ListRow({ lead, icon, name, nameEnd, nameMono, namePath, detail, detailMono, detailPath, detailTone, end, endWide, chevron, disabled, reason, reasonKeepsDetail, pressed, rule, selected, onPress }) {
  const showReason = disabled && reason && !reasonKeepsDetail;
  const sub = showReason ? reason : detail;
  const disabledInk = disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null;
  const Name = namePath ? PathText : "span";
  const subInk = disabled ? v("text-muted") : detailTone ? v(detailTone) : v(pressed ? "text-muted-raised" : "text-muted");
  const nameStyle = { ...cut, minWidth: 0, fontSize: v("android-popup-font-size"), lineHeight: v("line-height-ui"), color: disabled ? v("text-disabled") : v("text-primary"),
    fontFamily: nameMono || namePath ? v("font-mono") : undefined, fontWeight: selected ? v("font-weight-semibold") : undefined };
  const label = <Name {...disabledInk} style={nameStyle}>{name}</Name>;
  const subStyle = { ...cut, fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), color: subInk, fontFamily: detailMono || detailPath ? v("font-mono") : undefined };
  return (
    <div role={onPress ? "button" : "listitem"} {...pressable(onPress, disabled)} aria-disabled={disabled || undefined} aria-description={disabled && reasonKeepsDetail ? reason : undefined} data-list-row=""
      style={{ position: "relative", flex: "none", boxSizing: "border-box", height: v("android-popup-row-height"), display: "flex", alignItems: "center", gap: v("space-md"),
        padding: `0 ${v("android-popup-padding-x")}`, background: pressed && !disabled ? v("overlay-active") : "transparent",
        ...(rule ? { borderTop: `${v("border-width")} solid ${v("menu-separator")}` } : null) }}>
      {lead}
      {icon && (
        <span {...disabledInk}
          style={{ flex: "none", display: "inline-flex", color: disabled ? v("text-disabled") : v("text-secondary") }}><Icon name={icon} size={v("icon-size-md")} /></span>
      )}
      <div style={{ flex: endWide ? "none" : 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
        {nameEnd
          ? <span style={{ display: "flex", alignItems: "center", gap: v("space-sm"), minWidth: 0 }}>{label}{nameEnd}</span>
          : label}
        {sub && (detailPath && !showReason ? <PathText style={subStyle}>{sub}</PathText> : <span style={subStyle}>{sub}</span>)}
      </div>
      {end && <span style={{ flex: endWide ? 1 : "none", minWidth: 0, maxWidth: endWide ? undefined : "50%", display: "inline-flex", alignItems: "center", justifyContent: "flex-end", gap: v("space-xs") }}>{end}</span>}
      {chevron && (
        <span {...disabledInk}
          style={{ flex: "none", display: "inline-flex", color: disabled ? v("text-disabled") : v("text-secondary") }}><Icon name="chevronRight" size={v("icon-size-md")} /></span>
      )}
    </div>
  );
}

// A value at the end of a row, such as the shell in effect. One line, secondary ink. The row's end takes at most half
// the row; a longer value is cut at its end.
export function RowValue({ children, mono, pressed }) {
  return <span style={{ ...cut, minWidth: 0, fontSize: v("font-size-body"), color: v(pressed ? "text-secondary-raised" : "text-secondary"), fontFamily: mono ? v("font-mono") : undefined }}>{children}</span>;
}

// An icon button at the end of a row, a row unit square that reaches the row's right edge. label: content description.
export function RowButton({ icon, label, pressed, disabled, onPress }) {
  return (
    <span role="button" aria-label={label} {...pressable(onPress, disabled)} aria-disabled={disabled || undefined} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ flex: "none", width: v("android-popup-row-height"), height: v("android-popup-row-height"), marginRight: `calc(-1 * ${v("android-popup-padding-x")})`,
        display: "inline-flex", alignItems: "center", justifyContent: "center", color: disabled ? v("text-disabled") : v("icon-button-fg"),
        background: pressed && !disabled ? v("overlay-active") : "transparent" }}>
      <Icon name={icon} size={v("icon-size-md")} />
    </span>
  );
}

// A check box at the start of a row that picks items, such as the Host blocks to add. The row is the target. Off: an
// empty box in border-control, the edge that alone says it is a control. On: filled accent-primary with a check in
// text-on-accent.
export function RowCheck({ on, disabled }) {
  return (
    <span aria-hidden="true" {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ flex: "none", boxSizing: "border-box", width: v("icon-size-md"), height: v("icon-size-md"), display: "inline-flex", alignItems: "center", justifyContent: "center",
        borderRadius: v("radius-sm"), border: `${v("border-width")} solid ${disabled ? v("text-disabled") : on ? v("accent-primary") : v("border-control")}`,
        background: on && !disabled ? v("accent-primary") : "transparent", color: v("text-on-accent") }}>
      {on && !disabled && <Icon name="check" size={v("icon-size-xs")} />}
    </span>
  );
}

// A group heading on a page: one row unit, caption, label at the bottom, a rule above when it is not the first group.
export function GroupHeading({ label, rule }) {
  return (
    <div role="presentation" style={{ flex: "none", boxSizing: "border-box", height: v("android-popup-row-height"), display: "flex", alignItems: "flex-end",
      padding: `0 ${v("android-popup-padding-x")} ${v("space-sm")}`, fontSize: v("font-size-caption"), fontWeight: v("font-weight-semibold"), color: v("text-secondary"),
      ...(rule ? { borderTop: `${v("border-width")} solid ${v("menu-separator")}` } : null) }}>
      <span style={cut}>{label}</span>
    </div>
  );
}
