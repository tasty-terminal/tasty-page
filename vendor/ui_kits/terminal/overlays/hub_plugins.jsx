// Tasty UI kit — certified and uncertified plugins on Tasty Hub. Only official plugins use the download and install flow.
//   HubPlugins      the Tasty Hub tab of the Plugins window. The frame of the list is hub_list.jsx, shared with themes
//   UpdateCheck     the Check for updates strip under the Installed tab's list
//   VersionWarning  the warning before a plugin made for another Tasty version is installed or updated. It never blocks
//   useHubPlugins   the simulated hub, download and OS prompt behind a live window: nothing leaves the page
// view: closed · loading · list · noMatch · empty · failed (reason). Nothing is fetched while it is closed: opening the
// window or picking the tab contacts nothing, and there is no automatic check.
// An official install or update goes: version warning (only when major.minor differs) → download → hash check → OS prompt →
// installed. A failed download or a hash that differs from the hub's ends it before the OS prompt.
// The window leaves the tab and the strip out when the settings file has no hub address.
// Copy: hub_plugins_copy.js (hub.plugins.*), plugin_auth_copy.js for the OS prompt. No tokens of its own.
import React from "react";
import { Button, Icon, Tag } from "../../../components/index.js";
import { CAPTION, HUB_WAIT_MS, HubArea, HubDot, HubProgress, HubRow, MUTED, ONE_LINE, RULE, SECTION_HEADING, useHubSearch } from "./hub_list.jsx";
import { hp, hpReused } from "./hub_plugins_copy.js";
import { ExternalPluginRow, HUB_EXTERNAL_PLUGINS, externalDetailOf } from "./hub_external.jsx";
import { readExternalUrl } from "./hub_external_model.js";
import { AuthStatus, NeedsConfirm, StatusLine } from "./plugin_auth.jsx";
import { st } from "./setup_wizard_copy.js";
import { endChildEscape } from "./shared.jsx";

// ── Samples ────────────────────────────────────────────────────────────────
// v is the version on the hub. target is the Tasty version the plugin was built for.
// The setup wizard uses only the certified sample list.
export const RUNNING_TASTY = "0.15.2";
export const HUB_PLUGINS = [
  { id: "com.tasty.claude", name: "Claude Code", v: "0.15.0", target: "0.15.0", desc: "Runs Claude Code sessions in Tasty surfaces." },
  { id: "com.tasty.codex", name: "Codex", v: "0.15.0", target: "0.15.0", desc: "Runs Codex sessions in Tasty surfaces." },
  { id: "com.tasty.explorer", name: "Explorer", v: "0.15.1", target: "0.15.0", desc: "File manager surface." },
  { id: "com.tasty.markdown", name: "Markdown viewer", v: "0.15.0", target: "0.15.0", desc: "Markdown surface." },
  { id: "com.tasty.git-viewer", name: "Git viewer", v: "0.14.3", target: "0.14.0", desc: "Worktrees and diffs." },
  { id: "com.tasty.clipboard", name: "Clipboard viewer", v: "0.15.0", target: "0.15.0", desc: "Clipboard history." },
  { id: "git-helper", name: "git-helper", v: "1.5.0", target: "0.16.0", desc: "Inline git status, blame, and one-key staging inside any terminal surface." },
  { id: "com.tasty.long-name", name: "Remote session recorder and playback surface for long-running agent workspaces", v: "10.12.104", target: "0.15.0",
    desc: "Records what an agent's terminal shows, keeps it next to the workspace, and plays it back at any speed with a searchable timeline." },
].map((p) => ({ publisher: "tasty-labs", certified: true, ...p }));
const WINDOW_PLUGINS = [...HUB_PLUGINS, ...HUB_EXTERNAL_PLUGINS];

// Only major.minor counts: 0.15.0 and 0.15.2 are the same Tasty version here.
export const majorMinor = (v) => v.split(".").slice(0, 2).join(".");
export const fitsTasty = (p) => majorMinor(p.target) === majorMinor(RUNNING_TASTY);
// Whether version a is higher than b: the numbers between the dots, compared in turn. A new version is one that is higher
// on the hub than on this computer, so a plugin installed at a higher version than the hub's has no update.
const isHigher = (a, b) => {
  const [x, y] = [a, b].map((v) => v.split(".").map((n) => parseInt(n, 10) || 0));
  const at = Array.from({ length: Math.max(x.length, y.length) }, (_, i) => i).find((i) => (x[i] || 0) !== (y[i] || 0));
  return at !== undefined && (x[at] || 0) > (y[at] || 0);
};

