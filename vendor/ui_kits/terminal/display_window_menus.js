import { dwCopy } from "./display_window_copy.js";
import { rt } from "./overlays/remote_row_copy.js";
import { remoteMenuEnabled } from "./overlays/remote_row.jsx";

// Tasty UI kit — the context menus a main window and a display window open, as one item list per menu.
// Every menu here is the OS menu; the list is its item model (overlays/fallback_menu.jsx: label, enabled, tooltip,
// separator, submenu), so a menu that can show a pin or a move row is built in one place and the main window and the display
// window never order the same rows two ways. The rows that exist today keep the app's labels as they are (lang/en.toml,
// tab_context_menu and surface_context_menu); the new rows read display_window_copy.js.
//
// A display window is a window that shows one workspace with no window of its own to belong to. Inside it the
// workspace's own structure is the main window's (panes, a tab strip per pane), so its tab and surface menus are the
// main window's menus with the window rows added at the end.

const APP_TAB_ROWS = [
  { label: "Rename Tab" }, { label: "Close Tab" }, { separator: true },
  { label: "Move Left" }, { label: "Move Right" }, { separator: true },
  { label: "Save as tab preset" }, { label: "Save as pane preset" },
];

// The move rows of a tab header menu. pending: the kind of move armed now ("tab", "pane", "surface", "workspace" or
// null); a "here" row is on only when the armed move is its kind, as today, and is drawn off otherwise.
// A main window adds a pop out row after each pair. Pop out is an action of its own, not a step of the move: one
// row, nothing armed, that takes the tab or the pane out into a new display window (a new workspace that belongs to
// no window, with the pane and tab it needs), which opens alone. It stays on for the main window's last tab or pane.
// remote: the tab is in a remote (mirror) workspace, which pops out only as a whole workspace, so the tab and pane
// pop out rows are left out (hidden by kind, not drawn off).
// A display window has no pop out row (it is already one; moving within and between windows uses the move rows), and
// adds the workspace pair, since its workspace has no sidebar row to carry it.
// pendingFrom: where the armed item is, "here" (this window) or "other" (another window); pendingRemote: the armed
// item is a tab, pane or surface of a remote (mirror) workspace; pendingWs: the armed item's workspace; ws: the
// workspace of the row's own tab, pane or surface. A remote workspace's tab and pane never move, in any window: Move Tab
// Here and Move Pane Here stay off when the armed item or the row is in a remote workspace. A remote surface moves only
// within its own mirror workspace: Move Surface Here with a remote side is on only when both sides are in the same
// mirror workspace of this window. Between local workspaces the rules stay as they are.
const hereOn = (kind, { pending, pendingFrom = "here", pendingRemote = false, remote = false, pendingWs = null, ws = null }) => {
  if (pending !== kind) return false;
  if (!remote && !pendingRemote) return true;
  return kind === "surface" && remote && pendingRemote && pendingFrom === "here" && pendingWs != null && pendingWs === ws;
};
function moveRows({ where = "main", pending = null, pendingFrom = "here", pendingRemote = false, remote = false, pendingWs = null, ws = null, lang = "en" } = {}) {
  const main = where === "main";
  const pop = main && !remote;
  const p = { pending, pendingFrom, pendingRemote, remote, pendingWs, ws };
  return [
    { separator: true }, { label: "Move Tab" }, { label: "Move Tab Here", enabled: hereOn("tab", p) },
    ...(pop ? [{ label: dwCopy("tab_context_menu.pop_out_tab", lang) }] : []),
    { separator: true }, { label: "Move Pane" }, { label: "Move Pane Here", enabled: hereOn("pane", p) },
    ...(pop ? [{ label: dwCopy("tab_context_menu.pop_out_pane", lang) }] : []),
    ...(main ? [] : workspaceMoveRows({ pending, lang })),
  ];
}

// One move is armed in the whole app, whichever window armed it: arming again, in any window, drops the earlier one,
// and a "here" row in any window takes the one that is armed.
// The workspace pair: Move workspace arms the workspace (the dashed ring on its sidebar row, or on the work area of a
// display window) and Move workspace here puts the armed workspace in this one's place (replace, as every move: this
// workspace closes and the armed one takes its place). Here is on only while a workspace is armed.
function workspaceMoveRows({ pending = null, lang = "en" } = {}) {
  return [{ separator: true }, { label: dwCopy("context_menu.move_workspace", lang) },
    { label: dwCopy("context_menu.move_workspace_here", lang), enabled: pending === "workspace" }];
}

// The surface menu (the right click on a surface's empty area). Only the terminal's rows are drawn; other kinds put
// their own rows first in the same way. A main window adds the pop out row after the move pair, except in a remote
// (mirror) workspace, which pops out only as a whole workspace.
// Open child graph sits before Copy Terminal ID, as the app's terminal surface menu has it.
function surfaceMenu({ where = "main", pending = null, pendingFrom = "here", pendingRemote = false, remote = false, pendingWs = null, ws = null, lang = "en" } = {}) {
  return [
    { label: "Copy" }, { label: "Copy Without Line Breaks" }, { separator: true }, { label: "Open child graph" }, { label: "Copy Terminal ID" },
    { separator: true }, { label: "Move Surface" },
    { label: "Move Surface Here", enabled: hereOn("surface", { pending, pendingFrom, pendingRemote, remote, pendingWs, ws }) },
    ...(where === "main" && !remote ? [{ label: dwCopy("surface_context_menu.pop_out", lang) }] : []),
  ];
}

