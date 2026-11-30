import React from "react";
import { Spec, Stage, Meta, Views, View, Note, Do, Dont } from "../parts/specimen.jsx";
import { mirrorPseudoStates } from "../parts/state-grid.jsx";
import { TitleBar, Sidebar } from "../../ui_kits/terminal/chrome.jsx";
import { SidebarDrawer, SidebarDrawerToggle } from "../../ui_kits/terminal/sidebar_drawer.jsx";
import { TabStrip, TerminalPane, StatusBar, C } from "../../ui_kits/terminal/work.jsx";

// Layouts › Sidebar & rail: the landing page's sidebar drawer at 700px and below. Site only: the app keeps the full
// sidebar or the rail at every window width. The window is the landing picture as the site lays it out at that
// width: the agent pane hidden (1000 and below), one pane, the status bar shown, the sidebar replaced by the toggle and
// the drawer. Frame widths are the picture's width at each viewport (the page leaves 25px each side).

const WORKSPACES = [
  { id: "prod", name: "agents-prod", status: "running", notif: 0 },
  { id: "infra", name: "infra", subtitle: "mirror → prod-web", status: "idle", notif: 0, mirror: true, mirrorTarget: "prod-web" },
  { id: "api", name: "api-gateway", description: "deploy to staging on every push to main", status: "agent", notif: 2, attached: true },
  { id: "scratch", name: "scratch", status: "idle", notif: 0 },
];
const TABS = [
  { id: "t1", title: "claude · release", kind: "terminal", owner: "agent", activity: "running", attached: true },
  { id: "t2", title: "README.md", kind: "markdown", owner: "user", activity: "idle", notif: true },
];
const SESSION = {
  id: "2",
  lines: [
    <span style={{ color: C.dim }}>~/tasty main</span>,
    <><span style={{ color: C.mauve }}>❯</span> tasty list surfaces</>,
    <span style={{ color: C.green }}>2 terminal · 1 markdown</span>,
  ],
};
// The label the landing passes: landing.shellSidebar in the site dictionaries (Spec below has all four values).
const LABEL = "Sidebar";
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

// One window picture. open: the drawer state. under: what the scrim covers is marked for the contrast check.
function NarrowWindow({ w, h, open = false, onToggle = noop, onScrim = noop, onWs = noop, onAction = noop, panelId, activeWs = "prod", bodyRef }) {
  const under = open ? { "data-audit-exempt": "under-scrim" } : {};
  const theme = usePageTheme();
  return (
    <div style={{ width: w, height: h, flex: "none", display: "flex", flexDirection: "column", overflow: "hidden",
      background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
      <TitleBar workspace={WORKSPACES.find((x) => x.id === activeWs).name} />
      <div ref={bodyRef} style={{ flex: 1, minHeight: 0, position: "relative", display: "flex", flexDirection: "column" }}>
        <div style={{ display: "flex", flex: "none" }}>
          <SidebarDrawerToggle open={open} onToggle={onToggle} label={LABEL} controls={panelId} />
          <div {...under} style={{ flex: 1, minWidth: 0 }}>
            <TabStrip tabs={TABS} active="t1" onSelect={noop} onClose={noop} onNew={noop} onSearch={noop} />
          </div>
        </div>
        <div {...under} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, minHeight: 0, display: "flex", padding: "var(--tasty-space-xs)", background: "var(--tasty-bg-panel)" }}>
            <TerminalPane session={SESSION} focused />
          </div>
          <StatusBar surfaceId="2" theme={theme} paletteKeys="Ctrl+K" />
        </div>
        <SidebarDrawer open={open} id={panelId} label={LABEL} onScrim={onScrim}>
          <Sidebar workspaces={WORKSPACES} activeWs={activeWs} workspacesHeading="Workspaces" collapsible={false} scrollList
            onWs={onWs} onTools={() => onAction("Tools")} onPlugins={() => onAction("Plugins")} onSettings={() => onAction("Settings")} />
        </SidebarDrawer>
      </div>
    </div>
  );
}

