import React from "react";
import { Button, CenterState, DrillDown, HelpHint, Icon, IconButton, Input, ListCtrl, Spinner, StatusDot, Tag } from "../../../components/index.js";
import { DrawerRow, DrawerRows, GraphCanvas, GraphDrawer, GraphStrip } from "./graph_view.jsx";
import { endChildEscape } from "./shared.jsx";
import { bc } from "./budget_copy.js";
import { nwt } from "./network_window_copy.js";
import { LIMITS, REACH_ORDER, axisUse, budgetState, clockText, dateText, digitsOnly, fieldValue, isSelf, judge, judgeOn, linkTarget, machines, pathTo, stepFrom, tally, topology } from "./network_model.js";

// Tasty UI kit — the three tabs of the Network window (2026-12-28): Configure (fields, the graph and what is selected in
// it), Nodes (list and detail) and Network (the resource table). network_window.jsx draws the window around them and holds
// what they share: the selected machine and the fields. What each state means is network_model.js.

// ── Marks ───────────────────────────────────────────────────────────
// A response state is a shape, an ink and words; the words stand beside the mark wherever there is room. ground: the ground
// the mark sits on. "raised" also holds on mantle under the hover wash, "hot" is a card under the pointer.
const DANGER = { base: "var(--tasty-accent-danger)", raised: "var(--tasty-accent-danger)", hot: "var(--tasty-accent-danger-raised)", active: "var(--tasty-accent-danger-on-active)" };
const WARNING = { base: "var(--tasty-accent-warning-raised)", raised: "var(--tasty-accent-warning-raised)", hot: "var(--tasty-accent-warning-raised)", active: "var(--tasty-accent-warning-on-active)" };
const QUIET = { base: "var(--tasty-text-secondary)", raised: "var(--tasty-text-secondary)", hot: "var(--tasty-text-on-active)", active: "var(--tasty-text-on-active)" };
const SUCCESS = { base: "var(--tasty-status-dot-success)", raised: "var(--tasty-status-dot-success)", hot: "var(--tasty-status-dot-success)", active: "var(--tasty-status-dot-success-active)" };
const MARKS = {
  ok: { ink: SUCCESS }, silent: { icon: "alertCircle", ink: DANGER }, blocked: { icon: "globeOff", ink: WARNING }, retry: { icon: "alertTriangle", ink: WARNING },
  first: { ink: QUIET }, unknown: { icon: "helpCircle", ink: QUIET }, outside: { ink: QUIET }, self: { ink: QUIET },
};
export const REACH_KINDS = REACH_ORDER;
export function ReachMark({ kind, ground = "base", label }) {
  const m = MARKS[kind];
  const ink = m.ink[ground];
  const dot = { width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "var(--tasty-radius-pill)" };
  return (
    <span data-reach-mark={kind} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} title={label}
      style={{ flex: "none", display: "inline-flex", alignItems: "center", justifyContent: "center", width: "var(--tasty-icon-size-sm)", height: "var(--tasty-icon-size-sm)", color: ink }}>
      {m.icon ? <Icon name={m.icon} size="var(--tasty-icon-size-sm)" />
        : kind === "ok" ? <StatusDot status="running" ground={ground === "active" ? "active" : ground === "base" ? undefined : "raised"} />
        : kind === "first" ? <span style={{ ...dot, border: "var(--tasty-border-width) solid currentColor" }} />
        : <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-border-width)", background: "currentColor" }} />}
    </span>
  );
}

const shortId = (id) => `${id.slice(0, 8)}…`;
// The name a machine goes by: the master is this computer, any other the first name a list gives it.
export const nameOf = (n, lang) => (isSelf(n) ? nwt("this_computer", lang) : n.names[0] ? n.names[0].machine : shortId(n.id));
const nameByKey = (list, key, lang) => { const n = list.find((x) => x.key === key); return n ? nameOf(n, lang) : shortId(key); };
const roleText = (n, lang) => (["master", "hub", "leaf"].includes(n.role) ? nwt(`role_${n.role}`, lang) : null);
const reachText = (j, list, lang) => (j.kind === "blocked" ? nwt("reach_blocked_by", lang, nameByKey(list, j.behind, lang)) : nwt(`reach_${j.kind}`, lang));
// membership results that can change after configuring
const CHANGES = ["rejected", "left", "no_membership"];

const caption = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" };
const muted = { ...caption, color: "var(--tasty-text-muted)" };
const row = { display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" };
const rule = "var(--tasty-border-width) solid var(--tasty-separator)";
const whole = { minWidth: 0, overflowWrap: "anywhere", wordBreak: "normal" };
const bare = { appearance: "none", border: 0, background: "transparent", padding: 0, font: "inherit", textAlign: "left", cursor: "pointer" };

// ── Configure ───────────────────────────────────────────────────────
function NumberField({ kind, text, disabled, focused, after, unit, lang, onChange, onEnter }) {
  const bad = !disabled && fieldValue(kind, text) === null;
  const { max } = LIMITS[kind];
  const label = nwt(kind === "timeout" ? "timeout_label" : "limit_label", lang);
  const range = React.useId();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
      <span style={muted}>{label}</span>
      <span style={{ ...row, gap: "var(--tasty-number-field-unit-gap)" }}>
        <Input mono value={text} disabled={disabled} invalid={bad} focused={focused} aria-invalid={bad || undefined} aria-label={label} aria-describedby={range} inputMode="numeric" maxLength={String(max).length + 1}
          onChange={(e) => onChange && onChange(digitsOnly(e.target.value))} onKeyDown={(e) => { if (e.key === "Enter" && !e.repeat && onEnter) onEnter(); }}
          style={{ width: "var(--tasty-number-field-min-width)" }} inputStyle={{ textAlign: "right" }} />
        <span style={{ ...caption, color: "var(--tasty-number-field-unit-fg)", whiteSpace: "nowrap" }}>{unit}{after && ` ${after}`}</span>
      </span>
      <span id={range} role={bad ? "alert" : undefined} style={{ ...caption, color: bad ? "var(--tasty-accent-danger-raised)" : "var(--tasty-text-muted)" }}>{nwt(kind === "timeout" ? "timeout_range" : "limit_range", lang)}</span>
    </div>
  );
}

