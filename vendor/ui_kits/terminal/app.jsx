import React from "react";
import { Toast } from "../../components/feedback/Toast.jsx";
import { BarReopenButton } from "./bar_reopen.jsx";
import { TitleBar, Sidebar } from "./chrome.jsx";
import { CommandPalette } from "./overlays/command_palette.jsx";
import { useNotifications, NotificationsPopup } from "./overlays/notifications.jsx";
import { PluginsWindow, pluginAttentionCount } from "./overlays/plugins_window.jsx";
import { PortsWindow } from "./overlays/port_scanner.jsx";
import { pst } from "./overlays/port_scanner_copy.js";
import { RemoteTool } from "./overlays/remote_tool.jsx";
import { SettingsWindow } from "./overlays/settings_window.jsx";
import { AccountsWindow, ACCOUNT_PROVIDERS } from "./overlays/accounts_window.jsx";
import { NetworkWindow, useSampleNetwork } from "./overlays/network_window.jsx";
import { SkillsWindow } from "./overlays/skills_window.jsx";
import { AccountsPage } from "./overlays/agent_accounts.jsx";
import { isCloseEscape, Scrim } from "./overlays/shared.jsx";
import { DisplayWindowsList } from "./overlays/display_windows_list.jsx";
import { ToolsMenu } from "./overlays/tools_menu.jsx";
import { TabStrip, TerminalPane, MarkdownSurface, StatusBar, Prompt, C } from "./work.jsx";

// Tasty UI kit — interactive app shell.

// The Tools rows this shell can run (runTool below).
const TOOLS_RUNNABLE = ["palette", "ports", "remote", "network", "skills", "presets", "clipboard", "git", "display_windows"];
// The kept display window layouts the kit's Display windows popup lists: one whose window is open, two closed.
const KIT_DISPLAY_LAYOUTS = [{ name: "logs", sub: "~/work/api", open: true }, { name: "db-console", sub: "~/work/api/db", open: false },
  { name: "release-watch", sub: "~/work/tasty", open: false }];

// macOS reads the app's alt binding token as Command (tasty docs/design/policies/key-mapping.md, binding tokens name key
// positions). A server render (no navigator) counts as not macOS.
const MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || "");
// The host platform the keycaps are drawn for (bindingKeycap): macOS, Windows or, otherwise, Linux. The Settings
// window (keyOs) and the palette (os) take the same value, so one binding reads the same keys on both.
const KEY_OS = MAC ? "macos" : typeof navigator !== "undefined" && /Win/.test(navigator.platform || navigator.userAgent || "") ? "windows" : "linux";
// The find key, as the app's default tasty preset binds it: ctrl+f and alt+f (crates/tasty-settings/src/keybindings/
// presets.rs, find). So Ctrl+F everywhere, Alt+F off macOS and Cmd+F on macOS, each with no other modifier: a binding
// matches only its exact modifiers, so Ctrl+Shift+F, Ctrl+Alt+F and, off macOS, Cmd+F are not find. With Ctrl, Alt or
// Cmd held the app looks the key up by its place, the US layout character of the physical key, and by the character it
// typed only when the place names no character (tasty crates/tasty-key-match shortcut_lookup_key,
// physical_key_to_logical; docs/design/policies/key-mapping.md). So the key is the one in F's place (code KeyF) on any
// layout: on Dvorak the key that types u, not the one that types f. Only a code the browser leaves out or names no
// character key falls back to the character.
const CHAR_CODE = /^(Key[A-Z]|Digit[0-9]|Minus|Equal|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Backquote|Comma|Period|Slash)$/;
function isFindKey(e) {
  return !e.shiftKey && bindingKey(e, "KeyF", "f");
}
// The palette key, as the app's default tasty preset binds it: ctrl+shift+p and alt+shift+p (presets.rs,
// toggle_command_palette). So Ctrl+Shift+P everywhere, Alt+Shift+P off macOS and Cmd+Shift+P on macOS, each with no
// other modifier, the key read by its place as for find.
function isPaletteKey(e) {
  return e.shiftKey && bindingKey(e, "KeyP", "p");
}
// Ctrl alone or the alt token alone (Alt off macOS, Cmd on macOS), Shift aside, on the key in code's place, or on ch
// when the place names no character key. A physical F13 to F24 is that function key whatever character it reports, so
// it is never read as ch (tasty crates/tasty-key-match/src/lib.rs:420 shortcut_lookup_key, :434
// physical_function_key); a code the browser leaves out still falls back to the character.
const HIGH_F_CODE = /^F(1[3-9]|2[0-4])$/;
function bindingKey(e, code, ch) {
  const ctrl = e.ctrlKey && !e.altKey && !e.metaKey;
  const alt = MAC ? e.metaKey && !e.ctrlKey && !e.altKey : e.altKey && !e.ctrlKey && !e.metaKey;
  if (!ctrl && !alt) return false;
  if (HIGH_F_CODE.test(e.code || "")) return false;
  return CHAR_CODE.test(e.code || "") ? e.code === code : (e.key || "").toLowerCase() === ch;
}

const agentSession = {
  id: "s_01HX", label: "build · cargo", owner: "agent", activity: "idle",
  // plain-text mirror of `lines`, for the search bar
  plainLines: [
    "❯ cargo build --release",
    "   Compiling tasty-themes v0.7.0",
    "   Compiling tasty-type-appearance v0.7.0",
    "   Compiling tasty-agent v0.7.0",
    "    Finished release [optimized] in 42.18s",
    "agent.task done id=t_build exit=0",
  ],
  lines: [
    <><span style={{ color: C.mauve }}>❯</span> cargo build --release</>,
    <span style={{ color: C.dim }}>   Compiling tasty-themes v0.7.0</span>,
    <span style={{ color: C.dim }}>   Compiling tasty-type-appearance v0.7.0</span>,
    <span style={{ color: C.dim }}>   Compiling tasty-agent v0.7.0</span>,
    <><span style={{ color: C.green }}>    Finished</span> <span style={{ color: C.yellow }}>release</span> [optimized] in 42.18s</>,
    <><span style={{ color: C.blue }}>agent.task</span> <span style={{ color: C.green }}>done</span> id=t_build exit=0</>,
  ],
};

