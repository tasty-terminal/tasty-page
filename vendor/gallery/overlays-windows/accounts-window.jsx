// Tasty Gallery — Overlays · Windows › Accounts window (2026-12-27).
// Kit: ui_kits/terminal/overlays/accounts_window.jsx. Copy: accounts_window_copy.js. Tokens: --tasty-accounts-*.
// The pages in the frames are the Claude Code and Codex account pages (agent-accounts.jsx draws every state of theirs).
import React from "react";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { AccountsWindow, ACCOUNT_PROVIDERS } from "../../ui_kits/terminal/overlays/accounts_window.jsx";
import { AccountsPage } from "../../ui_kits/terminal/overlays/agent_accounts.jsx";
import { KeyRow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { ACCOUNTS_WINDOW_COPY, openAccountsCommand } from "../../ui_kits/terminal/overlays/accounts_window_copy.js";

const noop = () => {};
const LANGS = ["en", "ko", "ja", "zh-Hans"];
const WORK = { id: "a_7KQ2", name: "work" };
const PERSONAL = { id: "a_3MZ8", name: "personal" };
const REVIEW = { id: "a_5TN1", name: "review" };
const PAGES = {
  claude: { accounts: [WORK, PERSONAL], defaultId: PERSONAL.id },
  codex: { accounts: [REVIEW], defaultId: "system" },
};
// A plugin that is not Tasty's: an example, not a real plugin. Its title sorts it before the other two.
const THIRD = { id: "acme", title: "Acme Agent", plugin: "acme-agent" };
const MIN_SIZE = { width: "var(--tasty-accounts-window-min-width)", height: "var(--tasty-accounts-window-min-height)" };
const outer = (v) => `calc(${v} + 2 * var(--tasty-border-width))`;

// The kit window in a box of its own size. A frame is a picture, so what it holds is inert; the stage is live.
function Win({ live, theme, page, min, children, ...props }) {
  const w = min ? MIN_SIZE.width : "var(--tasty-accounts-window-width)";
  const h = min ? MIN_SIZE.height : "var(--tasty-accounts-window-height)";
  return (
    <div data-theme={theme} {...(live ? {} : { inert: "" })} style={{ position: "relative", flex: "none", width: outer(w), height: outer(h), pointerEvents: live ? undefined : "none" }}>
      <AccountsWindow providers={ACCOUNT_PROVIDERS} selectedId="claude" onClose={noop} style={min ? MIN_SIZE : undefined} {...props}>
        {children || <AccountsPage product={page || "claude"} lang={props.lang} {...PAGES[page || "claude"]} />}
      </AccountsWindow>
    </div>
  );
}
function LiveWindow() {
  const [id, setId] = React.useState("claude");
  return <Win live selectedId={id} onSelect={setId} page={id} />;
}
// What a third-party plugin paints is its own, so a line of sample content stands in and the check leaves it out.
const ThirdPartyPage = () => (
  <div data-audit-exempt="third-party-plugin" style={{ flex: 1, padding: "var(--tasty-space-lg)", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>The plugin paints this whole area</div>
);
// The command's row in Settings › Keybindings › General, in the settings pane's ground: at rest, under the pointer, recording.
function OpenAccountsRows({ theme }) {
  return (
    <div data-theme={theme} inert="" style={{ pointerEvents: "none", width: "var(--tasty-measure-md)", maxWidth: "100%", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "var(--tasty-kb-row-gap)",
      padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
      {[undefined, "hover", "recording"].map((s) => <KeyRow key={s || "rest"} action={openAccountsCommand()} label={ACCOUNTS_WINDOW_COPY["settings.keybindings.open_accounts_label"].en} keys="None" slotState={s} />)}
    </div>
  );
}
const cell = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", textAlign: "left", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" };

function AccountsWindowSpec() {
  return (
    <Spec id="accounts-window" title="Accounts window"
      when={<>The toolbar's <b>Accounts</b> item opens this <b>OS window</b>, as Plugins and Settings open theirs. Plugins that manage accounts each give it one <b>page</b>. The list on the left names the pages, and the page chosen there fills the rest. Tasty draws the header, the list and the states around a page; the <b>plugin paints the page</b> and takes its input, inside this window and not in a popup. Only plugins that declare a page are listed; a plugin's ordinary tools stay in the Tools menu. There is one Accounts window: pressing the item again brings it to the front. When it closes, key focus goes back to where it was. A sign-in that is running belongs to the plugin, so it goes on when the user switches pages or closes the window, and its line is there again when the page is.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}><LiveWindow /></Stage>
      <Views>
        <View name="accounts-window-second" label="the second page chosen" wide><Win selectedId="codex" page="codex" /></View>
        <View name="accounts-window-list-focus" label="the list holds key focus: a ring inside the chosen row" wide><Win listFocused /></View>
        <View name="accounts-window-empty" label="no plugin gives a page: no list, the window still closes" wide><Win providers={[]} /></View>
        <View name="accounts-window-loading" label="a page chosen, before its first frame" wide><Win pageState="loading" /></View>
        <View name="accounts-window-stopped" label="the plugin stopped, or its page did not open: its row stays, Try again opens the page again" wide><Win pageState="stopped" /></View>
        <View name="accounts-window-third-party" label="a page from a plugin that is not Tasty's (Acme Agent, an example)" wide>
          <Win providers={[THIRD, ...ACCOUNT_PROVIDERS]} selectedId="acme"><ThirdPartyPage /></Win>
        </View>
        <View name="accounts-window-min-size" label="the smallest size, 641 × 360: the rows scroll, the footer stays" wide>
          <Win min><AccountsPage {...PAGES.claude} accounts={[WORK, PERSONAL, REVIEW]} add={{ phase: "form", name: "ci-bot" }} /></Win>
        </View>
        <View name="accounts-window-os-close" label="the OS title bar has a close button: none in the header" wide><Win osClose /></View>
        {LANGS.filter((l) => l !== "en").map((lang) => (
          <View key={lang} name={`accounts-window-${lang}`} label={`${lang}: a page, no page, and a stopped plugin`} wide>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
              <Win lang={lang} />
              <Win lang={lang} min providers={[]} />
              <Win lang={lang} min pageState="stopped" />
            </div>
          </View>
        ))}
        <View name="accounts-window-themes" label="Mocha and Latte, the list focused" wide>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
            {["mocha", "latte"].map((th) => <Win key={th} theme={th} listFocused />)}
          </div>
        </View>
        <View name="accounts-open-keybinding" label="Keybindings › General: the Open accounts row, no default key, one None slot · rest, hover, recording · Mocha and Latte" wide>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)" }}>
            {["mocha", "latte"].map((th) => <OpenAccountsRows key={th} theme={th} />)}
          </div>
        </View>
        <View name="accounts-window-copy" label="the window's words in en, ko, ja and zh-Hans" wide>
          <table style={{ borderCollapse: "collapse" }}>
            <thead><tr><th style={cell}>key</th>{LANGS.map((l) => <th key={l} style={cell}>{l}</th>)}</tr></thead>
            <tbody>{Object.entries(ACCOUNTS_WINDOW_COPY).map(([k, v]) => (
              <tr key={k}><td style={{ ...cell, fontFamily: "var(--tasty-font-mono)" }}>{k}</td>{LANGS.map((l) => <td key={l} lang={l} style={cell}>{v[l]}</td>)}</tr>
            ))}</tbody>
          </table>
        </View>
      </Views>
      <Meta
        specs={[
          ["window", "OS window, as Settings and Plugins · one at a time · opens at 760 × 520 inside, never smaller than 641 × 360 (list 200, rule 1, page 440) · the UI scale applies inside"],
          ["opened by", <>the toolbar item Accounts (id <code>accounts</code>, an action, glyph <code>user</code>, no count), third in Toolbar 1 by default · the command <b>{openAccountsCommand()}</b> in the palette, no default key, a row with one None slot in Keybindings › General · neither brings out a bar or a widget · with the sidebar collapsed the item is gone with its bar, and the command still opens the window</>],
          ["open already", "the item or the command brings the window to the front"],
          ["closing", "the OS close button, the header's button, Esc · key focus returns to where it was before the window opened"],
          ["header", "the Plugins window's band: height 48, bg-sidebar, 1px rule below · glyph user, decorative · title 14 bold · no tabs, no filter · close IconButton only when the OS title bar has none or that can't be told (plugins-header-close)"],
          ["list", "width 200, bg-sidebar, 1px separator on its right · ListCtrl without chevrons · one row per page: the page title the plugin declares, one line, ellipsis · in title order, then plugin id · scrolls when long"],
          ["first shown", "the page viewed last in this run, if it is still there · otherwise the first row"],
          ["keys", "Tab: list (one stop), the page in the plugin's own order, the header's close button · in the list Up, Down, Home and End choose as they move and do not wrap"],
          ["list focus", "2px ring inside the chosen row (rows abut and the column clips) · accent-primary-raised on the selected ground, accent-primary-on-active under the pointer"],
          ["page area", "everything right of the list, bg-panel under the page · the host gives its size, the plugin paints and scrolls it · no page header from the host"],
          ["input and frames", "go to and come from the chosen page only"],
          ["switching pages", "closes the page before and opens the new one from its loading state"],
          ["loading", "CenterState loading until the page's first frame"],
          ["stopped", "the plugin stopped or its page did not open: the row stays · CenterState error with the plugin's name · Try again (secondary sm)"],
          ["disabled or removed", "its row goes · if it was chosen, the next row is chosen, or the one before when it was last · none left: the empty state · no toast"],
          ["empty", "no list · CenterState empty over the whole body, glyph user"],
          ["third-party pages", <>their pixels are exempt (<code>third-party-plugin</code>) · the pages of bundled plugins are inside the rules</>],
        ]}
        tokens={[
          { tok: "--tasty-accounts-window-width", use: "opening width" }, { tok: "--tasty-accounts-window-height", use: "opening height" },
          { tok: "--tasty-accounts-window-min-width", use: "smallest width" }, { tok: "--tasty-accounts-window-min-height", use: "smallest height" },
          { tok: "--tasty-accounts-list-width", use: "list" }, { tok: "--tasty-accounts-header-height", use: "header" },
          { tok: "--tasty-accounts-header-pad-left", use: "header, before the glyph" }, { tok: "--tasty-accounts-header-pad-right", use: "header, after the button" },
          { tok: "--tasty-accounts-header-glyph", use: "header glyph", color: "var(--tasty-accounts-header-glyph)" },
          { tok: "--tasty-accounts-list-focus-ring", use: "focused row", color: "var(--tasty-accounts-list-focus-ring)" },
          { tok: "--tasty-accounts-list-focus-ring-hover", use: "focused row under the pointer", color: "var(--tasty-accounts-list-focus-ring-hover)" },
        ]} />
      <Note>This site draws the window in the page over a scrim, with a border, a radius and a shadow. In the app it is an OS window, so its frame and shadow are the system's.</Note>
      <Do><b>Do</b> name a page after the product whose accounts it manages. The window is already called Accounts.</Do>
      <Dont><b>Don't</b> open a page as a popup from this window, or list a plugin that declares no page.</Dont>
    </Spec>
  );
}

export function AccountsWindowSection() {
  return (
    <Section id="accountswindow" title="Accounts window">
      <AccountsWindowSpec />
    </Section>
  );
}
