import React from "react";
import { Band, FrameButton, Replace } from "../parts/feedback.jsx";
import { PopupButton } from "../parts/input-popup.jsx";
import { GroupHeading, ListRow } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { ProgressBlock, ProgressRow } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { pr } from "../strings/pairing.js";
import { ConfirmBody, OverPage, Phone } from "./remote-kit.jsx";
import { access, formatCode, linkFailures, mayBeListed, nextStep, remaining, selected, shortId } from "./pairing-model.js";

const inset = { padding: "var(--tasty-space-md) var(--tasty-android-popup-padding-x)" };
const stack = { ...inset, display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)",
  fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)" };
const mono = { fontFamily: "var(--tasty-font-mono)" };
const date = time => new Date(time * 1000).toISOString().slice(0, 16).replace("T", " ");
const linkText = (c, t) => c.link === "disconnected" ? t(c.link, date(c.disconnectedAt).slice(11)) : t(c.link);

function Expiry({ state, t }) {
  const seconds = remaining(state);
  const clock = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  return <ListRow name={t("expires", clock)} icon={seconds <= 30 ? "alertTriangle" : undefined} />;
}

function Value({ label, value }) {
  return <div style={inset}><RemoteText label={label} lines={[value]} fold={Infinity} /></div>;
}

export function PairedComputersPage({ state, t = pr, onBack, onScan, onSelect, onDismiss }) {
  return (
    <PageFrame title={t("remote_paired_computers")} onBack={onBack} backLabel={t("back")}
      actions={<TitleButton icon="plus" label={t("pair")} onPress={onScan} />}>
      {state.result && <Band tone="success" text={t(state.result, state.removed)} closable onPress={onDismiss} closeLabel={t("dismiss")} />}
      {!state.computers.length && <Replace tone="empty" glyph="remote" title={t("empty")} body={t("intro")}
        actions={<FrameButton primary block label={t("scan")} onPress={onScan} />} />}
      {state.computers.map(c => (
        <ListRow key={c.deviceId} icon="remote" name={<bdi>{c.name}</bdi>} chevron
          detail={<><span style={mono}>{shortId(c.deviceId)}</span> · {linkText(c, t)}</>}
          onPress={onSelect && (() => onSelect(c.deviceId))} />
      ))}
    </PageFrame>
  );
}

export function ScanPage({ state, t = pr, onBack, onImage, onPermission, onDismiss }) {
  const { camera, result } = state;
  const image = <FrameButton block label={t("image")} onPress={onImage} />;
  return (
    <PageFrame title={t("scan")} onBack={onBack} backLabel={t("back")}>
      {result && <Band tone="error" title={t(result)} text={result === "expired" && t("renew")} closable
        closeLabel={t("dismiss")} onPress={onDismiss}
        actions={nextStep(result) !== "fix" && <FrameButton label={t(result === "expired" ? "new_scan" : "again")} onPress={onDismiss} />} />}
      {camera === "allowed" ? (
        <div style={{ ...stack, alignItems: "center", gap: "var(--tasty-space-lg)", textAlign: "center" }}>
          {t("aim")}
          <div style={{ width: "100%", maxWidth: "var(--tasty-android-popup-max-width)", aspectRatio: "1", boxSizing: "border-box",
            display: "grid", placeItems: "center", border: "var(--tasty-border-width) solid var(--tasty-border-control)",
            borderRadius: "var(--tasty-radius)", background: "var(--tasty-bg-sidebar)" }}>
            <Mark>{t("sample")}</Mark>
          </div>
          {image}
        </div>
      ) : <Replace tone="warning" glyph="lock" title={t("camera")} body={t("allow")} actions={<>
        <FrameButton block primary label={t(camera === "denied" ? "ask" : "settings")} onPress={onPermission} />
        {image}
      </>} />}
    </PageFrame>
  );
}

export function InvitationPage({ state, t = pr, onBack, onStart }) {
  const { invite } = state;
  const status = access(state);
  const blocked = ["sign_in", "missing_access"].includes(status);
  return (
    <PageFrame title={t("review")} onBack={onBack} backLabel={t("back")}>
      <ListRow icon="remote" name={t("device")} detail={shortId(invite.deviceId)} detailMono />
      <Expiry state={state} t={t} />
      <GroupHeading label={t("server")} rule />
      <Value label={t(invite.kind)} value={invite.server} />
      <GroupHeading label={t("access")} rule />
      {blocked && <Band tone="warning" text={t(status)} />}
      <div style={stack}>
        {!blocked && <span>{t(status)}</span>}
        <span style={{ color: "var(--tasty-text-secondary)" }}>{t("separate")}</span>
        <FrameButton primary block label={t("connect")} disabled={blocked} onPress={onStart} />
        <FrameButton block label={t("cancel")} onPress={onBack} />
      </div>
    </PageFrame>
  );
}

