// Tests for what the Network window shows (vendor/ui_kits/terminal/overlays/network_model.js): the response state table,
// the counts, the budget amounts, the two fields and the sample's rounds. It needs neither the build nor a browser.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ID, after, axis, axisUse, budgetState, cycleNetwork, failedLinkNetwork, fieldValue, initialNetwork, judge, judgeOn, longNetwork, machines, manyNetwork, multipathNetwork,
  networkReducer, pathTo, reachVariant, resultsNetwork, stepFrom, tally, topology, unconfiguredNetwork, unidentifiedNetwork,
} from "../vendor/ui_kits/terminal/overlays/network_model.js";
import { NETWORK_WINDOW_COPY, nwt } from "../vendor/ui_kits/terminal/overlays/network_window_copy.js";

const node = (over = {}) => ({ id: "x", names: [{ hub: "m", machine: "x" }], role: "leaf", state: "connected", depth: 1, parent: "m", ...over });
const reach = (over = {}) => ({ x: { reachable: true, last: 5, since: null, reason: null, behind: null, ...over } });
const ROUND = { type: "round" };
const rounds = (n) => Array(n).fill(ROUND);
const counts = (s) => Object.fromEntries(Object.entries(tally(machines(s.graph), s.reach)).map(([k, v]) => [k, v.length]).filter(([, n]) => n));
const kindOf = (s, id) => judge(machines(s.graph).find((n) => n.id === id), s.reach).kind;
const hubDown = () => after(initialNetwork(), { type: "down", id: ID.hub }, ...rounds(3));

test("the response state is the first line of the table that fits", () => {
  assert.deepEqual(judge(node({ depth: 0 }), {}), { kind: "self" });
  assert.deepEqual(judge(node({ state: "no_response", depth: null }), { x: null }), { kind: "outside" });
  assert.deepEqual(judge(node(), {}), { kind: "unknown" });
  assert.deepEqual(judge(node(), reach({ reachable: false, since: 4 })), { kind: "silent" });
  assert.deepEqual(judge(node({ depth: 2 }), reach({ reachable: false, behind: "h" })), { kind: "blocked", behind: "h" });
  assert.deepEqual(judge(node(), reach({ last: null })), { kind: "first" });
  assert.deepEqual(judge(node(), reach({ since: 6 })), { kind: "retry" });
  assert.deepEqual(judge(node(), reach()), { kind: "ok" });
  assert.deepEqual(judge(node({ depth: 2 }), reach({ last: null })), { kind: "ok" }, "a machine behind a hub never has a last success");
});

test("a silent hub: two silent, one blocked by it, one responding, and the master in no count", () => {
  const s = hubDown();
  assert.deepEqual(counts(s), { ok: 1, silent: 2, blocked: 1 });
  assert.deepEqual(tally(machines(s.graph), s.reach).silent.sort(), [ID.hub, ID.laptop].sort());
  assert.equal(judge(machines(s.graph).find((n) => n.id === ID.render), s.reach).behind, ID.hub);
  assert.equal(kindOf(s, ID.desk), "ok");
});

test("one or two failures are a temporary failure, the third is silence", () => {
  let s = after(initialNetwork(), { type: "down", id: ID.hub });
  assert.equal(kindOf(s, ID.hub), "ok");
  for (const want of ["retry", "retry", "silent"]) { s = networkReducer(s, ROUND); assert.equal(kindOf(s, ID.hub), want); }
});

test("the hub's recovery brings what is behind it back in one round, without configuring", () => {
  const down = hubDown();
  const s = after(down, { type: "up", id: ID.hub }, ROUND);
  assert.deepEqual(counts(s), { ok: 3, silent: 1 });
  assert.equal(s.graph, down.graph);
});

test("after a configuration a direct machine is not checked yet and one behind a hub responds", () => {
  const s = after(initialNetwork(), { type: "configure" }, { type: "finish" });
  assert.equal(kindOf(s, ID.desk), "first");
  assert.equal(kindOf(s, ID.render), "ok");
  assert.equal(kindOf(networkReducer(s, ROUND), ID.desk), "ok");
});

test("a second configure while one runs starts nothing, and only the master starts one", () => {
  const s = networkReducer(initialNetwork(), { type: "configure" });
  assert.ok(s.run);
  assert.equal(networkReducer(s, { type: "configure" }), s);
  assert.equal(networkReducer(initialNetwork({ role: "hub" }), { type: "configure" }).run, null);
});

test("a failed configuration keeps the current graph and its states, and a success clears it", () => {
  const start = initialNetwork();
  const s = after(start, { type: "failNext" }, { type: "configure" }, { type: "finish" });
  assert.equal(s.graph, start.graph);
  assert.equal(s.reach, start.reach);
  assert.ok(s.attempt.reason);
  assert.notEqual(s.attempt.graph.configId, s.graph.configId);
  const ok = after(s, { type: "configure" }, { type: "finish" });
  assert.equal(ok.attempt, null);
  assert.notEqual(ok.graph.configId, start.graph.configId);
});

