// Git (S10): one host's Git at one remote path, read only. What Git is asked, which views exist, when a view or the way
// to Explorer is off and what each state lets the user do are the product's; this section draws them with the parts the
// other remote pages use, and adds the two parts only this page needs: the view switch (P7) and diff lines (P8).
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { DIFF_TOKENS, DiffLines } from "../parts/diff.jsx";
import { Band, FrameButton, Reason, Replace } from "../parts/feedback.jsx";
import { ListRow, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { ProgressBar, ProgressBlock } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { VIEW_SWITCH_TOKENS, ViewSwitch } from "../parts/view-switch.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable, TokenValue } from "./kit.jsx";
import { PHONE, Phone as Window, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";
import { ENTRIES, ExplorerPage } from "./remote-files.jsx";
import { InspectPage } from "./remote-inspect.jsx";
import { LANGS } from "./remote-languages.jsx";
import { sIn } from "../strings/remote.js";
import { SAMPLES } from "../strings/length-samples.js";

// Git is a popup (decided 2026-12-15): every frame is the window with the page in the popup's panel, over the Explorer
// surface it was opened from, which has lost focus to it.
const UNDER = <ExplorerPage focused={false} entries={ENTRIES.slice(0, 2)} />;
const Phone = (props) => <Window popup={UNDER} label="Git" {...props} />;

// Sample data. Paths, names, commits and versions are examples, not product values.
const REPO = "/home/dev/work/tasty";
const HEAD = { shell: "posix", set: false, version: "2.43.0" };
// One version per case, so a frame's head and every version in its words agree. 2.15 is the least Tasty runs; under
// 2.36 Status may be incomplete and worktrees are read without -z. The worktree list gives the locked and prunable
// lines from 2.31, so OLD (2.31 or later, under 2.36) draws those marks without -z. From 2.15 no version makes the
// worktree list fail: the one way left is an option error that stays after the list is read again without -z, so the
// frames of that case show an ordinary version, HEAD's.
const TOO_OLD = { ...HEAD, version: "2.11.0" };
const OLD = { ...HEAD, version: "2.34.1" };
// A shell no measure has covered yet, detected as POSIX, such as the one on a NAS. In the measures no view is off for
// any detected kind (posix, powershell, cmd), so a view the shell cannot carry is only the place kept for when the
// shell table comes to turn a view off; its frames, the state frame and the language frames, all draw this host.
const UNMEASURED = { shell: "posix", set: false, version: "2.39.2" };
const SHELL_OFF = { head: UNMEASURED, alias: "nas", path: "/volume1/work/tasty", off: { worktrees: true } };
const shellOffReason = (t) => <Reason>{t("git_off_view_shell", t("git_view_worktrees"), UNMEASURED.shell)}</Reason>;
// st: the change's mark; stage: staged, unstaged or both; from: a rename's old path.
const STATUS = [
  { path: "crates/tasty-net/src/sftp.rs", st: "modified", stage: "staged" },
  { path: "src/main.rs", st: "modified", stage: "unstaged" },
  { path: "README.md", st: "modified", stage: "both" },
  { path: "docs/guide/remote-files.md", st: "added", stage: "staged" },
  { path: "src/ssh/connect.rs", st: "renamed", stage: "staged", from: "src/ssh/open.rs" },
  { path: "scripts/old-build.sh", st: "deleted", stage: "unstaged" },
  { path: "Cargo.lock", st: "conflict" },
  { path: "notes/remote-todo.txt", st: "untracked" },
];
const ST_MARK = { modified: ["neutral", "git_st_modified"], added: ["success", "git_st_added"], deleted: ["danger", "git_st_deleted"], renamed: ["neutral", "git_st_renamed"],
  copied: ["neutral", "git_st_copied"], type: ["neutral", "git_st_type"], untracked: ["neutral", "git_st_untracked"], conflict: ["warning", "git_st_conflict"] };
const STAGE = { staged: "git_st_staged", unstaged: "git_st_unstaged", both: "git_st_both" };
// refs: the decorations Git gives, as it gives them.
const LOG = [
  { oid: "1a2b3c4", summary: "Read the remote folder over SFTP", author: "Ana Kim", time: "2026-12-01 09:15:42", refs: ["HEAD -> main", "origin/main", "tag: v0.4.0"] },
  { oid: "9f8e7d6", summary: "Keep a file row's reason to one line", author: "Ana Kim", time: "2026-11-30 17:02:11", refs: [] },
  { oid: "5c4d3e2", summary: "Show the image viewer's zoom from the screen's pixels", author: "Jun Park", time: "2026-11-30 11:48:20", refs: ["origin/feature/image-zoom"] },
  { oid: "0b1c2d3", summary: "Add the Explorer page", author: "Jun Park", time: "2026-11-29 16:20:05", refs: [] },
  { oid: "e4f5a6b", summary: "Merge branch 'feature/ssh-config'", author: "Mei Chen", time: "2026-11-28 10:03:57", refs: ["tag: v0.3.0"] },
  { oid: "7d8e9f0", summary: "Open one SSH connection at a time", author: "Mei Chen", time: "2026-11-27 18:31:44", refs: [] },
];
// branch, detached (a short commit id) or bare. valid: what the app's own SFTP stat of the path gave, which runs only
// where the way to Explorer is open: a folder (true), not found (false), there but not a folder ("notFolder"), permission
// denied ("denied"), or not checked (null), which is also what a stat that timed out or lost its connection leaves. A locked worktree is never prunable:
// the lock keeps Git from pruning it, so a locked worktree whose path is gone is only locked and missing.
const WORKTREES = [
  { path: REPO, branch: "main", main: true, valid: true },
  { path: "/home/dev/work/tasty-image-zoom", branch: "feature/image-zoom", valid: true },
  { path: "/home/dev/work/tasty-release", detached: "e4f5a6b", valid: true },
  { path: "/media/usb/tasty-ssh", branch: "feature/ssh-config", locked: "on a USB drive", valid: false },
  { path: "/home/dev/work/tasty-old-ui", branch: "feature/old-ui", prunable: true, valid: false },
  { path: "/home/dev/work/tasty-r\uFFFDsum\uFFFD", branch: "docs/resume", badName: true, valid: null },
  { path: "/home/dev/work/tasty-docs", branch: "docs/guide", valid: null },
  { path: "/home/dev/work/tasty-notes", branch: "docs/notes", valid: "notFolder" },
  { path: "/home/shared/tasty-review", branch: "review/ssh", valid: "denied" },
];
// A bare repository: its first record is the bare one, with no branch and no commit.
const BARE_PATH = "/srv/git/tasty.git";
const BARE_WORKTREES = [
  { path: BARE_PATH, bare: true, main: true, valid: true },
  { path: "/srv/build/tasty-main", branch: "main", valid: true },
  { path: "/srv/build/tasty-release", detached: "e4f5a6b", valid: true },
];
// One file's hunks, with a line longer than a phone row. A hunk header's counts are the hunk's own lines: old = context +
// removed, new = context + added, and the second hunk's new start carries the first hunk's offset (two more lines).
const FILE_DIFF = [
  { kind: "hunk", text: "@@ -88,5 +88,7 @@ impl SftpReader {" },
  { kind: "ctx", text: "    pub fn read_dir(&mut self, path: &str) -> Result<Vec<SftpEntryRecord>, FileFailure> {", old: 88, new: 88 },
  { kind: "ctx", text: "        let handle = self.session.opendir(path)?;", old: 89, new: 89 },
  { kind: "del", text: "        let entries = handle.read_all()?;", old: 90 },
  { kind: "add", text: "        let mut entries = handle.read_all()?;", new: 90 },
  { kind: "add", text: "        // Folders first, then names; the case of a name does not count.", new: 91 },
  { kind: "add", text: "        entries.sort_by(|a, b| b.is_dir().cmp(&a.is_dir()).then_with(|| a.name.to_lowercase().cmp(&b.name.to_lowercase())));", new: 92 },
  { kind: "ctx", text: "        Ok(entries)", old: 91, new: 93 },
  { kind: "ctx", text: "    }", old: 92, new: 94 },
  { kind: "hunk", text: "@@ -140,4 +142,3 @@ impl SftpReader {" },
  { kind: "ctx", text: "    pub fn stat(&mut self, path: &str) -> Result<SftpEntryRecord, FileFailure> {", old: 140, new: 142 },
  { kind: "del", text: "        // TODO: follow links", old: 141 },
  { kind: "ctx", text: "        self.session.stat(path).map(SftpEntryRecord::from)", old: 142, new: 143 },
  { kind: "ctx", text: "    }", old: 143, new: 144 },
];
const COMMIT_DIFF = [
  { path: "crates/tasty-net/src/sftp.rs", lines: FILE_DIFF.slice(0, 9) },
  { path: "docs/guide/remote-files.md", lines: [
    { kind: "hunk", text: "@@ -0,0 +1,4 @@" },
    { kind: "add", text: "# Remote files", new: 1 },
    { kind: "add", text: "", new: 2 },
    { kind: "add", text: "Explorer lists a remote folder over SFTP.", new: 3 },
    { kind: "add", text: "Folders come first, then names.", new: 4 },
  ] },
];
const GIT_STDERR = (lines, t = s) => <RemoteText label={t("text_from_remote")} lines={lines} />;

const VIEWS = (t, off = {}) => [
  { key: "status", label: t("git_view_status"), off: off.status },
  { key: "log", label: t("git_view_log"), off: off.log },
  { key: "worktrees", label: t("git_view_worktrees"), off: off.worktrees },
];

// The head: the shell in effect and how it was settled, and the Git version at the end.
function HeadRow({ head = HEAD, t = s }) {
  return <ListRow icon="terminal" name={head.shell} nameMono detail={head.set ? t("host_shell_set_sub") : t("git_shell_detected")}
    end={head.version && <RowValue mono>{t("git_version", head.version)}</RowValue>} />;
}

// The Git page. head: null before detection. view: the selected view, or null when no view strip is shown. off: the
// views that are off, { status: reason key or text, ... }. dead: there is no connection to act on, so Run again is not
// available; nor is it while no view is selected (view null), as there is no view to run again. Run again is decided
// (2026-12-04, C17). bands: over the view's content. children: the view's content, or what takes the page's place.
export function GitPage({ alias = "build-box", path = REPO, head = HEAD, view = "status", off = {}, reasons, dead = false, busy = false, bands = null, pressed, children, t = s }) {
  return (
    <PageFrame close title={alias} sub={path} path pressed={pressed} busy={busy ? <ProgressBar /> : null}
      actions={<>
        <TitleButton icon="refresh" label={t("git_reload")} disabled={dead || !view} pressed={pressed === "reload"} />
        <TitleButton icon="settings" label={t("git_check_command")} pressed={pressed === "check"} />
      </>}>
      {head && <HeadRow head={head} t={t} />}
      {view && <ViewSwitch views={VIEWS(t, off)} selected={view} pressed={pressed} reasons={reasons} />}
      {bands}
      {children}
    </PageFrame>
  );
}

// The status view: the branch row (U-b), then one row per entry. A row opens that file's uncommitted diff.
function BranchRow({ branch = "main", detached, upstream = "origin/main", ahead = 2, behind = 1, t = s }) {
  return <ListRow icon="gitBranch" name={detached ? t("git_detached", detached) : branch} nameMono={!detached}
    detail={upstream ? t("git_ahead_behind", upstream, ahead, behind) : t("git_no_upstream")} />;
}
function StatusRow({ e, rule, pressed, t = s }) {
  const [tone, key] = ST_MARK[e.st];
  const detail = [e.stage && t(STAGE[e.stage]), e.from && t("git_st_from", e.from)].filter(Boolean).join(" · ");
  return <ListRow name={e.path} namePath detail={detail || undefined} rule={rule} chevron pressed={pressed === e.path}
    end={<Mark tone={tone} glyph={tone === "warning"} pressed={pressed === e.path}>{t(key)}</Mark>} />;
}
export function StatusView({ entries = STATUS, branch, pressed, t = s }) {
  return (
    <>
      <BranchRow t={t} {...branch} />
      {entries.map((e, i) => <StatusRow key={e.path} e={e} rule={i === 0} pressed={pressed} t={t} />)}
    </>
  );
}

// The log view: one row per commit. The summary is the name; refs are marks after it, the first one and then a count;
// the second line is the short id, the author and the committer time. A row opens that commit's diff.
function LogRow({ c, pressed, t = s }) {
  const shown = c.refs.slice(0, 1);
  const marks = c.refs.length > 0 && (
    <>
      {shown.map((r) => <Mark key={r} pressed={pressed === c.oid}>{r}</Mark>)}
      {c.refs.length > 1 && <Mark pressed={pressed === c.oid}>{t("git_refs_more", c.refs.length - 1)}</Mark>}
    </>
  );
  return <ListRow name={c.summary} nameEnd={marks || undefined} detail={`${c.oid} · ${c.author} · ${c.time}`} chevron pressed={pressed === c.oid} />;
}
export function LogView({ commits = LOG, pressed, t = s }) {
  return <>{commits.map((c) => <LogRow key={c.oid} c={c} pressed={pressed} t={t} />)}</>;
}

// SFTP stat result, what came back, and the row's mark when the path cannot open.
const STAT_RESULTS = new Map([
  [true, { result: "Folder" }],
  [false, { result: "Not found", mark: "git_wt_missing", tone: "warning" }],
  ["notFolder", { result: "Found, but not a folder", mark: "git_wt_not_folder", tone: "warning" }],
  ["denied", { result: "Permission denied", mark: "git_wt_denied", tone: "warning" }],
  [null, { result: "Still unchecked, timed out or lost the connection during stat", mark: "git_wt_unchecked", tone: "neutral" }],
]);

// The worktrees view. A row opens Explorer at that path when the way to Explorer is on for it: the shared conditions
// (path style, the same destination, checked) and the path itself (UTF-8, there now). When a shared condition is off,
// one reason line over the rows says why, every row is off, and the app has not checked whether a path is there, so no
// row says Missing, Not a folder, Permission denied or Not checked. A row's own reason is a mark: Not UTF-8 comes from
// what Git gave and shows either way; the other four come from the app's check and show only when the shared conditions hold.
//
// Every mark a row has shows, on the name line after the path (P2's nameEnd), so the second line keeps the row's
// whole width for the branch and the lock's reason. Main, Locked or Can prune may stand beside one
// mark for the row's own reason. A row that does not open is a disabled row: its path and glyph in the disabled ink, its marks and second
// line as they are, since they are read; its reason is the mark or the shared line.
function WorktreeRow({ w, shared, pressed, t = s }) {
  const own = w.badName ? { mark: "explorer_mark_not_utf8", tone: "warning" } : shared ? null : STAT_RESULTS.get(w.valid);
  const reason = own?.mark ? t(own.mark) : shared ? t("git_wt_explorer_off", t(shared)) : null;
  const off = Boolean(reason);
  const where = w.bare ? t("git_wt_bare") : w.detached ? t("git_detached", w.detached) : w.branch;
  const detail = [where, w.locked && t("git_wt_lock_reason", w.locked)].filter(Boolean).join(" · ");
  const p = pressed === w.path && !off;
  const marks = [
    w.main && <Mark key="main" pressed={p}>{t("git_wt_main")}</Mark>,
    w.locked && <Mark key="locked" tone="warning" glyph={false} pressed={p}>{t("git_wt_locked")}</Mark>,
    w.prunable && <Mark key="prunable" pressed={p}>{t("git_wt_prunable")}</Mark>,
    own?.mark && <Mark key="own" tone={own.tone} pressed={p}>{reason}</Mark>,
  ].filter(Boolean);
  return (
    <ListRow name={w.path} namePath nameEnd={marks.length > 0 ? <>{marks}</> : undefined} detail={detail}
      chevron={!off} disabled={off} reason={reason} reasonKeepsDetail pressed={p} />
  );
}
// The lines over the rows: how many worktrees there are, then, when a shared condition is off, why no row opens. On the
// page ground over a menu-separator rule, as the reasons under the view switch.
const OverRows = ({ children }) => (
  <div style={{ flex: "none", display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-sm) var(--tasty-android-popup-padding-x)",
    borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)" }}>{children}</div>
);
export function WorktreesView({ worktrees = WORKTREES, shared = null, pressed, t = s }) {
  return (
    <>
      <OverRows>
        <span style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)" }}>{t("git_wt_count", worktrees.length)}</span>
        {shared && <Reason>{t("git_wt_explorer_off", t(shared))}</Reason>}
      </OverRows>
      {worktrees.map((w) => <WorktreeRow key={w.path} w={w} shared={shared} pressed={pressed} t={t} />)}
    </>
  );
}

// The diff page, opened from a status row (one file, uncommitted) or a log row (one commit, each file it changed).
// files: [{ path, lines }]. head: the file head's second line. refs: a commit's refs, every one, as marks that wrap
// under the title row, so the refs a log row counts as +n can all be read here.
export function DiffPage({ title, sub, path = false, files, head, refs = null, bands = null, pressed, children, t = s }) {
  return (
    <PageFrame title={title} sub={sub} path={path} pressed={pressed}>
      {refs && refs.length > 0 && (
        <div style={{ flex: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-sm) var(--tasty-android-popup-padding-x)",
          borderBottom: "var(--tasty-border-width) solid var(--tasty-menu-separator)" }}>{refs.map((r) => <Mark key={r}>{r}</Mark>)}</div>
      )}
      {bands}
      {children || files.map((f, i) => (
        <React.Fragment key={f.path}>
          <ListRow icon="file" name={f.path} namePath detail={head} rule={i > 0} />
          <DiffLines lines={f.lines} />
        </React.Fragment>
      ))}
    </PageFrame>
  );
}
const fileDiff = (props = {}) => <DiffPage title="sftp.rs" sub="crates/tasty-net/src/sftp.rs" path files={[{ path: "crates/tasty-net/src/sftp.rs", lines: FILE_DIFF }]} head={s("git_diff_uncommitted")} {...props} />;
const commitDiff = (props = {}) => <DiffPage title={LOG[0].summary} sub={`${LOG[0].oid} · ${LOG[0].author} · ${LOG[0].time}`} refs={LOG[0].refs} files={COMMIT_DIFF} {...props} />;

