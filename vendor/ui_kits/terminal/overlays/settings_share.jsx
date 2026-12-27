// Tasty UI kit — Settings › General › Import / Export: the settings file (2026-12-23).
//   ShareHome      the page: Export and Import, no sign-in anywhere on it
//   ResultNotice   what the last export or import left to say, first on that page
//   ExportScreen   choose sections, then the file picker in save mode
//   ImportScreen   what a file or a Tasty Hub slot holds, before anything changes. Both sources use this one screen
//   ShareFilePage  the three wired together, as the Settings window mounts it. The window holds the screen it is on and
//                  what is selected (state, onState), so they stand while another section shows
//   KbShareEntry   Keybindings › Import / Export: the way here with only Keyboard shortcuts selected
// Import and export act at once and work with saved settings. They do not go through the window's draft, so Save and Cancel
// neither apply nor undo them, and unsaved edits are settled first (UnsavedPopup).
// Copy: settings_share_copy.js. Default file name: tasty-settings-<YYYY-MM-DD>.toml.
import React from "react";
import { Button, CenterState, Icon } from "../../../components/index.js";
import { sh } from "./settings_hub_copy.js";
import { ss } from "./settings_share_copy.js";
import { useSettled } from "./settings_draft.jsx";
import { BODY, BUSY_DELAY_MS, BusyDelay, CAPTION, Col, Line, MONO, MUTED, Notice, RULE, SHARE_SECTIONS, SectionPicker, SectionRow, SelectAll, SharePage, SharePicker, ShareScreen, UnsavedPopup, WindowLayer, Working, counted, listed, sectionNames } from "./settings_share_parts.jsx";

export const SHARE_FILE = "tasty-settings-2026-12-23.toml";
const WAIT_MS = 700;
export const THEME_FOLDER = "~/.tasty/themes";

// Why nothing was written, in the language Tasty runs in. at: the path or the file name the sentence names.
//   import  write (a file could not be replaced, every change was undone) · locked (before anything was written) · themes ·
//           busy (another import) · start (Tasty is starting, closing or has too much to write) · other ·
//           changed (the list no longer held and Settings had closed, so there was no list to make again)
//           With slots, changed speaks of the settings here only: what a slot held is in memory since the list was made.
//           The sentences speak of this import only: the warning of an earlier one may stand over them.
//   export  readonly · denied · space · start · themes · none (no chosen section could be exported) · other ·
//           exists (a file nobody was asked about, and Settings had closed, so no picker could ask)
const IMPORT_CAUSE = { write: "import_failed_desc", locked: "import_locked", themes: "import_themes", busy: "import_busy", start: "import_not_started", other: "import_other", changed: "import_changed" };
const EXPORT_CAUSE = { start: "export_not_started", themes: "export_themes", none: "export_none" };
export const importCause = (cause, lang, at, slots = false) => (slots && cause === "changed" ? sh("import_changed", lang) : ss(IMPORT_CAUSE[cause], lang, at));
export const exportCause = (cause, lang, at) => ss(EXPORT_CAUSE[cause] ?? "export_" + cause, lang, at);
// The system's own words stand under the sentence, only for a cause that comes from the system.
const FROM_SYSTEM = ["locked", "themes", "other"];

