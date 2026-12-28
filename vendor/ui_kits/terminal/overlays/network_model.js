// Tasty UI kit — what the Network window shows, without React (2026-12-28). network_window.jsx and network_tabs.jsx draw
// it; scripts/network-model.test.mjs pins it.
//
// The shapes follow what the app gives:
//   graph   { configId, at, nodes, links }. configId and at are null while the network was never configured.
//   node    { id, names: [{ hub, machine }], role, state, depth, parent, version, labels }. id is null when the device ID is
//           not known; then names[0], the list it is on and its name there, tells it apart. Any value may be missing.
//   link    { from, to, machine, result, detail }. to is null for a target with no device ID.
//   reach   { [id]: null | { reachable, last, since, reason, behind } }. null = not judged (the master, a node that is not
//           connected). No status data: the whole map is null, undefined or empty, or it has no entry for that id. A connected
//           node is unknown then. last comes only for a machine the master connects to directly.
//   budgets { [id]: { status: "loading" | "ok" | "failed", at, reason, cpu, memory } }, an axis { budget, used, direct } in
//           millicores or MiB, budget null = no limit. A read that is running or failed keeps the values read before it, when there are any.
// Times are minutes of the sample's clock (clockText).

export const FAILS_TO_SILENT = 3;
export const LIMITS = { timeout: { min: 1, max: 600, initial: 10 }, size: { min: 64, max: 1024, initial: 1024 } };

// ── Identity ────────────────────────────────────────────────────────
export const nodeKey = (n) => n.id || `?${n.names[0].hub}/${n.names[0].machine}`;
export const linkTarget = (l) => l.to || `?${l.from}/${l.machine}`;

// One entry per machine: entries with one device ID are one machine with all their names. Machines that only share a name
// stay apart, and so do targets with no device ID.
export function machines(graph) {
  const by = new Map();
  for (const n of graph ? graph.nodes : []) {
    const key = nodeKey(n);
    const was = by.get(key);
    if (!was) { by.set(key, { ...n, key, names: [...n.names] }); continue; }
    for (const name of n.names) if (!was.names.some((x) => x.hub === name.hub && x.machine === name.machine)) was.names.push(name);
  }
  const depth = (n) => (n.depth == null ? Infinity : n.depth);
  const name = (n) => (n.names[0] ? n.names[0].machine : "");
  return [...by.values()].sort((a, b) => (depth(a) === depth(b) ? 0 : depth(a) - depth(b)) || name(a).localeCompare(name(b), "en") || (a.key < b.key ? -1 : 1));
}
export const isSelf = (n) => n.depth === 0;

// The keys from the master down to key along parent; null when the machine is not on the flow.
export function pathTo(list, key) {
  const by = new Map(list.map((n) => [n.key, n]));
  const path = [];
  for (let n = by.get(key); n; n = by.get(n.parent)) {
    if (path.includes(n.key)) return null;
    path.unshift(n.key);
    if (isSelf(n)) return path;
  }
  return null;
}

// ── Response state ──────────────────────────────────────────────────
export const REACH_ORDER = ["ok", "silent", "blocked", "retry", "first", "unknown", "outside"];
// The first line that fits decides.
export function judge(node, reach) {
  if (isSelf(node)) return { kind: "self" };
  if (node.state !== "connected") return { kind: "outside" };
  const r = reach && node.id ? reach[node.id] : null;
  if (!r) return { kind: "unknown" };
  if (!r.reachable) return r.behind ? { kind: "blocked", behind: r.behind } : { kind: "silent" };
  if (node.depth === 1 && r.last == null && r.since == null) return { kind: "first" };
  if (node.depth === 1 && r.since != null) return { kind: "retry" };
  return { kind: "ok" };
}
// The state to draw on a map. view: "current", where every machine has one, "unknown" when there is no status data, or
// "attempt", a failed configuration's map, where none has (null). Which map it is never follows from reach.
export const judgeOn = (view, node, reach) => (view === "attempt" ? null : judge(node, reach));
// { kind: [key, …] } for every state but the master's own, in list order.
export function tally(list, reach) {
  const out = Object.fromEntries(REACH_ORDER.map((k) => [k, []]));
  for (const n of list) { const { kind } = judge(n, reach); if (out[kind]) out[kind].push(n.key); }
  return out;
}

