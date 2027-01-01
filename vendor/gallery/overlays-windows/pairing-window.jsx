import React from "react";
import { Button } from "../../components/index.js";
import { Section, Spec, Stage, Views, View, Meta, Note, Do, Dont } from "../parts/specimen.jsx";
import { SettingsRemoteAttachFrame } from "../parts/overlay-frames.jsx";
import { PairedDevicesEntry, PairingWindow, useSamplePairing } from "../../ui_kits/terminal/overlays/pairing_window.jsx";
import { LONG_SERVER, PHONES, pairingReducer as step, samplePairing, shortId } from "../../ui_kits/terminal/overlays/pairing_model.js";
import { pwt } from "../../ui_kits/terminal/overlays/pairing_window_copy.js";

const col = { display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", minWidth: 0 };
const row = { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm)" };
const scan = (s, phone = 0) => ({ type: "request", inviteId: s.invite?.id, ...PHONES[phone] });
const linkEvent = (device, type, status) => ({ type, status, deviceId: device.deviceId, attempt: device.attempt });

function PhoneControls({ device, dispatch }) {
  const [cancelled, setCancelled] = React.useState(null);
  const send = (type, status) => dispatch(linkEvent(device, type, status));
  const joining = ["connecting", "reconnecting"].includes(device.link);
  return (
    <div style={row}>
      <span className="g-cap">{shortId(device.deviceId)}</span>
      {device.link === "connected" ? (
        <>
          <Button size="sm" onClick={() => send("attach", "active")}>Attach succeeds</Button>
          <Button size="sm" onClick={() => send("attach", "failed")}>Attach fails</Button>
          <Button size="sm" onClick={() => send("disconnect")}>Drop connection</Button>
        </>
      ) : joining ? (
        <>
          <Button size="sm" onClick={() => send("link", "connected")}>Connected</Button>
          <Button size="sm" onClick={() => send("link", "nat")}>NAT failure</Button>
          <Button size="sm" onClick={() => send("link", "unanswered")}>No response</Button>
          <Button size="sm" onClick={() => { setCancelled(linkEvent(device, "link", "connected")); send("disconnect"); }}>Cancel connection</Button>
        </>
      ) : <Button size="sm" onClick={() => send("connect")}>Phone connects</Button>}
      {cancelled && <Button size="sm" onClick={() => dispatch(cancelled)}>Late success</Button>}
    </div>
  );
}

function LivePairing() {
  const [s, dispatch] = useSamplePairing();
  const [open, setOpen] = React.useState(false);
  const entry = React.useRef(null);
  const request = s.queue[0];
  const active = s.invite && !s.invite.end;
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => entry.current?.querySelector("button")?.focus());
  };
  const control = (label, action, disabled) => (
    <Button size="sm" disabled={disabled} onClick={() => dispatch(action)}>{label}</Button>
  );
  return (
    <div data-pairing-live="" style={{ ...col, width: "100%" }}>
      <div ref={entry} inert={open ? "" : undefined}>
        <span className="g-cap">Settings › General › Remote attach</span>
        <PairedDevicesEntry count={s.devices.length} onOpen={() => setOpen(true)} />
      </div>
      {open && (
        <>
          <div style={{ position: "relative", height: "var(--tasty-pairing-window-height)" }}>
            <PairingWindow state={s} dispatch={dispatch} onClose={close} />
          </div>
          <div role="group" aria-label="Specimen controls" style={col}>
            <strong className="g-cap">Specimen controls · elapsed {s.now} s</strong>
            <div style={row}>
              {control("Phone scans", scan(s), !s.invite)}
              {control("Other Pixel scans", scan(s, 1), !s.invite)}
              {control("Phone cancels", { type: "ended", id: request?.id }, !request)}
              {control("Phone stops responding", { type: "silent", id: request?.id }, !request)}
            </div>
            <div style={row}>
              {control("+30 s", { type: "advance", seconds: 30 })}
              {control("Approval deadline", { type: "advance", seconds: request?.deadline - s.now }, !request)}
              {control("Invitation expires", { type: "advance", seconds: s.invite?.expires - s.now }, !active)}
            </div>
            <div style={row}>
              <span className="g-cap">Server registration</span>
              {["ready", "auth", "denied", "offline"].map((status, i) => (
                <Button key={status} size="sm" aria-pressed={s.registration === status}
                  variant={s.registration === status ? "primary" : "secondary"}
                  onClick={() => dispatch({ type: "registration", status })}>
                  {["Ready", "Credentials refused", "Device refused", "Unreachable"][i]}
                </Button>
              ))}
            </div>
            {s.devices.map((device) => <PhoneControls key={device.deviceId} device={device} dispatch={dispatch} />)}
            <div><Button size="sm" onClick={() => { dispatch({ type: "reset" }); close(); }}>Reset sample</Button></div>
          </div>
        </>
      )}
    </div>
  );
}

