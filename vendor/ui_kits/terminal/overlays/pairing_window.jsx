import React from "react";
import { Button, Checkbox, Icon, IconButton, Input } from "../../../components/index.js";
import { Scrim, endChildEscape } from "./shared.jsx";
import { canApprove, canInvite, initialPairing, nextAction, pairingReducer, QR_ROWS, shortId } from "./pairing_model.js";
import { pwt } from "./pairing_window_copy.js";

const COMPUTER = "Studio";
const stack = { display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 };
const row = { display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--tasty-space-sm)" };
const mono = { fontFamily: "var(--tasty-font-mono)" };
const hint = { fontSize: "var(--tasty-font-size-counter)", color: "var(--tasty-text-secondary)" };
const title = { fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-bold)" };
const rule = "var(--tasty-border-width) solid var(--tasty-separator)";
const section = { ...stack, paddingBlock: "var(--tasty-space-md)", borderTop: rule };
const column = { ...stack, boxSizing: "border-box", flex: "1 1 calc(var(--tasty-pairing-narrow-below) / 2)", padding: "var(--tasty-space-lg)" };
const two = (n) => String(n).padStart(2, "0");
const duration = (s) => two(Math.floor(s / 60)) + ":" + two(s % 60);
const clock = (s) => two((10 + Math.floor(s / 3600)) % 24) + ":" + duration(s % 3600);
const address = (server) => server.host + ":" + server.port;
const translate = (lang) => (key, ...args) => pwt(key, lang, ...args);

export function useSamplePairing(initial) {
  return React.useReducer(pairingReducer, initial, (state) => state || initialPairing());
}

export function PairedDevicesEntry({ count, onOpen, lang = "en" }) {
  const t = translate(lang);
  return (
    <div lang={lang} style={section}>
      <strong>{t("title")}</strong>
      <div style={{ ...row, justifyContent: "space-between" }}>
        <span style={hint}>{t("count", count)}</span>
        <Button data-pairing-entry="" onClick={onOpen} aria-haspopup="dialog">{t("manage")}</Button>
      </div>
    </div>
  );
}

const pattern = QR_ROWS.map((line, y) => [...line].map((cell, x) =>
  cell === "1" ? `M${x} ${y}h1v1h-1z` : "").join("")).join("");

export function PairingQr({ lang }) {
  const label = pwt("sample", lang);
  return (
    <div style={{ ...stack, alignItems: "center" }}>
      <svg role="img" aria-label={label} data-audit-exempt="pairing-code" shapeRendering="crispEdges"
        viewBox={`0 0 ${QR_ROWS.length} ${QR_ROWS.length}`}
        style={{ boxSizing: "border-box", width: "var(--tasty-pairing-qr-side)", maxWidth: "100%",
          padding: "var(--tasty-pairing-qr-pad)", background: "var(--tasty-pairing-code-light)" }}>
        <path d={pattern} fill="var(--tasty-pairing-code-dark)" />
      </svg>
      <span style={hint}>{label}</span>
    </div>
  );
}

function ServerChoice({ s, dispatch, t }) {
  const name = React.useId();
  return (
    <div style={section}>
      <strong>{t("server")}</strong>
      <div role="radiogroup" aria-label={t("server")} style={stack}>
        {["hub", "custom"].map((source) => {
          const disabled = source === "hub" && !s.signedIn;
          return (
            <label key={source} aria-disabled={disabled || undefined} style={{ ...row, flexWrap: "nowrap" }}
              data-ink-grade={disabled ? "none" : undefined} data-ink-why={disabled ? "disabled" : undefined}>
              <input type="radio" name={name} value={source} checked={s.source === source} disabled={disabled}
                style={{ margin: 0, accentColor: "var(--tasty-accent-primary)", width: "var(--tasty-checkbox-size)", height: "var(--tasty-checkbox-size)" }}
                onChange={() => dispatch({ type: "source", source })} />
              <span style={disabled ? { color: "var(--tasty-state-disabled-fg)" } : undefined}>{t(source)}</span>
            </label>
          );
        })}
      </div>
      {!s.signedIn && <span style={hint}>{t("signin")}</span>}
      {s.source === "custom" && ["host", "port", "key"].map((field) => (
        <label key={field} style={stack}>
          <span style={hint}>{t(field)}</span>
          <Input mono block autoComplete="off" spellCheck={false} value={s.custom[field]}
            onChange={(e) => dispatch({ type: "field", field, value: e.target.value })} />
        </label>
      ))}
      <span style={hint}>{t("access")}</span>
      {s.invite && !s.invite.end && <span style={hint}>{t("next")}</span>}
      <div style={row}>
        <span role="status" style={{ flex: 1, color: "var(--tasty-accent-danger-raised)" }}>
          {s.registration !== "ready" && t(s.registration)}
        </span>
        {s.registration !== "ready" && (
          <Button onClick={() => dispatch({ type: "retry_registration" })}>{t("retry_registration")}</Button>
        )}
      </div>
    </div>
  );
}

