import React from "react";
import { Select, Switch, Button, Icon, Tag, NotificationItem, HelpHint, Tooltip } from "../../components/index.js";
import { Spec, Stage, Meta, Note, Dont } from "../parts/specimen.jsx";
import { mirrorPseudoStates } from "../parts/state-grid.jsx";
import { relationCopy as rc } from "../../ui_kits/terminal/overlays/settings_relation_copy.js";
import { notificationItemLabels } from "../../ui_kits/terminal/overlays/notification_copy.js";
import { SettingsL1Band, SettingsL2Sidebar } from "../../ui_kits/terminal/overlays/settings_window.jsx";

// Tasty Gallery — Overlays · Windows › Plugin settings rules. A plugin declares rules between the items of one
// settings page: when the condition items hold their values, each require item must hold its value (one value or a
// list). The plugin gives one sentence per rule. A require item that breaks a rule shows that sentence under its row,
// select and toggle rows alike, as soon as the window holds the value: while editing, and on open for a value saved
// that way. Save checks every page: with a mismatch it saves nothing, keeps the window and every tab's edits, and says
// so in the footer with a way to the item. When Tasty starts a plugin it posts a warning to the notification list for
// values it replaced and for rules the saved values break.
// Every frame is static: the values are fixed and the window inside a frame is inert.

const noop = () => {};
const opt = (value, label) => ({ value, label });

// Example pages. codex: the codex plugin's three settings with their en labels; its rules, sentences
// and description are examples, not the plugin's. sync-tool: a gallery-only plugin for a toggle that a select requires.
// description: what the plugin declares to explain an item, any kind of item; an item without one has no HelpHint.
// labelCol counts the HelpHint and its gap.
const CODEX = {
  name: "codex",
  id: "com.tasty.codex",
  labelCol: "var(--tasty-settings-label-max-width)",
  items: [
    { key: "approval", kind: "select", label: "Default approval policy", options: [opt("inherit", "Codex setting (no -a)"), opt("on_request", "On request (model decides)"), opt("never", "Never (no approval prompts)")] },
    { key: "sandbox", kind: "select", label: "Default sandbox mode", description: "What codex can read and change.", options: [opt("inherit", "Inherit (codex default)"), opt("read_only", "Read-only"), opt("workspace_write", "Workspace write"), opt("danger_full_access", "Danger: full access")] },
    { key: "bypass", kind: "toggle", label: "Skip approvals and the sandbox (--dangerously-bypass-approvals-and-sandbox)" },
  ],
  rules: [
    { when: { bypass: true }, require: { approval: "inherit", sandbox: "inherit" }, message: "Skip approvals and the sandbox is on. Set this to the Codex default, or turn that off." },
    { when: { sandbox: "danger_full_access" }, require: { approval: ["on_request"] }, message: "Full access needs approval On request." },
  ],
};
const SYNC = {
  name: "sync-tool",
  id: "dev.example.sync-tool",
  labelCol: "var(--tasty-settings-label-width)",
  items: [
    { key: "mode", kind: "select", label: "Sync mode", options: [opt("manual", "Manual"), opt("on_save", "On save"), opt("live", "Live")] },
    { key: "watch", kind: "toggle", label: "Watch files" },
  ],
  rules: [{ when: { mode: "live" }, require: { watch: true }, message: "Live sync needs Watch files on." }],
};
const PAGES = { codex: CODEX, "sync-tool": SYNC };
const PLUGIN_L2 = ["codex", "git-helper", "sync-tool"];

// Values: codex as the plugin ships it, and the states the frames show.
const OK_CODEX = { approval: "inherit", sandbox: "inherit", bypass: false };
const BAD_CODEX = { approval: "on_request", sandbox: "workspace_write", bypass: true };
const OK_SYNC = { mode: "live", watch: true };
// Skip on and the sandbox not inherit in the window; approval policy shows the Codex default, but Never was saved
// outside the window while it was open.
const OUT_CODEX = { approval: "inherit", sandbox: "workspace_write", bypass: true };
const BAD_SYNC = { mode: "live", watch: false };

