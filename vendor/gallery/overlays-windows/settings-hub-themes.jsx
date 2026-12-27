import React from "react";
import { SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { HubThemes, HUB_THEMES } from "../../ui_kits/terminal/overlays/hub_themes.jsx";
import { ht, HUB_THEMES_COPY, HUB_THEMES_LANGS } from "../../ui_kits/terminal/overlays/hub_themes_copy.js";
import { Section, Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";

// Tasty Gallery — Overlays · Windows › Settings › Appearance › Theme, the Tasty Hub area (2026-12-17). Every frame is the
// live kit part ui_kits/terminal/overlays/hub_themes.jsx, copy in hub_themes_copy.js. The setup wizard's frames of the same
// part are in loading/setup-wizard.jsx.

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const noop = () => {};
const byId = (id, more) => ({ ...HUB_THEMES.find((t) => t.id === id), ...more });
const WINDOW = { theme: "mocha", onTheme: noop, uiScale: "md", onUiScale: noop, onClose: noop, frame: "bare" };
const INSTALLED = [byId("harbor-night"), byId("paper-desk")];

// One row per state, the same theme data the list holds.
const ROWS = [
  byId("harbor-night"),
  byId("paper-desk", { installed: "2.0.1" }),
  byId("dawn-mist", { installed: "0.8.2" }),
  byId("ink-wash", { installed: "1.1.0", inUse: true }),
  byId("slate-roof", { installed: "0.9.4", inUse: true }),
  byId("long-name"),
];
const BUSY = [byId("harbor-night", { busy: "installing" }), byId("slate-roof"), byId("paper-desk", { installed: "2.0.1" }), byId("dawn-mist", { installed: "0.8.2" })];
const UPDATING = [byId("dawn-mist", { installed: "0.8.2", busy: "updating" }), byId("slate-roof"), byId("paper-desk", { installed: "2.0.1" })];
const FAILED = (lang = "en") => [
  byId("harbor-night", { failed: { what: "install", reason: ht("reason_mismatch", lang) } }),
  byId("dawn-mist", { installed: "0.8.2", failed: { what: "update", reason: ht("reason_unreachable", lang) } }),
  byId("paper-desk", { installed: "2.0.1", failed: { what: "remove", reason: "Permission denied (os error 13)" } }),
];
const REASONS = ["unreachable", "server", "mismatch", "unreadable", "write"];

// The settings content column: bg-panel, inset space-lg, as wide as the column gets.
function HFrame({ theme, label, w = "calc(var(--tasty-settings-content-max-width) + 2 * var(--tasty-space-lg))", children }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label}</span>
      <div style={{ width: w, maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </div>
  );
}
const Frames = ({ children }) => <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "var(--tasty-space-lg)", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" }}>{children}</div>;
const both = (label, props) => <Frames>{THEMES.map(([l, t]) => <HFrame key={t} theme={t} label={l + " · " + label}><HubThemes {...props} /></HFrame>)}</Frames>;

function CopyTable() {
  const td = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
    textAlign: "left", verticalAlign: "top", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", minWidth: "100%" }}>
        <thead><tr>{["key", ...HUB_THEMES_LANGS].map((h) => <th key={h} style={{ ...td, color: "var(--tasty-text-muted)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{h}</th>)}</tr></thead>
        <tbody>{Object.entries(HUB_THEMES_COPY).map(([k, v]) => (
          <tr key={k}><td style={{ ...td, fontFamily: "var(--tasty-font-mono)" }}>{k}</td>{HUB_THEMES_LANGS.map((l) => <td key={l} lang={l} style={{ ...td, fontFamily: "var(--tasty-font-ui)" }}>{v[l]}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export function HubThemesSection() {
  return (
    <Section id="hub-themes" title="Settings · Appearance › Theme — themes on Tasty Hub">
      <Spec id="settings-hub-themes" title="Theme page with the Tasty Hub area"
        when={<>Under the theme cards, a rule and then <b>Themes on Tasty Hub</b>. It starts closed: the button that opens it and a short explanation. Opening the window contacts nothing; pressing the button does. Installing adds a card to the list above and <b>does not change the theme</b>: the card is where a theme is picked, and Save applies it. An installed theme stays when Settings is canceled.</>}>
        <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", overflowX: "auto", justifyContent: "flex-start" }}>
          <SettingsWindow {...WINDOW} />
        </Stage>
        <Views>
          <View name="settings-hub-themes-mocha" label="Mocha — two themes installed, the list open" wide>
            <div data-theme="mocha" style={{ overflowX: "auto", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
              <SettingsWindow {...WINDOW} installedThemes={INSTALLED} hub={{ view: "list", pages: 3, rows: HUB_THEMES.slice(0, 10).map((t, i) => (i < 2 ? { ...t, installed: t.v } : t)) }} />
            </div>
          </View>
          <View name="settings-hub-themes-latte" label="Latte — closed, two themes installed" wide>
            <div data-theme="latte" style={{ overflowX: "auto", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
              <SettingsWindow {...WINDOW} theme="latte" installedThemes={INSTALLED} hub={{}} />
            </div>
          </View>
          <View name="settings-hub-themes-none" label="No hub address in the settings file — no rule, no heading, no area" wide>
            <div data-theme="mocha" style={{ overflowX: "auto", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
              <SettingsWindow {...WINDOW} hub={null} />
            </div>
          </View>
        </Views>
        <Meta
          specs={[
            ["preset note", "the info note under the Theme preset heading, before the cards (settings-apply-note-*)"], ["place", "after the cards · separator rule, margin-block space-xs, inside settings-row-gap 12 · then the area"],
            ["installed cards", "ThemeSwatch after the built-in ones, in install order, the same two-column grid · name on one line, ellipsis"],
            ["heading", "the settings section heading: micro 10, caps, font-label, text-muted · hub.themes.title"],
            ["closed", "heading left and Button secondary sm with the search glyph right, on one line · intro under them as an info note (settings-apply-note-*); the setup wizard keeps it a plain caption · gap space-sm 8"],
            ["open", "stays open until the window closes; there is no close control"],
          ]}
          tokens={[{ tok: "--tasty-separator", use: "rules", color: "var(--tasty-separator)" }, { tok: "--tasty-text-muted", use: "heading, details, wizard intro", color: "var(--tasty-text-muted)" }]} />
        <Note>No new tokens and no new component. The area is one part, <code>HubThemes</code>, drawn here and in the setup wizard's Appearance step.</Note>
        <Dont>Don't open a window or a popup for the list, and don't load it before the button is pressed.</Dont>
      </Spec>

      <Spec id="settings-hub-themes-list" title="The list — loading, nothing found, no themes, not loaded"
        when={<>The search field and the page control share the line above the results, so neither moves while the list under them loads, empties or fails. <kbd>Enter</kbd> runs the search; an empty field brings back the whole list. Ten themes to a page, and no page control when there is only one page.</>}>
        <Views>
          <View name="settings-hub-themes-closed" label="Closed" wide>{both("closed", {})}</View>
          <View name="settings-hub-themes-loading" label="Loading, the first time (no page count yet) and for another page" wide>
            {both("first load", { view: "loading" })}{both("page 2 asked", { view: "loading", page: 2, pages: 3 })}
          </View>
          <View name="settings-hub-themes-no-match" label="A search that finds nothing" wide>{both("no match", { view: "noMatch", query: "solarized" })}</View>
          <View name="settings-hub-themes-empty" label="Tasty Hub has no themes" wide>{both("empty", { view: "empty" })}</View>
          <View name="settings-hub-themes-failed" label="The list could not be loaded — unreachable, server error" wide>
            {both("unreachable", { view: "failed", reason: ht("reason_unreachable") })}{both("server error on page 2", { view: "failed", page: 2, pages: 3, reason: ht("reason_server") })}
          </View>
          <View name="settings-hub-themes-pages" label="Pages — the first and the last, the side with no page disabled" wide>
            {both("page 1", { view: "list", page: 1, pages: 3, rows: HUB_THEMES.slice(0, 2) })}{both("page 3, a search in the field", { view: "list", query: "dark", page: 3, pages: 3, rows: HUB_THEMES.slice(6, 8) })}
          </View>
        </Views>
        <Meta
          specs={[
            ["search line", "Input block md 28 with the search glyph · gap space-sm 8 · page control"],
            ["page control", "IconButton md chevronLeft · “1 / 3” caption mono text-muted · IconButton md chevronRight · gap space-xs 4 · names hub.themes.previous_page, next_page as tooltips"],
            ["loading", "CenterState natural, loading · no skeleton rows"],
            ["no match", "CenterState natural, empty, glyph search · title + hint"],
            ["no themes", "CenterState natural, empty, glyph theme · title only"],
            ["not loaded", "CenterState natural, error · title load_failed, sub = the reason sentence · Button secondary sm Try again, which asks for the same search and page"],
            ["keys", "opening puts the focus in the search field · Enter searches from page 1"],
          ]} />
      </Spec>

      <Spec id="settings-hub-themes-row" title="One theme — every state"
        when={<>Name, one line of summary, then author and version. A theme on this computer has one Tag after its name: <b>Installed</b>, or <b>In use</b> for the one chosen now. A newer version shows as <b>old → new</b> beside an <b>Update</b> button. The theme in use cannot be removed, so its Remove is disabled and says why on hover. One theme downloads at a time, and every button in the other rows is disabled meanwhile. A failure adds one line under its row, and the button that failed reads <b>Try again</b>.</>}>
        <Views>
          <View name="settings-hub-themes-rows" label="Not installed · installed · newer version · in use · in use with a newer version · long text" wide>{both("rows", { view: "list", rows: ROWS })}</View>
          <View name="settings-hub-themes-busy" label="Installing and updating — the other rows are disabled" wide>{both("installing", { view: "list", rows: BUSY })}{both("updating", { view: "list", rows: UPDATING })}</View>
          <View name="settings-hub-themes-row-failed" label="Install, update and removal failed" wide>{both("failed", { view: "list", rows: FAILED() })}</View>
          <View name="settings-hub-themes-reasons" label="The five reasons" wide>
            {both("reasons", { view: "list", rows: REASONS.map((r, i) => ({ ...HUB_THEMES[[0, 6, 7, 8, 9][i]], failed: { what: "install", reason: ht("reason_" + r) } })) })}
          </View>
        </Views>
        <Meta
          specs={[
            ["row", "padding space-sm 8 above and below, none at the sides · separator under every row and over the first · no hover, no row click"],
            ["text", "name body 13 / 600 text-primary · summary caption text-muted · author · version caption text-muted, version mono · line gap label-detail-gap 2 · each line is one line with an ellipsis and its full text as tooltip; the version never shortens"],
            ["buttons", "right, centered on the text · gap to the text space-md 12, between buttons space-xs 4 · Install, Update, Try again: Button secondary sm · Remove: Button ghost sm, no confirmation"],
            ["tag", "after the name, gap space-sm 8 · Installed: Tag success · In use: Tag success dot"],
            ["downloading", "Spinner icon-size-sm + Installing… or Updating… (caption, text-muted) in the buttons' place, 24 high so the row keeps its height"],
            ["edited file", "a theme file the user edited is the user's own theme: its row on the hub reads as not installed, and Install adds a separate theme"],
            ["failure", "alertCircle + caption accent-danger-raised, under the row's text at full width, gap space-xs 4, wraps · stays until the row's next action or a new list"],
          ]}
          tokens={[{ tok: "--tasty-accent-danger-raised", use: "failure line", color: "var(--tasty-accent-danger-raised)" }, { tok: "--tasty-text-primary", use: "name", color: "var(--tasty-text-primary)" }]} />
        <Dont>Don't show a color sample or a picture in a row. The hub's list has no colors; they are known once the theme is installed.</Dont>
      </Spec>

      <Spec id="settings-hub-themes-languages" title="The four languages"
        when="The same states in each language. Theme names and summaries come from their authors and are not translated.">
        <Views>
          <View name="settings-hub-themes-languages" label="en · ko · ja · zh-Hans — closed, then the rows with the most text" wide>
            <Frames>{HUB_THEMES_LANGS.map((lang, i) => (
              <HFrame key={lang} theme={THEMES[i % 2][1]} label={THEMES[i % 2][0] + " · " + lang}>
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xl)" }}>
                  <HubThemes lang={lang} />
                  <HubThemes lang={lang} view="list" pages={3} rows={[...FAILED(lang), byId("ink-wash", { installed: "1.1.0", inUse: true })]} />
                </div>
              </HFrame>
            ))}</Frames>
          </View>
        </Views>
        <CopyTable />
      </Spec>
    </Section>
  );
}
