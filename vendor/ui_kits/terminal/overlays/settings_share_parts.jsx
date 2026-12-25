// Tasty UI kit — the parts Settings › General › Import / Export and Tasty Hub share (2026-12-23).
//   SHARE_GROUPS     the sections, in the order and under the names of the Settings tabs they come from
//   SectionPicker    choose sections: Select all, one group per tab, a count
//   SectionRow       one section, in the picker and in the import preview
//   Notice           a tinted message with its buttons under it
//   SharePopup       a popup frame inside the Settings window, WindowLayer puts one over that window
//   ShareScreen      a detail screen of a DrillDown: back bar with the action, one 620 column under it
//   WindowToast      the Settings window's own toast: the shared Toast card, at the bottom right over the footer
//   SharePicker      where the in-app file picker mounts
// Copy: settings_share_copy.js. No tokens of its own.
import React from "react";
import { createPortal } from "react-dom";
import { Button, Checkbox, DrillDown, Icon, IconButton, Input, Spinner, Tag, Toast } from "../../../components/index.js";
import { hasCopy, ss } from "./settings_share_copy.js";
import { sh } from "./settings_hub_copy.js";
import { endChildEscape } from "./shared.jsx";

export const RULE = "var(--tasty-border-width) solid var(--tasty-separator)";
export const BODY = { fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", margin: 0 };
export const CAPTION = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", margin: 0 };
export const MUTED = { ...CAPTION, color: "var(--tasty-text-muted)" };
export const MONO = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)" };
export const ONE_LINE = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
export const HEADING = { fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" };
export const Col = ({ gap = "var(--tasty-space-sm)", style, children, ...rest }) => <div {...rest} style={{ display: "flex", flexDirection: "column", gap, minWidth: 0, ...style }}>{children}</div>;
export const Line = ({ gap = "var(--tasty-space-sm)", style, children, ...rest }) => <div {...rest} style={{ display: "flex", alignItems: "center", gap, minWidth: 0, ...style }}>{children}</div>;
export const Rule = () => <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)" }} />;

// ── Sections ───────────────────────────────────────────────────────────────
// The section ids are the file's own names. desc: the section has a second line (section.<id>_desc).
export const SHARE_GROUPS = [
  { id: "general", sections: ["language", "general", "notification", "accessibility", "modifier_hint", "overlay", "remote_attach"] },
  { id: "terminal", sections: ["terminal_input", "performance"] },
  { id: "appearance", sections: ["theme", "appearance", "bars"] },
  { id: "keybindings", sections: ["keybindings"] },
  { id: "misc", sections: ["task_pipeline", "anomaly_detection", "child_graph"] },
  { id: "plugins", sections: ["plugin_settings"] },
];
export const SHARE_SECTIONS = SHARE_GROUPS.flatMap((g) => g.sections);
export const ANDROID_SECTIONS = ["easy_controls", "key_remote", "layouts"];
const WITH_DESC = ["general", "performance", "appearance", "keybindings"];
// A section this Tasty does not know has no name, so it shows as the key the file has.
export const sectionName = (id, lang) => (hasCopy("section." + id) ? ss("section." + id, lang) : id);
const KNOWN = [...SHARE_SECTIONS, ...ANDROID_SECTIONS];
// Known sections in the order of Settings, then the ones this Tasty does not know.
export const inOrder = (ids) => [...KNOWN.filter((id) => ids.includes(id)), ...new Set(ids.filter((id) => !KNOWN.includes(id)))];
export const listed = (names, lang) => names.join(lang === "ja" || lang === "zh-Hans" ? "、" : ", ");
export const sectionNames = (ids, lang) => listed(inOrder(ids).map((id) => sectionName(id, lang)), lang);
export const PLATFORM = { linux: "Linux", macos: "macOS", windows: "Windows", android: "Android" };
// A count's text: the _one form for 1.
export const counted = (name, lang, n, ...rest) => (n === 1 ? ss(name + "_one", lang, ...rest) : ss(name, lang, n, ...rest));