const cardCss = `
.tasty-network-card:focus-visible { outline: var(--tasty-focus-ring-width) solid var(--tasty-border-focus); outline-offset: var(--tasty-focus-ring-offset); }
.tasty-network-card[data-selected]:focus-visible { outline-offset: calc(var(--tasty-focus-ring-width) + 2 * var(--tasty-focus-ring-offset)); }
.tasty-network-list[data-list-focused] .tasty-listctrl__row.is-selected, .tasty-network-list .tasty-listctrl__row:focus-visible {
  outline: var(--tasty-focus-ring-width) solid var(--tasty-network-list-focus-ring); outline-offset: calc(-1 * var(--tasty-focus-ring-width)); }
.tasty-network-list .tasty-listctrl__row.is-selected:focus-visible:hover { outline-color: var(--tasty-network-list-focus-ring-hover); }
`;
export const NetworkCss = () => <style>{cardCss}</style>;

// One machine in the graph, in the workflow card's box. First line name and role, second the mark and its words: the
// response state, or, for a machine configuring did not connect and on a failed attempt's map (j null), that result. The whole name is in the tooltip and the details.
function MachineCard({ node, lod, selected, j, list, tabIndex, lang, onSelect, onFocus }) {
  const [hot, setHot] = React.useState(false);
  const name = nameOf(node, lang), role = roleText(node, lang);
  const lost = !node.id;
  const kind = j ? j.kind : node.state === "connected" || isSelf(node) ? "self" : "outside";
  const words = j && j.kind !== "outside" ? nwt(j.kind === "self" ? "reach_self" : `reach_${j.kind}`, lang) : nwt(`state_${node.state}`, lang);
  const full = [name, role, lost && nwt("unidentified", lang), j ? reachText(j, list, lang) : null, node.state !== "connected" || !j ? nwt(`state_${node.state}`, lang) : null].filter(Boolean).join(" · ");
  const meta = { fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-workflow-node-meta-font-size)", whiteSpace: "nowrap", color: hot ? "var(--tasty-text-on-active)" : "var(--tasty-workflow-node-meta-fg)" };
  const ground = hot ? "hot" : "raised";
  return (
    <button type="button" className="tasty-network-card" data-selected={selected ? "" : undefined} aria-pressed={selected} aria-label={full} title={full} tabIndex={tabIndex}
      onClick={() => onSelect(node.key)} onFocus={onFocus} onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)}
      style={{ ...bare, position: "absolute", display: "flex", overflow: "hidden", width: "var(--tasty-workflow-node-width)", height: "var(--tasty-workflow-node-height)", lineHeight: "var(--tasty-line-height-ui)",
        background: "var(--tasty-workflow-node-bg)", border: `var(--tasty-border-width) ${lost ? "dashed" : "solid"} ${lost ? "var(--tasty-border-control-raised)" : "var(--tasty-workflow-node-border)"}`, borderRadius: "var(--tasty-workflow-node-radius)",
        boxShadow: selected ? "0 0 0 var(--tasty-workflow-node-selected-ring-offset) var(--tasty-workflow-canvas-bg), 0 0 0 calc(var(--tasty-workflow-node-selected-ring-offset) + var(--tasty-workflow-node-selected-ring-width)) var(--tasty-workflow-node-selected-ring)" : "none" }}>
      <span style={{ flex: "none", width: lod === "block" ? "100%" : "var(--tasty-workflow-node-bar-width)", background: MARKS[kind].ink.raised }} />
      {lod !== "block" && (
        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: "var(--tasty-workflow-node-row-gap)",
          padding: "var(--tasty-workflow-node-padding-y) var(--tasty-workflow-node-padding-x)", background: hot ? "var(--tasty-workflow-node-hover-bg)" : "transparent" }}>
          <span style={{ ...row, minWidth: 0 }}>
            {lod === "compact" && <ReachMark kind={kind} ground={ground} />}
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-workflow-node-name-font-size)", fontWeight: "var(--tasty-font-weight-medium)",
              color: hot ? "var(--tasty-text-on-active)" : "var(--tasty-workflow-node-fg)" }}>{name}</span>
            {node.names.length > 1 && <span style={meta}>+{node.names.length - 1}</span>}
            <span style={meta}>{lost ? nwt("unidentified", lang) : role}</span>
          </span>
          {lod === "full" && (
            <span style={{ ...row, gap: "var(--tasty-space-xs)", minWidth: 0 }}>
              <ReachMark kind={kind} ground={ground} />
              <span style={{ ...meta, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{words}</span>
            </span>
          )}
        </span>
      )}
    </button>
  );
}

