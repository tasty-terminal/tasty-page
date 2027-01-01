import React from "react";
import { MenuBody } from "./menu_body.jsx";
import { gt } from "./graph_copy.js";
import { dwCopy } from "../display_window_copy.js";
import { cq } from "./capture_queue_copy.js";
import { st } from "./setup_wizard_copy.js";
import { nwt } from "./network_window_copy.js";
import { pst } from "./port_scanner_copy.js";
import { hk } from "./hub_skills_copy.js";

// Tasty UI kit — tools menu popup (sidebar "Tools" button).
// Mirrors tasty-terminal/tasty → src/adapters/ui/tools_menu.rs (+ sidebar/tools.rs anchor math).
//   PopupDef: id "tools_menu", as wide as its longest row (160 to 240), headless, close_on_outside_click.
// The rows, the submenu, the pointer, the keys, the size and the scroll are the shared menu body's (menu_body.jsx),
// the one the fallback context menu draws too. This file holds what is the Tools menu's own: its rows, its place over
// the Tools button and its width limits.

// Built-in entries first, then a separator, then plugin-contributed tools
// (clipboard-viewer contributes "Clipboard Viewer"; git-viewer contributes "Git").
// The built-in order is the app's BUILTIN_TOOLS. Display windows is a parent: its two rows, New display window and
// Display windows…, sit in its submenu and nowhere else. Every label that opens a window or a popup by name ends in the
// ellipsis character; a parent does not, since it opens nothing but its submenu.
const TOOLS_BUILTIN = [
  { id: "palette", label: "Command palette…" },
  { id: "display_window", label: dwCopy("display_window.list_title"), items: [
    { id: "new_display", label: dwCopy("display_window.new") },
    { id: "display_windows", label: dwCopy("display_window.list_menu_item") }, // the list of display window layouts (display_windows_list.jsx)
  ] },
  { id: "ports", label: pst("tools_menu_item") }, // the Ports popup (port_scanner.jsx)
  { id: "remote", label: "Remote connections…" },
  { id: "network", label: nwt("tools_menu_item") }, // the Network window (network_window.jsx)
  { id: "skills", label: hk("tools_menu_item") }, // the Skills window (skills_window.jsx). Only when the host passes hub (toolsItems)
  { id: "presets", label: "Presets" },
  { id: "setup", label: st("tools_menu_item") },
  { id: "tutorial", label: "Tutorial…" },
  { id: "workflows", label: "Workflows" },
  { id: "child_graph", label: gt("child_graph.tools_menu_item") }, // child graph popup; default shortcut Alt+G (macOS ⌘G). Workflows: Alt+Y
  { id: "open", label: "Open File…" },
  { id: "screenshot_queue", label: cq("screenshot_queue.menu_item") }, // the screenshot queue popup (capture_queue.jsx QueuePopup). Last built-in
];
const TOOLS_PLUGIN = [
  { id: "clipboard", label: "Clipboard Viewer" },
  { id: "git", label: "Git" },
];

// Placement, as the app's (sidebar/tools.rs open_tools_menu, then popup clamp_to_screen): the menu opens above the
// Tools button with no gap (its bottom edge on the button's top edge), left-aligned with it, at its own size; then it
// is cut down to the room it may take and moved inside it, each axis on its own (top in [room.top, room.bottom -
// height], left in [room.left, room.right - width]). A menu taller than the room takes the room's height and its rows
// scroll, and one wider than the room takes the room's width (its labels ellipsize). Its submenu takes the same room.
// The anchor is the one the menu opened at. The menu fits its own size into the current room again whenever the window
// is resized or the layer it is drawn in changes size, so a menu cut by a smaller room grows back when it grows.
// anchor: the button's client rect (Sidebar's onTools(rect, button)). bounds: the room, a client rect
// { top, right, bottom, left }, or a function that returns one; a host that covers part of the window with its own
// fixed chrome (the site's header) passes the part left over. A function is read when the menu opens, on every
// window resize and on every size change of the layer, so a room that follows the window, the chrome's current edge
// or the host box stays current; a rect is fixed.
// Without bounds the room is the window, read the same way.
function placeToolsMenu(anchor, size, room) {
  const h = Math.min(size.h, room.bottom - room.top);
  const w = Math.min(size.w, room.right - room.left);
  const top = Math.max(room.top, Math.min(anchor.top - h, room.bottom - h));
  const left = Math.max(room.left, Math.min(anchor.left, room.right - w));
  return { top, left, width: w, maxHeight: h };
}

// The rows a host can run: hostRuns lists the ids its onAction runs. A row not in it draws as a disabled row and so
// takes no key and no click, the same way the app draws a plugin tool it cannot run. A parent opens while at least one
// row under it can run, and is off when none can. Without hostRuns every row runs, as in the app. The kit demos and the
// landing pass their own lists, since they have no window for some tools.
// hub: the settings file has a hub address. Without one the Skills row is left out, not disabled: the window lists
// nothing but what is on Tasty Hub. A host that says nothing has no hub address, so the row shows only where a host
// passes hub: the kit app does, and the landing and the other specimens keep the menu they had.
const HUB_ONLY = ["skills"];
function toolsItems(hostRuns = null, hub = false) {
  const off = (r) => {
    if (r.items) { const items = r.items.map(off); return { ...r, items, enabled: items.some((c) => c.enabled !== false) }; }
    return hostRuns && !hostRuns.includes(r.id) ? { ...r, enabled: false } : r;
  };
  return [...TOOLS_BUILTIN.filter((r) => hub || !HUB_ONLY.includes(r.id)).map(off), { separator: true }, ...TOOLS_PLUGIN.map(off)];
}

// takeFocus: the menu takes focus once placed, as the app's menu opens holding the keys. A fixed frame (a picture,
// inert) passes false, so mounting it moves no focus and no key reaches it; active and open then freeze the marked
// row's path and the open submenus (menu_body.jsx).
// The palette's shortcut from an open menu closes the menu and opens the palette (a host's choice: the kit app and the
// landing both do), so the menu is never left open under another popup and always holds the keys while open.
function ToolsMenu({ anchor, bounds = null, hostRuns = null, hub = false, takeFocus = true, active, open, onClose, onAction }) {
  const room = () => (typeof bounds === "function" ? bounds()
    : bounds || { top: 0, left: 0, right: window.innerWidth, bottom: window.innerHeight });
  return (
    <div onClick={onClose} onContextMenu={(e) => { e.preventDefault(); onClose(); }}
      style={{ position: "absolute", inset: 0, zIndex: 55 }}>
      <MenuBody items={toolsItems(hostRuns, hub)} label="Tools" className="tasty-toolsmenu" room={room}
        place={(size, r) => placeToolsMenu(anchor, size, r)}
        minWidth="--tasty-tools-menu-min-width" maxWidth="--tasty-tools-menu-max-width"
        live={takeFocus} active={active} open={open} onRun={(it) => onAction(it.id)} onClose={onClose} />
    </div>
  );
}

export { ToolsMenu, placeToolsMenu, toolsItems };
