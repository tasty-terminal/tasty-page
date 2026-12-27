import React from "react";
import { Icon } from "../../../components/core/Icon.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { Button } from "../../../components/core/Button.jsx";
import { Spinner } from "../../../components/feedback/Spinner.jsx";
import { StatusDot } from "../../../components/feedback/StatusDot.jsx";
import { Tab } from "../../../components/navigation/Tab.jsx";
import { MenuRows } from "./menu_body.jsx";
import { rt } from "./remote_row_copy.js";

// Tasty UI kit — a saved remote workspace (a mirror added from the GUI, kept across restarts).
// One connection state per row:
//   connected     — live mirror. The REMOTE tag in the remote hue, as before.
//   connecting    — no screen yet; the user opened the row or an agent used it.
//   reconnecting  — the connection dropped while running; Tasty retries for the set time.
//   disconnected  — the connection ended (time ran out, or the user chose Disconnect); the last screen is kept.
//   not_connected — saved, not connected since Tasty started; no tabs.
// A failure adds a reason (reason + its argument) on top of disconnected or not_connected.
// The read-only marks follow the status bar's reconnecting form: off the live state the remote hue goes
// and a status word says why. The action (Connect / Reconnect) lives only in the connection popup and the menu;
// when the remote workspace is gone (closed) the popup's action is Close locally instead.

export const REMOTE_ROW_STATES = ["connected", "connecting", "reconnecting", "disconnected", "not_connected"];
export const REMOTE_REASONS = ["profile_missing", "workspace_missing", "occupied", "chain", "endpoint", "self", "incompatible", "target_changed"];
// the reason's argument: profile name, remote workspace name, or for chain the remote workspace number
export const REASON_ARG = { profile_missing: "profile", workspace_missing: "remote", occupied: "remote", chain: "number", endpoint: "profile", self: "profile", incompatible: "profile", target_changed: "profile" };

const TRYING = { connecting: true, reconnecting: true };
// a row that had a screen in this run says Reconnect; one that never connected says Connect · the state word is the fallback when the menu is not given shape
const HAS_SHAPE = { connected: true, reconnecting: true, disconnected: true };

export function remoteStateWord(state, lang = "en") {
  if (state === "connecting") return rt("remote.row.state.connecting", lang);
  if (state === "reconnecting") return rt("status_bar.remote_reconnecting", lang);
  if (state === "disconnected") return rt("status_bar.remote_disconnected", lang);
  if (state === "not_connected") return rt("remote.row.state.not_connected", lang);
  return null;
}

export function remoteReasonText(ws, lang = "en") {
  if (!ws.remoteReason) return null;
  const kind = REASON_ARG[ws.remoteReason];
  const arg = kind === "profile" ? ws.remoteProfile : kind === "number" ? ws.remoteNumber : ws.remoteName;
  return rt("remote.row.reason." + ws.remoteReason, lang, arg);
}

// Row tooltip: what it is, where it points (mono in the app), then the state word or the reason.
export function remoteRowTip(ws, lang = "en") {
  const where = ws.remoteProfile ? ws.remoteProfile + " → " + (ws.remoteName || ws.name) : null;
  const state = ws.remoteState || "connected";
  const last = remoteReasonText(ws, lang) || remoteStateWord(state, lang);
  return [rt("attach.mirror_workspace", lang), where, last].filter(Boolean).join("\n");
}

// The REMOTE tag. live = the info Tag in the remote hue (unchanged); otherwise the neutral Tag.
// The Tag keeps its own fill, so the active row changes nothing in it.
export function RemoteTag({ live = true, title }) {
  return (
    <Tag variant={live ? "info" : "default"} caps title={title} aria-label="Remote mirror"
      style={{ flex: "none", color: live ? "var(--tasty-tag-info-fg)" : "var(--tasty-tag-fg)" }}>
      <Icon name="remote" size="var(--tasty-workspace-mirror-icon-size)" />
      remote
    </Tag>
  );
}

// The row's remote line, under the title: the tag, and off the live state the status word.
export function RemoteRowLine({ state = "connected", active = false, lang = "en", title }) {
  const live = state === "connected";
  const word = remoteStateWord(state, lang);
  return (
    <div data-remote-row={state} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", minWidth: 0, marginTop: "var(--tasty-size-2)" }}>
      <RemoteTag live={live} title={title} />
      {word && (
        <span lang={lang} style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
          fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)",
          color: active ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)" }}>{word}</span>
      )}
    </div>
  );
}