// Where a section came from: platform, Tasty version, time. other: another platform than this computer's, its name in a Tag.
function Source({ from, here }) {
  const other = from.platform !== here;
  return (
    <Line gap="var(--tasty-space-xs)" style={{ flex: "none" }}>
      {other ? <Tag variant="info">{PLATFORM[from.platform]}</Tag> : <span style={MUTED}>{PLATFORM[from.platform]}</span>}
      <span style={{ ...MUTED, ...MONO }}>{from.version} · {from.at}</span>
    </Line>
  );
}

// kind: "pick" a checkbox (with checked, onToggle) · "unused" and "unreadable" cannot be chosen, so they have no checkbox:
// unused reads muted with no glyph, unreadable has the warning glyph in the checkbox's place and its reason under the name.
// notes: lines under the name · tags: short Tags after the name · from, here: the source, left out when choosing what to export
export function SectionRow({ id, lang = "en", kind = "pick", checked = true, disabled = false, onToggle = () => {}, from, here = "linux", notes = [], tags = [], reason, desc = true }) {
  const name = sectionName(id, lang);
  const lines = [...(desc && WITH_DESC.includes(id) && kind === "pick" ? [ss("section." + id + "_desc", lang)] : []), ...notes];
  const slot = { width: "var(--tasty-checkbox-size)", flex: "none", display: "inline-flex", justifyContent: "center" };
  return (
    <div data-share-section={id} style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: "var(--tasty-label-detail-gap)", minHeight: "var(--tasty-settings-row-min-height)", padding: "var(--tasty-space-xs) 0", boxSizing: "border-box" }}>
      <Line style={{ justifyContent: "space-between", gap: "var(--tasty-space-md)", flexWrap: "wrap", rowGap: "var(--tasty-label-detail-gap)" }}>
        <Line>
          {kind === "pick" ? <Checkbox label={name} checked={checked} disabled={disabled} onChange={(e) => onToggle(id, e.target.checked)} />
            : <>
              <span style={{ ...slot, color: "var(--tasty-accent-warning-raised)" }}>{kind === "unreadable" && <Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" />}</span>
              <span style={{ ...BODY, color: kind === "unused" ? "var(--tasty-text-muted)" : "var(--tasty-text-primary)" }}>{name}</span>
            </>}
          {tags.map((t) => <Tag key={t}>{t}</Tag>)}
        </Line>
        {from && <Source from={from} here={kind === "unused" ? from.platform : here} />}
      </Line>
      {(lines.length > 0 || reason) && (
        <Col gap="var(--tasty-label-detail-gap)" style={{ paddingLeft: "calc(var(--tasty-checkbox-size) + var(--tasty-space-sm))" }}>
          {reason && <span style={{ ...CAPTION, color: "var(--tasty-text-secondary)" }}>{reason}</span>}
          {lines.map((l) => <span key={l} style={MUTED}>{l}</span>)}
        </Col>
      )}
    </div>
  );
}

// The select-all box over ids: none, some or all of them in selected.
export function SelectAll({ label, ids, selected, onSelected, disabled, ...rest }) {
  const n = ids.filter((id) => selected.includes(id)).length;
  return <Checkbox label={label} checked={n === ids.length && n > 0} mixed={n > 0 && n < ids.length} disabled={disabled}
    onChange={() => onSelected(n === ids.length ? selected.filter((id) => !ids.includes(id)) : [...new Set([...selected, ...ids])])} {...rest} />;
}

