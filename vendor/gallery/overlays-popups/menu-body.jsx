import React from "react";
import { Kbd } from "../../components/index.js";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { FallbackMenu } from "../../ui_kits/terminal/overlays/fallback_menu.jsx";
import { moveToCategory } from "../../ui_kits/terminal/overlays/remote_row.jsx";
import { FallbackWindow } from "./fallback-window.jsx";

// Tasty Gallery — Popups and menus › Menu body and submenu.
// The body the Tools menu and the fallback context menu share (ui_kits/terminal/overlays/menu_body.jsx), drawn here
// through the fallback menu. WORKSPACE_MENU is part of the app's workspace row menu with categories on.

export const WORKSPACE_MENU = [
  { label: "Rename" },
  { label: "Move Up" },
  { label: "Move Down" },
  { separator: true },
  moveToCategory(["Workspaces", "Services", "Servers"]),
  { separator: true },
  { label: "New category" },
  { separator: true },
  { label: "Close Workspace" },
];
const MOVE = WORKSPACE_MENU.findIndex((it) => it.items);
const withTargets = (items) => WORKSPACE_MENU.map((it) => (it.items ? { ...it, items } : it));
const MANY = withTargets(Array.from({ length: 14 }, (_, i) => ({ label: `Project ${String.fromCharCode(65 + i)}` })));
const LONG = withTargets([{ label: "Workspaces" }, { label: "Customer deployments and the staging servers that mirror them" }, { label: "Servers" }]);
const NONE = withTargets([]);
const AT = { x: 16, y: 16 };

// Right-click inside the window: the live menu, with the pointer and the keys.
function MenuBodyDemo() {
  const [click, setClick] = React.useState(null);
  const [log, setLog] = React.useState("nothing run yet");
  const ref = React.useRef(null);
  const close = () => { setClick(null); if (ref.current) ref.current.focus({ preventScroll: true }); };
  const open = (e) => {
    e.preventDefault();
    const r = ref.current.querySelector("[data-fallback-window]").getBoundingClientRect();
    setClick({ x: Math.round(e.clientX - r.left), y: Math.round(e.clientY - r.top) });
  };
  return (
    <div ref={ref} data-menu-body-live="" tabIndex={0} onContextMenu={open} onClick={() => click && close()} style={{ outline: "none", maxWidth: "100%", minWidth: 0 }}>
      <FallbackWindow w={520} h={300} click={click}
        caption={`right-click anywhere · pointer on Move to category → submenu opens · → or Enter goes in, ← comes back · first Esc folds, the next closes · last: ${log}`}>
        {click && <FallbackMenu key={`${click.x},${click.y}`} items={WORKSPACE_MENU} click={click} live onClose={close} onRun={(it) => { setLog(it.label); close(); }} />}
      </FallbackWindow>
    </div>
  );
}

const Frame = ({ items = WORKSPACE_MENU, w = 420, h = 250, click = AT, active, open, caption, theme }) => (
  <div inert="" {...(theme ? { "data-theme": theme } : {})} style={{ pointerEvents: "none", maxWidth: "100%", ...(theme ? { padding: "var(--tasty-space-sm)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" } : {}) }}>
    <FallbackWindow w={w} h={h} click={click} caption={caption}><FallbackMenu items={items} click={click} active={active} open={open} /></FallbackWindow>
  </div>
);
const row = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };

