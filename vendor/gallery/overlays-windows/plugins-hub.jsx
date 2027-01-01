// Tasty Gallery — Overlays · Windows › Plugins window: official and uncertified plugins on Tasty Hub (2026-12-28).
// The Tasty Hub tab, the warning before a plugin made for another Tasty version, and Check for updates on the Installed
// tab. Every frame is the live kit: ui_kits/terminal/overlays/hub_plugins.jsx in plugins_window.jsx. Copy:
// hub_plugins_copy.js. The setup wizard's plugin step is in loading/setup-wizard.jsx.
import React from "react";
import { Icon, Toast } from "../../components/index.js";
import { Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { PluginsWindow, PluginAvatar } from "../../ui_kits/terminal/overlays/plugins_window.jsx";
import { HubPlugins, HUB_PLUGINS, UpdateCheck } from "../../ui_kits/terminal/overlays/hub_plugins.jsx";
import { hp, HUB_PLUGINS_COPY, HUB_PLUGINS_LANGS } from "../../ui_kits/terminal/overlays/hub_plugins_copy.js";

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const noop = () => {};
const byId = (id, more) => ({ ...HUB_PLUGINS.find((p) => p.id === id), ...more });
const CLAUDE = "com.tasty.claude", CODEX = "com.tasty.codex", EXPLORER = "com.tasty.explorer", GIT = "com.tasty.git-viewer", LONG = "com.tasty.long-name";
const job = (what, step, reason) => ({ job: { what, step, reason } });
const NO_AGENT = "no authentication agent is running";
const PKEXEC = "pkexec exited with status 127";

const ROWS = [byId(CLAUDE), byId(CODEX, { installed: "0.15.0" }), byId(EXPLORER, { installed: "0.14.2" }), byId(GIT), byId(LONG)];
const REST = [byId(CODEX, { installed: "0.15.0" }), byId(EXPLORER, { installed: "0.14.2" }), byId("com.tasty.markdown")];
const WINDOW_ROWS = HUB_PLUGINS.map((p) => (p.id === "git-helper" ? { ...p, installed: "1.4.2" } : p.id === CODEX ? { ...p, installed: p.v } : p));

export const Cap = ({ children }) => <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{children}</span>;
export const Frames = ({ children }) => <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: "var(--tasty-space-lg)", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" }}>{children}</div>;

// The tab's content column: bg-panel, as wide as the column gets.
function HFrame({ theme, label, children }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <Cap>{label}</Cap>
      <div style={{ width: "calc(var(--tasty-measure-xl) + 2 * var(--tasty-space-xl))", maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-plugins-add-pad-y) var(--tasty-space-xl) var(--tasty-plugins-add-pad-bottom)",
        background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </div>
  );
}
const avatar = (p) => <PluginAvatar plugin={p} size="sm" />;
const List = (props) => <HubPlugins avatar={avatar} onQuery={noop} {...props} />;
const both = (label, props) => <Frames>{THEMES.map(([l, t]) => <HFrame key={t} theme={t} label={l + " · " + label}><List {...props} /></HFrame>)}</Frames>;

// The whole window, once per theme.
function Win({ theme, label, ...props }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      {label && <Cap>{label}</Cap>}
      <div style={{ overflowX: "auto" }}>
        <div inert="" style={{ position: "relative", width: "var(--tasty-plugins-window-width)", height: "var(--tasty-plugins-window-height)", pointerEvents: "none" }}>
          <PluginsWindow onClose={noop} onFlash={noop} onConfigure={noop} {...props} />
        </div>
      </div>
    </div>
  );
}
const wins = (label, props) => <Frames>{THEMES.map(([l, t]) => <Win key={t} theme={t} label={l + " · " + label} {...props} />)}</Frames>;

function LiveWindow() {
  const [toast, setToast] = React.useState(null);
  React.useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 2500); return () => clearTimeout(t); }, [toast]);
  return (
    <div style={{ position: "relative", width: "var(--tasty-plugins-window-width)", height: "var(--tasty-plugins-window-height)", flex: "none" }}>
      <PluginsWindow initialTab="hub" onClose={noop} onConfigure={noop} onFlash={setToast} />
      {/* over the window's Scrim, which is at 50 */}
      {toast && <div style={{ position: "absolute", zIndex: 60, right: "var(--tasty-space-lg)", bottom: "var(--tasty-space-lg)" }}><Done>{toast}</Done></div>}
    </div>
  );
}
const Done = ({ children }) => <Toast variant="success" icon={<Icon name="check" />}>{children}</Toast>;

