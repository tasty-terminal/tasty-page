import React from "react";
import { createPortal } from "react-dom";
import { Toast } from "../../vendor/components/feedback/Toast.jsx";
import { TitleBar, Sidebar } from "../../vendor/ui_kits/terminal/chrome.jsx";
import { CommandPalette } from "../../vendor/ui_kits/terminal/overlays/command_palette.jsx";
import { PluginsWindow, pluginAttentionCount } from "../../vendor/ui_kits/terminal/overlays/plugins_window.jsx";
import { PortsWindow } from "../../vendor/ui_kits/terminal/overlays/port_scanner.jsx";
import { RemoteTool } from "../../vendor/ui_kits/terminal/overlays/remote_tool.jsx";
import { SettingsWindow } from "../../vendor/ui_kits/terminal/overlays/settings_window.jsx";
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

// The palette chip's chord. The page script in Landing.astro sets data-palette-mod on <html> while the page parses, and
// the CSS shows the matching modifier, so the server markup and the first paint carry both and the page shows the one
// its shortcut takes (Cmd on macOS, Ctrl elsewhere). Without the script the chip reads Cmd+K, the kit default.
const PALETTE_KEYS = [
  <span className="shell-mod"><span data-mod="cmd">Cmd</span><span data-mod="ctrl">Ctrl</span></span>,
  "K",
];