function Approval({ s, dispatch, t }) {
  const [{ id, name, deviceId, deadline, code }] = s.queue;
  return (
    <div style={{ ...stack, gap: "var(--tasty-space-md)" }}>
      <div role="status" style={row}>
        <strong><bdi>{name}</bdi></strong>
        <span style={mono} title={deviceId}>{shortId(deviceId)}</span>
        {s.queue.length > 1 && <span style={hint}>{t("queued", s.queue.length - 1)}</span>}
      </div>
      <span style={hint}>{t("identity")}</span>
      <div style={{ ...row, justifyContent: "space-between", padding: "var(--tasty-space-md)",
        background: "var(--tasty-bg-sidebar)", borderRadius: "var(--tasty-radius)" }}>
        <span data-pairing-code="" role="img" aria-label={t("code", [...code].join(" "))}
          style={{ ...mono, ...title, letterSpacing: "var(--tasty-space-xs)" }}>{code}</span>
        <span role="timer" style={mono}>{t("remaining", duration(deadline - s.now))}</span>
      </div>
      <Checkbox checked={s.checked} label={t("match", COMPUTER)}
        onChange={(e) => dispatch({ type: "check", id, checked: e.target.checked })} />
      <div style={row}>
        <Button variant="primary" disabled={!canApprove(s)} onClick={() => dispatch({ type: "approve", id })}>{t("approve")}</Button>
        <Button onClick={() => dispatch({ type: "reject", id })}>{t("reject")}</Button>
      </div>
    </div>
  );
}

function Invitation({ s, dispatch, t, lang, onNew }) {
  const active = s.invite && !s.invite.end;
  const next = nextAction(s);
  const pending = s.queue.length > 0;
  return (
    <div style={column}>
      <div style={{ ...row, justifyContent: "space-between" }}>
        <strong style={title}>{t(pending ? "approval" : "invite")}</strong>
        <Button data-pairing-new="" variant={active ? "secondary" : "primary"} disabled={!canInvite(s)} onClick={onNew}>{t("new")}</Button>
      </div>
      <div role="status">{s.result && <><strong>{t(s.result)}</strong> {next && t(next)}</>}</div>
      {pending && <Approval s={s} dispatch={dispatch} t={t} />}
      {s.invite?.end === "expired" && <div><Button disabled>{t("approve")}</Button></div>}
      {active && (
        <>
          {!pending && <><PairingQr lang={lang} /><div style={{ textAlign: "center" }}>{t("scan", COMPUTER)}</div></>}
          <div style={{ ...row, justifyContent: "space-between" }}>
            <span style={hint}>{t("fixed")}</span>
            <strong style={mono}>{t("expires", clock(s.invite.expires))}</strong>
          </div>
          <span style={mono}>{address(s.invite.server)} · {s.invite.server.key}</span>
          <span style={hint}>{t("end_hint")}</span>
        </>
      )}
      <ServerChoice s={s} t={t} dispatch={dispatch} />
    </div>
  );
}

function Device({ device, t, confirming, onConfirm, onRemove }) {
  const { deviceId, name, paired, server, link, last, attach } = device;
  const id = shortId(deviceId);
  const [copy, setCopy] = React.useState(null);
  async function copyId() {
    try {
      await navigator.clipboard.writeText(deviceId);
      setCopy("copied");
    } catch {
      setCopy("copy_failed");
    }
  }
  return (
    <div data-pairing-device={id} role="group" aria-label={name + " · " + id} style={section}>
      <div style={row}>
        <strong style={{ minWidth: 0 }}><bdi>{name}</bdi></strong>
        <span style={mono} title={deviceId}>{id}</span>
        <Button size="sm" variant="ghost" aria-label={t("copy") + " " + id} onClick={copyId}>{t("copy")}</Button>
      </div>
      {copy && <span role="status" style={hint}>{t(copy)}</span>}
      <span style={hint}>{t("paired", clock(paired))} · <span style={mono}>{address(server)}</span></span>
      <div role="status" style={stack}>
        <strong style={{ color: link === "connected" ? "var(--tasty-accent-success-raised)" : undefined }}>{t(link, clock(last))}</strong>
        <span>{t(attach)}</span>
      </div>
      {link === "none" && <span style={hint}>{t("recovery")}</span>}
      {confirming && <span role="alert">{t("confirm_unpair")}</span>}
      <div style={row}>
        {confirming && <Button data-pairing-cancel="" onClick={() => onConfirm(null)}>{t("cancel")}</Button>}
        <Button variant={confirming ? "danger" : "secondary"} aria-label={t("unpair") + " " + id}
          onClick={() => confirming ? onRemove(deviceId) : onConfirm(deviceId)}>{t("unpair")}</Button>
      </div>
    </div>
  );
}

