import test from "node:test";
import assert from "node:assert/strict";
import {
  initialPairing, samplePairing, pairingReducer as step, canApprove, canInvite, nextAction,
  QR_ROWS, formatCode, PHONES, LONG_SERVER,
} from "../vendor/ui_kits/terminal/overlays/pairing_model.js";
import { PAIRING_WINDOW_COPY } from "../vendor/ui_kits/terminal/overlays/pairing_window_copy.js";

const open = (s = initialPairing()) => step(s, { type: "new" });
const scan = (s, index = 0) => ({ type: "request", inviteId: s.invite.id, ...PHONES[index] });
const request = (s = open(), index) => step(s, scan(s, index));
const check = (s) => step(s, { type: "check", id: s.queue[0].id, checked: true });
const approve = (s, id = s.queue[0].id) => step(s, { type: "approve", id });
const reject = (s) => step(s, { type: "reject", id: s.queue[0].id });
const tick = (s, seconds) => step(s, { type: "advance", seconds });

test("replacement and close discard pending requests and stale events", () => {
  const s = check(request());
  for (const ended of [open(s), step(s, { type: "close" })]) {
    assert.notEqual(ended.invite?.id, s.invite.id);
    assert.deepEqual(ended.queue, []);
    assert.equal(step(ended, scan(s)), ended);
    assert.equal(approve(ended, s.queue[0].id), ended);
  }
});

test("comparison belongs to one request, even when two phones have the same name", () => {
  const s = request();
  assert.equal(approve(s), s);
  const both = request(check(s), 1);
  assert.equal(both.queue.length, 2);
  const next = reject(both);
  assert.equal(canApprove(next), false);
  assert.equal(approve(check(next), s.queue[0].id).devices.length, 0);
  const done = approve(check(next));
  assert.equal(done.devices[0].deviceId, PHONES[1].deviceId);
  assert.equal(done.queue.length, 0);
  assert.equal(request(done).result, "consumed");
  assert.equal(request(done, 1).devices.length, 1);
  const reopened = open(done);
  assert.equal(request(reopened, 1), reopened);
});

test("rejections count toward the three requests but leave the invitation unconsumed", () => {
  let s = open();
  for (let i = 1; i <= 3; i++) {
    s = reject(request(s));
    assert.equal(s.invite.end, null);
    assert.equal(s.invite.requests, i);
    assert.equal(nextAction(s), i < 3 ? "retry" : "renew");
  }
  assert.equal(request(s).result, "busy");
  assert.deepEqual(request(s).queue, []);
});

test("the earlier of 120 seconds and the invitation's five minutes wins, including equality", () => {
  for (const [elapsed, remaining, reason] of [[0, 120, "approval_timeout"], [180, 120, "expired"], [270, 30, "expired"]]) {
    const s = check(request(tick(open(), elapsed)));
    assert.equal(canApprove(tick(s, remaining - 1)), true);
    const late = tick(s, remaining);
    assert.equal(late.result, reason);
    assert.equal(canApprove(late), false);
    assert.equal(approve(late, s.queue[0].id).devices.length, 0);
    assert.equal(nextAction(late), reason === "expired" ? "renew" : "retry");
  }
  const queued = tick(request(tick(check(request()), 30), 1), 90);
  assert.equal(queued.queue.length, 1);
  assert.equal(canApprove(queued), false);
});

test("peer cancellation, silence, invalid requests and protocol mismatch give distinct next steps", () => {
  for (const type of ["ended", "silent"]) {
    const s = check(request());
    const ended = step(s, { type, id: s.queue[0].id });
    assert.equal(nextAction(ended), "retry");
    assert.equal(approve(ended, s.queue[0].id), ended);
  }
  const s = open();
  for (const error of ["tampered", "unknown_invitation", "unsupported_version"]) {
    const result = step(s, { ...scan(s), error });
    assert.equal(nextAction(result), error === "unsupported_version" ? null : "renew");
    assert.equal(result.invite.requests, 0);
  }
});

