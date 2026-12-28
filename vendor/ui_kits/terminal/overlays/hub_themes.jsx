// Tasty UI kit — themes on Tasty Hub (2026-12-17): find, install, update and remove themes inside the app.
// One part, HubThemes, drawn in two hosts:
//   host "settings"  Settings › Appearance › Theme, under the theme cards and their note
//   host "setup"     the setup wizard's Appearance step, last in the step
// The host draws the rule above the area and leaves both out when the settings file has no hub address. Only the heading
// differs: the settings section heading or the wizard's field label.
// view: closed · loading · list · noMatch · empty · failed (reason). Nothing is fetched while it is closed.
// Copy: hub_themes_copy.js (hub.themes.*). No tokens of its own.
// The frame of the list (states, search, pages, row) is hub_list.jsx, shared with plugins on Tasty Hub.
import React from "react";
import { Button, Tag } from "../../../components/index.js";
import { ht } from "./hub_themes_copy.js";
import { CAPTION, HUB_WAIT_MS, HubArea, HubDot, HubProgress, HubRow, MUTED, ONE_LINE, SECTION_HEADING, useHubSearch } from "./hub_list.jsx";
import { StatusLine } from "./plugin_auth.jsx";
import { SettingsNote } from "./settings_note.jsx";

const HEADING = {
  settings: SECTION_HEADING,
  setup: { ...CAPTION, color: "var(--tasty-text-secondary)", fontWeight: "var(--tasty-font-weight-semibold)" },
};

// ── Samples ────────────────────────────────────────────────────────────────
// The hub's list holds no colors. colors here is what a theme file turns out to hold once it is installed.
const NIGHT = { dark: true, crust: "#0e1420", base: "#141c2b", raised: "#27344a", text: "#d5dfee", secondary: "#b3c0d4", blue: "#7cc4e8", mauve: "#b9a5ee", green: "#9ad8a8" };
const PAPER = { dark: false, crust: "#e6dfd0", base: "#f6f1e6", raised: "#dcd3c0", text: "#3b3326", secondary: "#574c3a", blue: "#1f5fa8", mauve: "#7a3fb0", green: "#3d7a2c" };
const MOSS = { dark: true, crust: "#10150f", base: "#182017", raised: "#2c3a2a", text: "#dde6d6", secondary: "#bccab3", blue: "#8ec7c0", mauve: "#d3b0dc", green: "#a9d08a" };
export const HUB_THEMES = [
  { id: "harbor-night", name: "Harbor Night", summary: "Deep blue with soft signal lights.", author: "mina", v: "1.2.0", colors: NIGHT },
  { id: "paper-desk", name: "Paper Desk", summary: "Warm light theme for long reading, with dark ink and muted accents.", author: "oakfield", v: "2.0.1", colors: PAPER },
  { id: "dawn-mist", name: "새벽 안개", summary: "눈부심을 줄인 차분한 회청색 테마", author: "haneul", v: "0.9.0", colors: NIGHT },
  { id: "moss-garden", name: "苔の庭", summary: "深い緑と低めのコントラスト。", author: "kotaro", v: "1.0.3", colors: MOSS },
  { id: "long-name", name: "Quiet Evening at the Observatory, High Contrast Edition for Bright Rooms", summary: "A high contrast dark theme tuned for bright rooms, projectors and screens with a low black level.", author: "observatory-color-group", v: "3.14.2", colors: NIGHT },
  { id: "ink-wash", name: "水墨", summary: "以黑白灰为主的深色主题。", author: "lin", v: "1.1.0", colors: MOSS },
  { id: "slate-roof", name: "Slate Roof", summary: "Cool gray surfaces, one blue accent.", author: "tiler", v: "1.0.0", colors: NIGHT },
  { id: "lemon-grove", name: "Lemon Grove", summary: "Light, with a yellow tint and green prompts.", author: "mina", v: "0.4.2", colors: PAPER },
  { id: "kiln", name: "Kiln", summary: "Dark clay and ember reds.", author: "potter", v: "1.5.0", colors: MOSS },
  { id: "tide-table", name: "Tide Table", summary: "Blue-green dark theme with a calm ANSI set.", author: "oakfield", v: "1.0.8", colors: NIGHT },
  { id: "field-notes", name: "Field Notes", summary: "Khaki paper and pencil gray.", author: "surveyor", v: "1.3.0", colors: PAPER },
  { id: "low-sun", name: "Low Sun", summary: "Dim amber accents for late hours.", author: "haneul", v: "0.7.1", colors: MOSS },
];
// The five colors of a ThemeSwatch strip, in its order.
export const swatchColors = (c) => [c.crust, c.base, c.blue, c.mauve, c.green];
// A theme's colors as the roles a sample of it reads, set on the sample's own box.
export const themeRoles = (c) => ({
  "--tasty-bg-app": c.base, "--tasty-surface-raised": c.raised, "--tasty-surface-terminal-focused-bg": c.crust,
  "--tasty-text-primary": c.text, "--tasty-text-secondary": c.secondary,
});

