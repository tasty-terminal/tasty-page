// Tasty Gallery — Overlays · Windows › Skills window: skills on Tasty Hub (2027-01-01).
// The window, its list by language, one skill's row in every state, the Ask an agent popup and the narrow window. Every frame
// is the live kit: ui_kits/terminal/overlays/skills_window.jsx and hub_skills.jsx, in hub_list.jsx's frame. Copy:
// hub_skills_copy.js. The live specimen simulates the hub, the browser and the agent sessions: nothing leaves the page.
import React from "react";
import { Button, Icon, Select, Switch } from "../../components/index.js";
import { Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { SkillsWindow } from "../../ui_kits/terminal/overlays/skills_window.jsx";
import { AskAgentPopup, HUB_AGENTS, HUB_SKILLS, HUB_SKILL_LANG_NAMES, HubSkills, isOlderSkill, skillKey } from "../../ui_kits/terminal/overlays/hub_skills.jsx";
import { hk, HUB_SKILLS_COPY, HUB_SKILLS_LANGS } from "../../ui_kits/terminal/overlays/hub_skills_copy.js";
import { ht } from "../../ui_kits/terminal/overlays/hub_themes_copy.js";
import { ToolsMenu, toolsItems } from "../../ui_kits/terminal/overlays/tools_menu.jsx";

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const noop = () => {};
const col = { display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", minWidth: 0 };
const cap = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };

// ── The sample's rows ───────────────────────────────────────────────
const of = (id, lang = "en", note) => ({ ...HUB_SKILLS.find((s) => s.id === id && s.languageCode === lang), ...(note ? { note } : null) });
const inLang = (lang) => HUB_SKILLS.filter((s) => s.languageCode === lang);
const OLDER = HUB_SKILLS.filter(isOlderSkill);
const COMMIT = "commit-messages", REVIEW = "review-checklist", RELEASE = "release-notes", LONG = "migration-planner";
const EN_PAGE = inLang("en").slice(0, 6);
// every language of one skill, a second skill in two, and the older items
const ALL_PAGE = [...HUB_SKILLS_LANGS.map((l) => of(COMMIT, l)), of(REVIEW, "en"), of(REVIEW, "ko"), ...OLDER];
const opened = (s) => ({ kind: "opened", what: isOlderSkill(s) ? "source" : "download" });
const openFailed = (s, copied) => ({ kind: "openFailed", what: isOlderSkill(s) ? "source" : "download", url: isOlderSkill(s) ? s.latest.skillUrl : s.latest.file.downloadUrl, copied });
const SENT = { kind: "sent", agent: HUB_AGENTS[0] };
const withNote = (s, note) => ({ ...s, note });
const askOf = (id, lang, phase = "ask") => ({ key: skillKey(of(id, lang)), phase, agent: HUB_AGENTS[0].id });

const Cap = ({ children }) => <span className="g-cap" style={cap}>{children}</span>;
// The shell every fixed frame stands in. It is a Stage, so its frames are left out of the page's HTML and are drawn when
// the shell scrolls near the viewport, or all at once with ?audit=1 or on the way to a #id (vendor/gallery/README.md,
// Hidden states). The View around it, with its data-view, and the Spec, with its id, are drawn at once, so both are
// found before any frame is. The stage's own layout is this shell's (flex, wrap, from the top, gap space-lg, radius);
// what differs is set here: the bg-app ground, space-lg around, no border.
const FRAMES = { padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", border: 0 };
const Frames = ({ children }) => <Stage style={FRAMES}>{children}</Stage>;
const Framed = ({ theme, label, children }) => (
  <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
    {label && <Cap>{label}</Cap>}
    {children}
  </div>
);

// The window's content column: bg-panel, as wide as the column gets. A frame is a picture, so what it holds is inert.
function HFrame({ theme, label, children }) {
  return (
    <Framed theme={theme} label={label}>
      <div inert="" style={{ width: "calc(var(--tasty-measure-xl) + 2 * var(--tasty-space-xl))", maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-plugins-add-pad-y) var(--tasty-space-xl) var(--tasty-plugins-add-pad-bottom)",
        background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </Framed>
  );
}
const List = (props) => <HubSkills onQuery={noop} {...props} />;
const both = (label, props) => <Frames>{THEMES.map(([l, t]) => <HFrame key={t} theme={t} label={l + " · " + label}><List {...props} /></HFrame>)}</Frames>;

// The whole window, once per theme. narrow: the window cut to a narrow screen.
function Win({ theme, label, narrow = false, ...props }) {
  return (
    <Framed theme={theme} label={label}>
      <div style={{ overflowX: "auto" }}>
        <div inert="" style={{ position: "relative", width: narrow ? "var(--tasty-narrow-window-specimen-width)" : "var(--tasty-plugins-window-width)", height: "var(--tasty-plugins-window-height)", pointerEvents: "none" }}>
          <SkillsWindow onClose={noop} still {...props} />
        </div>
      </div>
    </Framed>
  );
}
const wins = (label, props) => <Frames>{THEMES.map(([l, t]) => <Win key={t} theme={t} label={l + " · " + label} {...props} />)}</Frames>;

// The popup alone. The frame stands for the window, so nothing is drawn under a scrim.
function Pop({ theme, label, ...props }) {
  return (
    <Framed theme={theme} label={label}>
      <div inert="" style={{ display: "flex", justifyContent: "center", boxSizing: "border-box", width: "calc(var(--tasty-info-modal-width) + 2 * var(--tasty-space-lg))", maxWidth: "100%", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
        <AskAgentPopup skill={of(COMMIT)} agents={HUB_AGENTS} agent={HUB_AGENTS[0].id} {...props} />
      </div>
    </Framed>
  );
}
const pops = (label, props) => <Frames>{THEMES.map(([l, t]) => <Pop key={t} theme={t} label={l + " · " + label} {...props} />)}</Frames>;

// The Tools menu over its button, as the kit places it. hub: the settings file has a hub address. Both frames pass it in
// so many words, true and false: a menu that is told nothing has no Skills… row (tools_menu.jsx).
function MenuFrame({ theme, label, hub }) {
  const box = React.useRef(null), btn = React.useRef(null);
  const [anchor, setAnchor] = React.useState(null);
  React.useEffect(() => {
    const el = box.current, b = el.getBoundingClientRect(), r = btn.current.getBoundingClientRect();
    const x0 = b.left + el.clientLeft, y0 = b.top + el.clientTop;
    setAnchor({ top: r.top - y0, bottom: r.bottom - y0, left: r.left - x0, right: r.right - x0, width: r.width, height: r.height });
  }, []);
  const room = () => ({ top: 0, left: 0, right: box.current.clientWidth, bottom: box.current.clientHeight });
  const at = toolsItems(null, hub).findIndex((r) => r.id === "skills");
  return (
    <Framed theme={theme} label={label}>
      <div ref={box} inert="" style={{ position: "relative", width: "var(--tasty-measure-md)", maxWidth: "100%", height: "var(--tasty-plugins-window-height)", overflow: "hidden", pointerEvents: "none", background: "var(--tasty-bg-app)",
        border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
        <div style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: "var(--tasty-field-width-md)", boxSizing: "border-box", display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: "var(--tasty-space-sm)",
          background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <div ref={btn}><Button variant="ghost" size="sm" block ground="active" leadingIcon={<Icon name="tools" />} style={{ justifyContent: "flex-start", background: "var(--tasty-surface-active)" }}>Tools</Button></div>
        </div>
        {anchor && <ToolsMenu anchor={anchor} bounds={room} hub={hub} takeFocus={false} active={at < 0 ? [] : [at]} open={0} onClose={noop} onAction={noop} />}
      </div>
    </Framed>
  );
}

// ── Live ────────────────────────────────────────────────────────────
// The window with the simulated hub behind it. The controls under it stand in for the app's language, the agent sessions
// and what goes wrong. A new language is a new start of the app, so the window opens again, closed.
// The agent's failure happens once and its switch turns itself off: the popup holds the keys while it is open, so Try
// again has to get through without a press outside it. The list's and the browser's stay on until they are turned off.
const NO_FAIL = { list: false, open: false, send: false };
function LiveSkills() {
  const [lang, setLang] = React.useState("en");
  const [agents, setAgents] = React.useState(true);
  const [fail, setFail] = React.useState(NO_FAIL);
  const flip = (name) => (e) => setFail((f) => ({ ...f, [name]: e.target.checked }));
  const id = React.useId();
  return (
    <div data-hub-skills-live="" style={{ ...col, width: "100%" }}>
      <div className="tasty-scroll" style={{ overflowX: "auto" }}>
        <div data-hub-skills-live-window="" style={{ position: "relative", width: "var(--tasty-plugins-window-width)", height: "var(--tasty-plugins-window-height)", flex: "none" }}>
          <SkillsWindow key={lang} lang={lang} agents={agents ? HUB_AGENTS : []} fail={fail} osClose
            onFailUsed={(kind) => { if (kind === "send") setFail((f) => ({ ...f, send: false })); }} />
        </div>
      </div>
      <div role="group" aria-label="Specimen controls" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
        <Cap>Specimen controls · not part of the window · the hub, the browser and the agent sessions are simulated</Cap>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm) var(--tasty-space-lg)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
            <label htmlFor={id + "lang"} className="g-cap" style={cap}>app language</label>
            <Select id={id + "lang"} data-hub-skills-live-lang="" value={lang} onChange={(e) => setLang(e.target.value)} options={HUB_SKILLS_LANGS.map((l) => ({ value: l, label: l }))} />
          </span>
          <Switch data-hub-skills-live-agents="" checked={agents} onChange={(e) => setAgents(e.target.checked)} label="An agent session is open" />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--tasty-space-sm) var(--tasty-space-lg)" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
            <label htmlFor={id + "list"} className="g-cap" style={cap}>the next list request</label>
            <Select id={id + "list"} data-hub-skills-live-fail="list" value={fail.list || ""} onChange={(e) => setFail((f) => ({ ...f, list: e.target.value || false }))}
              options={[{ value: "", label: "gets through" }, { value: "unreachable", label: "can't reach Tasty Hub" }, { value: "server", label: "gets a server error" }]} />
          </span>
          <Switch data-hub-skills-live-fail="open" checked={fail.open} onChange={flip("open")} label="The browser can't be opened" />
          <Switch data-hub-skills-live-fail="send" checked={fail.send} onChange={flip("send")} label="The agent takes no request, once" />
        </div>
      </div>
    </div>
  );
}

function CopyTable() {
  const td = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
    textAlign: "left", verticalAlign: "top", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", minWidth: "100%" }}>
        <thead><tr>{["key", ...HUB_SKILLS_LANGS].map((h) => <th key={h} style={{ ...td, color: "var(--tasty-text-muted)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{h}</th>)}</tr></thead>
        <tbody>{Object.entries(HUB_SKILLS_COPY).map(([k, v]) => (
          <tr key={k}><td style={{ ...td, fontFamily: "var(--tasty-font-mono)" }}>{k}</td>{HUB_SKILLS_LANGS.map((l) => <td key={l} lang={l} style={{ ...td, fontFamily: "var(--tasty-font-ui)", whiteSpace: "pre-wrap" }}>{v[l]}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function WindowSpec() {
  return (
    <Spec id="skills-hub-window" title="Skills window — skills on Tasty Hub"
      when={<>The Tools row <b>Skills…</b>, right after Network…, opens this window. It lists the skills on Tasty Hub in the app's language, or in every language. A skill is one Markdown file. The window starts <b>closed</b>, with one button and a line saying when Tasty connects: opening the window contacts nothing, pressing the button does. Tasty downloads and installs no skill itself. <b>Download</b> opens the file's address in the browser, and <b>Ask an agent…</b> hands an agent that is already running a short instruction to install it. With no hub address in the settings file the Tools menu has no such row. Every press works in the live window; the hub, the browser and the agent sessions are simulated.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", overflowX: "auto", justifyContent: "flex-start" }}><LiveSkills /></Stage>
      <Views>
        <View name="skills-hub-closed" label="The first state — nothing asked yet, no connection" wide>{wins("closed", { hub: { view: "closed" } })}</View>
        <View name="skills-hub-app-language" label="The list in the app's language — no language tags" wide>{wins("app language", { hub: { view: "list", rows: EN_PAGE, pages: 2 } })}</View>
        <View name="skills-hub-all-languages" label="All languages — each row names its language, an older item says it has none" wide>{wins("all languages", { initialFilter: "all", hub: { view: "list", rows: ALL_PAGE, pages: 3 } })}</View>
        <View name="skills-hub-tools-menu" label="Tools menu — Skills… right after Network…" wide><Frames>{THEMES.map(([l, t]) => <MenuFrame key={t} theme={t} label={l + " · hub address set"} hub={true} />)}</Frames></View>
        <View name="skills-hub-no-address" label="No hub address in the settings file — the Tools menu has no Skills… row, so the window never opens" wide><Frames>{THEMES.map(([l, t]) => <MenuFrame key={t} theme={t} label={l + " · no hub address"} hub={false} />)}</Frames></View>
      </Views>
      <Meta
        specs={[
          ["window", "the Plugins window's size and frame: 880 × 560 inside, one at a time · in the app an OS window"],
          ["opened by", <>the Tools row <b>Skills…</b> (id <code>skills</code>, hub.skills.tools_menu_item), right after Network… · left out, not disabled, with no hub address · the kit's menu shows it only when its host passes <code>hub</code></>],
          ["header", "the Plugins window's band, 48 on mantle: glyph layers (decorative), title Skills 14 bold, 1 × 20 divider, two segments, close IconButton named by settings.share.close · no close when the OS title bar has one"],
          ["segments", "PluginsSeg · the app's language by its own name (English, 한국어, 日本語, 简体中文), then All languages · the app's language at first"],
          ["changing the segment", "list closed: nothing is asked · list open: page 1 of the same search is asked again in the new language choice"],
          ["content", <>one column on bg-panel, as the Plugins window's Tasty Hub tab: <span className="tok">--tasty-plugins-add-pad-y</span> 20 above, <span className="tok">--tasty-plugins-add-pad-bottom</span> 22 below, space-xl at the sides, <span className="tok">--tasty-measure-xl</span> 560 at most · the column scrolls, the header stays</>],
          ["heading", "micro 10, caps, font-label, text-muted · the language the list is asked for"],
          ["closed", "heading left and Button secondary sm with the search glyph right, on one line · intro under them, caption text-muted · gap space-sm 8"],
          ["keys", "Tab: the two segments, the close button, then the column · Enter or Space presses · Esc closes the window, or the popup when one is open"],
        ]}
        tokens={[{ tok: "--tasty-plugins-window-width", use: "opening width" }, { tok: "--tasty-plugins-window-height", use: "opening height" }, { tok: "--tasty-plugins-header-height", use: "header band" },
          { tok: "--tasty-plugins-header-glyph", use: "header glyph", color: "var(--tasty-plugins-header-glyph)" }, { tok: "--tasty-measure-xl", use: "column cap" }, { tok: "--tasty-separator", use: "rules", color: "var(--tasty-separator)" }]} />
      <Note>No new tokens and no new component. The frame of the list is <code>hub_list.jsx</code>, shared with <a href="#settings-hub-themes">themes</a> and <a href="#plugins-hub-tab">plugins</a> on Tasty Hub. This site draws the window in the page over a scrim; in the app its frame and shadow are the system's.</Note>
      <Dont><b>Don't</b> connect to Tasty Hub when the window opens. The list is asked for when Find is pressed, and again only for a search, a page, Try again or another language choice.</Dont>
    </Spec>
  );
}

function ListSpec() {
  return (
    <Spec id="skills-hub-list" title="Skills list — loading, none, nothing found, not reached"
      when={<>The same line of search field and page control as the themes and plugins lists, with the results or one message under it. A list request asks for one page of the list and nothing else: no file is downloaded for it. When the list can't be loaded, the message stands where the list would, with the reason and <b>Try again</b>, which asks for the same search and page.</>}>
      <Views>
        <View name="skills-hub-loading" label="Loading, the first time and for another page" wide>{both("first load", { view: "loading" })}{both("page 2 asked", { view: "loading", page: 2, pages: 2 })}</View>
        <View name="skills-hub-empty" label="No skills in this language" wide>{both("empty", { view: "empty" })}</View>
        <View name="skills-hub-no-match" label="A search that finds nothing" wide>{both("no match", { view: "noMatch", query: "kubernetes" })}</View>
        <View name="skills-hub-unreachable" label="Tasty Hub can't be reached — the message in the list's place" wide>{wins("unreachable", { hub: { view: "failed", reason: ht("reason_unreachable") } })}</View>
        <View name="skills-hub-server" label="A server error on page 2" wide>{both("server error", { view: "failed", page: 2, pages: 2, reason: ht("reason_server") })}</View>
        <View name="skills-hub-pages" label="Pages — the first, and the last with a search in the field" wide>
          {both("page 1", { view: "list", page: 1, pages: 3, allLanguages: true, rows: ALL_PAGE.slice(0, 3) })}{both("page 3, a search in the field", { view: "list", query: "review", page: 3, pages: 3, rows: inLang("en").filter((s) => /review/i.test(s.name)) })}
        </View>
      </Views>
      <Meta
        specs={[
          ["search line", "Input block md 28 with the search glyph · page control when there is more than one page, ten skills to a page · Enter searches from page 1, an empty field brings back the whole list"],
          ["loading", "CenterState natural, loading · no skeleton rows"],
          ["none · no match", "CenterState natural, empty · glyph layers, title only · glyph search, title + hint"],
          ["not reached", "CenterState natural, error · title load_failed, sub = the reason sentence (hub.themes.reason_unreachable, reason_server) · Button secondary sm Try again"],
          ["recovery", "Try again asks for the same search and page · when it gets through the list takes the message's place"],
          ["a new list", "a search, a page, Try again or another language choice drops what the rows said of their last press"],
          ["keys", "opening the list puts the focus in the search field"],
          ["focus kept", "Try again goes with its message, and a page button is disabled on the first and the last page · when the pressed button goes, the focus goes to the search field, so the keys stay in the window · a request started from a language segment leaves the focus on the segment"],
        ]}
        tokens={[{ tok: "--tasty-text-muted", use: "details, page number", color: "var(--tasty-text-muted)" }, { tok: "--tasty-accent-danger-raised", use: "not reached", color: "var(--tasty-accent-danger-raised)" }]} />
      <Dont><b>Don't</b> ask for a skill's file or its download address while the list loads. A list request is only a list request.</Dont>
    </Spec>
  );
}

function RowSpec() {
  const one = (...rows) => ({ view: "list", rows });
  const all = (...rows) => ({ view: "list", allLanguages: true, rows });
  const commit = of(COMMIT), review = of(REVIEW), release = of(RELEASE);
  return (
    <Spec id="skills-hub-rows" title="One skill — every state"
      when={<>The name, one line of summary, then the author and the version. In <b>All languages</b> a tag after the name gives the language code, and an older item, which has none, says so. A skill with a file, one Markdown file, has <b>Download</b> and <b>Ask an agent…</b>. An older item has no file and only <b>Open source page</b>, which opens its page on Tasty Hub. What came of the last press stands under the row: the browser opened, it could not be opened, or the request was sent.</>}>
      <Views>
        <View name="skills-hub-long-name" label="Long name, summary and author — each line shortens, the version never does" wide>{both("long", one(of(LONG), commit))}{both("long, all languages", all(of(LONG), of(LONG, "ko")))}</View>
        <View name="skills-hub-older" label="Older items — no file and no language: Open source page alone" wide>{both("older, all languages", all(...OLDER, of(REVIEW, "ja")))}</View>
        <View name="skills-hub-opened" label="The browser opened — Download, and Open source page on an older item" wide>
          {both("download opened", one(withNote(commit, opened(commit)), review))}{both("source opened", all(withNote(OLDER[0], opened(OLDER[0])), OLDER[1]))}
        </View>
        <View name="skills-hub-open-failed" label="The browser could not be opened — the address, Try again and Copy link address · after Copy link address" wide>
          {both("failed", one(withNote(commit, openFailed(commit)), review))}{both("link copied", one(withNote(commit, openFailed(commit, true)), review))}
          {both("failed, older item", all(withNote(OLDER[0], openFailed(OLDER[0])), OLDER[1]))}
        </View>
        <View name="skills-hub-sent" label="After Send — the request was sent, which is not an installed skill" wide>{wins("sent", { hub: { view: "list", rows: [withNote(commit, SENT), review, release] } })}</View>
      </Views>
      <Meta
        specs={[
          ["row", "padding space-sm 8 above and below, none at the sides · separator under every row and over the first · no hover, no row click · no lead mark"],
          ["text", "name body 13 / 600 text-primary · summary caption text-muted · author · version caption text-muted, version mono · each line is one line; the name, the summary and the author shorten, a version never does"],
          ["language", "only in All languages, after the name: Tag mono with the code (en, ko, ja, zh-Hans) · an older item: Tag with hub.skills.unspecified · the name and the summary are in the skill's language, the buttons in the app's"],
          ["buttons", "Download: Button secondary sm, download glyph · Ask an agent…: Button ghost sm, agent glyph · older item: Open source page, Button secondary sm, globe glyph, alone · gap space-xs 4"],
          ["Download", "hands latest.file.downloadUrl, the address of the skill's Markdown file, to the browser · Tasty fetches and saves nothing"],
          ["Open source page", "hands latest.skillUrl to the browser · an older item has no other address"],
          ["opened", "one line under the row, StatusLine info small, role status"],
          ["not opened", "StatusLine danger small, role alert · the address under it, mono caption text-muted, wraps anywhere, selectable · Try again (secondary sm) and Copy link address (ghost sm, copy glyph), gap space-sm 8 · after Copy link address, StatusLine success small beside them"],
          ["sent", "StatusLine info small · under it, from where its text starts: the session (plugin · workspace) and hub.skills.notice, caption text-muted"],
          ["stays until", "the row's next press or a new list"],
          ["focus", "a press keeps the focus on its button · Try again that gets through takes its own button away, so the focus goes to the row's first button"],
        ]}
        tokens={[{ tok: "--tasty-text-secondary", use: "opened and sent lines", color: "var(--tasty-text-secondary)" }, { tok: "--tasty-accent-danger-raised", use: "not opened", color: "var(--tasty-accent-danger-raised)" },
          { tok: "--tasty-accent-success-raised", use: "link copied", color: "var(--tasty-accent-success-raised)" }, { tok: "--tasty-text-muted", use: "address, session, notice", color: "var(--tasty-text-muted)" }]} />
      <Dont><b>Don't</b> say a skill is installed after Download or Send. Tasty knows only that the browser took the address or that the agent took the request.</Dont>
    </Spec>
  );
}

function AskSpec() {
  const rows = { view: "list", rows: EN_PAGE };
  return (
    <Spec id="skills-hub-ask-agent" title="Ask an agent — a popup inside the window"
      when={<><b>Ask an agent…</b> opens a popup over the Skills window. It names the session the request goes to, shows the instruction exactly as it will be sent, and says that sending is not installing. The instruction holds four values from the list: the skill's name, its language code, its version and its download address. The skill's own text is never read and never sent. <b>Send</b> closes the popup and leaves a line under the row; a request that did not get through keeps the popup open with the reason to try again.</>}>
      <Views>
        <View name="skills-hub-ask" label="As it opens — the focus on the session Select" wide>{wins("ask", { hub: rows, initialAsk: askOf(COMMIT, "en"), showFocus: true })}</View>
        <View name="skills-hub-ask-no-agent" label="No open agent session — the message, Send disabled, the focus on Cancel" wide>{pops("no agent", { agents: [], phase: "noAgent", showFocus: true })}</View>
        <View name="skills-hub-ask-sending" label="Sending — every control disabled" wide>{pops("sending", { phase: "sending" })}</View>
        <View name="skills-hub-ask-failed" label="Not sent — the popup stays, Send reads Try again" wide>{pops("failed", { phase: "failed" })}{pops("failed, another session", { phase: "failed", agent: HUB_AGENTS[1].id })}</View>
      </Views>
      <Meta
        specs={[
          ["popup", "SharePopup in a WindowLayer, as the popups of Settings: 440 wide, bg-panel, 1px border-frame, radius 4, shadow-modal · scrim over the whole window, the window inert under it"],
          ["title", "font-size-max 14 / 600 text-primary · hub.skills.ask_title"],
          ["session", "label caption 600 text-secondary · Select block: plugin name · workspace, one option per open session · the first one at first"],
          ["instruction", "label as above · read-only box: input-readonly fill, edge and ink, mono caption, padding space-sm 8 × space-md 12 · at most four control heights, then it scrolls inside its own box · selectable, a Tab stop"],
          ["what is in it", "hub.skills.instruction with the name, the language code, the version and the download address, in this order · nothing else"],
          ["notice", "StatusLine info small: sending the request does not mean the skill is installed"],
          ["buttons", "right: Cancel (ghost), Send (primary) · gap space-sm 8"],
          ["no session", "Notice info with title and hint in place of the fields · Send disabled · Cancel has the first focus"],
          ["sending", "Spinner and hub.skills.sending at the footer's left · the Select and both buttons disabled · Esc does nothing"],
          ["not sent", "StatusLine danger small under the notice, role alert · Send reads Try again and takes the focus · the session can be changed · Try again is pressed inside the popup, with no press outside it"],
          ["sent", "the popup closes · the row says so (skills-hub-sent)"],
          ["keys", "first focus: the Select · Tab goes round the popup · Esc is Cancel · a press on the scrim closes nothing"],
          ["focus after", "back to the Ask an agent… button that opened it · with that row gone, to the search field"],
        ]}
        tokens={[{ tok: "--tasty-info-modal-width", use: "popup width" }, { tok: "--tasty-input-readonly-bg", use: "instruction fill", color: "var(--tasty-input-readonly-bg)" }, { tok: "--tasty-input-readonly-border", use: "instruction edge", color: "var(--tasty-input-readonly-border)" },
          { tok: "--tasty-input-readonly-fg", use: "instruction ink", color: "var(--tasty-input-readonly-fg)" }, { tok: "--tasty-border-focus", use: "Select focus", color: "var(--tasty-border-focus)" }, { tok: "--tasty-shadow-modal", use: "popup" }]} />
      <Note>The session list is what is open when the popup opens. Tasty starts no agent for a request.</Note>
      <Dont><b>Don't</b> send the skill's own text as the instruction, and don't read it to write one. The agent gets the address and fetches the Markdown file itself.</Dont>
    </Spec>
  );
}

function NarrowSpec() {
  // the app's language alone: an older item has no language, so it is listed only under All languages
  const rows = [of(LONG), withNote(of(COMMIT), openFailed(of(COMMIT))), withNote(of(REVIEW), SENT), of(RELEASE)];
  return (
    <Spec id="skills-hub-narrow" title="Skills window — narrow"
      when={<>In a window too narrow for the text and the buttons side by side, a row's buttons go under its text, from the left. The header's left group scrolls sideways, as in the Plugins window. The popup is never wider than the window without the space around it, and its instruction scrolls inside its own box.</>}>
      <Views>
        <View name="skills-hub-narrow-list" label="400 wide — the buttons under the text" wide>
          {wins("narrow, app language", { narrow: true, hub: { view: "list", rows, pages: 2 } })}{wins("narrow, all languages", { narrow: true, initialFilter: "all", hub: { view: "list", rows: ALL_PAGE.slice(2, 8), pages: 3 } })}
        </View>
        <View name="skills-hub-narrow-ask" label="400 wide — the popup takes the window's width less the space around it, the long instruction scrolls" wide>
          {wins("narrow, ask", { narrow: true, hub: { view: "list", rows }, initialAsk: askOf(LONG, "en"), showFocus: true })}{wins("narrow, not sent", { narrow: true, hub: { view: "list", rows }, initialAsk: askOf(LONG, "en", "failed") })}
        </View>
      </Views>
      <Meta
        specs={[
          ["row", <>the text keeps <span className="tok">--tasty-measure-sm</span> 300 beside the buttons · with less room the buttons take a line of their own, row gap space-sm 8 (HubRow <code>wrap</code>)</>],
          ["text", "one line each still, with the row's whole width"],
          ["header", "glyph, title and segments scroll sideways as one group · the focused segment comes into view with its ring · the close button stays"],
          ["popup", "width 440 or the window's width less space-lg 16 at each side, whichever is less · its footer wraps"],
          ["instruction", "wraps at any character · over four control heights it scrolls inside its box"],
        ]}
        tokens={[{ tok: "--tasty-measure-sm", use: "text beside the buttons" }, { tok: "--tasty-narrow-window-specimen-width", use: "this specimen's window" }]} />
    </Spec>
  );
}

function CopySpec() {
  const rows = (lang) => {
    const commit = of(COMMIT, lang), review = of(REVIEW, lang);
    return [of(LONG, lang), withNote(commit, openFailed(commit, true)), withNote(review, SENT), withNote(of(RELEASE, lang), opened(commit))];
  };
  return (
    <Spec id="skills-hub-copy" title="Skills window — the four languages"
      when="The states with the most text in each language. A skill's name and summary come from the skill and are shown as given; the instruction is written in the app's language.">
      <Views>
        <View name="skills-hub-languages" label="en · ko · ja · zh-Hans — closed, the list with its lines, not reached, and the popup" wide>
          <Frames>{HUB_SKILLS_LANGS.flatMap((lang) => THEMES.map(([l, t]) => (
            <HFrame key={lang + t} theme={t} label={l + " · " + lang + " · " + HUB_SKILL_LANG_NAMES[lang]}>
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xl)" }}>
                <List lang={lang} />
                <List lang={lang} view="list" pages={2} rows={rows(lang)} />
                <List lang={lang} view="list" allLanguages rows={[of(COMMIT, lang), OLDER[0]]} />
                <List lang={lang} view="failed" reason={ht("reason_unreachable", lang)} />
                <List lang={lang} view="noMatch" query="kubernetes" />
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "var(--tasty-space-lg)" }}>
                  <AskAgentPopup lang={lang} skill={of(COMMIT, lang)} agents={HUB_AGENTS} agent={HUB_AGENTS[0].id} phase="failed" />
                  <AskAgentPopup lang={lang} skill={of(COMMIT, lang)} agents={[]} phase="noAgent" />
                  <AskAgentPopup lang={lang} skill={of(COMMIT, lang)} agents={HUB_AGENTS} agent={HUB_AGENTS[0].id} phase="sending" />
                </div>
              </div>
            </HFrame>
          )))}</Frames>
        </View>
        <View name="skills-hub-languages-window" label="The window in each language — the app's language by its own name, then All languages" wide>
          <Frames>{HUB_SKILLS_LANGS.flatMap((lang) => THEMES.map(([l, t]) => <Win key={lang + t} theme={t} label={l + " · " + lang} lang={lang} hub={{ view: "list", rows: inLang(lang).slice(0, 5) }} />))}</Frames>
        </View>
      </Views>
      <Meta
        specs={[
          ["keys", "hub.skills.* in hub_skills_copy.js · one placeholder kind, {}, filled in order"],
          ["instruction", "four placeholders: name, language code, version, download address"],
          ["reasons", "the list's two reason sentences are hub.themes.reason_unreachable and reason_server, unchanged"],
          ["language names", "each language's own name, as in Settings and the setup wizard · not translated"],
          ["Tools row", <>hub.skills.tools_menu_item · in English <b>{hk("tools_menu_item")}</b></>],
        ]} />
      <CopyTable />
    </Spec>
  );
}

export function SkillsHubSpecs() {
  return <><WindowSpec /><ListSpec /><RowSpec /><AskSpec /><NarrowSpec /><CopySpec /></>;
}