const empty = samplePairing();
const waiting = step(empty, { type: "new" });
const approval = step(waiting, scan(waiting));
const id = approval.queue[0].id;
const checked = step(approval, { type: "check", id, checked: true });
const paired = step(checked, { type: "approve", id });
const twins = samplePairing(2);
const long = samplePairing(3, { signedIn: false, custom: LONG_SERVER });
const act = (s, type, status) => step(s, linkEvent(s.devices[0], type, status));
const joining = act(paired, "connect");
const connected = act(joining, "link", "connected");
const dropped = act(connected, "disconnect");
const narrow = { width: "var(--tasty-pairing-frame-width)" };
const languages = ["en", "ko", "ja", "zh-Hans"];

function Frame({ name, label, state, theme, ...props }) {
  return (
    <View wide name={"pairing-" + name} label={label}>
      <div data-theme={theme} inert="">
        <PairingWindow state={state} still {...props} />
      </div>
    </View>
  );
}

const invitationFrames = [
  ["waiting", "Waiting for a scan · default server · no devices", waiting],
  ["compare", "Check the code on the phone first · another phone is waiting", step(approval, scan(approval, 1))],
  ["checked", "Ready to approve · the code keeps both leading zeros", checked],
  ["rejected", "Rejected · scan again", step(approval, { type: "reject", id })],
  ["used", "Approved · one phone remembered · waiting for its first connection", paired],
  ["expired", "Invitation expired during approval", step(checked, { type: "advance", seconds: 300 })],
  ["timeout", "Approval timed out with three minutes left on the invitation", step(checked, { type: "advance", seconds: 120 })],
  ["replaced", "New invitation · previous requests ended", step(approval, { type: "new" })],
  ["close", "Esc during approval · keep open by default", approval, { initialConfirm: "close" }],
  ["replace", "Replace while a request is pending", approval, { initialConfirm: "new" }],
];

const deviceFrames = [
  ["twins", "Same display name · two device IDs", twins],
  ["long", "Three phones · long name and server address", long, { style: narrow }],
  ["connecting", "Phone connecting", joining],
  ["connected", "Connected · remote attach inactive", connected],
  ["active", "Connected · remote attach active", act(connected, "attach", "active")],
  ["attach-failed", "Connected · workspace unavailable", act(connected, "attach", "failed")],
  ["disconnected", "Disconnected · last time", dropped],
  ["reconnecting", "Phone reconnecting", act(dropped, "connect")],
  ["nat", "Direct connection blocked", act(joining, "link", "nat")],
  ["unanswered", "Phone silent", act(joining, "link", "unanswered")],
  ["unpair", "Confirm on the selected phone’s row", twins, { initialRemove: PHONES[0].deviceId }],
];

const serverFrames = [
  ["custom", "Self-hosted server for the next invitation · the current server stays fixed", step(waiting, { type: "source", source: "custom" })],
  ["signed-out", "Signed out of Tasty Hub · OS close button", samplePairing(0, { signedIn: false }), { osClose: true }],
  ...["auth", "denied", "offline"].flatMap((status) => languages.map((lang) => [
    lang === "en" ? status : status + "-" + lang, pwt(status) + " · " + lang,
    step(empty, { type: "registration", status }), { lang, style: narrow },
  ])),
];

function frames(list) {
  return list.map(([name, label, state, props]) => <Frame key={name} name={name} label={label} state={state} {...props} />);
}

