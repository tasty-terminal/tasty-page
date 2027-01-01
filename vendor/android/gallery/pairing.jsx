import React from "react";
import { Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { pr, prIn } from "../strings/pairing.js";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { FontScale, OverPage, TABLET, TABLET_HEIGHT, s } from "./remote-kit.jsx";
import { RemotePage } from "./remote-page.jsx";
import { LARGE_TYPE, NARROW } from "./remote-keys.jsx";
import { PairingFrame } from "./pairing-kit.jsx";
import { PairingLive } from "./pairing-live.jsx";
import {
  COMPUTERS, codeFailures, connectFailures, initialPairing, linkFailures, mayBeListed, nextStep, pairingReducer, scanFailures,
} from "./pairing-model.js";

const [a, b, long] = COMPUTERS;
const empty = initialPairing();
const step = (state, type, props) => pairingReducer(state, { type, attempt: state.attempt, ...props });
const scan = step(empty, "scan");
const review = (computer, ttl) => step(scan, "read", { computer, ttl });
const connecting = step(review(a), "start");
const code = step(connecting, "code");
const one = step(code, "result", { status: "ok" });
const computers = COMPUTERS.map(({ deviceId, name, server }, i) => ({
  deviceId, name, server, pairedAt: empty.now, link: i ? "none" : "connected", attach: i ? "idle" : "active", attempt: i ? null : 1,
}));
const many = { ...one, computers, result: null };
const details = (device, link, attach = "idle") => ({
  ...step(many, "select", device),
  computers: computers.map(c => c.deviceId === device.deviceId ? { ...c, link, attach, disconnectedAt: empty.now + 90 } : c),
});
const unpair = step(details(b, "none"), "confirm");
const removed = step(unpair, "unpair", { deviceId: b.deviceId });
const privateServer = review({ ...long, credentialRequired: true });

function Cases({ name, frames, lang = "en", narrow = false }) {
  return frames.map(([id, label, state]) => (
    <View key={id} name={"pairing-" + name + "-" + id} label={label}>
      <FontScale scale={narrow ? LARGE_TYPE : 1}>
        <PairingFrame state={state} lang={lang} t={(...args) => prIn(lang, ...args)} width={narrow ? NARROW : undefined} />
      </FontScale>
    </View>
  ));
}

function Decisions({ rows }) {
  return <SpecTable head={["State", "Form", "String key", "Action"]} rows={rows} mono={[2]} />;
}

function FailureCases({ name, state, failures }) {
  return <Cases name={name} frames={failures.map(key => [key, key.replaceAll("_", " "), { ...state, result: key }])} />;
}

function connectionAction(key) {
  if (mayBeListed(key)) return pr("retry") + " / " + pr("new_scan") + ". " + pr("listed");
  const step = nextStep(key);
  return pr(step === "retry" ? "retry" : step === "renew" ? "new_scan" : "back");
}

export function RemotePairingSection() {
  return (
    <Section id="remote-pairing" title="Pair with a computer">
      <div>
        <Spec id="pairing-entry" title="Paired computers" when={COPY.pairingEntryWhen}>
          <Decisions rows={[
            ["Remote › More", "Third menu row", "remote_paired_computers", "Open list"],
            ["Empty", "Replace", "pairing_empty", "Scan invitation or +"],
            ["Paired", "Name over short ID and link state", "pairing_pair", "Open computer or add another"],
            ["Approved", "Dismissible band", "pairing_approved", "Connect from the computer page"],
          ]} />
          <Prose k="pairingEntryNote" />
          <Views>
            <View name="pairing-more" label="Remote › More">
              <OverPage kind="list" title={s("remote_title")} page={<RemotePage />}>
                <ListPopupRow label={s("remote_edit_config")} />
                <ListPopupRow label={s("remote_keys")} />
                <ListPopupRow label={pr("remote_paired_computers")} pressed />
              </OverPage>
            </View>
            <Cases name="entry" frames={[["empty", "Empty", empty], ["one", "After approval", one],
              ["many", "Two names alike and a 128-byte name", many]]} />
            <View name="pairing-tablet" label="Tablet" wide><PairingFrame state={many} width={TABLET} height={TABLET_HEIGHT} /></View>
          </Views>
        </Spec>

        <Spec id="pairing-scan" title="Scan or choose an image" when={COPY.pairingScanWhen}>
          <Decisions rows={[
            ["Camera allowed", "Viewfinder", "pairing_aim", "Choose image or Back"],
            ["Denied / blocked", "Replace", "pairing_ask / pairing_settings", "Ask again or open settings. Image stays available"],
            ["Picker cancelled", "Same page", "pairing_image", "Choose image"],
            ...scanFailures.map(key => [key, "Android band", "pairing_" + key, nextStep(key) === "fix" ? pr(key) : key === "expired" ? pr("new_scan") : pr("again")]),
          ]} />
          <Prose k="pairingScanNote" />
          <Views>
            <Cases name="scan" frames={[["ready", "Camera allowed", scan], ["denied", "Ask again", { ...scan, camera: "denied" }],
              ["blocked", "Settings only", { ...scan, camera: "blocked" }],
              ["cancelled", "Image picker cancelled", { ...scan, camera: "denied" }]]} />
            <FailureCases name="scan" state={scan} failures={scanFailures} />
          </Views>
        </Spec>

        <Spec id="pairing-invitation" title="Review the invitation" when={COPY.pairingInvitationWhen}>
          <Decisions rows={[
            ["Hub", "Read-only server and access", "pairing_hub_access", "Connect"],
            ["Signed out", "Warning band", "pairing_sign_in", "Sign in through Settings"],
            ["Self-hosted", "Read-only host and port", "pairing_no_access_needed", "Connect"],
            ["Credentials missing", "Warning band", "pairing_missing_access", "Cancel"],
            ["Near expiry", "Countdown with a warning glyph", "pairing_expires", "Connect while valid"],
          ]} />
          <SpecTable head={["Contract", "Default", "Phone"]} rows={[
            ["Invitation lifetime", "300 s, configurable", "Use expires_unix minus current time. Rescanning never resets the clock."],
            ["Approval", "120 s, configurable on the computer", "The earlier of expiry and the approval deadline wins. Only the computer knows the deadline."],
            ["Clock difference", "120 s tolerance", "The scanner reports local expiry only after the allowed skew. The computer decides at expiry."],
          ]} />
          <Prose k="pairingInvitationNote" />
          <Views><Cases name="invitation" frames={[["hub", "Signed in", review(a)], ["out", "Signed out", { ...review(a), hubSignedIn: false }],
            ["ipv6", "IPv6, no credentials", review(b)], ["long", "Long DNS name", review(long)],
            ["missing", "Private server, access missing", privateServer], ["short", "About to expire", review(a, 8)]]} /></Views>
        </Spec>

        <Spec id="pairing-code" title="Compare six digits" when={COPY.pairingCodeWhen}>
          <Decisions rows={[
            ["Waiting", "Mono digits at font-size-max", "pairing_compare", "Approve on the computer or cancel here"],
            ["Back", "Confirmation popup", "pairing_cancel_title", "Keep waiting or cancel"],
            ...codeFailures.map(key => {
              const step = nextStep(key);
              return [key, "Replace", "pairing_" + key, pr(step === "retry" ? "same" : step === "renew" ? "renew" : "recovery")];
            }),
          ]} />
          <Prose k="pairingCodeNote" />
          <Views>
            <Cases name="code" frames={[["zero", "Leading zeros", code], ["second", "Another computer", step(step(review(b), "start"), "code")],
              ["cancel", "Cancel or Back", step(code, "back")]]} />
            <Cases name="code" narrow frames={[["narrow", "320 dp at 1.3×", code]]} />
            <FailureCases name="code" state={code} failures={codeFailures} />
          </Views>
        </Spec>

        <Spec id="pairing-connect" title="Connect before comparing codes" when={COPY.pairingConnectWhen}>
          <Decisions rows={[
            ["Starting", "Progress block", "pairing_connecting", "Cancel"],
            ...connectFailures.map(key => [key, "Replace", "pairing_" + key, connectionAction(key)]),
          ]} />
          <SpecTable head={["Next step", "Connection or approval result"]} rows={
            [["retry", "Retry"], ["renew", "New invitation"], ["fix", "Fix first"]].map(([step, label]) => [
              label, [...new Set([...connectFailures, ...codeFailures])].filter(key => nextStep(key) === step).join(", "),
            ])
          } />
          <Prose k="pairingConnectNote" />
          <Views>
            <Cases name="connect" frames={[["start", "Before the code", connecting]]} />
            <FailureCases name="connect" state={connecting} failures={connectFailures} />
          </Views>
        </Spec>

        <Spec id="pairing-computer" title="Connection and workspaces" when={COPY.pairingComputerWhen}>
          <Decisions rows={[
            ["Paired", "Connection row", "pairing_none", "Connect"],
            ["Connecting / reconnecting", "Progress row", "pairing_reconnecting", "Back"],
            ["Connected", "Success mark", "pairing_connected", "Back or unpair"],
            ["Disconnected", "Time under Connection", "pairing_disconnected", "Reconnect"],
            ...linkFailures.map(key => [key, "Band", "pairing_" + key, key === "not_paired" ? pr("scan") : "Reconnect after checking the cause"]),
            ["Workspace", "Separate detail line", "pairing_idle / pairing_active / pairing_failed", "Keep the connection"],
            ["Unpair", "Confirmation popup", "pairing_unpair_body", "Cancel or unpair this ID"],
            ["Removed", "List with band", "pairing_removed", "Dismiss"],
          ]} />
          <Prose k="pairingComputerNote" />
          <Views><Cases name="computer" frames={[
            ...["none", "connecting", "connected", "disconnected", "reconnecting", ...linkFailures].map(key => [key, key.replaceAll("_", " "), details(b, key)]),
            ["active", "Attached", details(a, "connected", "active")], ["failed", "Link up, attach failed", details(a, "connected", "failed")],
            ["long", "Long name and server", details(long, "none")], ["confirm", "Remove one of two namesakes", unpair], ["removed", "Other connections stay open", removed],
          ]} /></Views>
        </Spec>

        <Spec id="pairing-languages" title="Four languages at 320 dp" when={COPY.pairingLanguagesWhen}>
          <Decisions rows={[
            ["Long values", "Wrap IDs and addresses, cut the end of a name", "pairing_device", "Check the ID"],
            ["Waiting", "Six digits in one line", "pairing_code", "Cancel"],
            ["Unpair", "ID first, buttons stack when needed", "pairing_unpair_title", "Cancel or unpair"],
          ]} />
          <Prose k="pairingLanguagesNote" />
          <Views>{["en", "ja", "ko", "zh-Hans"].map(lang => <Cases key={lang} name={lang} lang={lang} narrow frames={[
            ["list", lang + " · List", many], ["permission", lang + " · Camera", { ...scan, camera: "blocked" }],
            ["review", lang + " · Server", privateServer], ["code", lang + " · Code", code],
            ["listed", lang + " · Connection lost before the code", { ...connecting, result: "io" }],
            ["recovery", lang + " · Unknown result", { ...code, result: "timeout" }],
            ["computer", lang + " · Computer", details(long, "connected", "failed")], ["confirm", lang + " · Unpair", unpair],
          ]} />)}</Views>
        </Spec>

        <Spec id="pairing-live" title="Try pairing" when={COPY.pairingLiveWhen}>
          <Stage><PairingLive /></Stage>
          <Decisions rows={[
            ["Scanner", "Choose a sample result outside the phone", "pairing_image", "Scan or choose image"],
            ["Comparing", "Computer controls outside the phone", "pairing_waiting", "Approve, reject or advance the clock"],
            ["Paired", "Choose a row on the phone", "pairing_connect", "Set link and attach results separately"],
          ]} />
          <Prose k="pairingLiveNote" />
        </Spec>
      </div>
    </Section>
  );
}