const holds = (v, want) => (Array.isArray(want) ? want.includes(v) : v === want);
// The sentences of the rules an item breaks, in the order the page declares its rules.
function brokenBy(page, values, key) {
  return page.rules
    .filter((r) => key in r.require && Object.entries(r.when).every(([k, w]) => holds(values[k], w)) && !holds(values[key], r.require[key]))
    .map((r) => r.message);
}
// outside: { item: value } for items whose saved value was changed outside the window while it was open and that the
// window left as it was. Save merges that value in, so the rules are judged on it, while the control shows the
// window's value.
const merged = (values, outside) => ({ ...values, ...outside });
// Items of a page that break a rule, in row order.
function brokenItems(page, values, outside = {}) {
  return page.items.filter((it) => brokenBy(page, merged(values, outside), it.key).length > 0).map((it) => it.key);
}

const lineStyle = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", maxWidth: "var(--tasty-measure-md)", overflowWrap: "anywhere" };

// The HelpHint after a label. open: its bubble forced open, as HelpHint renders it on hover.
const rowHint = (text, open) => (open
  ? <Tooltip open placement="bottom" content={text} className="tasty-help-hint"><HelpHint /></Tooltip>
  : <HelpHint label={text} placement="bottom" />);

// One plugin settings row. lines: the rule sentences under the control (accent-danger-raised), then the outside line.
function RelationRow({ item, value, lines = [], outside = false, lang = "en", labelCol, hintOpen = false }) {
  const control = item.kind === "select"
    ? <span style={{ display: "inline-flex", width: "var(--tasty-field-width-lg)", maxWidth: "100%" }}><Select block options={item.options} value={value} onChange={noop} aria-label={item.label} aria-invalid={lines.length > 0 || undefined} data-relation-key={item.key} /></span>
    : <Switch checked={value} onChange={noop} aria-label={item.label} aria-invalid={lines.length > 0 || undefined} data-relation-key={item.key} />;
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-settings-label-gap)", minWidth: 0 }}>
      <span style={{ flex: "none", width: labelCol, minHeight: "var(--tasty-settings-row-min-height)", display: "flex", alignItems: "center", gap: "var(--tasty-help-hint-gap)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>
        {item.description ? <><span style={{ minWidth: 0 }}>{item.label}</span>{rowHint(item.description, hintOpen)}</> : item.label}
      </span>
      <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-settings-row-caption-gap)", minWidth: 0, flex: 1 }}>
        <span style={{ display: "flex", alignItems: "center", minHeight: "var(--tasty-settings-row-min-height)", maxWidth: "100%" }}>{control}</span>
        {lines.map((m, i) => <span key={i} role="status" style={{ ...lineStyle, color: "var(--tasty-accent-danger-raised)" }}>{m}</span>)}
        {outside && <span lang={lang} style={{ ...lineStyle, color: "var(--tasty-text-secondary)" }}>{rc("settings.relation.changed_outside", lang)}</span>}
      </span>
    </div>
  );
}

// One plugin's settings page body: the header the Plugins L2 page draws, then its rows.
function PluginPage({ page, values, outside = {}, lang = "en" }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-gap)", minWidth: 0 }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
        <span style={{ flex: "none", width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "var(--tasty-radius-pill)", background: "var(--tasty-accent-agent)" }} />
        <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{page.name}</span>
        <Tag variant="agent">plugin</Tag>
      </div>
      {page.items.map((it) => <RelationRow key={it.key} item={it} value={values[it.key]} lines={brokenBy(page, merged(values, outside), it.key)} outside={it.key in outside} lang={lang} labelCol={page.labelCol} />)}
    </div>
  );
}

// A row-only frame: one settings content column on bg-panel, as the real page.
function Frame({ theme, label, children }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-size-620)" }}>{label}</span>
      <div inert="" style={{ width: "var(--tasty-size-620)", maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </div>
  );
}

// One row that has a declared description and breaks a rule, with the HelpHint bubble open: the description in the
// bubble, the rule line under the control. Fixed width, so the stage scrolls when narrow; room under the row for the bubble.
function HintOpenFrame({ theme, label, page, values, itemKey }) {
  const item = page.items.find((it) => it.key === itemKey);
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "none", background: "var(--tasty-bg-app)" }}>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-size-620)" }}>{label}</span>
      <div inert="" data-view={"help-relation-" + itemKey + "-" + theme} style={{ width: "var(--tasty-size-620)", boxSizing: "border-box", padding: "var(--tasty-space-lg) var(--tasty-space-lg) var(--tasty-size-48)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
        <RelationRow item={item} value={values[itemKey]} lines={brokenBy(page, values, itemKey)} labelCol={page.labelCol} hintOpen />
      </div>
    </div>
  );
}