test("one machine counts once however many names and paths it has, and nameless targets stay apart", () => {
  const multi = machines(multipathNetwork().graph).filter((n) => n.id === ID.render);
  assert.equal(multi.length, 1);
  assert.equal(multi[0].names.length, 2);
  const twice = { nodes: [node({ depth: 0, id: "m", names: [] }), node(), node({ names: [{ hub: "h", machine: "y" }] })], links: [] };
  assert.equal(machines(twice).find((n) => n.id === "x").names.length, 2);
  const lost = machines(unidentifiedNetwork().graph).filter((n) => !n.id);
  assert.equal(lost.length, 2);
  assert.deepEqual(new Set(lost.map((n) => n.names[0].machine)), new Set(["nas"]));
  assert.equal(counts(unidentifiedNetwork()).outside, 2);
});

test("a failed link alone does not make a machine silent, and other results are outside the checks", () => {
  const s = failedLinkNetwork();
  assert.equal(kindOf(s, ID.render), "ok");
  assert.ok(topology(s.graph).edges.some((e) => e.kind === "failed" && e.to === ID.render));
  assert.equal(counts(resultsNetwork()).outside, 4);
});

test("the path runs from the master down", () => {
  assert.deepEqual(pathTo(machines(initialNetwork().graph), ID.render), [ID.master, ID.hub, ID.render]);
  assert.equal(pathTo(machines(unidentifiedNetwork().graph), `?${ID.master}/nas`), null);
});

test("the layout places every machine once, cards never overlap and every edge stays in the frame", () => {
  for (const s of [initialNetwork(), unconfiguredNetwork(), multipathNetwork(), unidentifiedNetwork(), cycleNetwork(), failedLinkNetwork(), resultsNetwork(), longNetwork(), manyNetwork()]) {
    const g = topology(s.graph);
    const at = g.list.map((n) => g.pos[n.key]);
    assert.ok(at.every(Boolean));
    at.forEach((a, i) => at.slice(i + 1).forEach((b) => assert.ok(Math.abs(a.x - b.x) >= 168 || Math.abs(a.y - b.y) >= 48)));
    for (const e of g.edges) for (const [, x, y] of (e.d || "").matchAll(/(-?[\d.]+),(-?[\d.]+)/g)) {
      assert.ok(+x >= 0 && +x <= g.width && +y >= 0 && +y <= g.height, `${e.key} leaves the frame at ${x},${y}`);
    }
  }
});

test("the arrows walk the graph", () => {
  const g = topology(initialNetwork().graph);
  assert.equal(stepFrom(g, ID.render, "ArrowUp"), ID.hub);
  assert.equal(stepFrom(g, ID.hub, "ArrowDown"), ID.render);
  assert.equal(stepFrom(g, ID.desk, "ArrowRight"), ID.hub);
  assert.equal(stepFrom(g, ID.desk, "ArrowLeft"), null);
  assert.equal(stepFrom(g, ID.render, "Home"), ID.master);
});

test("the amounts are reserved plus direct, over the budget", () => {
  const desk = initialNetwork().budgets[ID.desk];
  const cpu = axisUse("cpu", desk.cpu), memory = axisUse("memory", desk.memory);
  assert.equal(nwt("cores", "en", cpu.amount), "3 / 8 cores");
  assert.equal(`${memory.amount} ${memory.unit}`, "6 / 16 GiB");
  assert.equal(cpu.ratio, 3 / 8);
  assert.deepEqual([cpu.reserved, cpu.direct], ["2", "1"]);
  assert.equal(axisUse("cpu", axis(8000, 1250, 0)).amount, "1.25 / 8");
  assert.equal(axisUse("cpu", axis(8000, 4, 0)).amount, "0.004 / 8", "a small amount does not read as 0");
});

test("no limit, a budget of 0, a use of 0 and a use over the budget read apart", () => {
  const free = axisUse("cpu", axis(null, 2000, 1000));
  assert.deepEqual([free.amount, free.ratio, free.over], ["3", null, null]);
  const zero = axisUse("cpu", axis(0, 1000, 0));
  assert.deepEqual([zero.amount, zero.ratio, zero.over], ["1 / 0", null, "1"]);
  const idle = axisUse("memory", axis(8192, 0, 0));
  assert.deepEqual([`${idle.amount} ${idle.unit}`, idle.ratio, idle.over], ["0 / 8 GiB", 0, null]);
  const over = axisUse("cpu", axis(8000, 7500, 1500));
  assert.deepEqual([over.amount, over.ratio, over.over], ["9 / 8", 1, "1"]);
  assert.equal(axisUse("memory", axis(16384, 40, 0)).amount, "40 MiB / 16 GiB");
});