// The live picture at 390. It carries the whole contract: focus into the drawer on open, Tab and Shift+Tab wrap over
// the toggle and the drawer, Esc and the toggle and the scrim close it and return focus to the toggle, a press outside
// the picture closes it and leaves focus to the press.
function LiveDrawer() {
  const [open, setOpen] = React.useState(false);
  const [ws, setWs] = React.useState("prod");
  const [log, setLog] = React.useState("closed");
  const body = React.useRef(null);
  const toggle = () => body.current && body.current.querySelector(".tasty-sidebar-drawer-toggle button");
  const panel = () => body.current && body.current.querySelector(".tasty-sidebar-drawer__panel");
  const close = (why, refocus = true) => {
    setOpen(false);
    setLog(`closed by ${why}`);
    if (refocus) toggle()?.focus({ preventScroll: true });
  };
  React.useEffect(() => {
    if (!open) return undefined;
    // Focus goes to the panel itself, which is no Tab stop: the next Tab reaches its first control (New Workspace),
    // and the panel's scroll region scrolls just enough to show it.
    const p = panel();
    if (p) p.focus({ preventScroll: true });
    const key = (e) => {
      if (e.key === "Escape") { e.preventDefault(); close("Esc"); return; }
      if (e.key !== "Tab") return;
      const ring = [toggle(), ...stops(panel())].filter(Boolean);
      const at = ring.indexOf(document.activeElement);
      // From the panel itself: Tab to its first control, Shift+Tab to the toggle.
      const next = at === -1 ? (e.shiftKey ? 0 : Math.min(1, ring.length - 1))
        : e.shiftKey ? (at === 0 ? ring.length - 1 : at - 1) : (at === ring.length - 1 ? 0 : at + 1);
      e.preventDefault();
      const el = ring[next];
      el.focus({ preventScroll: true });
      // Scroll only the region, so the page never moves.
      const box = el.closest(".tasty-scroll");
      if (box) {
        const bb = box.getBoundingClientRect(), r = el.getBoundingClientRect();
        if (r.bottom > bb.bottom) box.scrollTop += r.bottom - bb.bottom;
        else if (r.top < bb.top) box.scrollTop -= bb.top - r.top;
      }
    };
    const press = (e) => {
      if (body.current && body.current.contains(e.target)) return;
      close("a press outside the picture", false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", press);
    return () => { document.removeEventListener("keydown", key); document.removeEventListener("pointerdown", press); };
  }, [open]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
      <NarrowWindow w={340} h={400} open={open} bodyRef={body} panelId="g-sidebar-drawer-live" activeWs={ws}
        onToggle={() => { if (open) close("the toggle"); else { setOpen(true); setLog("open"); } }}
        onScrim={() => close("the scrim")}
        onWs={(id) => { setWs(id); close("a workspace row"); }}
        onAction={(what) => { if (what === "Tools") setLog("Tools: the menu opens over the drawer; the drawer stays"); else close(`${what}: its window opens`); }} />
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
    // A control inside the scroll region is shown the way focus shows it: the region scrolls just enough.
    const box = el.closest(".tasty-scroll");
    if (box) {
      const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
      if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom;
    }
  });
  return <div ref={ref}>{children}</div>;
}
const toggleButton = (root) => root.querySelector(".tasty-sidebar-drawer-toggle button");
const firstPanelButton = (root) => root.querySelector(".tasty-sidebar-drawer__panel button");
const Frozen = ({ children }) => <div inert="" style={{ pointerEvents: "none", overflowX: "auto", maxWidth: "100%" }}>{children}</div>;

export function SidebarDrawerSpec() {
  return (
    <Spec id="landing-sidebar-drawer" title="Landing at 700px and below — the sidebar drawer"
      when={<>The landing page's window picture has no room for the 212px sidebar at a viewport of <b>700px or less</b>. The sidebar is not drawn there. A <b>toggle</b> takes the first cell of the tab row, and pressing it lays the <b>whole sidebar</b> over the picture as a drawer, so Tools, Plugins and Settings stay reachable on a phone. <b>This is the site's responsive form, not an app form</b>: the app keeps the full sidebar or the rail at every window width, and has no toggle or drawer. The status bar stays at every width. The drawer opens <b>below the tab row</b>, so the toggle stays where it was, lit above the scrim, and a second press closes it.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", alignItems: "flex-start" }}>
        <LiveDrawer />
      </Stage>
      <Views>
        <View name="sidebar-drawer-390-closed" label="390 · closed — the toggle before the tabs, the status bar shown" wide>
          <Frozen><NarrowWindow w={340} h={400} panelId="g-sd-390-closed" /></Frozen>
        </View>
        <View name="sidebar-drawer-390-open" label="390 · open — heading, rows and New Workspace scroll; head and footer stay" wide>
          <Frozen><NarrowWindow w={340} h={400} open panelId="g-sd-390-open" /></Frozen>
        </View>
        <View name="sidebar-drawer-390-just-opened" label="390 · just opened — focus on the panel itself, no control ringed, the active row in view" wide>
          <Frozen><NarrowWindow w={340} h={400} open panelId="g-sd-390-just-opened" /></Frozen>
        </View>
        <View name="sidebar-drawer-390-focus-first" label="390 · one Tab after opening — New Workspace, the rows scrolled to show it" wide>
          <Frozen><FocusOn pick={firstPanelButton}><NarrowWindow w={340} h={400} open panelId="g-sd-390-focus-first" /></FocusOn></Frozen>
        </View>
        <View name="sidebar-drawer-390-focus-toggle" label="390 · open, Shift+Tab from the panel or the first control — focus on the toggle" wide>
          <Frozen><FocusOn pick={toggleButton}><NarrowWindow w={340} h={400} open panelId="g-sd-390-focus-toggle" /></FocusOn></Frozen>
        </View>
        <View name="sidebar-drawer-390-closed-focus" label="390 · closed by Esc, the toggle or the scrim — focus back on the toggle" wide>
          <Frozen><FocusOn pick={toggleButton}><NarrowWindow w={340} h={400} panelId="g-sd-390-closed-focus" /></FocusOn></Frozen>
        </View>
        <View name="sidebar-drawer-390-tall-open" label="390 · mixed tab, picture 620 tall — the whole sidebar fits, nothing scrolls" wide>
          <Frozen><NarrowWindow w={340} h={620} open panelId="g-sd-390-tall" /></Frozen>
        </View>
        <View name="sidebar-drawer-600-open" label="600 · open" wide>
          <Frozen><NarrowWindow w={550} h={400} open panelId="g-sd-600" /></Frozen>
        </View>
        <View name="sidebar-drawer-700-open" label="700 · open — the last width with the drawer; 701 draws the sidebar inline" wide>
          <Frozen><NarrowWindow w={650} h={400} open panelId="g-sd-700" /></Frozen>
        </View>
      </Views>
      <Meta
        specs={[
          ["scope", "site only — the landing window picture at a viewport of 700 or less · the app has no drawer"],
          ["toggle place", "first cell of the tab row, before the kit TabStrip · the strip's ground and height"],
          ["toggle cell padding", "--tasty-space-sm"],
          ["toggle button", <>IconButton sm, the same as <b>+</b> · rest, hover, press and focus from its contract</>],
          ["toggle size", "--tasty-icon-button-size-sm"],
          ["toggle glyph", "chevronsRight closed · chevronsLeft open (the sidebar's own Collapse glyph)"],
          ["toggle name", "landing.shellSidebar · aria-label and title · aria-expanded true / false · aria-controls the panel id"],
          ["name values", "en Sidebar · ko 사이드바 · ja サイドバー · zh-Hans 侧边栏"],
          ["toggle while open", "above the scrim (z-index 2), not dimmed · a second press closes"],
          ["scrim", "scrim-bg over the whole body below the title bar, the tab row included, except the toggle cell"],
          ["panel top", "--tasty-control-height-tab"],
          ["panel", "left 0 to the body's bottom · as wide as the sidebar (212 × UI scale) · role dialog, aria-modal, named by landing.shellSidebar"],
          ["panel content", "kit Sidebar, collapsible false (no Collapse button, slot kept); its scroll region is the app's (default scrollList)"],
          ["panel ground and edge", "bg-sidebar and the sidebar's 1px separator on the right · shadow-modal (it floats over a scrim)"],
          ["open and close", "panel slides from the left edge, scrim fades · motion-ui 120 · ease-ui · reduced motion: instant · focus and inert change at once"],
          ["terminal content", "never moves or animates (0ms) · the scrim and the panel are chrome over it"],
          ["focus on open", "the panel itself (tabindex -1, no ring: the drawer appearing shows where focus went) · the active row in view"],
          ["Tab order", "from the panel: Tab → its first control (New Workspace, the region scrolls to show it), Shift+Tab → toggle · then toggle → the panel's controls → toggle, Shift+Tab the other way · nothing else on the page while open"],
          ["close", "the toggle · Esc · a press on the scrim · a press anywhere outside the picture"],
          ["focus on close", "the toggle · after a press outside the picture, where that press put it"],
          ["workspace row", "switches the workspace and closes the drawer · focus to the toggle"],
          ["Settings, Plugins, palette", "the drawer closes and the window opens · when the window closes, focus goes to the toggle"],
          ["Tools", "the menu opens over the drawer, anchored to the Tools button · the drawer stays · Esc closes the menu first, the next Esc the drawer · a menu action closes both"],
          ["701 and wider", "no toggle and no drawer · the inline sidebar as before · crossing 700 while open closes the drawer"],
          ["heights", "picture 400 → panel 340: heading, rows and New Workspace scroll · picture 620 (mixed tab) → panel 560: no scroll"],
          ["status bar", "shown at every width · its items take 296 of the 340 picture at 390"],
        ]}
        tokens={[
          { tok: "--tasty-scrim-bg", use: "the scrim over the body", color: "var(--tasty-scrim-bg)" },
          { tok: "--tasty-shadow-modal", use: "the panel, floating over the scrim" },
          { tok: "--tasty-bg-sidebar", use: "the panel's ground (the sidebar's own)", color: "var(--tasty-bg-sidebar)" },
          { tok: "--tasty-separator", use: "the panel's right edge (the sidebar's own)", color: "var(--tasty-separator)" },
          { tok: "--tasty-tab-bg-raised", use: "the toggle cell, the focused strip's ground", color: "var(--tasty-tab-bg-raised)" },
          { tok: "--tasty-icon-button-fg", use: "the toggle glyph at rest", color: "var(--tasty-icon-button-fg)" },
          { tok: "--tasty-motion-ui", use: "120, slide and fade" },
          { tok: "--tasty-ease-ui", use: "slide and fade curve" },
          { tok: "--tasty-control-height-tab", use: "24, the tab row the panel starts under" },
        ]} />
      <Note><b>Parts.</b> <code>SidebarDrawerToggle</code> and <code>SidebarDrawer</code> in <code>ui_kits/terminal/sidebar_drawer.jsx</code>. They draw and move; they hold no focus logic. The live picture above carries the whole focus contract and is the reference for a host. No new token: every value is an existing semantic or component token.</Note>
      <Note><b>Why below the tab row.</b> A drawer that started under the title bar would cover the toggle, and closing by the same button would need a second close button inside it. Under the tab row the toggle never moves. The sidebar's own Collapse button is left out because a drawer has no rail to collapse to.</Note>
      <Do>Keep the scrim. The drawer takes the keyboard while it is open, so what is under it is inert, and a press there closes it rather than reaching a tab or a pane.</Do>
      <Dont>Do not shrink the panes to make room for the sidebar at this width, and do not fall back to the 52px rail: the rail's single letters do not name the workspaces, and the panes are already one column.</Dont>
    </Spec>
  );
}