export function PairingWindow({ state: s, dispatch, onClose, lang = "en", osClose = false, still = false,
  initialConfirm = null, initialRemove = null, style }) {
  const t = translate(lang);
  const win = React.useRef(null);
  const [confirm, setConfirm] = React.useState(initialConfirm);
  const [remove, setRemove] = React.useState(initialRemove);
  const [removed, setRemoved] = React.useState(null);
  const request = s.queue[0]?.id;
  function focus(selector) {
    const dialog = win.current;
    const target = dialog.querySelector(selector + ":enabled") ?? dialog.querySelector("[data-pairing-close]") ?? dialog;
    target.focus();
  }
  React.useLayoutEffect(() => {
    if (still) return;
    if (confirm) focus("[data-pairing-keep]");
    else if (remove) focus("[data-pairing-cancel]");
    else if (request) focus('input[type="checkbox"]');
    else focus("[data-pairing-new]");
  }, [confirm, remove, request, osClose, still]);
  React.useLayoutEffect(() => {
    // Retry removes the focused button. Editing a server field also clears the error but keeps focus.
    if (!still && s.registration === "ready" && document.activeElement === document.body) focus("[data-pairing-new]");
  }, [s.registration, still]);

  function finish(action) {
    setConfirm(null);
    setRemove(null);
    dispatch({ type: action });
    if (action === "close") onClose();
  }
  function ask(action) {
    if (request) setConfirm(action);
    else finish(action);
  }
  function escape() {
    if (confirm) setConfirm(null);
    else if (remove) setRemove(null);
    else ask("close");
  }
  function unpair(deviceId) {
    setRemoved(shortId(deviceId));
    setRemove(null);
    dispatch({ type: "unpair", deviceId });
  }

  const dialog = (
    <div ref={win} data-pairing-window="" lang={lang} role="dialog" tabIndex={-1} aria-label={t("title")}
      onKeyDown={(e) => endChildEscape(e, () => { if (!e.repeat) escape(); })}
      style={{ position: "relative", width: "var(--tasty-pairing-window-width)", boxSizing: "border-box",
        height: still ? "auto" : "var(--tasty-pairing-window-height)", display: "flex", flexDirection: "column",
        fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", textAlign: "left", overflowWrap: "anywhere",
        background: "var(--tasty-bg-panel)", color: "var(--tasty-text-primary)", borderRadius: "var(--tasty-radius)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", overflow: "hidden",
        boxShadow: still ? undefined : "var(--tasty-shadow-modal)", ...style }}>
      <div style={{ ...row, flex: "none", height: "var(--tasty-network-header-height)", borderBottom: rule,
        background: "var(--tasty-bg-sidebar)", paddingInline: "var(--tasty-network-header-pad-left)" }}>
        <span data-ink-grade="none" data-ink-why="ornament" style={{ display: "inline-flex", color: "var(--tasty-network-header-glyph)" }}>
          <Icon name="remote" size="var(--tasty-icon-size-md)" />
        </span>
        <strong style={title}>{t("title")}</strong>
      </div>
      {confirm ? (
        <div role="alertdialog" aria-label={t("confirm_" + confirm)} style={{ ...stack, padding: "var(--tasty-space-lg)" }}>
          <strong>{t("confirm_" + confirm)}</strong>
          <div style={row}>
            <Button data-pairing-keep="" onClick={() => setConfirm(null)}>{t("keep")}</Button>
            <Button variant="danger" disabled={confirm === "new" && !canInvite(s)} onClick={() => finish(confirm)}>{t(confirm)}</Button>
          </div>
        </div>
      ) : (
        <div className="tasty-scroll" style={{ display: "flex", flexWrap: "wrap", alignContent: "start", minHeight: 0, overflowY: "auto" }}>
          <Invitation s={s} dispatch={dispatch} t={t} lang={lang} onNew={() => ask("new")} />
          <div style={{ ...column, gap: "var(--tasty-pairing-list-gap)", background: "var(--tasty-bg-sidebar)" }}>
            <strong style={title}>{t("count", s.devices.length)}</strong>
            {!s.devices.length && <span style={hint}>{t("empty")}</span>}
            <div role="status">{removed && !s.devices.some((d) => shortId(d.deviceId) === removed) && t("removed", removed)}</div>
            {s.devices.map((device) => (
              <Device key={device.deviceId} device={device} t={t} confirming={remove === device.deviceId}
                onConfirm={setRemove} onRemove={unpair} />
            ))}
          </div>
        </div>
      )}
      {!osClose && !confirm && (
        <div style={{ position: "absolute", top: 0, right: "var(--tasty-network-header-pad-right)",
          height: "var(--tasty-network-header-height)", display: "flex", alignItems: "center" }}>
          <IconButton data-pairing-close="" title={t("close")} aria-label={t("close")} onClick={() => ask("close")}><Icon name="close" /></IconButton>
        </div>
      )}
    </div>
  );
  return still ? dialog : <Scrim onClose={escape}>{dialog}</Scrim>;
}