export function MenuBodySection() {
  return (
    <Section id="menu-body" title="Menu body and submenu">
      <Spec id="menu-body-submenu" title="Menu body and submenu — one for every menu Tasty draws"
        when={<>The Tools menu and the fallback context menu draw <b>one menu body</b>: the same rows, mark, keys, pointer, scroll and submenu. What stays each menu&apos;s own is where it opens, the room it takes, and its width with its label rule. A row can be a <b>parent</b>: a trailing chevron, and a submenu beside it that opens on <b>hover or click</b>. A parent is never a choice itself. An OS menu has the same item model, and the OS decides how its submenu looks, opens and which side it takes; everything here is for the menus Tasty draws.</>}>
        <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
          <MenuBodyDemo />
        </Stage>
        <Views>
          <View name="menu-submenu-parent-marked" label="Submenu open by the pointer: the parent is the marked row" wide>
            <div style={row}>{["mocha", "latte"].map((t) => <Frame key={t} theme={t} caption={t} active={[MOVE]} open={1} />)}</div>
          </View>
          <View name="menu-submenu-row-marked" label="The mark in the submenu: the parent keeps the hover tint" wide>
            <div style={row}>{["mocha", "latte"].map((t) => <Frame key={t} theme={t} caption={t} active={[MOVE, 1]} open={1} />)}</div>
          </View>
          <View name="menu-submenu-closed" label="Parent at rest"><Frame caption="chevron at the right end" /></View>
          <View name="menu-submenu-none" label="Parent with no items: disabled, does not open"><Frame items={NONE} caption="no other category" /></View>
          <View name="menu-submenu-left" label="No room on the right: opens on the left"><Frame click={{ x: 404, y: 16 }} active={[MOVE, 0]} open={1} caption="right edge" /></View>
          <View name="menu-submenu-up" label="Too little room below: moves up to end inside the margin"><Frame click={{ x: 16, y: 234 }} h={250} active={[MOVE, 0]} open={1} caption="bottom edge" /></View>
          <View name="menu-submenu-scrolls" label="Longer than the window: capped, rows scroll, marked row in view"><Frame items={MANY} active={[MOVE, 11]} open={1} caption="14 categories" /></View>
          <View name="menu-submenu-neither-side" label="Room on neither side: moves inside the window, over the menu"><Frame w={240} active={[MOVE, 1]} open={1} caption="window 240 wide" /></View>
          <View name="menu-submenu-long-label" label="Long name in a context menu's submenu: wraps at 320"><Frame items={LONG} w={540} active={[MOVE, 1]} open={1} caption="wraps, never cut" /></View>
        </Views>
        <Meta
          specs={[
            ["parent row", "trailing chevronRight, icon-size-sm 14, in the row icon's inks (text-secondary · on the marked row menu-item-part-fg-active · disabled ink when off) · after any shortcut"],
            ["marked row", "one in the whole menu, surface-active · follows the pointer and the keys · no row is tinted under a still pointer"],
            ["parent, submenu open", "holds the mark until a row in the submenu takes it · then menu-item-bg-hover with menu-item-fg-hover, held while the submenu is open"],
            ["submenu box", "the menu's own box: menu-bg, menu-border, menu-radius, ring 4, shadow-popover"],
            ["side", "right of its parent's box · no room there → left · room on neither → the side with more, then moved inside the room, over its parent"],
            ["overlap", "border-width 1, so the two edges draw as one line and the pointer crosses no gap"],
            ["level", "first row level with the parent row (box top = row top − ring 4 − border 1) · moves up only as far as it needs to end inside the room"],
            ["room", "the menu's own: Tools menu the window (or the host's bounds), context menu the window less 8 on each edge"],
            ["size", "by its own rows, within its menu's width limits · taller than the room → capped, rows scroll inside the ring"],
            ["long label", "its menu's rule: Tools menu ends in … past 240 · context menu wraps past 320"],
            ["open", "pointer on the parent for motion-ui-med 150, and leaving the row or scrolling the list before that opens nothing, until the pointer moves on the row again · a click at once · a second click leaves it open · shows with no fade, reduced motion or not"],
            ["fold", "marking another row of the same list folds it at once · a move that heads for the submenu (inside the triangle from where the pointer left the parent to the submenu's near corners) keeps it, until the pointer rests 150 on another row of that list · scrolling the parent's list folds it"],
            ["↓ ↑ · Tab Shift+Tab", "next or previous runnable row of the list the mark is in, wrapping at both ends · no mark → first or last"],
            ["→ · Enter · Space", "on a parent: open and mark the first runnable row of its submenu"],
            ["←", "back to the parent, submenu folded"],
            ["Esc", "folds the innermost submenu and leaves its parent marked · none open → closes the menu · a held Esc does one of the two"],
            ["click outside", "closes the menu and every submenu · a press in a submenu is inside"],
            ["parent off", "disabled, or no items · no mark, does not open"],
          ]}
          tokens={[
            { tok: "--tasty-menu-item-bg-hover", use: "parent of an open submenu", color: "var(--tasty-menu-item-bg-hover)" },
            { tok: "--tasty-surface-active", use: "marked row", color: "var(--tasty-surface-active)" },
            { tok: "--tasty-text-secondary", use: "chevron", color: "var(--tasty-text-secondary)" },
            { tok: "--tasty-icon-size-sm", use: "→ 14 chevron" },
            { tok: "--tasty-popup-content-margin", use: "ring 4 · first row level with the parent" },
            { tok: "--tasty-border-width", use: "1 overlap of the two boxes" },
            { tok: "--tasty-motion-ui-med", use: "150 · hover to open, rest to fold" },
          ]} />
        <Note>The long label rule stays per menu. A context menu&apos;s labels are sentences and names the user must read to choose, so they wrap; the Tools menu is a short list of tool names, where one row per tool matters more. A submenu follows the menu it belongs to, so the two boxes read as one.</Note>
        <Do><b>Do</b> use a submenu for a set that can grow or that belongs to one thing, as the categories and the two display window rows do.</Do>
        <Dont><b>Don&apos;t</b> give the marked row and the open parent the same fill: with the mark in the submenu, <Kbd keys="Enter" /> acts there and nowhere else.</Dont>
      </Spec>
    </Section>
  );
}