export function SectionPicker({ lang = "en", selected, onSelected = () => {}, disabled = false }) {
  const toggle = (id, on) => onSelected(on ? [...selected, id] : selected.filter((x) => x !== id));
  return (
    <Col gap="var(--tasty-space-md)">
      <Line style={{ minHeight: "var(--tasty-settings-row-min-height)", borderBottom: RULE }}>
        <SelectAll label={ss("select_all", lang)} ids={SHARE_SECTIONS} selected={selected} onSelected={onSelected} disabled={disabled} />
        <span role="status" style={{ ...MUTED, marginLeft: "auto" }}>{ss("selected_count", lang, selected.length, SHARE_SECTIONS.length)}</span>
      </Line>
      {SHARE_GROUPS.map((g) => (
        <Col key={g.id} gap="0">
          {/* A tab with one section has nothing to select at once, so its heading has no box. */}
          <Line style={{ minHeight: "var(--tasty-button-height-sm)" }}>
            {g.sections.length > 1 && <SelectAll ids={g.sections} selected={selected} onSelected={onSelected} disabled={disabled} aria-label={ss("select_group", lang, ss("group_" + g.id, lang))} />}
            <span style={HEADING}>{ss("group_" + g.id, lang)}</span>
          </Line>
          <div style={{ paddingLeft: g.sections.length > 1 ? "calc(var(--tasty-checkbox-size) + var(--tasty-space-sm))" : 0 }}>
            {g.sections.map((id) => <SectionRow key={id} id={id} lang={lang} checked={selected.includes(id)} disabled={disabled} onToggle={toggle} />)}
          </div>
        </Col>
      ))}
    </Col>
  );
}

// ── Messages ───────────────────────────────────────────────────────────────
const TONES = {
  danger: { glyph: "alertCircle", ink: "var(--tasty-accent-danger-raised)" },
  warning: { glyph: "alertTriangle", ink: "var(--tasty-accent-warning-raised)" },
  info: { glyph: "info", ink: "var(--tasty-accent-info-raised)" },
};
// title may be left out: the text then stands beside the glyph. actions sit under the tint, on the page's own ground.
// lines: more lines of the same text, each with the gap that the title and the text have between them
export function Notice({ tone = "danger", title, path, children, lines = [], detail, actions }) {
  const t = TONES[tone];
  const text = { ...CAPTION, color: "var(--tasty-text-primary)", overflowWrap: "anywhere" };
  return (
    <Col role={tone === "info" ? undefined : "alert"}>
      <div style={{ display: "flex", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderRadius: "var(--tasty-radius)",
        background: `var(--tasty-tint-${tone}-bg)`, border: `var(--tasty-border-width) solid var(--tasty-tint-${tone}-border)` }}>
        <span style={{ display: "inline-flex", flex: "none", color: t.ink }}><Icon name={t.glyph} size="var(--tasty-icon-size-md)" /></span>
        <Col gap="var(--tasty-space-xs)" style={{ flex: 1 }}>
          {title && <span style={{ ...BODY, fontWeight: "var(--tasty-font-weight-semibold)", color: t.ink }}>{title}</span>}
          {path && <span title={path} style={{ ...text, ...MONO }}>{path}</span>}
          {children && <span style={text}>{children}</span>}
          {lines.map((line) => <span key={line} style={text}>{line}</span>)}
          {detail && <span title={detail} style={{ ...text, ...MONO, ...ONE_LINE }}>{detail}</span>}
        </Col>
      </div>
      {actions && <Line style={{ flexWrap: "wrap" }}>{actions}</Line>}
    </Col>
  );
}
// The app's shared card as it is: accent rail, no glyph, body wraps. still: drawn in the flow, for a specimen
export const WindowToast = ({ still, variant = "success", children }) => (still ? <Toast variant={variant}>{children}</Toast> : (
  <div style={{ position: "absolute", right: "var(--tasty-space-md)", bottom: "var(--tasty-toast-stack-offset-bottom-settings)", zIndex: 6, display: "flex" }}><Toast variant={variant}>{children}</Toast></div>
));
// BusyDelay: how long Working stays away, so that a short wait does not flicker. A specimen draws the state itself (0), the wired
// pages use BUSY_DELAY_MS. now: a line that is the page's own text while it waits for the user, never delayed.
export const BUSY_DELAY_MS = 200; // --tasty-motion-busy-delay
export const BusyDelay = React.createContext(0);
// before: what stands in this place until the line shows
export function Working({ now = false, before = null, children }) {
  const ms = React.useContext(BusyDelay);
  const [shown, setShown] = React.useState(now || !ms);
  React.useEffect(() => { if (shown) return undefined; const t = setTimeout(() => setShown(true), ms); return () => clearTimeout(t); }, []);
  return !shown ? before : <Line role="status" style={{ ...CAPTION, color: "var(--tasty-text-secondary)" }}><Spinner size="var(--tasty-icon-size-sm)" label={children} />{children}</Line>;
}