function ErrorMap() {
  const rows = [
    ["Android only", "Unrelated QR, damaged data or malformed invitation", "Scan a valid invitation."],
    ["Android only", "Unsupported invitation version or required field", "Update Tasty."],
    ["Android only", "Own invitation", "Scan the other device’s invitation."],
    ["Android only", "Expired or altered invitation detected by the phone", "Get a new invitation."],
    ["Android only", "Server mismatch or computer missing", "Check the invitation server and whether the computer is online."],
    ["Android only", "Server rejected the phone’s credentials", "Get valid credentials for the invitation server and try again."],
    ["Android only", "Server denied access to the phone", "Ask the server administrator to allow this phone, then try again."],
    ["Android only", "NAT blocked the direct connection during pairing", "Switch networks and try pairing again."],
    ["PC sees a closed request", "Phone cancels or cannot display the code", pwt("ended") + " " + pwt("retry")],
    ...["rejected", "approval_timeout", "silent"].map((key) => ["PC", pwt(key), pwt("retry")]),
    ...["expired", "consumed", "busy", "unknown_invitation", "tampered"].map((key) => ["PC", pwt(key), pwt("renew")]),
    ["PC", "Unsupported request version", pwt("unsupported_version")],
    ["PC", "This computer failed to register with the server", [pwt("auth"), pwt("denied"), pwt("offline")].join(" ")],
    ["PC", "Direct connection to a paired phone failed", pwt("nat") + " " + pwt("unanswered")],
    ["PC", "Approval succeeded only on this computer", pwt("recovery")],
  ];
  return (
    <table style={{ width: "100%", textAlign: "left", fontSize: "var(--tasty-font-size-body)", overflowWrap: "anywhere" }}>
      <thead><tr>{["Screen", "Condition", "What to show or do"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map((cells) => (
        <tr key={cells[1]}>{cells.map((text, i) => <td key={i} style={{ padding: "var(--tasty-space-sm)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>{text}</td>)}</tr>
      ))}</tbody>
    </table>
  );
}

export function PairingWindowSection() {
  return (
    <Section id="pairingwindow" title="Paired devices">
      <Spec id="pairing-window" title="Invite and approve a phone"
        when="Open Manage devices under Settings › General › Remote attach. Create an invitation, simulate a scan and compare both screens.">
        <Stage variant="solo"><LivePairing /></Stage>
        <Views>
          <View name="pairing-entry" label="Settings › General › Remote attach · below Attach connections" wide>
            <div inert=""><SettingsRemoteAttachFrame><PairedDevicesEntry count={2} /></SettingsRemoteAttachFrame></div>
          </View>
          {frames(invitationFrames)}
        </Views>
        <Meta specs={[
          ["Entry", "Manage devices opens one window. Close or Esc returns focus to the button."],
          ["Approval", "One request at a time. Focus starts on the comparison checkbox. Space checks it. Tab moves to Approve. Enter activates only a focused button."],
          ["Limits", "Five minutes per invitation, three requests. Approval ends after two minutes or at invitation expiry, whichever comes first."],
          ["Replacement", "Closing or replacing an invitation ends pending requests after confirmation. Approval consumes the invitation. Rejection leaves it open."],
          ["Layout", "The two columns stack at narrow widths. Fixed views expand vertically to show the contents of the scroll area."],
        ]} tokens={[
          { tok: "--tasty-pairing-window-width", use: "window width" }, { tok: "--tasty-pairing-window-height", use: "window height" },
          { tok: "--tasty-pairing-narrow-below", use: "column threshold" }, { tok: "--tasty-pairing-qr-side", use: "sample symbol" },
          { tok: "--tasty-pairing-qr-pad", use: "white margin" },
        ]} />
        <Note>The sample clock advances only through the controls. The app updates every second without announcing every tick. The fixed pattern cannot be scanned.</Note>
        <Do>Compare all six digits and the computer name before approving.</Do>
        <Dont>Don’t trust a phone’s display name as proof of identity or approve the next phone automatically.</Dont>
      </Spec>
      <Spec id="pairing-devices" title="Remembered phones" when="Use the device ID to distinguish phones with the same name.">
        <Views>{frames(deviceFrames)}</Views>
        <Meta specs={[
          ["Connection", "The phone initiates a connection. Each row reports its progress separately from remote attach."],
          ["Unpair", "Remove just this ID locally and close its connections. The phone learns about the change on its next attempt."],
        ]} tokens={[{ tok: "--tasty-pairing-list-gap", use: "between device rows" }]} />
        <Note>If only the computer saved the pairing, unpair the phone here and create a new invitation. An approval timeout alone does not establish that the result was lost.</Note>
      </Spec>
      <Spec id="pairing-servers" title="Invitation server and errors" when="Choose a rendezvous server before creating an invitation.">
        <Views>
          {frames(serverFrames)}
          <View wide name="pairing-errors" label="Where errors appear"><ErrorMap /></View>
        </Views>
        <Meta specs={[
          ["Server", "Tasty Hub supplies the default after sign-in. A self-hosted server needs an address, UDP port and public key. Each invitation keeps its server."],
          ["Retry", "Scan again only while the invitation is open and requests remain. After the third request, create a new invitation."],
        ]} />
        <Note>Retry server registration in this window. If the server rejects the credentials or denies the device access, fix the credentials or device permissions before retrying.</Note>
        <Dont>Don’t include server credentials in the invitation or offer a different server for an open invitation.</Dont>
      </Spec>
      <Spec id="pairing-languages" title="Comparison at narrow widths" when="Review approval in each language and theme.">
        <Views>
          {["mocha", "latte"].flatMap((theme) => languages.map((lang) => (
            <Frame key={theme + lang} name={theme + "-" + lang} label={theme + " · " + lang}
              theme={theme} lang={lang} style={narrow} state={checked} />
          )))}
        </Views>
        <Meta tokens={[{ tok: "--tasty-pairing-frame-width", use: "narrow specimen" }]} />
      </Spec>
    </Section>
  );
}