const userSession = {
  id: "s_02JK", label: "zsh · ~/tasty", owner: "user", activity: "running",
  // plain-text mirror of `lines` — what the search bar (Ctrl+F) matches against
  plainLines: [
    "~/tasty main via \u{1F980} v1.84",
    "❯ tasty surface list --json | jq '.[].kind'",
    '"terminal"',
    '"markdown"',
    '"terminal"',
    "~/tasty main via \u{1F980} v1.84",
    "❯ tasty agent wait --id t_build",
    "blocking until child claude is idle…",
  ],
  lines: [
    <Prompt branch="main" />,
    <><span style={{ color: C.mauve }}>❯</span> tasty surface list --json | jq '.[].kind'</>,
    <span style={{ color: C.green }}>"terminal"</span>,
    <span style={{ color: C.green }}>"markdown"</span>,
    <span style={{ color: C.green }}>"terminal"</span>,
    <Prompt branch="main" />,
    <><span style={{ color: C.mauve }}>❯</span> tasty agent wait --id t_build</>,
    <span style={{ color: C.dim }}>blocking until child claude is idle…</span>,
  ],
};

// t3 — a MIXED split: your terminal on the left, the doc you're following on the right.
const scratchSession = {
  id: "s_04SC", label: "zsh · ~/tasty/notes", owner: "user", activity: "idle",
  plainLines: [
    "~/tasty main via \u{1F980} v1.84",
    "❯ tasty surface open --kind markdown notes/split-layout.md --right",
    "opened s_05MD in pane 2",
  ],
  lines: [
    <Prompt branch="main" />,
    <><span style={{ color: C.mauve }}>❯</span> tasty surface open --kind markdown notes/split-layout.md --right</>,
    <span style={{ color: C.dim }}>opened s_05MD in pane 2</span>,
  ],
};

// The surfaces a tab of each kind draws, left to right, and the one key focus lands in when the tab is new. A terminal
// tab draws the agent's build beside the user's shell, the split tab its shell beside the doc it follows, the markdown
// tab one doc. sid is the surface id the status bar reports; find says the surface has a terminal to search (the app's
// find runs on a terminal or an explorer and on no other kind, surface_actions.rs find_on).
const SURFACES = {
  terminal: [{ key: "agent", sid: "s_01HX", find: true }, { key: "user", sid: "s_02JK", find: true }],
  split: [{ key: "term", sid: "s_04SC", find: true }, { key: "doc", sid: "s_05MD", find: false }],
  markdown: [{ key: "doc", sid: "s_03MD", find: false }],
};
const FIRST_FOCUS = { terminal: "user", split: "term", markdown: "doc" };
const surfacesOf = (t) => SURFACES[t?.kind] || SURFACES.terminal;

// What can hold the focus, and the controls Tab stops at inside root (a gallery frame's inert part and a hidden control
// are left out).
const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";
function tabStops(root) {
  return Array.from(root.querySelectorAll(FOCUSABLE)).filter((el) =>
    el.tabIndex >= 0 && !el.disabled && !el.closest("[inert]") && el.getClientRects().length > 0);
}
// Focus el without scrolling and report whether it took the focus: an element gone from the page, inert or the body
// takes none.
function focusIf(el) {
  if (!(el instanceof HTMLElement) || el === document.body || !el.isConnected || el.closest("[inert]")) return false;
  el.focus({ preventScroll: true });
  return document.activeElement === el;
}

