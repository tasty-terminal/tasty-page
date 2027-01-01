// Tasty UI kit — skills on Tasty Hub (2027-01-01): find a skill, open its download in the browser, or ask an agent that
// is already running to install it.
//   HUB_SKILLS        the sample list: one item per skill and language, and two older items with neither a file nor a language
//   HUB_AGENTS        the sample agent sessions a request can go to
//   skillInstruction  the text an agent is given. It is made of the name, the language code, the version and the download
//                     address, and of nothing else: the skill's own text is never read
//   HubSkillRow       one item. HubSkills: the list, in hub_list.jsx's frame
//   AskAgentPopup     the popup inside the Skills window: ask · noAgent · sending · failed
//   useHubSkills      the simulated hub, browser and agent behind a live window: nothing leaves the page
// view: closed · loading · list · noMatch · empty · failed (reason). Nothing is fetched while it is closed: opening the
// window contacts nothing, and only the Find button does. A list request asks for a page of the list and nothing else.
// Tasty downloads no skill and installs none. Download hands the file's address to the browser, Open source hands it the
// item's page, and Ask agent sends the instruction to a session. A sent request is not an installed skill, and the popup
// and the row both say so.
// Copy: hub_skills_copy.js (hub.skills.*), the two reason sentences from hub_themes_copy.js. No tokens of its own.
import React from "react";
import { Button, Icon, Select, Tag } from "../../../components/index.js";
import { HUB_WAIT_MS, HubArea, HubDot, HubProgress, HubRow, MUTED, ONE_LINE, SECTION_HEADING, useHubSearch } from "./hub_list.jsx";
import { hk } from "./hub_skills_copy.js";
import { ht } from "./hub_themes_copy.js";
import { StatusLine } from "./plugin_auth.jsx";
import { Col, Notice, SharePopup } from "./settings_share_parts.jsx";

// ── Samples ────────────────────────────────────────────────────────────────
// What the hub's list says of a skill: id, name, summary, author, languageCode and latest { version, skillUrl,
// file { downloadUrl } }. A skill is one Markdown file, and downloadUrl is that file's address. A skill in four languages
// is four items with one id. An older item has latest.skillUrl alone.
// Every address is on hub.example, which is nobody's.
const HUB = "https://hub.example";
const item = (id, languageCode, version, author, name, summary) => ({ id, name, summary, author, languageCode,
  latest: { version, skillUrl: `${HUB}/skills/${id}/${languageCode}`, file: { downloadUrl: `${HUB}/files/skills/${id}/${version}/${id}-${languageCode}.md` } } });
