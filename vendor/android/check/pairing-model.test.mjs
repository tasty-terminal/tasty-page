import test from "node:test";
import assert from "node:assert/strict";
import {
  COMPUTERS, access, codeFailures, connectFailures, formatCode, initialPairing, linkFailures, nextStep,
  pairingReducer, remaining, scanFailures, selected, shortId,
} from "../gallery/pairing-model.js";
import { PAIRING_STRINGS, prIn } from "../strings/pairing.js";
import { STRINGS } from "../strings/remote.js";

const [a, b, long] = COMPUTERS;
const step = (state, type, props) => pairingReducer(state, { type, attempt: state.attempt, ...props });
const review = (state = initialPairing(), computer = a, ttl) => step(step(state, "scan"), "read", { computer, ttl });
const wait = state => step(step(state, "start"), "code");
const approve = state => step(state, "result", { status: "ok" });
const select = (state, { deviceId }) => step(state, "select", { deviceId });

test("an image works without camera permission and cancelling the picker changes nothing", () => {
  for (const status of ["denied", "blocked"]) {
    const scan = step(step(initialPairing(), "scan"), "camera", { status });
    assert.equal(step(scan, "read", { computer: a }), scan);
    assert.equal(step(scan, "read", { image: true, error: "cancelled" }), scan);
    const opened = step(scan, "read", { image: true, computer: a });
    assert.equal(opened.screen, "review");
    assert.equal(opened.invite.server, a.server);
    for (const error of scanFailures) assert.equal(step(scan, "read", { image: true, error }).result, error);
  }
});

test("Hub access never grants access to a private server", () => {
  const out = step(review(), "hub", { signedIn: false });
  const custom = review(initialPairing(), { ...b, credentialRequired: true });
  assert.equal(access(out), "sign_in");
  assert.equal(access(custom), "missing_access");
  for (const state of [out, custom]) assert.equal(step(state, "start"), state);
  assert.equal(access(review()), "hub_access");
  assert.equal(access(review(initialPairing(), b)), "no_access_needed");
});

test("invitation expiry and the simulated computer's approval timeout are independent", () => {
  const expired = step(wait(review(initialPairing(), a, 33)), "advance", { seconds: 33 });
  assert.equal(expired.result, "expired");
  assert.equal(approve(expired), expired);
  assert.equal(remaining(review(expired)), 300);
  const timed = step(wait(review()), "advance", { seconds: 120 });
  assert.equal(timed.result, "approval_timeout");
  assert.equal(remaining(timed), 180);
  assert.equal(step(step(timed, "scan"), "read").invite, timed.invite);
});

test("a timeout or I/O failure before the code allows a new attempt with the same invitation", () => {
  const first = step(review(), "start");
  for (const status of ["device_timeout", "io"]) {
    const failed = step(first, "result", { status });
    assert.equal(failed.screen, "connecting");
    assert.equal(failed.result, status);
    assert.equal(failed.invite, first.invite);
    const retry = step(failed, "start");
    assert.equal(retry.screen, "connecting");
    assert.equal(retry.result, null);
    assert.equal(retry.invite, first.invite);
    assert.equal(retry.attempt, first.attempt + 1);
  }
});

test("a used or unknown invitation requires a new scan during code comparison", () => {
  const first = step(review(), "start");
  const code = step(first, "code");
  for (const status of ["consumed", "unknown_invitation"]) {
    const finished = step(code, "result", { status });
    assert.equal(finished.result, status);
    assert.equal(finished.invite, null);
    assert.deepEqual(finished.computers, []);
    assert.equal(nextStep(finished.result), "renew");
  }
});

test("only the current code exchange can add a computer", () => {
  assert.equal(formatCode(4209), "004209");
  const first = step(review(), "start");
  assert.equal(approve(first), first);
  const code = step(first, "code");
  assert.deepEqual(code.computers, []);
  for (const status of codeFailures) assert.deepEqual(step(code, "result", { status }).computers, []);
  const rejected = step(code, "result", { status: "rejected" });
  const retry = wait(step(step(rejected, "scan"), "read"));
  assert.equal(retry.invite, first.invite);
  assert.equal(step(retry, "result", { status: "ok", attempt: first.attempt }), retry);
  const popup = step(retry, "back");
  assert.ok(popup.confirm.cancel);
  assert.deepEqual(step(popup, "back"), retry);
  const cancelled = step(popup, "cancel");
  assert.equal(approve(cancelled), cancelled);
  const next = wait(review(cancelled, b));
  assert.equal(step(next, "result", { status: "ok", attempt: cancelled.late }), next);
  assert.deepEqual(approve(next).computers.map(c => c.deviceId), [b.deviceId]);
});