// ── Budgets ─────────────────────────────────────────────────────────
const trim = (v, digits) => {
  const s = String(+v.toFixed(digits));
  return s === "0" && v > 0 ? String(+v.toFixed(3)) : s;
};
const memText = (mib, unit) => (unit === "GiB" ? trim(mib / 1024, 1) : String(mib));
const memUnit = (mib) => (mib >= 1024 ? "GiB" : "MiB");
// What a cell writes. used = reserved for approved work + sessions started directly, each once.
//   { used, budget, over, ratio, reserved, direct, unit, amount, one }
// amount: "3 / 8", or "3" with no limit. unit: "cores", "GiB" or "MiB"; null when the two sides need different units, which
// amount then carries. one: the number the unit follows is 1. ratio is null when there is nothing to divide by.
export function axisUse(axis, a) {
  const used = a.used + a.direct;
  const has = a.budget != null;
  const over = has && used > a.budget ? used - a.budget : 0;
  const base = { used, budget: a.budget, ratio: has && a.budget > 0 ? Math.min(1, used / a.budget) : null };
  if (axis === "cpu") {
    const t = (m) => trim(m / 1000, 2);
    return { ...base, unit: "cores", amount: has ? `${t(used)} / ${t(a.budget)}` : t(used), one: (has ? a.budget : used) === 1000,
      over: over ? t(over) : null, reserved: t(a.used), direct: t(a.direct) };
  }
  const bu = has && a.budget > 0 ? memUnit(a.budget) : memUnit(used);
  const uu = used === 0 ? bu : memUnit(used);
  const each = (mib) => `${memText(mib, memUnit(mib))} ${memUnit(mib)}`;
  const parts = { over: over ? each(over) : null, reserved: each(a.used), direct: each(a.direct) };
  if (!has) return { ...base, ...parts, unit: uu, amount: memText(used, uu), one: false };
  if (uu !== bu) return { ...base, ...parts, unit: null, amount: `${memText(used, uu)} ${uu} / ${memText(a.budget, bu)} ${bu}`, one: false };
  return { ...base, ...parts, unit: bu, amount: `${memText(used, bu)} / ${memText(a.budget, bu)}`, one: false };
}
// "loading" (never read yet) · "refreshing" (read again, the values are from before) · "ok" · "stale" (a later read failed, the
// values are from before) · "failed" (never read)
export function budgetState(b) {
  if (!b || b.status === "loading") return b && b.cpu && b.memory ? "refreshing" : "loading";
  if (b.status === "failed") return b.cpu ? "stale" : "failed";
  return "ok";
}

// ── Fields ──────────────────────────────────────────────────────────
// The fields take digits only (a paste keeps its digits). Nothing is clamped: a value out of range can't be run.
export const digitsOnly = (text) => String(text).replace(/\D/g, "");
export function fieldValue(kind, text) {
  const { min, max } = LIMITS[kind];
  if (!/^\d+$/.test(text)) return null;
  const v = parseInt(text, 10);
  return v >= min && v <= max ? v : null;
}

const two = (n) => String(n).padStart(2, "0");
export const clockText = (min) => `${two(Math.floor(min / 60) % 24)}:${two(min % 60)}`;
export const dateText = (min) => `2026-12-28 ${clockText(min)}`;