const older = (id, version, author, name, summary) => ({ id, name, summary, author, latest: { version, skillUrl: `${HUB}/skills/${id}` } });
const LONG_AUTHOR = "observatory-documentation-working-group";
export const HUB_SKILLS = [
  item("commit-messages", "en", "1.4.0", "mina", "Commit message writer", "Writes a commit message from the staged diff, in the repository's own convention."),
  item("commit-messages", "ko", "1.4.0", "mina", "커밋 메시지 작성", "스테이징된 변경 내용을 읽고 저장소 규칙에 맞는 커밋 메시지를 씁니다."),
  item("commit-messages", "ja", "1.4.0", "mina", "コミットメッセージ作成", "ステージ済みの差分から、リポジトリの規約に沿ったコミットメッセージを書きます。"),
  item("commit-messages", "zh-Hans", "1.4.0", "mina", "提交信息撰写", "根据已暂存的改动，按仓库约定撰写提交信息。"),
  item("review-checklist", "en", "2.1.0", "oakfield", "Code review checklist", "Reviews a change against a checklist: tests, error paths, naming and leftovers."),
  item("review-checklist", "ko", "2.1.0", "oakfield", "코드 리뷰 체크리스트", "테스트, 오류 처리, 이름, 남은 흔적을 점검 목록에 따라 검토합니다."),
  item("review-checklist", "ja", "2.1.0", "oakfield", "コードレビューチェックリスト", "テスト、エラー処理、命名、消し忘れをチェックリストに沿って確認します。"),
  item("review-checklist", "zh-Hans", "2.1.0", "oakfield", "代码审查清单", "按清单审查改动：测试、错误处理、命名和遗留内容。"),
  item("release-notes", "en", "0.9.2", "haneul", "Release notes drafter", "Drafts release notes from the commits since the last tag, grouped by kind."),
  item("release-notes", "ko", "0.9.2", "haneul", "릴리스 노트 초안", "마지막 태그 이후의 커밋을 종류별로 묶어 릴리스 노트 초안을 만듭니다."),
  item("release-notes", "ja", "0.9.2", "haneul", "リリースノート下書き", "前回のタグ以降のコミットを種類ごとにまとめ、リリースノートの下書きを作ります。"),
  item("release-notes", "zh-Hans", "0.9.2", "haneul", "发行说明草稿", "将上次标签之后的提交按类别整理，起草发行说明。"),
  item("migration-planner", "en", "10.12.104", LONG_AUTHOR, "Step-by-step migration planner for large repositories with many services and shared libraries",
    "Plans a migration in small steps that each build and pass tests, and writes the order, the risks and the way back for every step."),
  item("migration-planner", "ko", "10.12.104", LONG_AUTHOR, "여러 서비스와 공유 라이브러리가 있는 큰 저장소를 위한 단계별 마이그레이션 계획 도우미",
    "각 단계가 빌드되고 테스트를 통과하도록 마이그레이션을 작게 나누고, 단계마다 순서와 위험, 되돌리는 방법을 적습니다."),
  item("migration-planner", "ja", "10.12.104", LONG_AUTHOR, "多数のサービスと共有ライブラリを持つ大規模リポジトリ向けの段階的な移行計画ツール",
    "各ステップがビルドとテストを通るように移行を小さく分け、ステップごとに順序、リスク、戻し方を書き出します。"),
  item("migration-planner", "zh-Hans", "10.12.104", LONG_AUTHOR, "面向包含众多服务和共享库的大型仓库的分步迁移规划工具",
    "将迁移拆分为每一步都能构建并通过测试的小步骤，并写明每一步的顺序、风险和回退方法。"),
  item("test-plan", "en", "1.0.3", "tiler", "Test plan builder", "Lists the cases a change needs, from the usual path to the ways it can fail."),
  item("log-triage", "en", "0.7.1", "surveyor", "Log triage", "Reads a long log, groups repeated errors and points at the first one."),
  item("api-reference", "en", "1.2.0", "oakfield", "API reference writer", "Writes reference pages from public types and their doc comments."),
  item("changelog-keeper", "en", "1.1.0", "mina", "Changelog keeper", "Keeps the changelog file in step with merged changes."),
  item("shell-review", "en", "0.4.2", "potter", "Shell script reviewer", "Finds quoting, exit code and portability problems in shell scripts."),
  item("sql-migrations", "en", "2.0.1", "lin", "SQL migration reviewer", "Checks a migration for locks, missing indexes and steps that cannot be undone."),
  item("incident-summary", "en", "1.3.0", "kotaro", "Incident summary", "Turns a timeline of notes into a short incident report."),
  item("dependency-upgrades", "en", "1.0.8", "tiler", "Dependency upgrade guide", "Upgrades one dependency at a time and reads its changelog for breaking changes."),
  item("doc-style", "ko", "0.3.0", "haneul", "문서 문체 다듬기", "문서의 문체를 하나로 맞추고 어색한 번역 투를 고칩니다."),
  item("keigo-check", "ja", "1.0.0", "kotaro", "敬語チェック", "ユーザー向け文言の敬語と表記ゆれを確認します。"),
  item("term-consistency", "zh-Hans", "1.1.0", "lin", "术语统一", "按术语表统一界面文案中的用词。"),
  older("pr-description", "0.2.0", "surveyor", "Pull request description", "Writes a pull request description from the branch's commits."),
  older("todo-sweeper", "0.1.4", "potter", "TODO sweeper", "Lists leftover TODO comments and who wrote them."),
];
// The agent sessions that can take a request: the plugin's name and the workspace the session runs in.
export const HUB_AGENTS = [
  { id: "claude-api-server", plugin: "Claude Code", workspace: "api-server" },
  { id: "codex-web-client", plugin: "Codex", workspace: "web-client" },
  { id: "claude-docs", plugin: "Claude Code", workspace: "docs" },
];
export const agentLabel = (a) => a.plugin + " · " + a.workspace;
// A language's own name, as the setup wizard and Settings › General list them.
export const HUB_SKILL_LANG_NAMES = { en: "English", ko: "한국어", ja: "日本語", "zh-Hans": "简体中文" };

// One item's identity in the list: its id and its language, "none" for an older item.
export const skillKey = (s) => s.id + ":" + (s.languageCode || "none");
// An older item has no file, so it can only be opened on Tasty Hub.
export const isOlderSkill = (s) => !s.latest.file;
// What an agent is asked to do, in lang. A pure function of four list values: name, language code, version, download
// address. It reads nothing else, and never the skill's own text.
export const skillInstruction = (skill, lang = "en") =>
  hk("instruction", lang, [skill.name, skill.languageCode, skill.latest.version, skill.latest.file.downloadUrl]);