const one = (label, props) => <FrameButton block primary label={label} {...props} />;
const cancel = (t = s) => <FrameButton block label={t("btn_cancel")} />;

// States of the whole page: before the views exist, or when the path cannot be used. [frame, label, page props, content].
const SCREEN = [
  ["git-opening", "Opening: the connection table's frame, before detection", { head: null, view: null, dead: true }, <ProgressBlock title={s("conn_opening", "build-box")} actions={cancel()} />],
  ["git-queued", "Waiting in line behind Explorer", { head: null, view: null, dead: true },
    <ProgressBlock title={s("conn_queued_title")} body={s("conn_queued_body", s("conn_owner_explorer"), "build-box")} actions={<>{cancel()}<FrameButton block label={s("btn_cancel_other")} /></>} />],
  ["git-detecting", "Detecting the shell and Git: no button, as a folder being read", { head: null, view: null }, <ProgressBlock title={s("git_detecting")} />],
  ["git-shell-unknown", "The shell could not be detected: the way to set it", { head: null, view: null },
    <Replace title={s("git_shell_unknown_title")} body={s("git_shell_unknown_body")} actions={one(s("btn_set_shell"))} />],
  ["git-target-differs", "Detection and the Git command reached different destinations", { head: null, view: null },
    <Replace title={s("git_target_differs_title")} body={s("git_target_differs_body")} actions={one(s("btn_set_shell"))} />],
  ["git-missing", "No git on the host, from detection: the shell is not asked again", { head: { ...HEAD, version: null }, view: null }, <Replace title={s("git_missing_title")} />],
  ["git-too-old", "Git older than 2.15", { head: TOO_OLD, view: null }, <Replace title={s("git_too_old_title", TOO_OLD.version)} body={s("git_too_old_body")} />],
  ["git-path-failed", "The path cannot be reached", { head: HEAD, view: null, path: "/srv/build/tasty" },
    <Replace title={s("git_path_failed_title")} detail={GIT_STDERR(["fatal: cannot change to '/srv/build/tasty': Permission denied"])} />],
  ["git-not-repo", "Not a repository", { head: HEAD, view: null, path: "/home/dev/downloads" },
    <Replace title={s("git_not_repo_title")} detail={GIT_STDERR(["fatal: not a git repository (or any of the parent directories): .git"])} />],
  ["git-safe-dir", "Refused by safe.directory: apart from other failures", { head: HEAD, view: null, path: "/srv/shared/tasty" },
    <Replace title={s("git_safe_dir_title")} body={s("git_safe_dir_body")} detail={GIT_STDERR(["fatal: detected dubious ownership in repository at '/srv/shared/tasty'"])} />],
  ["git-path-chars", "A path this shell cannot take: refused before anything runs", { head: { shell: "cmd", set: true, version: "2.43.0" }, view: null, alias: "win-dev", path: "C:\\Users\\dev\\work\\100%\\tasty" },
    <Replace title={s("git_path_chars_title", "cmd")} body={s("git_path_chars_body")} />],
  ["git-no-network-wait", "No network, waiting: the view stays under a band", { bands: <Band tone="warning" title={s("conn_no_network_title")} text={s("conn_no_network_wait")} /> }, <StatusView entries={STATUS.slice(0, 4)} />],
  ["git-maybe-lost", "May be lost: a hint over the view, which stays; no button", { bands: <Band tone="warning" text={s("conn_maybe_lost_band")} /> }, <StatusView entries={STATUS.slice(0, 4)} />],
  ["git-channel-opening", "The server refused a channel while the page opened: no view yet, the session stays", { head: null, view: null },
    <Replace title={s("conn_channel_failed_title")} body={s("conn_channel_failed_body")} actions={one(s("btn_try_again"))} />],
  ["git-session-lost", "Session lost: in place of the whole page", { head: null, view: null, dead: true }, <Replace title={s("conn_session_lost_title")} actions={one(s("btn_reconnect"))} />],
  ["git-host-gone", "Host deleted while opening", { head: null, view: null, dead: true }, <Replace title={s("conn_profile_gone_title")} actions={one(s("btn_go_remote"))} />],
];

