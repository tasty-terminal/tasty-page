// Explorer (S7) and the image viewer (S8): a remote folder read over SFTP, and one image from it. What a folder lists,
// which files open, the size limits and what each state lets the user do are the product's; this section draws them
// with the parts the other remote pages use, and adds no part of its own.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Band, FrameButton, Replace } from "../parts/feedback.jsx";
import { ListRow, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { TitleButton } from "../parts/page-frame.jsx";
import { ProgressBar, ProgressBlock } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { ConfirmActions, ConfirmBody, OverPage, PHONE, Phone, STDERR, Surface, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";
import { Bar } from "../parts/tab-bar.jsx";
import { Terminal } from "./tab-bar.jsx";
import { LANGS } from "./remote-languages.jsx";
import { sIn } from "../strings/remote.js";
import { SAMPLES } from "../strings/length-samples.js";

// Sample data. Names, paths, sizes and times are examples, not product values.
export const FOLDER = "/home/dev/work/tasty";
const DIR = "rwxr-xr-x";
const FILE = "rw-r--r--";
export const LONG_IMAGE = "screenshot-2026-11-30-terminal-split.png";
const SCREENSHOT = { kind: "file", name: LONG_IMAGE, view: "image", size: "12.4 MiB", time: "2026-11-30 13:57:04", mode: FILE };
export const API_REFERENCE = { kind: "file", name: "api-reference.md", view: "markdown", size: "3.2 MiB" };
export const HANDBOOK = { kind: "file", name: "handbook.md", view: "markdown", size: "9.6 MiB" };
export const PANORAMA = { kind: "file", name: "panorama-full.tiff", view: "image", size: "61.3 MiB" };
// kind: folder, file, link or other. view: the viewer a file opens in, when it has one. size, time and mode are what the
// server gave, for any kind; a file with no size is one the server gave no size for. to and target: what a link points at. broken, denied, failed, badName: why a row cannot be opened;
// failed is the key of the SFTP failure that stopped the link's target from being read.
export const ENTRIES = [
  { kind: "folder", name: ".git", size: "4.0 KiB", time: "2026-12-01 09:15:42", mode: DIR },
  { kind: "folder", name: "crates", size: "4.0 KiB", time: "2026-11-28 17:40:08", mode: DIR },
  { kind: "folder", name: "docs", time: "2026-11-21 11:03:51", mode: DIR },
  { kind: "other", name: "agent.sock", size: "0 B", time: "2026-12-01 08:59:30", mode: "rwxrwxr-x" },
  { kind: "link", name: "assets", to: "folder", target: "../shared/assets", size: "16 B", time: "2026-11-28 17:40:09", mode: "rwxrwxrwx" },
  { kind: "file", name: "Cargo.toml", size: "1.2 KiB", time: "2026-11-28 17:40:11", mode: FILE },
  { kind: "link", name: "latest.png", to: "file", view: "image", target: "shots/2026-11-30.png" },
  { kind: "file", name: "logo.svg", view: "svg", size: "3.1 KiB", time: "2026-10-02 16:20:33", mode: FILE },
  { kind: "link", name: "old-config", broken: true, target: "../etc/config.old" },
  { kind: "file", name: "README.md", view: "markdown", size: "8.4 KiB", time: "2026-11-30 14:02:17", mode: FILE },
  { kind: "file", name: "r\uFFFDsum\uFFFD.md", badName: true },
  SCREENSHOT,
  { kind: "file", name: "site.html", view: "html", size: "14.0 KiB", time: "2026-11-12 10:31:56", mode: FILE },
  { kind: "file", name: "trace.md", view: "markdown", time: "2026-12-01 09:14:27" },
];
const SIZE_ENTRIES = [...ENTRIES.slice(0, 3), API_REFERENCE, HANDBOOK, PANORAMA, SCREENSHOT];
// Every reason a row cannot be opened.
const CLOSED_ROWS = [
  { kind: "file", name: "r\uFFFDsum\uFFFD.md", badName: true },
  { kind: "folder", name: "\uFFFD\uFFFD\uFFFD-archive", badName: true },
  { kind: "link", name: "old-config", broken: true, target: "../etc/config.old" },
  { kind: "link", name: "secrets", denied: true },
  { kind: "link", name: "nightly", failed: "file_timeout" },
];
// What the server may leave out: a folder with nothing but its name, files with no size, a link still being read.
const BARE_ROWS = [
  { kind: "folder", name: "cache" },
  { kind: "file", name: "trace.md", view: "markdown", time: "2026-12-01 09:14:27" },
  { kind: "file", name: "dump.bin" },
  { kind: "link", name: "current" },
  { kind: "link", name: "run", to: "other", target: "/var/run/tasty" },
];

const KIND_ICON = { folder: "folder", link: "link", other: "file" };
const VIEW_ICON = { image: "image", svg: "image", markdown: "markdown", html: "html" };

// The detail line of an entry: for a link, first what it points at; for a special file, first that it is one. Then the
// size, the modified time and the permissions, for any kind, each only when the server gave it.
function entryDetail(e, t) {
  const head = e.kind === "link" ? (e.to ? t({ folder: "explorer_link_folder", file: "explorer_link_file", other: "explorer_link_other" }[e.to], e.target) : t("explorer_link_pending"))
    : e.kind === "other" ? t("explorer_kind_other") : null;
  return [head, e.size, e.time, e.mode].filter(Boolean).join(" · ");
}
// The mark (P9) after an entry's name: a name that was not UTF-8, a broken link, a link, a file with no size. One at most.
function entryMark(e, t, pressed) {
  const [tone, key] = e.badName ? ["warning", "explorer_mark_not_utf8"] : e.broken ? ["danger", "explorer_mark_broken"] : e.kind === "link" ? ["neutral", "explorer_mark_link"]
    : e.kind === "file" && !e.size ? ["neutral", "explorer_size_unknown"] : [];
  return key ? <Mark tone={tone} pressed={pressed}>{t(key)}</Mark> : null;
}
function entryReason(e, t) {
  if (e.badName) return t("explorer_name_not_utf8");
  if (e.broken) return t("explorer_link_broken", e.target);
  if (e.denied) return t("explorer_link_denied");
  if (e.failed) return t(e.failed, 10);
  return null;
}

// An entry row. A row that opens something ends in a chevron: a folder, a link to a folder, a file with a viewer. A
// file with no viewer has none and keeps its ink, so the list still reads; tapping it gives the band that says so.
export function EntryRow({ e, rule, pressed, t = s }) {
  const reason = entryReason(e, t);
  const opens = !reason && (e.kind === "folder" || (e.kind === "link" && e.to === "folder") || Boolean(e.view));
  return <ListRow icon={e.kind === "file" ? VIEW_ICON[e.view] || "file" : KIND_ICON[e.kind]} name={e.name} nameEnd={entryMark(e, t, pressed === e.name)} detail={entryDetail(e, t)}
    chevron={opens} disabled={Boolean(reason)} reason={reason} rule={rule} pressed={pressed === e.name} />;
}

// The name a path's tab takes: its last part, or the path itself at a root or before the first folder is known.
const tabOf = (path) => (path ? path.replace(/\/$/, "").split("/").pop() || path : "Explorer");

// An Explorer surface. focused: it has focus. git: the key of the reason the way to Git is off, or null. root: the folder is /, so Up is not
// available. off: there is no listing to act on (opening, closed), so Up and Reload are not available. busy: the
// folder is being read again under its listing. empty: the folder was read and holds nothing; this takes the entries'
// place under the Git row. children: what takes the whole listing's place, the Git row too.
export function ExplorerPage({ alias = "build-box", path = FOLDER, entries = ENTRIES, bands = null, git = null, root = false, off = false, busy = false, pressed, empty, focused, children, t = s }) {
  return (
    <Surface tab={tabOf(path)} alias={alias} path={path} focused={focused} pressed={pressed} busy={busy ? <ProgressBar /> : null}
      actions={<>
        <TitleButton icon="chevronUp" label={t("explorer_up")} disabled={root || off} pressed={pressed === "up"} />
        <TitleButton icon="refresh" label={t("explorer_reload")} disabled={off} pressed={pressed === "reload"} />
      </>}>
      {bands}
      {children || (
        <>
          <ListRow icon="gitBranch" name={t("explorer_open_git")} chevron={!git} disabled={Boolean(git)} reason={git && t(git)} pressed={pressed === "git"} />
          {empty || entries.map((e, i) => <EntryRow key={e.name} e={e} rule={i === 0} pressed={pressed} t={t} />)}
        </>
      )}
    </Surface>
  );
}

const one = (label, props) => <FrameButton block primary label={label} {...props} />;
const remote = (lines = STDERR) => <RemoteText label={s("text_from_remote")} lines={lines} />;
const details = (line) => <RemoteText label={s("text_details")} lines={[line]} />;

// The connection states of the request's table as Explorer shows them. [frame, label, kind, props, page props].
// kind: "progress" a ProgressBlock, "replace" a Replace, "band" a band over the listing. Under a progress block or a
// Replace there is no connection to act on, so Up and Reload are not available.
const CONNECTION = [
  ["explorer-opening", "Opening: before the first folder is known, the head has no path", "progress", { title: s("conn_opening", "build-box"), actions: <FrameButton block label={s("btn_cancel")} /> }, { path: null }],
  ["explorer-queued", "Waiting in line behind another screen", "progress",
    { title: s("conn_queued_title"), body: s("conn_queued_body", s("conn_owner_check"), "nas"), actions: <><FrameButton block label={s("btn_cancel")} /><FrameButton block label={s("btn_cancel_other")} /></> }, { path: null }],
  ["explorer-background", "Closed in the background: reopens once on return, no button", "replace", { tone: "info", title: s("conn_reopenable_title"), body: s("conn_background_body") }],
  ["explorer-background-back", "Back in front: the one reopen, drawn as Opening, then the same folder is read", "progress", { title: s("conn_opening", "build-box"), actions: <FrameButton block label={s("btn_cancel")} /> }],
  ["explorer-no-network-wait", "No network, waiting: the listing stays under a band", "band", { tone: "warning", title: s("conn_no_network_title"), text: s("conn_no_network_wait") }],
  ["explorer-no-network-closed", "No network, closed: Reconnect waits for a network", "replace", { tone: "warning", title: s("conn_no_network_title"), body: s("conn_no_network_closed"), actions: one(s("btn_reconnect"), { disabled: true }) }],
  ["explorer-network-back", "Network back: can reconnect", "replace", { tone: "info", title: s("conn_reopenable_title"), body: s("conn_network_back_body"), actions: one(s("btn_reconnect")) }],
  ["explorer-network-changed", "Network changed", "replace", { tone: "warning", title: s("conn_network_changed_title"), actions: one(s("btn_reconnect")) }],
  ["explorer-session-lost", "Session lost", "replace", { tone: "error", title: s("conn_session_lost_title"), actions: one(s("btn_reconnect")) }],
  ["explorer-maybe-lost", "May be lost: a hint over the listing, no button", "band", { tone: "warning", text: s("conn_maybe_lost_band") }],
  ["explorer-channel-failed", "Channel refused", "replace", { tone: "error", title: s("conn_channel_failed_title"), body: s("conn_channel_failed_body"), actions: one(s("btn_try_again")) }],
  ["explorer-no-signal", "App state signal missing", "replace", { tone: "error", title: s("conn_no_signal_title"), body: s("conn_no_signal_body"), actions: one(s("btn_try_again")) }, { path: null }],
  ["explorer-host-gone", "Host deleted while opening", "replace", { tone: "error", title: s("conn_profile_gone_title"), actions: one(s("btn_go_remote")) }, { path: null }],
  ["explorer-auth", "Authentication failed", "replace", { tone: "error", title: s("conn_auth_failed"), detail: remote(["dev@build.example.com: Permission denied (publickey)."]), actions: one(s("btn_try_again")) }, { path: null }],
  ["explorer-host-key-unknown", "New host key not accepted", "replace", { tone: "error", title: s("conn_host_key_unknown"), body: s("conn_host_key_unknown_body"), actions: one(s("btn_try_again")) }, { path: null }],
  ["explorer-host-key-rejected", "Host key rejected", "replace", { tone: "error", title: s("conn_host_key_rejected"), body: s("conn_host_key_rejected_body", s("conn_host_key_reason_changed")), detail: details("/data/ssh/known_hosts:12"), actions: one(s("btn_try_again")) }, { path: null }],
  ["explorer-user-missing", "No user name: goes on to the user name popup or the SSH config guidance popup, not drawn here", "replace", { tone: "error", title: s("conn_user_missing") }, { path: null }],
  ["explorer-config", "SSH config problem", "replace", { tone: "error", title: s("conn_config_problem"), detail: <RemoteText label={s("text_from_config")} lines={["/data/ssh/config line 14: Bad configuration option: identitesonly"]} />, actions: one(s("btn_try_again")) }, { path: null }],
  ["explorer-local-denied-ask", "Local network off, can ask", "replace", { tone: "error", title: s("conn_local_denied"), body: s("conn_local_denied_body"), actions: one(s("btn_ask_permission")) }, { path: null }],
  ["explorer-local-denied-settings", "Local network off, cannot ask again", "replace", { tone: "error", title: s("conn_local_denied"), body: s("conn_local_denied_body"), actions: one(s("btn_open_settings")) }, { path: null }],
  ["explorer-local-blocked-granted", "Blocked by Android, permission now given", "replace", { tone: "error", title: s("conn_local_blocked"), body: s("conn_local_blocked_body", "nas.local", "10.0.0.20"), actions: one(s("btn_try_again")) }, { path: null }],
  ["explorer-failed", "Could not connect", "replace", { tone: "error", title: s("conn_failed", "build-box"), detail: remote(), actions: one(s("btn_try_again")) }, { path: null }],
  ["explorer-app-error", "Internal error", "replace", { tone: "error", title: s("conn_app_error"), detail: details("russh: unexpected packet type 94 in state Kex"), actions: one(s("btn_try_again")) }, { path: null }],
];
// FileFailure as Explorer shows it. The first four come when SFTP opens; the rest when a folder is read. off: no
// connection is left, so Up and Reload are not available.
const FILE_FAILURES = [
  ["explorer-file-subsystem", "SFTP request refused: no reason is claimed", { title: s("file_subsystem"), body: s("file_subsystem_body") }, { path: null, off: true }],
  ["explorer-file-ended", "SSH ended before SFTP", { title: s("file_ended"), body: s("file_ended_body", "1"), detail: remote(["This account is not available."]) }, { path: null, off: true }],
  ["explorer-file-unknown-target", "Host not registered", { title: s("file_unknown_target") }, { path: null, off: true }],
  ["explorer-file-no-setup", "SSH not set up", { title: s("file_no_setup") }, { path: null, off: true }],
  ["explorer-file-permission", "Folder: permission denied. Up leads out", { title: s("file_permission_denied") }, { path: "/root" }],
  ["explorer-file-not-found", "Folder: not found, such as one deleted since it was listed", { title: s("file_not_found") }, { path: `${FOLDER}/target` }],
  ["explorer-file-lost", "SFTP connection lost: Reconnect reads this folder again", { title: s("file_lost"), actions: one(s("btn_reconnect")) }, { off: true }],
  ["explorer-file-timeout", "Folder: no answer in time", { title: s("file_timeout", 10), actions: one(s("btn_try_again")) }],
  ["explorer-file-other", "Folder: other, with a code", { title: s("file_other", "4"), detail: remote(["Failure"]) }],
  ["explorer-file-other-no-code", "Folder: other, no code: not called a disconnect", { title: s("file_other_no_code"), detail: details("unexpected end of stream"), actions: one(s("btn_reconnect")) }],
];

const connectionFrame = ([name, label, kind, props, page = {}]) => (
  <View key={name} name={name} label={label}>
    <Phone>
      {kind === "band"
        ? <ExplorerPage bands={<Band {...props} />} />
        : <ExplorerPage off {...page}>{kind === "progress" ? <ProgressBlock {...props} /> : <Replace {...props} />}</ExplorerPage>}
    </Phone>
  </View>
);

// A stand-in for the picture, which the gallery does not have. It marks the rectangle the image takes. checker: the
// image has transparent parts, so the checker shows through them and the stand-in covers only the opaque part.
const CHECKER = "repeating-conic-gradient(var(--tasty-bg-sidebar) 0 25%, var(--tasty-surface-raised) 0 50%) 0 0 / calc(2 * var(--tasty-space-sm)) calc(2 * var(--tasty-space-sm))";
export function Picture({ style, checker, label }) {
  const solid = { boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", background: "var(--tasty-bg-sidebar)",
    border: "var(--tasty-border-width) dashed var(--tasty-border-control)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };
  return checker
    ? <div style={{ flex: "none", display: "flex", alignItems: "center", justifyContent: "center", background: CHECKER, ...style }}><div style={{ ...solid, width: "50%", height: "50%" }}>{label}</div></div>
    : <div style={{ flex: "none", ...solid, ...style }}>{label}</div>;
}

// The image area: the surface's bed around the image, the image in its middle. zoom: null when fitted, or the percent.
// A zoomed image is larger than the area and is cut by it; two fingers move it. The zoomed rectangle is drawn 2.5 times
// the fitted width; its percent is worked out from that by the Zoom rule in the table.
function ImageArea({ zoom, picture }) {
  return (
    <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {zoom
        ? <Picture style={{ position: "absolute", left: "-70%", top: "var(--tasty-space-xl)", width: "250%", aspectRatio: "16 / 9" }} />
        : picture || <Picture style={{ width: "100%", aspectRatio: "16 / 9" }} label="The image, fitted: 1920 by 1080" />}
    </div>
  );
}

// An image viewer surface. zoom: null when fitted, or the percent. info: the row under the image, [dimensions, size];
// null while there is no image to describe. bands: over the image's place. children: what takes the image's place.
export function ImagePage({ name = LONG_IMAGE, zoom = null, info = [1920, 1080, SCREENSHOT.size], picture, pressed, bands = null, focused, children, t = s }) {
  const shown = !children;
  return (
    <Surface tab={name} alias="build-box" path={`${FOLDER}/${name}`} focused={focused} pressed={pressed}
      actions={<TitleButton icon="fit" label={t("image_fit")} disabled={!shown || !zoom} pressed={pressed === "fit"} />}
      bar={shown && info ? <ListRow rule name={[t("image_dimensions", info[0], info[1]), info[2]].filter(Boolean).join(" · ")} end={<RowValue>{zoom ? `${zoom}%` : t("image_zoom_fit")}</RowValue>} /> : null}>
      {bands}
      {children || <ImageArea zoom={zoom} picture={picture} />}
    </Surface>
  );
}

const receiving = (value, body, t = s) => <ProgressBlock title={t("recv_title")} value={value} body={body} actions={<FrameButton block label={t("btn_cancel")} />} />;

export const sizeBand = (kind, { name, size }, limit, t = s) => <Band tone="error" title={t("size_over_title")} text={t(`size_over_body_${kind}`, name, size, limit)} closable />;
export function SizeConfirm({ kind, file: { name, size }, limit, lang, t = s, page, okProps }) {
  return (
    <OverPage lang={lang} title={t("size_confirm_title")} page={page ?? <ExplorerPage entries={SIZE_ENTRIES} pressed={name} t={t} />}
      actions={<ConfirmActions cancel={t("btn_cancel")} ok={t("size_confirm_ok")} okProps={okProps} />}>
      <div style={{ overflowWrap: "anywhere" }}><ConfirmBody text={t(`size_confirm_body_${kind}`, name, size, limit)} /></div>
    </OverPage>
  );
}

// The length-sensitive spots of the two pages in one language: the title row with two actions, the Git row's reason,
// every word a row's second line can hold, the bands, a Replace with a button, both confirmations, the receiving
// block, the info row's end and the two longest failure bodies. The ja, ko and zh-Hans words are the length samples.
const tr = (lang) => (key, ...args) => sIn(SAMPLES, lang, key, ...args);
const WORD_ROWS = [ENTRIES[0], ENTRIES[3], ENTRIES[4], ENTRIES[6], HANDBOOK, ...BARE_ROWS.slice(1), ...CLOSED_ROWS.filter((e) => e.kind !== "folder")];
function FilePages({ lang }) {
  const t = tr(lang);
  return (
    <>
      <Phone lang={lang}>
        <ExplorerPage t={t} git="cross_target_differs" entries={WORD_ROWS}
          bands={<>
            <Band tone="info" text={t("explorer_unsupported_band", "Cargo.toml")} closable />
            {sizeBand("doc", HANDBOOK, "8.0 MiB", t)}
          </>} />
      </Phone>
      <Phone lang={lang}>
        <ExplorerPage t={t} off><Replace tone="warning" title={t("conn_no_network_title")} body={t("conn_no_network_closed")} actions={one(t("btn_reconnect"), { disabled: true })} /></ExplorerPage>
      </Phone>
      <Phone lang={lang}><ExplorerPage t={t} git="cross_path_style_unknown" empty={<Replace tone="empty" glyph="folder" title={t("explorer_empty_title")} />} /></Phone>
      <SizeConfirm lang={lang} t={t} kind="doc" file={API_REFERENCE} limit="1.0 MiB" />
      <SizeConfirm lang={lang} t={t} kind="image" file={SCREENSHOT} limit="10.0 MiB" />
      <Phone lang={lang}><ImagePage t={t} /></Phone>
      <Phone lang={lang}><ImagePage t={t}>{receiving(null, t("recv_amount_unknown", "3.2 MiB"), t)}</ImagePage></Phone>
      <Phone lang={lang}><ImagePage t={t}>{receiving(0.26, t("recv_amount_known", "3.2 MiB", SCREENSHOT.size), t)}</ImagePage></Phone>
      <Phone lang={lang}><ImagePage t={t}><Replace tone="error" title={t("image_too_big_title")} body={t("image_too_big_side", 12000, 3000, 8192)} /></ImagePage></Phone>
      <Phone lang={lang}><ImagePage t={t}><Replace tone="error" title={t("recv_over_title")} body={t("recv_over_body_image", "50.0 MiB")} /></ImagePage></Phone>
      <Phone lang={lang}><ImagePage t={t}><Replace tone="error" title={t("image_decode_failed_title")} body={t("image_decode_failed_body", "png")} /></ImagePage></Phone>
    </>
  );
}

export function RemoteFilesSection() {
  return (
    <Section id="remote-files" title="Explorer and image viewer">
      <div>
        <Spec id="remote-explorer" title="Explorer" when={COPY.remoteExplorerWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: a folder"><Phone><ExplorerPage /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><ExplorerPage /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="explorer-reading" label="Reading a folder: the head already shows where">
              <Phone><ExplorerPage path={`${FOLDER}/crates`}><ProgressBlock title={s("explorer_reading")} /></ExplorerPage></Phone>
            </View>
            <View name="explorer-up-pressed" label="Up pressed"><Phone><ExplorerPage pressed="up" /></Phone></View>
            <View name="explorer-git-pressed" label="Open this folder in Git pressed"><Phone><ExplorerPage pressed="git" /></Phone></View>
            <View name="explorer-row-pressed" label="The crates folder pressed"><Phone><ExplorerPage pressed="crates" /></Phone></View>
            <View name="explorer-rereading" label="Reading the folder again: the listing stays, the bar runs on the head"><Phone><ExplorerPage busy pressed="reload" entries={ENTRIES.slice(0, 6)} /></Phone></View>
            <View name="explorer-empty" label="Empty folder: the Git row stays above it">
              <Phone><ExplorerPage path={`${FOLDER}/docs/drafts`} empty={<Replace tone="empty" glyph="folder" title={s("explorer_empty_title")} />} /></Phone>
            </View>
            <View name="explorer-root" label="At /: Up is not available"><Phone><ExplorerPage path="/" root entries={["bin", "etc", "home", "srv", "usr", "var"].map((name) => ({ kind: "folder", name, mode: DIR }))} /></Phone></View>
            <View name="explorer-windows" label="A Windows OpenSSH path, shown as the server gives it"><Phone><ExplorerPage alias="win-dev" path="/C:/Users/dev/source/tasty" entries={ENTRIES.slice(1, 6)} /></Phone></View>
            <View name="explorer-rows-closed" label="Rows that cannot be opened, each with its reason"><Phone><ExplorerPage entries={CLOSED_ROWS} /></Phone></View>
            <View name="explorer-rows-bare" label="What the server left out: no time or permissions, no size, a link still being read"><Phone><ExplorerPage entries={BARE_ROWS} /></Phone></View>
            <View name="explorer-git-path-style" label="Git off: the path style is not known"><Phone><ExplorerPage git="cross_path_style_unknown" entries={ENTRIES.slice(0, 4)} /></Phone></View>
            <View name="explorer-git-target" label="Git off: SFTP and Git would reach different destinations"><Phone><ExplorerPage git="cross_target_differs" entries={ENTRIES.slice(0, 4)} /></Phone></View>
            <View name="explorer-git-unchecked" label="Git off: not checked yet"><Phone><ExplorerPage git="cross_not_checked" entries={ENTRIES.slice(0, 4)} /></Phone></View>
            <View name="explorer-git-shell" label="Git off: the host's shell is not known"><Phone><ExplorerPage git="cross_shell_unknown" entries={ENTRIES.slice(0, 4)} /></Phone></View>
            <View name="explorer-git-none" label="Git off: Git was not found on this host"><Phone><ExplorerPage git="cross_no_git" entries={ENTRIES.slice(0, 4)} /></Phone></View>
            <View name="explorer-unsupported" label="A file with no viewer was tapped">
              <Phone><ExplorerPage bands={<Band tone="info" text={s("explorer_unsupported_band", "Cargo.toml")} closable />} entries={ENTRIES.slice(0, 8)} /></Phone>
            </View>
            <View name="explorer-over-limit-doc" label="A document over the limit: not opened"><Phone><ExplorerPage bands={sizeBand("doc", HANDBOOK, "8.0 MiB")} entries={SIZE_ENTRIES} /></Phone></View>
            <View name="explorer-over-limit-image" label="An image over the limit: not opened"><Phone><ExplorerPage bands={sizeBand("image", PANORAMA, "50.0 MiB")} entries={SIZE_ENTRIES} /></Phone></View>
          </Views>
          <Views>
            <View name="explorer-size-confirm-doc" label="A document over 1.0 MiB: asked first"><SizeConfirm kind="doc" file={API_REFERENCE} limit="1.0 MiB" /></View>
            <View name="explorer-size-confirm-image" label="An image over 10.0 MiB: asked first, a long name wraps"><SizeConfirm kind="image" file={SCREENSHOT} limit="10.0 MiB" /></View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Head", `The surface head, as the Remote surfaces section draws it: the host's alias, and under it the folder's path in mono, cut at its start so the folder's own name stays. The tab has that name too. No back button. Two actions: ${s("explorer_up")} (chevronUp), not available at /, and ${s("explorer_reload")} (refresh). No More`],
              ["Path", "As SFTP gives it: / between parts, a leading / for an absolute path, /C:/... from a Windows OpenSSH server. The page does not guess the remote system from it and does not rewrite it. No breadcrumb: the one line holds the path and Up walks it"],
              ["Up and Back", "Decided 2026-12-15, in place of C14: Up goes to the parent folder, also above the folder Explorer opened with, and is the only way out of a folder. The system back does not go through the folders shown before: it opens the Tasty menu, as over any surface. Explorer closes as a terminal does, from the tab menu or the Tasty menu"],
              [s("explorer_open_git"), "The first row of every folder that was read, an empty one too, above the entries. On only when the shell is settled, Git is there, the path style is settled, and SFTP and Git reach the same destination, the final host and every hop on the way. When the way to Git is off it stays in place and its second line says why, one reason per condition, in the words the Git page uses for its worktrees: the shell is not known, Git was not found, the path style is not known, SFTP and Git reach different destinations, or not checked yet while the Git side has not been detected. A folder that could not be read has no listing, so no Git row either"],
              ["Entry row", "One row unit. A glyph for the kind, the name in the UI face cut at its end, and a second line. A row that opens something ends in a chevron: a folder, a link to a folder, a file with a viewer"],
              ["Mark", `One mark (P9) on the name line, after the name; the name gives way to it, so the second line keeps the row's whole width. ${s("explorer_mark_link")} (neutral) on a link, ${s("explorer_mark_broken")} (danger) on a link whose target is gone, ${s("explorer_mark_not_utf8")} (warning) on a name that was not UTF-8, ${s("explorer_size_unknown")} (neutral) on a file the server gave no size for. A row that cannot be opened keeps its mark at full ink; its name and glyph are disabled`],
              ["Kind glyph", "folder for a folder, link for a link, image for an image file and an SVG, markdown, html, and file for a file with no viewer and for a special file"],
              ["Second line of a file or folder", `Size, modified time, permissions, joined with a middle dot, each only when the server gave it, for every kind: a folder or a special file shows its size too when the server gave one. A file the server gave no size for has the ${s("explorer_size_unknown")} mark instead. A special file starts with ${s("explorer_kind_other")}`],
              ["Second line of a link", `${s("explorer_link_folder", "the target")}, ${s("explorer_link_file", "the target")} or ${s("explorer_link_other", "the target")}. ${s("explorer_link_pending")} while the target is still being read. After it, the link's own size, modified time and permissions when the server gave them, as for a file: ${s("explorer_link_folder", "../shared/assets")} · 16 B · 2026-11-28 17:40:09 · rwxrwxrwx. The line is cut at its end, so a long target pushes the values out first`],
              ["Rows that cannot be opened", `Shown in place with the reason on the second line: a name that was not UTF-8 on the remote (it has U+FFFD in it), ${s("explorer_link_broken", "the target")}, ${s("explorer_link_denied")}, and for any other failure reading a link's target, the SFTP failure's own words, such as ${s("file_timeout", 10)}. The reason replaces the second line, hiding the server values`],
              ["A file with no viewer", "Not a row that cannot be opened: it keeps its ink and its second line, and has no chevron. A tap opens nothing and shows an info band that names the file and what Tasty opens. The band can be closed"],
              ["Size before opening", `Over the size that asks (documents 1.0 MiB, images 10.0 MiB) and within the limit: a confirmation over the listing with the name, the size and the size that asks, ${s("btn_cancel")} and ${s("size_confirm_ok")}. Over the limit (documents 8.0 MiB, images 50.0 MiB): nothing opens and an error band gives the name, the size and the limit. No size from the server: no confirmation; the viewer opens and counts what it receives`],
              ["Receiving", "The viewer opens at once in a tab of its own and shows the receiving block in place of its content, so Explorer itself has no receiving state. The image viewer spec below draws it"],
              ["Reading", `A folder being opened: ${s("explorer_reading")} in place of the listing, the head already showing its path. The same folder read again by Reload: the listing stays and the bar runs on the head's bottom edge`],
              ["Empty folder", `${s("explorer_empty_title")} in place of the entries, under the Git row, with a folder glyph and no button`],
            ]} />
          <SpecTable head={["Value", "Form"]}
            rows={[
              ["Size", "Binary units, as the limits are counted: B below 1024, then KiB, MiB, GiB. One decimal below 100 (8.4 KiB, 12.4 MiB), none from 100 (203 MiB) and for B. A point for the decimal in every language"],
              ["Modified time", "Absolute, in the device's time zone, to the second, as the server gives it: 2026-11-30 14:02:17. The same form in every language. Not relative: a listing can stay on screen for a long time"],
              ["Permissions", "The nine characters ls -l prints after the kind: rwxr-xr-x, with s, S, t and T where they apply. The kind is the glyph, so its character is left out. No numeric form"],
              ["Link target", "The path the link holds, as it is, relative or absolute. Cut at the end of the line"],
              ["Names", "A name is cut at its end. The row's second line and the viewer's head show more of a long one, and its tab shows the start"],
            ]} />
          <Prose k="remoteExplorerNote" />
        </Spec>

        <Spec id="remote-explorer-states" title="Explorer: connection and SFTP states" when={COPY.remoteExplorerStatesWhen}>
          <Views>
            {CONNECTION.map(connectionFrame)}
            <View name="explorer-cancelled" label="Cancelled while opening: Explorer's tab closes and the workspace shows, here its terminal, with no band">
              <Phone><Bar pane={PHONE} tabs={["Terminal 1"]} logo /><Terminal focused lines={6} style={{ flex: 1 }} /></Phone>
            </View>
          </Views>
          <Views>
            {FILE_FAILURES.map(([name, label, props, page = {}]) => (
              <View key={name} name={name} label={label}><Phone><ExplorerPage {...page}><Replace tone="error" {...props} /></ExplorerPage></Phone></View>
            ))}
          </Views>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Form", "Explorer holds one SFTP connection. A state that leaves no listing to show takes the listing's place, as a progress block or a Replace, with the button where the listing was. A state under which the listing is still good is a band over it: waiting for a network, and the hint that the connection may be lost. When there is no listing yet, while opening or reading a folder, waiting for a network is a band over the progress block, which stays"],
              ["Words and buttons", "The connection table's and the SFTP table's, as the host page shows them in bands: the same strings, the same button for each state. For local network refusal or an Android block, current permission determines the one button shown. Ask for permission when possible, Open settings when the app cannot ask again, or Try again if permission is now granted"],
              ["Head", "The alias always. The path once a folder is known; before the first folder is read there is none. Up and Reload are not available while there is no connection to act on, and stay in place. Both work if the connection survives a folder error (permission denied, missing folder, timeout or another error with a code). At / only Up is disabled"],
              ["Cancelled", "Cancel while opening, waiting in line, or reopening on return closes the surface, and its tab when nothing else is in it. The workspace shows with no band. From a document folder link the document tab shows again (doc-link-folder-cancelled)"],
              ["Closed in the background", "No button: back in front, Explorer reopens once, drawn as Opening, and reads the folder it was showing"],
              ["Reconnect", "Opens SFTP again and reads the folder the head shows"],
              ["A folder that cannot be read", "The SFTP failure's words in place of the listing. Permission denied, not found and a failure with a code have no button: Up leads out, Reload reads again. No answer in time gives Try again; a lost connection and a failure with no code give Reconnect"],
              ["Text sent by the remote", "Under the words, in its labeled box, as on the host page"],
            ]} />
          <Prose k="remoteExplorerStatesNote" />
        </Spec>

        <Spec id="remote-image" title="Image viewer" when={COPY.remoteImageWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: fitted"><Phone><ImagePage /></Phone></Cluster>
            <Cluster label="Phone: zoomed with two fingers, Fit comes on"><Phone><ImagePage zoom={47} /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><ImagePage /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="image-transparent" label="An image with transparent parts: the checker shows through them">
              <Phone><ImagePage name="logo.png" info={[512, 512, "48.3 KiB"]} picture={<Picture checker style={{ width: "100%", aspectRatio: "1 / 1" }} label="The opaque part" />} /></Phone>
            </View>
            <View name="image-small" label="A small image is not enlarged: fitted is 100%">
              <Phone><ImagePage name="favicon.ico" info={[64, 64, "1.4 KiB"]} picture={<Picture style={{ width: "calc(4 * var(--tasty-space-lg))", aspectRatio: "1 / 1" }} />} /></Phone>
            </View>
            <View name="image-no-size" label="The server gave no size: the info row has the dimensions alone"><Phone><ImagePage name="latest.png" info={[1920, 1080, null]} /></Phone></View>
            <View name="image-fit-pressed" label="Fit to screen pressed"><Phone><ImagePage zoom={47} pressed="fit" /></Phone></View>
            <View name="image-receiving" label="Receiving, size known: the share and the amount"><Phone><ImagePage>{receiving(0.26, s("recv_amount_known", "3.2 MiB", SCREENSHOT.size))}</ImagePage></Phone></View>
            <View name="image-receiving-unknown" label="Receiving, size unknown: the amount alone"><Phone><ImagePage name="latest.png">{receiving(null, s("recv_amount_unknown", "3.2 MiB"))}</ImagePage></Phone></View>
            <View name="image-over-limit" label="Stopped while receiving: past the limit">
              <Phone><ImagePage name="latest.png"><Replace tone="error" title={s("recv_over_title")} body={s("recv_over_body_image", "50.0 MiB")} /></ImagePage></Phone>
            </View>
            <View name="image-too-big-side" label="Too large to show: one side over the limit">
              <Phone><ImagePage name="strip.png"><Replace tone="error" title={s("image_too_big_title")} body={s("image_too_big_side", 12000, 3000, 8192)} /></ImagePage></Phone>
            </View>
            <View name="image-too-big-pixels" label="Too large to show: each side within the limit, the total over it">
              <Phone><ImagePage name="scan.tiff"><Replace tone="error" title={s("image_too_big_title")} body={s("image_too_big_pixels", 8000, 6000, 40)} /></ImagePage></Phone>
            </View>
            <View name="image-decode-failed" label="The content is damaged or is not what the extension says">
              <Phone><ImagePage name="broken.png"><Replace tone="error" title={s("image_decode_failed_title")} body={s("image_decode_failed_body", "png")} /></ImagePage></Phone>
            </View>
          </Views>
          <Views>
            <View name="image-sftp-lost" label="SFTP connection lost while receiving: Reconnect receives again"><Phone><ImagePage><Replace tone="error" title={s("file_lost")} actions={one(s("btn_reconnect"))} /></ImagePage></Phone></View>
            <View name="image-sftp-timeout" label="No answer in time"><Phone><ImagePage><Replace tone="error" title={s("file_timeout", 10)} actions={one(s("btn_try_again"))} /></ImagePage></Phone></View>
            <View name="image-sftp-not-found" label="The file is gone since it was listed"><Phone><ImagePage><Replace tone="error" title={s("file_not_found")} /></ImagePage></Phone></View>
            <View name="image-sftp-other" label="SFTP other, with a code"><Phone><ImagePage><Replace tone="error" title={s("file_other", "4")} detail={remote(["Failure"])} /></ImagePage></Phone></View>
            <View name="image-receiving-no-network" label="No network, waiting, while receiving: the receiving block stays under a band">
              <Phone><ImagePage bands={<Band tone="warning" title={s("conn_no_network_title")} text={s("conn_no_network_wait")} />}>{receiving(0.26, s("recv_amount_known", "3.2 MiB", SCREENSHOT.size))}</ImagePage></Phone>
            </View>
            <View name="image-conn-queued" label="Reconnecting, in line behind another screen">
              <Phone><ImagePage><ProgressBlock title={s("conn_queued_title")} body={s("conn_queued_body", s("conn_owner_git"), "build-box")}
                actions={<><FrameButton block label={s("btn_cancel")} /><FrameButton block label={s("btn_cancel_other")} /></>} /></ImagePage></Phone>
            </View>
            <View name="image-conn-background" label="Closed in the background while receiving: reopens once on return and receives again">
              <Phone><ImagePage><Replace tone="info" title={s("conn_reopenable_title")} body={s("conn_background_body")} /></ImagePage></Phone>
            </View>
            <View name="image-conn-session-lost" label="Session lost while receiving"><Phone><ImagePage><Replace tone="error" title={s("conn_session_lost_title")} actions={one(s("btn_reconnect"))} /></ImagePage></Phone></View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Head", `The surface head: the host's alias, and under it the file's whole path in mono cut at its start, so the name stays. The tab has the name, cut at its end, so the two show both ends of a long one. No back button. One action: ${s("image_fit")} (fit), not available while the image is already fitted and while there is no image`],
              ["Image area", "Everything between the head and the info row. The image sits in its middle on the surface's bed, which shows focus. No frame, no shadow, nothing drawn over the image"],
              ["Transparent parts", "A checker of two canon grounds, bg-sidebar and surface-raised, in squares of space-sm, under the image's own rectangle only. The area around the image stays the bed"],
              ["Fitted", "How the image opens: the whole image in the area, its proportions kept. An image smaller than the area is shown at 100% and is not enlarged"],
              ["Zoom", `Two fingers zoom and move the image, from fitted up to 800%. 100% is one image pixel on one screen pixel. The image is cut by the area's edges. ${s("image_fit")} goes back to fitted. The percent is the image's width on screen in screen pixels over its width in image pixels, rounded; the frames draw one dp as one screen pixel, so on the 360 dp phone the fitted 1920 px image is 360 px wide (19%) and the zoomed frame, 2.5 times that at 900 px, is 47%`],
              ["Info row", `One row unit under the image, over a rule, on bg-panel with or without focus: the dimensions and the file's size, and at the end ${s("image_zoom_fit")} or the zoom percent. Not a target. The size is left out when the server gave none. No row while there is no image`],
              ["Receiving", `In place of the image: ${s("recv_title")}, the bar, the amount, and ${s("btn_cancel")}, which closes the surface. Size known: the bar fills by the share and the line says ${s("recv_amount_known", "3.2 MiB", SCREENSHOT.size)}. Size unknown: the bar runs without a share and the line says ${s("recv_amount_unknown", "3.2 MiB")}`],
              ["The size confirmation", "Asked on Explorer, before the viewer opens, so Cancel leaves the listing as it was. The Explorer spec draws it"],
              ["Failures", `In place of the image, each its own words. Past the limit while receiving: ${s("recv_over_title")}, with the limit. More pixels than Tasty shows: ${s("image_too_big_title")}, with the dimensions and the limit that was passed, one side or the total. Content that is damaged or does not match the extension: ${s("image_decode_failed_title")}. None of these has a button: trying again gives the same result. The surface stays until the user closes it. A file with no viewer never opens here`],
              ["SFTP and connection states", "While receiving, the same words and buttons as Explorer. A state that stops the transfer takes the receiving block's place, as a progress block or a Replace. While waiting for a network, the receiving block keeps its last progress and its Cancel, and the band that says Tasty is waiting for a network sits over it. The hint that the connection may be lost takes the same form: the block stays, the hint band over it. When the wait ends and the connection closes for no network, the No network, closed row below takes over and replaces the block. Reconnect and Try again receive the file again. Once the image is on screen it stays: a connection lost after that changes nothing here, and Explorer, in its own tab, shows its own state"],
            ]} />
          <SpecTable head={["State while receiving", "Frame", "Words", "Buttons"]} mono={[1, 2]}
            rows={[
              ["Opening, another connection in front", "image-conn-queued (Explorer: explorer-opening, explorer-queued)", "conn_opening, conn_queued_title, conn_queued_body", "Cancel; Cancel other when in line"],
              ["Closed in the background, back in front", "image-conn-background (Explorer: explorer-background, explorer-background-back)", "conn_reopenable_title, conn_background_body", "None"],
              ["No network, waiting", "image-receiving-no-network: a band over the receiving block, which keeps its last progress (Explorer: explorer-no-network-wait)", "conn_no_network_title, conn_no_network_wait", "None on the band; the block keeps Cancel"],
              ["May be lost (hint)", "As image-receiving-no-network: the hint band over the receiving block, which stays (Explorer: explorer-maybe-lost)", "conn_maybe_lost_band", "None on the band; the block keeps Cancel"],
              ["No network, closed", "As explorer-no-network-closed, in place of the receiving block", "conn_no_network_title, conn_no_network_closed", "Reconnect, not available until a network is back"],
              ["Network back, network changed", "As explorer-network-back, explorer-network-changed", "conn_reopenable_title, conn_network_back_body, conn_network_changed_title", "Reconnect, available"],
              ["Host deleted", "As explorer-host-gone", "conn_profile_gone_title", "Go to Remote"],
              ["Cancelled", "Cancel, while receiving or while reopening, closes the surface, and its tab when nothing else is in it. No band", "None", "None: the surface is closed"],
              ["Session lost, SFTP connection lost", "image-conn-session-lost, image-sftp-lost", "conn_session_lost_title, file_lost", "Reconnect"],
              ["Channel refused, app state signal missing, the SSH causes", "As the Explorer frames of the same names", "conn_channel_failed_*, conn_no_signal_*, conn_auth_failed and the rest", "As Explorer"],
              ["SFTP: permission denied, not found, other with a code", "image-sftp-not-found, image-sftp-other", "file_permission_denied, file_not_found, file_other", "None"],
              ["SFTP: no answer in time", "image-sftp-timeout", "file_timeout", "Try again"],
              ["SFTP: other, no code", "As explorer-file-other-no-code", "file_other_no_code", "Reconnect"],
            ]} />
          <Prose k="remoteImageNote" />
        </Spec>

        {LANGS.map(([lang, name]) => (
          <Spec key={lang} id={`remote-files-${lang}`} title={`Explorer and image viewer words: ${name}`} when={lang === "en" ? COPY.remoteFilesLanguagesWhen : undefined}>
            <Stage eager variant="column"><Cluster label={`${name}: listing, bands, confirmations, receiving, failures`}><div data-files-lang={lang} style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><FilePages lang={lang} /></div></Cluster></Stage>
          </Spec>
        ))}
        <Spec id="remote-files-languages-rules" title="Explorer and image viewer: long words">
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Head with two actions", "The alias is one line cut at its end; the path under it is cut at its start. The buttons keep their place"],
              ["Git row and its reason", "One line each, cut at the end, as every list row"],
              ["Second line of an entry", "One line, cut at the end. The values in it (size, time, permissions, link target) are the same in every language, so only the words differ: Special file, the link words"],
              ["Mark after a name", "One or two words, kept whole. The name before it is cut first"],
              ["Reason of a row that cannot be opened", "One line, cut at the end. A translation keeps it about as long as the English so it reads whole on a phone"],
              ["Bands", "Words wrap; the close button keeps its place"],
              ["Replace and receiving block", "Title and body wrap, centred. Buttons are full width, words wrap inside"],
              ["Size confirmation", "The input popup's row, unchanged: Cancel and Open. The words wrap, and a long file name breaks anywhere"],
              ["Info row", "The dimensions and size are values. The word at the end, Fit, keeps its whole width; the line before it gives way"],
              ["Samples", "ja, ko and zh-Hans drafts written by Codex from the English with the desktop catalog's terms and the zh-Hans glossary. Not reviewed translations"],
            ]} />
          <Prose k="remoteFilesLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
