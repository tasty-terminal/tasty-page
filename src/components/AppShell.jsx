import React from "react";
import { createPortal } from "react-dom";
import { Toast } from "../../vendor/components/feedback/Toast.jsx";
import { TitleBar, Sidebar, showInScroll, focusRingPad } from "../../vendor/ui_kits/terminal/chrome.jsx";
import { SidebarDrawer, SidebarDrawerToggle } from "../../vendor/ui_kits/terminal/sidebar_drawer.jsx";
import { BarReopenButton } from "../../vendor/ui_kits/terminal/bar_reopen.jsx";
import { CommandPalette, PALETTE_COMMANDS } from "../../vendor/ui_kits/terminal/overlays/command_palette.jsx";
import { PluginsWindow, pluginAttentionCount } from "../../vendor/ui_kits/terminal/overlays/plugins_window.jsx";
import { PortsWindow } from "../../vendor/ui_kits/terminal/overlays/port_scanner.jsx";
import { pst } from "../../vendor/ui_kits/terminal/overlays/port_scanner_copy.js";
import { RemoteTool } from "../../vendor/ui_kits/terminal/overlays/remote_tool.jsx";
import { SettingsWindow } from "../../vendor/ui_kits/terminal/overlays/settings_window.jsx";
import { isCloseEscape } from "../../vendor/ui_kits/terminal/overlays/shared.jsx";
import { ToolsMenu } from "../../vendor/ui_kits/terminal/overlays/tools_menu.jsx";
import { TabStrip, TerminalPane, MarkdownSurface, StatusBar, Prompt } from "../../vendor/ui_kits/terminal/work.jsx";

/** Interactive landing-page demo built from the UI kit in vendor/. */
const c = {
  green: "var(--tasty-accent-success-raised)", blue: "var(--tasty-accent-primary-raised)", mauve: "var(--tasty-accent-agent-raised)",
  yellow: "var(--tasty-accent-warning-raised)", dim: "var(--tasty-text-muted)", teal: "var(--tasty-accent-info-raised)",
};
const t = (color) => (txt) => <span style={{ color }}>{txt}</span>;

const agentSession = (task) => ({
  id: "s_01HX",
  // plain-text mirror of `lines`, for the search bar
  plainLines: [
    `❯ claude "${task}"`,
    "   reading CHANGELOG.md, Cargo.toml …",
    "tasty agent.task id=t_build cargo build --release",
    "   Compiling tasty-agent v0.7.1",
    "   Compiling tasty-host-plugin v0.7.1",
    "    Finished release [optimized] in 42.18s",
    "agent.task done id=t_build exit=0",
  ],
  lines: [
    <><span style={{ color: c.mauve }}>❯</span> claude "{task}"</>,
    t(c.dim)("   reading CHANGELOG.md, Cargo.toml …"),
    <><span style={{ color: c.blue }}>tasty agent.task</span> {t(c.dim)("id=t_build")} cargo build --release</>,
    t(c.dim)("   Compiling tasty-agent v0.7.1"),
    t(c.dim)("   Compiling tasty-host-plugin v0.7.1"),
    <><span style={{ color: c.green }}>    Finished</span> <span style={{ color: c.yellow }}>release</span> [optimized] in 42.18s</>,
    <><span style={{ color: c.blue }}>agent.task</span> <span style={{ color: c.green }}>done</span> id=t_build exit=0</>,
  ],
});

// Demonstration input only; the embedded terminal does not execute commands.
const mixedCommand = "tasty split --level surface --surface 4 --type markdown --file notes/split-layout.md";
const mixedSession = {
  id: "4",
  plainLines: ["~/work/tasty", mixedCommand],
  lines: [t(c.dim)("~/work/tasty"), <><span style={{ color: c.mauve }}>❯</span> {mixedCommand}</>],
};

const userSession = {
  id: "s_02JK",
  // plain-text mirror of `lines` — what the search bar matches against
  plainLines: [
    "~/tasty main via v1.84",
    "❯ tasty list surfaces | jq '.[].type'",
    '"Terminal"', '"Explorer"', '"Terminal"',
    "~/tasty main via v1.84",
    "❯ tasty read since-mark --surface 12",
  ],
  lines: [
    <Prompt branch="main" />,
    <><span style={{ color: c.mauve }}>❯</span> tasty list surfaces | jq '.[].type'</>,
    t(c.green)('"Terminal"'),
    t(c.green)('"Explorer"'),
    t(c.green)('"Terminal"'),
    <Prompt branch="main" />,
    <><span style={{ color: c.mauve }}>❯</span> tasty read since-mark --surface 12</>,
  ],
};

const workspaces = [
  { id: "prod", name: "agents-prod", status: "running", notif: 0 },
  { id: "infra", name: "infra", subtitle: "mirror → prod-web", status: "idle", notif: 0, mirror: true, mirrorTarget: "prod-web" },
  { id: "api", name: "api-gateway", description: "deploy to staging on every push to main", status: "agent", notif: 2, attached: true },
  { id: "scratch", name: "scratch", status: "idle", notif: 0 },
];

const INITIAL_TABS = [
  { id: "t1", title: "claude · release", kind: "terminal", owner: "agent", activity: "running", attached: true },
  { id: "t2", title: "README.md", kind: "markdown", owner: "user", activity: "idle", notif: true },
  { id: "t3", title: "terminal + docs", kind: "split", owner: "user", activity: "idle" },
];

// The surfaces a tab of each kind draws, left to right, and the one key focus lands in when the tab is new, as the kit
// app's (vendor/ui_kits/terminal/app.jsx SURFACES, FIRST_FOCUS): a terminal tab draws the agent's terminal beside the
// user's, the split tab its terminal beside the document it opened, the markdown tab one document. sid is the surface
// id the status bar reports; find says the surface has a terminal to search (the app's find runs on a terminal and on
// no markdown surface, surface_actions.rs find_on).
const SURFACES = {
  terminal: [{ key: "agent", sid: "1", find: true }, { key: "user", sid: "2", find: true }],
  split: [{ key: "term", sid: "4", find: true }, { key: "doc", sid: "5", find: false }],
  markdown: [{ key: "doc", sid: "3", find: false }],
};
const FIRST_FOCUS = { terminal: "user", split: "term", markdown: "doc" };
const surfacesOf = (t) => SURFACES[t?.kind] || SURFACES.terminal;

/* Share the site theme; use a local toggle if site.js is unavailable. */
function readTheme() {
  if (typeof document === "undefined") return "mocha";
  if (window.tastyTheme) return window.tastyTheme.get();
  return document.documentElement.getAttribute("data-theme") === "latte" ? "latte" : "mocha";
}

function usePageTheme() {
  const [theme, set] = React.useState("mocha");
  React.useEffect(() => {
    const read = () => set(readTheme());
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => mo.disconnect();
  }, []);
  const apply = React.useCallback((name) => {
    if (window.tastyTheme) window.tastyTheme.set(name);
    else document.documentElement.toggleAttribute("data-theme", name === "latte");
    set(name);
  }, []);
  return [theme, apply];
}

/* Use a body portal because windows exceed the demo frame and ToolsMenu
   uses viewport coordinates. Wait for mount to match the server markup. */
const LAYER_CLASS = "shell-overlays";

// The Tools rows runTool answers. The others draw disabled (the kit ToolsMenu hostRuns).
const TOOLS_RUNS = ["palette", "ports", "remote", "presets", "clipboard", "git"];
// The room the Tools menu may take: the window below the site header, which is fixed over the page (ToolsMenu bounds).
function toolsRoom() {
  const header = document.querySelector(".site-header");
  const top = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
  return { top, left: 0, right: window.innerWidth, bottom: window.innerHeight };
}
const TABBABLE = "a[href], button, input, select, textarea, [tabindex]";
// The codes of character keys, and the physical F13 to F24, for reading a shortcut's letter by its place (onFindKey),
// as the kit app's CHAR_CODE and HIGH_F_CODE (vendor/ui_kits/terminal/app.jsx:30 and 44).
const CHAR_CODE = /^(Key[A-Z]|Digit[0-9]|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash)$/;
const HIGH_F_CODE = /^F(1[3-9]|2[0-4])$/;