// ── Popups inside the Settings window ──────────────────────────────────────
// While a popup is open it holds the keys of its Settings window, as the shortcut-conflict confirm and the file picker do:
// the rest of the window is inert, Tab goes round the popup, every Esc ends here and an unmodified one calls onClose.
// onClose null: Esc does nothing (work in progress, or a recovery key not yet stored). A press on the scrim never closes.
// When the popup goes, the focus returns to the control that opened it if that is still there.
const FOCUSABLE = "a[href], button, input, select, textarea, [tabindex]";
const stops = (root) => Array.from(root.querySelectorAll(FOCUSABLE)).filter((el) => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length > 0);
function useHeldKeys(ref, onClose) {
  const close = React.useRef(onClose);
  close.current = onClose;
  React.useEffect(() => {
    const box = ref.current;
    const host = box?.parentElement;
    if (!host) return undefined;
    const opener = document.activeElement;
    let lastIn = true;
    const mark = (e) => { lastIn = e.target instanceof Node && host.contains(e.target); };
    const inHost = (t) => (t instanceof Node && t !== document.body && t !== document.documentElement ? host.contains(t) : lastIn);
    const behind = Array.from(host.children).filter((el) => el !== box && !el.inert);
    behind.forEach((el) => { el.inert = true; });
    (box.querySelector("[data-first-focus] input, input[data-first-focus], button[data-first-focus]") || stops(box)[0])?.focus({ preventScroll: true });
    const onKey = (e) => {
      if (e.key === "Tab" && inHost(e.target)) {
        const list = stops(box);
        e.preventDefault();
        if (!list.length) return;
        const at = list.indexOf(document.activeElement);
        list[e.shiftKey ? (at <= 0 ? list.length - 1 : at - 1) : (at + 1) % list.length].focus({ preventScroll: true });
        return;
      }
      endChildEscape(e, () => { if (close.current) close.current(); });
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("pointerdown", mark, true);
    window.addEventListener("focusin", mark, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("pointerdown", mark, true);
      window.removeEventListener("focusin", mark, true);
      behind.forEach((el) => { el.inert = false; });
      const at = document.activeElement;
      if ((!at || at === document.body || !at.isConnected) && opener instanceof HTMLElement && opener.isConnected && !opener.closest("[inert]")) opener.focus({ preventScroll: true });
    };
  }, []);
}
function Layer({ onClose, children }) {
  const ref = React.useRef(null);
  useHeldKeys(ref, onClose);
  return <div ref={ref} style={{ position: "absolute", inset: 0, zIndex: 5, display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--tasty-space-lg)", background: "var(--tasty-scrim-bg)" }}>{children}</div>;
}
// Draws a popup over the whole Settings window from anywhere inside it.
export function WindowLayer({ onClose, children }) {
  const at = React.useRef(null);
  const [host, setHost] = React.useState(null);
  React.useEffect(() => { setHost(at.current?.closest("[data-settings-window]") ?? null); }, []);
  return <span ref={at} hidden>{host && createPortal(<Layer onClose={onClose}>{children}</Layer>, host)}</span>;
}

// tone: a glyph before the title, "danger" (something is deleted) or "warning" · left: what the footer shows before its
// buttons · onEnter: Enter in a field does the default action
// It is never higher than its window without the space around it. What is between the title and the buttons scrolls then, with
// the wheel and, while a button has the focus, with the up and down arrows, Page Up and Page Down. The scrollbar shows for as
// long as something is out of view, not only under the pointer, as a cut between two rows looks like the end. It stands in the
// space at the right, so nothing gets narrower. The space under the title doesn't scroll, so a cut row stays clear of the title.
// The thumb is drawn here, as a browser may hide its own. from: where the scroll stands at first, 0 top to 1 end, for specimens
export function SharePopup({ lang = "en", title, tone, children, left, actions, onEnter, from = 0 }) {
  const id = React.useId();
  const body = React.useRef(null);
  const [bar, setBar] = React.useState(null);
  const place = () => {
    const { scrollTop, scrollHeight, clientHeight } = body.current;
    setBar(scrollHeight > clientHeight + 1 ? { top: `${(100 * scrollTop) / scrollHeight}%`, height: `${(100 * clientHeight) / scrollHeight}%` } : null);
  };
  React.useLayoutEffect(() => {
    const el = body.current;
    el.scrollTop = from * (el.scrollHeight - el.clientHeight);
    place();
    const sizes = new ResizeObserver(place);
    sizes.observe(el);
    sizes.observe(el.firstElementChild);
    return () => sizes.disconnect();
  }, []);
  const scroll = (e) => {
    const step = { ArrowUp: -0.1, ArrowDown: 0.1, PageUp: -0.9, PageDown: 0.9 }[e.key];
    const el = body.current;
    if (!step || e.target.tagName !== "BUTTON" || !el || el.scrollHeight <= el.clientHeight) return;
    e.preventDefault();
    el.scrollTop += step * el.clientHeight;
  };
  return (
    <div role={tone ? "alertdialog" : "dialog"} aria-modal="true" aria-labelledby={id} lang={lang}
      onKeyDown={(e) => { scroll(e); if (e.key === "Enter" && onEnter && e.target.tagName === "INPUT" && e.target.type !== "checkbox" && !e.nativeEvent.isComposing) { e.preventDefault(); onEnter(); } }}
      style={{ width: "var(--tasty-info-modal-width)", maxWidth: "100%", maxHeight: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", overflow: "hidden", background: "var(--tasty-bg-panel)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", fontFamily: "var(--tasty-font-ui)", textAlign: "left" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-space-md) 0" }}>
        {tone && <span style={{ display: "inline-flex", flex: "none", color: TONES[tone].ink }}><Icon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>}
        <span id={id} style={{ minWidth: 0, fontSize: "var(--tasty-font-size-max)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{title}</span>
      </div>
      <div style={{ position: "relative", minHeight: 0, display: "flex", flexDirection: "column", marginTop: "var(--tasty-space-sm)" }}>
        <div ref={body} onScroll={place} style={{ minHeight: 0, overflowY: "auto", scrollbarWidth: "none" }}><Col gap="var(--tasty-space-md)" style={{ padding: "0 var(--tasty-space-md)" }}>{children}</Col></div>
        {bar && <div aria-hidden="true" style={{ position: "absolute", top: "var(--tasty-size-2)", bottom: "var(--tasty-size-2)", right: "var(--tasty-size-2)", width: "var(--tasty-size-6)", pointerEvents: "none" }}>
          <span data-part="thumb" style={{ position: "absolute", left: 0, right: 0, ...bar, borderRadius: "var(--tasty-radius-pill)", background: "var(--tasty-scrollbar-thumb)" }} />
        </div>}
      </div>
      <Line style={{ flexWrap: "wrap", justifyContent: "flex-end", padding: "var(--tasty-space-md)" }}>
        {left && <span style={{ marginRight: "auto", minWidth: 0 }}>{left}</span>}
        {actions}
      </Line>
    </div>
  );
}
export const PopupText = ({ children }) => <p style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{children}</p>;

// phase: "ask" · "saving" (every button disabled, Esc does nothing) · "failed" (nothing was saved and the edits stay in the
// window, osError: the system's own words) · slots: asked from the Tasty Hub page
// left: with "failed", the names of the edits that are still not saved when others were saved in the same press. Those are in
// effect and no longer edits of the window, so Discard changes drops only the ones named.
export function UnsavedPopup({ lang = "en", phase = "ask", osError, left = [], slots = false, onCancel, onDiscard, onSave }) {
  const busy = phase === "saving";
  const text = slots ? sh : ss;
  const some = left.length > 0;
  return (
    <SharePopup lang={lang} title={ss("unsaved_title", lang)} left={busy && <Working>{ss("unsaved_saving", lang)}</Working>} actions={<>
      <Button variant="ghost" disabled={busy} onClick={onCancel}>{ss("cancel", lang)}</Button>
      <Button variant="secondary" disabled={busy} onClick={onDiscard}>{ss("unsaved_discard", lang)}</Button>
      <Button variant="primary" data-first-focus="" disabled={busy} onClick={onSave}>{ss("unsaved_save", lang)}</Button>
    </>}>
      {phase === "failed" && <Notice title={ss(some ? "unsaved_partial" : "unsaved_failed", lang)} detail={osError}>{some ? text("unsaved_partial_desc", lang, listed(left, lang)) : text("unsaved_failed_desc", lang)}</Notice>}
      <PopupText>{text("unsaved_body", lang)}</PopupText>
    </SharePopup>
  );
}

// ── Screens ────────────────────────────────────────────────────────────────
// The cap is the width of the content, without the space around it, on a screen and on a page alike.
export function ShareScreen({ lang = "en", title, onBack, action, children }) {
  const ref = React.useRef(null);
  // The control that opened the screen is gone, so the focus goes to Back and stays in the window.
  React.useEffect(() => { if (onBack && document.activeElement === document.body && !ref.current?.closest("[inert]")) ref.current?.querySelector(".tasty-drilldown__backbar button")?.focus({ preventScroll: true }); }, []);
  return (
    <div ref={ref} lang={lang} style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <DrillDown view="detail" title={title} backLabel={ss("back", lang)} onBack={onBack} actions={action}
        detail={<div style={{ padding: "var(--tasty-space-lg)" }}><Col gap="var(--tasty-space-md)" style={{ maxWidth: "var(--tasty-settings-content-max-width)" }}>{children}</Col></div>} />
    </div>
  );
}
export const SharePage = ({ lang = "en", children }) => (
  <div className="tasty-scroll" lang={lang} style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "var(--tasty-space-lg)" }}>
    <Col gap="var(--tasty-space-lg)" style={{ maxWidth: "var(--tasty-settings-content-max-width)" }}>{children}</Col>
  </div>
);

// The in-app file picker (640 × 480, local files) mounts here. Its own design does not change: this stands for its place.
export function SharePicker({ mode, file, title, confirm, onClose, onPick }) {
  return (
    <div role="dialog" aria-modal="true" aria-label={title} style={{ width: "var(--tasty-info-modal-width)", maxWidth: "100%", background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }}>
      <Line style={{ height: "var(--tasty-titlebar-height)", padding: "0 var(--tasty-space-sm) 0 var(--tasty-space-md)", background: "var(--tasty-bg-app)", borderBottom: RULE }}>
        <span style={{ ...BODY, flex: 1, color: "var(--tasty-titlebar-fg)" }}>{title}</span>
        <IconButton size="sm" aria-label="Close" onClick={onClose}><Icon name="close" /></IconButton>
      </Line>
      <Col style={{ padding: "var(--tasty-space-md)" }}>
        <p style={MUTED}>The in-app file picker opens here in {mode} mode.</p>
        <Input block mono value={file} readOnly aria-label="File" />
        <Line style={{ justifyContent: "flex-end" }}>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" data-first-focus="" onClick={onPick}>{confirm}</Button>
        </Line>
      </Col>
    </div>
  );
}