// States of one view: under the head and the view switch, in place of the view's content. [frame, label, view, content,
// page props]. Only a lost session leaves no connection; a refused channel keeps the session, so Run again stays.
const VIEW_STATES = [
  ["git-view-running", "A view being read: Cancel stops the command", "log", <ProgressBlock title={s("git_running")} actions={cancel()} />],
  ["git-view-exit", "git exited with a status: what it wrote, and Try again", "log", <Replace title={s("git_exit_title", 128)} detail={GIT_STDERR(["error: object file .git/objects/9f/8e7d6a1c is empty", "fatal: loose object 9f8e7d6a1c is corrupt"])} actions={one(s("btn_try_again"))} />],
  ["git-view-signal", "Stopped by a signal", "status", <Replace title={s("git_signal_title", "KILL")} actions={one(s("btn_try_again"))} />],
  ["git-view-exit-255", "Exit status 255 on the system backend: git or SSH, not told apart", "status", <Replace title={s("git_exit_255_title")} body={s("git_exit_255_body")} actions={one(s("btn_try_again"))} />],
  ["git-view-no-exit", "No exit status came back", "status", <Replace title={s("git_no_exit_title")} actions={one(s("btn_try_again"))} />],
  ["git-view-session-lost", "The session was lost under the command: no connection, so Run the view again is off until Reconnect", "status", <Replace title={s("conn_session_lost_title")} actions={one(s("btn_reconnect"))} />, { dead: true }],
  ["git-view-then-stopped", "The command had ended, then Tasty stopped: the result with Tasty's reason, here its time limit", "log",
    <Replace title={s("git_exit_title", 1)} body={s("git_then_stopped", s("file_timeout", 30))} detail={GIT_STDERR(["error: object file .git/objects/3f/0a9c is empty"])} actions={one(s("btn_try_again"))} />],
  ["git-view-timeout", "No answer in time, Tasty's limit included", "status", <Replace title={s("file_timeout", 30)} actions={one(s("btn_try_again"))} />],
  ["git-view-overflow", "A stream the app had not read passed the buffer: which stream, as the record says", "log", <Replace title={s("git_exec_overflow_title", "stdout")} body={s("git_exec_overflow_body")} actions={one(s("btn_try_again"))} />],
  ["git-view-idle", "The channel was idle too long", "status", <Replace title={s("git_exec_idle")} actions={one(s("btn_try_again"))} />],
  ["git-view-empty-command", "An empty command", "status", <Replace title={s("git_exec_empty")} actions={one(s("btn_try_again"))} />],
  ["git-view-unregistered", "Host not registered", "status", <Replace title={s("file_unknown_target")} />],
  ["git-view-no-setup", "SSH not set up", "status", <Replace title={s("file_no_setup")} />],
  ["git-view-other", "Another exec failure: Details", "status", <Replace title={s("git_exec_other")} detail={<RemoteText label={s("text_details")} lines={["channel exec request returned an unexpected reply"]} />} actions={one(s("btn_try_again"))} />],
  ["git-view-cancelled", "Cancelled by the user: no failure", "log", <Replace tone="empty" title={s("conn_cancelled")} actions={one(s("btn_try_again"))} />],
  ["git-view-channel", "The server refused a channel: the session itself stays", "status", <Replace title={s("conn_channel_failed_title")} body={s("conn_channel_failed_body")} actions={one(s("btn_try_again"))} />],
];
// page: more page props, as dead for a state that leaves no connection.
const viewFrame = ([name, label, view, content, page]) => (
  <View key={name} name={name} label={label}><Phone><GitPage view={view} {...page}>{content}</GitPage></Phone></View>
);

