import React from "react";
import { Icon as TastyDesignSystem_41fd3f_Icon } from "../../../components/core/Icon.jsx";
import { MenuBody } from "./menu_body.jsx";
import { isSavedRemoteRow, moveToCategory, remoteRowMenu } from "./remote_row.jsx";

// Tasty UI kit — sidebar workspace-category context menu.
// Used by chrome.jsx Sidebar (right-click → SidebarContextMenu). Mirrors the tools_menu anchored-popup
// visual language (surface-raised · border-strong · radius · shadow-popover · 28px rows).
// Only shown when the "Workspace categories (folders)" setting is on.
//
// New i18n strings surfaced by this design (add to lang/{en,ko,ja}.toml):
//   workspace_category.add_workspace  — "워크스페이스 추가"
//   workspace_category.collapse       — "접기"
//   workspace_category.expand         — "펼치기"
// Existing keys reused: new_category / rename_category / delete_category / move_to_category.

// Resolved at render (see chrome.jsx DSIcon): the module-level `cx` map must not capture an undefined Icon.
const Icon = (p) => React.createElement(TastyDesignSystem_41fd3f_Icon, p);

// glyphs by name from the canonical set (icons/*.svg via <Icon name>)
const cx = {
  plus: <Icon name="plus" />,
  edit: <Icon name="edit" />,
  trash: <Icon name="trash" />,
  move: <Icon name="move" />,
};

// The menu's rows as an item list (menu_body.jsx), resolved to the target under the cursor.
// target: { kind: "background" | "category" | "workspace", cat?, ws? }
// categories: every category, or null while categories are off (then only a saved remote row has this menu).
// Move to category is a parent: the categories the row can move to (every one but its own, normal as "Workspaces") sit
// in its submenu. With none it stays in its place, off.
// A `normal`-reserved category shows only additive actions (no rename/delete).
function sidebarMenu(target, categories = null) {
  const t = target || { kind: "background" };
  const newCategory = { label: "New category", icon: cx.plus };
  const names = (categories || []).filter((c) => !(t.cat && c.id === t.cat.id)).map((c) => (c.reserved ? "Workspaces" : c.name));
  if (t.kind === "workspace" && isSavedRemoteRow(t.ws)) {
    return remoteRowMenu({ state: t.ws.remoteState || "connected", closed: !!t.ws.remoteClosed, shape: t.ws.remoteShape,
      categories: categories && categories.length ? names : null });
  }
  if (t.kind === "workspace") {
    return [
      moveToCategory(names, { icon: cx.move }), { separator: true }, newCategory,
      // local workspace menus: Force detach with its separator, enabled only while this Tasty serves the workspace
      // to another client (ws.attached), otherwise disabled with no reason (2026-11-23). Not on a mirror (a saved
      // remote row or an agent mirror): no other client can hold a mirror, so the item is left out with its
      // separator, not disabled
      ...(t.ws && t.ws.mirror ? [] : [{ separator: true }, { label: "Force detach", enabled: !!(t.ws && t.ws.attached) }]),
    ];
  }
  if (t.kind === "category") {
    return [
      // Additive action first — create a workspace INTO this category. Shown for reserved `normal` too:
      // additive-only means rename/delete are barred, not add.
      { label: "Add workspace", icon: cx.plus }, { separator: true },
      ...(t.cat && t.cat.reserved ? [] : [{ label: "Rename category", icon: cx.edit }, { label: "Delete category", icon: cx.trash, danger: true }, { separator: true }]),
      newCategory,
    ];
  }
  return [newCategory];
}

// The menu at the pointer. The app opens the OS menu here, which places, opens and folds its submenu the platform's
// way; the kit draws the same rows with the shared menu body, kept 8 inside the viewport. As under an OS menu, the focus
// stays where it was and the menu takes the keys.
const MENU_MIN = 176, EDGE = 8;
const noop = () => {};
function SidebarContextMenu({ x, y, target, onClose, categories = null }) {
  const room = () => ({ top: EDGE, left: EDGE, right: window.innerWidth - EDGE, bottom: window.innerHeight - EDGE });
  const place = (size, r) => ({ left: Math.max(r.left, Math.min(x, r.right - size.w)), top: Math.max(r.top, Math.min(y, r.bottom - size.h)) });
  return (
    <div onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }} style={{ position: "fixed", inset: 0, zIndex: 60 }}>
      <MenuBody items={sidebarMenu(target, categories)} label="Workspace categories" place={place} room={room} minWidth={MENU_MIN} maxWidth={Infinity}
        live takeFocus={false} onRun={onClose} onClose={onClose} />
    </div>
  );
}

// The same menu as a picture in a box of the caller's, at its top left corner: active and open freeze the mark and the
// open submenus (menu_body.jsx). w, h: the box, which is the room both menus take.
function SidebarMenuFrame({ items, w, h, at = { x: 0, y: 0 }, active, open }) {
  return (
    <div inert="" style={{ position: "relative", width: w, height: h, pointerEvents: "none" }}>
      <MenuBody items={items} label="Workspace" room={() => ({ top: 0, left: 0, right: w, bottom: h })} minWidth={MENU_MIN} maxWidth={Infinity}
        place={(size, r) => ({ left: Math.min(at.x, r.right - size.w), top: Math.min(at.y, r.bottom - size.h) })} active={active} open={open} onRun={noop} />
    </div>
  );
}

export { SidebarContextMenu, SidebarMenuFrame, sidebarMenu };
