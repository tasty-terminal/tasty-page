// The Remote page (S1) and the Remote row of the Tasty menu. What the page lists and what each entry opens are the
// product's; this section draws them.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { ListPopupHeading, ListPopupRow } from "../parts/list-popup.jsx";
import { Band, FrameButton, Replace } from "../parts/feedback.jsx";
import { GroupHeading, ListRow } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { ProgressBlock } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { Screen, TALL } from "./popup-menu.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { HOSTS, OverPage, PHONE, Phone, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";
import { st } from "../strings/settings.js";

const PROBLEM_SHORT = { alias: "problem_alias_short", keys: "problem_keys_short", missing_key: "problem_missing_key_short" };

// The detail line of a host row: the shell when it is not auto, then the sessions, or No sessions. The two parts stand
// apart: a shell never hides the sessions summary, and No sessions shows with a shell too.
export function hostDetail(h, t = s) {
  const sessions = [];
  if (h.open) sessions.push(t("remote_host_sessions", h.open));
  if (h.closed) sessions.push(t("remote_host_closed", h.closed));
  if (!sessions.length) sessions.push(t("remote_host_no_sessions"));
  return [h.shell !== "auto" && h.shell, ...sessions].filter(Boolean).join(" · ");
}

// A host row. One problem shows its short name; two or more show their count. The mark sits on the name line after the
// alias, so the detail line (shell, open and closed sessions) has the row's whole width; a long alias is cut first.
export function HostRow({ h, pressed, t = s }) {
  const p = h.problems || [];
  const mark = p.length === 1 ? t(PROBLEM_SHORT[p[0]]) : p.length > 1 ? t("remote_host_problem", p.length) : null;
  return <ListRow icon="remote" name={h.alias} detail={hostDetail(h, t)} pressed={pressed} chevron nameEnd={mark && <Mark tone="warning" pressed={pressed}>{mark}</Mark>} />;
}

// The page's sessions group. closed: recent closings, each [name, cause, text, can retry, unmatched]. name is the
// alias of the one host the session's host, port and user answer to; unmatched: no single host answers to them (two
// or more do, or none), so name is user@host, with :port when the port is not 22, in mono.
// The rest of a closing: cause is the kind the session
// record gives: "released" (let go here, not a failure), "lost" (the connection ended while in use; text is the record's
// detail, the server's disconnect message or the connection's error as it came, so it shows in a box labeled as sent
// by the remote and never as the app's own words) or "other"
// (a cause this version does not know: text is the record's text, shown as it is, and can retry is the record's value).
// Can retry follows the record: of the known kinds only lost has it.
export function Sessions({ open = 1, closed = [["build-box", "lost", "Connection reset by 203.0.113.7 port 22"], ["win-dev", "released"], ["win-dev", "other", "idle limit reached"]] }) {
  return (
    <>
      <GroupHeading label={s("remote_sessions_heading")} rule />
      {open + closed.length === 0
        ? <ListRow name={s("remote_sessions_none")} detail={s("remote_sessions_note")} />
        : <ListRow name={s("remote_sessions_summary", open, closed.length)} detail={s("remote_sessions_note")} />}
      {closed.map(([alias, cause, text, retry, unmatched], i) => (
        <React.Fragment key={i}>
          <ListRow name={alias} nameMono={unmatched} detail={cause === "other" ? text : s(cause === "lost" ? "remote_session_lost" : "remote_session_released")}
            end={(cause === "lost" || retry) && <Mark tone="info">{s("remote_session_retryable")}</Mark>} />
          {cause === "lost" && text && (
            <div style={{ padding: "0 var(--tasty-android-popup-padding-x) var(--tasty-space-sm)" }}><RemoteText label={s("text_from_remote")} lines={[text]} /></div>
          )}
        </React.Fragment>
      ))}
    </>
  );
}

export function RemotePage({ hosts = HOSTS, pressed, sessions = {}, bands = null, children }) {
  return (
    <PageFrame title={s("remote_title")} actions={<TitleButton icon="plus" label={s("remote_add_host")} pressed={pressed === "add"} />} more pressed={pressed}>
      {bands}
      {children || (
        <>
          <GroupHeading label={s("remote_hosts_heading")} />
          {hosts.map((h) => <HostRow key={h.alias} h={h} pressed={pressed === h.alias} />)}
          <Sessions {...sessions} />
        </>
      )}
    </PageFrame>
  );
}