// The mark on an L1 tab or an L2 entry that holds a mismatch: alertCircle, icon-size-xs. Its ground is mantle
// (accent-danger), or surface-active on the selected L2 entry (accent-danger-on-active), as RULES.md glyph-danger.
// at: "l1" sits after the tab label, "l2" at the end of the entry.
function Mark({ lang, active = false, at }) {
  return <span style={{ display: "inline-flex", flex: "none", verticalAlign: "middle", marginLeft: at === "l2" ? "auto" : "var(--tasty-space-xs)", color: active ? "var(--tasty-accent-danger-on-active)" : "var(--tasty-accent-danger)" }}><Icon name="alertCircle" title={rc("settings.relation.tab_mark", lang)} style={{ width: "var(--tasty-icon-size-xs)", height: "var(--tasty-icon-size-xs)" }} /></span>;
}

// Freezes keyboard focus on one control of the frame: the component's own focus rule, copied to [data-force~="focus"]
// by mirrorPseudoStates. Nothing here draws a ring.
function FocusOn({ target, children }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!target) return;
    mirrorPseudoStates();
    const el = ref.current && ref.current.querySelector('[data-relation-key="' + target + '"]');
    if (el) el.setAttribute("data-force", "focus");
  });
  return <div ref={ref} style={{ display: "contents" }}>{children}</div>;
}

const BUTTONS = { en: ["Cancel", "Save"], ko: ["취소", "저장"], ja: ["キャンセル", "保存"], "zh-Hans": ["取消", "保存"] };

// A crop of the settings window: L1 band, L2 sidebar, content and footer, at a gallery width. values: the window's
// values per plugin page. outside: per page, { item: value } changed outside the window (known from
// Save). notice: the footer notice is up (after Save). focus: [page, item] holding keyboard focus.
function WindowCrop({ l1 = "Plugins", l2 = "codex", values, outside = {}, notice = false, focus = null, lang = "en" }) {
  const broken = Object.fromEntries(Object.entries(PAGES).map(([n, p]) => [n, brokenItems(p, values[n], outside[n])]));
  const count = Object.values(broken).reduce((a, b) => a + b.length, 0);
  const anyOutside = Object.values(outside).some((o) => Object.keys(o).length > 0);
  const l2List = l1 === "Plugins" ? PLUGIN_L2 : ["General", "Notifications", "Accessibility"];
  const [cancel, save] = BUTTONS[lang] || BUTTONS.en;
  const noticeText = rc(count === 1 && lang === "en" ? "settings.relation.save_blocked_one" : "settings.relation.save_blocked", lang, count);
  let body;
  if (l1 === "Plugins" && PAGES[l2]) body = <PluginPage page={PAGES[l2]} values={values[l2]} outside={outside[l2] || {}} lang={lang} />;
  else body = (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-gap)" }}>
      <RelationRow item={{ key: "restore", kind: "toggle", label: "Restore layout:" }} value labelCol="var(--tasty-settings-label-width)" />
      <RelationRow item={{ key: "close", kind: "select", label: "Close behavior:", options: [opt("ask", "Ask"), opt("bg", "Minimize to background"), opt("quit", "Quit")] }} value="ask" labelCol="var(--tasty-settings-label-width)" />
    </div>
  );
  return (
    <FocusOn target={focus ? focus[1] : null}>
      <div inert="" lang={lang} style={{ width: "var(--tasty-size-880)", maxWidth: "100%", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
        <SettingsL1Band l1={l1} onPick={noop} mark={(t) => (t === "Plugins" && count > 0 ? <Mark lang={lang} at="l1" /> : null)} />
        <div style={{ display: "flex", minHeight: "var(--tasty-size-300)" }}>
          <SettingsL2Sidebar items={l2List} l1={l1} l2={l2} onPick={noop} plugins={l1 === "Plugins"} isPluginSection={() => l1 === "Plugins"}
            mark={(s2, selected) => (l1 === "Plugins" && broken[s2] && broken[s2].length > 0 ? <Mark lang={lang} at="l2" active={selected} /> : null)} />
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
            <div style={{ flex: 1, padding: "var(--tasty-space-lg)" }}>{body}</div>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-size-14)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
              {notice && count > 0 ? (
                <div role="alert" style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
                  <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-danger)" }}><Icon name="alertCircle" style={{ width: "var(--tasty-icon-size-sm)", height: "var(--tasty-icon-size-sm)" }} /></span>
                  <span style={{ ...lineStyle, maxWidth: "none", flex: "0 1 auto", minWidth: 0, color: "var(--tasty-text-primary)" }}>
                    {noticeText}{anyOutside && <>{lang === "ja" || lang === "zh-Hans" ? "" : " "}<span style={{ color: "var(--tasty-text-secondary)" }}>{rc("settings.relation.save_blocked_outside", lang)}</span></>}
                  </span>
                  <span style={{ flex: "none" }}><Button variant="ghost" size="sm">{rc("settings.relation.show", lang)}</Button></span>
                  <span style={{ flex: 1 }} />
                </div>
              ) : <span style={{ flex: 1 }} />}
              <Button variant="ghost">{cancel}</Button>
              <Button variant="primary">{save}</Button>
            </div>
          </div>
        </div>
      </div>
    </FocusOn>
  );
}

