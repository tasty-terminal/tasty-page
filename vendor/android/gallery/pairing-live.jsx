import React, { useReducer, useState } from "react";
import { ListPopup, ListPopupRow } from "../parts/list-popup.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { GroupHeading, ListRow } from "../parts/list-row.jsx";
import { pr } from "../strings/pairing.js";
import { Phone, s } from "./remote-kit.jsx";
import { PairingFrame } from "./pairing-kit.jsx";
import {
  COMPUTERS, connectFailures, initialPairing, linkFailures, pairingReducer, scanFailures, selected, shortId,
} from "./pairing-model.js";

const group = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm)" };
const control = { background: "var(--tasty-bg-app)", color: "var(--tasty-text-primary)", fontFamily: "var(--tasty-font-ui)",
  fontSize: "var(--tasty-font-size-body)", border: "var(--tasty-border-width) solid var(--tasty-border-control)",
  borderRadius: "var(--tasty-radius)", padding: "var(--tasty-space-sm)", maxWidth: "100%", cursor: "pointer" };

function Control({ children, run }) {
  return <button type="button" style={control} onClick={run}>{children}</button>;
}

function Options({ label, value, items, change }) {
  return <label style={{ ...group, maxWidth: "100%" }}>{label}
    <select value={value} onChange={event => change(event.target.value)} style={control}>
      {items.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select>
  </label>;
}

// Only the route into pairing is active in this sample.
function RemoteEntry({ menu, send }) {
  const page = <PageFrame title={s("remote_title")} back={false}
    actions={<TitleButton icon="more" label={s("page_more")} onPress={!menu ? send("more") : undefined} />}>
    <GroupHeading label={s("remote_hosts_heading")} />
    <ListRow name={s("remote_hosts_empty_title")} />
  </PageFrame>;
  return <Phone width={320}>{menu ?
    <ListPopup title={s("remote_title")} under={page} expanded onDismiss={send("back")} dismissLabel={pr("dismiss")}>
      <ListPopupRow label={s("remote_edit_config")} disabled />
      <ListPopupRow label={s("remote_keys")} disabled />
      <ListPopupRow label={pr("remote_paired_computers")} onPress={send("list")} />
    </ListPopup> : page}</Phone>;
}

function ScannerControls({ state, send, choice, setChoice, read }) {
  const options = COMPUTERS.flatMap((c, i) => state.computers.some(d => c.deviceId === d.deviceId)
    ? [] : [[String(i), shortId(c.deviceId) + " · " + pr(c.kind)]]);
  if (options.some(([key]) => key === "2")) options.push(["private", "Self-hosted server requiring credentials"]);
  if (state.invite) options.unshift(["same", "Same invitation"]);
  return <>
    <div style={group}>
      <Control run={send("camera", { status: "denied" })}>Camera denied</Control>
      <Control run={send("camera", { status: "blocked" })}>Camera blocked</Control>
      <Control run={send("camera", { status: "allowed" })}>Camera allowed</Control>
    </div>
    <Options label="Scan or image result" value={choice} change={setChoice} items={[
      ...options, ["cancelled", "Image selection cancelled"], ...scanFailures.map(key => [key, pr(key)]),
    ]} />
    {state.camera === "allowed" && !["cancelled", "image_error", "no_qr"].includes(choice) &&
      <Control run={() => read(false)}>Scan</Control>}
  </>;
}

function ComputerControls({ computer, send }) {
  const { deviceId, attempt, link } = computer;
  const reply = (status, type = "link") => send(type, { deviceId, attempt, status });
  if (link === "connected") return <div style={group}>
    <Control run={reply("active", "attach")}>Attach succeeds</Control>
    <Control run={reply("failed", "attach")}>Attach fails</Control>
    <Control run={reply("disconnected")}>Disconnect</Control>
  </div>;
  if (!attempt) return null;
  return <div style={group}>
    <Control run={reply("connected")}>Link succeeds</Control>
    {linkFailures.map(key => <Control key={key} run={reply(key)}>{pr(key)}</Control>)}
  </div>;
}

export function PairingLive() {
  const [state, dispatch] = useReducer(pairingReducer, undefined, initialPairing);
  const [choice, setChoice] = useState("");
  const [failure, setFailure] = useState(connectFailures[0]);
  const { screen, result, confirm, invite, attempt } = state;
  const send = (type, props) => () => dispatch({ type, ...props });
  const reply = status => send("result", { attempt, status });
  const available = COMPUTERS.findIndex(c => !state.computers.some(d => d.deviceId === c.deviceId));
  const source = choice || (invite ? "same" : available < 0 ? "no_qr" : String(available));
  function read(image) {
    const computer = source === "private" ? { ...COMPUTERS[2], credentialRequired: true } : COMPUTERS[source];
    const error = !computer && source !== "same" ? source : null;
    dispatch({ type: "read", image, computer, error });
    setChoice("");
  }
  const actions = {
    onBack: () => { setChoice(""); dispatch({ type: "back" }); }, onDismiss: send("dismiss"), onScan: send("scan"),
    onImage: () => read(true), onPermission: send("camera", { status: "allowed" }), onStart: send("start"),
    onSelect: deviceId => dispatch({ type: "select", deviceId }),
    onConnect: send("connect", { deviceId: state.deviceId }), onConfirm: send("confirm"),
    onAccept: confirm?.cancel ? send("cancel") : send("unpair", { deviceId: confirm?.deviceId }),
  };
  return (
    <div data-pairing-live="" style={{ ...group, alignItems: "flex-start", gap: "var(--tasty-space-lg)", width: "100%" }}>
      <style>{`
        [data-pairing-live] [tabindex] { cursor: pointer; }
        [data-pairing-live] :focus-visible {
          outline: var(--tasty-focus-ring-width) solid var(--tasty-border-focus) !important;
          outline-offset: var(--tasty-border-width);
        }
        [data-pairing-live] [data-list-row]:focus-visible, [data-pairing-live] [data-popup-item]:focus-visible {
          outline-offset: calc(-1 * var(--tasty-focus-ring-width));
        }
      `}</style>
      <div data-pairing-screen={screen} data-computer-count={state.computers.length}>
        {screen === "remote" || screen === "more" ? <RemoteEntry menu={screen === "more"} send={send} />
          : <PairingFrame key={screen} state={state} actions={actions} width={320} />}
      </div>
      <div role="group" aria-label="Sample controls" style={{ display: "flex", flexDirection: "column", alignItems: "flex-start",
        gap: "var(--tasty-space-md)", flex: "1 1 var(--tasty-android-popup-max-width)", minWidth: 0, fontSize: "var(--tasty-font-size-body)" }}>
        <strong>Sample controls</strong>
        <div style={group}>
          {screen !== "remote" && <Control run={actions.onBack}>System back</Control>}
          <Control run={() => { setChoice(""); setFailure(connectFailures[0]); dispatch({ type: "reset" }); }}>Reset sample</Control>
          {invite && !result && <Control run={send("advance", { seconds: 30 })}>Advance 30 s</Control>}
          {state.late != null && <Control run={send("result", { attempt: state.late, status: "ok" })}>Late result arrives</Control>}
        </div>
        {screen === "scan" && <ScannerControls state={state} send={send} choice={source} setChoice={setChoice} read={read} />}
        {screen === "review" && invite.kind === "hub" &&
          <Control run={send("hub", { signedIn: !state.hubSignedIn })}>{state.hubSignedIn ? "Hub signs out" : "Hub signs in"}</Control>}
        {screen === "connecting" && !result && <>
          <Control run={send("code", { attempt })}>Computer shows code</Control>
          <Options label="Connection failure" value={failure} change={setFailure} items={connectFailures.map(key => [key, pr(key)])} />
          <Control run={reply(failure)}>Fail connection</Control>
        </>}
        {screen === "code" && !result && !confirm && <div style={group}>
          <Control run={reply("ok")}>Computer approves</Control>
          <Control run={reply("rejected")}>Computer rejects</Control>
          <Control run={reply("consumed")}>Another device approved</Control>
          <Control run={reply("unknown_invitation")}>Invitation replaced</Control>
          <Control run={reply("code_not_shown")}>Code display fails</Control>
          <Control run={reply("timeout")}>No reply</Control>
          <Control run={reply("exchange_protocol")}>{pr("protocol")}</Control>
          <Control run={reply("exchange_io")}>Exchange interrupted</Control>
        </div>}
        {screen === "computer" && !confirm && <ComputerControls computer={selected(state)} send={send} />}
      </div>
    </div>
  );
}