// ── Layout ──────────────────────────────────────────────────────────
// A tidy tree from the master down, from shape only (ids, parent, links), never from state, so a round of checks repaints
// without moving a card. A machine that is not on the flow stands under the list it is on. The numbers repeat tokens:
// workflow-node-width 168, workflow-node-height 48, workflow-sibling-gap 24, network-layer-gap 48.
const W = 168, H = 48, SIB = 24, LAYER = 48;
const LANE = 12; // between two lanes of extra links, and from a card to the first one
export function topology(graph) {
  const list = machines(graph);
  const by = new Map(list.map((n) => [n.key, n]));
  const up = new Map();
  for (const n of list) {
    if (isSelf(n)) continue;
    const from = n.parent && by.has(n.parent) ? n.parent : (graph.links.find((l) => linkTarget(l) === n.key && l.from !== n.key && by.has(l.from)) || {}).from;
    if (from) up.set(n.key, from);
  }
  // a chain of not-connected machines that lists itself in a ring has no top: cut it where it closes
  for (const n of list) {
    const seen = new Set([n.key]);
    for (let k = n.key; up.has(k); k = up.get(k)) { if (seen.has(up.get(k))) { up.delete(k); break; } seen.add(up.get(k)); }
  }
  const kids = new Map();
  for (const n of list) if (up.has(n.key)) kids.set(up.get(n.key), [...(kids.get(up.get(n.key)) || []), n.key]);
  const pos = {}, row = {};
  let col = 0, rows = 0;
  const place = (key, d) => {
    row[key] = d; rows = Math.max(rows, d + 1);
    const ks = kids.get(key) || [];
    ks.forEach((k) => place(k, d + 1));
    pos[key] = { x: ks.length ? (pos[ks[0]].x + pos[ks[ks.length - 1]].x) / 2 : col++ * (W + SIB), y: d * (H + LAYER) };
  };
  list.filter((n) => !up.has(n.key)).forEach((n) => place(n.key, 0));

  const edges = [];
  const straight = (key, from, to, kind) => {
    const a = pos[from], b = pos[to];
    edges.push({ key, from, to, kind, td: true, s: { x: a.x + W / 2, y: a.y + H }, t: { x: b.x + W / 2, y: b.y }, mid: { x: b.x + W / 2, y: b.y - LAYER / 4 - 4 } });
  };
  for (const n of list) if (n.parent && up.get(n.key) === n.parent) straight(`flow:${n.key}`, n.parent, n.key, "flow");
  // Every other link. The one that put a machine under the list it is on goes straight down. The rest leave a card right
  // of its middle, turn in the gap under it and, unless the target is in the next row, go round by a lane left of the
  // graph, so none runs behind a card it has nothing to do with.
  let lanes = 0, extra = 0, top = 0;
  const seen = new Set();
  for (const l of graph ? graph.links : []) {
    const from = l.from, to = linkTarget(l);
    if (!pos[from] || !pos[to] || from === to) continue;
    const failed = l.result !== "reached" && l.result !== "already_visited";
    const flow = by.get(to).parent === from;
    const id = `${from}>${to}:${failed}`;
    if ((flow && !failed) || seen.has(id)) continue;
    seen.add(id);
    const kind = failed ? "failed" : "link";
    if (!flow && up.get(to) === from) { straight(`link:${id}`, from, to, kind); continue; }
    const shift = 28 + (extra % 3) * 16, step = (extra % 3) * 4;
    extra++;
    const a = pos[from], b = pos[to];
    const s = { x: a.x + W / 2 + shift, y: a.y + H }, t = { x: b.x + W / 2 + shift, y: b.y };
    if (row[to] === row[from] + 1) {
      const y = s.y + LANE + step;
      edges.push({ key: `link:${id}`, from, to, kind, td: true, s, t, d: `M${s.x},${s.y} L${s.x},${y} L${t.x},${y} L${t.x},${t.y}`, mid: { x: t.x, y: t.y - LAYER / 4 - 4 } });
    } else {
      lanes++;
      const x = -LANE * lanes, y1 = s.y + LANE + step, y2 = t.y - LANE - step;
      top = Math.max(top, -y2);
      edges.push({ key: `link:${id}`, from, to, kind, td: true, s, t, d: `M${s.x},${s.y} L${s.x},${y1} L${x},${y1} L${x},${y2} L${t.x},${y2} L${t.x},${t.y}`, mid: { x, y: (y1 + y2) / 2 } });
    }
  }
  const left = lanes * LANE;
  // The lanes reach outside the tree: under the last row when a link leaves it, over the first when one enters it, and
  // to the left. Everything moves by that much, so the frame holds the lines too.
  const foot = edges.some((e) => e.d && row[e.from] === rows - 1) ? LANE * 2 : 0;
  const mv = (p) => ({ x: p.x + left, y: p.y + top });
  for (const k of Object.keys(pos)) pos[k] = mv(pos[k]);
  for (const e of edges) {
    e.s = mv(e.s); e.t = mv(e.t); e.mid = mv(e.mid);
    if (e.d) e.d = e.d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, x, y) => `${+x + left},${+y + top}`);
  }
  return { list, pos, edges, up, kids, width: Math.max(1, col) * (W + SIB) - SIB + left, height: Math.max(1, rows) * (H + LAYER) - LAYER + top + foot };
}
// Where an arrow key goes from key: up to the card above, down to the first below, left and right along the row.
export function stepFrom(g, key, dir) {
  if (dir === "Home") return g.list[0] && g.list[0].key;
  if (dir === "End") return g.list.length ? g.list[g.list.length - 1].key : null;
  if (dir === "ArrowUp") return g.up.get(key) || null;
  if (dir === "ArrowDown") return (g.kids.get(key) || [])[0] || null;
  const line = g.list.filter((n) => g.pos[n.key].y === g.pos[key].y).sort((a, b) => g.pos[a.key].x - g.pos[b.key].x).map((n) => n.key);
  return line[line.indexOf(key) + (dir === "ArrowRight" ? 1 : -1)] || null;
}

