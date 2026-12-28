import React from "react";
import { Icon, IconButton } from "../../../components/index.js";
import { Scrim } from "./shared.jsx";
import { PluginsSeg } from "./plugins_window.jsx";
import { nwt } from "./network_window_copy.js";
import { LIMITS, initialNetwork, machines, networkReducer } from "./network_model.js";
import { ConfigureTab, NetworkCss, NetworkInstead, NodesTab, ResourcesTab } from "./network_tabs.jsx";

// Tasty UI kit — the Network window (2026-12-28).
// The OS window that configures the network of machines, shows how they are connected and which respond, and what each one's
// resource budget holds. Opened from Tools > Network…, one at a time. The header is the plugins window's band with its tabs
// (PluginsSeg): Configure, Nodes, Network, in this order, Configure first.
//
// network: the state network_model.js describes. It lives outside the window, so a configuration goes on when the window
// closes and the window opened again shows what is true then. onConfigure({ timeout, size }) · onRetryRead · onCopy(id).
// The window holds what the tabs share: the selected machine, the fields and each tab's own place. A tab stays mounted once
// it was shown, so coming back to it finds its scroll, zoom and selection.
// osClose: the OS title bar has a close button, so the header has none (the plugins window's rule).
// initial*, hoverTab, focusedField, listFocused, still: what a fixed frame opens on.
const TABS = [["configure", "tab_configure"], ["nodes", "tab_nodes"], ["network", "tab_network"]];
const REACH = "1 * var(--tasty-focus-ring-width) + 1 * var(--tasty-focus-ring-offset)"; // a tab's ring outside its box