// The length-sensitive spots in one language: the view names, a view that is off with its reason, the status marks, the
// ref marks, the worktree count, marks and shared reason, a Replace with Set shell, a view failure with Try again and
// what the remote sent, the bands, the diff head and its longest line, and Explorer's Git row with the two reasons this
// screen added (the shell not known, no Git).
const tr = (lang) => (key, ...args) => sIn(SAMPLES, lang, key, ...args);
function GitPages({ lang }) {
  const t = tr(lang);
  const statusOff = { status: true };
  return (
    <>
      <Phone lang={lang}><GitPage t={t} head={OLD} bands={<Band tone="info" text={t("git_old_band", OLD.version)} />}><StatusView t={t} /></GitPage></Phone>
      <Phone lang={lang}><GitPage t={t} view="log" off={{ ...statusOff, worktrees: true }}
        reasons={<><Reason>{t("git_off_status_bare")}</Reason><Reason>{t("git_off_worktrees_old")}</Reason></>}
        bands={<Band tone="warning" text={t("git_cut_band")} />}><LogView t={t} /></GitPage></Phone>
      <Phone lang={lang}><GitPage t={t} head={OLD} view="worktrees" bands={<Band tone="info" text={t("git_wt_no_z_band")} />}><WorktreesView t={t} /></GitPage></Phone>
      <Phone lang={lang}><GitPage t={t} view="worktrees"><WorktreesView t={t} shared="cross_target_differs" worktrees={WORKTREES.slice(0, 3)} /></GitPage></Phone>
      <Phone lang={lang}><GitPage t={t} view="log" {...SHELL_OFF} reasons={shellOffReason(t)}>
        <Replace title={t("git_exit_title", 128)} detail={GIT_STDERR(["error: object file .git/objects/9f/8e7d6a1c is empty", "fatal: loose object 9f8e7d6a1c is corrupt"], t)} actions={one(t("btn_try_again"))} />
      </GitPage></Phone>
      <Phone lang={lang}><GitPage t={t} head={null} view={null}><Replace title={t("git_target_differs_title")} body={t("git_target_differs_body")} actions={one(t("btn_set_shell"))} /></GitPage></Phone>
      <Phone lang={lang}><GitPage t={t} view={null}><Replace title={t("git_safe_dir_title")} body={t("git_safe_dir_body")} /></GitPage></Phone>
      <Phone lang={lang}><DiffPage t={t} title="sftp.rs" sub="crates/tasty-net/src/sftp.rs" path files={[{ path: "crates/tasty-net/src/sftp.rs", lines: FILE_DIFF.slice(0, 9) }]} head={t("git_diff_uncommitted")}
        bands={<Band tone="warning" text={t("git_cut_band")} />} /></Phone>
      <Phone lang={lang}><GitPage t={t} path={BARE_PATH} view="worktrees" off={statusOff} reasons={<Reason>{t("git_off_status_bare")}</Reason>}>
        <WorktreesView t={t} worktrees={BARE_WORKTREES} />
      </GitPage></Phone>
      <Window lang={lang}><ExplorerPage t={t} git="cross_shell_unknown" entries={ENTRIES.slice(0, 2)} /></Window>
      <Window lang={lang}><ExplorerPage t={t} git="cross_no_git" entries={ENTRIES.slice(0, 2)} /></Window>
    </>
  );
}