// ── Sample network ──────────────────────────────────────────────────
// One master, a leaf connected directly (desk), a hub with a leaf behind it, and a machine that does not answer.
export const ID = {
  master: "7f3a1c52-9b0e-4d6a-8e21-5c0d4b7a9f10", desk: "c2d94e07-1f6b-4a83-9d5e-b8a7032f6e41", hub: "a81b6f3d-52c7-4e90-b3fa-0d9e7c1a2b58",
  render: "e5067b9a-d4f1-4c2e-a6b8-91f3c0d7e264", laptop: "3b9e8d70-6a25-4f1c-8c47-f2e1a5b06d93",
};
const START = 9 * 60 + 40;
const member = (id, hub, machine, role, depth, more) => ({ id, names: [{ hub, machine }], role, state: "connected", depth, parent: hub, version: "0.20.0", labels: [], ...more });
const reached = (from, to, machine) => ({ from, to, machine, result: "reached", detail: null });
const SELF = { id: ID.master, names: [], role: "master", state: "connected", depth: 0, parent: null, version: "0.20.0", labels: [] };
export const sampleGraph = (configId = "cfg-0a41", at = 9 * 60 + 12) => ({
  configId, at,
  nodes: [SELF,
    member(ID.desk, ID.master, "desk", "leaf", 1, { labels: ["build", "linux"] }),
    member(ID.hub, ID.master, "lab-hub", "hub", 1),
    member(ID.laptop, ID.master, "old-laptop", "leaf", 1, { version: "0.18.2" }),
    member(ID.render, ID.hub, "render-01", "leaf", 2, { labels: ["gpu"] })],
  links: [reached(ID.master, ID.desk, "desk"), reached(ID.master, ID.hub, "lab-hub"), reached(ID.master, ID.laptop, "old-laptop"), reached(ID.hub, ID.render, "render-01")],
});
const answers = (last) => ({ reachable: true, last, since: null, reason: null, behind: null });
const TIMED_OUT = "no answer in 5s";
const silentAt = (since) => ({ reachable: false, last: since - 1, since, reason: TIMED_OUT, behind: null });
const sampleReach = () => ({ [ID.master]: null, [ID.desk]: answers(START), [ID.hub]: answers(START), [ID.laptop]: silentAt(START - 25), [ID.render]: answers(null) });
const axis = (budget, used, direct) => ({ budget, used, direct });
const readAt = (at, cpu, memory) => ({ status: "ok", at, reason: null, cpu, memory });
const sampleBudgets = () => ({
  [ID.master]: readAt(START, axis(null, 1000, 2000), axis(null, 2048, 4096)),
  [ID.desk]: readAt(START, axis(8000, 2000, 1000), axis(16384, 4096, 2048)),
  [ID.hub]: readAt(START, axis(4000, 0, 0), axis(8192, 0, 0)),
  [ID.render]: readAt(START, axis(16000, 12000, 6000), axis(65536, 32768, 8192)),
  [ID.laptop]: { status: "failed", at: START, reason: TIMED_OUT, cpu: null, memory: null },
});
// What a failed attempt collected before it failed: a map of its own, with no response state.
const failedMap = (configId, at) => {
  const g = sampleGraph(configId, at);
  return { ...g,
    nodes: g.nodes.filter((n) => n.id !== ID.render).map((n) => (n.id === ID.hub ? { ...n, state: "too_large", depth: null, parent: null, role: null, version: null } : n)),
    links: g.links.filter((l) => l.from !== ID.hub).map((l) => (l.to === ID.hub ? { ...l, result: "too_large", detail: "the response is larger than the size limit" } : l)) };
};

