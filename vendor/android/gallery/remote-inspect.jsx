// Settings check (S6): what SSH config resolves for a host, read without connecting. What is read and decided is the
// product's; this section draws it.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { PopupField } from "../parts/input-popup.jsx";
import { Band, FrameButton, Reason, Replace } from "../parts/feedback.jsx";
import { GroupHeading, ListRow, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { ProgressBlock } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { ConfirmActions, KEYBOARD, OverPage, Phone, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";

// Sample result. Values are examples.
const TARGET = [["HostName", "win-dev.example.com"], ["Port", "22"], ["User", "dev"]];
const HOP = [["HostName", "build.example.com"], ["Port", "22"], ["User", "dev"]];
// Tasty's own SSH settings, as the check gives them in the Android app: [key, value as shown, source]. The same for
// every host; nothing here comes from a host's SSH config. All of the record's rows, in its order: the 44 number
// settings at their defaults (the app sets none), then the 7 text settings. The app's network setup sets the backend
// (embedded), one override, no system config file, and the SSH home and folder (its own folders), so those rows are
// Set in Tasty. The folder paths are examples. embedded.local_user has a value only when the app's process has a nonempty USER value;
// on the emulator at API 29 and 37 it has none, which is what the sample shows. A real device was not checked.
const APP_FILES = "/data/user/0/dev.tasty.android/no_backup";
const SETTINGS = [
  ["ssh.connect_timeout", "10 s", "default"],
  ["ssh.server_alive_interval", "15 s", "default"],
  ["ssh.server_alive_count_max", "3", "default"],
  ["discovery.step_timeout", "20 s", "default"],
  ["discovery.total_timeout", "45 s", "default"],
  ["discovery.output_limit", "64 KiB", "default"],
  ["discovery.stderr_limit", "16 KiB", "default"],
  ["discovery.stderr_detail_limit", "512", "default"],
  ["discovery.overflow_exit_grace", "100 ms", "default"],
  ["discovery.stderr_grace", "500 ms", "default"],
  ["discovery.poll_min", "5 ms", "default"],
  ["discovery.poll_max", "50 ms", "default"],
  ["tunnel.ready_timeout", "5 s", "default"],
  ["tunnel.ready_poll", "50 ms", "default"],
  ["tunnel.stderr_drain_limit", "500 ms", "default"],
  ["tunnel.stderr_drain_poll", "10 ms", "default"],
  ["tunnel.stderr_max_line", "1 KiB", "default"],
  ["tunnel.stderr_relay_buffer", "64 KiB", "default"],
  ["tunnel.verdict_grace", "500 ms", "default"],
  ["tunnel.verdict_poll", "20 ms", "default"],
  ["backoff.initial", "500 ms", "default"],
  ["backoff.multiplier", "2", "default"],
  ["backoff.max_delay", "30 s", "default"],
  ["embedded.channel_open_timeout", "10 s", "default"],
  ["embedded.prompt_timeout", "5 min", "default"],
  ["embedded.auth_timeout", "2 min", "default"],
  ["embedded.local_network_check_timeout", "5 min", "default"],
  ["embedded.runtime.worker_threads", "1", "default"],
  ["embedded.window_size", "2 MiB", "default"],
  ["embedded.max_packet_size", "32 KiB", "default"],
  ["embedded.channel_buffer", "100", "default"],
  ["embedded.rekey.bytes", "1 GiB", "default"],
  ["embedded.rekey.time", "1 h", "default"],
  ["embedded.gex.min_bits", "3072", "default"],
  ["embedded.gex.preferred_bits", "8192", "default"],
  ["embedded.gex.max_bits", "8192", "default"],
  ["exec.output_buffer", "1 MiB", "default"],
  ["sftp.max_packet", "256 KiB", "default"],
  ["sftp.max_concurrent_reads", "16", "default"],
  ["sftp.max_concurrent_writes", "16", "default"],
  ["sftp.max_write_packet", "32 KiB", "default"],
  ["sftp.request_timeout", "10 s", "default"],
  ["sessions.keep_closed", "16", "default"],
  ["sessions.event_queue_limit", "256", "default"],
  ["ssh.backend", "embedded", "configured"],
  ["ssh.overrides", "GlobalKnownHostsFile=none", "configured"],
  ["embedded.config_file", "-", "default"],
  ["embedded.system_config_file", "none", "configured"],
  ["embedded.home", `${APP_FILES}/ssh-home`, "configured"],
  ["embedded.ssh_dir", `${APP_FILES}/ssh`, "configured"],
  ["embedded.local_user", "-", "default"],
];
const SOURCE = { default: "inspect_source_default", configured: "inspect_source_configured", os_default: "inspect_source_os" };
const FOLD = 8;
// The config file the check reads in the Android app: the top-level config in the app's SSH folder (embedded.ssh_dir),
// the only file row the record gives there. Files it includes are not rows of their own.
// The file notes are the record's file_notes, one line each in the record's order. A note carries no message, only its
// file and line, keyword (in lower case, as the record gives it), class and action; the sample lines put those in words. They come with a destination only, and
// are that check's own: FILE_NOTES are the sample config's, and a frame whose check meets other lines gives its own.
// The sample config includes config.d/work between its lines 8 and 12. In the line 12 sample, line 12 is a bad line:
// the check counts it, reads on to the end of the file, and then refuses with it, so that record holds the line 8 note,
// the included file's note and the line 12 note, in that order.
const CONFIG_FILE = `${APP_FILES}/ssh/config`;
const FILE_NOTES = [
  "config line 8: usekeychain is not an OpenSSH keyword; IgnoreUnknown names it, so it is skipped.",
  "config.d/work line 2: protocol is dropped; OpenSSH no longer reads it.",
];
// The refusal bands' Details: the record's refusal, one line each: where (its origin: a file origin as the file name and
// line, the file name alone at line 0, the label the record gives otherwise), the keyword when it has one, then the message as it is. The record has no
// field holding the text of a config line, so no line is quoted.
// ProxyJump -oProxyCommand=sh: the hop's own resolution refuses its host name, with the hop's destination as origin.
const REFUSED_JUMP = ["destination", "hostname contains invalid characters"];
// An unknown keyword at line 12 of the top-level config.
const REFUSED_KEYWORD = ["config line 12", "identitesonly",
  `${CONFIG_FILE}: terminating, 1 bad configuration options (Bad configuration option: identitesonly)`];
// No user name from the target, SSH config or the local account: an undeterminable refusal with no origin and no
// keyword. In v0.3.0 only a missing user name gives one with neither, so the band may name the user name; every other
// undeterminable refusal takes the plain sentence. This sample reaches it with no config file; a config that sets no
// user gives the same refusal.
const UNDECIDED = ["No remote user for win-dev: give one in the target, the SSH configuration or embedded.local_user."];
// A Match exec condition at line 20 that cannot be evaluated: the user name is set, the condition decides.
const UNDECIDED_MATCH = ["config line 20", "match exec", "Match exec decides whether the block applies and cannot be evaluated"];
// Over 100 keys, refused before anything is read.
const REFUSED_KEYS = ["target", "Too many identity files specified (max 100)"];
// Notes on resolving the destination, not tied to one file: the record's destination notes, every note whose class is
// not one of the three file classes. They show whenever the record has any, with a hop or without.
const TARGET_NOTES = ["ProxyJump build-box: hop 1 resolved from the same files."];
// The note the Match exec refusal comes with: keyword match, the same origin as the refusal, action refused, class
// security, not implemented. It is not a file class, so it is a destination note, in the file notes' line form.
const MATCH_NOTES = ["config line 20: match is refused; a security condition that is not implemented."];

const values = (rows) => rows.map(([k, val]) => val === null
  ? <ListRow key={k} name={k} nameMono end={<RowValue>{s("inspect_value_unset")}</RowValue>} />
  : <ListRow key={k} name={k} nameMono end={<RowValue mono>{val}</RowValue>} />);
const block = (label, lines) => <div style={{ padding: "var(--tasty-space-sm) var(--tasty-android-popup-padding-x)" }}><RemoteText label={label} lines={lines} /></div>;

// The settings group.
function Settings({ open }) {
  const rows = SETTINGS;
  const shown = open ? rows : rows.slice(0, FOLD);
  return (
    <>
      <GroupHeading label={s("inspect_settings_heading")} rule />
      {/* The value takes the detail line under the key, the width beside the source word at the end, so a path (cut at
          its start) or a list keeps more of itself than in an end value; the source is a short word at the end. */}
      {shown.map(([k, val, src]) => <ListRow key={k} name={k} nameMono detail={val} detailMono detailPath={val.startsWith("/")} end={<RowValue>{s(SOURCE[src])}</RowValue>} />)}
      {rows.length > FOLD && <ListRow icon={open ? "chevronUp" : "chevronDown"} name={open ? s("text_show_less") : s("text_show_all", rows.length)} />}
    </>
  );
}

const FILE_MARK = { read: ["success", "inspect_file_read"], missing: ["neutral", "inspect_file_missing"], refused: ["danger", "inspect_file_refused"] };
// The backend part. In the Android app the network setup sets ssh.backend to embedded, and nothing about a destination
// changes that choice: a destination refused by SSH config is refused later, while it is resolved, and shows as the
// destination's refusal (the band), not here. So the backend is always the built-in one, chosen because ssh.backend
// names it, and the resolver is the built-in one's.
// target: the check has a destination (file notes come only then). file: the state the record gives the file row:
// "read" (Loaded), "missing" (Missing), or [line, keyword] (Refused with that line and keyword).
// keysRefused: the host was refused before anything was read (over 100 keys). The record still has the settings, the
// backend the settings would choose and the resolver for reference, but no file rows.
// notes: the check's file notes, under the file row when it has a destination.
function Common({ open, target, file = "read", keysRefused, notes = FILE_NOTES }) {
  const refused = Array.isArray(file) ? file : null;
  const state = refused ? "refused" : file;
  return (
    <>
      <Settings open={open} />
      <GroupHeading label={s("inspect_backend_heading")} rule />
      <ListRow name={s(keysRefused ? "inspect_backend_shown" : "inspect_backend_chosen")} end={<RowValue mono>embedded</RowValue>} />
      <ListRow name={s("inspect_backend_reason")} />
      {/* The reason wraps under its row (P3 c, muted), so a long one reads in full in every language. */}
      <div style={{ padding: "0 var(--tasty-android-popup-padding-x) var(--tasty-space-sm)" }}>
        <Reason>{s("inspect_reason_configured")}</Reason>
      </div>
      <ListRow name={s("inspect_resolver")} end={<RowValue>{s(keysRefused ? "inspect_resolver_reference" : "inspect_resolver_builtin")}</RowValue>} />
      {!keysRefused && (
        <>
          <GroupHeading label={s("inspect_files_heading")} rule />
          <ListRow icon="file" name={CONFIG_FILE} namePath detail={refused && s("inspect_file_refused_line", ...refused)} detailTone={refused && "accent-danger-raised"}
            end={<Mark tone={FILE_MARK[state][0]}>{s(FILE_MARK[state][1])}</Mark>} />
          {target && notes.length > 0 && block(s("text_details"), notes)}
        </>
      )}
      <ListRow icon="terminal" name={s("inspect_exec")} detail={s("inspect_exec_sub")} chevron rule />
    </>
  );
}

// noConfig: the app's SSH folder has no config file yet. Nothing sets the destination's values, so HostName is the
// alias, Port the default, and User is not set: the check cannot decide yet. The file row is Missing, with no notes.
// targetNotes: the record's destination notes. The Notes group shows when there are any: under the hops, or right under
// the Destination group when there is no hop.
export function InspectPage({ bands = null, target = true, hop = true, open, noConfig, file, keysRefused, notes, targetNotes = hop ? TARGET_NOTES : [], children }) {
  return (
    <PageFrame title={s("inspect_title")} sub="win-dev">
      {bands}
      {children || (
        <>
          {target && <><GroupHeading label={s("inspect_target_heading")} />{values(noConfig ? [["HostName", "win-dev"], ["Port", "22"], ["User", null]] : TARGET)}</>}
          {target && hop && <><GroupHeading label={s("inspect_hop_heading", 1)} rule />{values(HOP)}</>}
          {target && targetNotes.length > 0 && <><GroupHeading label={s("inspect_notes_heading")} rule />{block(s("text_details"), targetNotes)}</>}
          <Common open={open} target={target && !noConfig} file={noConfig ? "missing" : file} keysRefused={keysRefused} notes={notes} />
        </>
      )}
    </PageFrame>
  );
}

export function RemoteInspectSection() {
  return (
    <Section id="remote-inspect" title="Settings check">
      <div>
        <Spec id="remote-inspect-page" title="Settings check" when={COPY.remoteInspectWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="With a destination: one ProxyJump hop"><Phone><InspectPage /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><InspectPage /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="inspect-reading" label="Reading"><Phone><InspectPage><ProgressBlock title={s("inspect_reading")} /></InspectPage></Phone></View>
            <View name="inspect-lines-open" label="SSH settings shown in full"><Phone><InspectPage open hop={false} /></Phone></View>
            <View name="inspect-refused" label="Destination refused">
              <Phone><InspectPage hop={false} bands={<Band tone="error" text={s("inspect_refused_band")} detail={<RemoteText label={s("text_details")} lines={REFUSED_JUMP} />} />} /></Phone>
            </View>
            <View name="inspect-refused-keyword" label="Destination refused for an unknown keyword in the config: the file row Refused at that line">
              <Phone><InspectPage hop={false} file={[12, "identitesonly"]} notes={[...FILE_NOTES, "config line 12: identitesonly is not an OpenSSH keyword, so the destination is refused."]} bands={<Band tone="error" text={s("inspect_refused_band")} detail={<RemoteText label={s("text_details")} lines={REFUSED_KEYWORD} />} />} /></Phone>
            </View>
            <View name="inspect-undecided" label="Not decided: no config file yet, so no user name; the file Missing">
              <Phone><InspectPage hop={false} noConfig bands={<Band tone="info" text={s("inspect_undecided_band")} detail={<RemoteText label={s("text_details")} lines={UNDECIDED} />} />} /></Phone>
            </View>
            <View name="inspect-undecided-match" label="Not decided: a Match exec condition cannot be evaluated; the reason from the record, and the record's match note under Destination">
              <Phone><InspectPage hop={false} targetNotes={MATCH_NOTES} bands={<Band tone="info" text={s("inspect_undecided_generic")} detail={<RemoteText label={s("text_details")} lines={UNDECIDED_MATCH} />} />} /></Phone>
            </View>
            <View name="inspect-untargeted" label="No destination: the host did not register, its key retired is missing">
              <Phone><InspectPage target={false} bands={<Band tone="warning" title={s("inspect_untargeted_band")} text={s("fail_key_missing", "retired")} />} /></Phone>
            </View>
            <View name="inspect-stopped" label="No destination: registering the host stopped, here cancelled. Not a failure, so an info band, and Try again">
              <Phone><InspectPage target={false} bands={<Band tone="info" title={s("inspect_stopped_band")} text={s("conn_cancelled")} actions={<FrameButton label={s("btn_try_again")} />} />} /></Phone>
            </View>
            <View name="inspect-refused-keys" label="Over 100 keys: refused before reading">
              <Phone><InspectPage target={false} keysRefused bands={<Band tone="error" title={s("inspect_refused_keys_title")} text={s("inspect_refused_keys_body")} detail={<RemoteText label={s("text_details")} lines={REFUSED_KEYS} />} />} /></Phone>
            </View>
            <View name="inspect-unknown" label="Alias not registered">
              <Phone><InspectPage><Replace tone="error" title={s("inspect_unknown_title")} body={s("fail_target")} actions={<FrameButton block primary label={s("btn_try_again")} />} /></InspectPage></Phone>
            </View>
            <View name="inspect-failed" label="Check failed">
              <Phone><InspectPage><Replace tone="error" title={s("inspect_failed_title")} body={s("fail_io")} detail={<RemoteText label={s("text_details")} lines={["open ssh/config: Permission denied (os error 13)"]} />}
                actions={<FrameButton block primary label={s("btn_try_again")} />} /></InspectPage></Phone>
            </View>
            <View name="inspect-exec" label="Check a command">
              <OverPage title={s("inspect_exec")} keyboard={KEYBOARD} page={<InspectPage hop={false} />} actions={<ConfirmActions ok={s("inspect_exec_ok")} />}>
                <PopupField value="git -C ~/work/tasty status --porcelain=v2" caret="end" placeholder={s("inspect_exec_hint")} />
              </OverPage>
            </View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Title row", `Back, ${s("inspect_title")}, the alias on the second line`],
              ["Destination", "HostName, Port, User as resolved, keyword in mono, value at the end in mono. One group per ProxyJump hop after it. A value SSH config does not set shows Not set"],
              ["SSH settings", `Tasty's own SSH settings, the same for every host and also shown with no destination: the key in mono, its value under it in mono (a path cut at its start), and at the end where the value comes from: ${s("inspect_source_default")}, ${s("inspect_source_configured")} or ${s("inspect_source_os")}. A setting with no value shows -. Eight rows, then Show all with the record's row count; open, every row (51 in the sample, the number of rows the check gives). Nothing from a host's SSH config is listed here: a host's values are in Destination, a refusal shows in the refusal band at the top (its origin, keyword and message under Details, no line quoted), and a file's state and notes are under Files read`],
              ["SSH settings on Android", `The app's network setup sets ssh.backend (embedded), ssh.overrides (GlobalKnownHostsFile=none), embedded.system_config_file (none), embedded.home and embedded.ssh_dir (the app's own folders): those rows are ${s("inspect_source_configured")}. It sets nothing else, so the rest are ${s("inspect_source_default")}. ${s("inspect_source_os")} comes only for embedded.local_user when the app's process has a nonempty USER value. With USER missing or empty, the row shows - and the default source. On the emulator at API 29 and API 37 the app's process has no USER, so the row there is - (${s("inspect_source_default")}), as the sample shows, and embedded.system_config_file is none (${s("inspect_source_configured")}). A real device was not checked; one whose process has a nonempty USER value would show that row as ${s("inspect_source_os")}, so the source stays in the design`],
              ["Backend", `The backend chosen, ${s("inspect_backend_chosen")} embedded; why, under the Why row and wrapping there; the resolver, ${s("inspect_resolver_builtin")}. The same with a destination, with none, and when SSH config refuses the destination: that refusal is part of the destination's record, so it shows in the refusal band at the top, never here. When the host is refused before anything is read (over 100 keys), no backend is chosen: ${s("inspect_backend_shown")} embedded with the same reason, and the resolver ${s("inspect_resolver_reference")}`],
              ["Backend on Android", "The Android app's network setup sets ssh.backend to embedded, and the app is built with that backend only. So the reason is always that ssh.backend names it, and there is no program row. Not in this app: ssh.backend auto (no system backend built), a system program found or not found, a build with no resolver"],
              ["Files read", `One row in the Android app: the top-level config in the app's SSH folder, its path cut at its start, and a mark for the state the record gives that row, as it is: Loaded as ${s("inspect_file_read")}, Missing as ${s("inspect_file_missing")}, Refused as ${s("inspect_file_refused")} with the line and keyword the record gives. Files it includes are not rows. The file record carries no mode, so no mode is shown`],
              ["Notes", `The destination's own notes (the record's notes that are not file notes) show whenever the record has any, in a Notes group labeled ${s("text_details")}: under the hops, or right under Destination when there is no hop, as with the match note a Match condition that cannot be evaluated comes with. The record's file_notes sit under the file row, labeled ${s("text_details")}, one line each in the record's order: the note's file and line, its keyword, and what its class and action say (an unknown keyword refused, an unknown keyword IgnoreUnknown names and so ignored, a keyword OpenSSH dropped). They come only with a destination`],
              ["Refusal band", `The record's refusal. The band's sentence follows its kind: undeterminable gives ${s("inspect_undecided_generic")} (info), and the reason is the message under Details; only an undeterminable refusal with neither keyword nor origin, which in v0.3.0 is the no user name case alone, gives ${s("inspect_undecided_band")}; the other kinds give ${s("inspect_refused_band")} (error), and over 100 keys its own title and text. Under it, labeled ${s("text_details")}, one line each: where (the origin: a file origin as the file name and line (the file name alone at line 0), another origin as the label the record gives, such as destination or target; none when the record has none), the keyword when the record has one, and the message as it is. The record has no field holding the text of a config line, so the band quotes no line`],
              ["Refused, not decided, no destination", "A band over the result; the rest of the result stays. Not decided is a normal result: its band explains and has no button. No destination drops the destination groups and says why the host did not register"],
              ["Registering stopped", `Registering the host can stop before it ends, which is not a failure. The page is the one with no destination; the band is info, ${s("inspect_stopped_band")}, then one line for why, then ${s("btn_try_again")}, since another try can end. Why: cancelled, ${s("conn_cancelled")}; the app went to the background, ${s("conn_background_title")}; the network changed, ${s("conn_network_changed_title")}; the network was lost, ${s("conn_no_network_title")}; the host or its registration changed meanwhile, ${s("inspect_stopped_changed")}; no passphrase came in the time the question waits, ${s("inspect_stopped_passphrase")}. A stop because the page was left shows nothing. The failure band above has no button, because the same try gives the same failure`],
              ["Refused before reading", `Over 100 keys: an error band over what the check still gives: the SSH settings, the backend the settings would choose and the resolver ${s("inspect_resolver_reference")}. No resolved destination (the record's destination part holds only the refusal, which is the band) and no file rows, since nothing was read`],
              ["Unknown alias, failure", "Replace for the whole page"],
              ["Check a command", "An input popup for the exact command. The result is a check for that command only"],
            ]} />
          <Prose k="remoteInspectNote" />
        </Spec>
      </div>
    </Section>
  );
}
