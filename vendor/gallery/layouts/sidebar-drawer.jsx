import React from "react";
import { Spec, Stage, Meta, Views, View, Note, Do, Dont } from "../parts/specimen.jsx";
import { mirrorPseudoStates } from "../parts/state-grid.jsx";
import { TitleBar, Sidebar, showInScroll, focusRingPad } from "../../ui_kits/terminal/chrome.jsx";
import { SidebarDrawer, SidebarDrawerToggle } from "../../ui_kits/terminal/sidebar_drawer.jsx";
import { TabStrip, TerminalPane, MarkdownSurface, StatusBar, C } from "../../ui_kits/terminal/work.jsx";
import { ToolsMenu } from "../../ui_kits/terminal/overlays/tools_menu.jsx";
import { isCloseEscape } from "../../ui_kits/terminal/overlays/shared.jsx";

// Layouts › Sidebar & rail: the landing page's sidebar drawer at 700px and below. Site only: the app keeps the full
// sidebar or the rail at every window width. The window is the landing picture as the site lays it out at that
// width: the agent pane hidden (1000 and below), the status bar shown, the sidebar replaced by the toggle and the
// drawer. The landing opens on its mixed tab (terminal + docs), a terminal over a document, 620 tall; its other tabs
// draw one pane, 400 tall. Frame widths are the picture's width at each viewport (the page leaves 25px each side);
// frame heights are the window inside its 1px border, as on the page.

const WORKSPACES = [
  { id: "prod", name: "agents-prod", status: "running", notif: 0 },
  { id: "infra", name: "infra", subtitle: "mirror → prod-web", status: "idle", notif: 0, mirror: true, mirrorTarget: "prod-web" },
  { id: "api", name: "api-gateway", description: "deploy to staging on every push to main", status: "agent", notif: 2, attached: true },
  { id: "scratch", name: "scratch", status: "idle", notif: 0 },
];
// The landing's tabs; t3 is the one it opens on.
const TABS = [
  { id: "t1", title: "claude · release", kind: "terminal", owner: "agent", activity: "running", attached: true },
  { id: "t2", title: "README.md", kind: "markdown", owner: "user", activity: "idle", notif: true },
  { id: "t3", title: "terminal + docs", kind: "split", owner: "user", activity: "idle" },
];
const MIXED = "tasty split --level surface --surface 4 --type markdown --file notes/split-layout.md";
const SESSIONS = {
  t1: { id: "s_02JK", lines: [
    <span style={{ color: C.dim }}>~/tasty main</span>,
    <><span style={{ color: C.mauve }}>❯</span> tasty list surfaces | jq '.[].type'</>,
    <span style={{ color: C.green }}>"Terminal"</span>,
    <span style={{ color: C.green }}>"Explorer"</span>,
  ] },
  // plainLines: what the search bar matches against (TerminalPane).
  t3: { id: "4", lines: [<span style={{ color: C.dim }}>~/work/tasty</span>, <><span style={{ color: C.mauve }}>❯</span> {MIXED}</>],
    plainLines: ["~/work/tasty", `❯ ${MIXED}`] },
};
const heightOf = (tab) => (tab === "t3" ? 620 : 400);
// The label the landing passes: landing.shellSidebar in the site dictionaries (Spec below has all four values).
const LABEL = "Sidebar";
// The Tools rows the landing runs (its ToolsMenu hostRuns); the others draw disabled.
const TOOLS_RUNS = ["palette", "ports", "remote", "presets", "clipboard", "git"];
const noop = () => {};
// The page theme, read after mount (the server markup draws Mocha), so the status bar names the theme it is drawn in.
function usePageTheme() {
  const [theme, setTheme] = React.useState("mocha");
  React.useEffect(() => {
    const read = () => setTheme(document.documentElement.getAttribute("data-theme") === "latte" ? "latte" : "mocha");
    read();
    const o = new MutationObserver(read);
    o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => o.disconnect();
  }, []);
  return theme;
}
const TABBABLE = "a[href], button, input, select, textarea, [tabindex]";
const stops = (root) => Array.from(root.querySelectorAll(TABBABLE)).filter((el) =>
  el.tabIndex >= 0 && !el.disabled && !el.closest("[inert]") && el.getClientRects().length > 0);
const toolsButtonIn = (root) => Array.from(root.querySelectorAll(".tasty-sidebar-drawer__panel button"))
  .find((b) => b.textContent.trim() === "Tools");
// A rect in box's coordinates, for the Tools menu, which the picture draws inside its body.
const rectIn = (el, box) => {
  const r = el.getBoundingClientRect(), b = box.getBoundingClientRect();
  return { top: r.top - b.top, bottom: r.bottom - b.top, left: r.left - b.left, right: r.right - b.left, width: r.width, height: r.height };
};
const roomOf = (box) => () => ({ top: 0, left: 0, right: box.current ? box.current.clientWidth : 0, bottom: box.current ? box.current.clientHeight : 0 });

// The landing's panes for a tab: the mixed tab stacks a terminal over a document (the site's column at 700 and
// below); the others draw one terminal (their agent pane is hidden at 1000 and below). search: the query of a search
// bar open on the terminal of the mixed tab, the one the landing opens on.
function Panes({ tab, focused, search }) {
  if (tab !== "t3") return <TerminalPane session={SESSIONS.t1} focused={focused} />;
  const pane = { flex: 1, minHeight: 0, minWidth: 0, display: "flex", overflowWrap: "anywhere" };
  return (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <div style={pane}><TerminalPane session={SESSIONS.t3} focused={focused} searchOpen={search != null} searchDefaultQuery={search} onSearchClose={noop} /></div>
      <div style={pane}>
        <MarkdownSurface path="~/work/tasty/notes/split-layout.md">
          <h2 style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-prose-h1)", margin: "0 0 var(--tasty-space-sm)" }}>Run it left, read it right</h2>
          <p style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>Keep a terminal and a document side by side in one tab. Run a command while keeping its instructions in view.</p>
        </MarkdownSurface>
      </div>
    </div>
  );
}

