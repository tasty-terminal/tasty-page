// Tasty Gallery — Overlays · Windows › Network window (2026-12-28).
// Kit: ui_kits/terminal/overlays/network_window.jsx (the window), network_tabs.jsx (its three tabs), network_model.js (what
// each state means, and the sample). Copy: network_window_copy.js. Tokens: --tasty-network-*.
import React from "react";
import { Button, Icon, Switch, Tag } from "../../components/index.js";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { mirrorPseudoStates } from "../parts/state-grid.jsx";
import { ToolsMenuFrame } from "../parts/overlay-frames.jsx";
import { ToolsMenu } from "../../ui_kits/terminal/overlays/tools_menu.jsx";
import { PluginsWindow } from "../../ui_kits/terminal/overlays/plugins_window.jsx";
import { NetworkWindow, useSampleNetwork } from "../../ui_kits/terminal/overlays/network_window.jsx";
import { REACH_KINDS, ReachMark } from "../../ui_kits/terminal/overlays/network_tabs.jsx";
import { NETWORK_WINDOW_COPY, nwt } from "../../ui_kits/terminal/overlays/network_window_copy.js";
import {
  ID, START, after, axis, budgetsNetwork, cycleNetwork, failedLinkNetwork, initialNetwork, longNetwork, manyNetwork, multipathNetwork, reachVariant, readAt, resultsNetwork,
  unconfiguredNetwork, unidentifiedNetwork,
} from "../../ui_kits/terminal/overlays/network_model.js";

const noop = () => {};
const LANGS = ["en", "ko", "ja", "zh-Hans"];
const MIN_SIZE = { width: "var(--tasty-network-window-min-width)", height: "var(--tasty-network-window-min-height)" };
// the smallest window at UI scale 1.6 has this width left for its content
const NARROW_SIZE = { width: "var(--tasty-narrow-window-specimen-width)", height: "var(--tasty-network-window-height)" };
const outer = (v) => `calc(${v} + 2 * var(--tasty-border-width))`;
const col = { display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)", minWidth: 0 };
const cap = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };

// The kit window in a box of its own size. A frame is a picture, so what it holds is inert.
function Win({ theme, size, network, ...props }) {
  const { width = "var(--tasty-network-window-width)", height = "var(--tasty-network-window-height)" } = size || {};
  return (
    <div data-theme={theme} inert="" style={{ position: "relative", flex: "none", width: outer(width), height: outer(height), pointerEvents: "none" }}>
      <NetworkWindow network={network || initialNetwork()} onClose={noop} style={size} still {...props} />
    </div>
  );
}

// ── The sample's states ─────────────────────────────────────────────
const ROUND = { type: "round" };
const HUB_DOWN = after(initialNetwork(), { type: "down", id: ID.hub }, ROUND, ROUND, ROUND);
const HUB_BACK = after(HUB_DOWN, { type: "up", id: ID.hub }, ROUND);
const RUNNING = after(initialNetwork(), { type: "configure" });
const CONFIGURED = after(RUNNING, { type: "finish" }, ROUND);
const FIRST = after(RUNNING, { type: "finish" });
const TRANSIENT = after(initialNetwork(), { type: "down", id: ID.desk }, ROUND);
const FAILED = after(initialNetwork(), { type: "failNext" }, { type: "configure" }, { type: "finish" });
// status data missing as a whole map, or only for the hub
const NO_STATUS = [["null", "the whole map is null"], ["undefined", "the whole map is undefined"], ["empty", "the map is empty"], ["missing", "only the hub has no entry"]];
const noStatus = (network, mode) => reachVariant(network, mode === "missing" ? { missing: ID.hub } : mode);
const LONG_READ = "network.toml: line 14: expected a string for the machine address, found a table";
const zero = readAt(START, axis(0, 1000, 0), axis(0, 0, 0));
const over = readAt(START, axis(8000, 7500, 1500), axis(16384, 12288, 6144));
const RESOURCES = {
  unlimited: budgetsNetwork({ [ID.desk]: readAt(START, axis(null, 2000, 1000), axis(16384, 4096, 2048)) }),
  zero: budgetsNetwork({ [ID.desk]: zero }),
  over: budgetsNetwork({ [ID.desk]: over }),
  partial: budgetsNetwork({ [ID.laptop]: { status: "failed", at: START, reason: "no answer in 5s", cpu: null, memory: null }, [ID.render]: { status: "loading" } }),
  stale: after(initialNetwork(), { type: "budgetDown", id: ID.desk }, ROUND),
  refreshing: budgetsNetwork({ [ID.desk]: { ...readAt(START, axis(8000, 2000, 1000), axis(16384, 4096, 2048)), status: "loading" } }),
};