const DASH = "var(--tasty-network-edge-dash) var(--tasty-network-edge-dash-gap)";
const EDGE = { flow: { color: "var(--tasty-network-edge-flow)" }, link: { color: "var(--tasty-network-edge-link)", dash: DASH }, failed: { color: "var(--tasty-network-edge-failed)", dash: DASH } };
const Cross = ({ style }) => (
  <span style={{ display: "inline-flex", background: "var(--tasty-workflow-canvas-bg)", color: "var(--tasty-network-edge-failed)", ...style }}><Icon name="close" size="var(--tasty-icon-size-sm)" /></span>
);
function Legend({ kinds, lang }) {
  return (
    <div style={{ flex: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-xs) var(--tasty-space-lg)", padding: "var(--tasty-space-xs) var(--tasty-space-lg)", borderTop: rule, background: "var(--tasty-bg-panel)" }}>
      {kinds.map((k) => (
        <span key={k} style={{ ...row, ...muted, gap: "var(--tasty-space-sm)" }}>
          <span aria-hidden="true" style={{ position: "relative", display: "inline-flex", alignItems: "center", justifyContent: "center", width: "var(--tasty-network-legend-line-width)", height: "var(--tasty-icon-size-sm)" }}>
            <svg width="32" height="2" style={{ position: "absolute" }}><path d="M0 1H32" fill="none" stroke={EDGE[k].color} strokeWidth="1" style={EDGE[k].dash ? { strokeDasharray: EDGE[k].dash } : undefined} /></svg>
            {k === "failed" && <Cross style={{ position: "relative" }} />}
          </span>
          {nwt(`legend_${k}`, lang)}
        </span>
      ))}
    </div>
  );
}

const minuteOr = (v, lang) => (v == null ? nwt("not_provided", lang) : clockText(v));
// The rows the response state brings: when the last check succeeded, since when checks fail and why.
function reachRows(n, j, reach, lang) {
  if (!j || ["self", "outside", "unknown"].includes(j.kind)) return [];
  const r = reach && reach[n.id];
  if (!r) return [];
  return [
    [nwt("field_last_success", lang), n.depth > 1 ? nwt("via_hub_no_time", lang) : minuteOr(r.last, lang)],
    ...(r.since != null ? [[nwt("field_failing_since", lang), clockText(r.since)], [nwt("field_reason", lang), r.reason || nwt("not_provided", lang)]] : []),
  ];
}
// What the other machines' lists say of a machine: its name on each, and the detail of each link into it that has one.
const nameLines = (n, list, lang) => (n.names.length ? n.names.map((x) => <div key={x.hub + x.machine} style={whole}>{nwt("name_on", lang, x.machine, nameByKey(list, x.hub, lang))}</div>) : nwt("not_provided", lang));
const intoDetails = (graph, n) => graph.links.filter((l) => linkTarget(l) === n.key && l.detail).map((l) => l.detail);
const pathText = (list, key, lang) => { const p = pathTo(list, key); return p ? p.map((k) => nameByKey(list, k, lang)).join(" → ") : nwt("not_provided", lang); };
const ReachLine = ({ j, list, lang }) => (j
  ? <span style={{ display: "inline-flex", alignItems: "flex-start", gap: "var(--tasty-space-xs)" }}><ReachMark kind={j.kind} /><span style={whole}>{reachText(j, list, lang)}</span></span>
  : <span style={whole}>{nwt("reach_none", lang)}</span>);
const StateTag = ({ node, lang }) => (
  <span style={{ ...row, display: "inline-flex", flexWrap: "wrap", gap: "var(--tasty-help-hint-gap)" }}>
    <Tag variant={node.state === "connected" ? "default" : "warning"}>{nwt(`state_${node.state}`, lang)}</Tag>
    {CHANGES.includes(node.state) && <HelpHint label={nwt("state_can_change", lang)} />}
  </span>
);

// A row of the graph's detail. The longest labels wrap, so the value keeps the wider side and a result tag is never cut.
const DetailRow = ({ k, v }) => <DrawerRow k={<span style={{ display: "block", maxWidth: "var(--tasty-network-detail-label-max-width)" }}>{k}</span>} v={v} wrap />;

// The graph of the current network or of a failed attempt. view says which: only a failed attempt has no response states. A
// current network without status data (reach missing) still has one for every machine. One Tab stop: the arrows walk the cards,
// Home and End go to the first and last, Enter and Space select. An open detail takes Esc before the window does. In a narrow
// window it covers the canvas and holds the keys (GraphCanvas coverWhen); closing it gives them back to its card.
// find: { key } for each press on a count. In a narrow window the detail it opens takes the key focus, as one opened from a
// card does; in a wide one the focus stays on the count, whose next press goes to the next machine.
function Topology({ graph, view, reach, selected, onSelect, onOpenNode, find, jump, narrow, lang, still }) {
  const g = React.useMemo(() => topology(graph), [graph]);
  const box = React.useRef(null);
  const [at, setAt] = React.useState(null);
  const [reveal, setReveal] = React.useState(null);
  const n = React.useRef(0);
  const show = (key) => setReveal({ id: key, n: ++n.current });
  React.useEffect(() => { if (find) { setAt(find.key); show(find.key); } }, [find]);
  React.useEffect(() => { if (jump) { setAt(jump.key); show(jump.key); } }, [jump]); // after find: a jump is the later of the two
  const sel = g.list.find((x) => x.key === selected) || null;
  const stop = (g.pos[at] && at) || (sel && sel.key) || (g.list[0] && g.list[0].key);
  const focusCard = (key) => box.current?.querySelector(`[data-workflow-node="${CSS.escape(key)}"] button`)?.focus({ preventScroll: true });
  // after the commit that closes the detail: until then a card under a detail that covers it is inert and takes no focus
  const back = React.useRef(null);
  React.useLayoutEffect(() => { if (back.current && !sel) { focusCard(back.current); back.current = null; } }, [sel]);
  const close = () => { back.current = selected; onSelect(null); };
  // The card holds the focus until its detail covers it, and GraphCanvas then hands it to the detail's close button. Under a
  // detail that already covers the canvas the card is inert, so that button takes it here. A find from before this mount is done.
  const found = React.useRef(find);
  React.useLayoutEffect(() => {
    if (found.current === find) return;
    found.current = find;
    if (!find || !narrow) return;
    const card = box.current?.querySelector(`[data-workflow-node="${CSS.escape(find.key)}"] button`);
    (card && !card.closest("[inert]") ? card : box.current?.querySelector("[data-graph-drawer] button"))?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "nearest", inline: "nearest" }); // the tab scrolls in a small window: the focus is in sight
  }, [find]);
  const onKeyDown = (e) => {
    if (sel && endChildEscape(e, close)) return;
    const card = e.target.closest("[data-workflow-node]");
    if (!card || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || !["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    const to = stepFrom(g, card.getAttribute("data-workflow-node"), e.key);
    if (to) { setAt(to); show(to); focusCard(to); }
  };
  const jOf = (x) => judgeOn(view, x, reach);
  const edges = g.edges.map((e) => ({ ...e, ...EDGE[e.kind] }));
  const details = sel ? intoDetails(graph, sel) : [];
  return (
    <>
      <div ref={box} role="group" aria-label={nwt("graph_label", lang)} onKeyDown={onKeyDown} style={{ flex: "1 0 var(--tasty-network-canvas-min-height)", display: "flex", minWidth: 0 }}>
        <GraphCanvas g={g} nodes={g.list.map((x) => ({ ...x, id: x.key, device: x.id }))} edges={edges} dirFixed dirTitle={nwt("direction_fixed", lang)} minimap={g.list.length > 8} still={still} coverWhen={!!narrow}
          labels={{ zoomOut: nwt("zoom_out", lang), zoomIn: nwt("zoom_in", lang), fit: nwt("zoom_fit", lang), names: nwt("lod_names", lang), blocks: nwt("lod_blocks", lang) }}
          selected={sel ? sel.key : null} onSelect={onSelect} reveal={reveal} colorOf={(x) => { const j = jOf({ ...x, id: x.device }); return MARKS[j ? j.kind : "self"].ink.base; }}
          frames={() => edges.filter((e) => e.kind === "failed").map((e) => <Cross key={e.key} style={{ position: "absolute", left: e.mid.x, top: e.mid.y, transform: "translate(-50%, -50%)" }} />)}
          renderNode={(x, lod, isSel) => <MachineCard node={{ ...x, id: x.device }} lod={lod} selected={isSel} j={jOf({ ...x, id: x.device })} list={g.list} lang={lang} tabIndex={x.key === stop ? 0 : -1}
            onSelect={(key) => { setAt(key); focusCard(key); onSelect(key); }} onFocus={() => setAt(x.key)} />}
          drawer={sel ? (cover) => (
            <GraphDrawer title={nameOf(sel, lang)} cover={cover} onClose={close} closeLabel={nwt("close_details", lang)}>
              <DrawerRows>
                <DetailRow k={nwt("field_role", lang)} v={roleText(sel, lang) || nwt("not_provided", lang)} />
                <DetailRow k={nwt("field_path", lang)} v={<span style={whole}>{pathText(g.list, sel.key, lang)}</span>} />
                <DetailRow k={nwt("field_reach", lang)} v={<ReachLine j={jOf(sel)} list={g.list} lang={lang} />} />
                {reachRows(sel, jOf(sel), reach, lang).map(([k, v]) => <DetailRow key={k} k={k} v={<span style={whole}>{v}</span>} />)}
                <DetailRow k={nwt("field_config", lang)} v={<StateTag node={sel} lang={lang} />} />
                {details.length > 0 && <DetailRow k={nwt("field_config_detail", lang)} v={details.map((d, i) => <div key={i} style={whole}>{d}</div>)} />}
                <DetailRow k={nwt("field_device_id", lang)} v={sel.id ? <span style={{ ...mono, ...whole }}>{sel.id}</span> : nwt("not_provided", lang)} />
                <DetailRow k={nwt("field_names", lang)} v={nameLines(sel, g.list, lang)} />
              </DrawerRows>
              {onOpenNode && <span><Button size="sm" onClick={() => onOpenNode(sel.key)}>{nwt("view_in_nodes", lang)}</Button></span>}
            </GraphDrawer>
          ) : null} />
      </div>
      <Legend kinds={["flow", "link", "failed"].filter((k) => k === "flow" || edges.some((e) => e.kind === k))} lang={lang} />
    </>
  );
}

// The counts by response state. A press selects the next machine in that state and brings it into sight. The master and, in
// the counts that say whether a machine responds, the ones outside the checks are not counted. The counts stand outside the
// graph, so while a detail is open they end Esc themselves: it closes the detail and the focus stays on the count.
function Counts({ list, reach, selected, onFind, onClose, lang }) {
  const by = tally(list, reach);
  const open = list.some((n) => n.key === selected);
  return (
    <div onKeyDown={(e) => { if (open) endChildEscape(e, onClose); }} style={{ flex: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-lg)", borderBottom: rule }}>
      {REACH_ORDER.filter((k) => by[k].length || ["ok", "silent", "blocked"].includes(k)).map((k) => {
        const keys = by[k], label = nwt(`reach_${k}`, lang);
        return keys.length
          ? <button key={k} type="button" title={nwt("find", lang, label)} onClick={() => onFind(keys[(keys.indexOf(selected) + 1) % keys.length])} style={{ ...bare, display: "inline-flex", borderRadius: "var(--tasty-radius-sm)" }}><Tag data-network-count={k}><ReachMark kind={k} ground="raised" />{label} {keys.length}</Tag></button>
          : <span key={k} style={{ display: "inline-flex" }}><Tag data-network-count={k}>{label} 0</Tag></span>;
      })}
    </div>
  );
}

// network: what network_model.js describes. fields: { timeout, size } as typed. view: "current" or "attempt".
// jump: { key } while another tab sends the user to that machine's card, else null.
export function ConfigureTab({ network, fields, onFields, view, onView, selected, onSelect, onConfigure, onOpenNode, jump, narrow, lang, still, focusedField }) {
  const { graph, reach, run, attempt, role } = network;
  const ready = fieldValue("timeout", fields.timeout) !== null && fieldValue("size", fields.size) !== null && !run;
  const start = () => { if (ready && onConfigure) onConfigure({ timeout: fieldValue("timeout", fields.timeout), size: fieldValue("size", fields.size) }); };
  const list = React.useMemo(() => machines(graph), [graph]);
  const [find, setFind] = React.useState(null);
  const failed = view === "attempt" && attempt;
  // A run turns the field or button that started it off, which would drop the key focus to the page. The status line holds
  // it while the run lasts, and the button takes it back if nothing else did.
  const status = React.useRef(null), button = React.useRef(null), held = React.useRef(false);
  React.useLayoutEffect(() => {
    if (run && held.current) status.current?.focus({ preventScroll: true });
    if (!run && held.current) { held.current = false; if (document.activeElement === status.current) button.current?.querySelector("button")?.focus({ preventScroll: true }); }
  }, [run]);
  const go = () => { if (ready) { held.current = true; start(); } };
  // The button that turns to the failed map, or back, goes with what it stood in. The one that turns back again takes the key
  // focus, only when a press turned the view: a first draw, a new run or an attempt that is gone moves no focus.
  const turner = React.useRef(null), turned = React.useRef(false);
  const turn = (v) => { turned.current = true; onView(v); };
  React.useLayoutEffect(() => {
    if (!turned.current) return;
    turned.current = false;
    turner.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [view]);
  const set = (k) => (v) => onFields({ ...fields, [k]: v });
  return (
    <div className="tasty-scroll" style={{ flex: 1, minWidth: 0, minHeight: 0, overflowY: "auto", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)" }}>
      <div style={{ flex: "none", display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-md) var(--tasty-space-lg)", borderBottom: rule }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "var(--tasty-space-md) var(--tasty-space-xl)" }}>
          <NumberField kind="timeout" text={fields.timeout} unit={nwt("timeout_unit", lang)} disabled={!!run} focused={focusedField === "timeout"} lang={lang} onChange={set("timeout")} onEnter={go} />
          <NumberField kind="size" text={fields.size} unit="KiB" after={fields.size === "1024" ? "= 1 MiB" : null} disabled={!!run} focused={focusedField === "size"} lang={lang} onChange={set("size")} onEnter={go} />
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
            <span style={{ ...muted, ...row, gap: "var(--tasty-space-xs)" }}>{nwt("this_role", lang)} <Tag>{nwt(`role_${role}`, lang)}</Tag></span>
            <span ref={button} style={{ ...row, gap: "var(--tasty-help-hint-gap)" }}>
              <Button variant="primary" disabled={!ready} onClick={go}>{nwt("configure_button", lang)}</Button>
              <HelpHint label={nwt("configure_hint", lang)} placement="bottom" />
            </span>
          </div>
        </div>
        <div ref={status} tabIndex={run ? -1 : undefined} role="status" style={{ ...row, ...caption, color: "var(--tasty-text-secondary)", ...whole }}>
          {run ? <><Spinner size="var(--tasty-icon-size-sm)" /><span style={whole}>{nwt("configuring", lang, run.id)}</span></>
            : graph.at == null ? <span style={whole}>{nwt("never_configured", lang)} · {nwt("never_body", lang)}</span>
            : <><span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-success-raised)" }}><Icon name="check" size="var(--tasty-icon-size-sm)" /></span>
                <span style={whole}>{nwt("last_configured", lang, dateText(graph.at))} · <span style={{ fontFamily: "var(--tasty-font-mono)" }}>{graph.configId}</span></span></>}
        </div>
      </div>
      {attempt && !failed && (
        <div role="alert" style={{ flex: "none", display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-lg)", borderBottom: rule }}>
          <div style={{ flex: "1 1 var(--tasty-network-alert-text-basis)", display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
            <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-danger)" }}><Icon name="alertCircle" size="var(--tasty-icon-size-md)" /></span>
            <div style={{ ...whole, ...caption, color: "var(--tasty-text-secondary)" }}>
              <div style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-primary)" }}>{nwt("attempt_failed", lang, attempt.id)} · {dateText(attempt.at)}</div>
              <div>{attempt.reason}</div>
              <div style={{ color: "var(--tasty-text-muted)" }}>{nwt("attempt_kept", lang)}</div>
            </div>
          </div>
          <span ref={turner} style={{ display: "inline-flex" }}><Button size="sm" variant="ghost" onClick={() => turn("attempt")}>{nwt("view_attempt", lang)}</Button></span>
          <Button size="sm" disabled={!ready} onClick={go}>{nwt("retry", lang)}</Button>
        </div>
      )}
      {failed
        ? <div style={{ flex: "none" }}><GraphStrip action={<span ref={turner} style={{ display: "inline-flex" }}><Button size="sm" onClick={() => turn("current")}>{nwt("back_to_current", lang)}</Button></span>}>{nwt("attempt_banner", lang, attempt.id)}</GraphStrip></div>
        : graph.at != null && <Counts list={list} reach={reach} selected={selected} lang={lang} onFind={(key) => { onSelect(key); setFind({ key }); }} onClose={() => onSelect(null)} />}
      <Topology key={failed ? "attempt" : "current"} graph={failed ? attempt.graph : graph} view={failed ? "attempt" : "current"} reach={failed ? null : reach} selected={selected} onSelect={onSelect} onOpenNode={failed ? null : onOpenNode} find={failed ? null : find} jump={failed ? null : jump} narrow={narrow} lang={lang} still={still} />
    </div>
  );
}

// ── Nodes ───────────────────────────────────────────────────────────
function Fact({ k, children }) {
  return (
    <>
      <dt style={{ ...muted, ...whole }}>{k}</dt>
      <dd style={{ margin: 0, ...caption, ...whole, color: "var(--tasty-text-secondary)" }}>{children}</dd>
    </>
  );
}
const factGrid = { margin: 0, display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(0, 3fr)", columnGap: "var(--tasty-space-lg)", rowGap: "var(--tasty-space-sm)", alignItems: "baseline" };
const mono = { fontFamily: "var(--tasty-font-mono)" };

function MachineDetail({ node, graph, reach, list, lang, onOpenGraph, onCopy }) {
  const none = nwt("not_provided", lang);
  const j = judge(node, reach);
  const links = graph.links.filter((l) => l.from === node.key || linkTarget(l) === node.key);
  const into = intoDetails(graph, node);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)", padding: "var(--tasty-space-lg)" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
        <span style={{ ...whole, fontSize: "var(--tasty-font-size-max)", color: "var(--tasty-text-primary)" }}>{nameOf(node, lang)}</span>
        {roleText(node, lang) && <Tag>{roleText(node, lang)}</Tag>}
        {!node.id && <Tag>{nwt("unidentified", lang)}</Tag>}
        <span style={{ marginLeft: "auto" }}><Button size="sm" onClick={() => onOpenGraph(node.key)}>{nwt("view_in_graph", lang)}</Button></span>
      </div>
      <dl style={factGrid}>
        <Fact k={nwt("field_reach", lang)}><ReachLine j={j} list={list} lang={lang} /></Fact>
        {reachRows(node, j, reach, lang).map(([k, v]) => <Fact key={k} k={k}>{v}</Fact>)}
        <Fact k={nwt("field_config", lang)}><StateTag node={node} lang={lang} /></Fact>
        {into.length > 0 && <Fact k={nwt("field_config_detail", lang)}>{into.map((d, i) => <div key={i}>{d}</div>)}</Fact>}
        <Fact k={nwt("field_path", lang)}>{pathText(list, node.key, lang)}</Fact>
        <Fact k={nwt("field_parent", lang)}>{node.parent ? nameByKey(list, node.parent, lang) : none}</Fact>
        <Fact k={nwt("field_depth", lang)}>{node.depth == null ? none : node.depth}</Fact>
        <Fact k={nwt("field_names", lang)}>{nameLines(node, list, lang)}</Fact>
        <Fact k={nwt("field_device_id", lang)}>{node.id
          ? <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", maxWidth: "100%" }}><span style={{ ...mono, ...whole }}>{node.id}</span>
              <IconButton size="sm" aria-label={nwt("copy_id", lang)} title={nwt("copy_id", lang)} onClick={() => onCopy && onCopy(node.id)}><Icon name="copy" /></IconButton></span>
          : none}</Fact>
        <Fact k={nwt("field_version", lang)}>{node.version || none}</Fact>
        <Fact k={nwt("field_labels", lang)}>{node.labels.length ? <span style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-xs)" }}>{node.labels.map((l) => <Tag key={l} mono>{l}</Tag>)}</span> : node.version ? nwt("no_labels", lang) : none}</Fact>
      </dl>
      {links.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
          <span style={{ ...caption, fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{nwt("field_links", lang)}</span>
          {links.map((l, i) => {
            const ok = l.result === "reached";
            const passed = l.result === "already_visited";
            const out = l.from === node.key;
            return (
              <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", ...caption, color: "var(--tasty-text-secondary)" }}>
                <span aria-hidden="true" style={{ display: "inline-flex", flex: "none", color: ok ? "var(--tasty-accent-success-raised)" : passed ? "var(--tasty-text-secondary)" : "var(--tasty-accent-danger)" }}><Icon name={ok ? "check" : passed ? "link" : "close"} size="var(--tasty-icon-size-sm)" /></span>
                <span style={whole}>{nwt(out ? "link_to" : "link_from", lang, out ? (l.to ? nameByKey(list, l.to, lang) : l.machine) : nameByKey(list, l.from, lang))} · <span style={mono}>{l.machine}</span> · {ok ? nwt("link_ok", lang) : nwt(`state_${l.result}`, lang)}
                  {l.detail && <span style={{ display: "block", color: "var(--tasty-text-muted)" }}>{l.detail}</span>}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// The list is one Tab stop, as the Accounts window's: the arrows, Home and End choose as they move and do not wrap. In a
// narrow window the list takes the whole tab and a press on a row, or Enter, goes to the machine; there the arrows only move.
export function NodesTab({ network, selected, onSelect, onOpenGraph, onCopy, narrow, drilled, onDrill, listFocused, lang }) {
  const { graph, reach } = network;
  const list = React.useMemo(() => machines(graph), [graph]);
  const at = Math.max(0, list.findIndex((n) => n.key === selected));
  const node = list[at];
  const ref = React.useRef(null);
  const rows = () => Array.from(ref.current ? ref.current.querySelectorAll('[role="option"]') : []);
  React.useEffect(() => { rows().forEach((r, i) => { r.tabIndex = i === at ? 0 : -1; }); });
  // back from a machine to the narrow list: its row takes the focus the back button had
  // and into a machine from its row, which is gone then: the back button takes it
  const back = React.useRef(false), into = React.useRef(false), drill = React.useRef(null);
  React.useEffect(() => {
    if (back.current && !drilled) rows()[at]?.focus();
    if (into.current && drilled) drill.current?.querySelector(".tasty-drilldown__backbar button")?.focus({ preventScroll: true });
    back.current = into.current = false;
  }, [drilled]);
  const onKeyDown = (e) => {
    const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (!list[to]) return;
    onSelect(list[to].key);
    rows()[to]?.focus();
  };
  const items = list.map((n) => {
    const j = judge(n, reach);
    const text = [n.id ? roleText(n, lang) : nwt("unidentified", lang), reachText(j, list, lang)].filter(Boolean).join(" · ");
    return { id: n.key, label: nameOf(n, lang), icon: <ReachMark kind={j.kind} ground={n.key === node.key ? "active" : "raised"} />, description: <span style={{ whiteSpace: "normal", overflowWrap: "anywhere" }}>{text}</span> };
  });
  const listing = (
    <div ref={ref} onKeyDown={onKeyDown}>
      <ListCtrl className="tasty-network-list" data-list-focused={listFocused ? "" : undefined} aria-label={nwt("list_label", lang)} chevron={!!narrow} items={items} selectedId={node.key}
        onSelect={(key) => { onSelect(key); if (narrow) { into.current = true; onDrill(true); } }} />
    </div>
  );
  const detail = <MachineDetail key={node.key} node={node} graph={graph} reach={reach} list={list} lang={lang} onOpenGraph={onOpenGraph} onCopy={onCopy} />;
  if (narrow) {
    return (
      <div ref={drill} style={{ flex: 1, minWidth: 0, background: "var(--tasty-bg-panel)" }} onKeyDown={(e) => { if (drilled) endChildEscape(e, () => { back.current = true; onDrill(false); }); }}>
        <DrillDown view={drilled ? "detail" : "list"} title={nameOf(node, lang)} backLabel={nwt("back_to_list", lang)} onBack={() => { back.current = true; onDrill(false); }} detail={detail}>{listing}</DrillDown>
      </div>
    );
  }
  return (
    <>
      <div className="tasty-scroll" style={{ boxSizing: "content-box", flex: "none", width: "var(--tasty-network-list-width)", overflowY: "auto", background: "var(--tasty-bg-sidebar)", borderRight: rule }}>{listing}</div>
      <div className="tasty-scroll" style={{ flex: 1, minWidth: 0, overflowY: "auto", background: "var(--tasty-bg-panel)" }}>{detail}</div>
    </>
  );
}

// ── Network (resources) ─────────────────────────────────────────────
const unitText = (u, lang) => (u.unit === "cores" ? nwt(u.one ? "cores_one" : "cores", lang, u.amount) : u.unit ? `${u.amount} ${u.unit}` : u.amount);
function UseCell({ axis, value, old, label, lang }) {
  const u = axisUse(axis, value);
  const core = (v) => (axis === "cpu" ? nwt(v === "1" ? "cores_one" : "cores", lang, v) : v);
  const parts = nwt("breakdown", lang, core(u.reserved), core(u.direct));
  const ink = old ? "var(--tasty-text-muted)" : "var(--tasty-text-primary)";
  return (
    <div role="cell" data-network-use={axis} style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      <span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0 var(--tasty-space-xs)", fontSize: "var(--tasty-font-size-body)", color: ink }}>
        {label && <span style={{ ...muted, minWidth: "var(--tasty-network-axis-label-min-width)" }}>{label}</span>}
        <span title={parts}>{unitText(u, lang)}{value.budget == null && ` · ${bc("settings.performance.no_limit", lang)}`}</span>
        {u.over && <span style={{ ...caption, color: old ? "var(--tasty-text-muted)" : "var(--tasty-accent-danger-raised)" }}>{nwt("over", lang, u.over)}</span>}
        <HelpHint label={parts} />
      </span>
      {u.ratio !== null && (
        <span aria-hidden="true" style={{ display: "block", overflow: "hidden", height: "var(--tasty-progress-height)", borderRadius: "var(--tasty-progress-radius)", background: "var(--tasty-progress-track-bg)" }}>
          <span style={{ display: "block", height: "100%", width: `${u.ratio * 100}%`, background: old ? "var(--tasty-border-control)" : u.over ? "var(--tasty-network-bar-over)" : "var(--tasty-progress-fill-bg)" }} />
        </span>
      )}
    </div>
  );
}
// One row per device ID on the current graph. The rows are read one by one, so one that is late or fails leaves the others
// alone. A failed read is about the budget, never the response state, which stays the mark beside the name.
export function ResourcesTab({ network, selected, shown, narrow, lang }) {
  const { graph, reach, budgets } = network;
  const list = React.useMemo(() => machines(graph), [graph]);
  const known = list.filter((n) => n.id), lost = list.length - known.length;
  const here = React.useRef(null);
  // The selected row comes into sight when the selection is not the one this tab last showed; else the scroll stays.
  const last = React.useRef(null);
  React.useEffect(() => {
    if (!shown || last.current === selected) return;
    last.current = selected;
    here.current?.scrollIntoView({ block: "nearest" });
  }, [shown, selected]);
  const grid = narrow ? { display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }
    : { display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) minmax(0, 1fr)", columnGap: "var(--tasty-space-xl)" };
  const pad = "var(--tasty-space-lg)";
  const cols = [nwt("col_machine", lang), nwt("col_cpu", lang), nwt("col_memory", lang)];
  return (
    <div className="tasty-scroll" style={{ flex: 1, minWidth: 0, overflowY: "auto", background: "var(--tasty-bg-panel)" }}>
      <p style={{ ...muted, margin: 0, padding: `var(--tasty-space-md) ${pad}`, maxWidth: "var(--tasty-measure-xl)", boxSizing: "content-box" }}>{nwt("resources_caption", lang)}</p>
      <div role="table" aria-label={nwt("tab_network", lang)}>
        {!narrow && (
          <div role="row" style={{ ...grid, alignItems: "center", height: "var(--tasty-control-height)", padding: `0 ${pad}`, background: "var(--tasty-bg-sidebar)", borderTop: rule, borderBottom: rule, ...muted }}>
            {cols.map((c) => <span key={c} role="columnheader">{c}</span>)}
          </div>
        )}
        {known.map((n) => {
          const j = judge(n, reach), b = budgets[n.id], state = budgetState(b), old = state === "stale" || state === "refreshing", on = n.key === selected;
          return (
            <div key={n.key} ref={on ? here : undefined} role="row" aria-current={on || undefined} data-network-row={n.key} style={{ ...grid, padding: `var(--tasty-space-md) ${pad}`, borderBottom: rule, borderTop: narrow && n === known[0] ? rule : undefined,
              boxShadow: on ? "inset var(--tasty-listctrl-selected-bar-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
              <div role="cell" style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
                <span style={{ display: "inline-flex", alignItems: "center", height: "calc(var(--tasty-font-size-body) * var(--tasty-line-height-ui))" }}><ReachMark kind={j.kind} label={reachText(j, list, lang)} /></span>
                <span style={{ ...whole, fontSize: "var(--tasty-font-size-body)", fontWeight: on ? "var(--tasty-font-weight-semibold)" : undefined, color: "var(--tasty-text-primary)" }}>{nameOf(n, lang)}</span>
              </div>
              {state === "ok" || old ? ["cpu", "memory"].map((a, i) => <UseCell key={a} axis={a} value={b[a]} old={old} label={narrow ? cols[i + 1] : null} lang={lang} />) : (
                <div role="cell" style={{ gridColumn: "2 / -1", display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", ...caption, color: "var(--tasty-text-secondary)" }}>
                  {state === "loading" ? <><Spinner size="var(--tasty-icon-size-sm)" />{nwt("budget_reading", lang)}</>
                    : <span style={whole}>{nwt("budget_failed", lang)}<span style={{ display: "block", color: "var(--tasty-text-muted)" }}>{b.reason || nwt("not_provided", lang)}</span></span>}
                </div>
              )}
              {state === "stale" && <div role="cell" style={{ ...muted, ...whole, gridColumn: "2 / -1", paddingTop: narrow ? 0 : "var(--tasty-space-xs)" }}>{nwt("budget_stale", lang, clockText(b.at))} · {nwt("budget_failed", lang)}: {b.reason}</div>}
              {state === "refreshing" && <div role="cell" style={{ ...row, alignItems: "flex-start", ...muted, gridColumn: "2 / -1", paddingTop: narrow ? 0 : "var(--tasty-space-xs)" }}><Spinner size="var(--tasty-icon-size-sm)" /><span style={whole}>{nwt("budget_reading", lang)} · {nwt("budget_stale", lang, clockText(b.at))}</span></div>}
            </div>
          );
        })}
      </div>
      {lost > 0 && <p style={{ ...muted, margin: 0, padding: `var(--tasty-space-md) ${pad}` }}>{nwt(lost === 1 ? "omitted_one" : "omitted", lang, lost)}</p>}
    </div>
  );
}

// What stands in for every tab: this computer is not the master, or the network could not be read.
export function NetworkInstead({ network, lang, onRetry }) {
  if (network.read === "loading") return <CenterState variant="loading" title={nwt("reading", lang)} />;
  if (network.read === "error") return <CenterState variant="error" title={nwt("read_error", lang)} sub={network.readReason} action={<Button size="sm" onClick={onRetry}>{nwt("retry", lang)}</Button>} />;
  return <CenterState glyph="network" title={nwt("not_master_title", lang)} sub={nwt("not_master_body", lang, nwt(`role_${network.role}`, lang))} />;
}