// A main window's workspace row menu (the sidebar row, local workspace), as the app orders it, with the workspace
// pair and the pop out row after Move Up and Move Down. Pop out stays on for the main window's only workspace: the
// main window then gets a new empty workspace (one terminal) and does not close. The category rows are left out of
// this picture (categories off). Force detach follows the preset row behind a separator, off while no other client
// holds the workspace (as the app's local row menu), and the close group stays last.
function workspaceRowMenu({ pending = null, lang = "en" } = {}) {
  return [
    { label: "Rename" }, { label: "Change Subtitle" }, { separator: true },
    { label: "Move Up" }, { label: "Move Down" },
    ...workspaceMoveRows({ pending, lang }), { label: dwCopy("context_menu.pop_out_workspace", lang) },
    { separator: true }, { label: "Save as workspace preset" },
    { separator: true }, { label: "Force detach", enabled: false },
    { separator: true }, { label: "Close Workspace" },
  ];
}

// A remote row's menu (a saved remote workspace, a mirror), in the app's order (overlays/remote_row.jsx
// RemoteRowMenuItems, categories off), with the workspace pair and the pop out row after Move Up and Move Down as on
// a local row. A remote workspace moves and pops out as a whole workspace only. state: the row's connection state.
function remoteWorkspaceRowMenu({ pending = null, state = "connected", lang = "en" } = {}) {
  const on = remoteMenuEnabled(state);
  return [
    { label: "Rename" }, { label: "Change Subtitle" }, { separator: true },
    { label: "Move Up" }, { label: "Move Down" },
    ...workspaceMoveRows({ pending, lang }), { label: dwCopy("context_menu.pop_out_workspace", lang) },
    { separator: true }, { label: "Save as workspace preset" },
    { separator: true }, { label: rt("child_graph.reconnect", lang), enabled: on.connect }, { label: rt("remote.row.menu.disconnect", lang), enabled: on.disconnect },
    { separator: true }, { label: rt("remote.row.menu.close_local", lang) }, { label: rt("remote.row.menu.close_remote", lang), enabled: on.closeRemote },
  ];
}

// The window rows of a display window's tab header menu: attach while it stands alone, detach while it is attached.
// mains: the main windows open now, in the order they were opened, as [{ n, ws }] (n: the window's number, the same
// number the child graph picker gives it; ws: the name of its current workspace). One main window: one row that names
// no window. Two or more: a disabled heading and one row per window, flat: main windows are few, so a submenu would only
// put the choice one step further. None: the one row, off, with its reason.
function windowRows({ attached = false, mains = [], lang = "en" } = {}) {
  if (attached) return [{ separator: true }, { label: dwCopy("display_window.detach", lang) }];
  if (mains.length >= 2) {
    return [{ separator: true }, { label: dwCopy("display_window.attach_to", lang), enabled: false },
      ...mains.map((m) => ({ label: dwCopy("display_window.attach_window", lang, m.n, m.ws) }))];
  }
  return [{ separator: true }, mains.length === 1
    ? { label: dwCopy("display_window.attach_to_main", lang) }
    : { label: dwCopy("display_window.attach_to_main", lang), enabled: false, tooltip: dwCopy("display_window.attach_no_main", lang) }];
}

// The pin rows of an attached display window's tab header menu. A pin maps one element of the main window (its
// current workspace, pane, tab or surface when the row is chosen) to this tab: whenever that element becomes active
// again, this tab is selected in the pane it is in then. The four rows sit side by side, flat and not in a
// submenu: there are always four, and side by side each shows what it pins to. Unpin removes every pin of this tab; it is on only while the tab has one, and
// says why it is off. pinned: whether this tab has a pin. These rows exist only while the window is attached: a
// display window that stands alone and a main window have none.
function pinRows({ pinned = false, lang = "en" } = {}) {
  return [
    { separator: true },
    { label: dwCopy("display_window.pin_workspace", lang) },
    { label: dwCopy("display_window.pin_pane", lang) },
    { label: dwCopy("display_window.pin_tab", lang) },
    { label: dwCopy("display_window.pin_surface", lang) },
    pinned ? { label: dwCopy("display_window.unpin", lang) }
      : { label: dwCopy("display_window.unpin", lang), enabled: false, tooltip: dwCopy("display_window.unpin_disabled", lang) },
  ];
}

// The tab header menu. where: "main" or "display". remote: the tab is in a remote (mirror) workspace.
function tabHeaderMenu({ where = "main", attached = false, mains = [], pending = null, pendingFrom = "here", pendingRemote = false, pinned = false, remote = false, pendingWs = null, ws = null, lang = "en" } = {}) {
  const rows = [...APP_TAB_ROWS, ...moveRows({ where, pending, pendingFrom, pendingRemote, remote, pendingWs, ws, lang })];
  if (where === "display" && attached) rows.push(...pinRows({ pinned, lang }));
  if (where === "display") rows.push(...windowRows({ attached, mains, lang }));
  return rows;
}

export { tabHeaderMenu, windowRows, moveRows, pinRows, workspaceMoveRows, surfaceMenu, workspaceRowMenu, remoteWorkspaceRowMenu };