test("a budget that can't be read keeps its earlier values, and says nothing about the response state", () => {
  const s = after(initialNetwork(), { type: "budgetDown", id: ID.desk }, ROUND);
  assert.equal(budgetState(s.budgets[ID.desk]), "stale");
  assert.equal(s.budgets[ID.desk].at, initialNetwork().budgets[ID.desk].at);
  assert.equal(kindOf(s, ID.desk), "ok");
  assert.equal(budgetState(s.budgets[ID.hub]), "ok");
  assert.equal(budgetState(s.budgets[ID.laptop]), "failed");
  assert.equal(budgetState(after(s, { type: "budgetDown", id: ID.desk }, ROUND).budgets[ID.desk]), "ok");
});

test("a row read again keeps its earlier values as earlier ones, and one never read has none", () => {
  const desk = initialNetwork().budgets[ID.desk];
  assert.equal(budgetState({ ...desk, status: "loading" }), "refreshing");
  assert.equal(budgetState({ status: "loading" }), "loading");
  assert.equal(budgetState({ ...desk, status: "loading", cpu: null, memory: null }), "loading");
  assert.equal(budgetState(undefined), "loading");
});

test("the fields take 1 to 600 seconds and 64 to 1024 KiB, whole numbers only", () => {
  for (const [kind, good, bad] of [["timeout", ["1", "10", "600"], ["0", "601", "", "1.5", "-1", "x"]], ["size", ["64", "1024"], ["63", "1025", ""]]]) {
    good.forEach((t) => assert.equal(fieldValue(kind, t), +t));
    bad.forEach((t) => assert.equal(fieldValue(kind, t), null, `${kind} ${t}`));
  }
});

test("every string has four languages with the same placeholders", () => {
  for (const [key, row] of Object.entries(NETWORK_WINDOW_COPY)) {
    assert.deepEqual(Object.keys(row), ["en", "ko", "ja", "zh-Hans"], key);
    const holes = (v) => (v.match(/\{\}/g) || []).length;
    for (const v of Object.values(row)) { assert.ok(v.trim(), key); assert.equal(holes(v), holes(row.en), key); }
  }
});

// the hub is the machine whose entry alone is missing
const MODES = ["null", "undefined", "empty", { missing: ID.hub }];
test("the current network without status data: connected machines are unknown, the master and unconnected ones keep their state", () => {
  for (const mode of MODES) {
    const s = reachVariant(resultsNetwork(), mode), list = machines(s.graph), label = JSON.stringify(mode);
    const connected = list.filter((n) => n.depth !== 0 && n.state === "connected").map((n) => n.key);
    const without = mode.missing ? [mode.missing] : connected;
    assert.ok(connected.includes(ID.hub) && connected.length > 1);
    for (const n of list) {
      const { kind } = judgeOn("current", n, s.reach);
      if (n.depth === 0) assert.equal(kind, "self", label);
      else if (n.state !== "connected") assert.equal(kind, "outside", label);
      else assert.equal(kind === "unknown", without.includes(n.key), `${label} ${n.key}`);
    }
    const by = tally(list, s.reach);
    assert.deepEqual([...by.unknown].sort(), [...without].sort(), label);
    assert.equal(by.outside.length, 4, label);
    for (const key of without) assert.ok(!by.ok.includes(key) && !by.silent.includes(key), label);
  }
  assert.equal(reachVariant(initialNetwork(), "null").reach, null);
  assert.equal(reachVariant(initialNetwork(), "undefined").reach, undefined);
  assert.deepEqual(reachVariant(initialNetwork(), "empty").reach, {});
  assert.ok(!(ID.hub in reachVariant(initialNetwork(), { missing: ID.hub }).reach));
});

test("a failed configuration's map has no response state, with status data or without", () => {
  const s = after(initialNetwork(), { type: "failNext" }, { type: "configure" }, { type: "finish" });
  for (const mode of ["given", ...MODES]) {
    const v = reachVariant(s, mode);
    for (const n of machines(v.attempt.graph)) assert.equal(judgeOn("attempt", n, v.reach), null);
    assert.equal(v.graph, s.graph);
    assert.equal(v.attempt.graph, s.attempt.graph);
  }
});

test("no status data and no response state for a failed configuration are different words in every language", () => {
  for (const lang of ["en", "ko", "ja", "zh-Hans"]) assert.notEqual(nwt("reach_unknown", lang), nwt("reach_none", lang), lang);
});

test("a round of checks on a network without status data fills it", () => {
  for (const mode of ["null", "undefined", "empty"]) {
    const s = networkReducer(reachVariant(initialNetwork(), mode), ROUND);
    assert.deepEqual(counts(s), { ok: 3, silent: 1 }, mode);
  }
});
