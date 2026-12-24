import React from "react";
import { Section, Spec, Stage, Meta, Note, Do, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { Marker } from "./callout.jsx";
import { ScenePicture } from "./network-pictures.jsx";
import { ChoiceRow, CopyBlock, LANGS, LessonButtons, LessonCard, LessonNotice, ProfileList, ProfileRow, StatusLine, WithName, app, nt } from "./network-parts.jsx";
import { NETWORK_COPY } from "./network-copy.js";

// The In-depth "Share work across your computers" lesson. Its callouts hold a choice, a request to another computer, a
// command to run or a picture, so they use the wide card (network-parts.jsx). Explanation steps stay the plain callout.

// ── Situation ──
const BRANCHES = ["ready", "setup", "single"];
function SituationCard({ lang = "en", picked, state, stateRow = "ready" }) {
  const [own, setOwn] = React.useState(picked);
  return (
    <LessonCard lang={lang} title={nt(lang, "net_choose_title")} body={nt(lang, "net_choose_body")}
      buttons={<LessonButtons lang={lang} first ready={!!own} />} scroll={false}>
      <div role="radiogroup" aria-label={nt(lang, "net_choose_title")} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
        {BRANCHES.map((b) => (
          <ChoiceRow key={b} title={nt(lang, `net_branch_${b}_title`)} sub={nt(lang, `net_branch_${b}_desc`)} selected={own === b} state={b === stateRow ? state : undefined} onPick={() => setOwn(b)} />
        ))}
      </div>
    </LessonCard>
  );
}

// ── Choose and check the master ──
const PROFILES = [
  { name: "studio-master", label: "office", target: "mina@10.0.4.12:22" },
  { name: "desk", target: "→ desk-ssh" },
  { name: "old-laptop", target: "→ old-laptop-ssh", inactive: true },
];
const MANY = [...PROFILES, { name: "render-01", label: "lab", target: "render@10.0.4.31:22" }, { name: "render-02", label: "lab", target: "render@10.0.4.32:22" }, { name: "nas", target: "→ nas-ssh" }];
const LONG = { name: "studio-master-second-floor-east", label: "design team, shared", target: "mina.operations@studio-master.internal.example.com:22022" };
const REASON = "ssh: connect to host 10.0.4.12 port 22: No route to host. The profile uses the SSH config file at ~/.ssh/config, line 14, and its ProxyJump host gate.example.com answered before the connection to 10.0.4.12 was given up after 3 attempts";
// check: [kind, copy key, reason?]
const CHECKS = {
  running: ["wait", "net_checking"], ok: ["done", "net_is_master"],
  "not-master": ["answer", "net_not_master"], "no-connected": ["answer", "net_no_connected"], "old-version": ["answer", "net_old_version"],
  unreachable: ["error", "net_unreachable", true], "timed-out": ["error", "net_timed_out"],
};
function ProfileCard({ lang = "en", list = PROFILES, picked, state, stateRow, check, loading, empty, unreadable, elapsed, reason = REASON, maxHeight }) {
  const [own, setOwn] = React.useState(picked);
  const [kind, key, withReason] = CHECKS[check] || [];
  const name = own || "";
  const status = loading ? <StatusLine kind="wait" lang={lang}>{nt(lang, "net_profiles_loading")}</StatusLine>
    : unreadable ? <StatusLine kind="error" lang={lang} reason={reason}>{nt(lang, "net_profiles_unreadable")}</StatusLine>
    : empty ? <StatusLine kind="answer" lang={lang}>{nt(lang, "net_profiles_empty")}</StatusLine>
    : kind ? <StatusLine kind={kind} lang={lang} elapsed={elapsed} reason={withReason ? reason : undefined} detail={check === "ok" ? app(lang, "done") : undefined}><WithName text={nt(lang, key, { secs: 20 })} slot="name" name={name} /></StatusLine>
    : null;
  const primary = check === "ok" ? { primary: "next" } : kind === "error" ? { primary: "retry" } : { primaryLabel: nt(lang, "net_confirm_btn") };
  return (
    <LessonCard lang={lang} step={2} total={8} title={nt(lang, "net_confirm_title")} body={nt(lang, "net_confirm_body")} scroll={false} maxHeight={maxHeight} status={status}
      buttons={<LessonButtons lang={lang} busy={check === "running"} {...primary} ready={!!own && !loading && !empty} />}>
      {!loading && !empty && !unreadable && (
        <ProfileList>
          {list.map((p) => <ProfileRow key={p.name} profile={p} lang={lang} selected={own === p.name} locked={check === "running"} state={p.name === stateRow ? state : undefined} onPick={() => setOwn(p.name)} />)}
        </ProfileList>
      )}
    </LessonCard>
  );
}

// ── Practice workspace on the master ──
const PREPARE_TITLE = { en: "Create a practice workspace", ko: "연습 공간 만들기", ja: "練習用ワークスペースを作る", "zh-Hans": "创建练习工作区" }; // tutorial.step_prepare_title
// why: the copy key of a known cause. It says what to do next, so it takes the second line in the UI face and is never cut.
function PrepareCard({ lang = "en", state, name = "studio-master", elapsed, why = "net_why_no_answer" }) {
  const status = state === "creating" ? <StatusLine kind="wait" lang={lang} elapsed={elapsed}><WithName text={nt(lang, "net_creating")} slot="name" name={name} /></StatusLine>
    : state === "connecting" ? <StatusLine kind="wait" lang={lang} elapsed={elapsed}>{nt(lang, "net_connecting")}</StatusLine>
    : state === "failed" ? <StatusLine kind="error" lang={lang} detail={nt(lang, why)}>{nt(lang, "net_open_failed")}</StatusLine>
    : state === "open" ? <StatusLine kind="done" lang={lang}>{app(lang, "done")}</StatusLine> : null;
  return (
    <LessonCard lang={lang} step={3} total={8} title={PREPARE_TITLE[lang]} body={nt(lang, "net_prepare_body", { name })} status={status}
      buttons={<LessonButtons lang={lang} busy={state === "creating" || state === "connecting"} primary={state === "open" ? "next" : state === "failed" ? "retry" : "prepare"} />} />
  );
}

// ── Commands and their judgement ──
const COMMAND = {
  register: (lang) => `tasty tool machine add ${nt(lang, "net_ph_name")} --profile ${nt(lang, "net_ph_profile")}`,
  role: () => "tasty tool network role master",
  configure: () => "tasty tool network configure",
  runner: () => "tasty agent task-run --action start",
  hand: () => `tasty agent task-create --name tutorial-where --command '{"kind":"run","command":["hostname"]}'`,
};
const STEP = { register: [4, 11], role: [5, 11], configure: [6, 11], runner: [5, 8], hand: [6, 8], where: [7, 8] };
const WAIT = { register: "net_wait_register", role: "net_wait_role", configure: "net_none_connected", runner: "net_wait_runner", hand: "net_wait_submit", where: "net_wait_run" };

// state: waiting · reading · done · unreadable. For the where step also failed, machine and master.
// No command is handed out before what it needs is known: the waiting tasks for runner, the runs already there for hand.
// Until then, reading and unreadable leave the title, the body, the status line and the buttons without Try it.
function CommandCard({ step, lang = "en", state = "waiting", waiting = 0, elapsed, machine = "desk", copied, copyState, maxHeight, style }) {
  const [n, total] = STEP[step];
  const quote = { copied, copyState, lang };
  const done = ["done", "machine", "master"].includes(state);
  const withheld = ["runner", "hand"].includes(step) && ["reading", "unreadable"].includes(state);
  const status = state === "reading" ? <StatusLine kind="wait" lang={lang}>{nt(lang, "net_reading")}</StatusLine>
    : state === "unreadable" ? <StatusLine kind="error" lang={lang} reason="the connection to the host was lost">{nt(lang, step === "runner" ? "net_runner_unreadable" : "net_run_unreadable")}</StatusLine>
    : state === "failed" ? <StatusLine kind="error" lang={lang}>{nt(lang, "net_run_failed")}</StatusLine>
    : state === "machine" ? <StatusLine kind="done" lang={lang} detail={app(lang, "done")}><WithName text={nt(lang, "net_ran_on")} slot="machine" name={machine} /></StatusLine>
    : state === "master" ? <StatusLine kind="done" lang={lang} detail={app(lang, "done")}>{nt(lang, "net_ran_master")}</StatusLine>
    : state === "done" ? <StatusLine kind="done" lang={lang}>{app(lang, "done")}</StatusLine>
    : <StatusLine kind="wait" lang={lang} elapsed={elapsed}>{nt(lang, WAIT[step])}</StatusLine>;
  return (
    <LessonCard lang={lang} step={n} total={total} title={nt(lang, `net_${step}_title`)} body={nt(lang, `net_${step}_body`)} status={status} maxHeight={maxHeight} style={style}
      buttons={<LessonButtons lang={lang} tryIt={!done && !withheld && step !== "where"} ready={done} />}>
      {step === "role" && <LessonNotice tone="info">{nt(lang, "net_real_setting")}</LessonNotice>}
      {step === "runner" && !withheld && waiting > 0 && <LessonNotice tone="warning">{nt(lang, waiting === 1 ? "net_waiting_tasks_one" : "net_waiting_tasks_other", { n: waiting })}</LessonNotice>}
      {step === "hand" && !withheld && <CopyBlock kind="message" text={nt(lang, "net_hand_message")} {...quote} />}
      {step === "hand" && !withheld && <p style={{ margin: 0, flex: "none", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary-raised)" }}>{nt(lang, "net_hand_no_agent")}</p>}
      {step !== "where" && !withheld && <CopyBlock text={COMMAND[step](lang)} {...(step === "hand" ? { lang } : quote)} />}
      {step === "register" && <p style={{ margin: 0, flex: "none", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary-raised)" }}>{nt(lang, "net_replace_hint", { name: nt(lang, "net_ph_name"), profile: nt(lang, "net_ph_profile") })}</p>}
    </LessonCard>
  );
}

// ── Picture card ──
const SCENES = ["center", "join", "hand", "result"];
function PictureCard({ scene, lang = "en", width = "var(--tasty-tutorial-picture-card-width)" }) {
  const n = SCENES.indexOf(scene) + 1;
  return (
    <LessonCard lang={lang} width={width} step={n} total={4} title={nt(lang, `net_pic_${scene}_title`)} body={nt(lang, `net_pic_${scene}_body`)}
      media={<ScenePicture scene={scene} alt={nt(lang, `net_pic_${scene}_alt`).replace(/`/g, "")} />}
      buttons={<LessonButtons lang={lang} primary={n === 4 ? "finish" : "next"} />} />
  );
}

// ── In place ── the runner step over the practice terminal: no side of the terminal has room, so the card stands inside
// its top end corner, without a tail, and the prompt line and the lower half of the terminal stay clear.
function PlacedStep() {
  return (
    <div style={{ position: "relative", flex: "1 1 100%", minWidth: "var(--tasty-size-700)", height: "var(--tasty-size-440)", display: "flex", overflow: "hidden", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)" }}>
      <div style={{ width: "var(--tasty-size-120)", flex: "none", background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)" }} />
      <div data-terminal-content="" style={{ flex: 1, background: "var(--tasty-surface-terminal-focused-bg)", color: "var(--tasty-text-primary)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", padding: "var(--tasty-space-lg)" }}>
        <div>mina@studio ~ % tasty agent task-run</div><div>--action start</div>
      </div>
      <div style={{ position: "absolute", inset: 0, right: "auto", width: "var(--tasty-size-120)", background: "var(--tasty-scrim-bg)" }} />
      <Marker kind="glow" style={{ left: "calc(var(--tasty-size-120) + var(--tasty-space-xs))", top: "var(--tasty-space-xs)", right: "var(--tasty-space-xs)", bottom: "var(--tasty-space-xs)" }} />
      <CommandCard step="runner" waiting={3} elapsed={14} style={{ position: "absolute", top: "var(--tasty-space-lg)", right: "var(--tasty-space-lg)" }} />
    </div>
  );
}

const stage = { padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" };
const FourLangs = ({ render }) => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, var(--tasty-tutorial-callout-wide-width)), 1fr))", gap: "var(--tasty-space-lg)", justifyItems: "center", alignItems: "start" }}>
    {LANGS.map((l) => <React.Fragment key={l}>{render(l)}</React.Fragment>)}
  </div>
);
// The states of one card, at the card's real width, each under its name.
const States = ({ name, children }) => (
  <View wide name={name} label="states"><div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, var(--tasty-tutorial-callout-wide-width)), 1fr))", gap: "var(--tasty-space-lg)", alignItems: "start" }}>{children}</div></View>
);
const State = ({ name, label, children }) => (
  <figure data-view={name} style={{ margin: 0, minWidth: 0 }}>
    <figcaption style={{ marginBottom: "var(--tasty-space-xs)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>{label}</figcaption>
    {children}
  </figure>
);
const Narrow = ({ children }) => <div style={{ width: "var(--tasty-size-240)" }}>{children}</div>;
const Pair = ({ render }) => <Stage variant="solo" style={stage}><ThemePair render={render} /></Stage>;

export function NetworkLessonSection() {
  return (
    <Section id="network-lesson" title="Network lesson — choices, checks, commands and pictures">
      <Spec id="tutorial-network-situation" title="Situation — pick one of three"
        when={<>The first card of the In-depth <b>Share work across your computers</b> lesson. The answer picks the steps that follow, so nothing is chosen in advance and <b>Next</b> stays disabled until a row is chosen. It is the <b>wide callout</b> (320), centred without a tail, because it points at nothing. No step number: the count belongs to the branch, which is not known yet.</>}>
        <Pair render={() => <SituationCard picked="ready" />} />
        <Views>
          <States name="tutorial-network-situation-states">
            <State name="tutorial-network-situation-none" label="nothing chosen — Next disabled"><SituationCard /></State>
            <State name="tutorial-network-situation-hover" label="hover on the second row"><SituationCard state="hover" stateRow="setup" /></State>
            <State name="tutorial-network-situation-focus" label="keyboard focus, nothing chosen yet"><SituationCard state="focus" /></State>
            <State name="tutorial-network-situation-chosen-focus" label="keyboard focus on the chosen row"><SituationCard picked="setup" state="focus" stateRow="setup" /></State>
            <State name="tutorial-network-situation-narrow" label="narrow window — 240 wide"><Narrow><SituationCard picked="setup" /></Narrow></State>
          </States>
          <View wide name="tutorial-network-situation-languages" label="en · ko · ja · zh-Hans"><FourLangs render={(l) => <SituationCard lang={l} picked="setup" />} /></View>
        </Views>
        <Meta
          specs={[["card width", "--tasty-tutorial-callout-wide-width"], ["narrow window", "the card is the window minus space-lg on each side, as the plain callout"], ["row", "padding space-sm · 1px edge · radius 4 · title 13 / 500 · description 11 · rows space-xs apart · text wraps"], ["check slot", "14 at the row's end, reserved on every row"],
            ["click", "chooses the row; it does not go on"], ["keys", "Up and Down choose, stopping at the ends · the first press chooses the first row · Enter chooses the focused row when nothing is chosen, then presses the primary button"], ["first focus", "the rows, as one stop, with the ring on the chosen row or the first · Tab goes on to the buttons"], ["Esc", "back to the topic list, as on every step"]]}
          tokens={[{ tok: "--tasty-surface-raised", use: "card and row ground", color: "var(--tasty-surface-raised)" }, { tok: "--tasty-border-control-raised", use: "row edge at rest", color: "var(--tasty-border-control-raised)" }, { tok: "--tasty-overlay-hover", use: "hover wash; edge text-muted-raised, text text-on-active" }, { tok: "--tasty-surface-active", use: "chosen row", color: "var(--tasty-surface-active)" }, { tok: "--tasty-tutorial-topic-selected-border", use: "chosen row edge, as in the topic picker" }, { tok: "--tasty-accent-primary-on-active", use: "check of the chosen row", color: "var(--tasty-accent-primary-on-active)" }, { tok: "--tasty-border-focus", use: "focus ring, 2px, 1 off the row", color: "var(--tasty-border-focus)" }]} />
      </Spec>

      <Spec id="tutorial-network-profile" title="Choose your master — attach profiles, then check"
        when={<>Shown only when this computer is not the master. The rows are the situation card's rows with an attach profile in them: <b>name and label</b>, then the <b>target</b> in mono. <b>Check</b> takes the primary place that <b>Next</b> has elsewhere, so the card always has one primary button. An <b>inactive</b> profile stays in the list and cannot be chosen: hiding it would leave you looking for a profile you made.</>}>
        <Pair render={() => <ProfileCard picked="studio-master" />} />
        <Views>
          <States name="tutorial-network-profile-states">
            <State name="tutorial-network-profile-loading" label="reading the profiles"><ProfileCard loading /></State>
            <State name="tutorial-network-profile-empty" label="no attach profiles"><ProfileCard empty /></State>
            <State name="tutorial-network-profile-unreadable" label="error: the profiles cannot be read"><ProfileCard unreadable reason="Permission denied (os error 13)" /></State>
            <State name="tutorial-network-profile-none" label="nothing chosen · one inactive profile"><ProfileCard /></State>
            <State name="tutorial-network-profile-hover" label="hover"><ProfileCard state="hover" stateRow="desk" /></State>
            <State name="tutorial-network-profile-many" label="more rows than fit — only the list scrolls"><ProfileCard list={MANY} picked="desk" /></State>
            <State name="tutorial-network-profile-long" label="long name, label and target"><ProfileCard list={[LONG, ...PROFILES]} picked={LONG.name} /></State>
            <State name="tutorial-network-profile-short" label="short window — the list gives up height"><ProfileCard list={MANY} picked="desk" maxHeight="var(--tasty-size-300)" /></State>
            <State name="tutorial-network-profile-narrow" label="narrow window — 240 wide"><Narrow><ProfileCard list={[LONG, ...PROFILES]} picked="desk" /></Narrow></State>
          </States>
          <View wide name="tutorial-network-profile-languages" label="en · ko · ja · zh-Hans"><FourLangs render={(l) => <ProfileCard lang={l} picked="desk" />} /></View>
        </Views>
        <Meta
          specs={[["list cap", "--tasty-tutorial-profile-list-max-height"], ["scrolling", "the list is the card's only scroller; title, body, status line and buttons stay"], ["short window", "the list gives up height first, down to two rows; below that the list opens to its full height and the card's middle scrolls instead, so there is never a scroller inside a scroller"], ["name", "13 / 500 · one line, cut at the end"], ["label", "11 · up to 40% of the line, cut first · absent when the profile has none"], ["target", "mono 11 · one line, cut at the end"], ["tooltip", "name · label · target in full"], ["inactive", "disabled inks, Tag inactive (remote_attach.inactive), skipped by Up and Down; the Tag takes the check slot's place"], ["keys and focus", "as the situation card; Enter with a chosen row presses Check"], ["loading, empty", "a status line takes the list's place; no CenterState, which sits on crust, mantle and base only"]]}
          tokens={[{ tok: "--tasty-text-muted-raised", use: "label and target", color: "var(--tasty-text-muted-raised)" }, { tok: "--tasty-text-disabled", use: "inactive profile" }, { tok: "--tasty-border-strong", use: "inactive row edge", color: "var(--tasty-border-strong)" }]} />
      </Spec>

      <Spec id="tutorial-network-connect" title="Check and connect — the status line"
        when={<>One <b>status line</b> above the buttons says what the lesson sees: a 14px mark and one sentence. A computer that answers “not the master” gave a <b>normal answer</b>, so it takes the info mark and the primary button stays <b>Check</b>. A computer that cannot be reached is an <b>error</b>: alert mark, the reason in mono under it, and <b>Retry</b>. While a request runs, <b>Cancel</b> stands where Back was and Topics leaves the row, so there is one way to stop it and one meaning for each button.</>}>
        <Pair render={(theme) => <ProfileCard picked="studio-master" check={theme === "mocha" ? "running" : "unreachable"} elapsed={12} />} />
        <Views>
          <States name="tutorial-network-check-states">
            <State name="tutorial-network-check-running" label="checking — the other rows are locked"><ProfileCard picked="studio-master" check="running" /></State>
            <State name="tutorial-network-check-ok" label="it is the master — Next"><ProfileCard picked="studio-master" check="ok" /></State>
            <State name="tutorial-network-check-not-master" label="answer: not a master"><ProfileCard picked="desk" check="not-master" /></State>
            <State name="tutorial-network-check-no-connected" label="answer: no computer connected"><ProfileCard picked="desk" check="no-connected" /></State>
            <State name="tutorial-network-check-old-version" label="answer: Tasty is too old there"><ProfileCard picked="desk" check="old-version" /></State>
            <State name="tutorial-network-check-unreachable" label="error: no connection, short reason"><ProfileCard picked="desk" check="unreachable" reason="ssh: connect to host desk port 22: Connection refused" /></State>
            <State name="tutorial-network-check-timed-out" label="error: no answer in time"><ProfileCard picked="desk" check="timed-out" /></State>
            <State name="tutorial-network-check-long" label="long name and long reason — reason cut at three lines"><ProfileCard list={[LONG]} picked={LONG.name} check="unreachable" /></State>
            <State name="tutorial-network-prepare" label="practice workspace on the master"><PrepareCard /></State>
            <State name="tutorial-network-creating" label="creating it"><PrepareCard state="creating" /></State>
            <State name="tutorial-network-connecting" label="connecting to it, 14 seconds in"><PrepareCard state="connecting" elapsed={14} /></State>
            <State name="tutorial-network-open" label="connected — Next"><PrepareCard state="open" /></State>
            <State name="tutorial-network-open-failed" label="error: not opened — Retry"><PrepareCard state="failed" /></State>
            <State name="tutorial-network-target-changed" label="error: the longest known cause, whole"><PrepareCard state="failed" why="net_why_target_changed" /></State>
            <State name="tutorial-network-target-changed-narrow" label="narrow window — 240 wide"><Narrow><PrepareCard state="failed" why="net_why_target_changed" /></Narrow></State>
          </States>
          <View wide name="tutorial-network-connect-languages" label="en · ko · ja · zh-Hans"><FourLangs render={(l) => <ProfileCard lang={l} picked="desk" check="no-connected" />} /></View>
          <View wide name="tutorial-network-connecting-languages" label="creating, en · ko · ja · zh-Hans"><FourLangs render={(l) => <PrepareCard lang={l} state="creating" />} /></View>
          <View wide name="tutorial-network-open-failed-languages" label="a known cause, en · ko · ja · zh-Hans"><FourLangs render={(l) => <PrepareCard lang={l} state="failed" why="net_why_target_changed" />} /></View>
        </Views>
        <Meta
          specs={[["place", "between the scrolling part and the buttons; it never scrolls away"], ["mark", "14 · wait Spinner · done check · answer info · error alertTriangle"], ["sentence", "11 · wraps · a name in it is mono 600 and may break anywhere, so it is never cut"], ["time waited", "mono 11 at the end, from 10 seconds on, with the pending chip's units (12s · 1m 04s)"], ["reason", "mono 11 · as the other side wrote it · three lines, then cut · the tooltip holds the whole text"], ["known cause", "in place of the reason: a translated sentence with what to do, UI face 11, the second line's ink, never cut"], ["primary button", "Check → Next once the master is confirmed · Retry after an error · Create workspace on the next step"], ["choosing another row", "clears the answer and puts Check back"], ["Cancel", "drops the request and leaves the card and the chosen row as they were"], ["Esc while a request runs", "back to the topic list, and the request is dropped"]]}
          tokens={[{ tok: "--tasty-spinner-indicator", use: "wait", color: "var(--tasty-spinner-indicator)" }, { tok: "--tasty-accent-success-raised", use: "done", color: "var(--tasty-accent-success-raised)" }, { tok: "--tasty-accent-info-raised", use: "answer", color: "var(--tasty-accent-info-raised)" }, { tok: "--tasty-accent-danger", use: "error mark; its sentence stays text-primary", color: "var(--tasty-accent-danger)" }, { tok: "--tasty-text-secondary-raised", use: "waiting sentence, second line" }, { tok: "--tasty-text-muted-raised", use: "reason, time waited" }]} />
      </Spec>

      <Spec id="tutorial-network-command" title="Command block — copy it, run it yourself"
        when={<>Tasty hands the command over and you run it. The block is a <b>recessed box</b> on the raised card, the same step down a code run takes there. A <b>command</b> has the terminal glyph and mono text that <b>wraps</b>: a command you cannot see whole is one you cannot check. A <b>message for an AI agent</b> has the agent glyph and the UI face, with its commands as code runs. Both blocks are open, the message first.</>}>
        <Pair render={() => <CommandCard step="hand" />} />
        <Views>
          <States name="tutorial-network-command-states">
            <State name="tutorial-network-command-short" label="one command, copy button at rest"><CommandCard step="configure" /></State>
            <State name="tutorial-network-command-hover" label="hover on copy"><CommandCard step="runner" copyState="hover" /></State>
            <State name="tutorial-network-command-copied" label="copied — for 2 seconds"><CommandCard step="runner" copied /></State>
            <State name="tutorial-network-command-replace" label="parts to replace"><CommandCard step="register" /></State>
            <State name="tutorial-network-command-real" label="a real setting — info notice above the command"><CommandCard step="role" /></State>
            <State name="tutorial-network-command-narrow" label="narrow window — 240 wide"><Narrow><CommandCard step="hand" /></Narrow></State>
          </States>
          <View wide name="tutorial-network-command-languages" label="message and command, en · ko · ja · zh-Hans"><FourLangs render={(l) => <CommandCard step="hand" lang={l} />} /></View>
          <View wide name="tutorial-network-command-replace-languages" label="parts to replace, en · ko · ja · zh-Hans"><FourLangs render={(l) => <CommandCard step="register" lang={l} />} /></View>
        </Views>
        <Meta
          specs={[["block", "padding 4 / 4 / 4 / 8 · radius 4 · no edge"], ["glyph", "14 · terminal for a command · agent for a message"], ["text", "11 · command mono, message in the UI face"], ["long command", "wraps at spaces, and inside a word when one is wider than the block · no sideways scroll"], ["copy button", "IconButton sm, copy glyph, one per block, top end · tooltip Copy"], ["what is copied", "the original single line, without the wrapping; a message keeps the backticks around its commands"], ["copied", "check glyph and the tooltip Copied for 2 seconds, then the copy glyph again · read out once · another copy starts the 2 seconds again"], ["parts to replace", "angle brackets kept, 600, warning ink, and the line under the block names them"]]}
          tokens={[{ tok: "--tasty-ui-code-bg-on-raised", use: "block fill", color: "var(--tasty-ui-code-bg-on-raised)" }, { tok: "--tasty-ui-code-bg", use: "code run inside a message", color: "var(--tasty-ui-code-bg)" }, { tok: "--tasty-accent-agent", use: "agent glyph", color: "var(--tasty-accent-agent)" }, { tok: "--tasty-accent-warning-raised", use: "part to replace", color: "var(--tasty-accent-warning-raised)" }, { tok: "--tasty-accent-success-raised", use: "copied check", color: "var(--tasty-accent-success-raised)" }]} />
        <Do><b>Do</b> put what a command changes above it, never under it: the info notice for a setting that stays, the warning notice for work that will start.</Do>
      </Spec>

      <Spec id="tutorial-network-practice" title="Practice check — waiting, done, failed"
        when={<>The status line of a command step follows the real state of the network and turns <b>done</b> by itself; <b>Next</b> is enabled then, and the lesson never moves on alone. Waiting shows the Spinner, and from 10 seconds on the time, so a long wait does not read as a stopped screen. The result step names the computer that ran the task, the master included.</>}>
        <Pair render={(theme) => (theme === "mocha" ? <CommandCard step="runner" waiting={3} elapsed={14} /> : <CommandCard step="where" state="machine" />)} />
        <Views>
          <States name="tutorial-network-practice-states">
            <State name="tutorial-network-practice-reading" label="reading the state"><CommandCard step="runner" state="reading" /></State>
            <State name="tutorial-network-practice-one-task" label="one waiting task will start too"><CommandCard step="runner" waiting={1} /></State>
            <State name="tutorial-network-practice-done" label="done — Try it leaves the row"><CommandCard step="runner" state="done" /></State>
            <State name="tutorial-network-practice-none-connected" label="set up, but nothing connected yet"><CommandCard step="configure" elapsed={72} /></State>
            <State name="tutorial-network-practice-run" label="waiting for the run"><CommandCard step="where" /></State>
            <State name="tutorial-network-practice-master" label="the master ran it"><CommandCard step="where" state="master" /></State>
            <State name="tutorial-network-practice-long" label="long computer name"><CommandCard step="where" state="machine" machine="render-node-second-floor-east-rack-04.internal.example.com" /></State>
            <State name="tutorial-network-practice-failed" label="the run failed"><CommandCard step="where" state="failed" /></State>
            <State name="tutorial-network-practice-unreadable" label="the run's state cannot be read"><CommandCard step="where" state="unreadable" /></State>
            <State name="tutorial-network-practice-runner-unreadable" label="the runner's state cannot be read"><CommandCard step="runner" state="unreadable" /></State>
            <State name="tutorial-network-practice-short" label="short window — the middle scrolls"><CommandCard step="hand" maxHeight="var(--tasty-size-256)" /></State>
          </States>
          <View wide name="tutorial-network-practice-languages" label="waiting tasks, en · ko · ja · zh-Hans"><FourLangs render={(l) => <CommandCard step="runner" waiting={3} lang={l} />} /></View>
          <View wide name="tutorial-network-practice-result-languages" label="result, en · ko · ja · zh-Hans"><FourLangs render={(l) => <CommandCard step="where" state="machine" lang={l} />} /></View>
        </Views>
        <Meta
          specs={[["order", "step number · title · body · notice · blocks · status line · buttons"], ["scrolls", "title, body, notice and blocks together; the step number, status line and buttons stay"], ["buttons", "Try it · Topics · Back · Next, wrapping when narrow · Try it, Back and Cancel are secondary on the raised ground, so their box shows · Try it leaves the row once done"], ["before the command", "the runner step waits for the number of waiting tasks, the hand-over step for the runs already there · while that is read or cannot be read, no notice, message, command or Try it; the status line alone says why"], ["waiting tasks", "warning notice above the command; absent at 0 and once the runner is on"], ["result", "the computer's name, mono 600, in the sentence; the second line is the existing Done line"], ["failed", "error mark, no Retry: Back leads to the command"]]}
          tokens={[{ tok: "--tasty-tint-warning-bg", use: "waiting tasks notice" }, { tok: "--tasty-tint-warning-border", use: "its edge" }, { tok: "--tasty-tint-info-bg", use: "real setting notice" }, { tok: "--tasty-tint-info-border", use: "its edge" }]} />
      </Spec>

      <Spec id="tutorial-network-in-place" title="A command step in place"
        when={<>Command steps stay up while you use the practice terminal, so the card must not sit on the prompt. It follows the callout's order, below, above, right, left. When no side has room, which is usual for a terminal that fills the window, it stands <b>inside the terminal's top end corner</b>, space-md in from the marker and without a tail. A shell writes from the left and works its way down, so the corner is the part least in use.</>}>
        <Stage variant="solo" style={{ ...stage, overflowX: "auto" }}><PlacedStep /></Stage>
        <Meta
          specs={[["steps", "those with a command, a message or a run to wait for"], ["marker", "the practice terminal, glow; the dim covers what is outside it"], ["pointer", "the card takes clicks; everything around it reaches the terminal"], ["step number", "counts inside the branch: 8, 11 and 4 steps · a step that is skipped keeps its number, so the total never changes on the way"], ["dots", "none in this lesson; the number alone, on every branch"]]} />
      </Spec>

      <Spec id="tutorial-network-picture" title="Picture card — for one computer"
        when={<>With a single computer there is nothing to try, so four pictures tell the story. The card is the callout at a second width, <b>680</b>, centred without a tail over the dimmed window. The picture is a capture of the Tasty window in the current theme, and it is an image: no hover, no pointer. Title, picture, body, in the callout's order.</>}>
        <Stage variant="solo" style={{ ...stage, display: "grid", justifyItems: "center" }}><PictureCard scene="center" /></Stage>
        <Views>
          <View wide name="tutorial-network-picture-mocha" label="dark theme — the dark picture"><div data-theme="mocha" style={{ padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)" }}><PictureCard scene="join" /></div></View>
          <View wide name="tutorial-network-picture-latte" label="light theme — the light picture"><div data-theme="latte" style={{ padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)" }}><PictureCard scene="hand" /></div></View>
          <View wide name="tutorial-network-picture-result" label="the last scene — Done"><PictureCard scene="result" /></View>
          <View wide name="tutorial-network-picture-scaled" label="narrower window — 520 wide, the picture shrinks"><PictureCard scene="join" width="var(--tasty-size-520)" /></View>
          <View wide name="tutorial-network-picture-cut" label="narrow window — 360 wide, the picture stops at 440 and its right side is cut"><PictureCard scene="result" width="var(--tasty-size-360)" /></View>
          <View wide name="tutorial-network-picture-languages" label="en · ko · ja · zh-Hans"><FourLangs render={(l) => <PictureCard scene="center" lang={l} width="100%" />} /></View>
        </Views>
        <Meta
          specs={[["card width", "--tasty-tutorial-picture-card-width"], ["narrow window", "the window minus space-lg on each side"], ["picture", "16:9, the card's inner width (646) · 1px border-frame · radius 4 · clipped"], ["smallest picture", "--tasty-tutorial-picture-min-width"], ["capture", "a 640 × 360 window saved at 1280 × 720 · English UI · made-up computer names, user names and paths"], ["files", "four scenes × dark and light; the theme's is_light picks the file, custom themes included"], ["short window", "title, picture and body scroll together; the step number and buttons stay"], ["a11y", "role img · its alternative text is net_pic_*_alt"]]}
          tokens={[{ tok: "--tasty-border-frame", use: "picture frame", color: "var(--tasty-border-frame)" }, { tok: "--tasty-shadow-modal", use: "card lift, as every callout" }]} />
      </Spec>

      <Spec id="tutorial-network-copy" title="Network lesson copy — new tutorial keys in four languages"
        when={<>The new <code>tutorial.*</code> keys of the lesson. en is the source; ko, ja and zh-Hans are the Codex translations (zh-Hans by the glossary). Button labels, the Done line and the inactive mark reuse the app's existing keys.</>}>
        <Meta specs={Object.keys(NETWORK_COPY.en).map((k) => [k, LANGS.map((l) => NETWORK_COPY[l][k]).join("  ·  ")])} />
      </Spec>
    </Section>
  );
}
