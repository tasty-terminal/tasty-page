// Keybindings: the pages under Settings › Keybindings. An action's keys are kept per action; a key combination that is
// set runs its action and does not reach the terminal, and any other key goes to the terminal as before. Which actions
// there are, their defaults (the desktop's Tasty preset) and the three presets are the product's; this section draws
// them. A key is recorded from a hardware keyboard only, so every page says so when none is connected.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Band, FrameButton, Reason, Replace } from "../parts/feedback.jsx";
import { FormBar } from "../parts/form.jsx";
import { KEY_CHIP_TOKENS, KeyChord, KeyChords, RecordField } from "../parts/key-chip.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowButton, RowValue } from "../parts/list-row.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { PopupButton } from "../parts/input-popup.jsx";
import { sIn } from "../strings/remote.js";
import { SAMPLES } from "../strings/length-samples.js";
import { st, stIn } from "../strings/settings.js";
import { ACTIONS, actionName, qa, qaIn } from "../strings/quick-actions.js";
import { fkIn } from "../strings/floating-keys.js";
import { szIn } from "../strings/screen-sizes.js";
import { huIn } from "../strings/hub.js";
import { Prose, SpecTable, TokenValue } from "./kit.jsx";
import { ConfirmBody, OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";

export const GROUPS = ["workspace", "pane", "tab", "surface", "bars"];
// A group's name. The bars' is the heading of a layout's page.
export const groupName = (g, w) => (g === "bars" ? w.z("size_bars_heading") : w.t(`keybind_group_${g}`));
// The desktop's Windows and Linux presets give these actions the same keys, so they are one preset here.
export const PRESETS = ["Tasty", "Mac", "Windows/Linux"];

// Sample keys of the other presets, for the comparison. The presets' contents are the desktop's; these are examples of
// the page, not the presets' values.
const MAC = { "workspace.new": ["Meta+Shift+N"], "workspace.close": ["Meta+Shift+W"], "pane.split_right": ["Meta+D"], "pane.split_down": ["Meta+Shift+D"], "pane.close": ["Meta+Alt+W"],
  "tab.new": ["Meta+T"], "tab.close": ["Meta+W"], "tab.rename": ["F2"], "surface.split_right": ["Meta+Alt+D"], "surface.split_down": ["Meta+Alt+Shift+D"], "surface.close": ["Meta+Shift+Alt+W"] };
export const TASTY = Object.fromEntries(ACTIONS.map((a) => [a.id, a.keys]));

// The words functions of a frame: settings words, remote words, Easy controls words, floating keys words, screen
// size and bar words, Tasty Hub words, and the app's action names.
export const words = (lang = "en") => ({
  t: lang === "en" ? st : (key, ...args) => stIn(SAMPLES, lang, key, ...args),
  q: lang === "en" ? qa : (key, ...args) => qaIn(lang, key, ...args),
  r: (key, ...args) => sIn(SAMPLES, lang, key, ...args),
  p: (key, ...args) => fkIn(lang, key, ...args),
  z: (key, ...args) => szIn(lang, key, ...args),
  h: (key, ...args) => huIn(lang, key, ...args),
  a: (id) => actionName(id, lang),
  lang,
});
const EN = words();

// A summary over a preview: a text block of its own, body size, secondary ink.
export function TextBlock({ children }) {
  return <div style={{ flex: "none", padding: "var(--tasty-space-md) var(--tasty-android-popup-padding-x)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{children}</div>;
}

const noKeyboardBand = (w) => <Band tone="info" text={w.t("keybind_no_keyboard")} />;

// The bar at the bottom of every Keybindings page while the draft has changes: how many actions changed, then Discard
// and Save. Edits (a key added, removed or reassigned, a preset applied) go to the draft and take effect on Save. n: the
// actions whose keys differ from the saved keys; 0 draws no bar. pressed: "discard" or "save".
export function DraftBar({ n, pressed, w = EN }) {
  if (!n) return null;
  return (
    <FormBar>
      <span style={{ flex: "1 1 auto", minWidth: 0, alignSelf: "center", padding: "0 var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)",
        color: "var(--tasty-text-secondary)" }}>{w.t("keybind_unsaved", n)}</span>
      <FrameButton label={w.t("btn_discard")} pressed={pressed === "discard"} />
      <FrameButton label={w.q("btn_save")} primary pressed={pressed === "save"} />
    </FormBar>
  );
}

// Settings › Keybindings. preset: the Preset row's value, a preset name or "custom". keyboard: a hardware keyboard is
// connected. band: a result band over the rows. pressed: "preset", or a group.
// draft: the actions changed and not saved.
export function KeysPage({ preset = "Tasty", keyboard = true, band = null, draft = 0, pressed, w = EN }) {
  return (
    <PageFrame title={w.t("settings_keys")} pressed={pressed} bar={<DraftBar n={draft} pressed={pressed} w={w} />}>
      {!keyboard && noKeyboardBand(w)}
      {band}
      <GroupHeading label={w.t("keybind_actions_heading")} />
      {GROUPS.map((g) => <ListRow key={g} name={groupName(g, w)} chevron pressed={pressed === g} />)}
      <GroupHeading label={w.t("keybind_all_heading")} rule />
      <ListRow name={w.t("keybind_preset")} pressed={pressed === "preset"} end={<RowValue pressed={pressed === "preset"}>{preset === "custom" ? w.t("keybind_preset_custom") : preset}</RowValue>} />
    </PageFrame>
  );
}

// Settings › Keybindings › a group. keys: the keys in effect by action id. keyboard: as above.
export function GroupPage({ group = "pane", keys = TASTY, keyboard = true, draft = 0, pressed, w = EN }) {
  return (
    <PageFrame title={groupName(group, w)} bar={<DraftBar n={draft} pressed={pressed} w={w} />}>
      {!keyboard && noKeyboardBand(w)}
      {ACTIONS.filter((a) => a.group === group).map((a) => (
        <ListRow key={a.id} name={w.a(a.id)} chevron pressed={pressed === a.id}
          end={<KeyChords chords={keys[a.id] || []} more={(n) => w.t("keybind_more", n)} none={w.t("compare_none")} />} />
      ))}
    </PageFrame>
  );
}

// The page of one action: a row per key, each with a remove button, then Add key. id: the action.
export function ActionPage({ id = "pane.close", chords, keyboard = true, draft = 0, pressed, w = EN }) {
  const list = chords || TASTY[id];
  const group = ACTIONS.find((a) => a.id === id).group;
  return (
    <PageFrame title={w.a(id)} sub={groupName(group, w)} bar={<DraftBar n={draft} pressed={pressed} w={w} />}>
      {!keyboard && noKeyboardBand(w)}
      {list.map((c, i) => (
        <ListRow key={c} name={<KeyChord chord={c} />} end={<RowButton icon="trash" label={w.t("keybind_remove")} pressed={pressed === `remove-${i}`} />} />
      ))}
      <ListRow icon="plus" name={w.t("keybind_add")} disabled={!keyboard} reason={w.t("keybind_add_no_keyboard")} pressed={pressed === "add"} rule={list.length > 0} />
    </PageFrame>
  );
}

// The recording popup over an action's page. state: "wait" (nothing held yet), "held" (modifiers down), "plain" (a key
// the terminal takes, refused), "lost" (the keyboard went away).
export function RecordPopup({ id = "pane.close", chords, state = "wait", held = "Ctrl+Alt", plain = "Q", draft = 0, width, height, w = EN }) {
  const reason = state === "plain" ? <Reason tone="error">{w.t("keybind_record_plain")}</Reason>
    : state === "lost" ? <Reason tone="warning">{w.t("keybind_record_lost")}</Reason>
      : <Reason>{w.t("keybind_record_cancel_hint")}</Reason>;
  return (
    <OverPage lang={w.lang} width={width} height={height} title={w.a(id)} page={<ActionPage id={id} chords={chords} draft={draft} pressed="add" w={w} />}
      actions={<PopupButton label={w.r("btn_cancel")} />}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
        <RecordField hint={w.t("keybind_record_hint")} lost={state === "lost"} chord={state === "held" ? held : state === "plain" ? plain : null} held={state === "held"} />
        {reason}
      </div>
    </OverPage>
  );
}

// The confirmation after a key that another action has. key: the combination. other: the action that has it.
export function ConflictPopup({ id = "tab.rename", chord = "Alt+T", other = "tab.new", pressed, w = EN, width, height }) {
  return (
    <OverPage lang={w.lang} width={width} height={height} title={w.t("keybind_conflict_title")} page={<ActionPage id={id} pressed="add" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} pressed={pressed === "cancel"} /><PopupButton label={w.t("keybind_conflict_ok")} primary pressed={pressed === "ok"} /></>}>
      <ConfirmBody text={w.t("keybind_conflict_body", chord, w.a(other), w.a(id))} />
    </OverPage>
  );
}

// The question when leaving Keybindings with unsaved changes: by its back button or the system back. Discard leaves
// without saving, Cancel stays on Keybindings, Save saves and leaves. n: as DraftBar's.
export function LeavePopup({ n = 2, pressed, w = EN, width, height }) {
  return (
    <OverPage lang={w.lang} width={width} height={height} title={w.t("keybind_leave_title")} page={<KeysPage preset="custom" draft={n} pressed="back" w={w} />}
      actions={<><PopupButton label={w.t("btn_discard")} pressed={pressed === "discard"} /><PopupButton label={w.r("btn_cancel")} pressed={pressed === "cancel"} /><PopupButton label={w.q("btn_save")} primary pressed={pressed === "save"} /></>}>
      <ConfirmBody text={w.t("keybind_unsaved_body", n)} />
    </OverPage>
  );
}

// The question after Discard on the bar. Cancel keeps the draft; Discard drops it and the bar goes.
export function DiscardPopup({ n = 2, pressed, w = EN, width, height }) {
  return (
    <OverPage lang={w.lang} width={width} height={height} title={w.t("keybind_discard_title")} page={<KeysPage preset="custom" draft={n} pressed="discard" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} pressed={pressed === "cancel"} /><PopupButton label={w.t("btn_discard")} primary pressed={pressed === "discard"} /></>}>
      <ConfirmBody text={w.t("keybind_unsaved_body", n)} />
    </OverPage>
  );
}

// The Preset list over the Keybindings page. current: the preset in effect, or "custom", which no row checks.
export function PresetList({ current = "Tasty", pressed, w = EN, width, height }) {
  return (
    <OverPage lang={w.lang} kind="list" width={width} height={height} title={w.t("keybind_preset")} page={<KeysPage preset={current} pressed="preset" w={w} />}>
      {PRESETS.map((p) => <ListPopupRow key={p} label={p} current={current === p} pressed={pressed === p} />)}
    </OverPage>
  );
}

// What changes between the keys in effect and new ones, by group: a row per action whose keys differ, with what it has
// now on the detail line and what it gets at the end. Returns the parts and the count.
export function changes(now, next, w = EN) {
  const parts = [];
  let count = 0;
  GROUPS.forEach((g, gi) => {
    const rows = ACTIONS.filter((a) => a.group === g && (now[a.id] || []).join() !== (next[a.id] || []).join());
    if (!rows.length) return;
    parts.push(<GroupHeading key={g} label={groupName(g, w)} rule={parts.length > 0} />);
    rows.forEach((a) => {
      count += 1;
      const was = (now[a.id] || []).join(", ") || w.t("compare_none");
      parts.push(<ListRow key={a.id} name={w.a(a.id)} detail={w.t("compare_now", was)} detailMono={(now[a.id] || []).length > 0}
        end={<KeyChords chords={next[a.id] || []} more={(n) => w.t("keybind_more", n)} none={w.t("compare_none")} />} />);
    });
  });
  return { parts, count };
}

// The comparison page of a preset. title, sub: the page's title and second line.
export function PreviewPage({ title, sub, now = TASTY, next = MAC, pressed, w = EN }) {
  const { parts, count } = changes(now, next, w);
  return (
    <PageFrame title={title} sub={sub}
      bar={<FormBar><FrameButton label={w.r("btn_cancel")} pressed={pressed === "cancel"} /><FrameButton label={w.t("btn_apply")} primary disabled={!count} pressed={pressed === "apply"} /></FormBar>}>
      {count
        ? <><TextBlock>{w.t("keybind_preview_summary", count)}</TextBlock>{parts}</>
        : <Replace tone="empty" glyph="keyboard" title={w.t("keybind_preset_same_title")} />}
    </PageFrame>
  );
}

const custom = { ...TASTY, "tab.new": ["Alt+T", "Ctrl+Shift+T"], "pane.close": [] };
const doneBand = (text) => <Band tone="success" text={text} closable />;
const draftBand = (text) => <Band tone="info" text={text} closable />;

export function KeybindingsSection() {
  return (
    <Section id="keybindings" title="Keybindings">
      <div>
        <Spec id="keys-page" title="Keybindings page">
          <Stage eager variant="column" style={column}>
            <Cluster label="Settings › Keybindings: the action groups, then the rows that set every key at once"><Phone><KeysPage /></Phone></Cluster>
            <Cluster label="No hardware keyboard connected: a band over the rows, which stay as they are"><Phone><KeysPage keyboard={false} /></Phone></Cluster>
            <Cluster label="Keys changed from every preset"><Phone><KeysPage preset="custom" /></Phone></Cluster>
            <Cluster label="Changes not saved: the bar at the bottom"><Phone><KeysPage preset="custom" draft={2} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="keys-page-pressed" label="A group row pressed"><Phone><KeysPage pressed="pane" /></Phone></View>
            <View name="keys-page-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><KeysPage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Shows", "Drawn with"]}
            rows={[
              ["Title row", `Back and ${st("settings_keys")}. Back returns to Settings; with changes not saved it asks first (Saving and leaving)`, "Page frame"],
              [st("keybind_actions_heading"), `${GROUPS.map((g) => groupName(g, EN)).join(", ")}: one row each, a chevron at the end. The order is the desktop's, with the bars last`, "List row with a chevron"],
              [st("keybind_all_heading"), `${st("keybind_preset")} with the preset in effect at the end, or ${st("keybind_preset_custom")} when the keys match no preset. Keybindings have no file of their own: they go to and from a file with all settings, under Settings › ${st("settings_transfer")}`, "List row, end value"],
              ["No keyboard", `An info band over the rows: ${st("keybind_no_keyboard")} A condition, so no close button; it goes when a keyboard connects`, "Band"],
              ["Changes not saved", `The bar at the bottom: ${st("keybind_unsaved", 2)}, then ${st("btn_discard")} and ${qa("btn_save")}. The same bar on every Keybindings page (Saving and leaving)`, "Form bar"],
            ]} />
          <Prose k="keysPageNote" />
        </Spec>

        <Spec id="keys-group" title="A group of actions">
          <Stage eager variant="column" style={column}>
            <Cluster label="Pane: the Tasty preset"><Phone><GroupPage group="pane" /></Phone></Cluster>
            <Cluster label="Tab: two keys on New tab, none on Close pane"><Phone><GroupPage group="tab" keys={custom} /></Phone></Cluster>
            <Cluster label="Pane with no key on Close pane"><Phone><GroupPage group="pane" keys={custom} /></Phone></Cluster>
            <Cluster label="Bars: no default key"><Phone><GroupPage group="bars" /></Phone></Cluster>
          </Stage>
          <Views>
            {GROUPS.filter((g) => g !== "bars").map((g) => <View key={g} name={`keys-group-${g}`} label={groupName(g, EN)}><Phone><GroupPage group={g} /></Phone></View>)}
            <View name="keys-group-no-keyboard" label="No hardware keyboard"><Phone><GroupPage group="workspace" keyboard={false} /></Phone></View>
            <View name="keys-group-pressed" label="A row pressed"><Phone><GroupPage group="pane" pressed="pane.close" /></Phone></View>
            <View name="keys-group-draft" label="Changes not saved"><Phone><GroupPage group="tab" keys={custom} draft={2} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Row", "The action's name at the start, cut at its end. At the end its first key as a chip, then +N in secondary ink when it has N more, then the chevron. The end keeps half the row at most"],
              ["No key", `${st("compare_none")} in secondary ink in place of the chip`, ],
              ["Key chip", "One chip per combination, names joined by +, never one cap per key. Key names are values: Ctrl, Alt, Shift, Meta, F2 read the same in every language"],
              ["Tap", "Opens the action's page"],
              [EN.z("size_bars_heading"), "An action for each of the four bars, with no key in any preset. It collapses the bar or opens it at the window's size. While the bar is off in the layout on screen, the key does nothing. A key can be set whether the bar is on or off"],
            ]} />
        </Spec>

        <Spec id="keys-action" title="An action's keys">
          <Stage eager variant="column" style={column}>
            <Cluster label="One key"><Phone><ActionPage id="pane.close" /></Phone></Cluster>
            <Cluster label="Two keys"><Phone><ActionPage id="tab.new" chords={custom["tab.new"]} /></Phone></Cluster>
            <Cluster label="No key: Add key only"><Phone><ActionPage id="pane.close" chords={[]} /></Phone></Cluster>
            <Cluster label="No hardware keyboard: Add key not available, Remove still works"><Phone><ActionPage id="tab.new" chords={custom["tab.new"]} keyboard={false} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="keys-action-remove-pressed" label="Remove pressed"><Phone><ActionPage id="tab.new" chords={custom["tab.new"]} pressed="remove-1" /></Phone></View>
            <View name="keys-action-add-pressed" label="Add key pressed"><Phone><ActionPage id="tab.new" pressed="add" /></Phone></View>
            <View name="keys-action-draft" label="A key added, not saved"><Phone><ActionPage id="tab.new" chords={custom["tab.new"]} draft={1} /></Phone></View>
            <View name="keys-action-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><ActionPage id="tab.new" chords={custom["tab.new"]} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Title row", "Back, the action's name, and its group on the second line"],
              ["Key row", "The chip in the name's place. At the end a remove button, a row unit square with the trash glyph, whose content description is Remove key. A tap on it removes the key from the draft at once; nothing asks, as Discard brings it back. The row itself is not a target: a key is changed by adding the new one and removing the old"],
              [st("keybind_add"), "Last, after a rule when there are keys: a plus glyph and the words. A tap opens the recording popup. With no hardware keyboard the row stays in place, not available, with its reason on the detail line"],
              ["Touch and keyboard", "Every target is a row unit: the remove buttons and Add key are reached by touch, and by Tab and Enter from a keyboard. Nothing needs Esc or a long press"],
            ]} />
        </Spec>

        <Spec id="keys-record" title="Recording a key">
          <Stage eager variant="column" style={column}>
            <Cluster label="1. Opened: the hint, waiting for keys"><RecordPopup /></Cluster>
            <Cluster label="2. Modifiers held: the chip grows as keys go down"><RecordPopup state="held" /></Cluster>
            <Cluster label="A letter key alone: refused, the field keeps waiting"><RecordPopup state="plain" /></Cluster>
            <Cluster label="The keyboard went away while recording"><RecordPopup state="lost" /></Cluster>
          </Stage>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Popup", "The input popup, titled with the action's name. The field is the recording field: focused, centered words, one row unit. Under it one line of reason. One button, Cancel"],
              ["Recording", "Every key from the hardware keyboard goes to the field while the popup is open, none to the terminal or to the app's own keys. Held modifiers show as a chip ending in +…"],
              ["Taking the key", `A key that is not a modifier ends the combination. A free combination goes into the draft at once, the popup closes and the new row is on the page, with the bar's ${qa("btn_save")}. The popup has no Save button`],
              ["Cancel", `Cancel, the system back or Esc closes the popup and changes nothing. So Esc cannot be recorded: recording here always adds a key, so Esc has no other use. Hint: ${st("keybind_record_cancel_hint")}`],
              ["A key alone", `A to Z, 0 to 9, Space, - and = need Ctrl, Alt or Meta. Pressed alone, or with Shift only, the field keeps waiting and the reason says ${st("keybind_record_plain")} Every other key is taken alone: Enter, Tab, the arrows, F1 to F12, Home, End and the rest`],
              ["Keyboard gone", `The field loses its ring, the hint goes to disabled ink, and the reason says ${st("keybind_record_lost")} The popup stays, so the user can connect it again or cancel`],
              ["Touch only", "The popup is not reached without a keyboard: Add key is not available then. Cancel is a button, so a keyboard that goes away leaves a way out by touch"],
            ]} />
        </Spec>

        <Spec id="keys-conflict" title="A key another action has">
          <Stage eager variant="column" style={column}>
            <Cluster label="Alt+T, recorded for Rename tab, is New tab's"><ConflictPopup /></Cluster>
            <Cluster label={`${st("keybind_conflict_ok")} pressed`}><ConflictPopup pressed="ok" /></Cluster>
          </Stage>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["When", "A recorded combination is set for another action. The recording popup turns into this confirmation in place"],
              ["Title", st("keybind_conflict_title")],
              ["Body", st("keybind_conflict_body", "%1$s", "%2$s", "%3$s")],
              ["Buttons", `${sIn(SAMPLES, "en", "btn_cancel")}, then ${st("keybind_conflict_ok")}, filled. ${st("keybind_conflict_ok")} moves the key from the other action, which keeps its other keys, to this one, in the draft: two actions count as changed. Cancel changes nothing; the key stays where it was`],
            ]} />
        </Spec>

        <Spec id="keys-preset" title="Presets">
          <Stage eager variant="column" style={column}>
            <Cluster label="1. The list: the check on the preset in effect"><PresetList /></Cluster>
            <Cluster label="2. Mac picked: what changes"><Phone><PreviewPage title={st("keybind_preset_title", "Mac")} /></Phone></Cluster>
            <Cluster label={`3. ${st("btn_apply")}: back on Keybindings, the preset in the draft`}><Phone><KeysPage preset="Mac" draft={11} band={draftBand(st("keybind_preset_drafted", "Mac"))} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="keys-preset-custom" label="Keys match no preset: no check"><PresetList current="custom" /></View>
            <View name="keys-preset-same" label="Tasty picked while it is in effect"><Phone><PreviewPage title={st("keybind_preset_title", "Tasty")} next={TASTY} /></Phone></View>
            <View name="keys-preset-from-custom" label="Tasty picked over custom keys"><Phone><PreviewPage title={st("keybind_preset_title", "Tasty")} now={custom} next={TASTY} /></Phone></View>
            <View name="keys-preset-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><PreviewPage title={st("keybind_preset_title", "Mac")} /></Phone></View>
          </Views>
          <SpecTable head={["Step", "Rule"]}
            rows={[
              ["List", `A list popup titled ${st("keybind_preset")}: ${PRESETS.join(", ")}. The desktop's Windows and Linux presets give these actions the same keys, so they are one row, Windows/Linux. The check is on the preset in effect, and on none when the keys match no preset. A tap opens the comparison, also on the preset in effect`],
              ["Comparison", `A page titled with the preset. A text block says how many actions change, then the changed actions by group: the name, what it has now on the detail line, and what it gets at the end. Actions that stay the same are not listed`],
              ["Nothing changes", `A Replace in place of the rows: ${st("keybind_preset_same_title")}. ${st("btn_apply")} stays in place, not available`],
              ["Bar", `${sIn(SAMPLES, "en", "btn_cancel")} and ${st("btn_apply")}, at the bottom. Cancel and Back return to Keybindings and change nothing. The comparison is against the draft, so it shows what Apply changes from what is on the pages now`],
              ["Result", `${st("btn_apply")} puts the preset's keys into the draft and returns to Keybindings with an info band, ${st("keybind_preset_drafted", "Mac")}, that can be closed, and the bar. Nothing takes effect until ${qa("btn_save")}`],
            ]} />
        </Spec>

        <Spec id="keys-save" title="Saving and leaving">
          <Stage eager variant="column" style={column}>
            <Cluster label="1. Changes not saved: the bar"><Phone><KeysPage preset="custom" draft={2} /></Phone></Cluster>
            <Cluster label={`2. ${qa("btn_save")}: the keys take effect, the bar goes`}><Phone><KeysPage preset="custom" band={doneBand(st("keybind_saved"))} /></Phone></Cluster>
            <Cluster label="Back with changes not saved"><LeavePopup /></Cluster>
            <Cluster label={`${st("btn_discard")} on the bar`}><DiscardPopup /></Cluster>
          </Stage>
          <Views>
            <View name="keys-save-pressed" label={`${qa("btn_save")} pressed`}><Phone><KeysPage preset="custom" draft={2} pressed="save" /></Phone></View>
            <View name="keys-save-leave-pressed" label={`${qa("btn_save")} pressed in the question`}><LeavePopup pressed="save" /></View>
            <View name="keys-save-one" label="One change"><Phone><KeysPage preset="custom" draft={1} /></Phone></View>
            <View name="keys-save-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><KeysPage preset="custom" draft={2} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Draft", `Every edit goes to one draft for all Keybindings pages: a key added, removed or reassigned, a preset applied. The pages show the draft. Saved keys keep working until ${qa("btn_save")}`],
              ["Bar", `On every Keybindings page while the draft differs from the saved keys: ${st("keybind_unsaved", 2)} at the start, in secondary ink, then ${st("btn_discard")} and ${qa("btn_save")}, filled, last. The count is of actions whose keys differ; an edit undone by hand lowers it, and at 0 the bar goes`],
              [qa("btn_save"), `The draft takes effect at once and the bar goes. A success band, ${st("keybind_saved")}, that can be closed, over the rows of the page where it was pressed`],
              [st("btn_discard"), `Asks ${st("keybind_discard_title")}, with ${st("keybind_unsaved_body", 2)} ${sIn(SAMPLES, "en", "btn_cancel")} keeps the draft; ${st("btn_discard")}, filled, drops it, and the pages show the saved keys`],
              ["Leaving", `Back from a group or an action goes up and keeps the draft. Back from Keybindings, or the system back there, asks ${st("keybind_leave_title")}: ${st("btn_discard")} leaves without saving, ${sIn(SAMPLES, "en", "btn_cancel")} stays, ${qa("btn_save")}, filled, saves and leaves. A tap outside is ${sIn(SAMPLES, "en", "btn_cancel")}. With no changes, back leaves without asking`],
              ["Buttons", "The three buttons stay on one line on a phone; when the words do not fit they wrap, none shortened, as every popup's buttons do"],
            ]} />
        </Spec>

        <Spec id="keys-values" title="Values">
          <Stage eager variant="column" style={column}>
            <Cluster label="Chips"><div style={{ display: "flex", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)" }}>{["F2", "Alt+N", "Ctrl+Shift+W", "Meta+Alt+Shift+D"].map((c) => <KeyChord key={c} chord={c} />)}<KeyChord chord="Ctrl+Alt" held /></div></Cluster>
          </Stage>
          <SpecTable head={["Token", "Reads", "Value", "Sets"]} mono={[0, 2]} rows={KEY_CHIP_TOKENS.map(([n, from, use]) => [n, from, <TokenValue name={n} />, use])} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["New sizes", "None. The pages read the page frame's and the list row's tokens; the chip reads the desktop Kbd's colors at caption size"],
              ["Key names", "Ctrl, Alt, Shift, Meta, then the key: the order the desktop writes them. Not translated"],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