// The sample the live window runs. role: "master" · "hub" · "leaf". run: the configuration running now, { id }, or null.
// attempt: the last failed configuration, { id, at, reason, graph }, until one succeeds. down: ids that do not answer.
// budgetDown: ids whose budget read fails while the machine answers. load: which amounts desk reports.
export function initialNetwork(over = {}) {
  return { read: "ready", role: "master", graph: sampleGraph(), run: null, attempt: null, failNext: false, reach: sampleReach(), fails: { [ID.laptop]: 25 },
    budgets: sampleBudgets(), down: [ID.laptop], budgetDown: [], load: 0, now: START, seq: 0, ...over };
}
export const unconfiguredNetwork = (over = {}) => initialNetwork({ graph: { configId: null, at: null, nodes: [SELF], links: [] }, reach: { [ID.master]: null }, fails: {}, ...over });
const LOADS = [[axis(8000, 2000, 1000), axis(16384, 4096, 2048)], [axis(8000, 7500, 1500), axis(16384, 12288, 2048)], [axis(8000, 0, 0), axis(16384, 0, 0)]];

// One round of the regular checks: every machine once. A machine is silent after FAILS_TO_SILENT failures in a row; one
// behind a silent hub is blocked by it. A success ends the failure in the same round. Then each budget is read on its own.
function round(s) {
  const now = s.now + 1;
  const list = machines(s.graph);
  const fails = { ...s.fails }, reach = {}, budgets = { ...s.budgets };
  for (const n of list) {
    if (!n.id) continue;
    if (isSelf(n) || n.state !== "connected") { reach[n.id] = null; continue; }
    const was = (s.reach || {})[n.id] || answers(null);
    const behind = (pathTo(list, n.key) || []).slice(1, -1).find((k) => reach[k] && !reach[k].reachable);
    if (behind) { reach[n.id] = { reachable: false, last: null, since: was.reachable ? now : was.since, reason: TIMED_OUT, behind }; continue; }
    const direct = n.depth === 1;
    if (!s.down.includes(n.id)) { fails[n.id] = 0; reach[n.id] = answers(direct ? now : null); continue; }
    fails[n.id] = (fails[n.id] || 0) + 1;
    const silent = fails[n.id] >= FAILS_TO_SILENT;
    const since = was.since != null && !was.behind ? was.since : now;
    reach[n.id] = { reachable: !silent, last: direct ? was.last : null, since: direct || silent ? since : null, reason: direct || silent ? TIMED_OUT : null, behind: null };
  }
  const fresh = sampleBudgets();
  for (const n of list) {
    if (!n.id || !fresh[n.id]) continue;
    const cut = s.down.includes(n.id) || (pathTo(list, n.key) || []).some((k) => s.down.includes(k));
    if (cut || s.budgetDown.includes(n.id)) {
      budgets[n.id] = { cpu: null, memory: null, at: now, ...s.budgets[n.id], status: "failed", // at stays the time of the values kept
        reason: cut ? TIMED_OUT : "the machine answered, but its budget ledger could not be read" };
    } else {
      const [cpu, memory] = n.id === ID.desk ? LOADS[s.load] : fresh[n.id].cpu ? [fresh[n.id].cpu, fresh[n.id].memory] : [axis(2000, 0, 0), axis(4096, 0, 0)];
      budgets[n.id] = readAt(now, cpu, memory);
    }
  }
  return { ...s, now, fails, reach, budgets };
}