// Dot slot: trying = the LNB loading spinner (the same one Attaching… uses); not live = the idle dot,
// because a status from a dropped connection is stale; live = the workspace's own dot.
export function RemoteDotSlot({ state = "connected", status = "idle", attached, pulse }) {
  if (TRYING[state]) return <Spinner size={14} label={null} />;
  if (state !== "connected") return <StatusDot status="idle" />;
  return <StatusDot status={status} attached={attached} pulse={pulse} />;
}

// The warning mark in the title line's trailing slot (attach-refusal-glyph tokens).
export function RemoteWarnMark({ title }) {
  return (
    <span title={title} aria-label="Remote not connected" style={{ display: "inline-flex", flex: "none", color: "var(--tasty-attach-refusal-glyph)" }}>
      <Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" />
    </span>
  );
}


// ── The remote connection popup (one per row: state, reason, the connect action, or Close locally when the remote workspace is gone) ──
// Workspace-scope popup, centred in the workspace content area, never takes focus on its own.
// kind: connecting · idle · held · failed · closed (empty workspace) · reconnecting · gave_up · user · server · failed · closed (over the last screen).
// One button: Connect / Reconnect (disabled with a Spinner while trying), or Close locally when closed.
// shape = the last screen is kept under the scrim → shadow-modal; the empty workspace has no scrim → shadow-popover.
export function RemoteConnectionPopup({ lang = "en", name = "tasty-core", profile = "host", remote, number = "3", kind = "connecting", reason, seconds = 300,
  shape = false, width = "var(--tasty-remote-row-popup-width)" }) {
  const remoteName = remote || name;
  const warn = kind === "failed" || kind === "gave_up" || kind === "closed";
  const trying = kind === "connecting" || kind === "reconnecting";
  let title = null;
  let body = null;
  if (kind === "reconnecting") { title = rt("remote.row.popup.lost_title", lang); body = rt("remote.row.popup.lost_body", lang, seconds); }
  if (kind === "gave_up") { title = rt("remote.row.popup.gave_up_title", lang); body = rt("remote.row.popup.gave_up_body", lang, seconds); }
  if (kind === "user") { title = rt("remote.row.popup.user_title", lang); body = rt("remote.row.popup.user_body_stay", lang); }
  // server: the remote Tasty force-detached this row (its border button, tasty remote detach, attach.force_detach*).
  // Same place and outcome as user: disconnected, no automatic reconnect, Reconnect enabled, no warning glyph.
  // Only the body says who; the client cannot tell a remote user from an agent, so it says the remote Tasty.
  if (kind === "server") { title = rt("remote.row.popup.user_title", lang); body = rt("remote.row.popup.server_body", lang); }
  // held: held by the remote workspace's force-detach mark without losing a connection of its own (another row of the
  // same remote workspace, or after a restart). Not connected, with a body that says why it does not connect on its own.
  // Over a last screen (shape) the row did lose its connection, so the title is Disconnected; the body is the same.
  if (kind === "held") { title = rt(shape ? "remote.row.popup.user_title" : "remote.row.popup.idle_title", lang); body = rt("remote.row.popup.held_body", lang); }
  if (kind === "idle") title = rt("remote.row.popup.idle_title", lang);
  if (kind === "failed") { title = rt("remote.row.popup.failed_title", lang); body = remoteReasonText({ remoteReason: reason, remoteProfile: profile, remoteName, remoteNumber: number }, lang); }
  // closed: the remote workspace is gone. It was closed elsewhere (another client, the remote Tasty) while this row
  // was connected in this run, or a connect or Reconnect found it missing (after a restart too). The failed kind never
  // carries workspace_missing: that reason is always this kind. The title says it was closed; the body is the reason.
  if (kind === "closed") { title = rt("remote.row.popup.closed_title", lang); body = remoteReasonText({ remoteReason: "workspace_missing", remoteProfile: profile, remoteName }, lang); }
  // closed: the one button is Close locally, enabled, in both forms (over the last screen and on the bare workspace).
  // It replaces the disabled Connect / Reconnect (user requirement 2026-12-10): the remote workspace is gone, so a
  // connect could only fail, and taking the row out of this Tasty is what is left to do. Same action and word as the
  // row menu item (remote.row.menu.close_local): it removes this saved row only, leaves every other row and profile,
  // starts no connect and sends nothing to the remote, no confirmation (the menu's rule). Same place, size and primary
  // variant as every other state's button, so the popup keeps one shape; the body above it is the reason.
  const closeLocal = kind === "closed";
  const label = closeLocal
    ? rt("remote.row.menu.close_local", lang)
    : trying
      ? rt(shape ? "child_graph.reconnecting" : "remote.row.popup.connecting", lang)
      : rt(shape ? "child_graph.reconnect" : "remote.row.popup.connect", lang);
  const field = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" };
  return (
    <div role="dialog" aria-label={name} lang={lang} data-remote-popup={kind}
      style={{ width, maxWidth: "calc(100% - 2 * var(--tasty-space-md))", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)",
        padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
        borderRadius: "var(--tasty-radius)", boxShadow: shape ? "var(--tasty-shadow-modal)" : "var(--tasty-shadow-popover)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
        <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-remote-raised)" }}><Icon name="remote" size="var(--tasty-icon-size-md)" /></span>
        <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-body)",
          fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{name}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr)", columnGap: "var(--tasty-space-md)", rowGap: "var(--tasty-space-xs)" }}>
        <span style={{ ...field, color: "var(--tasty-text-muted)" }}>{rt("remote.row.popup.profile", lang)}</span>
        <span style={{ ...field, fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{profile}</span>
        <span style={{ ...field, color: "var(--tasty-text-muted)" }}>{rt("remote.row.popup.remote_workspace", lang)}</span>
        <span style={{ ...field, fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{remoteName}</span>
      </div>
      {title && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
          {warn && <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-size-1)", color: "var(--tasty-accent-warning-glyph)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" /></span>}
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
            <span style={{ fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{title}</span>
            {body && <span style={{ fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>{body}</span>}
          </div>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Button variant="primary" size="sm" disabled={trying} leadingIcon={trying ? <Spinner size={12} label={null} /> : undefined}>{label}</Button>
      </div>
    </div>
  );
}

// The workspace content area of a saved remote row that is not connected.
// shape = false: no tab bar or pane, the bare workspace ground, the popup on it.
// shape = true: the last tab bar and panes as they were under the workspace-clipped scrim, the popup on it.
// The scrim takes the pointer (user decision, R-58 Q1), so they are inert like anything under a scrim:
// no selection, copy or scroll, no link is caught and no picker opens there.
// The strip under the scrim is the Tab component's, on the raised ground of the focused pane: the remote row popup opens
// without taking focus (remote_row.rs focus_on_open false), so the pane that held it keeps its raised strip
// (tab_bar/view.rs is_focused), as its terminal keeps the focused bed. The scrim only takes the pointer. The strip takes
// no line under it, as the app's.
export function RemoteWorkspaceContent({ shape = false, width = "var(--tasty-remote-row-specimen-width)", height = "var(--tasty-remote-row-specimen-height)", children }) {
  // Default cell ink follows each pane's key focus (RULES.md section 4): the left pane holds it, the right one does not.
  const line = (t, focused = true) => <div style={{ whiteSpace: "pre", color: focused ? "var(--tasty-surface-terminal-focused-fg)" : "var(--tasty-surface-terminal-unfocused-fg)" }}>{t}</div>;
  return (
    <div style={{ position: "relative", width, maxWidth: "100%", height, overflow: "hidden", boxSizing: "border-box",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", background: "var(--tasty-bg-app)" }}>
      {shape && (
        <div data-audit-exempt="under-scrim" aria-hidden style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ height: "var(--tasty-tab-height)", flex: "none", display: "flex", alignItems: "stretch", background: "var(--tasty-tab-bg-raised)" }}>
            {["build", "logs"].map((t, i) => <Tab key={t} label={t} icon={<Icon name="terminal" />} active={i === 0} ground="raised" />)}
          </div>
          <div style={{ flex: 1, minHeight: 0, display: "flex", gap: "var(--tasty-border-width)", background: "var(--tasty-separator)" }}>
            <div data-terminal-content="" style={{ flex: 1, padding: "var(--tasty-space-sm)", background: "var(--tasty-surface-terminal-focused-bg)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" }}>
              {line("$ cargo build --release")}{line("   Compiling tasty-core v0.9.0")}{line("   Compiling tasty-remote v0.9.0")}{line("error: mismatched types at src/main.rs:42")}
            </div>
            <div data-terminal-content="" style={{ flex: 1, padding: "var(--tasty-space-sm)", background: "var(--tasty-surface-bed-unfocused)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" }}>
              {line("$ tail -f deploy.log", false)}{line("12:04:31 rollout 3/5", false)}{line("12:04:40 rollout 4/5", false)}
            </div>
          </div>
        </div>
      )}
      {shape && <div aria-hidden style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)" }} />}
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
    </div>
  );
}

// ── Close the workspace on the remote — the confirmation ──
// Window-scope centred confirm on the scrim, as Delete category. last = opened by closing the last tab or pane.
export function CloseOnRemoteDialog({ lang = "en", name = "tasty-core", profile = "host", last = false }) {
  return (
    <div role="alertdialog" lang={lang} aria-label={rt("remote.row.close_remote.title", lang, name)}
      style={{ width: "var(--tasty-info-modal-width)", maxWidth: "100%", boxSizing: "border-box", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
        borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)", textAlign: "left" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-space-md) 0" }}>
        <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-size-1)", color: "var(--tasty-accent-danger-raised)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>
        <span style={{ minWidth: 0, fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{rt("remote.row.close_remote.title", lang, name)}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-md) 0" }}>
        {last && <p style={{ margin: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{rt("remote.row.close_remote.last", lang)}</p>}
        <p style={{ margin: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{rt("remote.row.close_remote.body", lang, profile)}</p>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)" }}>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger">{rt("remote.row.close_remote.confirm", lang)}</Button>
      </div>
    </div>
  );
}

// ── The saved remote row's menu (the OS menu in the app: order, wording, separators and disabled only) ──
// What each state allows:
//   Connect / Reconnect — disconnected, not connected (a row with a screen in this run says Reconnect)
//                         · not when the remote workspace is gone (closed)
//   Disconnect          — connected, connecting, reconnecting
//   Close locally       — always
//   Close remote …      — connected only
// closed = the remote workspace is gone in this run: closed elsewhere while this row was connected, or a connect or
// Reconnect found it missing (the popup's kind "closed", ws.remoteClosed). Connect or Reconnect stays in its place,
// disabled (2026-11-11, director: an action that cannot succeed is shown disabled, never hidden). It is not saved, so
// after a restart the row is not connected again and Connect is enabled until a connect finds it missing again.
export function remoteMenuEnabled(state, closed = false) {
  return {
    connect: (state === "disconnected" || state === "not_connected") && !closed,
    disconnect: state === "connected" || state === "connecting" || state === "reconnecting",
    closeLocal: true,
    closeRemote: state === "connected",
  };
}
// A saved remote row is a mirror added from the GUI: it carries its attach profile. A mirror without one
// (made from the CLI or IPC — an agent mirror) keeps today's menu and tooltip.
export function isSavedRemoteRow(ws) {
  return !!(ws && ws.mirror && ws.remoteProfile);
}
// A saved remote row's menu as an item list (menu_body.jsx), in the app's order.
// No Force detach: a saved remote row is a mirror, and no other client can hold a mirror, so the item and its
// separator are left out, not disabled (local workspace menus only, sidebar_context_menu.jsx).
// shape: the row had a screen in this run (as the popup's shape) · picks Reconnect over Connect; left out, the state word decides
// categories: the names the row can move to (every category but its own), in order · null: categories are off, so the
// block is left out · []: there is no other category, so Move to category is off.
export function remoteRowMenu({ state = "connected", closed = false, shape, lang = "en", categories = null }) {
  const on = remoteMenuEnabled(state, closed);
  const hadScreen = shape === undefined ? !!HAS_SHAPE[state] : !!shape;
  return [
    { label: "Rename" }, { label: "Change Subtitle" }, { separator: true },
    { label: "Move Up" }, { label: "Move Down" }, { separator: true },
    { label: "Save as workspace preset" },
    ...(categories ? [{ separator: true }, moveToCategory(categories, { lang }), { separator: true }, { label: "New category" }] : []),
    { separator: true },
    { label: rt(hadScreen ? "child_graph.reconnect" : "remote.row.popup.connect", lang), enabled: on.connect },
    { label: rt("remote.row.menu.disconnect", lang), enabled: on.disconnect },
    { separator: true },
    { label: rt("remote.row.menu.close_local", lang) },
    { label: rt("remote.row.menu.close_remote", lang), enabled: on.closeRemote },
  ];
}
// The workspace menu's category parent, the same on a local row and a saved remote row: the categories sit in its
// submenu and nowhere else. With no other category it stays in its place, off.
export function moveToCategory(names, { icon, lang = "en" } = {}) {
  return { label: rt("workspace_category.move_to_category", lang), icon, items: names.map((label) => ({ label })) };
}
// The menu's first level as rows, for a frame that draws its own box.
export function RemoteRowMenuItems(props) {
  return <MenuRows items={remoteRowMenu(props)} />;
}