const MONO = { fontFamily: "var(--tasty-font-mono)" };
const FOCUS = { outline: "var(--tasty-focus-ring-width) solid var(--tasty-border-focus)", outlineOffset: "var(--tasty-focus-ring-offset)" };
const LOCK = <Icon name="lock" data-hub-lock="" />;

// ── Version warning ────────────────────────────────────────────────────────
// A warning tint box on base with the glyph, the title and the text. Cancel and the go-ahead stand under the box, on the
// host's own ground, as a ghost or secondary button has no tint ground (RULES.md section 9). Cancel holds the initial
// focus and Esc is Cancel; there is no implicit default button. The go-ahead is Secondary, as this is a warning and not a danger.
// Its go-ahead carries the lock, as it leads to the OS prompt. showFocus: a frame draws the ring on Cancel.
// plain: no box, for the setup wizard's strip, which has its own rule above it and needs no box.
export function VersionWarning({ lang = "en", body, go, plain = false, autoFocus = false, showFocus = false, onCancel, onGo }) {
  return (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
      <div role="alert" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)",
        ...(plain ? null : { padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderRadius: "var(--tasty-radius)", background: "var(--tasty-tint-warning-bg)", border: "var(--tasty-border-width) solid var(--tasty-tint-warning-border)" }) }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>
          <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-warning-glyph)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>
          <span style={{ minWidth: 0 }}>{hp("version_warn_title", lang)}</span>
        </div>
        <p style={{ ...CAPTION, margin: 0, color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>{body}</p>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: "var(--tasty-space-sm)" }}>
        <Button variant="ghost" size="sm" autoFocus={autoFocus} style={showFocus ? FOCUS : undefined} onClick={onCancel}>{hpReused("button.cancel", lang)}</Button>
        <Button variant="secondary" size="sm" leadingIcon={LOCK} onClick={onGo}>{go}</Button>
      </div>
    </div>
  );
}
export const PluginVersionWarning = ({ p, what, lang = "en", ...rest }) => (
  <VersionWarning {...rest} lang={lang} body={hp("version_warn_body", lang, majorMinor(p.target), majorMinor(RUNNING_TASTY))} go={hp(what + "_anyway", lang)} />
);

// ── What a job is doing or came to ─────────────────────────────────────────
// job: { what: "install" | "update", step, reason } for one plugin.
//   step  warn · downloading · waiting · installing · then, when it did not work, failed (download, hash, disk; reason is
//         a hub.plugins.reason_* sentence) or the OS prompt's canceled · failedAuth · unavailable (reason from the system)
// Uninstall is the same with what: "uninstall": confirm · waiting · working · canceled · failedAuth · unavailable.
const RUNNING = ["downloading", "waiting", "installing", "working"];
export const jobRuns = (job) => !!job && RUNNING.includes(job.step);
const AUTH_PHASE = { waiting: "waiting", installing: "installing", working: "working", canceled: "canceled", failedAuth: "failed", unavailable: "unavailable" };
export function JobStatus({ job, lang = "en" }) {
  if (job.step === "downloading") return <HubProgress>{hp("downloading", lang)}</HubProgress>;
  if (job.step === "failed") return <div role="alert"><StatusLine tone="danger" small>{hp(job.what + "_failed", lang, job.reason)}</StatusLine></div>;
  return <AuthStatus lang={lang} small phase={AUTH_PHASE[job.step]} result={job.what === "uninstall" ? "removed" : "installed"} reason={job.reason} />;
}