// ── Live ────────────────────────────────────────────────────────────
// Tools opens the menu, Network… the window, as a host runs them. What the window shows is held outside it, so a
// configuration goes on while it is closed. The controls under the box stand in for the machines.
function LiveNetwork() {
  const [network, dispatch] = useSampleNetwork();
  const [status, setStatus] = React.useState("given");
  const [open, setOpen] = React.useState(true);
  const [anchor, setAnchor] = React.useState(null);
  const box = React.useRef(null), btn = React.useRef(null), frame = React.useRef(null), strip = React.useRef(null);
  const focusTools = () => { const b = btn.current?.querySelector("button"); if (b) b.focus({ preventScroll: true }); };
  const room = React.useCallback(() => ({ top: 0, left: 0, right: box.current ? box.current.clientWidth : 0, bottom: box.current ? box.current.clientHeight : 0 }), []);
  const menu = (e) => {
    const el = box.current, b = el.getBoundingClientRect(), r = e.currentTarget.getBoundingClientRect();
    const x0 = b.left + el.clientLeft, y0 = b.top + el.clientTop;
    setAnchor((a) => (a ? null : { top: r.top - y0, bottom: r.bottom - y0, left: r.left - x0, right: r.right - x0, width: r.width, height: r.height }));
  };
  const run = () => {
    setAnchor(null);
    setOpen(true);
    // open already: the window comes to the front, which here means it takes the key focus
    requestAnimationFrame(() => { const t = frame.current?.querySelector("[data-network-header] button"); if (t) t.focus({ preventScroll: true }); });
  };
  // On a page narrower than the window the strip around it scrolls. The graph moves the key focus without scrolling, so the
  // strip follows it here. A press moves nothing: what is under the pointer stays there.
  const follow = (e) => {
    const t = e.target;
    if (!t.matches(":focus-visible")) return;
    requestAnimationFrame(() => {
      if (!strip.current) return;
      const s = strip.current.getBoundingClientRect(), r = t.getBoundingClientRect(), ring = 8;
      if (r.left < s.left + ring) strip.current.scrollLeft -= s.left + ring - r.left;
      else if (r.right > s.right - ring) strip.current.scrollLeft += Math.min(r.right - s.right + ring, r.left - s.left - ring);
    });
  };
  const close = () => { setOpen(false); requestAnimationFrame(focusTools); };
  const cut = network.down.includes(ID.hub), budget = network.budgetDown.includes(ID.desk);
  const sm = (label, action, disabled) => <Button size="sm" disabled={disabled} onClick={() => dispatch(action)}>{label}</Button>;
  return (
    <div data-network-live="" style={{ ...col, gap: "var(--tasty-space-md)", width: "100%" }}>
      <div ref={strip} onFocus={follow} style={{ overflowX: "auto" }} className="tasty-scroll">
        <div ref={box} style={{ position: "relative", width: "calc(var(--tasty-network-window-width) + 2 * var(--tasty-space-lg))", height: "calc(var(--tasty-network-window-height) + var(--tasty-network-live-specimen-tools-room))", overflow: "hidden", background: "var(--tasty-bg-app)",
          border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
          <div ref={frame} style={{ position: "absolute", top: "var(--tasty-space-lg)", left: "var(--tasty-space-lg)", width: outer("var(--tasty-network-window-width)"), height: outer("var(--tasty-network-window-height)"), marginLeft: "calc(-1 * var(--tasty-border-width))" }}
            onKeyDown={(e) => { if (e.key === "Escape" && !e.defaultPrevented) { e.stopPropagation(); close(); } }}>
            {open && <NetworkWindow network={noStatus(network, status)} onClose={close} onConfigure={() => dispatch({ type: "configure" })} onRetryRead={() => dispatch({ type: "read", read: "ready" })} onCopy={(id) => { if (navigator.clipboard) navigator.clipboard.writeText(id).catch(noop); }} />}
          </div>
          <div ref={btn} style={{ position: "absolute", left: "var(--tasty-space-lg)", bottom: "var(--tasty-space-sm)", width: "var(--tasty-network-live-specimen-tools-width)" }}>
            <Button variant="ghost" size="sm" block leadingIcon={<Icon name="tools" />} style={{ justifyContent: "flex-start" }} onClick={menu}>Tools</Button>
          </div>
          {anchor && <ToolsMenu anchor={anchor} bounds={room} hostRuns={["network"]} onClose={() => { setAnchor(null); focusTools(); }} onAction={run} />}
        </div>
      </div>
      <div role="group" aria-label="Specimen controls" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
        <span className="g-cap" style={cap}>Specimen controls · not part of the window · clock {String(Math.floor(network.now / 60)).padStart(2, "0")}:{String(network.now % 60).padStart(2, "0")}</span>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          {sm("Cut the hub", { type: "down", id: ID.hub }, cut)}
          {sm("Bring the hub back", { type: "up", id: ID.hub }, !cut)}
          {sm("One round of checks", ROUND)}
          {sm("Finish configuring now", { type: "finish" }, !network.run)}
          {sm("Change desk's amounts", { type: "load" })}
          <Switch checked={network.failNext} onChange={() => dispatch({ type: "failNext" })} label="Next configuration fails" />
          <Switch checked={budget} onChange={() => { dispatch({ type: "budgetDown", id: ID.desk }); dispatch(ROUND); }} label="desk's budget can't be read" />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <span className="g-cap" style={cap}>this computer is</span>
          {["master", "hub", "leaf"].map((role) => <Button key={role} size="sm" variant={network.role === role ? "primary" : "secondary"} aria-pressed={network.role === role} onClick={() => dispatch({ type: "role", role })}>{role}</Button>)}
        </div>
        <div role="group" aria-label="status data" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <span className="g-cap" style={cap}>status data</span>
          {[["given", "given"], ["null", "null"], ["undefined", "undefined"], ["empty", "{}"], ["missing", "no entry for the hub"]].map(([mode, label]) => <Button key={mode} size="sm" variant={status === mode ? "primary" : "secondary"} aria-pressed={status === mode} onClick={() => setStatus(mode)}>{label}</Button>)}
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          {sm("Never configured", { type: "reset", state: unconfiguredNetwork() })}
          {sm("Reset", { type: "reset", state: initialNetwork() })}
        </div>
      </div>
    </div>
  );
}

// ── Header frames ───────────────────────────────────────────────────
// Only the header band of a window, cut from the window itself.
const Crop = ({ width = "var(--tasty-network-window-width)", children }) => (
  <div style={{ position: "relative", width: outer(width), maxWidth: "none", height: "var(--tasty-network-header-specimen-height)", overflow: "hidden" }}>{children}</div>
);
function Focused({ pick, children }) {
  const ref = React.useRef(null);
  React.useEffect(() => { mirrorPseudoStates(); const el = ref.current && pick(ref.current); if (el) el.setAttribute("data-force", "focus"); });
  return <div ref={ref}>{children}</div>;
}
const tabNamed = (name) => (root) => [...root.querySelectorAll("[data-network-header] button")].find((b) => b.textContent.trim() === name);
const cardOf = (key) => (root) => root.querySelector(`[data-workflow-node="${key}"] button`);
// A narrow header scrolled to its last tab, as focus on that tab leaves it.
function ScrolledHeader() {
  const ref = React.useRef(null);
  React.useEffect(() => { const el = ref.current?.querySelector("[data-network-header-start]"); if (el) el.scrollLeft = el.scrollWidth; });
  return <div ref={ref}><Crop width="var(--tasty-network-header-specimen-narrow-width)"><Win size={{ width: "var(--tasty-network-header-specimen-narrow-width)", height: MIN_SIZE.height }} initialTab="network" /></Crop></div>;
}

const cell = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", textAlign: "left", verticalAlign: "top", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" };
const NOTE = <Note>This site draws the window in the page over a scrim, with a border, a radius and a shadow. In the app it is an OS window, so its frame and shadow are the system's.</Note>;

function WindowSpec() {
  return (
    <Spec id="network-window" title="Network window"
      when={<><b>Tools › Network…</b> opens this <b>OS window</b>. It configures the network of machines Tasty hands work to, shows how they are connected and whether each responds, and what each one's resource budget holds. It is <b>not</b> Remote connections: that window keeps addresses and logins, this one shows the machines that take work.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}><LiveNetwork /></Stage>
      <Views>
        <View name="network-tools-menu" label="Tools menu: Network… right after Remote connections…"><ToolsMenuFrame active={nwt("tools_menu_item")} /></View>
        <View name="network-window-min-size" label="the smallest size, 640 × 360: the Configure tab scrolls, the graph keeps its lowest height" wide>
          <div style={col}>{["configure", "nodes", "network"].map((t) => <Win key={t} size={MIN_SIZE} network={HUB_DOWN} initialTab={t} initialSelected={ID.hub} />)}</div>
        </View>
        {LANGS.filter((l) => l !== "en").map((lang) => (
          <View key={lang} name={`network-window-${lang}`} label={`${lang}: the three tabs, a failed configuration and a computer that is not the master`} wide>
            <div style={col}>
              <Win lang={lang} network={HUB_DOWN} initialSelected={ID.render} />
              <Win lang={lang} network={HUB_DOWN} initialTab="nodes" initialSelected={ID.hub} />
              <Win lang={lang} network={RESOURCES.stale} initialTab="network" />
              <Win lang={lang} network={FAILED} />
              <Win lang={lang} size={MIN_SIZE} network={initialNetwork({ role: "hub" })} />
            </div>
          </View>
        ))}
        <View name="network-window-themes" label="Mocha and Latte: the three tabs with the hub silent" wide>
          <div style={col}>{["mocha", "latte"].map((th) => (
            <React.Fragment key={th}>
              <Win theme={th} network={HUB_DOWN} initialSelected={ID.hub} />
              <Win theme={th} network={HUB_DOWN} initialTab="nodes" initialSelected={ID.hub} listFocused />
              <Win theme={th} network={RESOURCES.over} initialTab="network" />
            </React.Fragment>
          ))}</div>
        </View>
        <View name="network-window-copy" label="the window's words in en, ko, ja and zh-Hans" wide>
          <table style={{ borderCollapse: "collapse" }}>
            <thead><tr><th style={cell}>key</th>{LANGS.map((l) => <th key={l} style={cell}>{l}</th>)}</tr></thead>
            <tbody>{Object.entries(NETWORK_WINDOW_COPY).map(([k, v]) => (
              <tr key={k}><td style={{ ...cell, fontFamily: "var(--tasty-font-mono)" }}>{k}</td>{LANGS.map((l) => <td key={l} lang={l} style={cell}>{v[l]}</td>)}</tr>
            ))}</tbody>
          </table>
        </View>
      </Views>
      <Meta
        specs={[
          ["window", "OS window, as Settings and Plugins · one at a time · opens at 880 × 560 inside, never smaller than 640 × 360 · the UI scale applies inside"],
          ["opened by", <>the Tools row <b>Network…</b> (id <code>network</code>), right after Remote connections… · no toolbar item, command or default key</>],
          ["open already", "the row brings the window to the front"],
          ["closing", "the OS close button, the header's button, Esc · an open detail takes the first Esc · key focus returns to where it was · a configuration goes on"],
          ["tabs", "Configure (first), Nodes, Network · changing tab keeps the configuration, the selected machine, the fields and each tab's scroll and zoom"],
          ["Tab order", "the three tabs, the body, the close button · the graph and the list are one stop each: arrows, Home and End move inside them"],
          ["selection", "one machine, shared by the tabs · Show in Nodes and Show in Configure graph carry it and the key focus over"],
          ["who may open it", "any computer · on a hub or a leaf every tab shows the one state that says the master configures the network"],
          ["narrow", "below 560 wide inside (640 at a UI scale over 114%): Nodes drills down, the resource rows stack, the header's left group scrolls"],
          ["language", "every word is a key in network_window_copy.js · machine names, IDs, reasons and labels are shown as given"],
        ]}
        tokens={[
          { tok: "--tasty-network-window-width", use: "opening width" }, { tok: "--tasty-network-window-height", use: "opening height" },
          { tok: "--tasty-network-window-min-width", use: "smallest width" }, { tok: "--tasty-network-window-min-height", use: "smallest height" },
          { tok: "--tasty-network-narrow-below", use: "narrow layout under this width" },
        ]} />
      {NOTE}
      <Do><b>Do</b> say which of two facts a word is about: what configuring found, or whether the machine responds now.</Do>
      <Dont><b>Don't</b> draw a chart over time here, or take an amount for a measurement of the machine.</Dont>
    </Spec>
  );
}

function HeaderSpec() {
  return (
    <Spec id="network-window-header" title="Network window — header"
      when={<>The Plugins window's header band with this window's glyph, title and three tabs. The tabs are the same part (<code>PluginsSeg</code>). No filter and no count.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
        <div className="tasty-scroll" style={{ ...col, width: "100%", overflowX: "auto" }}>
          <span className="g-cap" style={cap}>network</span><Crop><Win /></Crop>
          <span className="g-cap" style={cap}>plugins, for comparison</span>
          <Crop width="var(--tasty-plugins-window-width)"><div inert="" style={{ position: "relative", width: "var(--tasty-plugins-window-width)", height: "var(--tasty-plugins-window-height)" }}><PluginsWindow onClose={noop} onFlash={noop} onConfigure={noop} /></div></Crop>
        </div>
      </Stage>
      <Views>
        <View name="network-header-hover" label="the pointer on Nodes" wide><Crop><Win hoverTab="nodes" /></Crop></View>
        <View name="network-header-focus" label="key focus on Nodes, and on the open tab" wide>
          <div style={col}>
            <Focused pick={tabNamed("Nodes")}><Crop><Win /></Crop></Focused>
            <Focused pick={tabNamed("Configure")}><Crop><Win /></Crop></Focused>
          </div>
        </View>
        <View name="network-header-os-close" label="the OS title bar has a close button: none in the header" wide><Crop><Win osClose /></Crop></View>
        <View name="network-header-narrow" label="too narrow for the tabs: the left group scrolls, here to the last tab"><ScrolledHeader /></View>
      </Views>
      <Meta
        specs={[
          ["band", "height 48, bg-sidebar, 1px rule below · padding 20 left and 16 right counted from the window's outer edge"],
          ["order", "glyph network, decorative · title 14 bold · 1 × 20 divider · Configure, Nodes, Network · close IconButton"],
          ["tab", "press, Enter or Space opens it · the arrows do not change tab"],
          ["close", "only when the OS title bar has none or that can't be told (plugins-header-close)"],
          ["narrow", "glyph, title and tabs scroll sideways as one group · the focused tab comes into view with its ring · the close button stays"],
        ]}
        tokens={[
          { tok: "--tasty-network-header-height", use: "band" }, { tok: "--tasty-network-header-pad-left", use: "before the glyph" },
          { tok: "--tasty-network-header-pad-right", use: "after the button" }, { tok: "--tasty-network-header-glyph", use: "glyph", color: "var(--tasty-network-header-glyph)" },
        ]} />
    </Spec>
  );
}

function ConfigureSpec() {
  const frames = [
    ["network-initial", "configured before, one machine silent", initialNetwork()],
    ["network-configuring", "configuring: the fields and the button are off, the graph from before stays readable", RUNNING],
    ["network-configured", "configured again: a new time and ID, and the next round of checks came back", CONFIGURED],
    ["network-configure-failed", "configuring failed: the graph and its states are untouched, the cause stays with Retry and the failed map", FAILED],
    ["network-failed-attempt", "the failed attempt's map: not the current network, no response states", FAILED, { initialView: "attempt", initialSelected: ID.hub }],
    ["network-not-master", "this computer is a hub: every tab shows this", initialNetwork({ role: "hub" })],
    ["network-unconfigured", "never configured: this computer alone", unconfiguredNetwork()],
    ["network-read-error", "the network can't be read", initialNetwork({ read: "error", readReason: LONG_READ })],
    ["network-hub-down", "the hub stopped: it does not respond, and the machine behind it is blocked by it, not silent itself", HUB_DOWN, { initialSelected: ID.render }],
    ["network-hub-recovered", "the hub came back: one round later both respond, with no configuration in between", HUB_BACK, { initialSelected: ID.render }],
    ["network-first-observation", "just configured: the machines connected directly are not checked yet", FIRST, { initialSelected: ID.desk }],
    ["network-transient-failure", "one failed check on desk: temporary, it still counts as reachable", TRANSIENT, { initialSelected: ID.desk }],
    ...NO_STATUS.map(([mode, what]) => [`network-no-status-${mode}`, `the current network with no status data for the hub: ${what}`, noStatus(initialNetwork(), mode), { initialSelected: ID.hub }]),
    ["network-no-status-with-failed-attempt", "a failed configuration and no status data: the current network says No status data", noStatus(FAILED, "null"), { initialSelected: ID.hub }],
    ["network-failed-attempt-no-status", "the same on the failed attempt's map: it has no response states, whatever the status data", noStatus(FAILED, "null"), { initialView: "attempt", initialSelected: ID.hub }],
    ["network-multipath", "one machine on two hubs' lists: one card, +1 name, a dashed second link", multipathNetwork()],
    ["network-unidentified", "two targets with no device ID and the same name: two cards, each under the list it is on", unidentifiedNetwork()],
    ["network-cycle", "links that lead back: drawn as links, no machine twice", cycleNetwork()],
    ["network-link-failed", "a failed link beside a working path: the machine still responds", failedLinkNetwork(), { initialSelected: ID.render }],
    ["network-results", "machines configuring did not connect: their result stands where the response state would", resultsNetwork(), { initialSelected: "00000001-1c2d-4e3f-8a9b-0c1d2e3f4a5b" }],
    ["network-many", "sixteen machines: the graph fits by zooming out, the minimap shows", manyNetwork()],
    ["network-node-selected", "a machine selected", initialNetwork(), { initialSelected: ID.desk }],
    ["network-input-invalid", "601 seconds and 63 KiB: out of range, so configuring can't start", initialNetwork(), { initialFields: { timeout: "601", size: "63" } }],
  ];
  return (
    <Spec id="network-window-configure" title="Network window — Configure"
      when={<>The master starts a configuration here and reads its outcome in the graph. <b>Configuring</b> asks every machine once and records who is connected and how. <b>Checks</b> run on their own afterwards and change only whether a machine responds.</>}>
      <Views>
        {frames.map(([name, label, network, props]) => <View key={name} name={name} label={label} wide><Win network={network} {...props} /></View>)}
        <View name="network-card-focus" label="key focus on a card, and on the selected card: the ring stands outside the selection" wide>
          <div style={col}>
            <Focused pick={cardOf(ID.desk)}><Win /></Focused>
            <Focused pick={cardOf(ID.desk)}><Win initialSelected={ID.desk} /></Focused>
          </div>
        </View>
      </Views>
      <Meta
        specs={[
          ["Response timeout", "whole seconds, 1 to 600, 10 at first · how long configuring waits for each response"],
          ["Maximum response size", "whole KiB, 64 to 1024, 1024 at first, which also reads = 1 MiB"],
          ["out of range", "Input invalid, the range under it in danger, the button off · Enter does nothing · the value is never moved into range"],
          ["start", "Configure network (primary) or Enter in a field · one at a time"],
          ["running", "Spinner with the configuration ID, no progress number since the app has none · fields and button off · the key focus waits on the status line and returns to the button"],
          ["success", "replaces the graph, its time and its ID · clears the failed attempt"],
          ["failure", "cause, time and ID in a row over the graph, with Retry and View failed configuration · the current graph and its states do not change"],
          ["failed map", "its own view under a strip that says so · no response state, whether or not there is status data, and no jump to Nodes"],
          ["no status data", "on the current network only: the card, the detail, the count and the other tabs say No status data for a connected machine · the master and machines not connected keep their own state"],
          ["counts", "one tag per response state, a machine once by device ID · the master is in none · a press selects the next machine in that state and brings it into sight · the key focus stays on the count, and Esc there closes the detail · under 560 wide the detail takes the focus"],
          ["graph", <>the workflow canvas, top down, the master on top · solid with an arrow: the path in use · dashed: another link found · dashed in danger with a cross: a failed link · the legend names those present</>],
          ["card", "168 × 48 · name (ellipsis, whole in the tooltip), +n more names, role · mark and words of the response state, or the configuration result when it was not connected · dashed border: no device ID"],
          ["unidentified", "one card per list and name, under the machine whose list it is on"],
          ["keys in the graph", "Up to the machine above, Down to the first below, Left and Right along the row, Home and End · Enter or Space selects · Esc closes the detail"],
          ["detail", "path, response with its times and reason, configuration result and its detail, device ID, every name, Show in Nodes · a failed map has the same rows · covers the canvas when the window is under 560 wide (network-narrow-below), and then takes the key focus while the cards and zoom buttons take none; closing it returns the focus to the card"],
          ["small window", "the tab scrolls and the canvas keeps 240"],
        ]}
        tokens={[
          { tok: "--tasty-network-canvas-min-height", use: "lowest canvas" }, { tok: "--tasty-network-layer-gap", use: "between two rows of cards" },
          { tok: "--tasty-network-edge-flow", use: "path in use", color: "var(--tasty-network-edge-flow)" }, { tok: "--tasty-network-edge-link", use: "other link", color: "var(--tasty-network-edge-link)" },
          { tok: "--tasty-network-edge-failed", use: "failed link and its cross", color: "var(--tasty-network-edge-failed)" },
          { tok: "--tasty-network-edge-dash", use: "dash" }, { tok: "--tasty-network-edge-dash-gap", use: "gap" },
        ]} />
      <Do><b>Do</b> keep the current network on screen when a configuration fails.</Do>
      <Dont><b>Don't</b> mark a machine as silent because one link to it failed, or because the hub above it did.</Dont>
    </Spec>
  );
}

function NodesSpec() {
  return (
    <Spec id="network-window-nodes" title="Network window — Nodes"
      when={<>Every machine in the network with everything known about it. A machine that is silent, unidentified or not connected <b>stays in the list</b>.</>}>
      <Views>
        <View name="network-nodes" label="a machine behind a silent hub, the list focused" wide><Win network={HUB_DOWN} initialTab="nodes" initialSelected={ID.render} listFocused /></View>
        <View name="network-nodes-no-status" label="no status data at all: every connected machine says so, in the list and in its details" wide><Win network={noStatus(initialNetwork(), "null")} initialTab="nodes" initialSelected={ID.hub} /></View>
        <View name="network-nodes-unidentified" label="a target with no device ID: only what its list gives" wide><Win network={unidentifiedNetwork()} initialTab="nodes" initialSelected={`?${ID.hub}/nas`} /></View>
        <View name="network-nodes-results" label="a machine that rejected this master: the result can change after configuring" wide><Win network={resultsNetwork()} initialTab="nodes" initialSelected="00000001-1c2d-4e3f-8a9b-0c1d2e3f4a5b" /></View>
        <View name="network-nodes-long-names" label="long names, labels and reason: the details wrap them whole, a name in the list ends in an ellipsis" wide><Win network={longNetwork()} initialTab="nodes" initialSelected={ID.laptop} /></View>
        <View name="network-nodes-narrow" label="400 wide: the list, then the machine over it" wide>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)" }}>
            <Win size={NARROW_SIZE} network={HUB_DOWN} initialTab="nodes" initialSelected={ID.render} />
            <Win size={NARROW_SIZE} network={HUB_DOWN} initialTab="nodes" initialSelected={ID.render} initialDrilled />
          </div>
        </View>
      </Views>
      <Meta
        specs={[
          ["list", "width 240 · mark, name, role and response state in words · by distance from the master, then name · machines off the path last"],
          ["keys", "one Tab stop · Up, Down, Home and End choose as they move and do not wrap"],
          ["detail", "response state with last success, failing since and reason · configuration result and its detail · path, machine above, hops · names on other lists · device ID with Copy · version · labels · links"],
          ["missing value", "Not provided · the last success of a machine behind a hub says that no time comes through a hub"],
          ["links", "each link that starts or ends here: direction, the name it is listed under, the result and its detail"],
          ["narrow", "DrillDown: a press or Enter opens the machine with the key focus on Back, Back or Esc returns to its row"],
        ]}
        tokens={[
          { tok: "--tasty-network-list-width", use: "list" }, { tok: "--tasty-network-list-focus-ring", use: "focused row", color: "var(--tasty-network-list-focus-ring)" },
          { tok: "--tasty-network-list-focus-ring-hover", use: "focused row under the pointer", color: "var(--tasty-network-list-focus-ring-hover)" },
        ]} />
    </Spec>
  );
}

function ResourcesSpec() {
  return (
    <Spec id="network-window-resources" title="Network window — Network"
      when={<>One table: what each machine's <b>resource budget</b> allots and how much of it is taken. The numbers are Tasty's own ledger. No traffic, no history, no totals across machines.</>}>
      <Views>
        <View name="network-resources" label="amounts, no limit on this computer, nothing in use on the hub, one over, one never read" wide><Win initialTab="network" initialSelected={ID.desk} /></View>
        <View name="network-resources-unlimited" label="desk has no CPU limit: no bar on that side" wide><Win network={RESOURCES.unlimited} initialTab="network" /></View>
        <View name="network-resources-zero-budget" label="desk is allotted 0: the amounts, no bar" wide><Win network={RESOURCES.zero} initialTab="network" /></View>
        <View name="network-resources-over" label="desk is over on both: directly started sessions are not refused" wide><Win network={RESOURCES.over} initialTab="network" /></View>
        <View name="network-resources-partial-failure" label="one row loading, one that can't be read, the others as they are" wide><Win network={RESOURCES.partial} initialTab="network" /></View>
        <View name="network-resources-stale" label="desk's last read failed: its values from before, muted and dated; desk still responds" wide><Win network={RESOURCES.stale} initialTab="network" /></View>
        <View name="network-resources-refreshing" label="desk is read again: its values from before, muted and dated, until the new ones come" wide><Win network={RESOURCES.refreshing} initialTab="network" /></View>
        <View name="network-resources-unidentified" label="machines with no device ID have no row; the line under the table says how many" wide><Win network={unidentifiedNetwork()} initialTab="network" /></View>
        <View name="network-resources-narrow" label="400 wide: each row stacks" wide><Win size={NARROW_SIZE} network={RESOURCES.stale} initialTab="network" /></View>
      </Views>
      <Meta
        specs={[
          ["rows", "one per device ID on the current graph, this computer included · same order as Nodes · the selected machine has a bar at its left"],
          ["amount", "used / allotted and the unit · used = reserved for approved work + sessions started directly, each once · the help mark gives the two parts"],
          ["CPU", "cores, 1000 millicores to one · at most two decimals, trailing zeros dropped"],
          ["memory", "GiB from 1024 MiB with at most one decimal, MiB below · each side keeps its own unit when they differ"],
          ["bar", "only when there is a budget over 0 · full and in danger past it, with the excess in words"],
          ["no limit", "the used amount, no limit in words, no bar"],
          ["budget 0", "used / 0, no bar · in use 0 of a budget: an empty bar"],
          ["reading", "each row on its own: Spinner until its first read · read again: Spinner with the time of the values from before, which stay muted with a gray bar"],
          ["can't be read", "says the budget could not be read and why · never a response state, whose mark stays by the name"],
          ["old values", "muted numbers and a gray bar, with the time they were read and why the last read failed"],
        ]}
        tokens={[
          { tok: "--tasty-progress-height", use: "bar" }, { tok: "--tasty-progress-track-bg", use: "track", color: "var(--tasty-progress-track-bg)" }, { tok: "--tasty-progress-fill-bg", use: "used", color: "var(--tasty-progress-fill-bg)" },
          { tok: "--tasty-network-bar-over", use: "over the budget", color: "var(--tasty-network-bar-over)" },
        ]} />
    </Spec>
  );
}

const VERDICTS = [
  ["self", "the master itself", "in no count"],
  ["outside", "configuring did not connect it", "counted apart; its configuration result is a tag of its own"],
  ["unknown", "connected, no status data", "there is no map at all, or it has no entry for this machine · a failed configuration's map shows no response state instead"],
  ["silent", "not reachable, no machine above named as the cause", "it was checked 3 times in a row without an answer"],
  ["blocked", "not reachable, a machine above is the cause", "names that machine"],
  ["first", "connected directly, reachable, no success and no failure recorded", "only until the first check"],
  ["retry", "connected directly, reachable, failing since a time", "1 or 2 failures in a row"],
  ["ok", "any other reachable machine", "a machine behind a hub too, though its last success is never given"],
];
const STATES = Object.keys(NETWORK_WINDOW_COPY).filter((k) => /\.state_(?!can_change|already_visited)/.test(k)).map((k) => k.replace("network_window.", ""));
function MarkRows({ theme }) {
  const grounds = [["base", "var(--tasty-bg-panel)", "var(--tasty-text-secondary)"], ["raised", "var(--tasty-surface-raised)", "var(--tasty-text-secondary)"], ["active", "var(--tasty-surface-active)", "var(--tasty-text-on-active)"]];
  return (
    <div data-theme={theme} style={{ flex: "1 1 var(--tasty-network-theme-specimen-basis)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
      {grounds.map(([g, bg, fg]) => (
        <div key={g} style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-sm) var(--tasty-space-lg)", padding: "var(--tasty-space-md)", background: bg, color: fg, fontSize: "var(--tasty-font-size-caption)" }}>
          {REACH_KINDS.map((k) => <span key={k} style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)" }}><ReachMark kind={k} ground={g} />{nwt(`reach_${k}`)}</span>)}
        </div>
      ))}
    </div>
  );
}
function ReachSpec() {
  return (
    <Spec id="network-reach-states" title="Network window — response states"
      when={<>Two facts are kept apart. The <b>configuration result</b> is what configuring found, a tag. The <b>response state</b> is whether the machine answers now, a mark with words. A machine can be connected and silent.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", width: "100%" }}>{["mocha", "latte"].map((t) => <MarkRows key={t} theme={t} />)}</div>
      </Stage>
      <Views>
        <View name="network-verdicts" label="the first line that fits decides" wide>
          <table style={{ borderCollapse: "collapse" }}>
            <thead><tr>{["", "shown", "when", "note"].map((h) => <th key={h} style={cell}>{h}</th>)}</tr></thead>
            <tbody>{VERDICTS.map(([k, when, note], i) => (
              <tr key={k}><td style={cell}>{i + 1}</td>
                <td style={{ ...cell, whiteSpace: "nowrap" }}><span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)" }}><ReachMark kind={k} />{nwt(`reach_${k}`)}</span></td>
                <td style={cell}>{when}</td><td style={cell}>{note}</td></tr>
            ))}</tbody>
          </table>
        </View>
        <View name="network-config-results" label="configuration results, Mocha and Latte" wide>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)" }}>{["mocha", "latte"].map((t) => (
            <div key={t} data-theme={t} style={{ flex: "1 1 var(--tasty-network-theme-specimen-basis)", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
              {STATES.map((k) => <Tag key={k} variant={k === "state_connected" ? "default" : "warning"}>{nwt(k)}</Tag>)}
            </div>
          ))}</div>
        </View>
      </Views>
      <Meta
        specs={[
          ["example", "the hub stops: hub and old-laptop do not respond (2), render-01 is blocked by the hub (1), desk responds (1)"],
          ["recovery", "a success ends a failure in the same round · no configuration is needed"],
          ["mark", "shape and ink differ for each state · the words stand beside it everywhere but in the resource table, where they are its tooltip and accessible name"],
          ["results that can change", "rejects this master, left the network, no longer a member: a help mark says the result can change after configuring"],
        ]} />
      <Do><b>Do</b> name the machine that blocks the path. That is where to look first.</Do>
      <Dont><b>Don't</b> show a configuration result as a response state, or color alone.</Dont>
    </Spec>
  );
}

export function NetworkWindowSection() {
  return (
    <Section id="networkwindow" title="Network window">
      <WindowSpec />
      <HeaderSpec />
      <ConfigureSpec />
      <NodesSpec />
      <ResourcesSpec />
      <ReachSpec />
    </Section>
  );
}
