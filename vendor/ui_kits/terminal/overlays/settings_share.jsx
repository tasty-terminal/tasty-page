// Tasty UI kit — Settings › General › Import / Export: the settings file (2026-12-23).
//   ShareHome      the page: Export and Import, no sign-in anywhere on it
//   ExportScreen   choose sections, then the file picker in save mode
//   ImportScreen   what a file or a Tasty Hub slot holds, before anything changes. Both sources use this one screen
//   ShareFilePage  the three wired together, as the Settings window mounts it
//   KbShareEntry   Keybindings › Import / Export: the way here with only Keyboard shortcuts selected
// Import and export act at once and work with saved settings. They do not go through the window's draft, so Save and Cancel
// neither apply nor undo them, and unsaved edits are settled first (UnsavedPopup).
// Copy: settings_share_copy.js. Default file name: tasty-settings-<YYYY-MM-DD>.toml.
import React from "react";
import { Button, CenterState, Icon } from "../../../components/index.js";
import { ss } from "./settings_share_copy.js";
import { useSettled } from "./settings_draft.jsx";
import { BODY, CAPTION, Col, Line, MONO, MUTED, Notice, RULE, SHARE_SECTIONS, SectionPicker, SectionRow, SelectAll, SharePage, SharePicker, ShareScreen, UnsavedPopup, WindowLayer, Working, counted } from "./settings_share_parts.jsx";