// The Tasty menu with its last group, the entries that open a page over the workspace: Remote, Settings, About.
// pressed: true or "remote" for the Remote row, "settings" for the Settings row. t, ts: the words functions of the
// remote table and the settings table, for a frame in another language.
export function TastyMenuWithRemote({ pressed, t = s, ts = st }) {
  return (
    <>
      <ListPopupHeading label="Workspaces" />
      <ListPopupRow label="Workspace 1" current />
      <ListPopupRow label="tasty" />
      <ListPopupRow label="New workspace" />
      <ListPopupRow label="Split pane right" rule />
      <ListPopupRow label="Split pane down" />
      <ListPopupRow label="Close pane" />
      <ListPopupRow label="Split surface right" rule />
      <ListPopupRow label="Split surface down" />
      <ListPopupRow label="Close surface" />
      <ListPopupRow label="Close workspace" rule />
      <ListPopupRow label={t("menu_remote")} rule pressed={pressed === true || pressed === "remote"} />
      <ListPopupRow label={ts("menu_settings")} pressed={pressed === "settings"} />
      <ListPopupRow label="About" />
    </>
  );
}

// The Remote page's content when it has no hosts: the two ways to add hosts.
function HostsEmpty() {
  return (
    <Replace tone="empty" glyph="remote" title={s("remote_hosts_empty_title")} body={s("remote_hosts_empty_body")}
      actions={<><FrameButton block primary label={s("remote_add_host")} /><FrameButton block label={s("remote_edit_config")} /></>} />
  );
}