// only(key): the keys a table is limited to. Without it, every key.
export function CopyTable({ only = () => true }) {
  const td = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
    textAlign: "left", verticalAlign: "top", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", minWidth: "100%" }}>
        <thead><tr>{["key", ...HUB_PLUGINS_LANGS].map((h) => <th key={h} style={{ ...td, color: "var(--tasty-text-muted)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{h}</th>)}</tr></thead>
        <tbody>{Object.entries(HUB_PLUGINS_COPY).filter(([k]) => only(k)).map(([k, v]) => (
          <tr key={k}><td style={{ ...td, fontFamily: "var(--tasty-font-mono)" }}>{k}</td>{HUB_PLUGINS_LANGS.map((l) => <td key={l} lang={l} style={{ ...td, fontFamily: "var(--tasty-font-ui)" }}>{v[l]}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function TabSpec() {
  return (
    <Spec id="plugins-hub-tab" title="Tasty Hub tab — certified and uncertified plugins"
      when={<>The Plugins window's third tab lists certified and uncertified plugins together. You can install, update and uninstall official plugins here. The <a href="#plugins-hub-external">uncertified plugins specimen</a> shows the rows and the warning you see before continuing. The tab starts <b>closed</b>, with one button and a line saying when Tasty connects. Tasty contacts the hub only when you press the button. The list stays open until the window closes. With no hub address in the settings file, the window has neither this tab nor Check for updates. The live window simulates the hub and the system prompt.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", overflowX: "auto", justifyContent: "flex-start" }}><LiveWindow /></Stage>
      <Views>
        <View name="plugins-hub-closed" label="The first state — nothing asked yet, no connection" wide>{wins("closed", { initialTab: "hub" })}</View>
        <View name="plugins-hub-list" label="The list open" wide>{wins("list", { initialTab: "hub", hub: { view: "list", rows: WINDOW_ROWS } })}</View>
        <View name="plugins-hub-none" label="No hub address in the settings file — no Tasty Hub tab, no Check for updates" wide>{wins("no hub address", { hub: null })}</View>
      </Views>
      <Meta
        specs={[
          ["tab", "third of four: Installed · Attention · Tasty Hub · Add plugin · no count · the label is a product name, the same in every language"],
          ["content", <>one column on bg-panel, as the Add plugin tab: <span className="tok">--tasty-plugins-add-pad-y</span> 20 above, <span className="tok">--tasty-plugins-add-pad-bottom</span> 22 below, space-xl at the sides, <span className="tok">--tasty-measure-xl</span> 560 at most · the tab scrolls, the header stays</>],
          ["heading", "micro 10, caps, font-label, text-muted · hub.plugins.title"],
          ["closed", "heading left and Button secondary sm with the search glyph right, on one line · intro under them, caption text-muted · gap space-sm 8"],
          ["kept", "the list, a running download and the result of a check outlive a tab change, until the window closes · a question that is open goes with the tab"],
        ]}
        tokens={[{ tok: "--tasty-plugins-add-pad-y", use: "above the column" }, { tok: "--tasty-measure-xl", use: "column cap" }, { tok: "--tasty-separator", use: "rules", color: "var(--tasty-separator)" }]} />
      <Note>No new tokens and no new component. The frame of the list is <code>hub_list.jsx</code>, shared with <a href="#settings-hub-themes">themes on Tasty Hub</a>.</Note>
      <Dont><b>Don't</b> connect to Tasty Hub when the window opens or the tab is picked, and don't check for new versions on a timer or at startup.</Dont>
    </Spec>
  );
}

function ListSpec() {
  return (
    <Spec id="plugins-hub-list" title="Tasty Hub tab — loading, nothing found, no plugins, not reached"
      when={<>The same line of search field and page control as the themes list, with the results or one message under it. When Tasty Hub can't be reached, the message gives the reason and <b>Try again</b>, and a line under it says that installed plugins keep working and that plugins can still be added from a folder. The other tabs stay as they are.</>}>
      <Views>
        <View name="plugins-hub-loading" label="Loading, the first time and for another page" wide>{both("first load", { view: "loading" })}{both("page 2 asked", { view: "loading", page: 2, pages: 3 })}</View>
        <View name="plugins-hub-no-match" label="A search that finds nothing" wide>{both("no match", { view: "noMatch", query: "kubernetes" })}</View>
        <View name="plugins-hub-empty" label="Tasty Hub has no plugins" wide>{both("empty", { view: "empty" })}</View>
        <View name="plugins-hub-unreachable" label="Tasty Hub can't be reached — the rest of the window works" wide>{wins("unreachable", { initialTab: "hub", hub: { view: "failed", reason: hp("reason_unreachable") } })}</View>
        <View name="plugins-hub-server" label="A server error on page 2" wide>{both("server error", { view: "failed", page: 2, pages: 3, reason: hp("reason_server") })}</View>
        <View name="plugins-hub-pages" label="Pages — the first and the last" wide>
          {both("page 1", { view: "list", page: 1, pages: 3, rows: HUB_PLUGINS.slice(0, 2) })}{both("page 3, a search in the field", { view: "list", query: "viewer", page: 3, pages: 3, rows: HUB_PLUGINS.slice(3, 6) })}
        </View>
      </Views>
      <Meta
        specs={[
          ["search line", "Input block md 28 with the search glyph · page control when there is more than one page, ten plugins to a page · Enter searches from page 1, an empty field brings back the whole list"],
          ["loading", "CenterState natural, loading · no skeleton rows"],
          ["no match · no plugins", "CenterState natural, empty · glyph search, title + hint · glyph plug, title only"],
          ["not reached", "CenterState natural, error · title load_failed, sub = the reason sentence · Button secondary sm Try again, which asks for the same search and page · under it hub.plugins.offline_note, caption text-muted, centered"],
          ["keys", "opening the list puts the focus in the search field"],
        ]}
        tokens={[{ tok: "--tasty-text-muted", use: "offline note, details", color: "var(--tasty-text-muted)" }]} />
    </Spec>
  );
}

function RowSpec() {
  const one = (...rows) => ({ view: "list", rows });
  return (
    <Spec id="plugins-hub-row" title="One plugin on Tasty Hub — every state"
      when={<>The window's identity mark, then the name with a <b>Certified</b> tag, one line of description, and the publisher, version and the Tasty version it is made for. A plugin on this computer adds <b>Installed</b>, or <b>Update available</b> with old → new. Installing downloads the file, compares its hash with the one Tasty Hub gives, and only then asks the system to confirm. A file whose hash differs is not installed and the system is never asked. One plugin is worked on at a time; every button in the other rows is disabled meanwhile. <b>Uninstall</b> asks inside the row, in the words of the Installed tab.</>}>
      <Views>
        <View name="plugins-hub-rows" label="Not installed · installed · new version · made for another Tasty version · long text" wide>{both("rows", { view: "list", rows: ROWS })}</View>
        <View name="plugins-hub-downloading" label="Downloading" wide>{both("downloading", one(byId(CLAUDE, job("install", "downloading")), ...REST))}</View>
        <View name="plugins-hub-prompt" label="Downloaded — waiting for the system prompt, then installing" wide>
          {both("waiting", one(byId(CLAUDE, job("install", "waiting")), ...REST))}{both("installing", one(byId(CLAUDE, job("install", "installing")), ...REST))}
        </View>
        <View name="plugins-hub-mismatch" label="The file's hash differs from the hub's — not installed, no system prompt" wide>
          {both("hash", one(byId(CLAUDE, job("install", "failed", hp("reason_mismatch"))), byId(EXPLORER, { installed: "0.14.2", ...job("update", "failed", hp("reason_mismatch")) })))}
        </View>
        <View name="plugins-hub-failed" label="Tasty Hub unreachable · server error · can't save the file" wide>
          {both("failed", one(byId(CLAUDE, job("install", "failed", hp("reason_unreachable"))), byId(EXPLORER, { installed: "0.14.2", ...job("update", "failed", hp("reason_server")) }), byId(CODEX, job("install", "failed", hp("reason_write")))))}
        </View>
        <View name="plugins-hub-auth-results" label="The system prompt canceled · failed · no way to confirm" wide>
          {both("prompt", one(byId(CLAUDE, job("install", "canceled")), byId(CODEX, job("install", "failedAuth", PKEXEC)), byId(EXPLORER, job("install", "unavailable", NO_AGENT))))}
        </View>
        <View name="plugins-hub-installed" label="Installed — the row's tag and the toast" wide>
          <Frames>{THEMES.map(([l, t]) => (
            <HFrame key={t} theme={t} label={l + " · installed"}>
              <List {...one(byId(CLAUDE, { installed: "0.15.0" }), ...REST)} />
              <div style={{ display: "flex", justifyContent: "flex-end", paddingTop: "var(--tasty-space-lg)" }}><Done>{hp("installed_toast", "en", "Claude Code")}</Done></div>
            </HFrame>
          ))}</Frames>
        </View>
        <View name="plugins-hub-uninstall" label="Uninstall — the confirm in the row, focus on Cancel · waiting · uninstalling · canceled" wide>
          {both("confirm", { ...one(byId(CODEX, { installed: "0.15.0", ...job("uninstall", "confirm") }), byId(CLAUDE)), showFocus: true })}
          {both("waiting", one(byId(CODEX, { installed: "0.15.0", ...job("uninstall", "waiting") }), byId(CLAUDE)))}
          {both("uninstalling", one(byId(CODEX, { installed: "0.15.0", ...job("uninstall", "working") }), byId(CLAUDE)))}
          {both("canceled", one(byId(CODEX, { installed: "0.15.0", ...job("uninstall", "canceled") }), byId(CLAUDE)))}
        </View>
      </Views>
      <Meta
        specs={[
          ["row", "padding space-sm 8 above and below, none at the sides · separator under every row and over the first · no hover, no row click · avatar 32, gap space-md 12"],
          ["text", "name body 13 / 600 text-primary · description caption text-muted · publisher · version · “For Tasty 0.15” caption text-muted, versions mono · each line is one line; the name, the description and the publisher shorten, a version never does"],
          ["tags", "after the name, gap space-xs 4 between them · Certified: Tag success (setup.plugin_certified) · Installed: Tag success · Update available: Tag info · a plugin that is not installed adds none"],
          ["Tasty version", "major.minor of the version the plugin is made for · when it differs from the running one: alertTriangle 14 in accent-warning-glyph, the words in accent-warning-raised"],
          ["buttons", "Install, Update, Try again: Button secondary sm with the lock glyph, as each leads to the system prompt · Uninstall: Button ghost sm · Update and Uninstall stand together when there is a new version"],
          ["downloading", "Spinner icon-size-sm + Downloading… in the buttons' place, caption text-muted, 24 high · no percentage"],
          ["waiting · installing", "AuthStatus small under the row · the row's own buttons are disabled too"],
          ["order", "version warning when it applies · download · hash check · system prompt · installed"],
          ["not installed", "one line under the row, StatusLine danger small: install_failed or update_failed with a reason sentence · canceled (info), failed (danger), unavailable (warning): AuthStatus small · the button reads Try again · stays until the row's next action or a new list"],
          ["done", "the tag changes, a toast names the plugin (installed_toast, updated_toast), the Installed tab counts it"],
          ["uninstall", "under the row: alertTriangle attention, plugins.uninstall_confirm_title, uninstall_note, NeedsConfirm · Cancel (ghost sm, first focus, Esc) and Uninstall (danger sm, lock) · the row's own buttons go while it asks · after the prompt is refused the confirm stays"],
          ["list loaded again", "a search or another page closes a version warning or an uninstall confirm that was not answered, and it stays closed when the row comes back · a job that has started goes on"],
          ["focus", "after a job or a Cancel the focus goes to the button that stands in the pressed one's place"],
        ]}
        tokens={[{ tok: "--tasty-accent-warning-glyph", use: "another Tasty version, glyph", color: "var(--tasty-accent-warning-glyph)" }, { tok: "--tasty-accent-warning-raised", use: "another Tasty version, words", color: "var(--tasty-accent-warning-raised)" }, { tok: "--tasty-accent-danger-raised", use: "failure line", color: "var(--tasty-accent-danger-raised)" },
          { tok: "--tasty-accent-attention-raised", use: "uninstall glyph", color: "var(--tasty-accent-attention-raised)" }]} />
      <Dont><b>Don't</b> open the system prompt before the file is downloaded and its hash has matched, and don't offer to install a file that did not match.</Dont>
    </Spec>
  );
}

function WarningSpec() {
  const installWarn = { view: "list", rows: [byId(GIT, job("install", "warn")), byId(CLAUDE)] };
  const updateWarn = { view: "list", rows: [byId(GIT, { installed: "0.13.0", ...job("update", "warn") }), byId(CLAUDE)] };
  return (
    <Spec id="plugins-hub-version-warning" title="Made for a different Tasty version — a warning, not a block"
      when={<>A plugin names the Tasty version it is made for. When its major.minor differs from the running Tasty's, the row says so in warning ink, and pressing Install or Update asks first: a warning box under the row names both versions. <b>Install anyway</b> goes on with the download as usual; <b>Cancel</b> has the first focus. 0.15.0 and 0.15.2 count as the same version, so nothing is shown.</>}>
      <Views>
        <View name="plugins-hub-warning-install" label="Install — the warning open" wide>{both("install", installWarn)}</View>
        <View name="plugins-hub-warning-update" label="Update — the warning open" wide>{both("update", updateWarn)}</View>
        <View name="plugins-hub-warning-focus" label="As it opens — the focus on Cancel" wide>{both("focus", { ...installWarn, showFocus: true })}</View>
      </Views>
      <Meta
        specs={[
          ["when", "major.minor of the plugin's Tasty version ≠ the running Tasty's, older or newer alike · the patch number is not compared"],
          ["box", "the glyph, the title and the text · tint-warning fill and 1px edge on base, radius 4 · padding space-sm 8 × space-md 12, gap space-xs 4 · role alert"],
          ["title", "alertTriangle 16 accent-warning-glyph · body 13 / 600 text-primary"],
          ["text", "caption text-secondary · the plugin's version, then the running one, major.minor"],
          ["buttons", "under the box, gap space-sm 8, right, on the host's own ground: bg-panel in the tab, the action bar on the Installed tab · Cancel: ghost sm, first focus, Esc · Install anyway or Update anyway: secondary sm with the lock glyph · no implicit default button"],
          ["list loaded again", "a search or another page closes a warning that was not answered, as it does an uninstall confirm · a job that has started goes on"],
          ["row out of view", "on the Installed tab another selection, another tab or a filter that hides the row closes a warning that was not answered, and it stays closed when the row comes back · an update that has started goes on"],
          ["why not danger", "Add anyway in Add plugin is danger because nobody can tell who made that plugin. This one is official and may only misbehave, so it is warning and secondary"],
          ["elsewhere", "the Installed tab's Update asks in the action bar with the same box and the same buttons under it · the setup wizard asks once for all, with the same glyph, title and buttons and no box"],
        ]}
        tokens={[{ tok: "--tasty-tint-warning-bg", use: "box fill" }, { tok: "--tasty-tint-warning-border", use: "box edge" }, { tok: "--tasty-accent-warning-glyph", use: "glyph", color: "var(--tasty-accent-warning-glyph)" }]} />
    </Spec>
  );
}

const FOUND = { updates: { checked: true } };
const updating = (step, reason) => ({ ...FOUND, initialJob: { id: "git-helper", what: "update", step, reason } });
function CheckSpec() {
  return (
    <Spec id="plugins-update-check" title="Installed tab — Check for updates"
      when={<>There is no automatic check. <b>Check for updates</b> stays under the installed list, and Tasty asks Tasty Hub for newer versions only when it is pressed. The result stands above the button until the window closes. A plugin with a new version shows old → new and an <b>update</b> label in the list, and its detail gains an <b>Update</b> button, which runs as in the Tasty Hub tab with its progress in the action bar. When the check fails the list and the detail stay as they were.</>}>
      <Views>
        <View name="plugins-update-rest" label="Not checked yet — the button alone" wide>{wins("rest", {})}</View>
        <View name="plugins-update-checking" label="Checking" wide>{wins("checking", { updates: { phase: "checking" } })}</View>
        <View name="plugins-update-none" label="No new versions" wide>
          <Frames>{THEMES.map(([l, t]) => <Strip key={t} theme={t} label={l + " · none"} phase="none" />)}</Frames>
        </View>
        <View name="plugins-update-found" label="A new version — the row, the result and Update in the action bar" wide>{wins("found", FOUND)}</View>
        <View name="plugins-update-found-other" label="The same with another plugin selected — the label in info ink" wide>{wins("found, not selected", { ...FOUND, initialSelected: "docker" })}</View>
        <View name="plugins-update-running" label="Updating — downloading · waiting for the system prompt · installing" wide>
          {wins("downloading", updating("downloading"))}{wins("waiting", updating("waiting"))}{wins("installing", updating("installing"))}
        </View>
        <View name="plugins-update-warning" label="Made for another Tasty version — the warning takes the action bar" wide>{wins("version warning", updating("warn"))}</View>
        <View name="plugins-update-not-installed" label="The update did not go through" wide>{wins("hash differs", updating("failed", hp("reason_mismatch")))}</View>
        <View name="plugins-update-failed" label="The check failed — unreachable · server error" wide>
          {wins("unreachable", { updates: { phase: "failed", reason: hp("reason_unreachable") } })}
          <Frames>{THEMES.map(([l, t]) => <Strip key={t} theme={t} label={l + " · server error"} phase="failed" reason={hp("reason_server")} />)}</Frames>
        </View>
        <View name="plugins-update-again" label="Checked again after a new version was found — checking with the version warning open · failed" wide>
          {wins("checking again", { ...updating("warn"), updates: { phase: "checking", checked: true } })}
          {wins("failed again", { updates: { phase: "failed", checked: true, reason: hp("reason_unreachable") } })}
        </View>
      </Views>
      <Meta
        specs={[
          ["strip", "under the scrolling list, on its mantle · separator above, padding space-sm 8, gap space-sm 8 · the result above, the button at the bottom, so the button does not move"],
          ["button", "Button secondary sm, refresh glyph · disabled while checking, while a plugin is installed or updated, and with nothing installed · Try again after a failed check"],
          ["checking", "Spinner icon-size-sm + Checking…, caption text-muted"],
          ["result", "StatusLine small · none: success, up_to_date · found: info, updates_found with the count · failed: danger, check_failed with the reason sentence"],
          ["checked again", "what the last successful check found stays while another runs and after another fails: old → new and the label in the list, Update and an open version warning in the action bar · only the strip changes"],
          ["list row", "second line old → new in place of author and version, so the new version never shortens · micro label update_tag right: accent-info-raised on mantle, text-on-active on the selected row"],
          ["action bar", "Update: Button secondary with the lock glyph, left of Configure · while it runs its status takes the switch's place and the bar's buttons are disabled"],
          ["compared with", "the version of the same plugin id on Tasty Hub, number by number · new only when the one on Tasty Hub is higher · a plugin that is not on Tasty Hub is never marked"],
        ]}
        tokens={[{ tok: "--tasty-accent-info-raised", use: "update label", color: "var(--tasty-accent-info-raised)" }, { tok: "--tasty-text-on-active", use: "update label, selected row", color: "var(--tasty-text-on-active)" }, { tok: "--tasty-accent-success-raised", use: "no new versions", color: "var(--tasty-accent-success-raised)" }]} />
      <Dont><b>Don't</b> check when the window opens, at startup or on a timer, and don't put a badge anywhere for a new version nobody asked about.</Dont>
    </Spec>
  );
}
// The strip alone, on the list column's mantle and at its width.
function Strip({ theme, label, lang, ...check }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", background: "var(--tasty-bg-app)" }}>
      {label && <Cap>{label}</Cap>}
      <div style={{ width: "var(--tasty-plugins-list-width)", background: "var(--tasty-bg-sidebar)" }}><UpdateCheck lang={lang} {...check} /></div>
    </div>
  );
}

function LanguagesSpec() {
  return (
    <Spec id="plugins-hub-languages" title="Tasty Hub tab and Check for updates — the four languages"
      when="The states with the most text in each language. Plugin names and descriptions come from the plugins and are not translated here.">
      <Views>
        <View name="plugins-hub-languages" label="en · ko · ja · zh-Hans — closed, the longest rows, not reached, and the strip" wide>
          <Frames>{HUB_PLUGINS_LANGS.map((lang, i) => (
            <HFrame key={lang} theme={THEMES[i % 2][1]} label={THEMES[i % 2][0] + " · " + lang}>
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xl)" }}>
                <List lang={lang} />
                <List lang={lang} view="list" pages={3} rows={[byId(EXPLORER, { installed: "0.14.2", ...job("update", "failed", hp("reason_mismatch", lang)) }), byId(GIT, job("install", "warn")), byId(CODEX, { installed: "0.15.0", ...job("uninstall", "confirm") }), byId(LONG, { installed: "9.8.0" })]} />
                <List lang={lang} view="failed" reason={hp("reason_unreachable", lang)} />
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)" }}>
                  <Strip lang={lang} phase="found" count={3} /><Strip lang={lang} phase="none" /><Strip lang={lang} phase="failed" reason={hp("reason_server", lang)} />
                </div>
              </div>
            </HFrame>
          ))}</Frames>
        </View>
      </Views>
      <CopyTable only={(k) => !k.startsWith("hub.plugins.external_")} />
    </Spec>
  );
}

export function PluginsHubSpecs() {
  return <><TabSpec /><ListSpec /><RowSpec /><WarningSpec /><CheckSpec /><LanguagesSpec /></>;
}