// The palette chip's chord: Ctrl+Shift+P on every platform, macOS included. The app's status bar shows the first binding
// of toggle_command_palette (tasty src/adapters/ui/status_bar.rs:58), which is ctrl+shift+p, and the page script in
// Landing.astro takes it everywhere.
const PALETTE_KEYS = ["Ctrl", "Shift", "P"];

// The palette's rows. Its Find row shows the find key the demo takes (onFindKey): Cmd+F on macOS, Ctrl+F elsewhere. A
// row bound to the app's alt token (Split Pane Vertical, Alt+E) reads Cmd on macOS, where that token is Command (tasty
// docs/design/policies/key-mapping.md). The palette mounts only on the client, after the page script has set
// window.tastyPalette.
function paletteCommands() {
  const mac = !!window.tastyPalette?.mac;
  const find = mac ? "Cmd+F" : "Ctrl+F";
  return PALETTE_COMMANDS.map((c) => (c.label === "Find" ? { ...c, sc: find }
    : mac && c.sc.startsWith("Alt+") ? { ...c, sc: `Cmd+${c.sc.slice(4)}` } : c));
}

// The layer's controls that Tab reaches, in document order: enabled, in the Tab order, and drawn.
function tabStops(root) {
  return Array.from(root.querySelectorAll(TABBABLE)).filter((el) =>
    el.tabIndex >= 0 && !el.disabled && !el.closest("[inert]") && el.getClientRects().length > 0);
}

// The width at and below which the sidebar is a drawer (app-shell.css hides the inline one there).
const NARROW = "(max-width: 700px)";
// The width at and below which the page hides the agent's terminal on a terminal tab. It must name the same width as
// the media rule on .shell__pane--agent in app-shell.css, which hides the pane before the demo hydrates; the
// agentHiddenFocus test in scripts/landing-drawer.test.mjs checks the two at 1000px and 1001px.
const AGENT_HIDDEN = "(max-width: 1000px)";
// The drawer panel's id, for the toggle's aria-controls. The landing draws one AppShell.
const DRAWER_ID = "shell-sidebar-drawer";
// The opener record that stands for the drawer toggle: a window or menu that closed the drawer returns focus to the
// toggle, which is drawn again by then, and not to the drawer button that opened it, which is inert once closed.
const TOGGLE = "toggle";
// A pointer's buttons mask bit → the button number its events carry (32 → 5: a pen's eraser).
const BITS = [[1, 0], [2, 2], [4, 1], [8, 3], [16, 4], [32, 5]];

// Scrolls the sidebar's workspace part in root the least that shows the active row. The drawer does it on each open,
// and the inline sidebar when the page widens past 700px (the part keeps its scroll while it is not drawn).
function showActiveRow(root) {
  const box = root?.querySelector(".tasty-scroll");
  const row = box?.querySelector("[data-ws-active]");
  if (row) showInScroll(box, row);
}

// Focus el and report whether it took focus. A control in a hidden region stays connected but cannot take it.
// keepScroll: focus without scrolling the page to el.
function focusIf(el, keepScroll = false) {
  if (!(el instanceof HTMLElement) || el === document.body || !el.isConnected) return false;
  el.focus(keepScroll ? { preventScroll: true } : undefined);
  return document.activeElement === el;
}