// The layer's controls that Tab reaches, in document order: enabled, in the Tab order, and drawn.
function tabStops(root) {
  return Array.from(root.querySelectorAll(TABBABLE)).filter((el) =>
    el.tabIndex >= 0 && !el.disabled && !el.closest("[inert]") && el.getClientRects().length > 0);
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
export function AppShell({ heading = "Workspaces", task = "run tests", doc }) {
  const [theme, setTheme] = usePageTheme();
  const [overlay, setOverlay] = React.useState(null);
  const [toolsAnchor, setToolsAnchor] = React.useState(null);
  const [search, setSearch] = React.useState(null); // the id of the tab whose pane has the search bar open, or null
  const [activeWs, setActiveWs] = React.useState("prod");
  const [activeTab, setActiveTab] = React.useState("t3");
  const [tabs, setTabs] = React.useState(INITIAL_TABS);
  const [collapsed, setCollapsed] = React.useState(false);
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
  const noteTrigger = (el) => {
    const at = el instanceof HTMLElement ? el : document.activeElement;
    if (at instanceof HTMLElement && at !== document.body && !at.closest(`.${LAYER_CLASS}`)) trigger.current = at;
    else if (!anyOverlay) trigger.current = null;
  };
  const openWindow = (kind, e) => { noteTrigger(e?.currentTarget); setToolsAnchor(null); setOverlay(kind); };
  // The opener first, then the demo's active tab, then its New tab button when every tab is closed: the
  // opener can sit in a region a narrow page hides.
  const restoreTo = () => {
    const opener = trigger.current;
    trigger.current = null;
    const strip = tabsRef.current;
    return [opener, strip?.querySelector('[role="tab"][aria-selected="true"]'), strip?.querySelector('[aria-label="New tab"]')];
  };
  // The palette shortcut, as the kit shell binds it: it opens the palette from anywhere on the page and replaces an
  // open Tools menu or window. The page script in Landing.astro listens from the start and calls this with the element
  // that had the focus at the press, kept with a press made before the demo mounted. That element is the opener. One
  // that has left the page, or a press made with nothing focused, leaves no record, so closing takes the stand-in
  // path (the active tab, without scrolling); one that cannot take the focus back on close falls to the same path.
  const openPalette = React.useRef(null);
  openPalette.current = (at) => {
    const opener = at instanceof HTMLElement && at !== document.body && at.isConnected && !at.closest(`.${LAYER_CLASS}`) ? at : null;
    if (opener) trigger.current = opener;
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
  React.useEffect(() => {
    if (!anyOverlay) return;
    const h = (e) => { if (e.key === "Escape") { setOverlay(null); setToolsAnchor(null); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [anyOverlay]);

  const tab = tabs.find((x) => x.id === activeTab);
  const tabId = tab?.id;
  // The search input takes focus on mount, so only the tab that opened it renders the bar.
  const searchOpen = search !== null && search === tabId;
  // The bar belongs to its pane, so closing it (Esc or × inside it, or Search again) gives key focus to that pane, as
  // the kit app and the app's surface-scope popup do (vendor/RULES.md section 4, When the popup lets go). The pane takes
  // focus without being a Tab stop. Search again also covers a pointer press that leaves focus on the body (Safari
  // does not focus a clicked button). A tab change that closes the bar leaves focus on the tab the reader picked.
  const searchPane = React.useRef(null);
  // The search state as the last change left it, ahead of the render: two Search activations in one task read the same
  // render, so each toggle reads this instead and the second undoes the first from either state.
  const searchNow = React.useRef(null);
  const putSearch = (value) => {
    searchNow.current = value;
    setSearch(value);
  };
  const closeSearch = () => {
    putSearch(null);
    focusIf(searchPane.current, true);
  };
  const toggleSearch = () => {
    if (tabId === undefined) return;
    if (searchNow.current === tabId) closeSearch();
    else putSearch(tabId);
  };

  React.useEffect(() => {
    if (searchNow.current !== tabId) putSearch(null);
  }, [tabId]);

  // A narrow window shows only part of the tab row: keep the active tab inside it.
  const tabsRef = React.useRef(null);
  const tabCount = tabs.length;
  React.useEffect(() => {
    const row = tabsRef.current.firstElementChild.firstElementChild;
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
    const row = tabsRef.current.firstElementChild.firstElementChild;
    row.setAttribute("role", "tablist");
    Array.from(row.children).forEach((el, i) => {
      const selected = tabs[i].id === activeTab;
      el.id = `shell-tab-${tabs[i].id}`;
      el.setAttribute("role", "tab");
      el.setAttribute("aria-selected", String(selected));
      el.tabIndex = selected ? 0 : -1;
      el.querySelector(".tasty-tab__close").tabIndex = selected ? 0 : -1;
    });
    if (moveFocus.current) {
      moveFocus.current = false;
      const target = row.querySelector(".tasty-tab--active") ?? row.nextElementSibling.querySelector("button");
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
  };
  const runCmd = (label) => {
    setOverlay(null);
    if (label.startsWith("Toggle Theme")) setTheme(theme === "latte" ? "mocha" : "latte");
    else if (label === "Settings") setOverlay("settings");
    else if (label.startsWith("Listening ports")) setOverlay("ports");
    else if (label === "New Terminal") newTab();
    else flash(label);
  };
  const runTool = (id) => {
    setToolsAnchor(null);
    if (id === "palette") setOverlay("palette");
    else if (id === "ports") setOverlay("ports");
    else if (id === "remote") setOverlay("remote");
    else if (id === "presets") flash("Layout Presets");
    else if (id === "clipboard") flash("Clipboard History");
    else if (id === "git") flash("git-helper: open panel");
  };

  const ws = workspaces.find((w) => w.id === activeWs);

  return (
    <div className="shell" style={scale}>
      <TitleBar workspace={ws ? ws.name : "tasty"} />
      <div className="shell__body">
        {/* Wrapped because the kit styles its own root inline, and an inline
            style beats any class rule the page could write to drop it. */}
        <div className="shell__side">
          <Sidebar workspaces={workspaces} activeWs={activeWs} workspacesHeading={heading}
            collapsed={collapsed} onToggle={() => setCollapsed((v) => !v)}
            pluginAlert={pluginAttentionCount || 0}
            onWs={setActiveWs} onSettings={(e) => openWindow("settings", e)}
            onPlugins={(e) => openWindow("plugins", e)}
            onTools={(rect, button) => { noteTrigger(button); setToolsAnchor((a) => (a ? null : rect)); }} />
        </div>
        <div className="shell__work">
          {/* The row keeps one DOM at every width; only the drawer toggle comes and goes before the strip. */}
          <div className="shell__tabrow">
            {/* Wrapped so the page can reach the kit's tab row, which it styles inline. */}
            <div className="shell__tabs" ref={tabsRef} onKeyDown={onTabKey}>
              <TabStrip tabs={tabs} active={activeTab} onSelect={setActiveTab} onClose={closeTab}
                onNew={() => {
                  moveFocus.current = true;
                  newTab();
                }} onSearch={toggleSearch} />
            </div>
          </div>
          <div className={`shell__panes${tab?.kind === "split" ? " shell__panes--mixed" : ""}`} role="tabpanel"
            aria-labelledby={tab ? `shell-tab-${tab.id}` : undefined}>
            {tab && tab.kind === "markdown" ? (
              <div className="shell__pane"><MarkdownSurface focused /></div>
            ) : tab?.kind === "split" ? (
              <>
                <div className="shell__pane" ref={searchPane} tabIndex={-1}>
                  <TerminalPane session={mixedSession} focused
                    searchOpen={searchOpen} onSearchClose={closeSearch} />
                </div>
                <div className="shell__pane">
                  <MarkdownSurface path="~/work/tasty/notes/split-layout.md">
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
                  </MarkdownSurface>
                </div>
              </>
            ) : (
              <>
                <div className="shell__pane shell__pane--agent">
                  <TerminalPane session={agentSession(task)} focused={false} />
                </div>
                <div className="shell__pane" ref={searchPane} tabIndex={-1}>
                  <TerminalPane session={userSession} focused
                    searchOpen={searchOpen} onSearchClose={closeSearch} />
                </div>
              </>
            )}
          </div>
          <div className="shell__status">
            <StatusBar surfaceId={tab?.kind === "markdown" ? "3" : tab?.kind === "split" ? "4" : "2"} theme={theme}
              onTheme={() => setTheme(theme === "latte" ? "mocha" : "latte")}
              onPalette={(e) => openWindow("palette", e)} paletteKeys={PALETTE_KEYS} />
          </div>
        </div>
      </div>

      <OverlayLayer open={anyOverlay || toast !== null} lock={anyOverlay} trap={overlay !== null}
        windowKey={overlay} restoreTo={restoreTo} scale={scale}>
        {toolsAnchor && <ToolsMenu anchor={toolsAnchor} bounds={toolsRoom} hostRuns={TOOLS_RUNS} onClose={() => setToolsAnchor(null)} onAction={runTool} />}
        {overlay === "palette" && <CommandPalette onClose={() => setOverlay(null)} onRun={runCmd} />}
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