function WindowFrame({ theme, label, ...rest }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-size-880)" }}>{label}</span>
      <WindowCrop {...rest} />
    </div>
  );
}

// The two warnings, as the notification list draws them: the existing NotificationItem at the warning level.
function converted(lang) {
  // approval policy held "ask", not one of its options, and takes the declared default. The rule warning below is
  // about the two other items (skip on, sandbox not inherit), which the replacement does not touch.
  const items = [["Default approval policy", "ask", "Codex setting (no -a)"]]
    .map(([label, from, to]) => rc("plugin_notice.settings_changed_item", lang, label, from, to)).join("\n");
  return { level: "warning", title: rc("plugin_notice.settings_changed_title", lang, CODEX.id), body: rc("plugin_notice.settings_changed_body", lang, items) };
}
function mismatch(lang) {
  return { level: "warning", title: rc("plugin_notice.settings_mismatch_title", lang, CODEX.id), body: rc("plugin_notice.settings_mismatch_body", lang, CODEX.rules[0].message) };
}
function NoticeList({ theme, label, lang = "en", rows }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-notifications-popup-width)" }}>{label}</span>
      <div inert="" lang={lang} style={{ pointerEvents: "none", width: "var(--tasty-notifications-popup-width)", maxWidth: "100%", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
        {rows.map((r, i) => <NotificationItem key={i} {...r} source={CODEX.id} sourceKind="plugin" labels={notificationItemLabels(lang)} time="now" />)}
      </div>
    </div>
  );
}

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const stageStyle = { padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" };

function RelationRowsSpec() {
  return (
    <Spec id="plugin-settings-rules-rows" title="Plugin settings rules — a row that breaks a rule"
      when={<>A plugin can declare rules between the items of one settings page: when the condition items hold their values, each require item must hold its value. A <b>require item</b> that breaks a rule shows the plugin's sentence for that rule in <b>one line under its row</b>, in the control column, the same line a numeric field draws for its range and the Font family row for a rejected family. The <b>Select trigger and the Switch stay as they are</b>: Select, like SearchableSelect, has no invalid state, and a switch has no edge to color. The line shows as soon as the window holds the value: right after an edit, while the control still has focus, and on open for a value saved that way. The <b>condition items get no mark</b>; changing either side clears the line. One rule with two require items puts its sentence under each. An item that breaks two rules shows both sentences, one line each, in the order the page declares its rules. The sentences are the plugin's text and are drawn here as examples. A <b>description</b> the plugin declares for an item is the HelpHint after its label, whatever the item's kind; the rule line does not replace it.</>}>
      <Stage variant="solo" style={stageStyle}>
        {THEMES.map(([l, t]) => <Frame key={"sel" + l} theme={t} label={l + " · select row breaks a rule · skip on, approval policy not the Codex default"}><PluginPage page={CODEX} values={{ ...OK_CODEX, bypass: true, approval: "on_request" }} /></Frame>)}
        {THEMES.map(([l, t]) => <Frame key={"tog" + l} theme={t} label={l + " · toggle row breaks a rule · Sync mode Live, Watch files off"}><PluginPage page={SYNC} values={BAD_SYNC} /></Frame>)}
        {THEMES.map(([l, t]) => <Frame key={"two" + l} theme={t} label={l + " · one rule, two require items · the sentence under each"}><PluginPage page={CODEX} values={BAD_CODEX} /></Frame>)}
        {THEMES.map(([l, t]) => <Frame key={"both" + l} theme={t} label={l + " · one item breaks two rules · both sentences, in declared rule order"}><PluginPage page={CODEX} values={{ approval: "never", sandbox: "danger_full_access", bypass: true }} /></Frame>)}
        {THEMES.map(([l, t]) => <Frame key={"open" + l} theme={t} label={l + " · window just opened on values saved this way, nothing edited · the lines show at once"}><PluginPage page={SYNC} values={BAD_SYNC} /></Frame>)}
        {THEMES.map(([l, t]) => <Frame key={"fixed" + l} theme={t} label={l + " · condition changed back · no line"}><PluginPage page={CODEX} values={{ ...BAD_CODEX, bypass: false }} /></Frame>)}
        <HintOpenFrame theme="mocha" label="Mocha · the item declares a description and breaks a rule · HelpHint open, rule line under the control" page={CODEX} values={BAD_CODEX} itemKey="sandbox" />
      </Stage>
      <Meta
        specs={[["applies to", "a require item of a broken rule, on a plugin settings page · select, toggle and number rows"], ["control", "unchanged: Select trigger and Switch keep every state they have · a number row keeps its own invalid edge and range line for its range"], ["line", "the rule's sentence from the plugin · caption · accent-danger-raised · measure-md · in the control column"], ["control → line", "settings-row-caption-gap · line → line the same"], ["several rules broken", "one line per rule, declared rule order"], ["one rule, several require items", "the sentence under each item that breaks it"], ["condition items", "no mark"], ["when", "whenever the window holds the value: after each edit, with or without focus, and on open"], ["number row", "its range line first, then the rule lines"], ["description", "an item's declared description is the HelpHint after its label; a rule line is not a description and stays under the control"], ["host copy", "none: the sentences are the plugin's"]]}
        tokens={[{ tok: "--tasty-accent-danger-raised", use: "rule line", color: "var(--tasty-accent-danger-raised)" }, { tok: "--tasty-settings-row-caption-gap", use: "control → line" }, { tok: "--tasty-measure-md", use: "line width" }]} />
      <Note><b>Why no invalid edge.</b> The value in the control is a real option the user may want; what is wrong is the pair. Settings already says “this row has a problem” with one line under the control and nothing else (Font family, rejected), and the line names what to change, which an edge cannot. A switch has no edge to color, so select and toggle rows read the same. No token or component state was added.</Note>
      <Dont><b>Don't</b> wait for Save or for focus to leave before showing the line, don't mark the condition item, and don't reword or merge the plugin's sentences.</Dont>
    </Spec>
  );
}

function RelationSaveSpec() {
  const W = (n) => ({ codex: n.codex || OK_CODEX, "sync-tool": n.sync || OK_SYNC });
  return (
    <Spec id="plugin-settings-rules-save" title="Plugin settings rules — Save with a mismatch, and the way to it"
      when={<>While any page breaks a rule, the <b>L1 tab</b> and the <b>L2 entry</b> that hold it carry a small mark after their label, so a mismatch on another tab shows before Save. <b>Save stays enabled.</b> Pressing it with a mismatch <b>saves nothing</b> and keeps the window open with every tab's edits; the footer, left of Cancel, says how many settings don't match and offers <b>Show</b>. Show opens the tab and page of the first mismatched item in the window's order (L1, then L2, then row), scrolls it into view and gives its control keyboard focus; pressing Show again goes to the next one, and after the last back to the first. The count follows edits, and the notice goes when nothing is left; the next Save checks again. A value <b>changed outside the window</b> while it was open, which the window left as it was, is found by Save: the window cannot fix it, so its row gets a second line and the notice a second sentence that say so and name the ways out, changing the setting it depends on or reopening Settings.</>}>
      <Stage variant="solo" style={stageStyle}>
        {THEMES.map(([l, t]) => <WindowFrame key={"pre" + l} theme={t} label={l + " · before Save · marks on Plugins, codex and sync-tool · no notice"} values={W({ codex: BAD_CODEX, sync: BAD_SYNC })} />)}
        {THEMES.map(([l, t]) => <WindowFrame key={"other" + l} theme={t} label={l + " · Save pressed on General › General · the mismatches are on another tab · nothing saved, window stays"} l1="General" l2="General" values={W({ codex: BAD_CODEX, sync: BAD_SYNC })} notice />)}
        {THEMES.map(([l, t]) => <WindowFrame key={"show" + l} theme={t} label={l + " · after Show · Plugins › codex, first mismatched control focused, notice stays"} values={W({ codex: BAD_CODEX, sync: BAD_SYNC })} notice focus={["codex", "approval"]} />)}
        {THEMES.map(([l, t]) => <WindowFrame key={"one" + l} theme={t} label={l + " · codex fixed · count follows (en singular) · codex mark gone · Show goes to sync-tool"} values={W({ sync: BAD_SYNC })} notice />)}
        {THEMES.map(([l, t]) => <WindowFrame key={"out" + l} theme={t} label={l + " · Save pressed · approval policy was changed outside the window while it was open, so the window can't fix it"} values={W({ codex: { ...OK_CODEX, bypass: true } })} outside={{ codex: { approval: "never" } }} notice />)}
      </Stage>
      <Stage variant="solo" style={stageStyle}>
        <WindowFrame theme="mocha" label="Mocha · ko · notice for a value changed outside the window" lang="ko" values={W({ codex: OUT_CODEX })} outside={{ codex: { approval: "never" } }} notice />
        <WindowFrame theme="latte" label="Latte · ja · notice for a value changed outside the window" lang="ja" values={W({ codex: OUT_CODEX })} outside={{ codex: { approval: "never" } }} notice />
        <WindowFrame theme="mocha" label="Mocha · zh-Hans · notice for a value changed outside the window" lang="zh-Hans" values={W({ codex: OUT_CODEX })} outside={{ codex: { approval: "never" } }} notice />
      </Stage>
      <Meta
        specs={[["Save", "enabled in every state · with a mismatch it writes nothing and the window stays open with every tab's edits"], ["notice", "footer, left of Cancel · alertCircle icon-size-sm accent-danger (base) · caption text-primary · Show ghost sm · wraps; the buttons keep their place"], ["count", "mismatched items in the whole window (an item counts once) · follows edits · notice goes at 0"], ["outside the window", "known from Save · second sentence in the notice (text-secondary), joined with a space in en·ko, none after 。 in ja·zh-Hans · row: the rule line, then the outside line (text-secondary)"], ["Show", "first mismatched item in window order: L1, L2, row · opens its tab and page, scrolls it in, focuses its control · again: the next, wrapping"], ["marks", "alertCircle icon-size-xs accent-danger on the mantle band and sidebar · on the selected L2 entry: accent-danger-on-active · after the L1 label · at the end of the L2 entry · whenever the window holds a mismatch, before and after Save · tooltip and name settings.relation.tab_mark"], ["main window", "no toast and no notification for a blocked Save"], ["keys", "settings.relation.save_blocked (+ en _one) · save_blocked_outside · show · changed_outside · tab_mark"]]}
        tokens={[{ tok: "--tasty-accent-danger", use: "notice glyph · marks", color: "var(--tasty-accent-danger)" }, { tok: "--tasty-accent-danger-on-active", use: "mark on the selected L2 entry", color: "var(--tasty-accent-danger-on-active)" }, { tok: "--tasty-text-primary", use: "notice", color: "var(--tasty-text-primary)" }, { tok: "--tasty-text-secondary", use: "outside sentence · outside line", color: "var(--tasty-text-secondary)" }, { tok: "--tasty-icon-size-sm", use: "notice glyph" }, { tok: "--tasty-icon-size-xs", use: "marks" }]} />
      <Note><b>Copy.</b> <code>settings.relation.save_blocked</code> en “{rc("settings.relation.save_blocked", "en", 3)}” (<code>_one</code> “{rc("settings.relation.save_blocked_one", "en", 1)}”) · ko “{rc("settings.relation.save_blocked", "ko", 3)}” · ja “{rc("settings.relation.save_blocked", "ja", 3)}” · zh-Hans “{rc("settings.relation.save_blocked", "zh-Hans", 3)}”. <code>settings.relation.show</code> “{rc("settings.relation.show", "en")}” / “{rc("settings.relation.show", "ko")}” / “{rc("settings.relation.show", "ja")}” / “{rc("settings.relation.show", "zh-Hans")}”. The other values are in <code>ui_kits/terminal/overlays/settings_relation_copy.js</code>.</Note>
      <Note><b>Why the footer and not the window toast.</b> The window's toast leaves after two seconds and carries no action; this notice has to stay while the user goes to the item, and it answers the button just pressed, so it sits beside it. No token was added.</Note>
      <Dont><b>Don't</b> disable Save, close the window, drop another tab's edits, or move to the item without the user pressing Show.</Dont>
    </Spec>
  );
}

function RelationNoticeSpec() {
  return (
    <Spec id="plugin-settings-rules-notifications" title="Plugin settings rules — warnings when Tasty starts a plugin"
      when={<>When Tasty starts a plugin it checks the saved values. A value it <b>replaces</b> (a number out of range or not whole, a choice that is not an option, which takes the declared default) and a <b>rule the saved values break</b> (the values are kept and the plugin runs with them) each give a <b>warning</b> in the notification list. They are the existing NotificationItem at the warning level, with new copy and no new part: one warning per kind for each start of a plugin. The replaced one lists each setting as label: old → new; the mismatch one gives the plugin's sentences, then says the plugin runs with these values. Neither item adds an action: the list keeps its own (mark read, Jump).</>}>
      <Stage variant="solo" style={stageStyle}>
        {THEMES.map(([l, t]) => <NoticeList key={l} theme={t} label={l + " · warning · unread · expanded"} rows={[{ ...converted("en"), unread: true, expanded: true }, { ...mismatch("en"), unread: true, expanded: true }]} />)}
        {THEMES.map(([l, t]) => <NoticeList key={"c" + l} theme={t} label={l + " · read · collapsed · body clamped"} rows={[converted("en"), mismatch("en")]} />)}
        {[["Mocha", "mocha", "ko"], ["Latte", "latte", "ja"], ["Mocha", "mocha", "zh-Hans"]].map(([l, t, lang]) => (
          <NoticeList key={lang} theme={t} lang={lang} label={l + " · " + lang + " · expanded · labels, values and the rule sentence are the plugin's"} rows={[{ ...converted(lang), unread: true, expanded: true }, { ...mismatch(lang), unread: true, expanded: true }]} />
        ))}
      </Stage>
      <Meta
        specs={[["item", "existing NotificationItem · level warning · contract unchanged"], ["unit", "one warning per kind per plugin start: replaced values, broken rules"], ["replaced", "title plugin_notice.settings_changed_title · body settings_changed_body with one settings_changed_item line per value"], ["broken rule", "title settings_mismatch_title · body settings_mismatch_body: the plugin's sentences, one per line, then the fixed sentence"], ["{} in titles", "the plugin id, as plugin_notice.start_failed_title"], ["values in a line", "the item's label and option labels as the settings page shows them; a raw value when it is not an option"], ["source", "none, as the other plugin notices"], ["actions", "none added"], ["example", "one start of codex: approval policy held ask, not an option, and takes its default; the rule warning is about skip and sandbox, which the replacement does not touch"]]}
        tokens={[{ tok: "--tasty-notification-item-warning-glyph", use: "level glyph", color: "var(--tasty-notification-item-warning-glyph)" }]} />
      <Note><b>Copy.</b> <code>plugin_notice.settings_changed_title</code> “{rc("plugin_notice.settings_changed_title", "en", "{}")}” · <code>settings_changed_body</code> “{rc("plugin_notice.settings_changed_body", "en", "{}")}” · <code>settings_changed_item</code> “{rc("plugin_notice.settings_changed_item", "en", "{}", "{}", "{}")}” · <code>settings_mismatch_title</code> “{rc("plugin_notice.settings_mismatch_title", "en", "{}")}” · <code>settings_mismatch_body</code> “{rc("plugin_notice.settings_mismatch_body", "en", "{}")}”. ko, ja and zh-Hans are in <code>ui_kits/terminal/overlays/settings_relation_copy.js</code>.</Note>
    </Spec>
  );
}

function SettingsRelationSpecs() {
  return <><RelationRowsSpec /><RelationSaveSpec /><RelationNoticeSpec /></>;
}

export { SettingsRelationSpecs };