// One window picture, w × h inside its 1px border. open: the drawer state. While open, everything under the scrim but
// the toggle cell is inert and marked for the contrast check, and nothing under it holds key focus: the strip and the
// terminal draw unfocused, as under any popup that takes the keys. search: the query of a search bar open on the mixed
// tab's terminal (Panes); under the scrim it stays open and draws unfocused. children: drawn in the body, over the
// drawer (the Tools menu).
function NarrowWindow({ w, h, tab = "t1", open = false, onToggle = noop, onTab = noop, onWs = noop, onTools = noop, onAction = noop,
  panelId, activeWs = "prod", bodyRef, search, children }) {
  const under = open ? { "data-audit-exempt": "under-scrim", inert: "" } : {};
  const theme = usePageTheme();
  return (
    <div style={{ width: w, height: h, boxSizing: "content-box", flex: "none", display: "flex", flexDirection: "column", overflow: "hidden",
      background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
      <TitleBar workspace={WORKSPACES.find((x) => x.id === activeWs).name} />
      <div ref={bodyRef} style={{ flex: 1, minHeight: 0, position: "relative", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", flex: "none" }}>
          <SidebarDrawerToggle open={open} onToggle={onToggle} label={LABEL} controls={panelId} focused={!open} />
          <div {...under} style={{ flex: 1, minWidth: 0 }}>
            <TabStrip tabs={TABS} active={tab} onSelect={onTab} onClose={noop} onNew={noop} focused={!open} />
          </div>
        </div>
        <div {...under} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, minHeight: 0, display: "flex", padding: "var(--tasty-space-xs)", background: "var(--tasty-bg-panel)" }}>
            <Panes tab={tab} focused={!open} search={search} />
          </div>
          <StatusBar surfaceId={tab === "t3" ? "4" : "2"} theme={theme} paletteKeys="Ctrl+K" />
        </div>
        <SidebarDrawer open={open} id={panelId} label={LABEL}>
          <Sidebar workspaces={WORKSPACES} activeWs={activeWs} workspacesHeading="Workspaces" collapsible={false}
            onWs={onWs} onTools={onTools} onPlugins={() => onAction("Plugins")} onSettings={() => onAction("Settings")} />
        </SidebarDrawer>
        {children}
      </div>
    </div>
  );
}

// Shows the active row in the panel's scroll region, as the host does on every open.
function showActiveRow(root) {
  const box = root && root.querySelector(".tasty-sidebar-drawer__panel .tasty-scroll");
  const row = box && box.querySelector("[data-ws-active]");
  if (row) showInScroll(box, row);
}

// A pointer's buttons mask bit → the button number its events carry (32 → 5: a pen's eraser).
const BITS = [[1, 0], [2, 2], [4, 1], [8, 3], [16, 4], [32, 5]];

// The live picture at 390. It carries the whole contract (Spec below): on open the active row is shown and focus goes
// to the panel; Tab and Shift+Tab wrap over the toggle and the drawer; Esc, the toggle and every press that starts
// outside the panel and the toggle close it and return focus to the toggle; focus moving outside closes it and stays
// where it went; Tools opens the kit Tools menu over the drawer, which holds the keys
// until it closes. It opens on the landing's mixed tab (620 tall); pick another tab while closed for the 400 picture,
// where the rows scroll.
function LiveDrawer() {
  const [open, setOpen] = React.useState(false);
  const [ws, setWs] = React.useState("prod");
  const [tab, setTab] = React.useState("t3");
  const [menu, setMenu] = React.useState(null); // { anchor, opener }
  const [log, setLog] = React.useState("closed");
  const body = React.useRef(null);
  const menuNow = React.useRef(null);
  menuNow.current = menu;
  // Until when the click or auxclick a press outside makes at its release is swallowed. The swallow listens for as
  // long as the picture is mounted: the press that closes the drawer ends before its click, so a listener that left
  // with the open drawer would miss it. Where each press started is kept by the open drawer itself (starts, below) and
  // leaves with it: a press still held when the drawer closes another way (Esc) has no release to clear it, and the
  // next open must not take it for one of its own presses. Such a press stays the drawer's: its release closes nothing
  // and its click or auxclick is swallowed, as the app sends a release where its press went and never below a popup
  // that took the press and has since closed (tasty docs/architecture/input-layer.md, order 2, blocked_press_buttons).
  // A press that closes the drawer at its contextmenu, still held, is held through that close the same way. Each press
  // is its own: it is told by its pointer and button, so another pointer or button pressed or released in between
  // neither ends it nor takes its swallow.
  const swallowUntil = React.useRef(0);
  const openNow = React.useRef(false);
  openNow.current = open;
  // The buttons each pointer holds now (pointerId → buttons mask). A mouse chords its buttons on one pointer: a second
  // button's press or release comes as a pointermove that names it (its button).
  const held = React.useRef(new Map());
  // Presses that began while the drawer was open ("pointerId:button"), and those held through a close.
  const openPresses = React.useRef(new Set());
  const heldThrough = React.useRef(new Set());
  // Released presses held through a close whose click or auxclick is still to come: [{ id, kind, button, until }],
  // each tied to its own pointer, its kind (the event's pointerType) and button. A mouse makes the click of a release
  // in the dispatch of that release; its debt is dropped when a 0 ms timer set at the release runs (another input may
  // come before it), so a release that made no click (released over another element than the press's) leaves
  // nothing for long. A touch makes its mousedown and click after its release, in a later task; a pen makes its
  // mousedown at its press and its click in the dispatch of its release. Both debts wait, up to a second.
  const owed = React.useRef([]);
  // The latest touch released, by button (button → pointerId), a touch with nothing owed included: the mousedown a
  // touch makes after its release is told by it, so only that touch's own debt keeps its mousedown from moving focus.
  const lastTouch = React.useRef(new Map());
  // The press ("pointerId:button") a mouse or pen has just made (a pointerdown, or a button added by a pointermove), until a 0 ms timer set at it runs: the
  // mousedown that comes in its dispatch is that press's own, not one a held touch makes later.
  const pressNow = React.useRef(null);
  // The focus a press moves itself: { key, el }, the press and its mousedown's target, until that press's release or
  // cancel. Focus that lands on that target (or what holds it) waits for the press's end (focusIn, below).
  const pressFocus = React.useRef(null);
  // The releases ({ id, kind, button }) not yet past a 0 ms timer set at each: a mouse or pen makes the click or
  // auxclick of a release in the dispatch of that release, so one with no pointer id that comes then is told by this
  // and uses the release up. The timer is no task boundary: another input may come before it runs, so a touch's own
  // late click is told by its touch mark first (debtOf).
  const releasedNow = React.useRef([]);
  // What the open drawer does with a press's start, release and cancel ({ press, release, cancel }, each called with
  // the event, the pointer and the button), or null while it is closed.
  const drawerPress = React.useRef(null);
  React.useEffect(() => {
    // The debt a click or auxclick pays: one of its own pointer and button. One with no pointer id (a browser whose
    // click is not a PointerEvent) is told by what the browser marks and the releases around it: marked as a touch's,
    // it pays a touch debt of its button; else it is the latest release of its button not yet past its timer
    // (releasedNow; a touch's too unless the browser marks the click as no touch's), uses that release up and pays only
    // that release's debt; else, marked as no touch's, it pays a mouse or pen debt of its button; and with nothing to
    // tell it by, it pays the first debt of its button, so a press held through a close never clicks for want of a
    // pointer id. The side taken: with no touch mark, the latest release wins, so a touch's late click that comes after
    // a mouse or pen release of its button which made no click is that release's and passes.
    const debtOf = (e, t) => {
      const live = (o) => o.button === e.button && t <= o.until;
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
      const t = performance.now();
      const i = debtOf(e, t);
      // A press closed at its contextmenu (or held through a close) whose release the page never saw still owes the
      // click of its pointer and button: the first one is swallowed.
      const lost = typeof e.pointerId === "number" && `${e.pointerId}:${e.button}`;
      if (i >= 0) {
        // The release the debt was paid for is used up too.
        const [o] = owed.current.splice(i, 1);
        releasedNow.current = releasedNow.current.filter((r) => !(r.id === o.id && r.button === o.button));
      } else if (lost && heldThrough.current.delete(lost)) {
        // swallowed
      } else if (t <= swallowUntil.current) swallowUntil.current = 0;
      else return;
      e.preventDefault();
      e.stopPropagation();
    };
    // A touch makes its mousedown after pointerup: within the swallow, or while that touch (the latest touch released
    // with its button, lastTouch) owes the click of its button, it must not move focus off the toggle. A mouse's own
    // mousedown comes before its release, so it never meets a debt. A mousedown that a new mouse or pen press makes (in
    // the dispatch of the event that pressed it, pressNow) is that press's own: no touch debt takes it, and the focus it moves
    // waits for that press's end (pressFocus). One the browser marks as from no touch is left alone too.
    const mouse = (e) => {
      const t = performance.now();
      if (pressNow.current) pressFocus.current = { key: pressNow.current, el: e.target };
      const touch = pressNow.current || e.sourceCapabilities?.firesTouchEvents === false ? undefined : lastTouch.current.get(e.button);
      const touchOwes = touch !== undefined && owed.current.some((o) => o.id === touch && o.button === e.button && t <= o.until);
      if (t <= swallowUntil.current || touchOwes) e.preventDefault();
    };
    // A new press or a key never inherits an old swallow (a browser may make no click for a press whose target left).
    const fresh = () => { swallowUntil.current = 0; };
    // Presses and releases are read only from the events that name a button: a pointerdown presses its button, a
    // pointermove with a button (not -1) adds that button to a pointer already pressed or releases it, and a pointerup
    // releases its button. A pointerdown comes only from a pointer with no button held, so whatever an earlier press
    // of that pointer left (a release a browser menu took) is dropped then; debts of buttons it already released stay. A button that shows up in
    // the mask with no such event (a pointer first seen held, a move with button -1) makes no press; one that leaves it
    // with no such event (and every button at a pointercancel) is cancelled: it makes no click and owes nothing.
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
          if (openNow.current) openPresses.current.add(key);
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
            // A mouse makes its click in the dispatch of its release: its debt is dropped when this 0 ms timer runs. A
            // touch or pen debt ends at its deadline if its click never comes.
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
  const toggle = () => body.current && body.current.querySelector(".tasty-sidebar-drawer-toggle button");
  const panel = () => body.current && body.current.querySelector(".tasty-sidebar-drawer__panel");
  const close = (why, note = "focus back on the toggle", refocus = true) => {
    setMenu(null);
    setOpen(false);
    setLog(`closed by ${why} · ${note}`);
    if (refocus) toggle()?.focus({ preventScroll: true });
  };
  const closeMenu = () => {
    if (!menuNow.current) return;
    const opener = menuNow.current.opener;
    setMenu(null);
    setLog("open · Tools menu closed · focus back on Tools");
    opener?.focus({ preventScroll: true });
  };
  React.useEffect(() => {
    if (!open) return;
    // Every open shows the active row (the region keeps its scroll while closed), then focus goes to the panel
    // itself, which is no Tab stop: the next Tab reaches its first control.
    showActiveRow(body.current);
    panel()?.focus({ preventScroll: true });
  }, [open]);
  React.useEffect(() => {
    if (!open) return undefined;
    const key = (e) => {
      if (menuNow.current) return; // the Tools menu holds the keys, Esc included, until it closes
      // This drawer follows the kit's shared close test (isCloseEscape): only an Esc with no modifier closes it, as the
      // app's modifiers must match exactly (tasty docs/design/policies/key-mapping.md:362).
      if (isCloseEscape(e)) { e.preventDefault(); close("Esc"); return; }
      if (e.key !== "Tab") return;
      const ring = [toggle(), ...stops(panel())].filter(Boolean);
      const at = ring.indexOf(document.activeElement);
      // From the panel itself: Tab to its first control, Shift+Tab to the toggle.
      const next = at === -1 ? (e.shiftKey ? 0 : Math.min(1, ring.length - 1))
        : e.shiftKey ? (at === 0 ? ring.length - 1 : at - 1) : (at === ring.length - 1 ? 0 : at + 1);
      e.preventDefault();
      const el = ring[next];
      el.focus({ preventScroll: true });
      // Scroll only the region, the ring included, so the page never moves.
      const box = el.closest(".tasty-scroll");
      if (box) showInScroll(box, el, focusRingPad(el));
    };
    // A press outside: one that starts outside the panel and the toggle (and the Tools menu while it is open), with
    // any button and any modifier. It closes the drawer when it is released, wherever it is released, and focus goes
    // to the toggle. A press that starts inside never closes it, wherever it ends, so selecting text or dragging from
    // a row and letting go outside leaves the drawer open. A touch that turns into a swipe or a pan is cancelled by
    // the browser (pointercancel) and closes nothing. The click or auxclick the press makes is swallowed (default and
    // handlers stopped), so a link or control outside does not run, open a new tab or take a modifier action: the
    // press only closes the drawer, and the next press reaches the control. A right press closes too, and the
    // browser's own menu is not stopped. While the Tools menu is open, a press outside the menu closes the menu only.
    // What a press closes is decided by the state at its start: the menu's own contextmenu close can run before the
    // release. A press ends at its release, or at its contextmenu when that comes first (Linux and macOS raise it on
    // the press, and a browser menu may take the release): whichever comes first acts, once. A press that acts at its
    // contextmenu is still held: it is held through what it closed, so only the click or auxclick its own release
    // makes is swallowed, and another pointer's release in between is not.
    // Only the click or auxclick is swallowed: what the browser does on the press itself (focus, a text field, a
    // select's list, a selection start) still happens, and focus is then taken back to the toggle.
    // Focus that lands outside by any other way (a key, assistive technology, a page script, a click handler) closes
    // the drawer and stays where it landed, also while a press is held: the dialog is not modal.
    const inside = (t) => !!(t && (panel()?.contains(t) || toggle()?.contains(t)
      || (menuNow.current && t.closest && t.closest(".tasty-toolsmenu"))));
    // Where each press of this open started, by its pointer and button ("pointerId:button" → { from, id, button,
    // kind, target }): from is "in", "out", or "menu-out" (outside while the Tools menu was open: it closes the menu
    // only). A press is a pointerdown, or a pointermove that adds its button to a pointer already pressed (a mouse
    // chording a second button), so a mouse button added to a held one is a press of its own. Only that press's own
    // release, cancel or contextmenu acts on it, so a press held through an earlier close (Esc), which is not here,
    // closes nothing when it is released into this open, and another pointer's or button's press is left to its own
    // end.
    const starts = new Map();
    const take = (id, button) => {
      const s = starts.get(`${id}:${button}`);
      starts.delete(`${id}:${button}`);
      return s && s.from !== "in" ? s : null;
    };
    const act = (e, from, swallow) => {
      if (swallow) swallowUntil.current = performance.now() + 1000;
      if (from === "menu-out") { closeMenu(); return; }
      const t = e.target;
      const why = t.closest && t.closest(".tasty-sidebar-drawer__scrim") ? "a press on the scrim"
        : body.current && body.current.closest("[data-live-drawer]")?.contains(t) ? "a press outside the panel" : "a press outside the picture";
      close(why);
    };
    drawerPress.current = {
      press: (e, id, button) => {
        // A pointerdown is a pointer with no button held before it: an earlier start of that pointer is gone.
        if (e.type === "pointerdown") for (const [k, s] of starts) if (s.id === id) starts.delete(k);
        starts.set(`${id}:${button}`, { from: inside(e.target) ? "in" : menuNow.current ? "menu-out" : "out", id, button,
          kind: e.pointerType, target: e.target });
      },
      release: (e, id, button) => {
        const s = take(id, button);
        if (s) act(e, s.from, true);
      },
      // A cancelled press (a touch turned into a swipe or a pan, a link or a selection dragged) closes nothing by
      // itself. If it left focus on something outside (a mouse press on a link focuses it before the drag), that is
      // focus moving outside, as below. If it left focus nowhere (the body, as after dragging selected text), focus
      // goes back where the drawer holds it: the Tools menu while it is open, else the panel.
      cancel: (e, id, button) => {
        if (!take(id, button)) return;
        const at = document.activeElement;
        if (!at || at === document.body) {
          const menuEl = menuNow.current && body.current && body.current.querySelector(".tasty-toolsmenu");
          (menuEl || panel())?.focus({ preventScroll: true });
        } else if (!inside(at)) {
          close("focus moving outside", "focus stays where it went", false);
        }
      },
    };
    // The press a contextmenu is of. One with no button (-1: the menu key, Shift+F10) is of no press. With a pointer
    // id: that pointer's press of its button, or, for a touch or pen (held long, its menu names another button),
    // that pointer's press. With no pointer id: the latest touch press when the browser marks it as a touch's; else the latest
    // mouse or pen press of its button; else the touch or pen pressed on its target holding its buttons (a pen
    // only, when marked as no touch's), when there is exactly one. A press that began before this open is no candidate.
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
    // release or cancel. Focus that lands outside any other way (a key, a script, a click handler) closes the drawer,
    // also while a press is held.
    const focusIn = (e) => {
      const f = pressFocus.current;
      if (inside(e.target) || (f && starts.has(f.key) && e.target instanceof Node && e.target.contains(f.el))) return;
      close("focus moving outside", "focus stays where it went", false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("contextmenu", contextMenu, true);
    document.addEventListener("focusin", focusIn, true);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("contextmenu", contextMenu, true);
      document.removeEventListener("focusin", focusIn, true);
      drawerPress.current = null;
      // Every press that began while the drawer was open and is still held as it closes (Esc) is held through the
      // close: when it is released, the mount listeners above stop the click or auxclick it makes (default and
      // handlers). Where the presses started leaves with this open (starts).
      for (const key of openPresses.current) heldThrough.current.add(key);
      openPresses.current.clear();
    };
  }, [open]);
  return (
    <div data-live-drawer="" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
      <NarrowWindow w={340} h={heightOf(tab)} tab={tab} open={open} bodyRef={body} panelId="g-sidebar-drawer-live" activeWs={ws}
        onTab={(id) => { setTab(id); setLog(`closed · tab ${id === "t3" ? "terminal + docs, 620 tall" : "one pane, 400 tall"}`); }}
        onToggle={() => { if (open) close("the toggle"); else { setOpen(true); setLog("open · focus on the panel"); } }}
        onWs={(id) => { setWs(id); close("a workspace row"); }}
        onTools={(rect, btn) => { setMenu({ anchor: rectIn(btn, body.current), opener: btn }); setLog("open · Tools menu over the drawer · Esc closes the menu first"); }}
        onAction={(what) => close(what, `its window opens · closing it returns focus to the toggle`)}>
        {menu && <ToolsMenu anchor={menu.anchor} bounds={roomOf(body)} hostRuns={TOOLS_RUNS} onClose={closeMenu}
          onAction={(id) => close(`the Tools menu (${id})`, "its window opens · closing it returns focus to the toggle")} />}
      </NarrowWindow>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{log}</span>
    </div>
  );
}

// A frozen frame with one control in its focused look: the control's own :focus-visible rule, copied to data-force.
function FocusOn({ pick, children }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    mirrorPseudoStates();
    const el = ref.current && pick(ref.current);
    if (!el) return;
    el.setAttribute("tabindex", "-1");
    el.setAttribute("data-force", "focus");
    // A control inside the scroll region is shown the way focus shows it: the region scrolls just enough, ring included.
    const box = el.closest(".tasty-scroll");
    if (box) showInScroll(box, el, focusRingPad(el));
  });
  return <div ref={ref}>{children}</div>;
}
// A frozen frame of an open drawer as every open draws it: the active row shown.
function Opened({ children }) {
  const ref = React.useRef(null);
  React.useEffect(() => { showActiveRow(ref.current); });
  return <div ref={ref}>{children}</div>;
}
// A frozen frame with the Tools menu open over the drawer, anchored to the Tools button.
function ToolsOpen(props) {
  const body = React.useRef(null);
  const [anchor, setAnchor] = React.useState(null);
  React.useEffect(() => {
    const btn = body.current && toolsButtonIn(body.current);
    if (btn) setAnchor(rectIn(btn, body.current));
  }, []);
  return (
    <NarrowWindow {...props} open bodyRef={body}>
      {anchor && <ToolsMenu anchor={anchor} bounds={roomOf(body)} hostRuns={TOOLS_RUNS} onClose={noop} onAction={noop} />}
    </NarrowWindow>
  );
}
const toggleButton = (root) => root.querySelector(".tasty-sidebar-drawer-toggle button");
const firstPanelButton = (root) => root.querySelector(".tasty-sidebar-drawer__panel button");
// A frame is a picture: its controls are inert. The View around it scrolls sideways when the picture is wider.
const Frozen = ({ children }) => <div inert="" style={{ pointerEvents: "none", width: "max-content" }}>{children}</div>;

export function SidebarDrawerSpec() {
  return (
    <Spec id="landing-sidebar-drawer" title="Landing at 700px and below — the sidebar drawer"
      when={<>The landing page's window picture has no room for the 212px sidebar at a viewport of <b>700px or less</b>. The sidebar is not drawn there. A <b>toggle</b> takes the first cell of the tab row, and pressing it lays the <b>whole sidebar</b> over the picture as a drawer, so Tools, Plugins and Settings stay reachable on a phone. <b>This is the site's responsive form, not an app form</b>: the app keeps the full sidebar or the rail at every window width, and has no toggle or drawer. The status bar stays at every width. The drawer opens <b>below the tab row</b>, so the toggle stays where it was, lit above the scrim, and a second press closes it.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", alignItems: "flex-start" }}>
        <LiveDrawer />
      </Stage>
      <Views>
        <View name="sidebar-drawer-390-first-screen" label="390 · the landing's first screen, closed — terminal + docs, 620 tall; the toggle before the tabs, the status bar shown" wide>
          <Frozen><NarrowWindow w={340} h={620} tab="t3" panelId="g-sd-390-first" /></Frozen>
        </View>
        <View name="sidebar-drawer-390-first-screen-open" label="390 · first screen, open — panel 560: the whole sidebar fits, nothing scrolls" wide>
          <Frozen><NarrowWindow w={340} h={620} tab="t3" open panelId="g-sd-390-first-open" /></Frozen>
        </View>
        <View name="sidebar-drawer-390-search-open" label="390 · first screen, open over a search bar open on the terminal — the bar stays open under the scrim and the panel, which covers its field and counter here (600 below shows the end of its query and its counter), draws its unfocused border and keeps no key focus; the terminal on its unfocused bed with no cursor" wide>
          <Frozen><NarrowWindow w={340} h={620} tab="t3" open search="split" panelId="g-sd-390-search-open" /></Frozen>
        </View>
        <View name="sidebar-drawer-600-search-open" label="600 · first screen, open over a search bar open on the terminal — the panel covers only the start of the bar's field, so the query it kept and its match counter show; its unfocused border, no key focus" wide>
          <Frozen><NarrowWindow w={550} h={620} tab="t3" open search="split" panelId="g-sd-600-search-open" /></Frozen>
        </View>
        <View name="sidebar-drawer-390-closed" label="390 · one-pane tab, closed — 400 tall" wide>
          <Frozen><NarrowWindow w={340} h={400} panelId="g-sd-390-closed" /></Frozen>
        </View>
        <View name="sidebar-drawer-390-open" label="390 · one-pane tab, just opened — panel 340: heading, rows and New Workspace scroll, head and footer stay; focus on the panel itself, no control ringed; the strip and terminal unfocused" wide>
          <Frozen><Opened><NarrowWindow w={340} h={400} open panelId="g-sd-390-open" /></Opened></Frozen>
        </View>
        <View name="sidebar-drawer-390-reopened-last-active" label="390 · opened with the last workspace active — the rows scrolled just enough to show its row" wide>
          <Frozen><Opened><NarrowWindow w={340} h={400} open activeWs="scratch" panelId="g-sd-390-reopened" /></Opened></Frozen>
        </View>
        <View name="sidebar-drawer-390-focus-first" label="390 · one Tab after opening — New Workspace, the rows scrolled to show it and its whole ring" wide>
          <Frozen><FocusOn pick={firstPanelButton}><NarrowWindow w={340} h={400} open panelId="g-sd-390-focus-first" /></FocusOn></Frozen>
        </View>
        <View name="sidebar-drawer-390-focus-toggle" label="390 · open, Shift+Tab from the panel or the first control — focus on the toggle" wide>
          <Frozen><FocusOn pick={toggleButton}><NarrowWindow w={340} h={400} open panelId="g-sd-390-focus-toggle" /></FocusOn></Frozen>
        </View>
        <View name="sidebar-drawer-390-tools-menu" label="390 · open, Tools pressed — the Tools menu over the drawer; the rows the landing cannot run disabled. The picture's room is its body, too short for the menu above Tools, so the menu is pushed to the body's top and covers Tools and the tab row; on the site the room is the window below its header and the menu sits above Tools" wide>
          <Frozen><ToolsOpen w={340} h={400} panelId="g-sd-390-tools" /></Frozen>
        </View>
        <View name="sidebar-drawer-390-closed-focus" label="390 · closed by Esc, the toggle or a press outside — focus back on the toggle" wide>
          <Frozen><FocusOn pick={toggleButton}><NarrowWindow w={340} h={400} panelId="g-sd-390-closed-focus" /></FocusOn></Frozen>
        </View>
        <View name="sidebar-drawer-600-open" label="600 · first screen, open" wide>
          <Frozen><NarrowWindow w={550} h={620} tab="t3" open panelId="g-sd-600" /></Frozen>
        </View>
        <View name="sidebar-drawer-700-open" label="700 · first screen, open — the last width with the drawer; 701 draws the sidebar inline" wide>
          <Frozen><NarrowWindow w={650} h={620} tab="t3" open panelId="g-sd-700" /></Frozen>
        </View>
      </Views>
      <Meta
        specs={[
          ["scope", "site only — the landing window picture at a viewport of 700 or less · the app has no drawer"],
          ["picture", "first screen: terminal + docs, the terminal over the document, 620 tall · other tabs: one pane, 400 tall · width: viewport − 50"],
          ["toggle place", "first cell of the tab row, before the kit TabStrip · the strip's ground and height"],
          ["toggle cell padding", "--tasty-space-sm"],
          ["toggle button", <>IconButton sm, the same as <b>+</b> · rest, hover, press and focus from its contract</>],
          ["toggle size", "--tasty-icon-button-size-sm"],
          ["toggle glyph", "chevronsRight closed · chevronsLeft open (the sidebar's own Collapse glyph)"],
          ["toggle name", "landing.shellSidebar · aria-label and title · aria-expanded true / false · aria-controls the panel id"],
          ["name values", "en Sidebar · ko 사이드바 · ja サイドバー · zh-Hans 侧边栏"],
          ["toggle while open", "above the scrim (z-index 2), not dimmed · a second press closes · its cell takes the strip's unfocused ground, as the strip does"],
          ["scrim", "scrim-bg over the whole body below the title bar, the tab row included, except the toggle cell"],
          ["under the scrim", "inert while open (inert attribute on the tab strip cell and on the panes and status bar) · drawn unfocused: the strip on tab-bg, the terminal on its unfocused bed with no cursor (RULES, Under a popup that holds key focus) · a search bar open on the terminal stays open under the scrim, as it is the surface's popup: it keeps its query and match, draws popup-border-unfocused, and its field takes no key focus while the drawer is open or when it closes (focus goes where the row focus on close says; a press on the bar gives it the keys again) (RULES, When the popup lets go)"],
          ["panel top", "--tasty-control-height-tab"],
          ["panel", "left 0 to the body's bottom · as wide as the sidebar (212 × UI scale) · role dialog, not aria-modal (the toggle stays outside it and in the ring), named by landing.shellSidebar"],
          ["panel content", "kit Sidebar, collapsible false (no Collapse button, slot kept); its workspace part scrolls, the kit's default"],
          ["panel ground and edge", "the frame on the scrim is base (bg-panel), the ground a scrim takes · the Sidebar fills it with bg-sidebar and its 1px separator on the right · shadow-modal (it floats over a scrim)"],
          ["open and close", "panel slides from the left edge, scrim fades · motion-ui 120 · ease-ui · reduced motion: instant · focus and inert change at once"],
          ["terminal content", "never moves or animates (0ms) · the scrim and the panel are chrome over it"],
          ["focus on open", "the panel itself (tabindex -1, no ring: the drawer appearing shows where focus went)"],
          ["active row on open", "every open scrolls the region the least that shows the active row (the region keeps its scroll while closed) · the kit Sidebar itself scrolls only when the active workspace changes, as the app"],
          ["Tab order", "from the panel: Tab → its first control (New Workspace), Shift+Tab → toggle · then toggle → the panel's controls → toggle, Shift+Tab the other way · nothing else on the page while open (the host's key handling; outside the picture's body the page is not inert)"],
          ["reveal on Tab", "the region scrolls the least that shows the control and its focus ring (ring width + offset), in the region's own CSS px (UI scale divided out) · the page never moves"],
          ["close", "the toggle · Esc · a press outside · focus moving outside"],
          ["press outside", "a press that starts outside the panel and the toggle (the scrim, the title bar, the toggle cell's padding, anywhere on the page) · it closes the drawer when released, wherever released, the panel included · a press that starts inside never closes it, wherever it ends (text selection, a drag from a row) · a press the browser cancels (a touch turned into a swipe or a pan, a link or a selection dragged) closes nothing by itself; if it left focus on something outside (a press on a link focuses it), that is focus moving outside; if it left focus nowhere (the body, as after dragging selected text), focus goes back to the panel, or to the Tools menu while it is open · what a press closes is decided by the state at its start (the drawer, or the Tools menu only) · a press is a pointerdown, or a mouse button added to one already held (a pointermove naming it); a button the page first sees already held makes no press · each press is kept by its pointer and button and acts only at its own release, contextmenu or cancel: a touch, another pointer or another button pressed in between (a mouse button added to a held one included) keeps its own start and acts at its own end · a pointerdown is always a new press: whatever an earlier press of that pointer left (a release a browser menu took) is dropped and owes nothing · a press still held when the drawer closes another way (Esc), from inside or outside the panel, stays the drawer's: its release closes nothing, not even a drawer opened again since (Enter on the toggle) while another press is held in it, and the click or auxclick it makes is swallowed wherever it is released (the toggle, a tab, a link on the page), as the app's release goes where its press went and never below a popup that took it and has since closed · a press that closes at its contextmenu while still held is held through that close the same way · each such press is told by its pointer and button: another touch, pen or mouse button pressed, cancelled or released in between neither ends it nor takes its swallow, and its swallow takes only the click its own release makes (a mouse release that makes none, released over another element, leaves nothing to swallow) · a click or auxclick that carries no pointer (a browser whose click is no PointerEvent) is told by the browser's mark and the releases around it: marked as a touch's, it pays a touch's swallow of its button; else it is the latest release of its button just before it (a mouse or pen clicks in the dispatch of its release), uses that release up and takes only that release's swallow; else, marked as no touch's, a mouse's or pen's; with nothing to tell it by, it takes the first swallow of its button, so a held press never clicks for want of a pointer · the side taken: with no touch mark the latest release wins, so a touch's late click after a mouse or pen release of its button that made no click passes · a contextmenu with no button (the menu key, Shift+F10) is of no press; a mouse's is only that of its own button; a touch or pen held long takes its own press; one that carries no pointer is that of the latest press of this open its mark and button allow (a touch held long, a mouse or pen button), and with no mouse or pen press of its button, of the one touch or pen held on its target, if there is only one · the next press of the same button is a new one, and the next open starts with no press in progress"],
          ["buttons", "the same for every button and modifier: primary, middle, a pen's eraser, Ctrl or Meta or Shift held · the click or auxclick it makes is swallowed, so a link or control outside does not run, open a new tab or take its modifier action; the next press reaches it · only the click or auxclick is swallowed: what the browser does on the press itself (focus, a text field, a select's list, a selection start) still happens, then focus is taken back to the toggle, so nothing outside should act on the press itself · a right press closes too, at its contextmenu or its release, whichever comes first (Linux and macOS raise contextmenu on the press, and a browser menu may take the release), and the browser's menu is not stopped · closed at its contextmenu, the right press is still held: only the auxclick or click its own release makes is swallowed, even after an Esc or another key in between, and it takes no other pointer's or button's click (a touch held on a link since before the drawer opened still clicks it) · under the scrim nothing can be pressed (inert)"],
          ["focus moving outside", "focus that lands outside the panel and the toggle by any way but a press's own mousedown (a key such as / for the site search, assistive technology, a page script, a click handler) closes the drawer and stays where it landed, also while a press is held in or outside the panel · only the focus a press's mousedown moves itself (onto its target or what holds it) waits for that press's release or cancel (the dialog is not modal; the Tab ring alone never leaves it)"],
          ["focus on close", "the toggle, every way it closes but focus moving outside (where the press put focus, the toggle takes it back)"],
          ["workspace row", "switches the workspace and closes the drawer · focus to the toggle"],
          ["Settings, Plugins", "the drawer closes and the window opens · when the window closes, focus goes to the toggle"],
          ["Tools", "the kit Tools menu opens over the drawer, anchored to the Tools button, which is its opener · the drawer stays · the menu holds Tab and Esc while open · Esc or a press outside the menu closes the menu only, focus back on Tools · the next Esc closes the drawer · a menu row closes both and opens its window; when that window closes, focus goes to the toggle · room: the site's (the window below its header), where the menu sits above Tools; the picture's room is its body, so at 400 the menu is pushed to the body's top over Tools and the tab row"],
          ["701 and wider", "no toggle and no drawer · the inline sidebar as before · the drawer is always the full sidebar: it never takes the desktop's collapsed state, which the inline sidebar keeps"],
          ["crossing 700", "open at 700 and widened past it: the drawer closes, and focus, if it was in the drawer or on the toggle, goes to the active tab (New tab when no tab is left) · narrowed to 700: the drawer starts closed"],
          ["heights", "picture 620 (first screen) → panel 560: no scroll · picture 400 (other tabs) → panel 340: heading, rows and New Workspace scroll"],
          ["status bar", "shown at every width · its items take 296 of the 340 picture at 390"],
          ["scrollbar", "the kit's thin scrollbar (tasty-scroll), as every kit scroll region: with classic scrollbars it takes 10 of the 212 while the part scrolls (rows 202 wide), with overlay scrollbars none · accepted, no value changes"],
        ]}
        tokens={[
          { tok: "--tasty-scrim-bg", use: "the scrim over the body", color: "var(--tasty-scrim-bg)" },
          { tok: "--tasty-shadow-modal", use: "the panel, floating over the scrim" },
          { tok: "--tasty-bg-panel", use: "the panel frame on the scrim (base), under the Sidebar", color: "var(--tasty-bg-panel)" },
          { tok: "--tasty-bg-sidebar", use: "the Sidebar's own ground in the panel", color: "var(--tasty-bg-sidebar)" },
          { tok: "--tasty-separator", use: "the panel's right edge (the sidebar's own)", color: "var(--tasty-separator)" },
          { tok: "--tasty-tab-bg-raised", use: "the toggle cell while the strip is focused (closed)", color: "var(--tasty-tab-bg-raised)" },
          { tok: "--tasty-tab-bg", use: "the toggle cell and the strip while open (unfocused)", color: "var(--tasty-tab-bg)" },
          { tok: "--tasty-icon-button-fg", use: "the toggle glyph at rest", color: "var(--tasty-icon-button-fg)" },
          { tok: "--tasty-motion-ui", use: "120, slide and fade" },
          { tok: "--tasty-ease-ui", use: "slide and fade curve" },
          { tok: "--tasty-control-height-tab", use: "24, the tab row the panel starts under" },
          { tok: "--tasty-space-sm", use: "after New Workspace at the end of an overflowing scroll region, room for its focus ring" },
        ]} />
      <Note><b>Parts.</b> <code>SidebarDrawerToggle</code> and <code>SidebarDrawer</code> in <code>ui_kits/terminal/sidebar_drawer.jsx</code>. They draw and move; they hold no focus logic and set no inert outside the panel. The live picture above carries the whole contract and is the reference for a host: the inert body, the reveal on open, the Tab ring, the closes and the Tools menu. <code>showInScroll</code> and <code>focusRingPad</code> in <code>chrome.jsx</code> do the reveal. No new token: every value is an existing semantic or component token.</Note>
      <Note><b>Why below the tab row.</b> A drawer that started under the title bar would cover the toggle, and closing by the same button would need a second close button inside it. Under the tab row the toggle never moves. The sidebar's own Collapse button is left out because a drawer has no rail to collapse to.</Note>
      <Note><b>Why not aria-modal.</b> The toggle that closes the drawer is in the tab row, outside the dialog, and stays in the Tab ring. A modal dialog would hide it from assistive technology while focus can reach it. So the dialog is not modal, and the host makes what the scrim covers inert: within the window picture's body, the ring, the pointer and assistive technology then see the same two things, the toggle and the panel. The title bar and the page outside the picture are not inert: assistive technology still reads them, the Tab ring keeps keys off them by the host's own handling, a press there closes the drawer and is swallowed, and focus that reaches them another way closes the drawer and stays there. Making the rest of the page inert is not part of this contract. These are the rules of a plain non-modal drawer in a page picture; the app has no drawer to follow.</Note>
      <Do>Keep the scrim and make what is under it inert while the drawer is open. The drawer takes the keyboard, so nothing under it can take focus or a press, and a press there closes the drawer rather than reaching a tab or a pane.</Do>
      <Dont>Do not shrink the panes to make room for the sidebar at this width, and do not fall back to the 52px rail: the rail's single letters do not name the workspaces, and the panes are already one column.</Dont>
    </Spec>
  );
}