const MONO = { fontFamily: "var(--tasty-font-mono)" };
const FOCUS = { outline: "var(--tasty-focus-ring-width) solid var(--tasty-border-focus)", outlineOffset: "var(--tasty-focus-ring-offset)" };
// The Select's own focus look (Select.jsx), for a frame.
const SELECT_FOCUS = { borderColor: "var(--tasty-border-focus)", boxShadow: "0 0 0 var(--tasty-border-width) var(--tasty-border-focus)" };
// Under a StatusLine, from where its text starts.
const UNDER_LINE = { ...MUTED, paddingLeft: "calc(var(--tasty-icon-size-sm) + var(--tasty-space-xs))", overflowWrap: "anywhere" };

// ── One skill ──────────────────────────────────────────────────────────────
// s: the hub's values and what the row says of the last press (note):
//   opened      the browser took the address: an info line
//   openFailed  the browser could not be opened: a danger line, the address, Try again and Copy link. copied: the link
//               was copied, said beside the buttons. what: "download" | "source", the press Try again repeats
//   sent        an agent took the request: an info line, the session and the line that says nothing is installed yet
// allLanguages: the list shows every language, so each row names its own in a Tag. An older item has none and says so.
// The name and the summary are in the skill's language, the buttons and the lines under the row in the app's.
const NO_OP = { download() {}, source() {}, ask() {}, retry() {}, copy() {} };
export function HubSkillRow({ s, lang = "en", allLanguages = false, on = NO_OP }) {
  const old = isOlderSkill(s);
  const { note } = s;
  return (
    <HubRow wrap lang={s.languageCode} data-hub-skill={skillKey(s)} data-hub-skill-state={note ? note.kind : "rest"} name={s.name} summary={s.summary}
      tags={allLanguages && <span lang={lang} style={{ flex: "none", display: "inline-flex" }}>{s.languageCode ? <Tag mono>{s.languageCode}</Tag> : <Tag>{hk("unspecified", lang)}</Tag>}</span>}
      meta={<>
        <span style={ONE_LINE}>{s.author}</span>
        <HubDot />
        <span style={{ flex: "none", ...MONO }}>{s.latest.version}</span>
      </>}
      actions={<span lang={lang} style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)" }}>
        {old ? <Button variant="secondary" size="sm" data-hub-source="" leadingIcon={<Icon name="globe" />} onClick={() => on.source(s)}>{hk("open_source", lang)}</Button> : (
          <>
            <Button variant="secondary" size="sm" data-hub-download="" leadingIcon={<Icon name="download" />} onClick={() => on.download(s)}>{hk("download", lang)}</Button>
            <Button variant="ghost" size="sm" data-hub-ask="" leadingIcon={<Icon name="agent" />} onClick={() => on.ask(s)}>{hk("ask_agent", lang)}</Button>
          </>
        )}
      </span>}
      below={!note ? null : note.kind === "opened" ? <div lang={lang} role="status" data-hub-note="opened"><StatusLine tone="info" small>{hk("opened", lang)}</StatusLine></div>
        : note.kind === "sent" ? (
          <div lang={lang} role="status" data-hub-note="sent" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-label-detail-gap)" }}>
            <StatusLine tone="info" small>{hk("sent", lang)}</StatusLine>
            {note.agent && <span style={UNDER_LINE}>{agentLabel(note.agent)}</span>}
            <span style={UNDER_LINE}>{hk("notice", lang)}</span>
          </div>
        ) : (
          <div lang={lang} data-hub-note="openFailed" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
            <div role="alert"><StatusLine tone="danger" small>{hk("open_failed", lang)}</StatusLine></div>
            <span data-hub-url="" style={{ ...UNDER_LINE, ...MONO, userSelect: "text" }}>{note.url}</span>
            <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--tasty-space-sm)" }}>
              <Button variant="secondary" size="sm" data-hub-retry="" onClick={() => on.retry(s)}>{hk("try_again", lang)}</Button>
              <Button variant="ghost" size="sm" data-hub-copy="" leadingIcon={<Icon name="copy" />} onClick={() => on.copy(s)}>{hk("copy_link", lang)}</Button>
              {note.copied && <span role="status" data-hub-copied=""><StatusLine tone="success" small>{hk("copied", lang)}</StatusLine></span>}
            </div>
          </div>
        )} />
  );
}