// ── The page ───────────────────────────────────────────────────────────────
function ActionRow({ glyph, title, desc, action }) {
  return (
    <Line style={{ alignItems: "flex-start", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-md) 0", borderBottom: RULE }}>
      <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}><Icon name={glyph} size="var(--tasty-icon-size-md)" /></span>
      <Col gap="var(--tasty-label-detail-gap)" style={{ flex: 1 }}>
        <span style={{ ...BODY, color: "var(--tasty-text-primary)" }}>{title}</span>
        <p style={{ ...MUTED, maxWidth: "var(--tasty-measure-md)" }}>{desc}</p>
      </Col>
      <span style={{ flex: "none", display: "inline-flex" }}>{action}</span>
    </Line>
  );
}
// result. First the one about an import that may be half done, which a later result never replaces. One computer can undo one import,
// so there is one such notice and it stands here, also when the import came from a Tasty Hub slot. Then the ends of exports and of
// imports, newest first in each. A new one never takes away one that was not seen. Those of the slots are on the Tasty Hub page
// (HubResult):
//   { kind: "importUnsure", osError }                 no Close: it stands until the import is undone or a later one succeeds
//   { kind: "importDamaged" }                         it can't be undone, now or after a restart. Stands until Close
//   { kind: "exportUnsure", path }                    the result was lost after Settings had closed: the file may be there
//   { kind: "notApplied", names }                     imported, but Tasty kept these values
//   { kind: "exported", path, leftOut, repaired }     section ids left out of the file, and the ones with a value changed for it
//   { kind: "importFailed" | "exportFailed", path, cause, at, osError }   it failed after Settings had closed
//   { kind: "importFile", path, error, osError }      the file could not be read any more (error: FILE_ERRORS)
export function ResultNotice({ lang = "en", result: r, onClose }) {
  const close = <Button variant="secondary" size="sm" onClick={onClose}>{ss("close", lang)}</Button>;
  if (r.kind === "importUnsure") return <Notice tone="warning" title={ss("import_unsure", lang)} detail={r.osError}>{ss("import_unsure_desc", lang)}</Notice>;
  if (r.kind === "importDamaged") return <Notice tone="warning" title={ss("import_damaged", lang)} actions={close}>{ss("import_damaged_desc", lang)}</Notice>;
  if (r.kind === "exportUnsure") return <Notice tone="warning" title={ss("export_unsure", lang)} path={r.path} actions={close}>{ss("export_unsure_desc", lang)}</Notice>;
  if (r.kind === "importFile") return <Notice title={ss(FILE_ERRORS[r.error][0], lang)} path={r.path} detail={r.osError} actions={close}>{ss(FILE_ERRORS[r.error][1], lang)}</Notice>;
  if (r.kind === "notApplied") return <Notice tone="warning" title={ss("not_applied", lang)} actions={close}>{ss("not_applied_desc", lang, listed(r.names, lang))}</Notice>;
  if (r.kind === "exported") {
    const out = r.leftOut?.length > 0, changed = r.repaired?.length > 0;
    return (
      <Notice tone={out ? "warning" : "info"} title={ss(out ? "left_out" : "repaired", lang)} path={r.path} actions={close}>
        <Col gap="var(--tasty-space-xs)">
          {out && <span>{ss("left_out_desc", lang, sectionNames(r.leftOut, lang))}</span>}
          {changed && <span>{ss("repaired_desc", lang, sectionNames(r.repaired, lang))}</span>}
        </Col>
      </Notice>
    );
  }
  const [title, why] = r.kind === "importFailed" ? ["import_failed", importCause] : ["export_failed", exportCause];
  return <Notice title={ss(title, lang)} path={r.path} detail={r.osError} actions={close}>{why(r.cause, lang, r.at)}</Notice>;
}
// reading: a chosen file is being read, shown after the busy delay. Both buttons stay on: the file chosen last is the one read.
export function ShareHome({ lang = "en", results = [], reading = false, onClose, onExport, onImport }) {
  return (
    <SharePage lang={lang}>
      {results.map((r, i) => <ResultNotice key={i} lang={lang} result={r} onClose={onClose} />)}
      <p style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{ss("intro", lang)}</p>
      <div style={{ borderTop: RULE }}>
        <ActionRow glyph="download" title={ss("export_title", lang)} desc={ss("export_desc", lang)}
          action={<Button variant="secondary" size="sm" data-share-action="export" onClick={onExport}>{ss("export_button", lang)}</Button>} />
        <ActionRow glyph="file" title={ss("import_title", lang)} desc={ss("import_desc", lang)}
          action={<Line>{reading && <Working>{ss("reading", lang)}</Working>}<Button variant="secondary" size="sm" data-share-action="import" onClick={onImport}>{ss("import_button", lang)}</Button></Line>} />
      </div>
      <p style={{ ...MUTED, maxWidth: "var(--tasty-measure-xl)" }}>{ss("not_included", lang)}</p>
    </SharePage>
  );
}
export function KbShareEntry({ lang = "en", onExport, onOpen }) {
  return (
    <SharePage lang={lang}>
      <p style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{ss("kb_intro", lang)}</p>
      <div style={{ borderTop: RULE }}>
        <ActionRow glyph="download" title={ss("kb_export_title", lang)} desc={ss("kb_export_desc", lang)} action={<Button variant="secondary" size="sm" onClick={onExport}>{ss("kb_export_button", lang)}</Button>} />
        <ActionRow glyph="file" title={ss("kb_import_title", lang)} desc={ss("kb_import_desc", lang)} action={<Button variant="secondary" size="sm" onClick={onOpen}>{ss("kb_import_button", lang)}</Button>} />
      </div>
    </SharePage>
  );
}