function OverlayLayer({ open, lock, trap, windowKey, restoreTo, scale, children }) {
  const [host, setHost] = React.useState(null);
  React.useEffect(() => { setHost(document.body); }, []);
  React.useEffect(() => {
    if (!lock) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [lock]);
  const layer = () => host?.querySelector(`:scope > .${LAYER_CLASS}`);
  // Content under a window's scrim is inactive (vendor/RULES.md). While a window is open the page behind the
  // layer is inert and Tab and Shift+Tab wrap at the window's ends. A handler inside the window that already
  // took the key (the ports Columns chooser) keeps it.
  React.useEffect(() => {
    if (!trap || !host) return;
    const made = [];
    for (const el of host.children) {
      if (el.classList.contains(LAYER_CLASS) || el.inert) continue;
      el.inert = true;
      made.push(el);
    }
    const wrap = (e) => {
      if (e.key !== "Tab" || e.defaultPrevented) return;
      const box = layer();
      if (!box) return;
      const stops = tabStops(box);
      if (stops.length === 0) { e.preventDefault(); return; }
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement;
      const inside = box.contains(at);
      if (e.shiftKey && (at === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !inside)) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", wrap);
    return () => {
      window.removeEventListener("keydown", wrap);
      for (const el of made) el.inert = false;
    };
  }, [trap, host]);
  // Each window that opens, including one opened from another (palette to settings), takes focus unless its
  // own autofocus already did.
  React.useEffect(() => {
    if (!trap || !host) return;
    const root = layer();
    if (root && !root.contains(document.activeElement)) tabStops(root)[0]?.focus();
  }, [trap, windowKey, host]);
  // When the last menu or window closes, restoreTo() hands over (and clears) the opener record. If focus went
  // with the overlay, the first of its controls that can take focus gets it; focus the reader moved to a page
  // control while a menu was open stays there. This runs after the inert cleanup above, so the page can take
  // focus again.
  React.useEffect(() => {
    if (!lock || !host) return;
    return () => {
      const targets = restoreTo();
      const at = document.activeElement;
      const kept = at instanceof HTMLElement && at !== document.body && at.isConnected && !at.closest(`.${LAYER_CLASS}`);
      if (kept) return;
      // The opener first, as it was. A stand-in (the active tab, the New tab button) takes the focus where the page is,
      // so closing a palette the shortcut opened far below the demo leaves the page there.
      for (let i = 0; i < targets.length; i++) if (focusIf(targets[i], i > 0)) break;
    };
  }, [lock, host]);
  if (!host || !open) return null;
  return createPortal(
    <div className={LAYER_CLASS} style={scale}>{children}</div>,
    host,
  );
}

/** A client island, so `doc` holds only the current language's copy. Do not import the dictionaries here. */
export function AppShell({ heading = "Workspaces", task = "run tests", doc, sidebarLabel = "Sidebar" }) {
  const [theme, setTheme] = usePageTheme();
  const [overlay, setOverlay] = React.useState(null);
  const [toolsAnchor, setToolsAnchor] = React.useState(null);
  const [search, setSearch] = React.useState(null); // where the search bar is open: { tab, surf } (a tab id and a surface key), or null
  // The surface in each tab that holds key focus while nothing else holds it, by tab id: the one focused or clicked
  // last (vendor/RULES.md section 4, Key focus, not selection). A tab not in it starts on FIRST_FOCUS for its kind.
  const [picked, setPicked] = React.useState({});
  // Whether the DOM focus sits on a shell control outside the panes and outside every popup: a sidebar button, the
  // status bar's palette chip or theme toggle, a control on the page around the demo. The keys are where the focus is,
  // so then no surface holds them: every surface paints unfocused, no terminal draws the cursor, the strip takes its
  // unfocused ground and the find key is left to the browser, as in the kit app (shellFocus there). The surface picked
  // last stays recorded and takes the keys back when the focus comes back to the panes (placeShell below).
  const [shellFocus, setShellFocus] = React.useState(false);
  const [activeWs, setActiveWs] = React.useState("prod");
  const [activeTab, setActiveTab] = React.useState("t3");
  const [tabs, setTabs] = React.useState(INITIAL_TABS);
  const [collapsed, setCollapsed] = React.useState(false);
  // narrow: the page is 700px wide or less, read after mount so the first render matches the server markup.
  // drawer: the sidebar drawer is open (narrow only).
  const [narrow, setNarrow] = React.useState(false);
  // agentHidden: the page is 1000px wide or less and hides the agent's terminal (AGENT_HIDDEN), read after mount.
  const [agentHidden, setAgentHidden] = React.useState(false);
  const [drawer, setDrawer] = React.useState(false);
  const [uiScale, setUiScale] = React.useState("md");
  const [toast, setToast] = React.useState(null);
  // The settings the window saved last. Save keeps the draft and closes, as the kit app and the app do;
  // Cancel and close drop it.
  const [savedSettings, setSavedSettings] = React.useState(undefined);
  const seq = React.useRef(4);
  const toastTimer = React.useRef(0);

  // Scope the scale to the demo and its overlays so it does not resize the page.
  const scale = { "--tasty-ui-scale": `var(--tasty-ui-scale-${uiScale})` };

  const anyOverlay = overlay !== null || toolsAnchor !== null;
  // The page control that opened the current menu or window, taken from the click or key event itself, since a
  // button a click does not focus (Safari) leaves document.activeElement on the body. A step from one overlay to
  // the next (Tools to a window, palette to settings) keeps it; a page control that opens a window while the
  // Tools menu is open takes over, and that window replaces the menu. An open with no page control to name
  // starts with no record, so an older one is never reused.
  const trigger = React.useRef(null);
  // The active tab now, and the one that was active when the first menu or window opened (restoreTo).
  const activeTabNow = React.useRef(activeTab);
  activeTabNow.current = activeTab;
  const openTab = React.useRef(null);
  React.useEffect(() => { if (anyOverlay) openTab.current = activeTabNow.current; }, [anyOverlay]);
  // Where the opener stood while the menu or window was open, read then and not on close: "demo" (inside the demo),
  // "page" (a control on the page around it) or null (no opener: the focus was on the page body). A command that moves
  // to a new tab takes the opener out of the document, and a node gone from the page would read as outside the demo.
  const openedIn = React.useRef(null);
  React.useEffect(() => {
    if (!anyOverlay) return;
    const at = trigger.current === TOGGLE ? toggleButton() : trigger.current;
    openedIn.current = !(at instanceof Element) ? null : shellRef.current?.contains(at) ? "demo" : "page";
  }, [anyOverlay, overlay]);
  const noteTrigger = (el) => {
    const at = el instanceof HTMLElement ? el : document.activeElement;
    if (at instanceof HTMLElement && at !== document.body && !at.closest(`.${LAYER_CLASS}`)) trigger.current = at;
    else if (!anyOverlay) trigger.current = null;
  };
  // Closes the drawer when it is open, for a window or a menu row that takes over from it, and records the toggle as
  // the opener, which keeps through a chain of windows (Tools to the palette to Settings). Returns whether it was open.
  const leaveDrawer = () => {
    if (!drawerNow.current) return false;
    trigger.current = TOGGLE;
    setDrawer(false);
    return true;
  };
  // A control that keeps the focus where it is (the status bar's palette chip, data-keeps-focus) takes no focus from a
  // pointer press, so the element that had the focus at the press is the opener, as the kit app records the focus a
  // window opened over (vendor/ui_kits/terminal/app.jsx:544): closing the palette the chip opened gives the keys back to
  // the surface that held them. A chip the keyboard reached holds the focus itself and is that element.
  const openWindow = (kind, e) => {
    const el = e?.currentTarget;
    if (!leaveDrawer()) noteTrigger(el instanceof Element && el.closest("[data-keeps-focus]") ? document.activeElement : el);
    setToolsAnchor(null);
    setOverlay(kind);
  };
  // The opener first, then the demo's active tab, then its New tab button when every tab is closed: the
  // opener can sit in a region a narrow page hides. When the active tab changed while the menu or window was open (the
  // palette's New Terminal) and the opener is in the demo, the new tab's surface that holds key focus takes the place of
  // the opener, as in the kit app (vendor/ui_kits/terminal/app.jsx:569): the opener belongs to the tab that was left,
  // and a surface box with the same key in the new tab is the same element, so focusing it would pick that surface
  // there. An opener on the page around the demo (a link the palette key was pressed on) belongs to no tab and gets
  // the focus back, so the page does not jump to a demo scrolled out of view; the new tab keeps its record. With no
  // opener (the palette key pressed with the focus on the page body) the focus stays on the body: keys that started
  // outside the demo do not go into it. Where the opener stood is the record taken while it was open (openedIn).
  const restoreTo = () => {
    const opener = trigger.current === TOGGLE ? toggleButton() : trigger.current;
    trigger.current = null;
    if (!openedIn.current) return [];
    const strip = tabsRef.current;
    const moved = openTab.current !== activeTabNow.current && openedIn.current === "demo";
    return [moved ? null : opener, moved ? surfRefs.current[focusKeyNow.current] : null,
      strip?.querySelector('[role="tab"][aria-selected="true"]'), strip?.querySelector('[aria-label="New tab"]')];
  };
  // The palette shortcut. The page script in Landing.astro takes the app's key, Ctrl+Shift+P everywhere, Alt+Shift+P off
  // macOS and Cmd+Shift+P on macOS, anywhere on the page, and the palette opens over an open Tools menu or window and
  // replaces it. The kit shell takes the same keys and closes its menus for the palette too, but does nothing while a
  // window holds the keys. The page script listens from the start and calls this with the element
  // that had the focus at the press, kept with a press made before the demo mounted. That element is the opener. One
  // that has left the page, or a press made with nothing focused, leaves no record, so closing leaves the focus on the
  // page body (restoreTo); one that cannot take the focus back on close falls to the stand-in path (the active tab,
  // without scrolling).
  const openPalette = React.useRef(null);
  openPalette.current = (at) => {
    const opener = at instanceof HTMLElement && at !== document.body && at.isConnected && !at.closest(`.${LAYER_CLASS}`) ? at : null;
    if (leaveDrawer()) { /* the toggle is the opener */ }
    else if (opener) trigger.current = opener;
    else if (!anyOverlay) trigger.current = null;
    setToolsAnchor(null);
    setOverlay("palette");
  };
  React.useEffect(() => {
    const api = window.tastyPalette;
    if (!api) return;
    api.open = (at) => openPalette.current(at);
    if (api.pending) {
      const at = api.opener;
      api.pending = false;
      api.opener = null;
      api.open(at);
    }
    return () => { api.open = null; };
  }, []);
  // Esc closes the open menu or window. Only an Esc with no modifier closes (isCloseEscape, the test the kit shell and the
  // kit's popups read), so Shift+Esc and the like close nothing, as the app reads a popup's Esc with exact modifiers and
  // a window's Esc only unmodified (tasty crates/tasty-key-match).
  React.useEffect(() => {
    if (!anyOverlay) return;
    const h = (e) => { if (isCloseEscape(e)) { setOverlay(null); setToolsAnchor(null); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [anyOverlay]);

  const tab = tabs.find((x) => x.id === activeTab);
  const tabId = tab?.id;
  // The surface of the active tab that holds key focus while nothing else holds it, and the boxes the tab's surfaces sit
  // in, by key. Each box (.shell__pane) takes the focus without being a Tab stop, so a press anywhere in the surface
  // lands key focus there and not on the page body. The focus moving into a surface, a field or control in its own
  // chrome included (the search bar), or a finished click on it while the focus is in it, makes it the one that holds
  // key focus: it paints focused, its terminal draws the cursor, find opens its bar there, and the status bar names it,
  // as the kit app does. A press the browser cancels (a touch that turns into a scroll) moves no focus and fires no
  // click, so it changes nothing. A surface the page hides (the agent's terminal, 1000px and below: AGENT_HIDDEN) is
  // never the one: the tab's first surface stands in for it, and the width effect below moves the focus and the search
  // bar off it.
  const surfaces = surfacesOf(tab);
  const shown = (key) => !(agentHidden && key === "agent");
  const pickedKey = tab && picked[tab.id];
  const focusKey = (pickedKey && shown(pickedKey) ? pickedKey : null) || FIRST_FOCUS[tab?.kind] || "user";
  const surfRefs = React.useRef({});
  // Read by the width effect (bound once) and restoreTo: the surface that holds key focus.
  const focusKeyNow = React.useRef(focusKey);
  focusKeyNow.current = focusKey;
  const pick = (key) => {
    if (!tab) return;
    setPicked((p) => (p[tab.id] === key ? p : { ...p, [tab.id]: key }));
  };
  // Search belongs to the surface it was opened on. The bar is drawn only while the tab that opened it is the active one,
  // and the record is dropped once the tab has changed or closed. A tab change that closes the bar leaves focus on the
  // tab the reader picked.
  const searchOn = (key) => search !== null && search.tab === tabId && search.surf === key;
  const searchOpen = search !== null && search.tab === tabId;
  // The surface find runs on: the active tab's surface that holds key focus, when it has a terminal to search.
  const findTarget = () => {
    const s = surfaces.find((x) => x.key === focusKey);
    return tab && s && s.find ? { tab: tab.id, surf: focusKey } : null;
  };
  // The bar is one per window, as the app's: find on another surface moves it there and starts it empty, and find on
  // the surface that has it keeps it as it is and focuses its field (the kit app's openFind; tasty
  // src/adapters/ui/search_bar.rs open_or_focus_for).
  const openFind = (target) => {
    if (search && search.tab === target.tab && search.surf === target.surf) {
      surfRefs.current[target.surf]?.querySelector('[role="search"] input')?.focus({ preventScroll: true });
      return;
    }
    setSearch(target);
  };
  // The bar belongs to its surface, so closing it (Esc or × inside it) gives key focus to that surface's box, as the kit
  // app and the app's surface-scope popup do (vendor/RULES.md section 4, When the popup lets go).
  const closeSearch = () => {
    const at = search && surfRefs.current[search.surf];
    setSearch(null);
    focusIf(at, true);
  };
  // The find key: Cmd+F on macOS and Ctrl+F elsewhere, with no Alt or Shift. It is read on the demo's root alone, from an
  // element inside the demo, so on the rest of the page the browser's own find stays. The tab strip has no Search
  // button, so this is the demo's way in. It opens the bar on the surface that holds key focus when that surface has a
  // terminal to search; a surface with none (a markdown document), or the focus on a shell control (shellFocus), leaves
  // the key to the browser, as the app's find runs only on a kind that has a find (surface_actions.rs find_on) and
  // leaves the key otherwise. While the drawer or an overlay holds the keys the surface is not on the key path: the key
  // is taken and opens nothing behind it. The F is read by its place, as the kit app's bindingKey
  // (vendor/ui_kits/terminal/app.jsx:45) and the page script's palette key: the key whose code is KeyF when the code names
  // a character key, whatever character it types (on Dvorak the key that types u), the character only when the code
  // names none, and never a physical F13 to F24.
  const onFindKey = (e) => {
    const mac = !!window.tastyPalette?.mac;
    if (mac ? !e.metaKey || e.ctrlKey : !e.ctrlKey || e.metaKey) return;
    if (e.altKey || e.shiftKey) return;
    const code = e.code || "";
    if (HIGH_F_CODE.test(code)) return;
    if (!(CHAR_CODE.test(code) ? code === "KeyF" : (e.key || "").toLowerCase() === "f")) return;
    if (popupKeys) { e.preventDefault(); return; }
    if (shellFocus) return;
    const target = findTarget();
    if (!target) return;
    e.preventDefault();
    openFind(target);
  };

  React.useEffect(() => {
    setSearch((s) => (s && s.tab === tabId ? s : null));
  }, [tabId]);
  // A bar the palette's Find opened takes the focus here, after the palette's close has run (an effect's cleanup runs
  // before any effect of the same render) and the panes are no longer inert. The palette is fixed over the page, so
  // it can run while the demo is scrolled away (from the footer): the field is brought to the middle of the view, as
  // the find key is pressed only from inside the demo. The page scrolls smoothly, so with reduced motion the move is
  // instant.
  const findFocus = React.useRef(false);
  const searchSurf = searchOpen ? search.surf : null;
  React.useEffect(() => {
    if (!findFocus.current || !searchSurf || drawer || anyOverlay) return;
    findFocus.current = false;
    const field = surfRefs.current[searchSurf]?.querySelector('[role="search"] input');
    if (!field) return;
    field.focus({ preventScroll: true });
    const r = field.getBoundingClientRect();
    if (r.top >= 0 && r.bottom <= window.innerHeight) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    field.scrollIntoView({ block: "center", behavior: reduce ? "instant" : "smooth" });
  }, [searchSurf, drawer, anyOverlay]);

  // A narrow window shows only part of the tab row: keep the active tab inside it.
  const tabsRef = React.useRef(null);
  const shellRef = React.useRef(null);
  const tabCount = tabs.length;
  React.useEffect(() => {
    const row = tabsRef.current.querySelector("[data-tab-strip-run]");
    const reveal = () => {
      const tab = row.querySelector(".tasty-tab--active");
      if (!tab) return;
      const t = tab.getBoundingClientRect();
      const r = row.getBoundingClientRect();
      if (t.right > r.right) row.scrollLeft += t.right - r.right;
      else if (t.left < r.left) row.scrollLeft -= r.left - t.left;
    };
    const watcher = new ResizeObserver(reveal);
    watcher.observe(row);
    return () => watcher.disconnect();
  }, [activeTab, tabCount]);

  // The kit's tab is a pointer-only div, and the app's own keyboard path is not the kit's
  // to draw. So the demo adds what a keyboard needs from outside: one Tab stop on the active
  // tab, and only the active tab's close button, since the others are invisible.
  const moveFocus = React.useRef(false);
  React.useEffect(() => {
    const list = tabsRef.current.querySelector("[data-tab-strip-tabs]");
    list.setAttribute("role", "tablist");
    Array.from(list.children).forEach((el, i) => {
      const selected = tabs[i].id === activeTab;
      el.id = `shell-tab-${tabs[i].id}`;
      el.setAttribute("role", "tab");
      el.setAttribute("aria-selected", String(selected));
      el.tabIndex = selected ? 0 : -1;
      el.querySelector(".tasty-tab__close").tabIndex = selected ? 0 : -1;
    });
    if (moveFocus.current) {
      moveFocus.current = false;
      const target = list.querySelector(".tasty-tab--active") ?? tabsRef.current.querySelector('[aria-label="New tab"]');
      target.focus({ preventScroll: true });
    }
  }, [activeTab, tabs]);

  const onTabKey = (e) => {
    // A close button handles its own keys; only keys pressed on a tab itself choose a tab.
    if (!e.target.classList.contains("tasty-tab")) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const last = tabs.length - 1;
    const at = tabs.findIndex((x) => x.id === activeTab);
    let next;
    if (e.key === "ArrowRight") next = at === last ? 0 : at + 1;
    else if (e.key === "ArrowLeft") next = at === 0 ? last : at - 1;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else if (e.key === " " || e.key === "Enter") next = at; // already chosen: focus follows the selection
    else return;
    e.preventDefault();
    if (next === at) return;
    moveFocus.current = true;
    setActiveTab(tabs[next].id);
  };

  const flash = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1800);
  };

  const newTab = () => {
    const id = "t" + seq.current++;
    setTabs((prev) => [...prev, { id, title: "terminal " + (seq.current - 1), kind: "terminal", owner: "user", activity: "idle" }]);
    setActiveTab(id);
  };
  const closeTab = (id) => {
    // Closing removes the focused button, so focus goes to the tab that stays active.
    moveFocus.current = tabsRef.current.contains(document.activeElement);
    setTabs((prev) => {
      const next = prev.filter((x) => x.id !== id);
      if (id === activeTab && next.length) setActiveTab(next[0].id);
      return next;
    });
    // A closed tab's record of the surface that held key focus goes with it.
    setPicked((p) => {
      if (!(id in p)) return p;
      const { [id]: _gone, ...rest } = p;
      return rest;
    });
  };
  const runCmd = (label) => {
    setOverlay(null);
    // Find opens the bar as the find key does, on the surface that holds key focus when the command runs, when it has
    // a terminal to search, whatever had the focus when the palette opened: the app's palette reads its command target
    // as it runs the chosen command (tasty src/adapters/ui/popup/command_palette.rs:472), as the kit app's runCmd. The
    // bar mounts in the render that closes the palette, while the panes are still inert, so its field cannot take the
    // focus then and the palette's close would hand it to the opener: the field takes it once the palette has let go
    // (findFocus).
    if (label === "Find") {
      const target = findTarget();
      if (target) {
        findFocus.current = true;
        setSearch((s) => (s && s.tab === target.tab && s.surf === target.surf ? s : target));
      }
      return;
    }
    if (label.startsWith("Toggle Theme")) setTheme(theme === "latte" ? "mocha" : "latte");
    else if (label === "Settings") setOverlay("settings");
    else if (label === pst("tools_menu_item")) setOverlay("ports");
    else if (label === "New Terminal") newTab();
    else flash(label);
  };
  const runTool = (id) => {
    setToolsAnchor(null);
    // A row run from the drawer's Tools menu closes the drawer too. Focus goes to the toggle at once for a row that only
    // shows a toast, and when the window closes for a row that opens one.
    leaveDrawer();
    if (id === "palette") setOverlay("palette");
    else if (id === "ports") setOverlay("ports");
    else if (id === "remote") setOverlay("remote");
    else if (id === "presets") flash("Layout Presets");
    else if (id === "clipboard") flash("Clipboard History");
    else if (id === "git") flash("git-helper: open panel");
  };

  // The sidebar drawer at 700px and below (kit sidebar_drawer.jsx). It follows the contract of the gallery's live
  // drawer (LiveDrawer in vendor/gallery/layouts/sidebar-drawer.jsx): every open shows the active row and focuses the
  // panel; Tab and Shift+Tab wrap over the toggle and the panel's controls; Esc, the toggle, a workspace row and a press
  // that starts outside the panel and the toggle close it and focus the toggle; focus that lands outside another way
  // closes it and stays where it landed. The Tools menu opens over the drawer and holds the keys until it closes.
  const bodyRef = React.useRef(null);
  const drawerNow = React.useRef(false);
  drawerNow.current = drawer;
  const toolsNow = React.useRef(null);
  toolsNow.current = toolsAnchor;
  const toggleButton = () => bodyRef.current?.querySelector(".tasty-sidebar-drawer-toggle button") ?? null;
  const drawerPanel = () => bodyRef.current?.querySelector(".tasty-sidebar-drawer__panel") ?? null;
  const closeDrawer = (refocus = true) => {
    setToolsAnchor(null);
    setDrawer(false);
    if (refocus) focusIf(toggleButton(), true);
  };
  // Closes the Tools menu the drawer opened and leaves the drawer open, focus back on its Tools button.
  const closeToolsMenu = () => {
    const opener = trigger.current;
    setToolsAnchor(null);
    if (opener !== TOGGLE) focusIf(opener, true);
  };

  // Until when the click or auxclick a press outside makes at its release is swallowed. The swallow listens while the
  // demo is mounted: the press that closes the drawer ends before its click, so a listener that left with the open
  // drawer would miss it. Where each press started is kept by the open drawer (starts, below) and leaves with it. A
  // press still held when the drawer closes another way (Esc, a window or the palette taking over, a width change)
  // stays the drawer's: its release closes nothing and the click or auxclick it makes is swallowed, as the app sends a
  // release where its press went and never below a popup that took the press and has since closed (LiveDrawer). A
  // press that closes the drawer at its contextmenu, still held, is held through that close the same way. Each press
  // is told by its pointer and button, so another pointer or button pressed or released in between neither ends it
  // nor takes its swallow.
  const swallowUntil = React.useRef(0);
  // The buttons each pointer holds now (pointerId → buttons mask). A mouse chords its buttons on one pointer: a second
  // button's press or release comes as a pointermove that names it (its button).
  const held = React.useRef(new Map());
  // Presses that began while the drawer was open ("pointerId:button"), and those held through a close.
  const openPresses = React.useRef(new Set());
  const heldThrough = React.useRef(new Set());
  // Released presses held through a close whose click or auxclick is still to come: [{ id, kind, button, until }],
  // each tied to its pointer, its kind (pointerType) and button. A mouse makes the click of a release in the dispatch
  // of that release; its debt is dropped when a 0 ms timer set at the release runs (another input may come first). A
  // touch makes its mousedown and click in a later task, after its pointerup; a pen makes its mousedown at its press
  // and its click in the dispatch of its pointerup. Both are kept up to a second.
  const owed = React.useRef([]);
  // The latest touch released, by button (button → pointerId), one with nothing owed included: a touch's late
  // mousedown is told by it, so only that touch's own debt keeps it from moving focus.
  const lastTouch = React.useRef(new Map());
  // The press ("pointerId:button") a mouse or pen has just made (a pointerdown, or a button added by a pointermove), until a 0 ms timer set at it runs: the
  // mousedown in its dispatch is that press's own, not one a held touch makes later.
  const pressNow = React.useRef(null);
  // The focus a press moves itself ({ key, el }: the press and its mousedown's target), until that press's release or
  // cancel.
  const pressFocus = React.useRef(null);
  // The releases ({ id, kind, button }) not yet past a 0 ms timer set at each: a mouse or pen makes the click or
  // auxclick of a release in the dispatch of that release, and a click with no pointer id uses its release up. The
  // timer is no task boundary (another input may come first), so a touch's late click is told by its touch mark first
  // (debtOf).
  const releasedNow = React.useRef([]);
  // The open drawer's { press, release, cancel }, or null while it is closed.
  const drawerPress = React.useRef(null);
  React.useEffect(() => {
    // The debt a click or auxclick pays: one of its own pointer and button. One with no pointer id (a browser whose
    // click is not a PointerEvent): marked as a touch's, a touch debt of its button; else the latest release of its
    // button (releasedNow; a touch's too unless marked as no touch's), used up, and only that release's debt; else,
    // marked as no touch's, a mouse or pen debt of its button; with nothing to tell it by, the first debt of its
    // button, so a held press never clicks for want of a pointer id. The side taken: with no touch mark the latest
    // release wins, so a touch's late click after a mouse or pen release of its button that made no click passes.
    const debtOf = (e, at) => {
      const live = (o) => o.button === e.button && at <= o.until;
      if (typeof e.pointerId === "number" && e.pointerId >= 0) return owed.current.findIndex((o) => live(o) && o.id === e.pointerId);
      const touch = e.sourceCapabilities?.firesTouchEvents;
      if (touch === true) return owed.current.findIndex((o) => live(o) && o.kind === "touch");
      const rel = [...releasedNow.current].reverse().find((r) => r.button === e.button && !(touch === false && r.kind === "touch"));
      if (rel) {
        releasedNow.current = releasedNow.current.filter((r) => r !== rel);
        return owed.current.findIndex((o) => live(o) && o.id === rel.id);
      }
      if (touch === false) return owed.current.findIndex((o) => live(o) && o.kind !== "touch");
      return owed.current.findIndex(live);
    };
    const click = (e) => {
      // A click from a key (Enter or Space on a button, detail 0) is no press: it never meets a swallow.
      if (e.type === "click" && e.detail === 0) return;
      const at = performance.now();
      const i = debtOf(e, at);
      // A press closed at its contextmenu (or held through a close) whose release the page never saw still owes the
      // click of its pointer and button: the first one is swallowed.
      const lost = typeof e.pointerId === "number" && `${e.pointerId}:${e.button}`;
      if (i >= 0) {
        // The release the debt was paid for is used up too.
        const [o] = owed.current.splice(i, 1);
        releasedNow.current = releasedNow.current.filter((r) => !(r.id === o.id && r.button === o.button));
      } else if (lost && heldThrough.current.delete(lost)) {
        // swallowed
      } else if (at <= swallowUntil.current) swallowUntil.current = 0;
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    // A touch makes its mousedown after pointerup: within the swallow, or while that touch (lastTouch) owes the click
    // of its button, it must not move focus off the toggle. A mousedown a new mouse or pen press makes (pressNow) is
    // that press's own: no touch debt takes it, and the focus it moves waits for that press's end (pressFocus). One the
    // browser marks as from no touch passes too.
    const mouse = (e) => {
      const at = performance.now();
      if (pressNow.current) pressFocus.current = { key: pressNow.current, el: e.target };
      const touch = pressNow.current || e.sourceCapabilities?.firesTouchEvents === false ? undefined : lastTouch.current.get(e.button);
      const touchOwes = touch !== undefined && owed.current.some((o) => o.id === touch && o.button === e.button && at <= o.until);
      if (at <= swallowUntil.current || touchOwes) e.preventDefault();
    };
    // A new press or a key never inherits an old swallow (a browser may make no click for a press whose target left).
    const fresh = () => { swallowUntil.current = 0; };
    // Presses and releases are read only from the events that name a button: a pointerdown presses its button, a
    // pointermove with a button (not -1) adds it to a pointer already pressed or releases it, a pointerup releases it.
    // A pointerdown comes only from a pointer with no button held: what an earlier press of it left is dropped; debts
    // of buttons it already released stay. A button that shows up in the mask with no such event makes no press; one that leaves it with no such
    // event (and every button at a pointercancel) is cancelled: no click, nothing owed.
    const track = (e) => {
      const id = e.pointerId;
      const down = e.type === "pointerdown";
      const cancelled = e.type === "pointercancel";
      const named = BITS.find(([, b]) => b === e.button)?.[0] ?? 0;
      if (down) {
        // Its debts for buttons already released (their clicks still to come) stay.
        for (const set of [openPresses.current, heldThrough.current]) for (const key of [...set]) if (key.startsWith(`${id}:`)) set.delete(key);
        if (pressFocus.current?.key.startsWith(`${id}:`)) pressFocus.current = null;
      }
      // A touch's pointerup names its touch and button even where its start went unseen: the latest touch released.
      if (e.type === "pointerup" && e.pointerType === "touch" && e.button >= 0) lastTouch.current.set(e.button, id);
      const before = down ? 0 : held.current.get(id) || 0;
      const now = cancelled ? 0 : e.buttons | (down ? named : 0);
      for (const [bit, button] of BITS) {
        const key = `${id}:${button}`;
        if (!(before & bit) && (now & bit)) {
          if (button !== e.button || !(down || (e.type === "pointermove" && before))) continue;
          heldThrough.current.delete(key);
          owed.current = owed.current.filter((o) => !(o.id === id && o.button === button));
          if (drawerNow.current) openPresses.current.add(key);
          if (e.pointerType !== "touch") {
            pressNow.current = key;
            setTimeout(() => { if (pressNow.current === key) pressNow.current = null; }, 0);
          }
          drawerPress.current?.press(e, id, button);
        } else if ((before & bit) && !(now & bit)) {
          const released = !cancelled && button === e.button && (e.type === "pointerup" || e.type === "pointermove");
          openPresses.current.delete(key);
          if (pressFocus.current?.key === key) pressFocus.current = null;
          if (released) {
            const rel = { id, kind: e.pointerType, button };
            releasedNow.current = [...releasedNow.current, rel];
            setTimeout(() => { releasedNow.current = releasedNow.current.filter((r) => r !== rel); }, 0);
          }
          if (heldThrough.current.delete(key) && released) {
            const debt = { id, kind: e.pointerType, button, until: performance.now() + 1000 };
            owed.current.push(debt);
            setTimeout(() => { owed.current = owed.current.filter((o) => o !== debt); }, debt.kind === "mouse" ? 0 : 1000);
          }
          drawerPress.current?.[released ? "release" : "cancel"](e, id, button);
        }
      }
      if (now) held.current.set(id, now);
      else held.current.delete(id);
    };
    const tracked = ["pointerdown", "pointermove", "pointerup", "pointercancel"];
    for (const type of tracked) document.addEventListener(type, track, true);
    document.addEventListener("pointerdown", fresh, true);
    document.addEventListener("keydown", fresh, true);
    document.addEventListener("mousedown", mouse, true);
    document.addEventListener("click", click, true);
    document.addEventListener("auxclick", click, true);
    return () => {
      for (const type of tracked) document.removeEventListener(type, track, true);
      document.removeEventListener("pointerdown", fresh, true);
      document.removeEventListener("keydown", fresh, true);
      document.removeEventListener("mousedown", mouse, true);
      document.removeEventListener("click", click, true);
      document.removeEventListener("auxclick", click, true);
    };
  }, []);

  // Every open shows the active row (the drawer's list keeps its scroll while closed), then focus goes to the panel
  // itself, which is no Tab stop: the next Tab reaches its first control.
  React.useEffect(() => {
    if (!drawer) return;
    const panel = drawerPanel();
    showActiveRow(panel);
    focusIf(panel, true);
  }, [drawer]);

  React.useEffect(() => {
    if (!drawer) return undefined;
    const key = (e) => {
      if (toolsNow.current) return; // the Tools menu holds the keys, Esc included, until it closes
      if (isCloseEscape(e)) { e.preventDefault(); closeDrawer(); return; }
      if (e.key !== "Tab") return;
      const ring = [toggleButton(), ...tabStops(drawerPanel())].filter(Boolean);
      const at = ring.indexOf(document.activeElement);
      // From the panel itself: Tab to its first control, Shift+Tab to the toggle.
      const next = at === -1 ? (e.shiftKey ? 0 : Math.min(1, ring.length - 1))
        : e.shiftKey ? (at === 0 ? ring.length - 1 : at - 1) : (at === ring.length - 1 ? 0 : at + 1);
      e.preventDefault();
      const el = ring[next];
      el.focus({ preventScroll: true });
      // Scroll only the list, the ring included, so the page never moves.
      const box = el.closest(".tasty-scroll");
      if (box) showInScroll(box, el, focusRingPad(el));
    };
    const inside = (t) => t instanceof Element && !!(drawerPanel()?.contains(t) || toggleButton()?.contains(t)
      || (toolsNow.current && t.closest(".tasty-toolsmenu")));
    // A press is judged by where it starts and acts once, at its release or at its contextmenu, whichever comes first.
    // Where each press of this open started, by its pointer and button ("pointerId:button" → { from, id, button, kind,
    // target }, from "in", "out", or "menu-out": outside while the Tools menu was open). A press is a pointerdown, or a
    // pointermove that adds its button to a pointer already pressed. Only that press's own release, cancel or
    // contextmenu acts on it, so a press held through an earlier close closes nothing when it is released into this
    // open, and another pointer's or button's press (a mouse button added to a held one) keeps its own start.
    const starts = new Map();
    const take = (id, button) => {
      const s = starts.get(`${id}:${button}`);
      starts.delete(`${id}:${button}`);
      return s && s.from !== "in" ? s : null;
    };
    const act = (e, from, swallow) => {
      if (swallow) swallowUntil.current = performance.now() + 1000;
      if (from === "menu-out") closeToolsMenu();
      else closeDrawer();
    };
    drawerPress.current = {
      press: (e, id, button) => {
        // A pointerdown is a pointer with no button held before it: an earlier start of that pointer is gone.
        if (e.type === "pointerdown") for (const [k, s] of starts) if (s.id === id) starts.delete(k);
        starts.set(`${id}:${button}`, { from: inside(e.target) ? "in" : toolsNow.current ? "menu-out" : "out", id, button,
          kind: e.pointerType, target: e.target });
      },
      release: (e, id, button) => {
        const s = take(id, button);
        if (s) act(e, s.from, true);
      },
      // A press the browser cancels (a swipe, a pan, a dragged link or selection) closes nothing. Focus it left outside
      // is focus moving outside; focus it left nowhere goes back to the Tools menu while it is open, else the panel.
      cancel: (e, id, button) => {
        if (!take(id, button)) return;
        const at = document.activeElement;
        if (!at || at === document.body) {
          const menu = toolsNow.current && document.querySelector(`.${LAYER_CLASS} .tasty-toolsmenu`);
          focusIf(menu || drawerPanel(), true);
        } else if (!inside(at)) {
          closeDrawer(false);
        }
      },
    };
    // The press a contextmenu is of. One with no button (-1: the menu key, Shift+F10) is of no press. With a pointer
    // id: that pointer's press of its button, or, for a touch or pen held long, its press. With no pointer id: the
    // latest touch press when marked as a touch's; else the latest mouse or pen press of its button; else the one
    // touch or pen pressed on its target holding its buttons (a pen only, when marked as no touch's), if only one. A press
    // that began before this open is no candidate.
    const menuPress = (e) => {
      if (e.button < 0) return undefined;
      const list = [...starts.values()].reverse();
      if (typeof e.pointerId === "number" && e.pointerId >= 0) {
        const own = list.filter((s) => s.id === e.pointerId);
        return own.find((s) => s.button === e.button) ?? own.find((s) => s.kind !== "mouse");
      }
      const touch = e.sourceCapabilities?.firesTouchEvents;
      if (touch === true) return list.find((s) => s.kind === "touch");
      const own = list.find((s) => s.kind !== "touch" && s.button === e.button);
      if (own) return own;
      const alike = list.filter((s) => s.kind !== "mouse" && (touch !== false || s.kind !== "touch")
        && s.target === e.target && held.current.get(s.id) === e.buttons);
      return alike.length === 1 ? alike[0] : undefined;
    };
    const contextMenu = (e) => {
      const s = menuPress(e);
      if (!s || !take(s.id, s.button)) return;
      // Its button is still held: the press is held through what it closes, and its own release owes its click.
      const key = `${s.id}:${s.button}`;
      const still = (held.current.get(s.id) || 0) & (BITS.find(([, b]) => b === s.button)?.[0] ?? 0);
      if (still) {
        openPresses.current.delete(key);
        heldThrough.current.add(key);
      }
      act(e, s.from, !still);
    };
    // Focus a press moves itself (onto its mousedown's target or what holds it: pressFocus) waits for that press's
    // release or cancel; focus that lands outside any other way (a key, a script, a click handler) closes the drawer,
    // also while a press is held.
    const focusIn = (e) => {
      const f = pressFocus.current;
      if (inside(e.target) || (f && starts.has(f.key) && e.target instanceof Node && e.target.contains(f.el))) return;
      closeDrawer(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("contextmenu", contextMenu, true);
    document.addEventListener("focusin", focusIn, true);
    return () => {
      // Only the listeners of the open drawer leave here; the swallow's, above, stay while the demo is mounted. A press
      // still held when the drawer closes (Esc, a width change) has its start forgotten with this open (starts), so the
      // next open does not act at its release. Every press that began while the drawer was open and is still held is
      // held through the close: the click or auxclick its release makes is stopped (default and handlers).
      drawerPress.current = null;
      for (const k of openPresses.current) heldThrough.current.add(k);
      openPresses.current.clear();
      document.removeEventListener("keydown", key);
      document.removeEventListener("contextmenu", contextMenu, true);
      document.removeEventListener("focusin", focusIn, true);
    };
  }, [drawer]);

  // The width. Crossing 700px closes the drawer and a Tools menu whose button the new width no longer draws. Focus in a
  // part that goes (the drawer or its toggle when the page widens, the inline sidebar or the menu when it narrows) moves
  // to what the new width draws in its place: the active tab (the New tab button when no tab is left) when it widens,
  // the toggle when it narrows. Focus elsewhere stays.
  const narrowNow = React.useRef(false);
  const widthMove = React.useRef(false);
  React.useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const read = () => {
      const next = mq.matches;
      if (next === narrowNow.current) return;
      narrowNow.current = next;
      const at = document.activeElement;
      const going = next ? bodyRef.current?.querySelector(".shell__side")
        : bodyRef.current?.querySelector(".tasty-sidebar-drawer");
      const inMenu = !!(toolsNow.current && at?.closest?.(".tasty-toolsmenu"));
      // The bar reopen button sits in the work area, not in .shell__side, and goes at 700px and below too.
      const reopen = next && !!bodyRef.current?.querySelector(".shell__work > [data-bar-reopen]")?.contains(at);
      widthMove.current = inMenu || reopen || !!going?.contains(at) || (!next && !!toggleButton()?.contains(at));
      if (toolsNow.current) {
        trigger.current = next ? TOGGLE : null;
        setToolsAnchor(null);
      }
      setDrawer(false);
      setNarrow(next);
    };
    read();
    mq.addEventListener("change", read);
    return () => mq.removeEventListener("change", read);
  }, []);
  // Collapse and the bar reopen button each go the moment they are pressed, so the focus moves to the other one: the
  // reopen button after a collapse, the sidebar's Collapse button after a reopen.
  const collapseMove = React.useRef(false);
  const collapseTo = (next) => { collapseMove.current = true; setCollapsed(next); };
  React.useEffect(() => {
    if (!collapseMove.current) return;
    collapseMove.current = false;
    const body = bodyRef.current;
    focusIf(collapsed ? body?.querySelector(".shell__work > [data-bar-reopen]")
      : body?.querySelector('.shell__side button[aria-label="Collapse"]'), true);
  }, [collapsed]);
  // The agent's terminal comes and goes at 1000px (AGENT_HIDDEN). When the page hides it, a search bar open on it closes,
  // and the DOM focus moves to the surface that stands in for it only when the focus is in the agent's terminal or its
  // search field as the width changes, so the keys never stay on a surface the reader cannot see. The browser may take
  // that focus to the page body before the width is read (a focusout from the agent with nothing to go to, while the
  // agent is out of the layout), so that focusout counts too. Focus anywhere else (a page control, the page body after
  // a press on the text) stays where it is: the record alone falls back to the stand-in (shown), and the find key stays
  // the browser's.
  const agentMove = React.useRef(false);
  React.useEffect(() => {
    const mq = window.matchMedia(AGENT_HIDDEN);
    const read = () => {
      const next = mq.matches;
      if (next) {
        const at = document.activeElement;
        if (surfRefs.current.agent?.contains(at)) agentMove.current = true;
        setSearch((s) => (s && s.surf === "agent" ? null : s));
      }
      setAgentHidden(next);
    };
    let t = 0;
    const lost = (e) => {
      const box = surfRefs.current.agent;
      if (!box?.contains(e.target) || e.relatedTarget || box.getClientRects().length || !mq.matches) return;
      clearTimeout(t);
      t = setTimeout(() => {
        const at = document.activeElement;
        if (at && at !== document.body) return;
        // The agent stands only in a terminal tab, where the user's terminal stands in for it (FIRST_FOCUS).
        const key = focusKeyNow.current === "agent" ? FIRST_FOCUS.terminal : focusKeyNow.current;
        focusIf(surfRefs.current[key], true);
      }, 0);
    };
    read();
    mq.addEventListener("change", read);
    document.addEventListener("focusout", lost, true);
    return () => {
      clearTimeout(t);
      mq.removeEventListener("change", read);
      document.removeEventListener("focusout", lost, true);
    };
  }, []);
  React.useEffect(() => {
    if (!agentHidden || !agentMove.current) return;
    agentMove.current = false;
    focusIf(surfRefs.current[focusKeyNow.current], true);
  }, [agentHidden]);
  React.useEffect(() => {
    // The inline sidebar is drawn again: its list shows the active row, which may have changed in the drawer. The kit
    // makes the list a scroll box only once it has measured it overflowing, a frame or more after it is drawn, so this
    // waits for that, a few frames at most (a list that fits never scrolls).
    let frame = 0;
    if (!narrow) {
      let left = 10;
      const show = () => {
        const side = bodyRef.current?.querySelector(".shell__side");
        const box = side?.querySelector(".tasty-scroll");
        if (box && getComputedStyle(box).overflowY !== "visible") { showActiveRow(side); return; }
        if (--left > 0) frame = requestAnimationFrame(show);
      };
      show();
    }
    if (!widthMove.current) return () => cancelAnimationFrame(frame);
    widthMove.current = false;
    const strip = tabsRef.current;
    const targets = narrow ? [toggleButton()]
      : [strip?.querySelector('[role="tab"][aria-selected="true"]'), strip?.querySelector('[aria-label="New tab"]')];
    for (const el of targets) if (focusIf(el, true)) break;
    return () => cancelAnimationFrame(frame);
  }, [narrow]);

  // While a popup that holds key focus is open, the demo is drawn without key focus: the toggle cell and the strip on
  // their unfocused ground, each pane on its unfocused bed, a terminal with no cursor (vendor/RULES.md section 4, Under a
  // popup that holds key focus). Those popups are the drawer, a window or the palette, and the Tools menu, inline or in
  // the drawer. The toast takes no focus and changes nothing. When the last of them closes, the focus goes back to the
  // opener (restoreTo; the new tab's surface instead when a palette command opened from the demo moved to a new tab),
  // and the demo is drawn focused again only when that place is the panes: a surface or the tab row, as for the palette
  // its key or the status bar chip opened over a surface. An opener that is a shell control (a sidebar button for
  // Settings or Tools) holds the focus, so shellFocus keeps the demo unfocused. An open search bar stays open on its
  // unfocused terminal with its query: the kit draws it whether or not the terminal is focused, never mounts it again
  // and leaves the focus where it is.
  const popupKeys = drawer || anyOverlay;
  // The panes hold the keys while no popup does and the focus is not on a shell control (shellFocus).
  const paneKeys = !popupKeys && !shellFocus;
  // shellFocus follows the DOM focus, as the kit app's placeShell. A surface box and the tab row (the tab strip, and the
  // drawer toggle in its first cell, which the gallery's live drawer draws with the panes focused) are the panes, and so
  // is the page body (a press on nothing that takes focus, a control that went away): the surface picked last holds the
  // keys again. A popup (a window or the palette, the Tools menu, the drawer) leaves it as it was, as popupKeys speaks
  // while one is open. Any other control, in the demo or on the page around it, is the shell. The focus leaving the
  // browser window moves nothing here.
  const placeShell = React.useCallback((el) => {
    if (!(el instanceof Element) || el === document.body || !el.isConnected) { setShellFocus(false); return; }
    if (el.closest(".shell__pane, .shell__tabrow")) { setShellFocus(false); return; }
    if (el.closest(`.${LAYER_CLASS}, .tasty-sidebar-drawer, [role="menu"]`)) return;
    setShellFocus(true);
  }, []);
  React.useEffect(() => {
    const into = (e) => placeShell(e.target);
    let t = 0;
    const out = (e) => {
      if (e.relatedTarget) return;
      clearTimeout(t);
      t = setTimeout(() => { if (document.hasFocus()) placeShell(document.activeElement); }, 0);
    };
    document.addEventListener("focusin", into, true);
    document.addEventListener("focusout", out, true);
    return () => {
      clearTimeout(t);
      document.removeEventListener("focusin", into, true);
      document.removeEventListener("focusout", out, true);
    };
  }, []);
  // A popup that closes and leaves the focus on nothing (a menu gone with the focus in it) gives the keys back to the
  // panes, as When the popup lets go reads.
  React.useEffect(() => { if (!popupKeys) placeShell(document.activeElement); }, [popupKeys]);
  const keysOn = (key) => paneKeys && focusKey === key;
  // A surface's box. It takes key focus on focus moving into it, or on a finished click while the focus is in it: a Tab
  // pressed between the press and the release has already moved the focus, and the record follows the focus.
  const surfaceBox = (key, el, extra = "") => (
    <div key={key} className={`shell__pane${extra}`} ref={(n) => { surfRefs.current[key] = n; }} tabIndex={-1}
      onFocus={() => pick(key)} onClick={(e) => { if (e.currentTarget.contains(document.activeElement)) pick(key); }}>
      {el}
    </div>
  );
  const terminal = (key, session, extra) => surfaceBox(key, <TerminalPane session={session} focused={keysOn(key)}
    searchOpen={searchOn(key)} onSearchClose={closeSearch} />, extra);
  // While the drawer is open, what its scrim covers is inert, and the contrast check skips it (vendor/RULES.md,
  // under-scrim).
  const under = drawer ? { inert: "", "data-audit-exempt": "under-scrim" } : {};

  const ws = workspaces.find((w) => w.id === activeWs);

  return (
    <div className="shell" ref={shellRef} style={scale} onKeyDown={onFindKey}>
      <TitleBar workspace={ws ? ws.name : "tasty"} />
      <div className="shell__body" ref={bodyRef}>
        {/* Wrapped because the kit styles its own root inline, and an inline
            style beats any class rule the page could write to drop it. */}
        <div className="shell__side">
          <Sidebar workspaces={workspaces} activeWs={activeWs} workspacesHeading={heading}
            collapsed={collapsed} onToggle={() => collapseTo(true)}
            pluginAlert={pluginAttentionCount || 0}
            onWs={setActiveWs} onSettings={(e) => openWindow("settings", e)}
            onPlugins={(e) => openWindow("plugins", e)}
            onTools={(rect, button) => { noteTrigger(button); setToolsAnchor((a) => (a ? null : rect)); }} />
        </div>
        {/* Positioned inline so the kit's bar reopen button sits on the work area's edge. A collapsed sidebar is gone
            and leaves only that tab, at the height of the Collapse button it answers. At 700px and below the drawer
            holds the sidebar, so the tab is not drawn. */}
        <div className="shell__work" style={{ position: "relative" }}>
          {collapsed && !narrow && <BarReopenButton side="left" at="var(--tasty-space-md)" onClick={() => collapseTo(false)} />}
          {/* The row keeps one DOM at every width; only the drawer toggle comes and goes before the strip. */}
          <div className="shell__tabrow">
            {narrow && <SidebarDrawerToggle open={drawer} label={sidebarLabel} controls={DRAWER_ID} focused={paneKeys}
              onToggle={() => { if (drawerNow.current) closeDrawer(); else setDrawer(true); }} />}
            {/* Wrapped so the page can reach the kit's tab row, which it styles inline. A left click on the strip's empty
                area gives the DOM focus to the surface that holds key focus, as the kit app's onPane
                (vendor/ui_kits/terminal/app.jsx:594), so the keys and the find key reach it; the landing has no pane menu,
                so a right click there stays the browser's. */}
            <div className="shell__tabs" ref={tabsRef} onKeyDown={onTabKey} {...under}>
              <TabStrip tabs={tabs} active={activeTab} onSelect={setActiveTab} onClose={closeTab} focused={paneKeys}
                onPane={() => focusIf(surfRefs.current[focusKey], true)}
                onNew={() => {
                  moveFocus.current = true;
                  newTab();
                }} />
            </div>
          </div>
          <div className={`shell__panes${tab?.kind === "split" ? " shell__panes--mixed" : ""}`} role="tabpanel"
            aria-labelledby={tab ? `shell-tab-${tab.id}` : undefined} {...under}>
            {tab && tab.kind === "markdown" ? (
              surfaceBox("doc", <MarkdownSurface focused={keysOn("doc")} />)
            ) : tab?.kind === "split" ? (
              <>
                {terminal("term", mixedSession)}
                {surfaceBox("doc", <MarkdownSurface focused={keysOn("doc")} path="~/work/tasty/notes/split-layout.md">
                  <h2 className="shell__doc-title" style={{ fontSize: "var(--tasty-font-size-prose-h1)", margin: "0 0 var(--tasty-space-sm)" }}>
                    {doc.splitTitle}
                  </h2>
                  <p style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>
                    {doc.splitBody}
                  </p>
                  <h3 style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-accent-primary-raised)" }}>
                    {doc.togetherTitle}
                  </h3>
                  <p style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>
                    {doc.togetherBody}
                  </p>
                </MarkdownSurface>)}
              </>
            ) : (
              <>
                {terminal("agent", agentSession(task), " shell__pane--agent")}
                {terminal("user", userSession)}
              </>
            )}
          </div>
          <div className="shell__status" {...under}>
            <StatusBar surfaceId={(surfaces.find((x) => x.key === focusKey) || surfaces[0]).sid} theme={theme}
              onTheme={() => setTheme(theme === "latte" ? "mocha" : "latte")}
              onPalette={(e) => openWindow("palette", e)} paletteKeys={PALETTE_KEYS} />
          </div>
        </div>
        {narrow && (
          <SidebarDrawer open={drawer} id={DRAWER_ID} label={sidebarLabel}>
            <Sidebar workspaces={workspaces} activeWs={activeWs} workspacesHeading={heading}
              collapsible={false} pluginAlert={pluginAttentionCount || 0}
              onWs={(id) => { setActiveWs(id); closeDrawer(); }}
              onSettings={(e) => openWindow("settings", e)} onPlugins={(e) => openWindow("plugins", e)}
              onTools={(rect, button) => { noteTrigger(button); setToolsAnchor((a) => (a ? null : rect)); }} />
          </SidebarDrawer>
        )}
      </div>

      <OverlayLayer open={anyOverlay || toast !== null} lock={anyOverlay} trap={overlay !== null}
        windowKey={overlay} restoreTo={restoreTo} scale={scale}>
        {toolsAnchor && <ToolsMenu anchor={toolsAnchor} bounds={toolsRoom} hostRuns={TOOLS_RUNS} onClose={() => setToolsAnchor(null)} onAction={runTool} />}
        {overlay === "palette" && <CommandPalette onClose={() => setOverlay(null)} onRun={runCmd} commands={paletteCommands()} />}
        {overlay === "settings" && <SettingsWindow theme={theme} onTheme={setTheme}
          uiScale={uiScale} onUiScale={setUiScale} onClose={() => setOverlay(null)}
          saved={savedSettings} onSave={(values) => { setSavedSettings(values); setOverlay(null); }} />}
        {overlay === "ports" && <PortsWindow onClose={() => setOverlay(null)} onFlash={flash} />}
        {overlay === "remote" && <RemoteTool onClose={() => setOverlay(null)} onFlash={flash} />}
        {overlay === "plugins" && <PluginsWindow onClose={() => setOverlay(null)} onFlash={flash}
          onConfigure={() => setOverlay("settings")} />}
        {toast && <div className="shell-overlays__toast">{React.createElement(Toast, { variant: "info" }, toast)}</div>}
      </OverlayLayer>
    </div>
  );
}