// ── The list ───────────────────────────────────────────────────────────────
// view and the search line's props go to HubArea. rows: the page's items, each with its note. on: { download, source, ask,
// retry, copy }, each given the item. The heading names the list that is asked for: the app's language, or all of them.
export function HubSkills({ lang = "en", rows = [], allLanguages = false, on = NO_OP, ...area }) {
  return (
    <HubArea {...area} lang={lang} copy={(name) => hk(name, lang)} emptyGlyph="layers"
      heading={<div style={SECTION_HEADING}>{allLanguages ? hk("all_languages", lang) : HUB_SKILL_LANG_NAMES[lang] || lang}</div>}
      intro={<p style={{ ...MUTED, maxWidth: "var(--tasty-measure-md)" }}>{hk("intro", lang)}</p>}>
      {rows.map((s) => <HubSkillRow key={skillKey(s)} s={s} lang={lang} allLanguages={allLanguages} on={on} />)}
    </HubArea>
  );
}

// ── Ask an agent ───────────────────────────────────────────────────────────
// A popup inside the Skills window (SharePopup; the window puts it in a WindowLayer, which holds the keys).
//   ask      the session (Select, first focus), the instruction, the line that says sending installs nothing, Cancel and Send
//   noAgent  no session can take it: the message alone, Send disabled, the focus on Cancel
//   sending  the spinner in the footer, every control disabled, Esc does nothing
//   failed   the popup stays as it was with a danger line, and Send reads Try again
// The instruction is read-only and is all that is sent: the name, the language code, the version and the download address.
// The popup is never wider than its window without the space around it. Its instruction scrolls inside its own box.
// showFocus: a frame draws the focus where it stands as the popup opens.
const LABEL = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-secondary)" };
const INSTRUCTION = { boxSizing: "border-box", maxHeight: "calc(4 * var(--tasty-control-height))", overflowY: "auto", padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderRadius: "var(--tasty-radius)",
  background: "var(--tasty-input-readonly-bg)", border: "var(--tasty-border-width) solid var(--tasty-input-readonly-border)", color: "var(--tasty-input-readonly-fg)",
  ...MONO, fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", whiteSpace: "pre-wrap", overflowWrap: "anywhere", userSelect: "text" };
const POPUP_BOX = { display: "flex", flexDirection: "column", width: "var(--tasty-info-modal-width)", maxWidth: "100%", maxHeight: "100%", minWidth: 0, minHeight: 0 };
export function AskAgentPopup({ lang = "en", skill, agents = HUB_AGENTS, agent, phase = "ask", showFocus = false, onAgent = () => {}, onCancel, onSend }) {
  const id = React.useId();
  const busy = phase === "sending";
  const none = phase === "noAgent" || (!agents.length && !busy);
  const failed = phase === "failed";
  const to = agents.some((a) => a.id === agent) ? agent : agents[0]?.id;
  return (
    <div data-hub-ask-popup={none ? "noAgent" : phase} data-hub-ask-skill={skillKey(skill)} style={POPUP_BOX}>
      <SharePopup lang={lang} title={hk("ask_title", lang)} left={busy && <HubProgress>{hk("sending", lang)}</HubProgress>}
        actions={<>
          <Button variant="ghost" data-hub-ask-cancel="" data-first-focus={none ? "" : undefined} disabled={busy} style={none && showFocus ? FOCUS : undefined} onClick={onCancel}>{hk("cancel", lang)}</Button>
          <Button variant="primary" data-hub-ask-send="" disabled={none || busy} onClick={onSend}>{hk(failed ? "try_again" : "send", lang)}</Button>
        </>}>
        {none ? <Notice tone="info" title={hk("no_agent_title", lang)}>{hk("no_agent_hint", lang)}</Notice> : (
          <>
            <Col gap="var(--tasty-space-xs)">
              <label htmlFor={id + "target"} style={LABEL}>{hk("target", lang)}</label>
              <Select block id={id + "target"} data-hub-ask-target="" value={to} disabled={busy} style={showFocus ? SELECT_FOCUS : undefined}
                onChange={(e) => onAgent(e.target.value)} options={agents.map((a) => ({ value: a.id, label: agentLabel(a) }))} />
            </Col>
            <Col gap="var(--tasty-space-xs)">
              <span id={id + "text"} style={LABEL}>{hk("instruction_label", lang)}</span>
              <div className="tasty-scroll" role="textbox" aria-readonly="true" aria-multiline="true" aria-labelledby={id + "text"} tabIndex={0} data-hub-ask-instruction="" style={INSTRUCTION}>{skillInstruction(skill, lang)}</div>
            </Col>
            <StatusLine tone="info" small>{hk("notice", lang)}</StatusLine>
            {failed && <div role="alert" data-hub-ask-failed=""><StatusLine tone="danger" small>{hk("send_failed", lang)}</StatusLine></div>}
          </>
        )}
      </SharePopup>
    </div>
  );
}

// ── The simulated hub ──────────────────────────────────────────────────────
// appLang: the app's language, which the list is asked for at first · agents: the sessions that can take a request ·
// fail: what goes wrong next, read when a request starts: { list: "unreachable" | "server" | true, open: the browser can't
// be opened, send: the agent takes nothing }. Clearing it and pressing Try again gets through.
// onFailUsed(kind): a request has just gone wrong because of fail. A host clears fail.send there, so it fails once: the
// popup holds the keys while it is open, and Try again must get through without a press outside it.
// initialFilter: "app" | "all" · initialAsk: the popup a frame opens with, { key, phase, agent }.
// Every request is written down in requests, in the order it was made, and each kind is its own:
//   { kind: "list", query, page, languageCode (null for every language), ok }     a page of the list, and nothing else
//   { kind: "download", id, languageCode, url, ok }                               latest.file.downloadUrl, to the browser
//   { kind: "source", id, languageCode: null, url, ok }                           latest.skillUrl, to the browser
//   { kind: "send", id, languageCode, agent, instruction, ok }                    the instruction, to a session
// Nothing is written while the list is closed. Changing the filter then asks nothing; with the list open it asks for
// page 1 again. Copy link touches no clipboard and is no request.
// Returns boxRef for the window's own element, where the focus is looked for after a press took its button away.
const words = (s) => s.name + " " + s.summary + " " + s.author;
// The focus is lost: on nothing, on the page body, on an element that is gone or on a button that was disabled under it.
const focusLost = () => { const at = document.activeElement; return !at || at === document.body || !at.isConnected || !!at.disabled; };
export function useHubSkills({ appLang = "en", agents = HUB_AGENTS, fail = null, onFailUsed = null, initialFilter = "app", initialAsk = null } = {}) {
  const [filter, setFilterNow] = React.useState(initialFilter);
  const { area, found, reload } = useHubSearch(HUB_SKILLS, words, (s) => filter === "all" || s.languageCode === appLang);
  const [requests, setRequests] = React.useState([]);
  const [failed, setFailed] = React.useState(null); // the list's reason name
  const [notes, setNotes] = React.useState({}); // skillKey → note
  const [ask, setAsk] = React.useState(initialAsk); // { key, phase: "ask" | "sending" | "failed", agent }
  const failNow = React.useRef(fail);
  failNow.current = fail;
  const failUsed = React.useRef(onFailUsed);
  failUsed.current = onFailUsed;
  const asked = React.useRef("");
  const listBack = React.useRef(false);
  const timers = React.useRef([]);
  const backTo = React.useRef(null);
  const boxRef = React.useRef(null);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const log = (entry) => setRequests((r) => [...r, entry]);
  const note = (key, value) => setNotes((n) => ({ ...n, [key]: value }));

  // A list request. What a row said of its last press goes with the list it was said in.
  const list = (query, page, how = filter) => {
    const wrong = failNow.current?.list;
    const reason = wrong ? (wrong === "server" ? "server" : "unreachable") : null;
    asked.current = query;
    setFailed(reason);
    setNotes({});
    log({ kind: "list", query, page, languageCode: how === "all" ? null : appLang, ok: !reason });
    if (reason && failUsed.current) failUsed.current("list");
  };
  // A list request made from inside the list (a search, a page, Try again) can take its own button away: Try again goes
  // with the message, and a page button is disabled on the first and the last page. The focus then goes to the search
  // field, so the keys stay in the window. A request started from a language segment keeps the focus on the segment.
  const fromList = (fn) => (...args) => { listBack.current = true; fn(...args); };
  const setFilter = (value) => {
    if (value === filter) return;
    setFilterNow(value);
    if (area.view !== "closed") { list(asked.current, 1, value); reload(1); }
  };
  const shown = area.view === "closed" || area.view === "loading" ? area.view : failed ? "failed" : area.view === "noMatch" && !asked.current.trim() ? "empty" : area.view;

  // The browser. Tasty fetches nothing here: it hands the address over, and says whether the browser took it.
  const open = (s, what) => {
    const url = what === "download" ? s.latest.file.downloadUrl : s.latest.skillUrl;
    const ok = !failNow.current?.open;
    log({ kind: what, id: s.id, languageCode: s.languageCode ?? null, url, ok });
    if (!ok && failUsed.current) failUsed.current("open");
    backTo.current = { key: skillKey(s) };
    note(skillKey(s), { kind: ok ? "opened" : "openFailed", what, url });
  };
  const skill = ask && HUB_SKILLS.find((s) => skillKey(s) === ask.key);
  const agent = ask && (agents.find((a) => a.id === ask.agent) || agents[0]);
  const close = () => { backTo.current = { key: ask.key, ask: true }; setAsk(null); };
  const send = () => {
    if (!skill || !agent || ask.phase === "sending") return;
    const ok = !failNow.current?.send;
    const { key } = ask;
    log({ kind: "send", id: skill.id, languageCode: skill.languageCode, agent: agent.id, instruction: skillInstruction(skill, appLang), ok });
    if (!ok && failUsed.current) failUsed.current("send");
    setAsk((a) => ({ ...a, phase: "sending" }));
    timers.current.push(setTimeout(() => {
      if (!ok) { setAsk((a) => a && { ...a, phase: "failed" }); return; }
      backTo.current = { key, ask: true };
      note(key, { kind: "sent", agent });
      setAsk(null);
    }, HUB_WAIT_MS));
  };
  const on = {
    download: (s) => open(s, "download"),
    source: (s) => open(s, "source"),
    retry: (s) => open(s, notes[skillKey(s)]?.what || (isOlderSkill(s) ? "source" : "download")),
    copy: (s) => setNotes((n) => (n[skillKey(s)] ? { ...n, [skillKey(s)]: { ...n[skillKey(s)], copied: true } } : n)),
    ask: (s) => setAsk({ key: skillKey(s), phase: "ask", agent: agents[0]?.id }),
  };

  // A press that takes its own button away (Try again that got through), and a popup that closed: the focus goes to the
  // button that opened it, else to the row's first button, else, with the row gone, to the search field. Only a focus
  // that was lost moves. The popup's layer returns the focus to its opener first when that is still there.
  React.useEffect(() => {
    const to = backTo.current;
    if (!to) return;
    backTo.current = null;
    if (!focusLost()) return;
    const box = boxRef.current;
    const row = box?.querySelector(`[data-hub-skill="${CSS.escape(to.key)}"]`);
    ((to.ask && row?.querySelector("[data-hub-ask]")) || row?.querySelector("button:not([disabled])") || box?.querySelector("input"))?.focus({ preventScroll: true });
  }, [notes, ask]);
  // A request that failed enables the buttons again, and the focus that was lost while they were disabled goes to Try again.
  // A frame's pinned popup (initialAsk) moves no focus.
  React.useEffect(() => {
    if (!ask || ask === initialAsk || ask.phase !== "failed") return;
    if (!focusLost()) return;
    boxRef.current?.querySelector("[data-hub-ask-send]")?.focus({ preventScroll: true });
  }, [ask]);
  // The list's own requests (fromList above). Looked at when the request starts and again when it ends, as the button
  // can go at either time: Try again as loading starts, a page button as the new page is shown.
  React.useEffect(() => {
    if (!listBack.current) return;
    if (shown !== "loading") listBack.current = false;
    if (focusLost()) boxRef.current?.querySelector("input")?.focus({ preventScroll: true });
  }, [shown, area.page]);

  return {
    list: {
      ...area, view: shown, reason: failed ? ht("reason_" + failed, appLang) : "", allLanguages: filter === "all", on,
      rows: found.map((s) => ({ ...s, note: notes[skillKey(s)] })),
      onOpen: () => { list("", 1); area.onOpen(); },
      onSearch: fromList(() => { list(area.query, 1); area.onSearch(); }),
      onPage: fromList((p) => { list(asked.current, p); area.onPage(p); }),
      onRetry: fromList(() => { list(asked.current, area.page); reload(); }),
    },
    filter, setFilter,
    // the open popup's props, or null
    ask: skill ? { skill, agents, agent: agent?.id, phase: ask.phase, onAgent: (value) => setAsk((a) => a && { ...a, agent: value }), onCancel: close, onSend: send } : null,
    // Esc and a press outside do nothing while a request is on its way
    askBusy: !!ask && ask.phase === "sending",
    requests, boxRef,
  };
}