// ── Export ─────────────────────────────────────────────────────────────────
// phase: "choose" · "writing" · "failed" (cause: exportCause) · "unsure" (the result is not known)
// osError: the system's own words, on their own line, for a cause Tasty has no sentence of its own for
// With no section selected the notice's buttons are disabled too, since they write the same selection.
export function ExportScreen({ lang = "en", selected = SHARE_SECTIONS, onSelected, phase = "choose", cause = "readonly", path = "~/Documents/" + SHARE_FILE, osError, onBack, onExport, onRetry }) {
  const writing = phase === "writing";
  const none = !selected.length;
  const why = none ? ss("none_selected", lang) : undefined;
  return (
    <ShareScreen lang={lang} title={ss("export_screen", lang)} onBack={onBack} action={<>
      {writing && <Working>{ss("exporting", lang)}</Working>}
      <Button variant="primary" size="sm" disabled={writing || none} title={why} onClick={onExport}>{ss("export_button", lang)}</Button>
    </>}>
      {phase === "failed" && (
        <Notice title={ss("export_failed", lang)} path={path} detail={FROM_SYSTEM.includes(cause) ? osError : undefined} actions={<>
          <Button variant="secondary" size="sm" disabled={none} title={why} onClick={onRetry}>{ss("try_again", lang)}</Button>
          <Button variant="ghost" size="sm" disabled={none} title={why} onClick={onExport}>{ss("other_location", lang)}</Button>
        </>}>{exportCause(cause, lang, THEME_FOLDER)}</Notice>
      )}
      {phase === "unsure" && (
        <Notice tone="warning" title={ss("export_unsure", lang)} path={path} actions={<Button variant="secondary" size="sm" disabled={none} title={why} onClick={onRetry}>{ss("try_again", lang)}</Button>}>{ss("export_unsure_desc", lang)}</Notice>
      )}
      <p style={{ ...CAPTION, color: "var(--tasty-text-secondary)" }}>{ss("plain_note", lang)}</p>
      <SectionPicker lang={lang} selected={selected} onSelected={onSelected} disabled={writing} />
      {none && <p role="status" style={MUTED}>{ss("none_selected", lang)}</p>}
    </ShareScreen>
  );
}

// ── Import ─────────────────────────────────────────────────────────────────
// source: the file name, or the slot's name · title: the screen's title, the slot's when it is a slot
// rows: [{ id, kind: "ready" | "unused" | "unreadable", from: { platform, version, at }, ... }]
//   ready       changes (how many values change; a plugin's value that is not stored counts as its declared default) · reset (a number) · taken (a number) · dropped { n, plugins } · unusable (a number) · adjusted { n, plugins } · theme { name, isNew, edited } · restart
//               reset: how many of the changes go to a default because the section does not have the value, whoever saved it: an
//               older Tasty, another platform, or a computer without the plugin. One that is at its default already is no change
//               and is not counted, nor is one in taken, dropped or adjusted. A plugin's setting or command that its plugin
//               no longer declares has no default, so its removal is only in changes. Zero, or a theme section: no line.
//               taken: keybindings only. How many of the changes are actions the section does not have that end without some or
//               all of their default keys, since other actions of the section use them. Also when the action has its default
//               keys now. Never counted in reset, which is only for a result that is the default. Zero: no line.
//               dropped: values of plugins not installed here, settings and shortcuts alike. They are not kept.
//               unusable: values dropped for any other reason: an action or a modifier key this platform does not have, or
//               a value this Tasty does not know.
//               edited: the user has changed colors on top of the theme here, and the import clears them.
//               adjusted: plugin_settings values that break a rule their plugin declares. Only those go to their defaults,
//               and the rest of the section is imported. n counts the values that go to their defaults.
//   unreadable  reason: unknown · newer · value
// phase: "choose" · "importing" · "failed" (cause: importCause, file: the one it names, osError)
// updated: section ids. Import was pressed, but it would no longer do what the list showed, so nothing was imported and the
//          list was made again. The sections that differ are named; the selection stays.
// A file that cannot be read at all has no rows: error is open (osError), toml, other, newer or size. start, themes and failed
// (any other reason, osError): Tasty could not make the list, though the file could be read. reading: another file is being read.
const rowNotes = (r, lang) => [
  ...(r.changes === undefined ? [] : [r.changes ? counted("changes", lang, r.changes) : ss("no_changes", lang)]),
  ...(r.reset ? [counted("reset", lang, r.reset)] : []),
  ...(r.taken ? [counted("default_taken", lang, r.taken)] : []),
  ...(r.theme ? [ss(r.theme.isNew ? "theme_new" : "theme_existing", lang, r.theme.name), ...(r.theme.edited ? [ss("theme_edited", lang)] : [])] : []),
  ...(r.dropped ? [counted("dropped", lang, r.dropped.n, r.dropped.plugins.join(", "))] : []),
  ...(r.unusable ? [counted("unusable", lang, r.unusable)] : []),
  ...(r.adjusted ? [counted("adjusted", lang, r.adjusted.n, r.adjusted.plugins.join(", "))] : []),
];
const rowTags = (r, lang) => [...(r.adjusted ? [ss("adjusted_tag", lang)] : []), ...(r.restart ? [ss("after_restart", lang)] : [])];
function ClassHead({ children, count }) {
  return <Line style={{ minHeight: "var(--tasty-settings-row-min-height)", borderBottom: RULE }}>{children}<span style={{ ...MUTED, ...MONO, marginLeft: "auto" }}>{count}</span></Line>;
}
const FILE_ERRORS = { open: ["file_unreadable", "file_open"], toml: ["file_unreadable", "file_not_toml"], other: ["file_unreadable", "file_not_settings"], newer: ["file_newer", "file_newer_desc"], size: ["file_unreadable", "file_too_large"] };