// The Installed tab's uninstall confirm, inside the row: the same glyph, words and buttons (plugins_window.jsx,
// gallery plugin-uninstall-os-auth).
function UninstallConfirm({ p, job, lang, autoFocus, showFocus, onCancel, onGo }) {
  const runs = jobRuns(job);
  return (
    <div style={{ display: "flex", alignItems: "flex-start", flexWrap: "wrap", gap: "var(--tasty-space-sm)", paddingTop: "var(--tasty-space-xs)" }}>
      <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-plugins-confirm-glyph-pad-top)", color: "var(--tasty-accent-attention-raised)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>
      <div style={{ flex: "1 1 0", minWidth: "var(--tasty-plugins-confirm-text-min-width)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
        <span style={{ fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{hpReused("plugins.uninstall_confirm_title", lang, p.name)}</span>
        <span style={MUTED}>{hpReused("plugins.uninstall_note", lang)}</span>
        {job.step === "confirm" ? <NeedsConfirm lang={lang} /> : <JobStatus job={job} lang={lang} />}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", marginLeft: "auto" }}>
        <Button variant="ghost" size="sm" disabled={runs} autoFocus={autoFocus} style={showFocus ? FOCUS : undefined} onClick={onCancel}>{hpReused("button.cancel", lang)}</Button>
        <Button variant="danger" size="sm" disabled={runs} leadingIcon={LOCK} onClick={onGo}>{hpReused("plugins.uninstall", lang)}</Button>
      </div>
    </div>
  );
}

// ── One plugin ─────────────────────────────────────────────────────────────
// p: the hub's values and this computer's state: installed (the installed version, or nothing) and job (above).
// locked: another plugin's job runs, so every button here is disabled. avatar: the window's identity mark.
function HubPluginRow({ p, lang, avatar, locked, live, showFocus, on }) {
  if (p.certified === false) {
    return <ExternalPluginRow p={p} lang={lang} avatar={avatar} locked={locked} live={live} showFocus={showFocus} focusStyle={FOCUS} on={on} />;
  }
  const { job } = p;
  const update = !!p.installed && isHigher(p.v, p.installed);
  const what = update ? "update" : "install";
  const runs = jobRuns(job);
  const asks = job && (job.step === "warn" || job.what === "uninstall");
  const failed = job && !runs && !asks;
  const ask = { p, lang, autoFocus: live, showFocus, onCancel: () => on.cancel(p) };
  const target = hp("target", lang).split("{}");
  const fits = fitsTasty(p);
  return (
    <HubRow data-hub-plugin={p.id} data-hub-step={job?.step} lead={avatar(p)} name={p.name} summary={p.desc}
      tags={<span style={{ flex: "none", display: "inline-flex", gap: "var(--tasty-space-xs)" }}>
        {p.certified && <Tag variant="success">{st("plugin_certified", lang)}</Tag>}
        {p.installed && (update ? <Tag variant="info">{hp("update_available", lang)}</Tag> : <Tag variant="success">{hp("installed", lang)}</Tag>)}
      </span>}
      meta={<>
        <span style={ONE_LINE}>{p.publisher}</span>
        <HubDot />
        <span style={{ flex: "none", ...MONO }}>{update ? p.installed + " → " + p.v : p.v}</span>
        <HubDot />
        <span style={{ flex: "none", display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", color: fits ? undefined : "var(--tasty-accent-warning-raised)" }}>
          {!fits && <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-warning-glyph)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" /></span>}
          <span>{target[0]}<span style={MONO}>{majorMinor(p.target)}</span>{target[1]}</span></span>
      </>}
      // While the row asks something the question's own buttons take over, so the row draws none.
      actions={asks ? null : job && job.step === "downloading" ? <JobStatus job={job} lang={lang} /> : (
        <>
          {(!p.installed || update) && (
            <Button variant="secondary" size="sm" data-hub-go="" disabled={locked || runs} leadingIcon={LOCK} onClick={() => on.go(p, what)}>{hp(failed ? "try_again" : what, lang)}</Button>
          )}
          {p.installed && <Button variant="ghost" size="sm" data-hub-uninstall="" disabled={locked || runs} onClick={() => on.ask(p)}>{hpReused("plugins.uninstall", lang)}</Button>}
        </>
      )}
      below={!job || job.step === "downloading" ? null
        : job.step === "warn" ? <div style={{ display: "flex", paddingTop: "var(--tasty-space-xs)" }}><PluginVersionWarning {...ask} what={what} onGo={() => on.proceed(p, what)} /></div>
        : job.what === "uninstall" ? <UninstallConfirm {...ask} job={job} onGo={() => on.uninstall(p)} />
        : <JobStatus job={job} lang={lang} />} />
  );
}

// ── The Tasty Hub tab ──────────────────────────────────────────────────────
// view and the search line's props go to HubArea. Each action receives the plugin.
// running, runningId: whether a job runs anywhere in the window, and its plugin. A search or another page can take that
// plugin's row out of the list, and the rows left stay locked. A frame may pin the job on its rows alone.
const NO_OP = { go() {}, proceed() {}, ask() {}, uninstall() {}, cancel() {}, external() {}, retryExternal() {}, continueExternal() {} };
export function HubPlugins({ lang = "en", rows = [], avatar = () => null, live = false, showFocus = false, running = false, runningId = null, on = NO_OP, ...area }) {
  const busy = running || rows.some((p) => jobRuns(p.job));
  return (
    <HubArea {...area} lang={lang} copy={(name) => hp(name, lang)} emptyGlyph="plug" heading={<div style={SECTION_HEADING}>{hp("title", lang)}</div>}
      intro={<p style={{ ...MUTED, maxWidth: "var(--tasty-measure-md)" }}>{hp("intro", lang)}</p>}
      failedNote={<p style={{ ...MUTED, textAlign: "center" }}>{hp("offline_note", lang)}</p>}>
      {rows.map((p) => <HubPluginRow key={p.id} p={p} lang={lang} avatar={avatar} live={live} showFocus={showFocus} on={on} locked={busy && p.id !== runningId && !jobRuns(p.job)} />)}
    </HubArea>
  );
}

// ── Check for updates ──────────────────────────────────────────────────────
// Under the Installed list. phase: rest (the button alone) · checking · none · found (count) · failed (reason). The
// result stands above the button, so the button does not move, and stays until the window closes.
// disabled: nothing is installed, or a plugin's job runs.
export function UpdateCheck({ lang = "en", phase = "rest", count = 0, reason = "", disabled = false, onCheck }) {
  return (
    <div lang={lang} data-update-check="" style={{ flex: "none", display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm)", borderTop: RULE }}>
      {phase === "checking" && <HubProgress>{hp("checking", lang)}</HubProgress>}
      {phase === "none" && <div role="status"><StatusLine tone="success" small>{hp("up_to_date", lang)}</StatusLine></div>}
      {phase === "found" && <div role="status"><StatusLine tone="info" small>{hp("updates_found", lang, count)}</StatusLine></div>}
      {phase === "failed" && <div role="alert"><StatusLine tone="danger" small>{hp("check_failed", lang, reason)}</StatusLine></div>}
      <Button variant="secondary" size="sm" disabled={disabled || phase === "checking"} leadingIcon={<Icon name="refresh" />} onClick={onCheck}>{hp(phase === "failed" ? "try_again" : "check_updates", lang)}</Button>
    </div>
  );
}

// ── The simulated hub ──────────────────────────────────────────────────────
// Held by the window, so the list, a running job and the check's result outlive a tab change.
// installed: [{ id, v }] · onInstalled(plugin, what) and onRemoved(plugin) change the window's list.
// initialJob, initialCheck: what a frame pins ({ id, what, step, reason } for a job, { phase, reason, checked } for the
// check). phase: rest · checking · failed, where the check stands now. checked: one has succeeded, and what it found stays
// while another runs and after another fails.
// Returns boxRef for the window's own element, where the focus is looked for after a job.
// jobOf(id): the job of one plugin, for the Installed tab's action bar.
export function useHubPlugins({ installed, onInstalled, onRemoved, onExternal, initialJob = null, initialCheck }) {
  const { area, found } = useHubSearch(WINDOW_PLUGINS, (p) => p.name + " " + p.desc + " " + p.publisher);
  const [job, setJob] = React.useState(initialJob); // { id, what, step, reason }
  const [check, setCheck] = React.useState({ phase: "rest", checked: false, ...initialCheck });
  const timers = React.useRef([]);
  const backTo = React.useRef(null);
  const boxRef = React.useRef(null);
  const after = (ms, fn) => timers.current.push(setTimeout(fn, ms));
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const versionOf = (id) => installed.find((x) => x.id === id)?.v;
  const newer = HUB_PLUGINS.filter((p) => versionOf(p.id) && isHigher(p.v, versionOf(p.id)));

  // Reading a version never locks the window. Replacing the job cancels its timer, including on a tab or search change.
  const read = (p, attempt) => setJob({ id: p.id, what: "external", step: "reading", attempt });
  React.useEffect(() => {
    if (job?.step !== "reading" || job === initialJob) return;
    const timer = setTimeout(() => {
      const detail = externalDetailOf(job.id, job.attempt);
      const url = !detail.reason && readExternalUrl(detail.externalUrl);
      const result = detail.reason ? { step: "readFailed", reason: detail.reason }
        : url.ok ? { step: "warn", detail } : { step: "unavailable", why: url.why };
      setJob((current) => current === job ? { ...job, ...result } : current);
    }, HUB_WAIT_MS);
    return () => clearTimeout(timer);
  }, [job, initialJob]);

  const steps = (p, what, names, done) => {
    setJob({ id: p.id, what, step: names[0] });
    names.slice(1).forEach((step, i) => after((i + 1) * HUB_WAIT_MS, () => setJob({ id: p.id, what, step })));
    after(names.length * HUB_WAIT_MS, () => { backTo.current = { id: p.id }; setJob(null); done(); });
  };
  const proceed = (p, what) => steps(p, what, ["downloading", "waiting", "installing"], () => onInstalled(p, what));
  const cancel = (p) => { backTo.current = { id: p.id, uninstall: job?.what === "uninstall" }; setJob(null); };
  // One plugin at a time: while a job runs nothing else starts, whatever button is still in reach.
  const running = jobRuns(job);
  const idle = (fn) => (...args) => { if (!running) fn(...args); };
  const on = {
    external: idle((p) => read(p, 1)),
    retryExternal: idle((p) => read(p, job.attempt + 1)),
    continueExternal: idle((p) => {
      if (job?.what !== "external" || job.step !== "warn" || job.id !== p.id) return;
      cancel(p);
      onExternal?.(p, job.detail);
    }),
    go: idle((p, what) => (fitsTasty(p) ? proceed(p, what) : setJob({ id: p.id, what, step: "warn" }))),
    proceed: idle(proceed), cancel,
    ask: idle((p) => setJob({ id: p.id, what: "uninstall", step: "confirm" })),
    uninstall: idle((p) => steps(p, "uninstall", ["waiting", "working"], () => onRemoved(p))),
  };
  // The window calls it when the selection or the tab changes or the Installed tab's filter hides the selected row, and
  // every load of the list does (first open, search, page): a question goes with the place it was asked in, so none is
  // left open on a row out of view. A running job goes on.
  const drop = () => setJob((j) => (jobRuns(j) ? j : null));
  const reload = (load) => (...args) => { drop(); load(...args); };
  const listArea = { ...area, onOpen: reload(area.onOpen), onSearch: reload(area.onSearch), onPage: reload(area.onPage),
    onQuery: job?.what === "external" ? reload(area.onQuery) : area.onQuery };
  const runCheck = () => { setCheck((c) => ({ phase: "checking", checked: c.checked })); after(HUB_WAIT_MS, () => setCheck({ phase: "rest", checked: true })); };

  // A question takes the Esc and it is its Cancel. A running job has no cancel of its own, so it takes the Esc too and
  // closes nothing, as the Add tab does while an add runs. A frame's pinned job (initialJob) takes no key.
  React.useEffect(() => {
    if (!job || job === initialJob) return undefined;
    const onKey = (e) => { endChildEscape(e, () => { if (!jobRuns(job)) cancel({ id: job.id }); }); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [job]);
  // A finished or canceled job replaces the button that started it, so the focus goes to the row's button in its place.
  // Only a focus that was lost with it moves.
  React.useEffect(() => {
    const to = backTo.current;
    if (job || !to) return;
    backTo.current = null;
    const at = document.activeElement;
    if (at && at !== document.body && at.isConnected) return;
    const box = boxRef.current?.querySelector(`[data-hub-plugin="${CSS.escape(to.id)}"], [data-hub-job-bar="${CSS.escape(to.id)}"]`);
    const own = to.uninstall && box?.querySelector("[data-hub-uninstall]");
    (own || box?.querySelector("button:not([disabled])"))?.focus({ preventScroll: true });
  }, [job, installed]);

  // The strip counts what is left, so it goes down as updates are installed.
  const phase = check.phase !== "rest" || !check.checked ? check.phase : newer.length ? "found" : "none";
  return {
    list: { ...listArea, rows: found.map((p) => ({ ...p, installed: versionOf(p.id), job: job && job.id === p.id ? job : null })), live: !initialJob, running, runningId: running ? job.id : null, on },
    check: { phase, reason: check.reason, count: newer.length, onCheck: runCheck },
    // the plugins with a new version, once a check has succeeded
    updates: check.checked ? newer : [],
    jobOf: (id) => (job && job.id === id ? job : null), running, on, drop, boxRef,
  };
}