test("the open invitation keeps its server and pending requests through edits and registration retries", () => {
  const s = open(initialPairing({ signedIn: false, custom: LONG_SERVER }));
  assert.equal(step(s, { type: "source", source: "hub" }), s);
  const edit = step(s, { type: "field", field: "port", value: "8443" });
  assert.equal(edit.invite.server.port, "443");
  assert.equal(open(edit).invite.server.port, "8443");
  const pending = check(request(request(edit), 1));
  const retry = { type: "retry_registration" };
  assert.equal(step(pending, retry), pending);
  for (const status of ["auth", "denied", "offline"]) {
    const blocked = step(pending, { type: "registration", status });
    assert.equal(canInvite(blocked), false);
    assert.equal(open(blocked), blocked);
    const ready = step(blocked, retry);
    assert.equal(canInvite(ready), true);
    assert.equal(ready.invite, pending.invite);
    assert.equal(ready.queue, pending.queue);
    assert.ok(canApprove(ready));
    const next = open(ready);
    assert.notEqual(next.invite.id, pending.invite.id);
    assert.equal(next.invite.end, null);
    assert.deepEqual(next.invite.server, edit.custom);
  }
});

test("cancelling the first connection leaves no history and the next attempt starts connecting", () => {
  const deviceId = PHONES[0].deviceId;
  const connect = { type: "connect", deviceId };
  const pending = step(samplePairing(1), connect);
  const cancelled = step(pending, { type: "disconnect", deviceId, attempt: pending.devices[0].attempt });
  const device = cancelled.devices[0];
  assert.equal(device.link, "none");
  assert.equal(device.last, null);
  assert.equal(device.attempt, null);
  assert.equal(device.attach, "idle");
  assert.equal(step(cancelled, connect).devices[0].link, "connecting");
});

test("cancelling a reconnection preserves the time the connection dropped", () => {
  const deviceId = PHONES[0].deviceId;
  const connect = { type: "connect", deviceId };
  const pending = step(samplePairing(1), connect);
  const attempt = pending.devices[0].attempt;
  const connected = step(pending, { type: "link", status: "connected", deviceId, attempt });
  const dropped = step(tick(connected, 30), { type: "disconnect", deviceId, attempt });
  assert.equal(dropped.devices[0].last, 30);
  const retry = step(dropped, connect);
  assert.equal(retry.devices[0].link, "reconnecting");
  const cancelled = step(tick(retry, 60), { type: "disconnect", deviceId, attempt: retry.devices[0].attempt });
  const device = cancelled.devices[0];
  assert.equal(device.link, "disconnected");
  assert.equal(device.last, 30);
  assert.equal(device.attempt, null);
  assert.equal(device.attach, "idle");
});

test("late connection and attach results cannot revive a cancelled attempt or an unpaired device", () => {
  const deviceId = PHONES[0].deviceId;
  const connect = { type: "connect", deviceId };
  const s = step(samplePairing(2), connect);
  const attempt = s.devices[1].attempt;
  const success = { type: "link", status: "connected", deviceId, attempt };
  const cancel = step(s, { type: "disconnect", deviceId, attempt });
  assert.equal(step(cancel, success), cancel);
  const again = step(cancel, connect);
  assert.equal(step(again, success), again);
  const linked = step(again, { ...success, attempt: again.devices[1].attempt });
  const attached = step(linked, { type: "attach", status: "failed", deviceId, attempt: again.devices[1].attempt });
  assert.equal(attached.devices[1].link, "connected");
  assert.equal(attached.devices[1].attach, "failed");
  const removed = step(attached, { type: "unpair", deviceId });
  assert.deepEqual(removed.devices, [s.devices[0]]);
  assert.equal(step(removed, success), removed);
});

test("sample data is display-only and the artwork cannot be a QR version", () => {
  assert.equal(formatCode(4209), "004209");
  assert.equal(formatCode("004209"), "004209");
  assert.equal(QR_ROWS.length % 2, 0);
  assert.ok(QR_ROWS.every((row) => row.length === QR_ROWS.length));
  assert.doesNotMatch(JSON.stringify(check(request(open(samplePairing(2)), 2))), /secret|credential|TASTY-PAIR/i);
});

test("all proposed app keys have four translations with matching placeholders", () => {
  for (const [key, row] of Object.entries(PAIRING_WINDOW_COPY)) {
    assert.match(key, /^pairing_window\./);
    for (const lang of ["en", "ko", "ja", "zh-Hans"]) {
      assert.ok(row[lang]?.trim(), key);
      assert.equal(row[lang].split("{}").length, row.en.split("{}").length, key);
    }
  }
});