export function RemotePageSection() {
  return (
    <Section id="remote-page" title="Remote page">
      <div>
        <Spec id="remote-menu" title="Remote in the Tasty menu" when={COPY.remoteMenuWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="The Remote row, in the last group with Settings and About"><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote /></Screen></Cluster>
            <Cluster label="Remote pressed"><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote pressed /></Screen></Cluster>
          </Stage>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Label", s("menu_remote")],
              ["Place", "First in the last group, above Settings and About: all three open a page that covers the workspace. The workspace, pane and surface groups act on what has focus, so the pages stay apart from them. Any other entry that opens a page covering the workspace joins this group, above About"],
              ["Row", "A list popup action row, unchanged. Tapping it closes the menu and opens the Remote page"],
            ]} />
          <Prose k="remoteMenuNote" />
        </Spec>

        <Spec id="remote-hosts" title="Hosts and sessions" when={COPY.remoteHostsWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: four hosts, sessions"><Phone><RemotePage /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><RemotePage /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="remote-hosts-loading" label="Loading"><Phone><RemotePage><ProgressBlock title={s("remote_loading")} /></RemotePage></Phone></View>
            <View name="remote-hosts-empty" label="No hosts">
              <Phone><RemotePage sessions={{ open: 0, closed: [] }}><HostsEmpty /></RemotePage></Phone>
            </View>
            <View name="remote-hosts-bad-file" label="The first open after the app set an unreadable hosts file aside: the empty list, with one band to close">
              <Phone><RemotePage sessions={{ open: 0, closed: [] }} bands={<Band tone="warning" title={s("remote_profiles_reset_title")} text={s("remote_profiles_reset_body")} closable />}>
                <HostsEmpty />
              </RemotePage></Phone>
            </View>
            <View name="remote-hosts-load-failed" label="Other load failure: the kind's words, with Details">
              <Phone><RemotePage>
                <Replace tone="error" title={s("remote_profiles_failed_title")} body={s("fail_io")} detail={<RemoteText label={s("text_details")} lines={["open profiles.toml: Permission denied (os error 13)"]} />} />
              </RemotePage></Phone>
            </View>
            <View name="remote-hosts-no-sessions" label="No sessions"><Phone><RemotePage hosts={HOSTS.slice(0, 3).map((h) => ({ ...h, open: 0, closed: 0 }))} sessions={{ open: 0, closed: [] }} /></Phone></View>
            <View name="remote-hosts-session-unmatched" label="A closed session no single host answers for: user@host, and the port when it is not 22">
              <Phone><RemotePage hosts={HOSTS.map((h) => ({ ...h, closed: { "build-box": 0, "win-dev": 1 }[h.alias] ?? h.closed }))}
                sessions={{ closed: [["dev@build.example.com:2222", "lost", "Connection reset by 203.0.113.7 port 2222", undefined, true], ["win-dev", "released"]] }} /></Phone>
            </View>
            <View name="remote-hosts-pressed" label="A host pressed"><Phone><RemotePage pressed="win-dev" /></Phone></View>
            <View name="remote-hosts-more" label="More: the other ways in">
              <OverPage kind="list" title={s("remote_title")} page={<RemotePage />}>
                <ListPopupRow label={s("remote_edit_config")} />
                <ListPopupRow label={s("remote_keys")} />
              </OverPage>
            </View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Title row", `Back, ${s("remote_title")}, + (${s("remote_add_host")}), More (${s("remote_edit_config")}, ${s("remote_keys")})`],
              ["Hosts group", "One row per host, in the hosts file's order. Name line: the alias, then one problem mark; a long alias is cut before the mark. Detail line, with the row's whole width: the shell when it is not auto, then open and recently closed sessions, or No sessions; the two always show side by side. End: the chevron. The session counts and the problem marks are short forms in every language (the strings carry a note), so the shell, both counts and the mark fit a phone row whole at the row unit's 48 dp. A closed session counts on a host's row only when that host alone answers to the session's host, port and user; one that two hosts or none answer to counts in the Sessions summary only"],
              ["Problem mark", `One problem: its short name (${s("problem_alias_short")}, ${s("problem_keys_short")}, ${s("problem_missing_key_short")}). Two or more: their count. The host page lists each with what to do`],
              ["Sessions group", `A summary row of the sessions this app opened, then one row per recent closing kept: alias, why it closed, and ${s("remote_session_retryable")} when the record says it can be retried. Closings past the kept number drop off without a row. The row's name: a session record gives the host, port and user, not the alias. When one host alone answers to them, its alias. When two or more do, or none, user@host in mono, with :port when the port is not 22; no alias is guessed`],
              ["Why a session closed", `The session record's cause, one of three kinds. Released: ${s("remote_session_released")}, not a failure, no mark. Lost: ${s("remote_session_lost")} with ${s("remote_session_retryable")}; the record's detail, the server's disconnect message or the connection's error as it came, shows under the row in a box labeled ${s("text_from_remote")}, display only and gone with the page. A kind this version does not know: the record's own text on the detail line, and the mark as the record says. Why the app closed a connection (in the background, the network changed) is not kept with the session; the host page says it while that screen is open`],
              ["No hosts", "Replace with the two ways to add hosts. The title row keeps its actions"],
              ["Hosts file set aside", `When the hosts file is read to the end but cannot be used (not UTF-8, not TOML, a version this app does not read, or a rule broken), or the read stops at the size limit (over the limit), the app renames it aside in the same folder. Only when the rename succeeds does it write an empty one and show the page empty; when the rename fails, it writes nothing and the page stays an error: the same Replace as remote-hosts-load-failed, with the kind's words (${s("fail_profile_bad_file")} or ${s("fail_profile_too_large")}) and Details. After a rename that succeeded, the next open of the page shows one warning band over the No hosts content: ${s("remote_profiles_reset_title")}, then what happened. It shows once: closing it or leaving the page ends it, and it does not come back. Its one button is Close. The band does not name the kept file: it sits in the app's own storage, where the user cannot open it, and a timestamped name gives nothing to act on. Keys and SSH config are not part of the hosts file, so the band says they are unchanged`],
              ["Hosts file not opened", "A failure to open or read the file (Io) leaves it as it is and stays a Replace with the kind's words and its reason under Details. A file that could not be set aside shows the same Replace, with its kind's words"],
              ["Loading", "In place of the content"],
            ]} />
          <Prose k="remoteHostsNote" />
        </Spec>
      </div>
    </Section>
  );
}

export { PHONE };