export function ImportScreen({ lang = "en", title, source = SHARE_FILE, here = "linux", rows = [], selected, onSelected = () => {}, phase = "choose", cause = "write", file = "config.toml", osError, updated, error, reading = false, notice, onBack, onImport, onChoose }) {
  const of = (kind) => rows.filter((r) => r.kind === kind);
  const ready = of("ready"), unused = of("unused"), unreadable = of("unreadable");
  const ids = ready.map((r) => r.id);
  const picked = selected ?? ids;
  const busy = phase === "importing";
  const heading = title ?? ss("import_screen", lang);
  if (error) {
    const [t, d] = FILE_ERRORS[error] ?? ["import_failed", null];
    return (
      <ShareScreen lang={lang} title={heading} onBack={onBack} action={reading && <Working>{ss("reading", lang)}</Working>}>
        <Notice title={ss(t, lang)} path={source} detail={osError} actions={<>
          {!d && <Button variant="secondary" size="sm" onClick={onImport}>{ss("try_again", lang)}</Button>}
          <Button variant={d ? "secondary" : "ghost"} size="sm" onClick={onChoose}>{ss("choose_another", lang)}</Button>
        </>}>{d ? ss(d, lang) : importCause(error === "failed" ? "other" : error, lang, THEME_FOLDER)}</Notice>
      </ShareScreen>
    );
  }
  return (
    <ShareScreen lang={lang} title={heading} onBack={onBack} action={ids.length > 0 && <>
      {busy && <Working>{ss("importing", lang)}</Working>}
      <Button variant="primary" size="sm" disabled={busy || !picked.length} title={picked.length ? undefined : ss("none_selected", lang)} onClick={onImport}>{ss("import_action", lang)}</Button>
    </>}>
      {notice}
      {updated?.length > 0 && <Notice tone="warning" title={ss("list_updated", lang)}>{ss("list_updated_desc", lang, sectionNames(updated, lang))}</Notice>}
      {phase === "failed" && <Notice title={ss("import_failed", lang)} detail={FROM_SYSTEM.includes(cause) ? osError : undefined} actions={<Button variant="secondary" size="sm" disabled={!picked.length} title={picked.length ? undefined : ss("none_selected", lang)} onClick={onImport}>{ss("try_again", lang)}</Button>}>{importCause(cause, lang, cause === "themes" ? THEME_FOLDER : file)}</Notice>}
      <Col gap="var(--tasty-space-xs)">
        <span title={source} style={{ ...BODY, color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{source}</span>
        {ids.length > 0 && <p style={{ ...CAPTION, color: "var(--tasty-text-secondary)" }}>{ss("overwrite_note", lang)}</p>}
      </Col>
      {ids.length === 0 && <CenterState natural glyph="file" title={ss("nothing_title", lang)} sub={ss("nothing_desc", lang)} />}
      {ids.length > 0 && (
        <Col gap="0">
          <Line style={{ minHeight: "var(--tasty-settings-row-min-height)", borderBottom: RULE }}>
            <SelectAll label={ss("class_ready", lang)} ids={ids} selected={picked} onSelected={onSelected} disabled={busy} />
            <span role="status" style={{ ...MUTED, marginLeft: "auto" }}>{ss("selected_count", lang, picked.length, ids.length)}</span>
          </Line>
          {ready.map((r) => <SectionRow key={r.id} id={r.id} lang={lang} here={here} from={r.from} desc={false} notes={rowNotes(r, lang)} tags={rowTags(r, lang)}
            checked={picked.includes(r.id)} disabled={busy} onToggle={(id, on) => onSelected(on ? [...picked, id] : picked.filter((x) => x !== id))} />)}
        </Col>
      )}
      {unreadable.length > 0 && (
        <Col gap="0">
          <ClassHead count={unreadable.length}><span style={{ ...BODY, color: "var(--tasty-text-primary)" }}>{ss("class_unreadable", lang)}</span></ClassHead>
          {unreadable.map((r) => <UnreadableRow key={r.id} r={r} lang={lang} here={here} />)}
        </Col>
      )}
      {unused.length > 0 && (
        <Col gap="0">
          <ClassHead count={unused.length}><span style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{ss("class_unused", lang)}</span></ClassHead>
          <p style={{ ...MUTED, paddingTop: "var(--tasty-space-xs)" }}>{ss("class_unused_desc", lang)}</p>
          {unused.map((r) => <SectionRow key={r.id} id={r.id} lang={lang} kind="unused" from={r.from} />)}
        </Col>
      )}
    </ShareScreen>
  );
}
// A section this Tasty does not know has no name here, so its row shows the file's own key.
function UnreadableRow({ r, lang, here }) {
  return <SectionRow id={r.id} lang={lang} kind="unreadable" from={r.from} here={here} reason={ss("reason_" + r.reason, lang)} />;
}

// ── Samples ────────────────────────────────────────────────────────────────
const LINUX = { platform: "linux", version: "0.14.0", at: "2026-12-20 18:04" };
const MAC = { platform: "macos", version: "0.14.0", at: "2026-12-21 09:12" };
const PHONE = { platform: "android", version: "0.6.0", at: "2026-12-18 22:40" };
export const SHARE_ROWS = [
  { id: "language", kind: "ready", from: LINUX, changes: 1, restart: true },
  { id: "general", kind: "ready", from: MAC, changes: 6, reset: 2, unusable: 2 },
  { id: "notification", kind: "ready", from: LINUX, changes: 0 },
  { id: "terminal_input", kind: "ready", from: { ...LINUX, version: "0.12.0" }, changes: 2, reset: 1 },
  { id: "theme", kind: "ready", from: MAC, theme: { name: "Harbor Night", isNew: true, edited: true } },
  { id: "appearance", kind: "ready", from: LINUX, changes: 3 },
  { id: "keybindings", kind: "ready", from: MAC, changes: 14, reset: 3, taken: 2, dropped: { n: 2, plugins: ["k8s-lens", "s3-browser"] } },
  { id: "plugin_settings", kind: "ready", from: LINUX, changes: 5, dropped: { n: 3, plugins: ["k8s-lens"] }, adjusted: { n: 2, plugins: ["markdown", "git-graph"] } },
  { id: "bars", kind: "unreadable", from: { ...MAC, version: "0.15.0" }, reason: "newer" },
  { id: "overlay", kind: "unreadable", from: LINUX, reason: "value" },
  { id: "pane_groups", kind: "unreadable", from: { ...MAC, version: "0.15.0" }, reason: "unknown" },
  { id: "easy_controls", kind: "unused", from: PHONE },
  { id: "key_remote", kind: "unused", from: PHONE },
  { id: "layouts", kind: "unused", from: PHONE },
];
export const importedToast = (rows, picked, lang) => counted(rows.some((r) => r.restart && picked.includes(r.id)) ? "imported_restart" : "imported", lang, picked.length);

// ── Wired ──────────────────────────────────────────────────────────────────
// A press that reads or writes settings waits until the window has no unsaved edits. ask(next) runs next at once, or after
// Save changes or Discard changes. popup is the question while it is open.
// saving: the popup waits for the file to be written, then the press goes on. slots: asked from the Tasty Hub page.
export function useSettledAsk(lang, slots = false) {
  const { dirty, keep, drop } = useSettled();
  const [next, setNext] = React.useState(null);
  const [saving, setSaving] = React.useState(false);
  const timer = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const ask = (fn) => { if (dirty) setNext(() => fn); else fn(); };
  const go = (settle) => { const fn = next; settle(); setNext(null); fn(); };
  const save = () => { setSaving(true); timer.current = setTimeout(() => { setSaving(false); go(keep); }, WAIT_MS); };
  const popup = next && <WindowLayer onClose={saving ? null : () => setNext(null)}><UnsavedPopup lang={lang} slots={slots} phase={saving ? "saving" : "ask"} onCancel={() => setNext(null)} onDiscard={() => go(drop)} onSave={save} /></WindowLayer>;
  return [ask, popup];
}

// state: { view, selected, picked }, held by the host; a part left out, or null, is the first state. onState takes an
// updater, as React's setter does. Without onState the page holds its own. The file picker and the waits (busy, reading)
// stay here: leaving the page ends them.
export function ShareFilePage({ lang = "en", state = null, onState, onFlash = () => {} }) {
  const [own, setOwn] = React.useState(null);
  const { view = "home", selected = SHARE_SECTIONS, picked } = (onState ? state : own) || {};
  const put = (part) => (onState || setOwn)((s) => ({ ...s, ...part }));
  const setView = (v) => put({ view: v });
  const setSelected = (v) => put({ selected: v });
  const setPicked = (v) => put({ picked: v });
  const [picker, setPicker] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
  const [reading, setReading] = React.useState(false);
  const [ask, asking] = useSettledAsk(lang);
  const box = React.useRef(null);
  const timer = React.useRef(0);
  const backTo = React.useRef(null);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  // Back takes itself off the page, so the focus goes to the button that led to the screen just left.
  React.useEffect(() => {
    if (view !== "home" || !backTo.current) return;
    box.current?.querySelector(`[data-share-action="${backTo.current}"]`)?.focus({ preventScroll: true });
    backTo.current = null;
  }, [view]);
  const home = (from) => { clearTimeout(timer.current); setBusy(false); setReading(false); backTo.current = from; setView("home"); };
  const run = (then) => { setBusy(true); timer.current = setTimeout(() => { setBusy(false); then(); }, WAIT_MS); };
  const pick = () => {
    const mode = picker;
    setPicker(null);
    if (mode === "save") run(() => { onFlash(ss("exported", lang, "~/Documents/" + SHARE_FILE)); home("export"); });
    else {
      clearTimeout(timer.current);
      setReading(true);
      timer.current = setTimeout(() => { setReading(false); setPicked(undefined); setView("import"); }, WAIT_MS);
    }
  };
  const ready = SHARE_ROWS.filter((r) => r.kind === "ready").map((r) => r.id);
  return (
    <BusyDelay.Provider value={BUSY_DELAY_MS}><div ref={box} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {view === "home" && <ShareHome lang={lang} reading={reading} onExport={() => { clearTimeout(timer.current); setReading(false); setSelected(SHARE_SECTIONS); setView("export"); }} onImport={() => ask(() => setPicker("open"))} />}
      {view === "export" && <ExportScreen lang={lang} selected={selected} onSelected={setSelected} phase={busy ? "writing" : "choose"} onBack={() => home("export")} onExport={() => ask(() => setPicker("save"))} />}
      {view === "import" && <ImportScreen lang={lang} rows={SHARE_ROWS} selected={picked} onSelected={setPicked} phase={busy ? "importing" : "choose"} onBack={busy ? undefined : () => home("import")}
        onImport={() => run(() => { onFlash(importedToast(SHARE_ROWS, picked ?? ready, lang)); home("import"); })} />}
      {picker && <WindowLayer onClose={() => setPicker(null)}><SharePicker mode={picker} file={"~/Documents/" + SHARE_FILE} title={ss(picker === "save" ? "export_screen" : "import_screen", lang)} confirm={picker === "save" ? "Save" : "Open"} onClose={() => setPicker(null)} onPick={pick} /></WindowLayer>}
      {asking}
    </div></BusyDelay.Provider>
  );
}