export function NetworkWindow({ network, onConfigure, onRetryRead, onCopy, onClose, lang = "en", osClose = false, initialTab = "configure", initialSelected = null, initialFields, initialView = "current",
  initialDrilled = false, hoverTab = null, focusedField, listFocused = false, still = false, style }) {
  const [tab, setTab] = React.useState(initialTab);
  const [seen, setSeen] = React.useState([initialTab]);
  const [pointer, setPointer] = React.useState(null);
  const [selected, setSelected] = React.useState(initialSelected);
  const [fields, setFields] = React.useState({ timeout: String(LIMITS.timeout.initial), size: String(LIMITS.size.initial), ...initialFields });
  const [view, setView] = React.useState(initialView);
  const [drilled, setDrilled] = React.useState(initialDrilled);
  const [narrow, setNarrow] = React.useState(false);
  const win = React.useRef(null), body = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = win.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const check = () => setNarrow(el.clientWidth < (parseFloat(getComputedStyle(el).getPropertyValue("--tasty-network-narrow-below")) || 560));
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  React.useEffect(() => { if (!network.attempt) setView("current"); }, [network.attempt]);
  const pick = (t) => { setTab(t); setSeen((s) => (s.includes(t) ? s : [...s, t])); };
  // A jump from one tab to the same machine on another takes the key focus along: the button pressed is hidden now. In the
  // graph it goes to that machine's card, which Topology makes its Tab stop and brings into sight. A card that is missing or
  // under a detail that covers it takes none, so the detail does. A jump is done once: it does not come back with a remount.
  const [jump, setJump] = React.useState(null);
  const jumpTo = (t, key) => { setSelected(key); if (t === "nodes") setDrilled(true); pick(t); setJump({ t, key }); };
  React.useEffect(() => {
    if (!jump) return;
    const panel = body.current?.querySelector(`[data-network-tab="${jump.t}"]`);
    const to = panel?.querySelector(jump.t === "nodes" ? '[role="option"][aria-selected="true"], .tasty-drilldown__backbar button' : `[data-workflow-node="${CSS.escape(jump.key)}"] button`);
    (to && !to.closest("[inert]") ? to : panel?.querySelector("[data-graph-drawer] button"))?.focus({ preventScroll: true });
    setJump(null);
  }, [jump]);
  const ready = network.read === "ready" && network.role === "master";
  // a machine that is gone from the network leaves no selection behind; a failed attempt's map keeps its own
  const known = ready && [network.graph, network.attempt && network.attempt.graph].some((g) => g && machines(g).some((n) => n.key === selected));
  const sel = known ? selected : null;
  const shared = { network, lang, selected: sel, onSelect: setSelected };
  const panels = {
    configure: () => <ConfigureTab {...shared} fields={fields} onFields={setFields} view={view} onView={setView} onConfigure={(v) => { setView("current"); if (onConfigure) onConfigure(v); }} onOpenNode={(key) => jumpTo("nodes", key)} jump={jump && jump.t === "configure" ? jump : null} focusedField={focusedField} narrow={narrow} still={still} />,
    nodes: () => <NodesTab {...shared} onOpenGraph={(key) => { setView("current"); jumpTo("configure", key); }} onCopy={onCopy} narrow={narrow} drilled={drilled} onDrill={setDrilled} listFocused={listFocused} />,
    network: () => <ResourcesTab {...shared} shown={tab === "network"} narrow={narrow} />,
  };
  const close = nwt("close", lang);
  return (
    <Scrim onClose={onClose}>
      <NetworkCss />
      <div ref={win} data-network-window="" lang={lang} role="dialog" aria-label={nwt("title", lang)} style={{ position: "relative", boxSizing: "content-box", width: "var(--tasty-network-window-width)", height: "var(--tasty-network-window-height)", display: "flex", flexDirection: "column",
        background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)", textAlign: "left", ...style }}>
        <div data-network-header="" style={{ boxSizing: "border-box", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", height: "var(--tasty-network-header-height)", flex: "none", paddingLeft: "var(--tasty-network-header-pad-left)", paddingRight: "var(--tasty-network-header-pad-right)",
          borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
          {/* the plugins header's left group: it scrolls sideways when the window is narrow and brings the focused tab, with its ring, into view */}
          <div className="tasty-scroll" data-network-header-start="" style={{ flex: "1 1 0", minWidth: 0, overflowX: "auto", overflowY: "hidden", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
            paddingBlock: `calc(${REACH})`, marginBlock: `calc(-1 * (${REACH}))`, paddingInline: `calc(${REACH} + 1 * var(--tasty-border-width))`, marginInline: `calc(-1 * (${REACH} + 1 * var(--tasty-border-width)))`,
            scrollPaddingInline: `calc(${REACH} + 1 * var(--tasty-border-width))` }} onFocus={(e) => e.target.scrollIntoView({ block: "nearest", inline: "nearest" })}>
            <span data-ink-grade="none" data-ink-why="ornament" style={{ display: "inline-flex", flex: "none", color: "var(--tasty-network-header-glyph)", marginRight: "var(--tasty-space-xs)" }}><Icon name="network" size="var(--tasty-icon-size-md)" /></span>
            <span style={{ flex: "none", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-bold)", color: "var(--tasty-text-primary)", letterSpacing: "var(--tasty-letter-spacing-ui)" }}>{nwt("title", lang)}</span>
            <span style={{ flex: "none", width: "var(--tasty-border-width)", height: "var(--tasty-plugins-header-divider-height)", background: "var(--tasty-separator)", margin: "0 var(--tasty-space-sm)" }} />
            <div style={{ flex: "none", display: "flex", gap: "var(--tasty-plugins-tab-gap)" }}>
              {TABS.map(([t, key]) => <PluginsSeg key={t} value={t} label={nwt(key, lang)} on={tab === t} hover={tab !== t && (hoverTab || pointer) === t} onPick={pick} onPointer={setPointer} />)}
            </div>
          </div>
          {!osClose && <span style={{ flex: "none", width: "var(--tasty-control-height)" }} />}
        </div>
        <div ref={body} style={{ position: "relative", flex: 1, minHeight: 0 }}>
          {ready ? TABS.filter(([t]) => seen.includes(t)).map(([t]) => (
            // hidden, not removed: a hidden panel keeps its size and scroll and takes no key
            <div key={t} data-network-tab={t} style={{ position: "absolute", inset: 0, display: "flex", visibility: t === tab ? undefined : "hidden" }}>{panels[t]()}</div>
          )) : <div style={{ position: "absolute", inset: 0, display: "flex" }}><NetworkInstead network={network} lang={lang} onRetry={onRetryRead} /></div>}
        </div>
        {/* Tab goes tabs, body, close: the button stands last in the document and is drawn in the header */}
        {!osClose && (
          <div style={{ position: "absolute", top: 0, right: "var(--tasty-network-header-pad-right)", height: "calc(var(--tasty-network-header-height) - var(--tasty-border-width))", display: "flex", alignItems: "center" }}>
            <IconButton aria-label={close} title={close} onClick={onClose}><Icon name="close" /></IconButton>
          </div>
        )}
      </div>
    </Scrim>
  );
}

// The sample behind the live window. A configuration ends by itself after runMs, whether or not the window is open.
export function useSampleNetwork(initial, runMs = 5000) {
  const [network, dispatch] = React.useReducer(networkReducer, initial, (s) => s || initialNetwork());
  const run = network.run && network.run.id;
  React.useEffect(() => {
    if (!run) return undefined;
    const t = setTimeout(() => dispatch({ type: "finish" }), runMs);
    return () => clearTimeout(t);
  }, [run, runMs]);
  return [network, dispatch];
}
