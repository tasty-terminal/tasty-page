// The host page (S2), and the connection and SFTP states every remote screen shows. What a host can do, and which
// button each state gives, are the product's; this section draws them.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { ListPopupHeading, ListPopupRow } from "../parts/list-popup.jsx";
import { PopupField } from "../parts/input-popup.jsx";
import { Band, FrameButton, Replace } from "../parts/feedback.jsx";
import { GroupHeading, ListRow, RowButton, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { ProgressRow } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { ConfirmActions, ConfirmBody, FontScale, HOSTS, LONG_STDERR, OverPage, PHONE, Phone, STDERR, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";
import { KeysPage, LARGE_TYPE, NARROW } from "./remote-keys.jsx";
import { RemotePage } from "./remote-page.jsx";

const PROBLEM = { alias: ["problem_alias_long", "btn_edit_config"], keys: ["problem_keys_long", null], missing_key: ["problem_missing_key_long", null] };

// The connection row. check: { state: "never" | "ok" | "failed" | "cancelled" | "closed" | "opening" | "queued" }.
// closed: the connection was closed in the background and has not reopened yet.
function CheckRow({ check = { state: "never" }, busy }) {
  if (check.state === "opening") return <ProgressRow label={s("conn_opening", "build-box")} cancel={<FrameButton label={s("btn_cancel")} />} />;
  if (check.state === "queued") return <ProgressRow label={s("conn_queued_title")} cancel={<FrameButton label={s("btn_cancel")} />} />;
  const detail = { never: [s("host_check_never")], ok: [s("host_check_ok"), "accent-success-raised"], failed: [s("host_check_failed"), "accent-danger-raised"], cancelled: [s("conn_cancelled")], closed: [s("conn_background_title")] }[check.state];
  return <ListRow icon="refresh" name={s("host_check_connection")} detail={detail[0]} detailTone={detail[1]} disabled={busy} reason={busy && s("host_busy")} pressed={check.pressed} />;
}

// The host page. bands: what sits on top of the content. keys: the host's keys; missing: a key that no longer exists.
// Add key: limit, 100 keys; unreadable, the saved keys could not be read; noStored, no key is saved at all (the row
// opens the Keys page); noneLeft, keys are saved and this host uses each of them.
export function HostPage({ h = HOSTS[0], bands = null, check, busy, pressed, keys = h.keys, missing = [], limit = false, unreadable = false, noStored = false, noneLeft = false, children }) {
  return (
    <PageFrame title={h.alias} more pressed={pressed}>
      {bands}
      {children || (
        <>
          <GroupHeading label={s("host_connection_heading")} />
          <CheckRow check={check} busy={busy} />
          <GroupHeading label={s("host_open_heading")} rule />
          <ListRow icon="terminal" name={s("host_open_terminal")} detail={busy ? undefined : s("host_open_terminal_sub")} chevron disabled={busy} reason={busy && s("host_busy")} />
          <ListRow icon="remote" name={s("host_open_workspaces")} detail={busy ? undefined : s("host_open_workspaces_sub")} chevron disabled={busy} reason={busy && s("host_busy")} pressed={pressed === "workspaces"} />
          <ListRow icon="folder" name={s("host_open_explorer")} detail={busy ? undefined : s("host_open_explorer_sub")} chevron disabled={busy} reason={busy && s("host_busy")} />
          <ListRow icon="gitBranch" name={s("host_open_git")} detail={busy ? undefined : s("host_open_git_sub")} chevron disabled={busy} reason={busy && s("host_busy")} />
          <ListRow icon="settings" name={s("host_check_settings")} detail={s("host_check_settings_sub")} chevron />
          <GroupHeading label={s("host_profile_heading")} rule />
          <ListRow icon="terminal" name={s("host_shell")} detail={h.shell === "auto" ? s("host_shell_auto_sub") : s("host_shell_set_sub")} end={<RowValue mono>{h.shell}</RowValue>} pressed={pressed === "shell"} />
          <GroupHeading label={s("host_keys_heading")} rule />
          {keys.length === 0 && <ListRow name={s("host_keys_none")} />}
          {keys.map((k) => (
            <ListRow key={k} icon="lock" name={k} nameMono end={<>{missing.includes(k) && <Mark cut tone="warning">{s("problem_missing_key_short")}</Mark>}<RowButton icon="close" label={s("host_remove_key", k)} /></>} />
          ))}
          <ListRow icon="plus" name={s("host_add_key")} detail={!busy && noStored ? s("host_add_key_no_stored") : undefined} chevron={!busy && noStored && !limit && !unreadable}
            disabled={busy || limit || unreadable || noneLeft} reason={busy ? s("host_busy") : limit ? s("host_add_key_limit") : unreadable ? s("host_add_key_unreadable") : noneLeft && s("host_add_key_none_left")} pressed={pressed === "add-key"} />
          <GroupHeading label={s("remote_sessions_heading")} rule />
          {h.open + h.closed === 0
            ? <ListRow name={s("remote_host_no_sessions")} />
            : <ListRow name={s("remote_sessions_summary", h.open, h.closed)} detail={s("remote_sessions_note")} />}
        </>
      )}
    </PageFrame>
  );
}

const problemBands = (h) => (h.problems || []).map((p) => {
  const [text, button] = PROBLEM[p];
  return <Band key={p} tone="warning" title={s(PROBLEM_SHORT[p])} text={s(text, "retired")} actions={button && <FrameButton label={s(button)} />} />;
});
const PROBLEM_SHORT = { alias: "problem_alias_short", keys: "problem_keys_short", missing_key: "problem_missing_key_short" };

// A connection or SFTP state as the host page shows it after Check connection: its band over the connection row.
function State({ band, check = { state: "failed" } }) {
  return (
    <div style={{ width: `${PHONE}px`, flex: "none", display: "flex", flexDirection: "column", background: "var(--tasty-bg-app)", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      {band}
      <GroupHeading label={s("host_connection_heading")} />
      <CheckRow check={check} />
    </div>
  );
}

const retry = <FrameButton label={s("btn_try_again")} />;
const reconnect = (disabled) => <FrameButton label={s("btn_reconnect")} disabled={disabled} />;
const remote = (lines = STDERR) => <RemoteText label={s("text_from_remote")} lines={lines} />;
const details = (line) => <RemoteText label={s("text_details")} lines={[line]} />;

// The host key rejected band, one per reason: [frame name, detail description, reason word key, the line under Details]. The words
// name the reason; the place in a file, the sizes, or the text of a reason with no words of its own go under Details,
// untranslated. Unknown is not a reason here: it is the band New host key not accepted.
const HOST_KEY_REJECTED = [
  ["conn-host-key-rejected", "the known_hosts file and line", "conn_host_key_reason_changed", "/data/ssh/known_hosts:12"],
  ["conn-host-key-revoked", "the file, with the line when a @revoked line in known_hosts holds the key", "conn_host_key_reason_revoked", "/data/ssh/known_hosts:7"],
  ["conn-host-key-revoked-list", "the file", "conn_host_key_reason_revoked_list", "/data/ssh/revoked_keys"],
  ["conn-host-key-rsa-short", "its bits and the required size", "conn_host_key_reason_rsa_short", "RSA 768 bits, RequiredRSASize 1024"],
  ["conn-host-key-other", "the original reason text", "conn_host_key_reason_other", "host key refused by policy"],
];

// [frame name, label, band props or null, check state]. Each state of the connection table and of FileFailure.
const CONNECTION = [
  ["conn-opening", "Opening", null, "opening"],
  ["conn-queued", "Waiting in line", { tone: "info", text: s("conn_queued_body", s("conn_owner_explorer"), "nas"), actions: <FrameButton label={s("btn_cancel_other")} /> }, "queued"],
  ["conn-background", "Closed in the background: can reconnect, reopens once on return, no button", { tone: "info", title: s("conn_reopenable_title"), text: s("conn_background_body") }, "closed"],
  ["conn-background-back", "Back in front: the one reopen, drawn as Opening", null, "opening"],
  ["conn-no-network-wait", "No network, waiting", { tone: "warning", title: s("conn_no_network_title"), text: s("conn_no_network_wait") }, "opening"],
  ["conn-no-network-closed", "No network, closed: Reconnect waits for a network", { tone: "warning", title: s("conn_no_network_title"), text: s("conn_no_network_closed"), actions: reconnect(true) }],
  ["conn-no-network-back", "Network back: can reconnect", { tone: "info", title: s("conn_reopenable_title"), text: s("conn_network_back_body"), actions: reconnect() }],
  ["conn-network-changed", "Network changed", { tone: "warning", title: s("conn_network_changed_title"), actions: reconnect() }],
  ["conn-session-lost", "Session lost", { tone: "error", title: s("conn_session_lost_title"), actions: reconnect() }],
  ["conn-maybe-lost", "May be lost: a hint, no button", { tone: "warning", text: s("conn_maybe_lost_band") }, "ok"],
  ["conn-channel-failed", "Channel refused", { tone: "error", title: s("conn_channel_failed_title"), text: s("conn_channel_failed_body"), actions: retry }],
  ["conn-no-signal", "App state signal missing: the watch starts again when the app next comes up, so a later try can open", { tone: "error", title: s("conn_no_signal_title"), text: s("conn_no_signal_body"), actions: retry }],
  ["conn-auth", "Authentication failed", { tone: "error", title: s("conn_auth_failed"), detail: remote(LONG_STDERR), actions: retry }],
  ["conn-host-key-unknown", "New host key not accepted", { tone: "error", title: s("conn_host_key_unknown"), text: s("conn_host_key_unknown_body"), actions: retry }],
  ...HOST_KEY_REJECTED.map(([name, detail, reason, line]) => [name, `Host key rejected: ${s(reason)}. Details: ${detail}`, { tone: "error", title: s("conn_host_key_rejected"), text: s("conn_host_key_rejected_body", s(reason)), detail: details(line), actions: retry }]),
  ["conn-user-missing", "No user name: goes on to the user name popup or the SSH config guidance popup, not drawn here", { tone: "error", title: s("conn_user_missing") }],
  ["conn-config", "SSH config problem", { tone: "error", title: s("conn_config_problem"), detail: <RemoteText label={s("text_from_config")} lines={["/data/ssh/config line 14: Bad configuration option: identitesonly"]} />, actions: retry }],
  ["conn-local-denied-ask", "Local network off, can ask", { tone: "error", title: s("conn_local_denied"), text: s("conn_local_denied_body"), actions: <FrameButton label={s("btn_ask_permission")} /> }],
  ["conn-local-denied-settings", "Local network off, cannot ask again", { tone: "error", title: s("conn_local_denied"), text: s("conn_local_denied_body"), actions: <FrameButton label={s("btn_open_settings")} /> }],
  ["conn-local-blocked-granted", "Blocked by Android, permission now given", { tone: "error", title: s("conn_local_blocked"), text: s("conn_local_blocked_body", "nas.local", "10.0.0.20"), actions: retry }],
  ["conn-failed", "Could not connect", { tone: "error", title: s("conn_failed", "build-box"), detail: remote(), actions: retry }],
  ["conn-app-error", "Internal error", { tone: "error", title: s("conn_app_error"), detail: details("russh: unexpected packet type 94 in state Kex"), actions: retry }],
  ["conn-cancelled", "Cancelled: no band, the row says so", null, "cancelled"],
];
const FILE = [
  ["file-permission", "Permission denied", { tone: "error", title: s("file_permission_denied") }],
  ["file-not-found", "Not found", { tone: "error", title: s("file_not_found") }],
  ["file-subsystem", "SFTP request refused", { tone: "error", title: s("file_subsystem"), text: s("file_subsystem_body") }],
  ["file-ended", "SSH ended before SFTP", { tone: "error", title: s("file_ended"), text: s("file_ended_body", "1"), detail: remote(["This account is not available."]) }],
  ["file-lost", "SFTP connection lost", { tone: "error", title: s("file_lost"), actions: reconnect() }],
  ["file-timeout", "Timed out", { tone: "error", title: s("file_timeout", 10), actions: retry }],
  ["file-other", "Other, with a code", { tone: "error", title: s("file_other", "4"), detail: remote(["Failure"]) }],
  ["file-other-no-code", "Other, no code: not called a disconnect", { tone: "error", title: s("file_other_no_code"), detail: details("unexpected end of stream"), actions: reconnect() }],
  ["file-unknown-target", "Host not registered", { tone: "error", title: s("file_unknown_target") }],
  ["file-no-setup", "SSH not set up", { tone: "error", title: s("file_no_setup") }],
];

// ProfileFailure on the host page, saving and connecting: [key, kind], all shown as an error band with Details.
export const PROFILE_FAILURES = [
  ["fail_profile_bad_file", "SshProfileException BadFile"], ["fail_profile_invalid", "Invalid"], ["fail_profile_too_large", "TooLarge"], ["fail_random", "Random"], ["fail_io", "Io"],
  ["fail_unsupported", "Unsupported"], ["fail_key_name", "SshFileException InvalidName, KeyVaultException InvalidName"], ["fail_public_line", "InvalidContent"], ["fail_too_large", "TooLarge (file, vault)"],
  ["fail_unsafe", "Unsafe"], ["fail_alias_not_destination", "SshTargetException AliasNotDestination"], ["fail_key_missing", "KeyMissing"], ["fail_key_store", "KeyStore"],
  ["fail_key_unreadable", "KeyUnreadable"], ["fail_key_unsupported", "KeyUnsupported"], ["fail_passphrase_required", "PassphraseRequired"], ["fail_wrong_passphrase", "WrongPassphrase (Try again)"],
  ["fail_key_failed", "KeyFailed"], ["fail_changed", "Changed"], ["fail_profile_store", "ProfileStore"], ["fail_target_refused", "Refused"], ["fail_target_closed", "Closed"],
  ["fail_vault_bad_format", "KeyVaultException BadFormat"], ["fail_vault_key_missing", "KeyMissing (Keystore)"], ["fail_vault_key_invalidated", "KeyInvalidated"], ["fail_vault_unauthentic", "Unauthentic"],
  ["fail_vault_keystore", "Keystore"], ["fail_vault_storage", "Storage"], ["fail_import_empty", "SshKeyImportException Empty"], ["fail_import_not_text", "NotText"],
  ["fail_import_unsupported", "Unsupported"], ["fail_import_comment", "InvalidComment"], ["fail_random", "Random (create)"], ["fail_setup", "SetupFailure"], ["fail_target", "SshTargetFailure"],
  ["fail_picker", "IOException from the file picker"], ["config_conflict_band", "config write conflict (S3)"], ["conn_no_signal_title", "app state signal missing"],
];

const pageWith = (props) => <HostPage {...props} />;
// The Remote page's sessions after build-box is deleted: only the other hosts' sessions are left.
const AFTER_DELETE = { open: 0, closed: [["win-dev", "lost", "Connection reset by 203.0.113.7 port 22", true], ["win-dev", "released"]] };

export function RemoteHostSection() {
  const win = HOSTS[2];
  const lab = HOSTS[3];
  return (
    <Section id="remote-host" title="Host page">
      <div>
        <Spec id="remote-host-page" title="Host page" when={COPY.remoteHostPageWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: not checked yet"><Phone><HostPage /></Phone></Cluster>
            <Cluster label="Problems on top, a missing key in its row"><Phone><HostPage h={win} missing={["retired"]} bands={problemBands(win)} /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><HostPage check={{ state: "ok" }} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="host-narrow-large-type" label="320 dp, font scale 1.3: Remove keeps its 48 dp, the end takes at most half the row, the missing key mark is cut at its end only when the half is full (here it fits)">
              <Phone width={NARROW}><FontScale scale={LARGE_TYPE}><HostPage h={win} missing={["retired"]} /></FontScale></Phone>
            </View>
            <View name="host-two-problems" label="Two problems"><Phone><HostPage h={lab} bands={problemBands(lab)} keys={[]} /></Phone></View>
            <View name="host-checked-ok" label="Connection check passed"><Phone><HostPage check={{ state: "ok" }} /></Phone></View>
            <View name="host-checked-failed" label="Connection check failed"><Phone><HostPage check={{ state: "failed" }} bands={<Band tone="error" title={s("conn_failed", "build-box")} detail={remote()} actions={retry} />} /></Phone></View>
            <View name="host-busy" label="Saving the host: no new connection"><Phone><HostPage busy /></Phone></View>
            <View name="host-key-limit" label="100 keys: Add key not available"><Phone><HostPage h={HOSTS[1]} limit /></Phone></View>
            <View name="host-no-keys-left" label="Every saved key already on the host"><Phone><HostPage h={HOSTS[1]} keys={["id_ed25519", "work", "yubi-backup"]} noneLeft /></Phone></View>
            <View name="host-no-stored-keys" label="No key saved at all: Add key opens the Keys page"><Phone><HostPage keys={[]} noStored /></Phone></View>
            <View name="host-no-stored-keys-open" label="Add key with no key saved: the Keys page over the host page. Back returns to the host page; a key made here is not added to the host">
              <Phone><KeysPage><Replace tone="empty" glyph="lock" title={s("keys_empty_title")} body={s("keys_empty_body")}
                actions={<><FrameButton block primary label={s("keys_create")} /><FrameButton block label={s("keys_import")} /></>} /></KeysPage></Phone>
            </View>
            <View name="host-keys-unreadable" label="Saved keys can't be read: Add key not available"><Phone><HostPage unreadable /></Phone></View>
            <View name="host-saved" label="Saved"><Phone><HostPage bands={<Band tone="success" text={s("save_done")} closable />} /></Phone></View>
            <View name="host-save-failed" label="Not saved"><Phone><HostPage bands={<Band tone="error" title={s("save_failed")} text={s("fail_profile_invalid")} detail={details("alias \"nas\" is already used by another host")} closable />} /></Phone></View>
            <View name="host-save-unchanged" label="Saved, nothing changed: stays here, no band"><Phone><HostPage /></Phone></View>
            <View name="host-sync-failed" label="Saved, sync failed"><Phone><HostPage bands={<Band tone="warning" text={s("save_sync_failed")} detail={details("fsync profiles.toml: I/O error (os error 5)")} closable />} /></Phone></View>
            <View name="host-renamed" label="Renamed: SSH config still has the old Host line"><Phone><HostPage h={{ ...HOSTS[0], alias: "build" }} bands={<Band tone="info" text={s("host_renamed_band", "build-box")} actions={<FrameButton label={s("btn_edit_config")} />} closable />} /></Phone></View>
            <View name="host-deleted" label="Deleted: back on Remote">
              <Phone><RemotePage hosts={HOSTS.slice(1)} sessions={AFTER_DELETE} bands={<Band tone="success" text={s("host_deleted_band", "build-box")} closable />} /></Phone>
            </View>
            <View name="host-delete-failed" label="Not deleted: back on Remote, the host still listed">
              <Phone><RemotePage bands={<Band tone="error" title={s("host_delete_failed_band")} text={s("fail_io")} detail={details("write profiles.toml.tmp: No space left on device (os error 28)")} closable />} /></Phone>
            </View>
            <View name="host-delete-unchanged" label="Already gone, nothing changed: back on Remote, no band">
              <Phone><RemotePage hosts={HOSTS.slice(1)} sessions={AFTER_DELETE} /></Phone>
            </View>
            <View name="host-deleted-sync" label="Deleted, sync failed: back on Remote">
              <Phone><PageFrame title={s("remote_title")} more><Band tone="warning" text={s("save_sync_failed")} closable /><GroupHeading label={s("remote_hosts_heading")} /><ListRow icon="remote" name="nas" detail={s("remote_host_no_sessions")} chevron /></PageFrame></Phone>
            </View>
            <View name="host-gone" label="Host deleted while opening">
              <Phone><HostPage><Replace tone="error" title={s("conn_profile_gone_title")} actions={<FrameButton block primary label={s("btn_go_remote")} />} /></HostPage></Phone>
            </View>
          </Views>
          <Views>
            <View name="host-workspaces" label="Tasty workspaces on build-box">
              <OverPage kind="list" title={s("host_open_workspaces")} sub="build-box" page={<HostPage pressed="workspaces" />}>
                <ListPopupHeading label="Release" />
                <ListPopupRow label="Tests" pressed />
                <ListPopupRow label="Shell" />
                <ListPopupHeading label="Docs" rule />
                <ListPopupRow label={s("remote_ws_held")} disabled />
                <ListPopupHeading label="Lab" rule />
                <ListPopupRow label={s("remote_ws_mirror")} disabled />
                <ListPopupHeading label="Notes" rule />
                <ListPopupRow label={s("remote_ws_no_terminal")} disabled />
                <ListPopupRow label={s("remote_ws_refresh")} rule />
              </OverPage>
            </View>
            {["conn_opening", "remote_ws_empty", "remote_ws_offline", "remote_ws_failed", "conn_auth_failed", "conn_host_key_rejected"].map((key) => (
              <View key={key} name={`host-workspaces-${key}`} label={s(key, "build-box")}>
                <OverPage kind="list" title={s("host_open_workspaces")} sub="build-box" page={<HostPage pressed="workspaces" />}>
                  <ListPopupHeading label={s(key, "build-box")} />
                  <ListPopupRow label={s("remote_ws_refresh")} rule disabled={key === "conn_opening"} />
                </OverPage>
              </View>
            ))}
            <View name="host-more" label="More">
              <OverPage kind="list" title="build-box" page={<HostPage pressed="more" />}>
                <ListPopupRow label={s("host_rename")} />
                <ListPopupRow label={s("host_delete")} rule />
              </OverPage>
            </View>
            <View name="host-shell" label="Shell">
              <OverPage kind="list" title={s("host_shell_popup_title")} page={<HostPage pressed="shell" />}>
                {["auto", "posix", "powershell", "cmd"].map((v) => <ListPopupRow key={v} label={v} current={v === "posix"} />)}
              </OverPage>
            </View>
            <View name="host-add-key" label="Add key: a key being deleted is not available">
              <OverPage kind="list" title={s("host_add_key_popup_title")} page={<HostPage pressed="add-key" />}>
                <ListPopupRow label="work" />
                <ListPopupRow label="yubi-backup" />
                <ListPopupRow label={s("host_key_deleting_row", "old-laptop")} disabled />
              </OverPage>
            </View>
            <View name="host-git-path" label="Git: the remote path">
              <OverPage title={s("git_path_title")} page={<HostPage />} actions={<ConfirmActions ok={s("git_path_open")} />}>
                <PopupField value="~/work/tasty" caret="end" placeholder={s("git_path_hint")} />
              </OverPage>
            </View>
            <View name="host-rename" label="Rename">
              <OverPage title={s("rename_host_title")} page={<HostPage />} actions={<ConfirmActions ok={s("rename_host_ok")} />}>
                <PopupField value="build-box" selected placeholder={s("rename_host_hint")} />
              </OverPage>
            </View>
            <View name="host-delete" label="Delete">
              <OverPage title={s("delete_host_title")} page={<HostPage />} actions={<ConfirmActions ok={s("delete_host_ok")} />}>
                <ConfirmBody text={s("delete_host_body", "build-box")} />
              </OverPage>
            </View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Title row", "Back, the alias, More (Rename, then Delete host after a rule)"],
              ["Bands", "On top: the host's problems, each with what to do, then results of the last save or check"],
              ["Connection", "Check connection, with the last result on its detail line: not checked, connected (success ink), failed (danger ink, the band says why), cancelled. While it runs the row turns into a progress row with Cancel"],
              ["Open terminal", "A new SSH shell in a new tab named for the host. The pages close and the existing tabs stay open"],
              ["Tasty workspaces", "A list popup over the host, its alias under the title. Each workspace heads a group of terminals. An unnamed terminal shows # and its id. A mirrored or occupied workspace, or one with no terminal, shows the reason on a disabled row. An occupied terminal alone disables just its own row"],
              ["Choose a terminal", "The pages close and the selected terminal opens in a new tab. Its title joins host alias, workspace and terminal with a spaced middle dot. Back from the popup returns to the host"],
              ["Refresh", "Last row, after a rule. Disabled while loading. During loading, on failure or when empty, one heading takes the place of the groups. Use the connection error title for authentication, host key and local network permission failures"],
              ["Other destinations", "Explorer opens in a new tab and the pages over the workspace close. Git asks for a remote path first, then opens its popup over this page. Settings check opens its page"],
              ["Host", "Shell, with its value at the end: auto says it is detected on connect, any other value says you set it. Tapping opens the shell list popup"],
              ["Keys", "One row per key the host uses, each with a remove button. A key that no longer exists keeps its row with a Missing key mark. Add key opens the keys not on this host; one being deleted stays in place, not available. Add key has four other states, in this order. With 100 keys: not available, and says why. The saved keys can't be read: not available, and says so; the page reads them again when it opens again. No key is saved at all: available, its second line says so, and it opens the Keys page over this page, where the key is made or imported; Back returns here, and a key made there is not added to this host until Add key picks it. Keys are saved and this host uses each of them: not available, and says so"],
              ["Sessions", "This host's open and recently closed sessions. A closed session counts here by the Remote page's rule: only when this host alone answers to the session's host, port and user. The hint that this connection may be lost follows the same rule"],
              ["Save results", "Renaming the host, setting its shell or its keys. Saved: a success band; a rename gives its info band about SSH config instead. Not saved: an error band saying nothing changed, with the cause. Nothing changed (the profile already had these values): stays here with no band, the row shows the value. Saved, sync failed: a warning band"],
              ["Delete host results", "Deleted: back on Remote with a success band. Not deleted (failed before writing): back on Remote with the host still listed and an error band saying nothing changed. Nothing changed (already gone): back on Remote, no band. Deleted, sync failed: back on Remote with a warning band. When the host left the file but the app could not let go of what it had registered for it, the result is still one of these four and the page says nothing more: nothing is left for the user to do"],
              ["Saving the host", "Check connection, Open terminal, Tasty workspaces, Explorer, Git and Add key are not available and say Saving this host"],
            ]} />
          <Prose k="remoteHostPageNote" />
        </Spec>

        <Spec id="remote-connection" title="Connection and SFTP states" when={COPY.remoteConnectionWhen}>
          <Views>
            {CONNECTION.map(([name, label, band, check]) => <View key={name} name={name} label={label}><State band={band && <Band {...band} />} check={{ state: check || "failed" }} /></View>)}
          </Views>
          <Views>
            {FILE.map(([name, label, band]) => <View key={name} name={name} label={label}><State band={<Band {...band} />} /></View>)}
          </Views>
          <SpecTable head={["State", "Form on the host page", "Words", "Buttons"]} mono={[2]}
            rows={[
              ["Opening", "Progress row", "conn_opening", "Cancel"],
              ["Another connection in front", "Progress row, info band", "conn_queued_title, conn_queued_body, conn_owner_*", "Cancel, Cancel other"],
              ["Closed in the background", "While closed: info band Can reconnect, and the connection row says Closed in the background. Back in front, the screen reopens once, drawn as Opening", "conn_reopenable_title, conn_background_body, conn_background_title", "None: the reopen is automatic"],
              ["No network", "Warning band; while waiting, the progress row stays. When a network is back: info band Can reconnect", "conn_no_network_title, conn_no_network_wait, conn_no_network_closed, conn_reopenable_title, conn_network_back_body", "Reconnect, not available until a network is back"],
              ["Network changed", "Warning band", "conn_network_changed_title", "Reconnect"],
              ["Session lost (seen)", "Error band", "conn_session_lost_title", "Reconnect"],
              ["May be lost (hint)", "Warning band, no close", "conn_maybe_lost_band", "None"],
              ["Channel or session request refused", "Error band", "conn_channel_failed_title, conn_channel_failed_body", "Try again"],
              ["App state signal missing", "Error band", "conn_no_signal_title, conn_no_signal_body", "Try again"],
              ["Host deleted", "Replace", "conn_profile_gone_title", "Go to Remote"],
              ["Authentication failed", "Error band, text sent by the remote", "conn_auth_failed", "Try again"],
              ["New host key not accepted", "Error band", "conn_host_key_unknown, conn_host_key_unknown_body", "Try again"],
              ["Host key rejected", `Error band. Its second line gives one of five reasons after Reason: ${HOST_KEY_REJECTED.map(([, , reason]) => s(reason)).join(", ")}. Details holds what goes with the reason, untranslated: the file and line (changed; revoked, the line when it is a @revoked line), the file (revoked list), the bits and RequiredRSASize (RSA key too short), the text as it comes (other: a reason this version has no words for). A host key that is new and not accepted is not one of these reasons: it is New host key not accepted`, "conn_host_key_rejected, conn_host_key_rejected_body, conn_host_key_reason_changed, conn_host_key_reason_revoked, conn_host_key_reason_revoked_list, conn_host_key_reason_rsa_short, conn_host_key_reason_other", "Try again"],
              ["No user name", "Error band, then the user name popup or the SSH config guidance popup (outside this request, not drawn). The guidance popup leads to SSH config", "conn_user_missing", "None on the band: the popup gives the way on"],
              ["SSH config problem", "Error band, text from SSH config", "conn_config_problem", "Try again"],
              ["Local network refused", "Error band", "conn_local_denied, conn_local_denied_body", "One, by the permission when shown: Ask for permission, Open settings or Try again"],
              ["Local network blocked by Android", "Error band, host and address", "conn_local_blocked, conn_local_blocked_body", "As above"],
              ["Could not connect", "Error band, text sent by the remote", "conn_failed", "Try again"],
              ["Internal error", "Error band, Details", "conn_app_error", "Try again"],
              ["Cancelled", "No band. The row's detail line says Cancelled", "conn_cancelled", "None"],
              ["SFTP: permission denied, not found, not registered, not set up", "Error band", "file_permission_denied, file_not_found, file_unknown_target, file_no_setup", "None"],
              ["SFTP request refused", "Error band; no reason is claimed", "file_subsystem, file_subsystem_body", "None"],
              ["SSH ended before SFTP", "Error band, exit status, text sent by the remote", "file_ended, file_ended_body", "None"],
              ["SFTP connection lost", "Error band", "file_lost", "Reconnect"],
              ["SFTP request timed out", "Error band", "file_timeout", "Try again"],
              ["SFTP other", "Error band. With a code, the server's message under Sent by the remote. Without a code, the local reason under Details, and it does not say the connection was lost", "file_other, file_other_no_code", "With a code: none. Without a code: Reconnect"],
              ["SFTP cancelled, or ended by the app", "Nothing", "", ""],
            ]} />
          <SpecTable head={["Failure at the app's edge", "Kind"]} mono={[0]} rows={PROFILE_FAILURES} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["On the host page", "Check connection is one attempt, so a state is a band over the page and the row keeps the last result. Screens that hold a connection (Explorer, Git, viewers) show the same words and buttons as a Replace"],
              ["After a successful check", "The session lost band and the warning that a session may be lost still apply when this host alone matches the session's host, port and user. The connection row keeps the last check result"],
              ["Words", "The band's first line names the state; a second line says more when there is more"],
              ["Failures at the app's edge", "An error band: the kind's words, then the reason that comes with it under Details. Saving adds Not saved. Nothing changed. above the kind"],
            ]} />
          <Prose k="remoteConnectionNote" />
        </Spec>
      </div>
    </Section>
  );
}

export { pageWith };