function App() {
  const [theme, setTheme] = React.useState("mocha");
  const [overlay, setOverlay] = React.useState(null);
  const [toolsAnchor, setToolsAnchor] = React.useState(null); // DOMRect of the sidebar Tools button
  const [search, setSearch] = React.useState(null);  // where the search bar is open: { tab, surf } (a tab id and a surface key), or null
  // The surface in each tab that holds key focus while no popup holds it, by tab id: the one pressed or focused last
  // (RULES.md section 4, Key focus, not selection; When the popup lets go: a click into a surface gives it key focus,
  // and a popup that stays open, such as the notifications popup, lets go of the keys to it). A tab not in it starts on
  // FIRST_FOCUS for its kind.
  const [picked, setPicked] = React.useState({});
  const [activeWs, setActiveWs] = React.useState("prod");
  const [activeTab, setActiveTab] = React.useState("t1");
  const [toast, setToast] = React.useState(null);
  const [removedAttention, setRemovedAttention] = React.useState([]); // reserved-id folders removed from Plugins › Attention
  const notifs = useNotifications();
  const [notifAnchor, setNotifAnchor] = React.useState(null); // DOMRect of the LNB notification summary
  // Whether the open notifications popup holds key focus. It takes the keys when it opens and gives them up to a press
  // outside it while it stays open, as the app's notifications popup does (outside click Unfocus, not covering).
  const [notifKeys, setNotifKeys] = React.useState(false);
  // Whether the DOM focus sits on a shell control outside the pane and outside every popup: a sidebar button, the
  // status bar's theme toggle or palette chip. The keys are where the focus is, so then no surface holds them: every
  // surface paints unfocused, no terminal draws the cursor, and find opens nothing (RULES.md section 4, Popup focus,
  // One focus). The surface picked last in the tab (picked) stays recorded, and takes the keys back when the focus
  // comes back to the pane (the focus rule below).
  const [shellFocus, setShellFocus] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [uiScale, setUiScale] = React.useState("md"); // sm | md | lg — chrome zoom
  // The settings the window saved last. Save writes the draft here and closes the window, as the app does; the next
  // open starts from these values. Cancel and close drop the draft and leave them as they were. No toast: the app shows none.
  const [savedSettings, setSavedSettings] = React.useState(undefined);
  // The Accounts window opens on the page viewed last in this run, the first row the first time.
  const [accountPage, setAccountPage] = React.useState("claude");
  React.useEffect(() => {
    document.documentElement.style.setProperty("--tasty-ui-scale", `var(--tasty-ui-scale-${uiScale})`);
  }, [uiScale]);
  // Tab dots encode LIVE ACTIVITY (owner×activity → resolveStatus), not "unsaved":
  // t1 is an agent build that's running (green); t2 has a pending notification
  // (yellow label); t3 is idle (no dot). Tasty has no dirty/unsaved concept.
  const [tabs, setTabs] = React.useState([
    { id: "t1", title: "build · cargo", kind: "terminal", owner: "agent", activity: "running" },
    { id: "t2", title: "README.md", kind: "markdown", owner: "user", activity: "idle", notif: true },
    { id: "t3", title: "scratch", kind: "split", owner: "user", activity: "idle" },
  ]);
  const seq = React.useRef(4);

  React.useEffect(() => { document.documentElement.dataset.theme = theme === "latte" ? "latte" : ""; }, [theme]);

  // The popup that holds key focus, if any. One place has the keys (RULES.md section 4, Popup focus, One focus), and
  // the app picks it by the focus node, not by z order. Top down: a window or the palette (they cover the window, under
  // a scrim, and hold the keys while open), the Tools menu (it closes on a press outside, so it holds the keys while
  // open), then the notifications popup only while it holds them. The toast and the passive context menu take no keys
  // and are not here.
  const keyOwner = overlay !== null ? "window" : toolsAnchor !== null ? "tools"
    : notifAnchor !== null && notifKeys ? "notifications" : null;
  // While a popup holds the keys nothing under it is drawn with key focus (RULES.md section 4, Under a popup that holds
  // key focus): the strip on its unfocused ground, each surface on its unfocused bed, a terminal with no cursor. The
  // shell is drawn focused again in the render the popup lets go, by closing or, for the notifications popup, by a
  // press outside it that leaves it open (When the popup lets go). An open search bar stays open on its unfocused
  // terminal with its query (TerminalPane).
  const popupKeys = keyOwner !== null;
  // The pane holds the keys while no popup does and the focus is not on a shell control (shellFocus).
  const paneKeys = !popupKeys && !shellFocus;
  // The state the keys read, as the last render left it (the listeners below are bound once).
  const keysNow = React.useRef({ keyOwner, activeTab, shellFocus });
  keysNow.current = { keyOwner, activeTab, shellFocus };
  React.useEffect(() => {
    const h = (e) => {
      const owner = keysNow.current.keyOwner;
      // The palette is a Window shortcut (the app's key_level.rs, toggle_command_palette is Window). A window or the
      // palette covers the window, so the Window level is off the key path while it holds the keys and the key does
      // nothing there (key_path.rs, a covering popup's path starts above its scope). The Tools menu and the
      // notifications popup do not cover it, so the key runs from them and opens the palette, as from a surface. The
      // Tools menu closes first and then the palette opens: a palette the user opens replaces that menu (the kit is
      // the canon here, and the tasty app does the same for a palette the user opens, src/intent/popup.rs; one an
      // agent or the system opens leaves it open, and the kit has no such path). The landing's palette replaces its
      // Tools menu the same way. openPalette is that step, for
      // the key and the status bar chip; the Tools menu's own Command palette row closes the menu as it runs. The notifications popup stays open and gives up the keys. It takes them back only when the focus
      // comes back into it: the palette's close returns the focus to the control that had it at the key (the window
      // focus rule below), so a palette opened from inside the popup hands the keys back to it, and one opened from
      // elsewhere does not.
      if (isPaletteKey(e)) {
        e.preventDefault();
        if (owner === "window") return;
        openPalette();
      }
      // Find is a surface key: while a popup holds the keys the surface is not on the key path, so the key opens and
      // focuses nothing behind the popup, as the app filters a level that is not on the key path (key_level.rs, find
      // is Surface); the kit takes the key there so the browser's find does not open over the popup either. With no
      // popup it opens the bar on the surface that holds key focus when that surface has a terminal to search
      // (findTarget), and only then takes the key. On a surface with no find (a markdown document), with no tab, or
      // with the focus on a shell control outside the pane (shellFocus), the kit leaves the key alone and the
      // browser's own find runs, as the app's find handles no other kind and passes
      // the key on (surface_actions.rs find_on returns false), and as the landing does. The keys are the app's default
      // find binding (isFindKey).
      if (isFindKey(e)) {
        if (owner) { e.preventDefault(); return; }
        const target = keysNow.current.shellFocus ? null : findTarget();
        if (target) { e.preventDefault(); openFind(target); }
      }
      // Esc goes to the popup that holds the keys and closes it alone, as the app's focused popup takes Esc in its own
      // step: a popup open under it without the keys (the notifications popup under a window or a menu) stays. An Esc
      // a control inside the popup already handled (a menu or list in a window, marked by preventDefault) closes only
      // that control. A search bar under the popup stays open with its query; the bar takes its own Esc while it holds
      // the focus, and an Esc in the terminal leaves it open. Only an Esc with no modifier closes (isCloseEscape), the
      // test every child control in a window reads too, so Shift+Esc and the like close neither a child nor the window.
      if (isCloseEscape(e) && owner && !e.defaultPrevented) {
        if (owner === "window") setOverlay(null);
        else if (owner === "tools") setToolsAnchor(null);
        else setNotifAnchor(null);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);
  // The notifications popup takes the keys back from a press inside it or on its summary button (the sidebar's
  // carries data-notification-summary, so another dialog trigger is not taken for it), and gives them up to a
  // press anywhere else, which leaves it open (the app's outside click Unfocus). Focus that crosses its edge from the
  // keyboard moves the keys the same way: Tab into the popup gives it the keys, and focus that leaves it for the page
  // (Tab on past its last control, Shift+Tab back out) gives them up. So the beds, the cursor, Find and Esc read the
  // owner that holds the focus, whichever way the focus got there (RULES.md section 4, Popup focus, One focus).
  // A press on a control that keeps the focus where it is (the status bar's chip and theme toggle, data-keeps-focus)
  // moves no focus, so it moves no keys either: the popup that holds the focus keeps them.
  // One owner, set by the latest of a focus move (focusin) and a finished press (pointerup, any button). A press counts
  // only if it began while the popup was open: one that began before (a press held while Space opened the popup) moves
  // nothing when it ends. A press that began in the popup keeps the keys in the popup wherever it ends, as the app gives
  // the popup the focus on the press. A press that began outside it moves the keys only if nothing set the owner while
  // it was held (each press keeps the count of owner settings it began with) and it ends where it began (the popup, a
  // surface by its key, or the rest of the shell, read at the release point): a drag out of where it began moves
  // nothing. A press the browser cancels (a touch that turns into a scroll ends in pointercancel) moves nothing, as on
  // a surface (the surface rule below; RULES.md section 4, Key focus, not selection; One focus).
  const notifRef = React.useRef(null);
  React.useEffect(() => {
    if (notifAnchor === null) return undefined;
    const inNotif = (t) => t instanceof Element && (notifRef.current?.contains(t) || !!t.closest("[data-notification-summary]"));
    // Where a target belongs: the popup, a surface by its key, or the rest of the shell.
    const region = (t) => (!(t instanceof Element) ? null : inNotif(t) ? "notifications"
      : t.closest("[data-kit-surface]")?.getAttribute("data-kit-surface") ?? "shell");
    let settings = 0; // owner settings so far; a press keeps the count it began with
    const place = (t) => { settings++; setNotifKeys(inNotif(t)); };
    const presses = new Map();
    const down = (e) => { presses.set(e.pointerId, { target: e.target, at: settings }); };
    const cancel = (e) => { presses.delete(e.pointerId); };
    const up = (e) => {
      const p = presses.get(e.pointerId);
      presses.delete(e.pointerId);
      if (!p) return;
      if (inNotif(p.target)) { place(p.target); return; }
      if (p.at !== settings || region(p.target) !== region(document.elementFromPoint(e.clientX, e.clientY))) return;
      if (p.target instanceof Element && p.target.closest("[data-keeps-focus]")) return;
      place(p.target);
    };
    const focus = (e) => place(e.target);
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("pointercancel", cancel, true);
    document.addEventListener("pointerup", up, true);
    document.addEventListener("focusin", focus, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("pointercancel", cancel, true);
      document.removeEventListener("pointerup", up, true);
      document.removeEventListener("focusin", focus, true);
    };
  }, [notifAnchor]);

  // Workspace = title (name) + optional subtitle + optional description.
  // All four field combinations shown here on purpose (see chrome.jsx WorkspaceRow).
  const workspaces = [
    // title only
    { id: "prod", name: "agents-prod", status: "running", running: 2, notif: 0 },
    // title + subtitle — MIRROR of a remote instance (sky glyph + subtitle shows origin), idle dot
    { id: "infra", name: "infra", subtitle: "mirror → prod-web", status: "idle", notif: 0,
      mirror: true, mirrorTarget: "prod-web" },
    // title + description
    { id: "api", name: "api-gateway", description: "deploy to staging on every push to main",
      status: "agent", notif: 2, attached: true },
    // title + subtitle + description — MIRROR + running dot + notif (all three axes at once)
    { id: "data", name: "data-pipeline", subtitle: "mirror → host",
      description: "nightly ETL across the warehouse, last run 18m ago", status: "running", running: 3, notif: 1,
      mirror: true, mirrorTarget: "host" },
    // title only
    { id: "scratch", name: "scratch", status: "idle", notif: 0 },
  ];

  // Workspace categories (sidebar folders) — the reserved `normal` category is
  // always first (label = "Workspaces"), then user categories in list order.
  // `Archived` is intentionally empty + collapsed to show those states. In the
  // product this whole grouping is gated on Settings › General › Workspace
  // categories (folders) (default off → flat single "Workspaces" list).
  const wsById = (id) => workspaces.find((w) => w.id === id);
  const categories = [
    { id: "normal", reserved: true, collapsed: false, workspaces: [wsById("prod"), wsById("scratch")] },
    { id: "services", name: "Services", collapsed: false, workspaces: [wsById("infra"), wsById("api"), wsById("data")] },
    { id: "archived", name: "Archived", collapsed: true, workspaces: [] },
  ];

  // The palette as the user opens it (its key, the status bar chip, the Tools menu's Command palette row): the Tools
  // menu closes first, and the notifications popup gives up the keys (the key handler above).
  function openPalette() { setToolsAnchor(null); setNotifKeys(false); setOverlay("palette"); }
  // The Tools menu holds the keys while open, so the focus that leaves it for another control (Tab or Shift+Tab out
  // of the menu onto a sidebar button) closes it: a menu never stays open over a control that takes the keys behind
  // it, and that control's Enter acts with no menu left on screen. The focus going into a window (the palette from a
  // Tools row) closes it too.
  const menuOpen = toolsAnchor !== null;
  React.useEffect(() => {
    if (!menuOpen) return undefined;
    const away = (e) => {
      const t = e.target;
      if (!(t instanceof Element) || t.closest('[role="menu"]')) return;
      setToolsAnchor(null);
    };
    document.addEventListener("focusin", away, true);
    return () => document.removeEventListener("focusin", away, true);
  }, [menuOpen]);
  const flash = (msg) => { setToast(msg); clearTimeout(flash._t); flash._t = setTimeout(() => setToast(null), 1800); };

  const newTab = () => {
    const id = "t" + seq.current++;
    setTabs((t) => [...t, { id, title: "terminal " + (seq.current - 1), kind: "terminal", owner: "user", activity: "idle" }]);
    setActiveTab(id);
  };
  // A closed tab's record of the surface that held key focus goes with it (picked).
  const closeTab = (id) => {
    setTabs((t) => {
      const next = t.filter((x) => x.id !== id);
      if (id === activeTab && next.length) setActiveTab(next[0].id);
      return next;
    });
    setPicked((p) => {
      if (!(id in p)) return p;
      const { [id]: _gone, ...rest } = p;
      return rest;
    });
  };
  // Opens the search bar on the surface that holds key focus, as the app's find runs on that surface
  // (surface_actions.rs find_on): a terminal gets its bar; a markdown surface has no terminal and nothing opens.
  // The shortcut and the palette's Find both call this. A bar already open on that surface stays as it is, query and
  // options included, and its field takes the focus, as the app's open_or_focus focuses an open bar (search_bar.rs):
  // findAsk counts the asks and the effect below focuses the field once nothing holds the keys over the pane.
  const tabsNow = React.useRef(tabs);
  tabsNow.current = tabs;
  const pickedNow = React.useRef(picked);
  pickedNow.current = picked;
  const [findAsk, setFindAsk] = React.useState(0);
  // The surface find runs on: the active tab's surface recorded as holding key focus, when it has a terminal to
  // search. Read from the refs, so the key listener bound once sees the last render. The find key pressed on a shell
  // control does not ask this (the key handler checks shellFocus first): no surface holds that key. The palette's Find
  // does ask it, whatever had the focus when the palette opened, as the app's palette runs a command on the surface
  // the palette was opened over (tasty src/adapters/ui/popup/command_palette.rs:470).
  const findTarget = () => {
    const t = tabsNow.current.find((x) => x.id === keysNow.current.activeTab);
    if (!t) return null;
    const key = pickedNow.current[t.id] || FIRST_FOCUS[t.kind];
    const s = surfacesOf(t).find((x) => x.key === key);
    return s && s.find ? { tab: t.id, surf: key } : null;
  };
  // The bar is one per window, as the app's: find on another surface moves it there and starts it empty, and find on
  // the surface that has it keeps it as it is (search_bar.rs open_or_focus_for).
  function openFind(target) {
    if (!target) return;
    setSearch((s) => (s && s.tab === target.tab && s.surf === target.surf ? s : target));
    setFindAsk((n) => n + 1);
  }
  const runCmd = (label) => {
    setOverlay(null);
    // Find on a terminal hands the keys to the bar, and the notifications popup keeps no keys. On a surface with no
    // terminal nothing opens and the keys go nowhere new: the palette closes alone, as after Esc.
    if (label === "Find") {
      const target = findTarget();
      if (target) { setNotifKeys(false); openFind(target); }
      return;
    }
    if (label.startsWith("Toggle Theme")) setTheme((t) => (t === "latte" ? "mocha" : "latte"));
    else if (label === "Settings") setOverlay("settings");
    else if (label === pst("tools_menu_item")) setOverlay("ports");
    else if (label === "New Terminal") newTab();
    else flash(label);
  };

  // Tools menu dispatch — mirrors tools_menu.rs: built-ins open their popup
  // (CenteredFocused); Presets opens a separate window; plugin tools fire events.
  // TOOLS_RUNNABLE names the rows runTool answers; the kit has no Setup, Tutorial, Workflows, child graph or file picker
  // window here, so those rows draw disabled (ToolsMenu hostRuns). Display windows… (in the Display windows submenu) opens the
  // Display windows popup; New display window draws disabled, since the kit draws one window. Screenshot
  // queue… draws disabled too: the kit keeps no screenshot queue. The sample network is held here, so a configuration started in
  // the Network window goes on when it closes.
  const [network, dispatchNetwork] = useSampleNetwork();
  const runTool = (id) => {
    setToolsAnchor(null);
    if (id === "palette") openPalette();
    else if (id === "ports") setOverlay("ports");
    else if (id === "remote") setOverlay("remote");
    else if (id === "network") setOverlay("network");
    else if (id === "skills") setOverlay("skills");
    else if (id === "presets") flash("Layout Presets");
    else if (id === "clipboard") flash("Clipboard History");
    else if (id === "git") flash("git-helper: open panel");
    else if (id === "display_windows") setOverlay("display_windows");
  };

  const tab = tabs.find((t) => t.id === activeTab);
  // The active tab as it is in the list: undefined once it is closed. Closing the last tab leaves activeTab on the id
  // it had (closeTab picks no next tab), so the bar is read against the tab that is there, not against that id.
  const tabId = tab?.id;

  // Search belongs to the surface it was opened on. The bar is drawn only while the tab that opened it is the active
  // one and is still open, so a tab change or New tab never draws it on the new tab, not even for one render (its field
  // would take the focus and leave it on the page body as the bar went), and closing the tab that holds it, the last
  // tab included, leaves no bar with no surface under it. The record is dropped once the tab has changed or closed.
  const searchOn = (key) => search !== null && search.tab === tabId && search.surf === key;
  React.useEffect(() => { setSearch((s) => (s && s.tab === tabId ? s : null)); }, [tabId]);

  // The surface of the active tab that holds key focus while no popup holds it, and the boxes the tab's surfaces sit
  // in, by key. Each box takes the focus without being a Tab stop, so a press anywhere in the surface lands key focus
  // there and not on the page body. The focus moving into a surface, a field or control in its own chrome included
  // (the bar, the markdown address band), or a finished tap or click on it, makes it the one that holds key focus: it
  // paints focused, its terminal draws the cursor, find opens its bar there, and the status bar names it. That holds
  // while a popup that does not cover the window stays open: the notifications popup lets go of the keys to the surface
  // pressed, not to the one that had them before (RULES.md section 4, When the popup lets go). A press the browser
  // cancels (a touch that turns into a scroll ends in pointercancel) moves no focus and fires no click, so it changes
  // nothing. A click records its surface only while the focus is in that surface's box: a Tab pressed between the
  // press and the release has already moved the focus, and the record follows the focus (RULES.md section 4, Key
  // focus, not selection). The box draws no ring: the surface shows focus with its bed, as the app's does.
  const surfaces = surfacesOf(tab);
  const focusKey = (tab && picked[tab.id]) || FIRST_FOCUS[tab?.kind] || "user";
  const surfRefs = React.useRef({});
  const pick = (key) => {
    if (!tab) return;
    setPicked((p) => (p[tab.id] === key ? p : { ...p, [tab.id]: key }));
  };
  const surfaceBox = (key, el) => (
    <div key={key} ref={(n) => { surfRefs.current[key] = n; }} data-kit-surface={key} data-kit-focused={String(paneKeys && focusKey === key)}
      tabIndex={-1} onFocus={() => pick(key)} onClick={(e) => { if (e.currentTarget.contains(document.activeElement)) pick(key); }}
      style={{ flex: 1, minWidth: 0, display: "flex", outline: "none" }}>{el}</div>
  );
  const keysOn = (key) => paneKeys && focusKey === key;
  // Every close of the bar (Esc or × inside it) gives key focus to the terminal it searched, as the app's
  // surface-scope popup lets go (RULES.md section 4, When the popup lets go), and the user's decision for the bar: it
  // belongs to its surface, so closing it hands the keys to that surface. The box holding the bar takes the focus, so
  // it does not fall to the page body.
  const closeSearch = () => {
    const at = search && surfRefs.current[search.surf];
    setSearch(null);
    if (at) at.focus({ preventScroll: true });
  };
  // Runs after the palette's close in the same commit (an effect cleanup runs before any effect), so the field keeps
  // the focus the close would hand back to its opener.
  React.useEffect(() => {
    if (!findAsk || keyOwner || !search || search.tab !== tabId) return;
    surfRefs.current[search.surf]?.querySelector('[role="search"] input')?.focus({ preventScroll: true });
  }, [findAsk]);
  const terminal = (key, session) => surfaceBox(key, <TerminalPane session={session} focused={keysOn(key)}
    searchOpen={searchOn(key)} onSearchClose={closeSearch} />);

  // Windows (Settings, Plugins, Accounts, Ports, Remote connections, the palette) cover the whole window under a scrim
  // and hold the keys while open (RULES.md section 4, Popup focus, Window scope keeps its border; Under a popup that
  // holds key focus). The DOM focus goes with them, so the first Tab never lands behind the scrim:
  // - Open: the window takes the focus on its first control, unless a control in it already took it (the palette's
  //   field), and so does each window opened from another (the palette to Settings, Plugins to Settings).
  // - While open: the shell behind the scrim is inert, and Tab and Shift+Tab wrap at the window's ends. A control in
  //   the window that already took the key (the ports Columns chooser) keeps it. The wrap holds the window's keys, not
  //   the page's around the shell, by the rule of a popup inside Settings (settings_share_parts.jsx, useHeldKeys): a Tab from a page
  //   control outside the windows is the page's, and a Tab from the page body is the window's only while the last
  //   pointer press or focus was in the windows' layer.
  // - Close: the focus goes back to the control that had the focus when the window opened, if that control
  //   is still on the page (the Settings, Plugins or Accounts button, a surface, a control in the notifications popup). A control
  //   that went with the window (a Tools row) leaves the focus to the surface that holds key focus, so it never falls to
  //   the page body under a shell drawn focused (When the popup lets go: a popup that closes gives key focus back to the
  //   selected surface). So does a window that changed the active tab (the palette's New Terminal): the control that
  //   had the focus belongs to the tab left behind, and a surface box of the same key is the same element in the new
  //   tab, so the focus goes to the surface the new tab starts on. A bar that Find opens takes the focus after this (the
  //   findAsk effect runs after the close).
  // The landing's overlay layer does the same (src/components/AppShell.jsx OverlayLayer).
  const rootRef = React.useRef(null);
  const layerRef = React.useRef(null);
  const lastFocus = React.useRef(null);
  const focusKeyNow = React.useRef(focusKey);
  focusKeyNow.current = focusKey;
  // The strip's + (New tab) gives key focus to the new tab's surface, as the palette's New Terminal does when its
  // window closes: the + would otherwise keep the DOM focus while the new terminal draws the cursor and Find opens its
  // bar, so the keys would read one place and the focus sit in another (RULES.md section 4, Key focus, not selection).
  // The real focus moves into the surface the new tab starts on, so the cursor, the bed and Find all follow the focus.
  const newTabFocus = React.useRef(false);
  const newTabFromStrip = () => { newTabFocus.current = true; newTab(); };
  React.useEffect(() => {
    if (!newTabFocus.current) return;
    newTabFocus.current = false;
    surfRefs.current[focusKeyNow.current]?.focus({ preventScroll: true });
  }, [activeTab]);
  // shellFocus follows the DOM focus. A surface box (its chrome included) or the pane's tab strip is the pane, and so is
  // the page body (a press on nothing that takes focus, a control that went away): the surface picked last holds the
  // keys again. A popup (a window, the notifications popup, a menu) leaves it as it was, as keyOwner speaks while one
  // is open. Any other control on the page is the shell. The focus leaving the browser window moves nothing here.
  const placeShell = React.useCallback((el) => {
    if (!(el instanceof Element) || el === document.body || !el.isConnected) { setShellFocus(false); return; }
    if (el.closest("[data-kit-surface], [data-tab-strip]")) { setShellFocus(false); return; }
    if (layerRef.current?.contains(el) || notifRef.current?.contains(el) || el.closest('[role="menu"]')) return;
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
  // pane, as When the popup lets go reads.
  React.useEffect(() => { if (keyOwner === null) placeShell(document.activeElement); }, [keyOwner]);
  React.useEffect(() => {
    // The shell control that has the focus, as the focus itself moves: a key, a finished press and a window's close
    // all move it, and a press the browser cancels (a touch that turns into a scroll) moves nothing, so it never names
    // the control a window goes back to. A window's own controls are not recorded. Focus that falls to the page body
    // names none, and the close then gives the focus to the surface that holds key focus.
    let t = 0;
    const note = (e) => {
      const el = e.target;
      if (!(el instanceof Element) || layerRef.current?.contains(el)) return;
      lastFocus.current = el;
    };
    const lost = (e) => {
      if (e.relatedTarget) return;
      clearTimeout(t);
      t = setTimeout(() => { if (document.hasFocus() && document.activeElement === document.body) lastFocus.current = null; }, 0);
    };
    document.addEventListener("focusin", note, true);
    document.addEventListener("focusout", lost, true);
    return () => {
      clearTimeout(t);
      document.removeEventListener("focusin", note, true);
      document.removeEventListener("focusout", lost, true);
    };
  }, []);
  const windowOpen = overlay !== null;
  React.useEffect(() => {
    if (!windowOpen) return undefined;
    const root = rootRef.current;
    const layer = layerRef.current;
    if (!root || !layer) return undefined;
    const opener = lastFocus.current;
    const openerTab = keysNow.current.activeTab;
    const made = [];
    for (const el of root.children) {
      if (el === layer || el.inert) continue;
      el.inert = true;
      made.push(el);
    }
    let lastIn = true; // the window opens with the focus going into it
    const mark = (e) => { lastIn = e.target instanceof Node && layer.contains(e.target); };
    const ours = (t) => (t instanceof Node && t !== document.body && t !== document.documentElement ? layer.contains(t) : lastIn);
    const wrap = (e) => {
      if (e.key !== "Tab" || e.defaultPrevented || !ours(e.target)) return;
      const stops = tabStops(layer);
      if (stops.length === 0) { e.preventDefault(); return; }
      const first = stops[0];
      const last = stops[stops.length - 1];
      const at = document.activeElement;
      const inside = layer.contains(at);
      if (e.shiftKey && (at === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (at === last || !inside)) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", wrap);
    window.addEventListener("pointerdown", mark, true);
    window.addEventListener("focusin", mark, true);
    return () => {
      window.removeEventListener("keydown", wrap);
      window.removeEventListener("pointerdown", mark, true);
      window.removeEventListener("focusin", mark, true);
      for (const el of made) el.inert = false;
      const at = document.activeElement;
      if (at instanceof HTMLElement && at !== document.body && at.isConnected && !layer.contains(at)) return;
      if (keysNow.current.activeTab !== openerTab || !focusIf(opener)) focusIf(surfRefs.current[focusKeyNow.current]);
    };
  }, [windowOpen]);
  React.useEffect(() => {
    const layer = layerRef.current;
    if (overlay === null || !layer || layer.contains(document.activeElement)) return;
    tabStops(layer)[0]?.focus({ preventScroll: true });
  }, [overlay]);

  return (
    <div ref={rootRef} style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column",
      background: "var(--tasty-bg-app)", overflow: "hidden" }}>
      <TitleBar workspace={workspaces.find((w) => w.id === activeWs)?.name || "tasty"} />
      <div style={{ flex: 1, display: "flex", minHeight: 0 }}>
        <Sidebar workspaces={workspaces} activeWs={activeWs} onWs={setActiveWs}
          categories={categories} workspacesHeading="Workspaces"
          collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(true)}
          pluginAlert={(pluginAttentionCount - removedAttention.length) || 0}
          onSettings={() => setOverlay("settings")} onPlugins={() => setOverlay("plugins")} onAccounts={() => setOverlay("accounts")}
          onTools={(rect) => setToolsAnchor((a) => (a ? null : rect))}
          notifications={{ counts: notifs.counts, latest: notifs.latest, open: !!notifAnchor }}
          onNotifications={(rect) => { setNotifKeys(true); setNotifAnchor((a) => (a ? null : rect)); }} />
        {/* The work area. It is positioned so the bar reopen button sits on its edge: while the sidebar is collapsed
            the bar is gone and only that tab stays, at the height of the Collapse button it answers. */}
        <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          {sidebarCollapsed && <BarReopenButton side="left" at="var(--tasty-space-md)" onClick={() => setSidebarCollapsed(false)} />}
          <TabStrip tabs={tabs} active={activeTab} onSelect={setActiveTab} onClose={closeTab} onNew={newTabFromStrip} focused={paneKeys}
            onPane={() => focusIf(surfRefs.current[focusKey])} onPaneMenu={() => flash("Pane menu")} />
          <div style={{ flex: 1, display: "flex", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-xs)", minHeight: 0,
            background: "var(--tasty-bg-panel)" }}>
            {tab && tab.kind === "markdown" ? (
              surfaceBox("doc", <MarkdownSurface focused={keysOn("doc")} />)
            ) : tab && tab.kind === "split" ? (
              <>
                {terminal("term", scratchSession)}
                {surfaceBox("doc", <MarkdownSurface focused={keysOn("doc")} path="~/work/tasty/notes/split-layout.md">
                  <h1 style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-prose-h1)", margin: "0 0 var(--tasty-space-xs)" }}>Split layout</h1>
                  <p style={{ color: "var(--tasty-text-secondary)", fontSize: "var(--tasty-font-size-body)", margin: "0 0 var(--tasty-space-lg)" }}>
                    A pane group holds surfaces of different kinds. Terminal and markdown sit side by side
                    in one tab; only one of them has focus.</p>
                  <h2 style={{ fontSize: "var(--tasty-font-size-max)", margin: "0 0 var(--tasty-space-sm)", color: "var(--tasty-accent-primary-raised)" }}>Rules</h2>
                  <ul style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)", margin: 0, paddingLeft: "var(--tasty-space-lg)" }}>
                    <li>The status bar reports the focused surface, not the tab.</li>
                    <li>Search (Cmd+F) is scoped to the focused surface.</li>
                    <li>A focused terminal or document takes the focused bed, black or white by theme, and the others step back. Html and plugin surfaces show focus on an edge across the top.</li>
                  </ul>
                </MarkdownSurface>)}
              </>
            ) : (
              <>
                {terminal("agent", agentSession)}
                {terminal("user", userSession)}
              </>
            )}
          </div>
          <StatusBar surfaceId={(surfaces.find((x) => x.key === focusKey) || surfaces[0]).sid} theme={theme}
            onTheme={() => setTheme((t) => (t === "latte" ? "mocha" : "latte"))} onPalette={openPalette} paletteKeys="Ctrl+Shift+P" />
        </div>
      </div>

      {notifAnchor && (
        <div ref={notifRef} style={{ position: "absolute", left: notifAnchor.right + 4, bottom: Math.max(8, window.innerHeight - notifAnchor.bottom), zIndex: 50 }}>
          <NotificationsPopup items={notifs.items} expandedId={notifs.expandedId}
            onToggle={notifs.onToggle} onMarkRead={notifs.onMarkRead} onMarkAllRead={notifs.onMarkAllRead}
            onJump={(n) => { setNotifAnchor(null); flash("Jump → " + n.source); }} />
        </div>
      )}
      {/* hub: the kit app stands for a Tasty with a hub address, so its menu has the Skills… row */}
      {toolsAnchor && <ToolsMenu anchor={toolsAnchor} hostRuns={TOOLS_RUNNABLE} hub
        onClose={() => setToolsAnchor(null)} onAction={runTool} />}
      <div ref={layerRef} data-kit-windows="" style={{ display: "contents" }}>
      {/* The palette reads the keybindings Settings saved last, so a binding saved there
          shows on its row, as the app's palette reads the current settings. */}
      {overlay === "palette" && <CommandPalette onClose={() => setOverlay(null)} onRun={runCmd} mac={MAC} os={KEY_OS}
        bindings={savedSettings?.["keybindings.bindings"] ?? null} />}
      {/* The window takes the macOS form on macOS and keeps its default form elsewhere. Its keycaps are drawn for the
          host platform (KEY_OS), as the palette's are, so both show one platform's keys. */}
      {overlay === "settings" && <SettingsWindow os={MAC ? "macos" : undefined} keyOs={KEY_OS} theme={theme} onTheme={setTheme}
        uiScale={uiScale} onUiScale={setUiScale} onClose={() => setOverlay(null)}
        saved={savedSettings} onKeep={setSavedSettings} onSave={(values) => { setSavedSettings(values); setOverlay(null); }} />}
      {overlay === "ports" && <PortsWindow onClose={() => setOverlay(null)} onFlash={flash} />}
      {overlay === "remote" && <RemoteTool onClose={() => setOverlay(null)} onFlash={flash} />}
      {overlay === "network" && <NetworkWindow network={network} onClose={() => setOverlay(null)} onConfigure={() => dispatchNetwork({ type: "configure" })} onCopy={(id) => navigator.clipboard?.writeText(id).then(() => flash("Copied"), () => {})} />}
      {/* Skills on Tasty Hub. Its hub, browser and agent sessions are simulated in the window: nothing leaves the page. */}
      {overlay === "skills" && <SkillsWindow onClose={() => setOverlay(null)} />}
      {overlay === "display_windows" && <Scrim onClose={() => setOverlay(null)}><DisplayWindowsList layouts={KIT_DISPLAY_LAYOUTS} onClose={() => setOverlay(null)} /></Scrim>}
      {overlay === "accounts" && <AccountsWindow providers={ACCOUNT_PROVIDERS} selectedId={accountPage} onSelect={setAccountPage} onClose={() => setOverlay(null)}>
        <AccountsPage key={accountPage} product={accountPage} />
      </AccountsWindow>}
      {overlay === "plugins" && <PluginsWindow onClose={() => setOverlay(null)} onFlash={flash}
        onConfigure={() => setOverlay("settings")}
        removedAttention={removedAttention} onRemoveAttention={(id) => setRemovedAttention((r) => r.includes(id) ? r : [...r, id])} />}
      </div>

      {toast && (
        <div style={{ position: "absolute", bottom: "var(--tasty-toast-stack-offset-bottom)", left: "50%", transform: "translateX(-50%)", zIndex: 60 }}>
          {React.createElement(Toast, { variant: "info" }, toast)}
        </div>
      )}
    </div>
  );
}

export { App };