export const SHARE_FILE = "tasty-settings-2026-12-23.toml";
const WAIT_MS = 700;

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
export function ShareHome({ lang = "en", onExport, onImport }) {
  return (
    <SharePage lang={lang}>
      <p style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{ss("intro", lang)}</p>
      <div style={{ borderTop: RULE }}>
        <ActionRow glyph="download" title={ss("export_title", lang)} desc={ss("export_desc", lang)}
          action={<Button variant="secondary" size="sm" data-share-action="export" onClick={onExport}>{ss("export_button", lang)}</Button>} />
        <ActionRow glyph="file" title={ss("import_title", lang)} desc={ss("import_desc", lang)}
          action={<Button variant="secondary" size="sm" data-share-action="import" onClick={onImport}>{ss("import_button", lang)}</Button>} />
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
// phase: "choose" · "writing" · "failed" (cause: readonly, denied, space, other) · "unsure" (the result is not known)
// osError: the system's own words, on their own line, for a failure outside the three known causes
export function ExportScreen({ lang = "en", selected = SHARE_SECTIONS, onSelected, phase = "choose", cause = "readonly", path = "~/Documents/" + SHARE_FILE, osError, onBack, onExport, onRetry }) {
  const writing = phase === "writing";
  return (
    <ShareScreen lang={lang} title={ss("export_screen", lang)} onBack={onBack} action={<>
      {writing && <Working>{ss("exporting", lang)}</Working>}
      <Button variant="primary" size="sm" disabled={writing || !selected.length} title={selected.length ? undefined : ss("none_selected", lang)} onClick={onExport}>{ss("export_button", lang)}</Button>
    </>}>
      {phase === "failed" && (
        <Notice title={ss("export_failed", lang)} path={path} detail={cause === "other" ? osError : undefined} actions={<>
          <Button variant="secondary" size="sm" onClick={onRetry}>{ss("try_again", lang)}</Button>
          <Button variant="ghost" size="sm" onClick={onExport}>{ss("other_location", lang)}</Button>
        </>}>{ss("export_" + cause, lang)}</Notice>
      )}
      {phase === "unsure" && (
        <Notice tone="warning" title={ss("export_unsure", lang)} path={path} actions={<Button variant="secondary" size="sm" onClick={onRetry}>{ss("try_again", lang)}</Button>}>{ss("export_unsure_desc", lang)}</Notice>
      )}
      <p style={{ ...CAPTION, color: "var(--tasty-text-secondary)" }}>{ss("plain_note", lang)}</p>
      <SectionPicker lang={lang} selected={selected} onSelected={onSelected} disabled={writing} />
      {!selected.length && <p role="status" style={MUTED}>{ss("none_selected", lang)}</p>}
    </ShareScreen>
  );
}

// ── Import ─────────────────────────────────────────────────────────────────
// source: the file name, or the slot's name · title: the screen's title, the slot's when it is a slot
// rows: [{ id, kind: "ready" | "unused" | "unreadable", from: { platform, version, at }, ... }]
//   ready       changes (how many values change) · dropped { n, plugins } · unusable (a number) · adjusted { n, plugins } · theme { name, isNew, edited } · restart
//               dropped: values of plugins not installed here, settings and shortcuts alike. They are not kept.
//               unusable: values dropped for any other reason: an action or a modifier key this platform does not have, or
//               a value this Tasty does not know.
//               edited: the user has changed colors on top of the theme here, and the import clears them.
//               adjusted: plugin_settings values that break a rule their plugin declares. Only those go to their defaults,
//               and the rest of the section is imported. n counts the values that go to their defaults.
//   unreadable  reason: unknown · newer · value
// phase: "choose" · "importing" · "failed" (file: the one that could not be written; every change was undone)
// A file that cannot be read at all has no rows: error is toml, other, newer or size.
const rowNotes = (r, lang) => [
  ...(r.changes === undefined ? [] : [r.changes ? counted("changes", lang, r.changes) : ss("no_changes", lang)]),
  ...(r.theme ? [ss(r.theme.isNew ? "theme_new" : "theme_existing", lang, r.theme.name), ...(r.theme.edited ? [ss("theme_edited", lang)] : [])] : []),
  ...(r.dropped ? [counted("dropped", lang, r.dropped.n, r.dropped.plugins.join(", "))] : []),
  ...(r.unusable ? [counted("unusable", lang, r.unusable)] : []),
  ...(r.adjusted ? [counted("adjusted", lang, r.adjusted.n, r.adjusted.plugins.join(", "))] : []),
];
const rowTags = (r, lang) => [...(r.adjusted ? [ss("adjusted_tag", lang)] : []), ...(r.restart ? [ss("after_restart", lang)] : [])];
function ClassHead({ children, count }) {
  return <Line style={{ minHeight: "var(--tasty-settings-row-min-height)", borderBottom: RULE }}>{children}<span style={{ ...MUTED, ...MONO, marginLeft: "auto" }}>{count}</span></Line>;
}
const FILE_ERRORS = { toml: ["file_unreadable", "file_not_toml"], other: ["file_unreadable", "file_not_settings"], newer: ["file_newer", "file_newer_desc"], size: ["file_unreadable", "file_too_large"] };

export function ImportScreen({ lang = "en", title, source = SHARE_FILE, here = "linux", rows = [], selected, onSelected = () => {}, phase = "choose", file = "config.toml", error, notice, onBack, onImport, onChoose }) {
  const of = (kind) => rows.filter((r) => r.kind === kind);
  const ready = of("ready"), unused = of("unused"), unreadable = of("unreadable");
  const ids = ready.map((r) => r.id);
  const picked = selected ?? ids;
  const busy = phase === "importing";
  const heading = title ?? ss("import_screen", lang);
  if (error) {
    const [t, d] = FILE_ERRORS[error];
    return (
      <ShareScreen lang={lang} title={heading} onBack={onBack}>
        <Notice title={ss(t, lang)} path={source} actions={<Button variant="secondary" size="sm" onClick={onChoose}>{ss("choose_another", lang)}</Button>}>{ss(d, lang)}</Notice>
      </ShareScreen>
    );
  }
  const elsewhere = ready.some((r) => r.from.platform !== here);
  return (
    <ShareScreen lang={lang} title={heading} onBack={onBack} action={ids.length > 0 && <>
      {busy && <Working>{ss("importing", lang)}</Working>}
      <Button variant="primary" size="sm" disabled={busy || !picked.length} title={picked.length ? undefined : ss("none_selected", lang)} onClick={onImport}>{ss("import_action", lang)}</Button>
    </>}>
      {notice}
      {phase === "failed" && <Notice title={ss("import_failed", lang)} actions={<Button variant="secondary" size="sm" onClick={onImport}>{ss("try_again", lang)}</Button>}>{ss("import_failed_desc", lang, file)}</Notice>}
      <Col gap="var(--tasty-space-xs)">
        <span title={source} style={{ ...BODY, color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{source}</span>
        {ids.length > 0 && <p style={{ ...CAPTION, color: "var(--tasty-text-secondary)" }}>{ss("overwrite_note", lang)}</p>}
        {elsewhere && <p style={{ ...CAPTION, color: "var(--tasty-text-secondary)" }}>{ss("other_platform_note", lang)}</p>}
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
  { id: "general", kind: "ready", from: MAC, changes: 6, unusable: 2 },
  { id: "notification", kind: "ready", from: LINUX, changes: 0 },
  { id: "terminal_input", kind: "ready", from: LINUX, changes: 2 },
  { id: "theme", kind: "ready", from: MAC, theme: { name: "Harbor Night", isNew: true, edited: true } },
  { id: "appearance", kind: "ready", from: LINUX, changes: 3 },
  { id: "keybindings", kind: "ready", from: MAC, changes: 14, dropped: { n: 2, plugins: ["k8s-lens", "s3-browser"] } },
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
export function useSettledAsk(lang) {
  const { dirty, keep, drop } = useSettled();
  const [next, setNext] = React.useState(null);
  const ask = (fn) => { if (dirty) setNext(() => fn); else fn(); };
  const go = (settle) => { const fn = next; settle(); setNext(null); fn(); };
  const popup = next && <WindowLayer onClose={() => setNext(null)}><UnsavedPopup lang={lang} onCancel={() => setNext(null)} onDiscard={() => go(drop)} onSave={() => go(keep)} /></WindowLayer>;
  return [ask, popup];
}

// only: sections selected on arrival (Keybindings sends ["keybindings"]), which opens Export.
export function ShareFilePage({ lang = "en", only = null, onFlash = () => {} }) {
  const [view, setView] = React.useState(only ? "export" : "home");
  const [selected, setSelected] = React.useState(only || SHARE_SECTIONS);
  const [picked, setPicked] = React.useState(undefined);
  const [picker, setPicker] = React.useState(null);
  const [busy, setBusy] = React.useState(false);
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
  const home = (from) => { clearTimeout(timer.current); setBusy(false); backTo.current = from; setView("home"); };
  const run = (then) => { setBusy(true); timer.current = setTimeout(() => { setBusy(false); then(); }, WAIT_MS); };
  const pick = () => {
    const mode = picker;
    setPicker(null);
    if (mode === "save") run(() => { onFlash(ss("exported", lang, "~/Documents/" + SHARE_FILE)); home("export"); });
    else { setPicked(undefined); setView("import"); }
  };
  const ready = SHARE_ROWS.filter((r) => r.kind === "ready").map((r) => r.id);
  return (
    <div ref={box} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {view === "home" && <ShareHome lang={lang} onExport={() => { setSelected(SHARE_SECTIONS); setView("export"); }} onImport={() => ask(() => setPicker("open"))} />}
      {view === "export" && <ExportScreen lang={lang} selected={selected} onSelected={setSelected} phase={busy ? "writing" : "choose"} onBack={() => home("export")} onExport={() => ask(() => setPicker("save"))} />}
      {view === "import" && <ImportScreen lang={lang} rows={SHARE_ROWS} selected={picked} onSelected={setPicked} phase={busy ? "importing" : "choose"} onBack={busy ? undefined : () => home("import")}
        onImport={() => run(() => { onFlash(importedToast(SHARE_ROWS, picked ?? ready, lang)); home("import"); })} />}
      {picker && <WindowLayer onClose={() => setPicker(null)}><SharePicker mode={picker} file={"~/Documents/" + SHARE_FILE} title={ss(picker === "save" ? "export_screen" : "import_screen", lang)} confirm={picker === "save" ? "Save" : "Open"} onClose={() => setPicker(null)} onPick={pick} /></WindowLayer>}
      {asking}
    </div>
  );
}
