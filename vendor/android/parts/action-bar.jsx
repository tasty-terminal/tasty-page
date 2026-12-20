// Android part: the Easy controls button bar (P17). It stands in the tab bar of the pane at the top right of the screen,
// left of the logo, while Easy controls is on. Each button is a tab bar button: android-tab-button-width wide, the bar's
// height, its target reaching android-tab-button-reach below the bar, one icon-size-md glyph in icon-button-fg. The
// buttons abut each other and the logo, as + and the logo do, and a tab-separator line on the bar's left edge parts them
// from the tabs and +.
//
// A button that opens a menu draws a small down chevron after its glyph, so a tap that runs something and a tap that
// opens a menu can be told apart before the tap. A button that runs something has the glyph alone.
//
// The bar takes up to 40% of the screen width. The buttons that fit whole in that width are its slots. When there are
// more buttons than slots, the bar keeps the last slots − 1 buttons (the ones next to the logo) and puts a … button in
// the first slot, which opens a menu of the buttons it stands for.
//
// The workspace list button is the last one in the same bar, next to the logo, where a screen size shows it. It is
// Tasty's own and not one of the user's buttons, but it takes a slot as they do, so it goes under … last of all.
import React from "react";
import { Icon } from "../../components/index.js";

const v = (name) => `var(--tasty-${name})`;
const dashed = { outline: `${v("border-width")} dashed ${v("border-control")}`, outlineOffset: `calc(-1 * ${v("border-width")})` };

export const ACTION_BAR_TOKENS = [
  ["android-tab-button-width", "size-40", "Width of each button, its target width"],
  ["android-tab-height", "size-32", "Height of each button, the bar's"],
  ["android-tab-button-reach", "space-sm", "How far each target reaches below the bar"],
  ["icon-size-md", "", "The button's glyph"],
  ["icon-size-xs", "", "The down chevron of a button that opens a menu"],
  ["tab-separator", "", "The line on the bar's left edge, one border-width"],
];

// How many buttons fit whole in 40% of the width of the pane at the top right, at least one: … or a single button,
// beside the logo. pane and button in dp.
export const slotsFor = (pane, button) => Math.max(1, Math.floor((pane * 0.4) / button));

// What the bar shows: { more: the buttons under …, shown: the buttons in the bar }.
export function arrange(buttons, slots) {
  if (buttons.length <= slots) return { more: [], shown: buttons };
  const keep = slots - 1;
  return { more: buttons.slice(0, buttons.length - keep), shown: keep ? buttons.slice(-keep) : [] };
}

// One button. icon: a name in vendor/icons; iconNode: an icon the user added. colored: iconNode is drawn in the file's
// own colors, which no ink changes: pressed it keeps them on the pressed ground, and not available it is dimmed by
// state-dim-opacity, as an item that keeps its own colors is. menu: it opens a menu. label: content description, the
// button's name. disabled: the action it runs cannot run now (no pane to close); it stays in place.
export function ActionButton({ icon, iconNode, colored, menu, label, pressed, disabled, targets }) {
  return (
    <button type="button" aria-label={label} aria-haspopup={menu ? "menu" : undefined} aria-disabled={disabled || undefined}
      {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null)}
      style={{ position: "relative", flex: "none", width: v("android-tab-button-width"), height: v("android-tab-height"), padding: 0, border: 0, display: "inline-flex",
        alignItems: "center", justifyContent: "center", color: disabled ? v("text-disabled") : v("icon-button-fg"),
        background: pressed && !disabled ? v("overlay-active") : "transparent", cursor: "pointer" }}>
      {iconNode ? (colored && disabled ? <span style={{ display: "inline-flex", opacity: v("state-dim-opacity") }}>{iconNode}</span> : iconNode) : <Icon name={icon} size={v("icon-size-md")} />}
      {menu && <span aria-hidden="true" style={{ display: "inline-flex" }}><Icon name="chevronDown" size={v("icon-size-xs")} /></span>}
      {targets && <span aria-hidden="true" style={{ position: "absolute", zIndex: 1, top: 0, left: 0, right: 0, height: `calc(100% + ${v("border-width")} + ${v("android-tab-button-reach")})`, ...dashed }} />}
    </button>
  );
}

// The bar. buttons: [{ name, icon, iconNode, colored, menu, disabled }], left to right. slots: from slotsFor. pressed: the index of the
// pressed button in buttons, or "more". moreLabel: the … button's content description.
export function ActionBar({ buttons, slots, pressed, moreLabel, targets }) {
  const { more, shown } = arrange(buttons, slots);
  const first = buttons.length - shown.length;
  return (
    <div role="toolbar" style={{ flex: "none", display: "flex", height: v("android-tab-height"), borderLeft: `${v("border-width")} solid ${v("tab-separator")}` }}>
      {more.length > 0 && <ActionButton icon="more" label={moreLabel} pressed={pressed === "more"} targets={targets} />}
      {shown.map((b, i) => <ActionButton key={i} icon={b.icon} iconNode={b.iconNode} colored={b.colored} menu={b.menu} label={b.name} disabled={b.disabled} pressed={pressed === first + i} targets={targets} />)}
    </div>
  );
}