// ── One theme ──────────────────────────────────────────────────────────────
// t: the hub's values (name, summary, author, v) and this computer's state:
//   installed   the installed version, or nothing · newer than it on the hub: Update. A theme file the user has edited is
//               the user's own theme, so its row has no installed version and reads Install, which adds a separate file
//   inUse       the theme in use: Remove is disabled, its tooltip says why
//   busy        "installing" · "updating": a spinner and the word take the buttons' place
//   failed      { what: "install" | "update" | "remove", reason }: one line under the row; Try again takes the place of
//               the button that failed
// locked: another row is busy, so every button here is disabled.
function HubThemeRow({ t, lang, locked, onInstall, onRemove }) {
  const update = !!t.installed && t.installed !== t.v;
  const failed = t.failed && t.failed.what;
  return (
    <HubRow data-hub-theme={t.id} name={t.name} summary={t.summary}
      tags={t.installed && <span style={{ flex: "none", display: "inline-flex" }}><Tag variant="success" dot={!!t.inUse}>{ht(t.inUse ? "in_use" : "installed", lang)}</Tag></span>}
      meta={<>
        <span style={ONE_LINE}>{t.author}</span>
        <HubDot />
        <span style={{ flex: "none", fontFamily: "var(--tasty-font-mono)" }}>{update ? t.installed + " → " + t.v : t.v}</span>
      </>}
      actions={t.busy ? <HubProgress>{ht(t.busy, lang)}</HubProgress> : (
        <>
          {(!t.installed || update) && (
            <Button variant="secondary" size="sm" disabled={locked} onClick={onInstall}>
              {ht(failed === "install" || failed === "update" ? "try_again" : update ? "update" : "install", lang)}</Button>
          )}
          {t.installed && (
            <span title={t.inUse ? ht("in_use_hint", lang) : undefined} style={{ display: "inline-flex" }}>
              <Button variant="ghost" size="sm" disabled={locked || !!t.inUse} onClick={onRemove}>{ht(failed === "remove" ? "try_again" : "remove", lang)}</Button></span>
          )}
        </>
      )}
      below={failed && !t.busy && <div role="alert"><StatusLine tone="danger" small>{ht(failed + "_failed", lang, t.failed.reason)}</StatusLine></div>} />
  );
}

// ── The area ───────────────────────────────────────────────────────────────
// view and the search line's props go to HubArea.
export function HubThemes({ host = "settings", lang = "en", rows = [], onInstall = () => {}, onRemove = () => {}, ...area }) {
  const busy = rows.some((t) => t.busy);
  return (
    <HubArea {...area} lang={lang} copy={(name) => ht(name, lang)} emptyGlyph="theme" heading={<div style={HEADING[host]}>{ht("title", lang)}</div>}
      // The setup wizard has its own page text and keeps the plain caption.
      intro={host === "settings" ? <SettingsNote>{ht("intro", lang)}</SettingsNote> : <p style={{ ...MUTED, maxWidth: "var(--tasty-measure-md)" }}>{ht("intro", lang)}</p>}>
      {rows.map((t) => <HubThemeRow key={t.id} t={t} lang={lang} locked={busy && !t.busy} onInstall={() => onInstall(t)} onRemove={() => onRemove(t)} />)}
    </HubArea>
  );
}

// The area with the sample list behind it: every press works, nothing leaves the page.
// installed: the host's installed themes, [{ id, v }] · inUse: the id of the theme in use
// onInstalled(theme) and onRemoved(id) change that list.
export function HubThemesDemo({ installed, inUse, onInstalled, onRemoved, ...look }) {
  const { area, found } = useHubSearch(HUB_THEMES, (t) => t.name + " " + t.summary + " " + t.author);
  const [busy, setBusy] = React.useState(null);
  const box = React.useRef(null);
  const fileTimer = React.useRef(0);
  const backTo = React.useRef(null);
  React.useEffect(() => () => clearTimeout(fileTimer.current), []);
  // A finished install or removal replaces the pressed button, so the focus goes to the row's next enabled button.
  React.useEffect(() => {
    if (busy || !backTo.current) return;
    const id = backTo.current;
    backTo.current = null;
    box.current?.querySelector(`[data-hub-theme="${id}"] button:not([disabled])`)?.focus({ preventScroll: true });
  }, [busy, installed]);
  const install = (t) => {
    setBusy({ id: t.id, word: t.installed ? "updating" : "installing" });
    fileTimer.current = setTimeout(() => { backTo.current = t.id; setBusy(null); onInstalled(t); }, HUB_WAIT_MS);
  };
  const rows = found.map((t) => ({
    ...t, installed: installed.find((x) => x.id === t.id)?.v, inUse: inUse === t.id, busy: busy && busy.id === t.id ? busy.word : undefined,
  }));
  return (
    <div ref={box}>
      <HubThemes {...look} {...area} rows={rows} onInstall={install} onRemove={(t) => { backTo.current = t.id; onRemoved(t.id); }} />
    </div>
  );
}