function Failure({ state, t, onScan, onStart, onBack }) {
  const { screen, result } = state;
  const step = nextStep(result);
  const exchange = screen === "code";
  const retry = !exchange && step === "retry";
  const checkList = screen === "connecting" && mayBeListed(result);
  const renew = step === "renew" || (exchange && step === "fix");
  const hint = checkList ? "listed" : exchange && step === "fix" ? "recovery" : renew ? "renew" : exchange ? "same"
    : ["nat_unsupported", "punch_failed"].includes(result) ? "network" : null;
  const detail = { protocol: "Protocol", io: "UnexpectedEof", exchange_protocol: "Protocol", exchange_io: "UnexpectedEof" }[result];
  return <Replace title={t(result)} body={hint && t(hint)}
    detail={detail && <RemoteText label={t("details")} lines={[detail]} />}
    actions={<>
      {retry && <FrameButton block primary label={t("retry")} onPress={onStart} />}
      {checkList && <FrameButton block label={t("new_scan")} onPress={onScan} />}
      {(renew || exchange) && <FrameButton block primary label={t(renew ? "new_scan" : "again")} onPress={onScan} />}
      <FrameButton block label={t("back")} onPress={onBack} />
    </>} />;
}

export function ConnectingPage({ state, t = pr, onBack, ...actions }) {
  return (
    <PageFrame title={t("pair")} backLabel={t("back")} onBack={onBack}>
      {state.result ? <Failure state={state} t={t} onBack={onBack} {...actions} />
        : <ProgressBlock title={t("connecting")} body={shortId(state.invite.deviceId)}
            actions={<FrameButton block label={t("cancel")} onPress={onBack} />} />}
    </PageFrame>
  );
}

export function CodePage({ state, t = pr, onBack, ...actions }) {
  const { invite } = state;
  const digits = !state.result && formatCode(invite.code);
  return (
    <PageFrame title={t("code")} onBack={onBack} backLabel={t("back")}>
      {state.result ? <Failure state={state} t={t} onBack={onBack} {...actions} /> : <>
        <ListRow icon="remote" name={<bdi>{invite.name}</bdi>} detail={shortId(invite.deviceId)} detailMono />
        <div style={{ ...stack, textAlign: "center", gap: "var(--tasty-space-lg)" }}>
          <span style={{ color: "var(--tasty-text-secondary)" }}>{t("identity")}</span>
          <span role="img" data-pairing-code="" aria-label={t("code") + " " + digits.split("").join(" ")}
            style={{ ...mono, ...inset, fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)",
              letterSpacing: "var(--tasty-space-sm)", background: "var(--tasty-bg-sidebar)", borderRadius: "var(--tasty-radius)" }}>{digits}</span>
          <span>{t("compare")}</span>
        </div>
        <ProgressRow label={t("waiting")} />
        <Expiry state={state} t={t} />
        <div style={stack}>
          <span style={{ color: "var(--tasty-text-secondary)" }}>{t("earlier")}</span>
          <FrameButton block label={t("cancel")} onPress={onBack} />
        </div>
      </>}
    </PageFrame>
  );
}

export function ComputerPage({ state, t = pr, onBack, onConnect, onScan, onConfirm }) {
  const c = selected(state);
  const failed = linkFailures.includes(c.link);
  const busy = ["connecting", "reconnecting"].includes(c.link);
  return (
    <PageFrame title={<bdi>{c.name}</bdi>} sub={<span style={mono}>{shortId(c.deviceId)}</span>} backLabel={t("back")} onBack={onBack}>
      {failed && <Band tone="error" title={t(c.link)} text={c.link === "nat" && t("network")} />}
      {busy ? <ProgressRow label={t(c.link)} /> : <ListRow name={t("connection")} detail={!failed && c.link !== "connected" && linkText(c, t)}
        nameEnd={c.link === "connected" && <Mark tone="success">{t("connected")}</Mark>} />}
      {!busy && c.link !== "connected" && <div style={inset}>
        {c.link === "not_paired"
          ? <FrameButton primary block label={t("scan")} onPress={onScan} />
          : <FrameButton primary block label={t(c.link === "none" ? "connect" : "reconnect")} onPress={onConnect} />}
      </div>}
      <ListRow icon="remote" name={t("workspaces")} detail={t(c.attach)} detailTone={c.attach === "failed" ? "accent-danger-raised" : undefined} />
      <Value label={t("device")} value={c.deviceId} />
      <Value label={t("server")} value={c.server} />
      <ListRow name={t("paired", date(c.pairedAt))} />
      <ListRow rule icon="trash" name={t("unpair")} onPress={onConfirm} />
    </PageFrame>
  );
}

export function UnpairPopup({ state, t = pr, onBack, onConfirm, ...frame }) {
  const c = selected(state);
  const cancel = state.confirm.cancel;
  const title = cancel ? t("cancel_title") : t("unpair_title", shortId(c.deviceId), c.name);
  return (
    <OverPage {...frame} title={title} page={cancel ? <CodePage state={state} t={t} /> : <ComputerPage state={state} t={t} />}
      actions={<>
        <PopupButton label={t(cancel ? "keep" : "cancel")} onPress={onBack} />
        <PopupButton label={t(cancel ? "cancel" : "unpair")} primary onPress={onConfirm} />
      </>}>
      <ConfirmBody text={t(cancel ? "cancel_body" : "unpair_body")} />
    </OverPage>
  );
}

const pages = { list: PairedComputersPage, scan: ScanPage, review: InvitationPage, connecting: ConnectingPage, code: CodePage, computer: ComputerPage };

export function PairingFrame({ state, t = pr, actions, ...frame }) {
  if (state.confirm) return <UnpairPopup state={state} t={t} {...frame} onBack={actions?.onBack} onConfirm={actions?.onAccept} />;
  const Page = pages[state.screen];
  return <Phone {...frame}><Page state={state} t={t} {...actions} /></Phone>;
}