export function networkReducer(s, a) {
  switch (a.type) {
    case "configure": {
      if (s.role !== "master" || s.run) return s; // one at a time, and the master's alone
      const seq = s.seq + 1;
      return { ...s, seq, run: { id: `cfg-0a${(0x41 + seq).toString(16)}` } };
    }
    case "finish": {
      if (!s.run) return s;
      const { id } = s.run, now = s.now + 1;
      if (s.failNext) return { ...s, now, run: null, failNext: false, attempt: { id, at: now, reason: "lab-hub: the response is larger than the size limit", graph: failedMap(id, now) } };
      // every machine answered this configuration, so the checks start over with no success or failure yet
      const graph = sampleGraph(id, now);
      return { ...s, now, run: null, attempt: null, graph, fails: {}, reach: Object.fromEntries(graph.nodes.map((n) => [n.id, isSelf(n) ? null : answers(null)])) };
    }
    case "failNext": return { ...s, failNext: !s.failNext };
    case "round": return round(s);
    case "down": return s.down.includes(a.id) ? s : { ...s, down: [...s.down, a.id] };
    case "up": return { ...s, down: s.down.filter((x) => x !== a.id) };
    case "budgetDown": return { ...s, budgetDown: s.budgetDown.includes(a.id) ? s.budgetDown.filter((x) => x !== a.id) : [...s.budgetDown, a.id] };
    case "load": return round({ ...s, load: (s.load + 1) % LOADS.length });
    case "role": return { ...s, role: a.role, run: a.role === "master" ? s.run : null };
    case "read": return { ...s, read: a.read };
    case "reset": return a.state;
    default: return s;
  }
}
// n rounds from s, for a frame.
export const after = (s, ...actions) => actions.reduce(networkReducer, s);

// ── Samples for the frames ──────────────────────────────────────────
// The network with its status data as given or missing. mode: "given" · "null" · "undefined" · "empty" (the whole map), or
// { missing: id } for a map without that id's entry.
export function reachVariant(network, mode) {
  if (mode === "given") return network;
  if (mode === "null") return { ...network, reach: null };
  if (mode === "undefined") return { ...network, reach: undefined };
  if (mode === "empty") return { ...network, reach: {} };
  const { [mode.missing]: _, ...reach } = network.reach || {};
  return { ...network, reach };
}
const base = sampleGraph();
const withGraph = (nodes, links, more = {}) => initialNetwork({ graph: { ...base, nodes, links }, ...more });
// The same leaf on two hubs' lists, under two names: one card, one count.
export function multipathNetwork() {
  const hub2 = "5d20f7c4-83ae-4b19-9e6d-7a1c4f0b8e35";
  const nodes = [...base.nodes.filter((n) => n.id !== ID.laptop), member(hub2, ID.master, "attic-hub", "hub", 1)]
    .map((n) => (n.id === ID.render ? { ...n, names: [...n.names, { hub: hub2, machine: "gpu-box" }] } : n));
  const links = [...base.links.filter((l) => l.to !== ID.laptop), reached(ID.master, hub2, "attic-hub"), { from: hub2, to: ID.render, machine: "gpu-box", result: "already_visited", detail: null }];
  return withGraph(nodes, links, { down: [], reach: { ...sampleReach(), [hub2]: answers(START) } });
}
// Two targets with no device ID that share a name: they stay two.
export function unidentifiedNetwork() {
  const lost = (hub) => ({ id: null, names: [{ hub, machine: "nas" }], role: null, state: "unreachable_unidentified", depth: null, parent: null, version: null, labels: [] });
  const fail = (from) => ({ from, to: null, machine: "nas", result: "unreachable", detail: "ssh: connect to host nas port 22: No route to host" });
  return withGraph([...base.nodes, lost(ID.master), lost(ID.hub)], [...base.links, fail(ID.master), fail(ID.hub)]);
}
// render-01 lists the master and the hub lists desk: links that close a ring.
export const cycleNetwork = () => withGraph(base.nodes, [...base.links,
  { from: ID.render, to: ID.master, machine: "studio-master", result: "already_visited", detail: null }, { from: ID.hub, to: ID.desk, machine: "desk", result: "already_visited", detail: null }]);
