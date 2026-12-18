// Tasty Gallery — Overlays · Windows › Integration setup a plugin offers (2026-12-17). First case: Codex.
// Kit: ui_kits/terminal/overlays/plugin_setup.jsx. Copy: plugin_setup_copy.js (the plugin's own values).
import React from "react";
import { Section, Spec, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { PluginSetupPopup } from "../../ui_kits/terminal/overlays/plugin_setup.jsx";
import { SETUP_LANGS } from "../../ui_kits/terminal/overlays/plugin_setup_copy.js";

const Cap = ({ children }) => (
  <div className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{children}</div>
);
const Frame = ({ label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 }}><Cap>{label}</Cap>{children}</div>
);
const Row = ({ children }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
);
// Frames are pictures of states: no pointer, no focus.
const Still = ({ children }) => <div inert="" style={{ pointerEvents: "none" }}>{children}</div>;

const STEPS = [
  ["1 · opened — new install, override off", { state: "idle" }],
  ["2 · override turned on", { state: "idle", shell: true }],
  ["3 · applying — Apply disabled, no second submit", { state: "applying", shell: true }],
  ["4 · hooks saved, shell change failed — Apply again retries", { state: "partial", shell: true }],
  ["5 · saved — Apply gone until a field changes", { state: "saved", shell: true }],
];

export function PluginSetupSection() {
  return (
    <Section id="pluginsetup" title="Integration setup a plugin offers">
      <Spec id="plugin-setup-popup" title="Integration setup popup — Codex"
        when={<>An installed plugin can offer its own integration setup. The user opens it from the plugin's Tools menu entry; nothing opens it at boot, after an update or from package approval, and it does not ask again for the system access the package was approved for. Window scope, centered, covering its scope like the other tool popups. From the top: title and close, the description, the profile's configuration file, the <b>Override the codex command</b> checkbox with what it does under it, <b>Apply</b>, then the result line. A new install starts with the override <b>off</b>. Apply runs once; while it runs it cannot be pressed again. When the hooks are saved but the shell change fails, the line says what was kept and what failed, and Apply stays so the same request can be sent again. When everything is saved the line points to <b>/hooks</b> and says the change reaches new shells only, that the user's own functions and aliases come first, and that session restoration is not verified. Close discards the draft; opening again reads the current values.</>}>
        <ThemePair render={() => (
          <Still>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-md)", alignItems: "flex-start" }}>
              {STEPS.map(([label, p]) => <Frame key={label} label={label}><PluginSetupPopup {...p} /></Frame>)}
            </div>
          </Still>
        )} />
        <Views>
          <View wide name="plugin-setup-editing" label="Typing a path — the field focused">
            <Row><Still><PluginSetupPopup focused="file" path="~/work/.codex-review/config.toml" /></Still></Row>
          </View>
          <View wide name="plugin-setup-short-scope" label="A short window — the middle scrolls, Apply and the result stay in view">
            <Row>
              <Frame label="en · partial"><Still><PluginSetupPopup state="partial" shell maxBodyHeight="var(--tasty-size-160)" /></Still></Frame>
              <Frame label="ja · saved"><Still><PluginSetupPopup lang="ja" state="saved" shell maxBodyHeight="var(--tasty-size-160)" /></Still></Frame>
            </Row>
          </View>
          {SETUP_LANGS.map((lang) => (
            <View wide key={lang} name={"plugin-setup-" + lang} label={lang + " · off, partial, saved"}>
              <ThemePair render={() => (
                <Still>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-md)", alignItems: "flex-start" }}>
                    <PluginSetupPopup lang={lang} />
                    <PluginSetupPopup lang={lang} state="partial" shell />
                    <PluginSetupPopup lang={lang} state="saved" shell />
                  </div>
                </Still>
              )} />
            </View>
          ))}
        </Views>
        <Meta
          specs={[
            ["popup", "declared by the plugin · Window scope · centered · covers its scope (scrim, shadow-modal) · width account-popup-width, as the plugin's other tool popups · height follows the content up to the scope"],
            ["opened by", "the plugin's Tools menu entry, a user action only · never at boot, after an update or from package approval"],
            ["header", "setup.title, 14 semibold, ellipsis · close IconButton sm, picker.close as its name and tooltip · 1px rule under it"],
            ["body", "scrolls when the scope is short · setup.description (body, text-secondary) · then each field in the plugin's order"],
            ["text field", "label caption text-secondary over an Input mono block · the profile's configuration file"],
            ["checkbox", "Checkbox with setup.shell · setup.help under it (caption, text-muted), aligned with the label · new install: off"],
            ["footer", "1px rule above · Apply (primary sm) · the result line under it · stays in view while the body scrolls"],
            ["applying", "Apply disabled with a Spinner before its label · the field read-only, the checkbox disabled · one request only"],
            ["partial", "alertCircle and setup.partial in danger-raised ink · {} the system's reason, verbatim · fields editable · Apply stays and sends the same request again"],
            ["saved", "info glyph (text-muted) and setup.written (text-secondary) · no success tone: a saved setting is not a restored session · Apply hidden until a field changes, which clears the line"],
            ["close", "discards the draft · reopening reads the current values"],
          ]}
          tokens={[
            { tok: "--tasty-account-popup-width", use: "popup width" },
            { tok: "--tasty-account-pad-x", use: "header, body, footer" },
            { tok: "--tasty-account-header-pad-y", use: "header, body" },
            { tok: "--tasty-account-footer-pad-y", use: "footer" },
            { tok: "--tasty-account-gap", use: "footer parts, glyph to text" },
            { tok: "--tasty-accent-danger-raised", use: "partial", color: "var(--tasty-accent-danger-raised)" },
            { tok: "--tasty-text-secondary", use: "description, saved line", color: "var(--tasty-text-secondary)" },
            { tok: "--tasty-text-muted", use: "help, info glyph", color: "var(--tasty-text-muted)" },
          ]} />
        <Note>Every word comes from the plugin's own lang files: <code>setup.*</code> and <code>picker.close</code> for Codex. The reason after <code>setup.partial</code> is the system's and is not translated. Apply is also the retry, so no separate retry label is needed.</Note>
        <Do><b>Do</b> keep what was saved when one step fails, say which step failed, and let the same Apply send the request again.</Do>
        <Dont><b>Don't</b> word a saved setting as a restored session, and don't give the saved line a success color.</Dont>
      </Spec>
    </Section>
  );
}