test("disconnect, reconnect, attach and unpair affect only the selected ID and attempt", () => {
  assert.equal(a.name, b.name);
  assert.notEqual(shortId(a.deviceId), shortId(b.deviceId));
  assert.equal(Buffer.byteLength(long.name), 128);
  const deviceId = a.deviceId;
  const paired = approve(wait(review()));
  const first = step(paired, "connect", { deviceId });
  const up = step(first, "link", { deviceId, status: "connected" });
  const down = step(up, "link", { deviceId, status: "disconnected" });
  const retry = step(down, "connect", { deviceId });
  assert.equal(retry.computers[0].link, "reconnecting");
  assert.equal(step(retry, "link", { deviceId, attempt: first.attempt, status: "nat" }), retry);
  const connected = step(retry, "link", { deviceId, status: "connected" });
  assert.equal(step(connected, "attach", { deviceId, attempt: first.attempt, status: "active" }), connected);
  const active = step(connected, "attach", { deviceId, status: "active" });
  const both = approve(wait(review(active, b)));
  const popup = step(select(both, a), "confirm");
  for (const changed of [step(popup, "back"), step(popup, "list"), select(popup, b)]) {
    assert.equal(changed.confirm, null);
    assert.equal(step(changed, "unpair", { deviceId }), changed);
  }
  const other = step(select(both, b), "confirm");
  assert.equal(step(other, "unpair", { deviceId }), other);
  const after = step(other, "unpair", { deviceId: b.deviceId });
  assert.deepEqual(after.computers, active.computers);
  assert.equal(selected(select(after, a)).attach, "active");
  assert.equal(after.removed, shortId(b.deviceId));
});

test("every failure has a recovery action and a string", () => {
  const groups = {
    retry: "no_qr image_error not_invitation corrupt malformed other rejected approval_timeout peer_missing request_timeout server_lost server_busy punch_cancelled nat_unsupported punch_failed device_timeout protocol io server_unavailable unanswered nat",
    renew: "expired consumed busy unknown_invitation tampered refused_tampered declined identity_mismatch",
    fix: "version field self unsupported_version alpn other_server no_p2p unavailable credential_rejected access_denied disabled peer_limits server_limits code_not_shown timeout exchange_protocol exchange_io cancelled not_paired",
  };
  const failures = new Set([...scanFailures, ...connectFailures, ...codeFailures, ...linkFailures]);
  for (const [step, names] of Object.entries(groups)) {
    for (const key of names.split(" ")) {
      assert.ok(failures.delete(key), key);
      assert.equal(nextStep(key), step, key);
      assert.ok(prIn("en", key));
    }
  }
  assert.equal(failures.size, 0);
});

test("four translations preserve arguments and explain the remote entry remains", () => {
  const languages = ["en", "ja", "ko", "zh-Hans"];
  for (const [key, entry] of Object.entries({ ...PAIRING_STRINGS, remote_paired_computers: STRINGS.remote_paired_computers })) {
    assert.ok(entry.note, key);
    for (const lang of languages) {
      assert.ok(entry[lang]?.trim(), key + lang);
      assert.deepEqual(entry[lang].match(/%\d+\$[sd]/g)?.sort() ?? [], entry.args.map((_, i) => "%" + (i + 1) + "$s"), key + lang);
    }
  }
  const stays = [/stays on the computer/, /残ります/, /남습니다/, /仍会保留/];
  languages.forEach((lang, i) => assert.match(prIn(lang, "unpair_body"), stays[i]));
});

test("server busy allows retry, invitation busy requires replacement and an unknown result requires recovery", () => {
  const first = step(review(), "start");
  const busy = step(first, "result", { status: "server_busy" });
  assert.equal(step(busy, "start").invite, first.invite);
  const consumed = step(first, "result", { status: "busy" });
  assert.equal(step(consumed, "back").invite, null);
  assert.equal(step(consumed, "start"), consumed);
  for (const status of ["timeout", "exchange_protocol", "exchange_io", "code_not_shown", "cancelled"]) {
    const finished = step(step(first, "code"), "result", { status });
    assert.equal(finished.result, status);
    assert.equal(finished.invite, null);
    assert.equal(step(finished, "dismiss"), finished);
    assert.equal(step(finished, "back").invite, null);
    assert.equal(approve(finished), finished);
  }
});