// The master's own link to render-01 fails, the one through the hub works: the machine still answers.
export const failedLinkNetwork = () => withGraph(base.nodes.map((n) => (n.id === ID.render ? { ...n, names: [...n.names, { hub: ID.master, machine: "render-direct" }] } : n)), [...base.links,
  { from: ID.master, to: ID.render, machine: "render-direct", result: "unreachable", detail: "ssh: connect to host 10.0.4.12 port 22: Connection timed out" }]);
// Configuration results other than connected, one machine each.
export function resultsNetwork() {
  const odd = (i, machine, state, more) => ({ id: `0000000${i}-1c2d-4e3f-8a9b-0c1d2e3f4a5b`, names: [{ hub: ID.master, machine }], role: null, state, depth: null, parent: null, version: null, labels: [], ...more });
  const extra = [odd(1, "ci-runner", "rejected", { role: "leaf", version: "0.20.0" }), odd(2, "archive", "left", { role: "leaf", version: "0.20.0" }), odd(3, "old-tower", "no_response"), odd(4, "team-mac", "other_network", { role: "leaf", version: "0.19.4" })];
  const res = { left: "reached" }; // it left later: the link had been fine
  const rest = (id) => id !== ID.desk && id !== ID.laptop;
  return withGraph([...base.nodes.filter((n) => rest(n.id)), ...extra], [...base.links.filter((l) => rest(l.to)), ...extra.map((n) => ({ from: ID.master, to: n.id, machine: n.names[0].machine, result: res[n.state] || n.state, detail: null }))]);
}
export const LONG_NAME = "render-farm-basement-rack-02-slot-11-reserved-for-nightly-release-builds";
export function longNetwork() {
  const reason = "ssh: connect to host render-farm-basement-rack-02-slot-11.internal.example.net port 22: Operation timed out after waiting for the banner exchange";
  const nodes = base.nodes.map((n) => (n.id === ID.laptop ? { ...n, names: [{ hub: ID.master, machine: LONG_NAME }, { hub: ID.hub, machine: "rack-02-slot-11-through-the-lab-hub" }], labels: ["build", "linux", "nightly-release", "signed-artifacts-only"] } : n));
  return withGraph(nodes, base.links.map((l) => (l.to === ID.laptop ? { ...l, machine: LONG_NAME } : l)), { reach: { ...sampleReach(), [ID.laptop]: { ...silentAt(START - 25), reason } } });
}
// Enough machines that they fit only when zoomed out.
export function manyNetwork() {
  const nodes = [...base.nodes], links = [...base.links], reach = sampleReach();
  for (let i = 2; i <= 12; i++) {
    const id = `f0f0f0${two(i)}-7a6b-4c5d-9e8f-1a2b3c4d5e6f`, machine = `render-${two(i)}`;
    nodes.push(member(id, ID.hub, machine, "leaf", 2));
    links.push(reached(ID.hub, id, machine));
    reach[id] = answers(null);
  }
  return withGraph(nodes, links, { reach });
}
// The resource table's edge cases on the sample's machines.
export const budgetsNetwork = (budgets) => initialNetwork({ budgets: { ...sampleBudgets(), [ID.laptop]: readAt(START, axis(2000, 500, 0), axis(4096, 512, 0)), ...budgets } });
export { axis, readAt, START };
