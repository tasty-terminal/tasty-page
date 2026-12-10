import { dwCopy } from "./display_window_copy.js";

// Tasty UI kit — the context menus a main window and a display window open, as one item list per menu.
// Every menu here is the OS menu; the list is its item model (overlays/fallback_menu.jsx: label, enabled, tooltip,
// separator), so a menu that can show a pin or a move row is built in one place and the main window and the display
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

// The move rows of a tab header menu. pending: the kind of move armed now ("tab", "pane" or null); a "here" row is on
// only when the armed move is its kind, as today.
function moveRows({ pending = null } = {}) {
  return [
    { separator: true }, { label: "Move Tab" }, { label: "Move Tab Here", enabled: pending === "tab" },
    { separator: true }, { label: "Move Pane" }, { label: "Move Pane Here", enabled: pending === "pane" },
  ];
}

// The window rows of a display window's tab header menu: attach while it stands alone, detach while it is attached.
// mains: the main windows open now, in the order they were opened, as [{ n, ws }] (n: the window's number, the same
// number the child graph picker gives it; ws: the name of its current workspace). One main window: one row that names
// no window. Two or more: a disabled heading and one row per window, flat, as the category move rows are (the OS menu
// model has no submenu). None: the one row, off, with its reason.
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
// again, this tab is selected in the pane it is in then. The four rows sit side by side, flat (no submenu in the OS
// menu), each naming what it pins to. Unpin removes every pin of this tab; it is on only while the tab has one, and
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

// The tab header menu. where: "main" or "display".
function tabHeaderMenu({ where = "main", attached = false, mains = [], pending = null, pinned = false, lang = "en" } = {}) {
  const rows = [...APP_TAB_ROWS, ...moveRows({ pending })];
  if (where === "display" && attached) rows.push(...pinRows({ pinned, lang }));
  if (where === "display") rows.push(...windowRows({ attached, mains, lang }));
  return rows;
}

export { tabHeaderMenu, windowRows, moveRows, pinRows };