// A part alone on the page ground, at phone width.
const Strip = ({ children }) => <div style={{ width: `${PHONE}px`, flex: "none", display: "flex", flexDirection: "column", background: "var(--tasty-bg-app)", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>{children}</div>;
const tokenRows = (list) => list.map(([name, from, use]) => [name, from || "", <TokenValue name={name} />, use]);
const TOKEN_HEAD = ["Token", "Reads", "Value", "Sets"];

export function RemoteGitSection() {
  return (
    <Section id="remote-git" title="Git">
      <div>
        <Spec id="remote-git-page" title="Git" when={COPY.remoteGitWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: status"><Phone><GitPage><StatusView /></GitPage></Phone></Cluster>
            <Cluster label="Phone: log"><Phone><GitPage view="log"><LogView /></GitPage></Phone></Cluster>
            <Cluster label="Phone: worktrees"><Phone><GitPage view="worktrees"><WorktreesView /></GitPage></Phone></Cluster>
            <Cluster label="Tablet: status"><Phone width={TABLET} height={TABLET_HEIGHT}><GitPage><StatusView /></GitPage></Phone></Cluster>
          </Stage>
          <Views>
            <View name="git-status-detached" label="Detached, no upstream"><Phone><GitPage><StatusView branch={{ detached: "e4f5a6b", upstream: null }} entries={STATUS.slice(0, 3)} /></GitPage></Phone></View>
            <View name="git-status-empty" label="No changes: the branch row stays, the rest is empty"><Phone><GitPage><BranchRow /><Replace tone="empty" glyph="gitBranch" title={s("git_status_empty")} /></GitPage></Phone></View>
            <View name="git-status-old" label="Git older than 2.36: an info band over the status"><Phone><GitPage head={OLD} bands={<Band tone="info" text={s("git_old_band", OLD.version)} />}><StatusView entries={STATUS.slice(0, 4)} /></GitPage></Phone></View>
            <View name="git-status-cut" label="Cut short at the display limit"><Phone><GitPage bands={<Band tone="warning" text={s("git_cut_band")} />}><StatusView /></GitPage></Phone></View>
            <View name="git-status-pressed" label="A status row pressed: it opens that file's uncommitted diff"><Phone><GitPage><StatusView pressed="src/main.rs" /></GitPage></Phone></View>
            <View name="git-bare" label="A bare repository: Status is off, the page opens on Log (decided 2026-12-04, C18)"><Phone><GitPage path={BARE_PATH} view="log" off={{ status: true }} reasons={<Reason>{s("git_off_status_bare")}</Reason>}><LogView /></GitPage></Phone></View>
            <View name="git-bare-worktrees" label="The same bare repository on Worktrees: the first record is the bare one"><Phone><GitPage path={BARE_PATH} view="worktrees" off={{ status: true }} reasons={<Reason>{s("git_off_status_bare")}</Reason>}><WorktreesView worktrees={BARE_WORKTREES} /></GitPage></Phone></View>
            <View name="git-log-cut" label="Log read up to the display limit, once: cut short, no reading on"><Phone><GitPage view="log" bands={<Band tone="warning" text={s("git_cut_band")} />}><LogView /></GitPage></Phone></View>
            <View name="git-log-empty" label="No commits"><Phone><GitPage view="log"><Replace tone="empty" glyph="gitBranch" title={s("git_log_empty")} /></GitPage></Phone></View>
            <View name="git-log-pressed" label="A log row pressed: it opens that commit's diff"><Phone><GitPage view="log"><LogView pressed="9f8e7d6" /></GitPage></Phone></View>
            <View name="git-worktrees-old" label="Worktrees off: the worktree list still gives an option error after it is read again without -z; the other views stay"><Phone><GitPage off={{ worktrees: true }} reasons={<Reason>{s("git_off_worktrees_old")}</Reason>}><StatusView entries={STATUS.slice(0, 4)} /></GitPage></Phone></View>
            <View name="git-view-shell" label="A view a shell cannot carry: off, with the reason. In the measures no view is off for any detected kind (posix, powershell, cmd); this is the place kept for when the shell table turns a view off, drawn for a shell not yet measured, a POSIX shell on a NAS"><Phone><GitPage {...SHELL_OFF} reasons={shellOffReason(s)}><StatusView entries={STATUS.slice(0, 4)} /></GitPage></Phone></View>
            <View name="git-worktrees-no-z" label="Git 2.31 or later but under 2.36: worktrees read without -z, under a band, with their locked and prunable marks"><Phone><GitPage head={OLD} view="worktrees" bands={<Band tone="info" text={s("git_wt_no_z_band")} />}><WorktreesView worktrees={WORKTREES.slice(0, 3)} /></GitPage></Phone></View>
            <View name="git-worktrees-explorer-off" label="A path typed in directly, the path style not known: the views open; Open in Explorer is off for every row, one reason over them"><Phone><GitPage view="worktrees"><WorktreesView shared="cross_path_style_unknown" worktrees={WORKTREES.slice(0, 4)} /></GitPage></Phone></View>
            <View name="git-worktrees-unchecked" label="Not checked yet: the shared conditions are not known"><Phone><GitPage view="worktrees"><WorktreesView shared="cross_not_checked" worktrees={WORKTREES.slice(0, 3)} /></GitPage></Phone></View>
            <View name="git-worktrees-pressed" label="A worktree row pressed: the popup closes and Explorer opens at that path in a new tab"><Phone><GitPage view="worktrees"><WorktreesView pressed="/home/dev/work/tasty-image-zoom" /></GitPage></Phone></View>
            <View name="git-rerunning" label="Run again: the view stays, the bar runs on the title row (decided 2026-12-04, C17)"><Phone><GitPage busy pressed="reload"><StatusView entries={STATUS.slice(0, 5)} /></GitPage></Phone></View>
            <View name="git-check" label="Check SSH settings for Git: Settings check in the same panel. Back returns to the view"><Phone><InspectPage hop={false} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Popup", "Decided 2026-12-15: Git is a popup over the workspace or over the Remote page, not a surface and not a page that covers the workspace. The panel takes the window's free area less android-popup-margin on every side, on a phone and on a tablet, with border-frame, radius and shadow-modal over the scrim. Above an open on-screen keyboard it takes the area that is left. It never fits itself to its content: the views, their progress and the diff differ in length, and the panel would jump at each change"],
              ["Closing", `The close button, the system back and a tap on the scrim. From the diff or Settings check, the back button and the system back go to the Git view first; a tap on the scrim closes the popup from anywhere`],
              ["Title row", `${s("popup_close")} (close) in the place a page has its back button, since there is no page before it to go back to; the host's alias, and under it the remote path in mono, cut at its start. Two actions: ${s("git_reload")} (refresh; decided 2026-12-04, C17), not available while there is no connection or no view is selected, and ${s("git_check_command")} (settings), which opens Settings check inside the same panel (git-check), with the Git command in its Check a command field. No More`],
              ["Head", `One row under the title row: the shell in effect in mono, how it was settled (${s("git_shell_detected")} or ${s("host_shell_set_sub")}), and at the end the Git version. Shown once detection has settled them; before that there is no head`],
              ["View switch (P7)", `${s("git_view_status")}, ${s("git_view_log")} and ${s("git_view_worktrees")}, each a third of the width. A view that is off stays in place in the disabled ink and gives its reason on a line under the strip. The page opens on Status, or on Log when Status is off (decided 2026-12-04, C18)`],
              ["Diff", "Not a view: a page of its own in the same panel, opened from a status row (that file's uncommitted changes) or a log row (that commit's changes). The panel keeps its size and place and only its page changes, with no motion. The close button gives its place to the back button, which returns to the view it came from, as the system back does"],
              ["Status", `First the branch row: the branch in mono, or ${s("git_detached", "the short id")}, and under it the upstream with how far ahead and behind, or ${s("git_no_upstream")}. Then a row per entry: the path in mono cut at its start, a mark for the change, and under it whether the change is staged; a rename adds where it came from (decided 2026-12-04, C16: it needs the old path in the app's model). Every entry row opens its uncommitted diff: an Untracked row shows the whole file as added lines (decided 2026-12-04, C15), and a Conflict row the ordinary uncommitted diff`],
              ["Status marks", `${s("git_st_modified")}, ${s("git_st_added")} (success), ${s("git_st_deleted")} (danger), ${s("git_st_renamed")}, ${s("git_st_copied")}, ${s("git_st_type")}, ${s("git_st_untracked")}, ${s("git_st_conflict")} (warning, with its glyph). The word carries the meaning; the hue only repeats it`],
              ["Log", "A row per commit: the summary cut at its end, the refs as marks after it: the first ref Git gives, then a count of the rest, so the summary keeps most of the row; under it the short id, the author and the committer time. Every row opens the commit's diff, whose head lists every ref"],
              ["Worktrees", `Over the rows, ${s("git_wt_count", WORKTREES.length)}. Then a row per worktree: the path in mono cut at its start, under it the branch, ${s("git_detached", "the short id")} or ${s("git_wt_bare")} (the bare record has no branch and no commit), and a lock's reason, the second line keeping the row's whole width. Every mark the row has, on the name line after the path, which gives way: ${s("git_wt_main")}, ${s("git_wt_locked")} (warning, no glyph) or ${s("git_wt_prunable")} (never both: a lock keeps Git from pruning), and the row's own reason it does not open: ${s("explorer_mark_not_utf8")} (the path Git gave), or the mark from the SFTP stat table below. With marks on the name line the path is still cut at its start, so its last folder stays; the marks are kept whole`],
              ["Open in Explorer", `A worktree row closes the popup and opens Explorer at its path in a new tab, and ends in a chevron, only when the path style and the destination allow it, they have been checked, and the path itself is UTF-8, checked and there. A row that does not open is a disabled row (P2): the path in the disabled ink, no chevron, its marks and second line as they are. Its description also gives the reason. When a shared condition is off, a line over the rows says ${s("git_wt_explorer_off", "the reason")} and every row is off. The app checks whether a path is there only when the shared conditions hold, so then no row shows ${s("git_wt_missing")}, ${s("git_wt_not_folder")}, ${s("git_wt_denied")} or ${s("git_wt_unchecked")}; ${s("explorer_mark_not_utf8")} comes from Git and still shows`],
              ["Bands", `Over the view's content, no close: ${s("git_old_band", OLD.version)} (info, on Status), ${s("git_cut_band")} (warning, on any view and the diff), ${s("git_wt_no_z_band")} (info, on Worktrees)`],
              ["Empty", `${s("git_status_empty")} under the branch row, ${s("git_log_empty")}, and ${s("git_diff_empty")} on the diff page. Worktrees always lists the main worktree`],
              ["Run again", "Decided 2026-12-04 (C17): runs the selected view's command again, the view stays and the bar runs on the title row's bottom edge. Off while no view is selected"],
            ]} />
          <SpecTable head={["SFTP stat of a UTF-8 path when shared conditions hold", "Worktree mark"]}
            rows={Array.from(STAT_RESULTS.values(), ({ result, mark }) => [result, mark ? s(mark) : "None"])} />
          <Prose k="remoteGitNote" />
        </Spec>

        <Spec id="remote-git-states" title="Git: page and view states" when={COPY.remoteGitStatesWhen}>
          <Views>
            {SCREEN.map(([name, label, page, content]) => <View key={name} name={name} label={label}><Phone><GitPage {...page}>{content}</GitPage></Phone></View>)}
            <View name="git-cancelled" label="Cancelled while opening, queued or reopening on return. The popup closes without a band">
              <Window><ExplorerPage entries={ENTRIES.slice(0, 2)} /></Window>
            </View>
          </Views>
          <Views>{VIEW_STATES.map(viewFrame)}</Views>
          <SpecTable head={["Detection settles", "Opens", "Needs", "When it does not hold", "Frames"]} mono={[4]}
            rows={[
              ["Shell kind, Git there", "The four views, for a path typed in directly", "The shell settled, detected or set, and Git there. The path style may stay unknown", "Shell not detected or different destinations per command: the page is a Replace with Set shell, and Explorer's Git row is off with the shell's reason (explorer-git-shell). No Git: the page says so, and Explorer's Git row is off with Git was not found (explorer-git-none)", "git-worktrees-explorer-off (views open, path style unknown), git-shell-unknown, git-target-differs, git-missing, explorer-git-shell, explorer-git-none"],
              ["Path style", "Both ways between Explorer and Git: an Explorer folder to Git, a worktree to Explorer", "The above, the path style settled (a Windows drive or POSIX), and SFTP and the Git command's exec reaching the same destination, final destination and hops alike", "Explorer: its Git row is off with the reason. Git: the views stay, every worktree row is off under one shared reason", "explorer-git-path-style, explorer-git-target, explorer-git-unchecked, git-worktrees-explorer-off, git-worktrees-unchecked"],
              ["Git there or not", "Whether Git is shown as there", "Git's presence settled", "Not settled yet, while detection runs: Explorer's Git row says Not checked yet, and the Git page is Detecting. Settled as not there: Explorer's Git row says Git was not found, and the Git page is the No git page", "explorer-git-unchecked, git-detecting; explorer-git-none, git-missing"],
            ]} />
          <SpecTable head={["State", "Scope and form", "Frame", "Words", "Buttons"]} mono={[2, 3]}
            rows={[
              ["Connection states", "Each as the connection table below says: a state that stops the views takes the page's place; waiting for a network and the may-be-lost hint are bands over the view, which stays", "See the connection table", "conn_*", "See the connection table"],
              ["Detecting", "A progress block without Cancel, as when reading a folder. View and diff commands can run longer and have Cancel (git-view-running and git-diff-running)", "git-detecting", "git_detecting", "None"],
              ["Shell not detected", "Page: Replace. A shell the user set is never replaced. Explorer's Git row says the same as its reason (explorer-git-shell)", "git-shell-unknown", "git_shell_unknown_*", "Set shell: the popup closes and the host's page opens, where the shell is set"],
              ["Different destinations per command", "Page: Replace. Detection's exec and the Git command's exec reached different destinations, hops included. Not the SFTP and Git comparison, which only turns off the way to Explorer", "git-target-differs", "git_target_differs_*", "Set shell"],
              ["No git", "Page: Replace, the head without a version. Settled by detection's Git mark, not by an exit status. Explorer's Git row says it as its reason (explorer-git-none)", "git-missing", "git_missing_title", "None: the shell is not asked again"],
              ["Git too old", "Page: Replace, under 2.15", "git-too-old", "git_too_old_*", "None"],
              ["Path not reached, not a repository, safe.directory", "Page: Replace with what Git wrote, under the head. safe.directory has its own words", "git-path-failed, git-not-repo, git-safe-dir", "git_path_failed_title, git_not_repo_title, git_safe_dir_*", `None. Close leads out, and opening Git again tries again. ${s("git_reload")} is off here, as no view is selected (Run again decided 2026-12-04, C17)`],
              ["Characters this shell cannot take", "Page: Replace, before anything runs", "git-path-chars", "git_path_chars_*", "None"],
              ["View not supported by this shell, no working tree, worktrees not listable", "View: off in the switch, its reason under it. Which views a shell cannot carry comes from the shell table once detection has settled the shell; in the measures so far no view is off for any detected kind, posix, powershell or cmd (bash, dash and PowerShell 5.1 over a real sshd, pwsh, cmd and Git Bash approximated). This state is only the place kept for when the shell table turns a view off: git-view-shell and the language frames draw it for a shell not yet measured, a POSIX shell on a NAS. Worktrees is off when the worktree list still gives an option error after it is read again without -z; no version from 2.15 does this by its version alone, so the frame's head shows an ordinary version. Under 2.15 the whole page is Git too old", "git-view-shell, git-bare, git-worktrees-old", "git_off_*", "None"],
              ["Worktrees without -z, old Git, cut short", "View: a band over it. Without -z and old Git are both a Git of 2.15 or later under 2.36; the head shows that version", "git-worktrees-no-z, git-status-old, git-status-cut, git-log-cut", "git_wt_no_z_band, git_old_band, git_cut_band", "None"],
              ["Empty result: no changes, no commits (a repository with none yet included), no differences", "View: Replace (empty), not a failure", "git-status-empty, git-log-empty, git-diff-empty", "git_status_empty, git_log_empty, git_diff_empty", "None"],
              ["Exit: status, signal, 255, session lost, no status", "View: Replace in the view's place, what git wrote under it. A signal's name is shown as the record gives it, without SIG", "git-view-exit, -signal, -exit-255, -session-lost, -no-exit", "git_exit_title, git_signal_title, git_exit_255_*, conn_session_lost_title, git_no_exit_title", "Try again (decided 2026-12-04, C19); Reconnect for a lost session"],
              ["Exec failures", "View: Replace. A buffer passed names the stream the app had not read, stdout or stderr, as the record does; no size is claimed", "git-view-empty-command, -overflow, -timeout, -cancelled, -idle, -unregistered, -no-setup, -other", "git_exec_*, file_timeout, conn_cancelled, file_unknown_target, file_no_setup", "Try again (decided 2026-12-04, C19); none for not registered and SSH not set up"],
              ["Ended, then stopped by Tasty", "View: the command's result as the title, and under it Tasty's own reason as a sentence of its own: its time limit, the user's cancel, or the display limit (that last is drawn as the result with the cut short band, git-status-cut). Keep the reason's own punctuation. The template adds no final period", "git-view-then-stopped", "git_then_stopped", "Try again (decided 2026-12-04, C19)"],
              ["Channel or session request refused", "View: Replace; the session stays", "git-view-channel", "conn_channel_failed_*", "Try again"],
              ["Way to Explorer off", "Worktree rows: one shared reason line, every row off; or the row's own mark. On the Git page the shell and Git are settled, so the shared reasons are the path style, the destination (SFTP against the Git command's exec, final destination and hops) and not checked yet", "git-worktrees-explorer-off, git-worktrees-unchecked; the own marks in the Phone: worktrees cluster", "git_wt_explorer_off, cross_path_style_unknown, cross_target_differs, cross_not_checked, git_wt_missing, git_wt_not_folder, git_wt_denied, git_wt_unchecked, explorer_mark_not_utf8", "None"],
              ["Diagnosis", "Title row action of the Git view page only: Settings check for the Git command. It is there on the views and on every page state, the failures included. The diff page has no title row actions; from a diff failure, Back returns to the view page, where the diagnosis opens", "Every frame of the Git view page; none on the diff page", "git_check_command", "—"],
            ]} />
          <SpecTable head={["Connection state", "Frame", "Words", "Buttons", "What the Git page keeps", "Opens again"]} mono={[1, 2]}
            rows={[
              ["Opening", "git-opening", "conn_opening", "Cancel", "Nothing yet: no head, no views", "Then detection, then the first view"],
              ["Another connection in front", "git-queued", "conn_queued_title, conn_queued_body", "Cancel, Cancel other", "Nothing yet", "As opening"],
              ...["opening", "waiting in line", "reopening on return"].map((when) => [
                `Cancelled while ${when}`, "git-cancelled", "None", "None", "The popup closes without a band. The surface underneath stays as it was", "From Explorer or the host page",
              ]),
              ["Closed in the background", "explorer-background, the same on the Git page", "conn_reopenable_title, conn_background_body", "None", "The path and the selected view", "Once on return"],
              ["Reopening on return", "explorer-background-back, the same on the Git page", "conn_opening", "Cancel", "The path and the selected view", "The selected view runs again"],
              ["No network, waiting", "git-no-network-wait", "conn_no_network_title, conn_no_network_wait", "None", "The head, the switch and the view, under the band", "Nothing to open: the view never left"],
              ["No network, closed", "explorer-no-network-closed, the same on the Git page", "conn_no_network_title, conn_no_network_closed", "Reconnect, off until a network is back", "The path and the selected view", "After Reconnect: the selected view"],
              ["A network is back", "explorer-network-back, the same on the Git page", "conn_reopenable_title, conn_network_back_body", "Reconnect", "The path and the selected view", "After Reconnect: the selected view"],
              ["The network changed", "explorer-network-changed, the same on the Git page", "conn_network_changed_title", "Reconnect", "The path and the selected view", "After Reconnect: the selected view"],
              ["Session lost", "git-session-lost (the page), git-view-session-lost (under a view's command)", "conn_session_lost_title", "Reconnect", "The path and the selected view", "After Reconnect: the selected view"],
              ["May be lost (hint)", "git-maybe-lost", "conn_maybe_lost_band", "None", "The head, the switch and the view, under the band", "Nothing to open"],
              ["Channel refused while opening", "git-channel-opening", "conn_channel_failed_title, conn_channel_failed_body", "Try again", "The session; no head or view yet", "Detection, then the first view"],
              ["Channel refused for a view's command", "git-view-channel", "conn_channel_failed_title, conn_channel_failed_body", "Try again", "The session, the head and the switch", "That view"],
              ["App state signal missing", "explorer-no-signal, the same on the Git page", "conn_no_signal_title, conn_no_signal_body", "Try again", "Nothing", "As opening"],
              ["Host deleted while opening", "git-host-gone", "conn_profile_gone_title", "Go to Remote: the popup closes", "Nothing", "None"],
              ...[
                ["Authentication failed", "explorer-auth", "conn_auth_failed", "Try again"],
                ["New host key not accepted", "explorer-host-key-unknown", "conn_host_key_unknown, conn_host_key_unknown_body", "Try again"],
                ["Host key rejected", "explorer-host-key-rejected", "conn_host_key_rejected, conn_host_key_rejected_body, conn_host_key_reason_*", "Try again"],
                ["No user name", "explorer-user-missing", "conn_user_missing", "None. The user name or SSH config popup opens"],
                ["SSH config problem", "explorer-config", "conn_config_problem", "Try again"],
                ["Local network refused, can ask", "explorer-local-denied-ask", "conn_local_denied, conn_local_denied_body", "Ask for permission"],
                ["Local network refused, cannot ask again", "explorer-local-denied-settings", "conn_local_denied, conn_local_denied_body", "Open settings"],
                ["Blocked by Android, permission now given", "explorer-local-blocked-granted", "conn_local_blocked, conn_local_blocked_body", "Try again"],
                ["Could not connect", "explorer-failed", "conn_failed", "Try again"],
                ["Internal error", "explorer-app-error", "conn_app_error", "Try again"],
              ].map(([cause, frame, words, buttons]) => [cause, `${frame}, the same on the Git page`, words, buttons, "Nothing yet", "As opening"]),
            ]} />
          <Prose k="remoteGitStatesNote" />
        </Spec>

        <Spec id="remote-git-diff" title="Git: diff" when={COPY.remoteGitDiffWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: one file, uncommitted"><Phone>{fileDiff()}</Phone></Cluster>
            <Cluster label="Phone: one commit, two files"><Phone>{commitDiff()}</Phone></Cluster>
            <Cluster label="Tablet: one file"><Phone width={TABLET} height={TABLET_HEIGHT}>{fileDiff()}</Phone></Cluster>
          </Stage>
          <Views>
            <View name="git-diff-back-pressed" label="Back pressed on a file diff"><Phone>{fileDiff({ pressed: "back" })}</Phone></View>
            <View name="git-diff-empty" label="No differences"><Phone>{fileDiff({ children: <Replace tone="empty" glyph="file" title={s("git_diff_empty")} /> })}</Phone></View>
            <View name="git-diff-cut" label="Cut short at the display limit: the last unit that did not end is dropped; what ended stays, under the band"><Phone>{commitDiff({ files: COMMIT_DIFF.slice(0, 1), bands: <Band tone="warning" text={s("git_cut_band")} /> })}</Phone></View>
            <View name="git-diff-running" label="Being read"><Phone>{fileDiff({ children: <ProgressBlock title={s("git_running")} actions={cancel()} /> })}</Phone></View>
            <View name="git-diff-exit" label="A failure: as the views' frames, in the diff's place; Try again, as the views give it per failure (decided 2026-12-04, C19)"><Phone>{commitDiff({ children: <Replace title={s("git_exit_title", 128)} detail={GIT_STDERR(["fatal: bad object 1a2b3c4"])} actions={one(s("btn_try_again"))} /> })}</Phone></View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Title row", "Back, then: from a status row, the file's name, and its path in mono under it; from a log row, the summary, and the short id, author and time under it. No actions"],
              ["Refs", "From a log row whose commit has refs: every ref, as marks in Git's order, wrapping under the title row over a menu-separator rule. A log row shows only the first and a count; here none is left out"],
              ["File head", `One row per file: a file glyph and the path in mono cut at its start; from a status row the second line says ${s("git_diff_uncommitted")}`],
              ["Lines", "The diff lines part (P8) below, file after file. The page scrolls; nothing scrolls sideways"],
              ["States", "Being read, failures and cut short take the same forms as in a view; a failure has the button the view gives that failure: Try again, Reconnect when the session is lost, none when the host is not registered or SSH is not set up (decided 2026-12-04, C19). The diagnosis is not here: Back returns to the view page, whose title row opens it"],
            ]} />
          <Prose k="remoteGitDiffNote" />
        </Spec>

        <Spec id="remote-view-switch" title="View switch" when={COPY.remoteViewSwitchWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Status selected"><Strip><ViewSwitch views={VIEWS(s)} selected="status" /></Strip></Cluster>
            <Cluster label="Log pressed"><Strip><ViewSwitch views={VIEWS(s)} selected="status" pressed="log" /></Strip></Cluster>
            <Cluster label="The selected view pressed"><Strip><ViewSwitch views={VIEWS(s)} selected="status" pressed="status" /></Strip></Cluster>
            <Cluster label="Two off, each with its reason"><Strip><ViewSwitch views={VIEWS(s, { status: true, worktrees: true })} selected="log"
              reasons={<><Reason>{s("git_off_status_bare")}</Reason><Reason>{s("git_off_worktrees_old")}</Reason></>} /></Strip></Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(VIEW_SWITCH_TOKENS)} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Shape", "One row unit, on the page ground over a rule. The views share the width equally; each view is its own target"],
              ["Selected", "Name in text-primary, semibold, with an edge of selection-edge-width in accent-primary along the view's bottom. Pressed: overlay-active, the name stays text-primary and the edge takes accent-primary-raised, which holds 3:1 on the pressed ground in both themes"],
              ["Others", "Name in text-secondary. Pressed: overlay-active, and the name takes text-secondary-raised, as on a pressed list row"],
              ["Off", "Stays in place, name in text-disabled, not a target. Its reason is a muted line under the strip, one per view that is off, so the strip keeps its shape"],
              ["Long names", "One line, cut at its end. The names are short words; the language frames check them in a third of a phone"],
            ]} />
        </Spec>

        <Spec id="remote-diff" title="Diff lines" when={COPY.remoteDiffWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: hunks, added and removed lines, a long line wrapping"><Strip><DiffLines lines={FILE_DIFF} /></Strip></Cluster>
            <Cluster label="Line numbers past 9999: one column width for the file"><Strip><DiffLines lines={[
              { kind: "hunk", text: "@@ -9998,3 +9998,4 @@" },
              { kind: "ctx", text: "Host backup", old: 9998, new: 9998 },
              { kind: "ctx", text: "    HostName 10.0.0.43", old: 9999, new: 9999 },
              { kind: "add", text: "    User backup", new: 10000 },
              { kind: "ctx", text: "", old: 10000, new: 10001 },
            ]} /></Strip></Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(DIFF_TOKENS)} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Kinds", "Hunk header: git-diff-hunk-bg row, accent-info-raised ink, across the number columns. Added: git-diff-add-bg, accent-success-raised, sign +. Removed: git-diff-del-bg, accent-danger-raised, sign -. Context: no fill, text-primary"],
              ["Numbers", "Old and new, each in its own column; an added line has no old number and a removed line no new one. text-muted-raised on a filled row, text-muted on context. One width per column for the whole file, set by its largest number, three digits at least"],
              ["Long lines", "Wrap. The rows after the first have no numbers. Nothing scrolls sideways. As in the editor, the app's text layout chooses the break; the specimen breaks at any character"],
              ["Text", "As Git gives it: no conversion, no syntax color. A line's kind is said by its sign, not by its hue alone"],
              ["Cut short", "A warning band over the page, not inside the lines. The last unit that had not ended at the limit is dropped, so every hunk shown is whole"],
            ]} />
        </Spec>

        {LANGS.map(([lang, name]) => (
          <Spec key={lang} id={`remote-git-${lang}`} title={`Git words: ${name}`} when={lang === "en" ? COPY.remoteGitLanguagesWhen : undefined}>
            <Stage eager variant="column"><Cluster label={`${name}: views, marks, reasons, failures, diff`}><div data-git-lang={lang} style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><GitPages lang={lang} /></div></Cluster></Stage>
          </Spec>
        ))}
        <Spec id="remote-git-languages-rules" title="Git: long words">
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["View names (P7)", "One line in a third of the width, cut at the end. The translations keep them one word"],
              ["Reason under the strip", "Wraps; one line per view that is off. The frame with a view a shell cannot carry draws the same host as git-view-shell, a shell not yet measured: the place kept for when the shell table turns a view off"],
              ["Marks", "Kept whole; the path or summary before them gives way, a path cut at its start and a summary at its end. Refs are values and the same in every language"],
              ["Second lines", "One line, cut at the end. Staging words, upstream counts and the lock reason; ids, authors and times are values. A worktree row's marks sit on the name line, so its second line has the row's whole width"],
              ["Lines over the rows", "The worktree count and the shared reason wrap"],
              ["Explorer's Git row", "Its reason takes the second line: one line, as Explorer's other reasons; the two this screen added are in the last two frames"],
              ["Bands and Replace", "Words wrap; buttons are full width and their words wrap inside"],
              ["Samples", "ja, ko and zh-Hans drafts written by Codex from the English with the desktop catalog's terms and the zh-Hans glossary. Not reviewed translations"],
            ]} />
          <Prose k="remoteGitLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
