// Tasty Gallery — Chrome · Startup › First-run setup wizard (2026-12-10).
// Kit: ui_kits/terminal/overlays/setup_wizard.jsx and plugin_auth.jsx. Copy: setup_wizard_copy.js, plugin_auth_copy.js.
// Tokens: --tasty-setup-*.
import React from "react";
import { MenuItem, Button } from "../../components/index.js";
import { Section, Spec, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { SetupWizard, BootWindow, ReopenWindow, BUNDLED, SUMMARY } from "../../ui_kits/terminal/overlays/setup_wizard.jsx";
import { HUB_THEMES } from "../../ui_kits/terminal/overlays/hub_themes.jsx";
import { ht } from "../../ui_kits/terminal/overlays/hub_themes_copy.js";
import { st, SETUP_LANGS } from "../../ui_kits/terminal/overlays/setup_wizard_copy.js";

const OTHER_LANGS = SETUP_LANGS.filter((l) => l !== "en");
const Cap = ({ children }) => (
  <div className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{children}</div>
);
const Frame = ({ label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 }}><Cap>{label}</Cap>{children}</div>
);
const Row = ({ children }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
);
// The first run: the panel in its 640 × 480 boot window. Reopened: the panel over the shared Scrim in an app window.
// hostTheme is the window's theme; theme is the Appearance step's choice (dark · light).
const Boot = ({ hostTheme, ...p }) => <BootWindow theme={hostTheme}><SetupWizard host="boot" {...p} /></BootWindow>;
const Win = (p) => <ReopenWindow><SetupWizard host="window" {...p} /></ReopenWindow>;

const GIT_BASH = "C:/Program Files/Git/bin/bash.exe";
const UNIX_SHELL = { os: "unix", check: "valid", value: "/bin/zsh", integration: { kind: "on", shell: "zsh" } };
const REOPEN_ROWS = BUNDLED.map((p, i) => (i < 4 ? { ...p, kind: "installed" } : p.kind === "mismatch" ? { ...p, kind: "certified" } : p));

function FrameSpec() {
  return (
    <Spec id="setup-wizard-frame" title="Setup wizard — two hosts, step rail, footer"
      when={<>The first-run setup is one panel in two hosts. On the <b>first run</b> it takes the boot surface, the same window and fill as the shell recovery screen and the boot error screen: bg-app, no chrome, no card and no shadow. It opens by itself only when Tasty starts with no settings file. Reopened from <b>Tools › Setup…</b> or <b>Settings › General</b>, the same panel is a Window scope modal over the scrim. A rail on the left names the seven steps (current, done with a check, ahead in muted ink); it only shows where you are, and steps move by <b>Back</b> and <b>Next</b>. The footer carries <b>Quit</b> on the first run (leaves Tasty, saves nothing, setup opens again on the next start) or <b>Cancel</b> when reopened (closes, changes no setting), then a note slot, Back and the step's primary button. Settings are saved once, by the last step. Reopened, every step starts from the saved values and the note slot says that Cancel keeps them.</>}>
      <Views>
        <View name="setup-boot-language" label="First run · Language — the boot surface at the minimum window 640 × 480" wide>
          <Row><Boot step="language" /></Row>
        </View>
        <View name="setup-window-language" label="Reopened · Language — the modal over the scrim in an 800 × 560 window, Cancel and the note" wide>
          <Row><Win step="language" /></Row>
        </View>
        <View name="setup-boot-themes" label="First run · Mocha and Latte" wide>
          <ThemePair render={(t) => <BootWindow theme={t}><SetupWizard host="boot" step="keybindings" /></BootWindow>} />
        </View>
        <View name="setup-boot-large" label="First run in a larger window — the panel keeps its size and stays centered" wide>
          <Row><BootWindow w={960} h={600}><SetupWizard host="boot" step="appearance" /></BootWindow></Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["panel", "setup-wizard-width 600 × setup-wizard-height 440 · rail setup-rail-width 160 + content · the content scrolls past its height, the rail and footer stay · a pinned strip (the OS prompt wait, installing) sits under the content, above the footer, and does not scroll"],
          ["host · first run", "boot surface: the window's bg-app, panel centered, no border, no shadow · minimum window 640 × 480 · the brand lockup is not drawn (it does not fit over the panel at 480)"],
          ["host · reopened", "Window scope modal, centered over the shared Scrim (scrim-bg over the whole window, as the Plugins window) · bg-panel · border-frame · shadow-modal · Esc = Cancel"],
          ["rail row", "control-height 28 · current: surface-active + selection edge accent-primary + text-on-active · done: check glyph accent-success-raised, label text-secondary · ahead: text-muted · display only"],
          ["content", "pad setup-pad 16 · title 14 / 600 text-primary · counter n / 7 mono caption muted, right · sub body text-muted"],
          ["footer", "pad setup-footer-pad-y 12 × setup-pad 16 · rule above · Quit or Cancel (ghost) · note slot (caption, wraps) · Back (secondary, not on step 1) · Skip (ghost, plugin step only) · primary"],
          ["primary", "Next · Install (lock glyph) on the plugin step with something selected · Start Tasty (first run) or Finish (reopened) on the last step"],
          ["busy", "while the OS prompt is open, plugins install or settings save: every button disabled, the window keeps drawing"],
          ["keys", "Enter = the primary when it is enabled · Esc = Cancel when reopened, nothing on the first run (Quit is only its button or closing the window)"],
        ]}
        tokens={[
          { tok: "--tasty-setup-wizard-width", use: "→ size-600" }, { tok: "--tasty-setup-wizard-height", use: "→ size-440" },
          { tok: "--tasty-setup-rail-width", use: "→ size-160" }, { tok: "--tasty-setup-pad", use: "→ space-lg 16" },
          { tok: "--tasty-setup-gap", use: "→ space-sm 8" }, { tok: "--tasty-setup-footer-pad-y", use: "→ space-md 12" },
          { tok: "--tasty-surface-active", use: "current rail row", color: "var(--tasty-surface-active)" },
          { tok: "--tasty-accent-success-raised", use: "done glyph", color: "var(--tasty-accent-success-raised)" },
        ]} />
      <Note>The shell recovery screen (<a href="#shell-path-form-quit-use-this-shell">Shell path form</a>) stays as it is for a start that has a settings file but no usable shell. On the first run its form is step 4 of this wizard.</Note>
    </Spec>
  );
}

function SettingStepsSpec() {
  return (
    <Spec id="setup-wizard-setting-steps" title="Steps 1–4 — language, appearance, keybindings, shell"
      when={<>The first four steps hold settings and save nothing until the last step. <b>Language</b> switches the wizard at once; each language is listed in its own name. <b>Appearance</b> shows the themes as samples of themselves, the font and size, a terminal preview in the choice, and the Tasty Hub area (next specimen). <b>Keybindings</b> lists the presets with three of each preset's shortcuts. <b>Shell</b> is the shell recovery form with every verdict it has (path, validation line, the Windows Git Bash notice with the path a default-location search found) and a line for shell integration under it; Next waits for a path that passes.</>}>
      <Views>
        <View name="setup-appearance" label="Appearance — Dark selected, D2Coding 14" wide><Row><Boot step="appearance" /></Row></View>
        <View name="setup-appearance-light" label="Appearance — Light selected, the window and the preview in Latte" wide><Row><Boot step="appearance" hostTheme="latte" theme="light" /></Row></View>
        <View name="setup-keybindings" label="Keybindings — the preset for this OS selected" wide><Row><Boot step="keybindings" /></Row></View>
        <View name="setup-shell" label="Shell — found, integration on · bash before its first terminal · fish, no integration" wide>
          <Row>
            <Boot step="shell" shell={UNIX_SHELL} />
            <Boot step="shell" shell={{ os: "unix", check: "valid", value: "/bin/bash", integration: { kind: "pending", shell: "bash" } }} />
            <Boot step="shell" shell={{ os: "unix", check: "valid", value: "/usr/bin/fish", integration: { kind: "none", shell: "fish" } }} />
          </Row>
        </View>
        <View name="setup-shell-invalid" label="Shell — no file at the path (Next disabled) · Windows, no Git Bash in a default location" wide>
          <Row>
            <Boot step="shell" shell={{ os: "unix", check: "missing", value: "/usr/local/bin/zsh" }} />
            <Boot step="shell" shell={{ os: "win", check: "missing", value: "C:/Program Files/Git/bin/bash.exe" }} />
          </Row>
        </View>
        <View name="setup-shell-checks" label="Shell — a folder · a file with no permission to run (macOS, Linux) · not Git Bash (Windows). Next disabled" wide>
          <Row>
            <Boot step="shell" shell={{ os: "unix", check: "directory", value: "/usr/local/bin" }} />
            <Boot step="shell" shell={{ os: "unix", check: "notExecutable", value: "/home/me/bin/zsh" }} />
            <Boot step="shell" shell={{ os: "win", check: "notShell", value: "C:/msys64/usr/bin/bash.exe", found: GIT_BASH }} />
          </Row>
        </View>
        <View name="setup-shell-windows-found" label="Windows, Git Bash in a default location — its path ends the notice, selectable to copy · empty path · Git Bash found · the long x86 path" wide>
          <Row>
            <Boot step="shell" shell={{ os: "win", check: "empty", value: "", found: GIT_BASH }} />
            <Boot step="shell" shell={{ os: "win", check: "valid", value: "D:/Tools/Git/bin/bash.exe", found: GIT_BASH, integration: { kind: "on", shell: "bash" } }} />
            <Boot step="shell" shell={{ os: "win", check: "missing", value: "D:/Old/Git/bin/bash.exe", found: "C:/Program Files (x86)/Git/bin/bash.exe" }} />
          </Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["language", "one radio row per language in its own name (the app's language select labels) · selected: surface-active + selection edge + check · the wizard switches at once, saved at the end"],
          ["theme", "one card per theme (Dark, Light, then the themes installed from Tasty Hub), each a 40-high sample drawn in that theme · selected: 1px accent-primary edge and a check before the label · labels settings.appearance.theme.dark / light"],
          ["font · size", "Select (families as in Settings) · Input mono with pt addon, the Settings number rule"],
          ["preview", "surface-terminal-focused-bg of the chosen theme · the chosen font size · two sample lines"],
          ["preset row", "name + check when selected · three samples: the Keybindings tab's action label + Kbd (ground active when selected)"],
          ["shell", "the shell recovery form unchanged: Input mono, validation line with its reserved height, Windows notice · Next disabled until the path passes"],
          ["validation", "one line per host verdict, never wraps · empty: blank, height kept · missing: boot.shell_setup.check_missing (danger, every OS) · notShell: check_not_shell (danger, Windows) · directory: check_directory (danger, macOS and Linux) · notExecutable: check_not_executable (danger, macOS and Linux) · valid: check_valid, on Windows check_valid_git_bash (success)"],
          ["Windows notice", "always on Windows, caption alertTriangle + accent-warning-raised between sub and Input · follows the default-location search, not the verdict · none found: boot.shell_setup.git_bash_missing · found: boot.shell_setup.git_bash_required, its one {} = the found path, last in the sentence"],
          ["found path", "mono, caption size, the same warning ink · separators shown as / · selectable to copy, no click action, fills nothing · whole on one line when it fits, broken inside only when longer than the line · the placeholder stays the fixed example"],
          ["integration line", "shown when the path passes · on (success) · pending — the files are made when the first terminal starts (info) · none — a shell Tasty does not integrate with (info)"],
        ]} />
    </Spec>
  );
}

// The Appearance step at its whole content height, so what the panel scrolls is in view.
const HUB_LIST = { view: "list", pages: 3, rows: HUB_THEMES.slice(0, 10) };
const hubTheme = (id, more) => ({ ...HUB_THEMES.find((t) => t.id === id), ...more });
const Tall = ({ frame, ...p }) => (
  <div data-theme={frame} style={{ "--tasty-setup-wizard-height": "auto", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
    <SetupWizard host="boot" step="appearance" theme={frame === "latte" ? "light" : "dark"} {...p} />
  </div>
);
const tallPair = (p) => <><Tall frame="mocha" {...p} /><Tall frame="latte" {...p} /></>;

function HubStepSpec() {
  const row = (t) => ({ view: "list", pages: 3, rows: [t, HUB_THEMES[6], hubTheme("long-name")] });
  return (
    <Spec id="setup-wizard-hub-themes" title="Step 2 — themes from Tasty Hub"
      when={<>Dark and Light stay as they are. Themes installed from Tasty Hub follow them in the same card, two to a row. Last in the step, under a rule, is the <b>Tasty Hub area</b> that Settings › Appearance › Theme has; opening it moves nothing above it. Here <b>installing a theme selects it at once</b>: its card appears, is selected, the preview takes its colors, and its row reads In use. It is there for a first run with no theme installed yet, and it can be passed over.</>}>
      <Views>
        <View name="setup-hub-panel" label="In the window, as the step opens — the button of the Tasty Hub area is in view, its list opens below" wide>
          <Row><Boot step="appearance" /><Boot step="appearance" hostTheme="latte" theme="light" /></Row>
        </View>
        <View name="setup-hub-closed" label="The whole step — closed, no theme installed" wide><Row>{tallPair({})}</Row></View>
        <View name="setup-hub-list" label="The list open, nothing installed" wide><Row>{tallPair({ hub: HUB_LIST })}</Row></View>
        <View name="setup-hub-installing" label="Installing — the other rows are disabled, Next is not" wide><Row>{tallPair({ hub: row(hubTheme("harbor-night", { busy: "installing" })) })}</Row></View>
        <View name="setup-hub-installed" label="Installed — selected at once, the preview in its colors" wide>
          <Row>{tallPair({ theme: "harbor-night", installedThemes: [hubTheme("harbor-night")], hub: row(hubTheme("harbor-night", { installed: "1.2.0", inUse: true })) })}</Row>
        </View>
        <View name="setup-hub-many" label="Seven themes installed, the list closed — the cards wrap, the step scrolls" wide>
          <Row>{tallPair({ theme: "paper-desk", installedThemes: HUB_THEMES.slice(0, 7) })}</Row>
        </View>
        <View name="setup-hub-rows" label="Installed · newer version · install failed" wide>
          <Row>{tallPair({ installedThemes: [hubTheme("paper-desk"), hubTheme("dawn-mist")], hub: { view: "list", rows: [hubTheme("paper-desk", { installed: "2.0.1" }), hubTheme("dawn-mist", { installed: "0.8.2" }),
            hubTheme("long-name", { failed: { what: "install", reason: ht("reason_unreadable") } })] } })}</Row>
        </View>
        <View name="setup-hub-messages" label="Loading · no match · no themes · not loaded" wide>
          <Row><Tall frame="mocha" hub={{ view: "loading" }} /><Tall frame="latte" hub={{ view: "noMatch", query: "solarized" }} />
            <Tall frame="mocha" hub={{ view: "empty" }} /><Tall frame="latte" hub={{ view: "failed", reason: ht("reason_unreachable") }} /></Row>
        </View>
        <View name="setup-hub-languages" label="ko · ja · zh-Hans" wide>
          <Row>{OTHER_LANGS.map((l, i) => <Tall key={l} frame={i % 2 ? "latte" : "mocha"} lang={l} installedThemes={[hubTheme("dawn-mist")]}
            hub={{ view: "list", pages: 3, rows: [hubTheme("dawn-mist", { installed: "0.8.2" }), hubTheme("harbor-night", { failed: { what: "install", reason: ht("reason_mismatch", l) } }), hubTheme("ink-wash")] }} />)}</Row>
        </View>
        <View name="setup-hub-none" label="No hub address in the settings file — no area" wide><Row><Tall frame="mocha" hub={null} /></Row></View>
      </Views>
      <Meta
        specs={[
          ["cards", "two equal columns, gap setup-gap 8 · Dark, Light, then the installed themes in install order · the sample reads the theme's own background, raised surface and text · name on one line, ellipsis with the full name as tooltip"],
          ["many cards", "they wrap and the step scrolls · no scroll of their own, no fold"],
          ["place of the area", "last in the step, after the preview, its button in view before any scroll while no theme is installed · separator above, space-md 12 on both sides of it"],
          ["area", "HubThemes, the Settings part · heading in the wizard's field label: caption 600 text-secondary · rows, buttons and messages as in Settings"],
          ["after an install", "the theme is selected: card selected, preview in its colors, row In use · Next is never held by the list or a download"],
          ["keys", "Enter in the search field searches and does not press Next"],
        ]} />
    </Spec>
  );
}

function CliSpec() {
  return (
    <Spec id="setup-wizard-cli-path" title="Step 5 — the tasty command on PATH"
      when={<>The step reads where <code>tasty</code> resolves on PATH and shows that state. When setup can make the command available it first shows <b>exactly what it will write</b> — the link, the line and the file it goes into, or the folder for the user Path — and writes only when its button is pressed. On Linux and macOS that is a link in <code>~/.local/bin</code>, then, only if that folder is not on PATH, one line at the end of the shell's startup file. On a Windows ZIP copy it is the install folder at the end of the user Path. What was written stays even if setup is canceled, and the step says so. A copy the Windows installer manages, or one whose install setup cannot tell, gets the state and the folder to add, never a write. Other copies first on PATH, a file already at the link's place and a broken link are shown with what to do; setup never replaces or reorders them. Next is always enabled: the command line is optional.</>}>
      <Views>
        <View name="setup-cli-unix" label="Linux · macOS — not on PATH · link made, folder not on PATH · line added · ready" wide>
          <Row>
            <Boot step="cli" cli={{ state: "unregistered" }} />
            <Boot step="cli" cli={{ state: "linked" }} />
            <Boot step="cli" cli={{ state: "rcUnobserved", justDone: true }} />
            <Boot step="cli" cli={{ state: "ready" }} />
          </Row>
        </View>
        <View name="setup-cli-unix-problems" label="Linux · macOS — another tasty first · something else at the link · broken link · failed" wide>
          <Row>
            <Boot step="cli" cli={{ state: "otherFirst" }} />
            <Boot step="cli" cli={{ state: "conflict" }} />
            <Boot step="cli" cli={{ state: "broken" }} />
            <Boot step="cli" cli={{ state: "failed" }} />
          </Row>
        </View>
        <View name="setup-cli-windows-zip" label="Windows ZIP — not on PATH · added to the user Path · another tasty first" wide>
          <Row>
            <Boot step="cli" cli={{ os: "win", state: "unregistered" }} />
            <Boot step="cli" cli={{ os: "win", state: "pathUnobserved", justDone: true }} />
            <Boot step="cli" cli={{ os: "win", state: "otherFirst" }} />
          </Row>
        </View>
        <View name="setup-cli-windows-msi" label="Windows installer copy — PATH option off · another tasty first. Setup writes nothing" wide>
          <Row>
            <Boot step="cli" cli={{ os: "win", state: "msi" }} />
            <Boot step="cli" cli={{ os: "win", state: "msiOtherFirst" }} />
          </Row>
        </View>
        <View name="setup-cli-unknown" label="Install source unknown — state and folder only" wide>
          <Row><Boot step="cli" cli={{ state: "unknown" }} /></Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["status line", "glyph + body text · ready and written: success · not on PATH: info · another first, something at the link, broken link: warning · failed: danger with the system reason"],
          ["plan block", "mono caption, text-primary on surface-raised, 1px border-default, radius 4 · the exact link (link → this copy), the exact line, or the exact folder · selectable"],
          ["action", "Button secondary sm · Create link · Add line · Add to Path · pressing it is the consent · Check again (refresh glyph) re-reads PATH and writes nothing · Try again after failed"],
          ["written", "the success line + setup.effect_kept caption: it stays even if setup is canceled"],
          ["Linux · macOS", "unregistered → Create link · link made but its folder not on PATH → the line for this shell's startup file + Add line · line added but this process can't see it → success, new shells find tasty"],
          ["Windows ZIP", "unregistered → Add to Path (end of the user Path, once) · added but not seen yet → success"],
          ["Windows installer copy", "setup.cli_msi + the install folder · no write in any state · another tasty first draws its path above"],
          ["unknown source", "setup.cli_unknown_source + the folder · no write"],
          ["sample paths", "illustrative · the implementing side fills the link, entry, startup file, line and folders"],
        ]}
        tokens={[
          { tok: "--tasty-surface-raised", use: "plan block", color: "var(--tasty-surface-raised)" },
          { tok: "--tasty-accent-warning-raised", use: "another first · at the link · broken", color: "var(--tasty-accent-warning-raised)" },
          { tok: "--tasty-accent-danger-raised", use: "failed", color: "var(--tasty-accent-danger-raised)" },
          { tok: "--tasty-accent-success-raised", use: "ready · written", color: "var(--tasty-accent-success-raised)" },
        ]} />
      <Dont><b>Don't</b> write the link, the startup file or the Path before its button is pressed, replace a file at the link's place, or change the order of PATH. Don't offer a write on a copy the Windows installer manages.</Dont>
    </Spec>
  );
}

function PluginsSpec() {
  return (
    <Spec id="setup-wizard-plugins" title="Step 6 — bundled plugins and the system prompt"
      when={<>The plugins that come with Tasty are listed, all selected; clearing one leaves it out. Each row says whether the package is <b>certified</b> or <b>uncertified</b>; an uncertified one stays selectable with a line saying Tasty can't confirm how it was built. A package whose files don't match its certificate, or a <code>com.tasty.*</code> id that is not official, is <b>left out</b> before anything is asked: no checkbox, the reason in danger ink. <b>Install</b> asks the operating system once for every selected plugin — the button carries a lock and the line beside it says the system will ask. While the OS prompt is open the list and every button are disabled and the step says it is waiting; the prompt is answered in the OS window. Approved goes straight to the installed list (a prompt-less approval is the same). Canceled, failed and no way to confirm say that nothing was installed; the rows can be changed again, the primary becomes <b>Try again</b> (it asks again) and <b>Skip</b> goes on without installing. With nothing selected, or everything left out, nothing is asked and the primary is Next.</>}>
      <Views>
        <View name="setup-plugins-select" label="Selection — all selected, one uncertified, one left out" wide><Row><Boot step="plugins" /></Row></View>
        <View name="setup-plugins-nothing" label="Nothing selected · everything left out — Next, no prompt" wide>
          <Row>
            <Boot step="plugins" plugins={{ unchecked: BUNDLED.map((p) => p.id) }} />
            <Boot step="plugins" plugins={{ phase: "nothing", rows: BUNDLED.slice(4, 6).map((p, i) => ({ ...p, kind: i ? "mismatch" : "reserved", name: i ? p.name : "agent-stream-plus", id: i ? p.id : "com.tasty.agent-stream-plus" })) }} />
          </Row>
        </View>
        <View name="setup-plugins-waiting" label="Waiting for the system prompt with the six bundled plugins — the wait pinned above the footer, everything disabled · then installing" wide>
          <Row>
            <Boot step="plugins" plugins={{ phase: "waiting" }} />
            <Boot step="plugins" plugins={{ phase: "installing" }} />
          </Row>
        </View>
        <View name="setup-plugins-results" label="Canceled · failed · no way to confirm — nothing installed, Try again and Skip in the footer" wide>
          <Row>
            <Boot step="plugins" plugins={{ phase: "canceled" }} />
            <Boot step="plugins" plugins={{ phase: "failed", reason: "polkit agent exited with status 127" }} />
            <Boot step="plugins" plugins={{ phase: "unavailable", reason: "no authentication agent is running" }} />
          </Row>
        </View>
        <View name="setup-plugins-installed" label="Installed — they start when setup finishes" wide>
          <Row><Boot step="plugins" plugins={{ phase: "installed", unchecked: ["com.tasty.git-viewer"] }} /></Row>
        </View>
        <View name="setup-plugins-reopen" label="Reopened — already installed rows have no checkbox" wide>
          <Row><Win step="plugins" plugins={{ rows: REOPEN_ROWS }} /></Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["header", "Select all checkbox (checked when every selectable row is) · n selected, caption muted, right"],
          ["row", "slot 16: Checkbox · or check glyph (installed) · or alertCircle danger (left out) · name body text-primary · version mono caption muted · Tag right: Certified (success) · Uncertified (warning) · Installed (success) · description caption muted · 1px rule under each row"],
          ["uncertified", "selectable, selected by default · setup.plugin_uncertified_note under the description"],
          ["left out", "no checkbox · name text-secondary · reason caption accent-danger-raised · never counted, never in the prompt"],
          ["before", "NeedsConfirm under the list: lock glyph + plugin_auth.needs_confirm, caption muted · Install primary with the lock glyph · Skip ghost"],
          ["waiting", "AuthStatus waiting: Spinner 14 + plugin_auth.waiting, waiting_note under it · in the panel's pinned strip: under the scrolling content, above the footer, across the content column, pad setup-gap × setup-pad, rule above · stays in view at any list length · checkboxes and every footer button disabled · no in-app cancel"],
          ["after", "installing: Spinner + plugin_auth.installing in the same pinned strip · canceled (info) · failed (danger, OS reason) · unavailable (warning, reason) — each + nothing_installed · rows editable again · footer: Skip (ghost) + Try again (primary, lock glyph), which asks again"],
          ["installed", "rows turn Installed · setup.plugins_installed_note (success): they start when setup finishes and stay if it is canceled · Next"],
          ["reopened", "plugins installed before show Installed and no checkbox; only the rest are selectable"],
        ]}
        tokens={[
          { tok: "--tasty-accent-danger-raised", use: "left-out glyph and reason · failed", color: "var(--tasty-accent-danger-raised)" },
          { tok: "--tasty-accent-warning-raised", use: "no way to confirm", color: "var(--tasty-accent-warning-raised)" },
          { tok: "--tasty-text-muted", use: "needs_confirm · waiting_note", color: "var(--tasty-text-muted)" },
        ]} />
      <Dont><b>Don't</b> draw a password field or a progress bar for the OS prompt, offer a cancel of Tasty's own while it is open, or ask the system when nothing is selected.</Dont>
    </Spec>
  );
}

function ReviewSpec() {
  return (
    <Spec id="setup-wizard-plugin-review" title="Step 6 — each installed plugin's settings"
      when={<>After the install, the step shows one page per installed plugin that declares settings, in install order, before setup finishes. The items are the plugin's declared items drawn as on its Settings page, so flags the plugin does not add by default stay off until switched on here or later. A value outside the declared rule gets the Settings window's message as it is typed. The counter counts these pages; Next moves to the next plugin, then to the last step.</>}>
      <Views>
        <View name="setup-review" label="Claude Code settings — page 1 of 2" wide>
          <Row><Boot step="plugins" review={{ name: "Claude Code", index: 1, total: 2 }} /></Row>
        </View>
        <View name="setup-review-invalid" label="A value outside the declared range — the Settings message" wide>
          <Row><Boot step="plugins" review={{ name: "Claude Code", index: 1, total: 2, invalid: true }} /></Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["title", "setup.review_title with the plugin name · counter = page / pages"],
          ["items", "the plugin's declared items in the Settings plugin page recipe (Switch, Select, number Input, font) · label body text-primary, description caption muted · 1px rule under each"],
          ["rule message", "the Settings number messages (settings.number.range_*) in accent-danger-raised under the label · Input invalid"],
          ["sample items", "illustrative; each plugin declares its own"],
        ]} />
    </Spec>
  );
}

function FinishSpec() {
  return (
    <Spec id="setup-wizard-finish" title="Step 7 — summary, save and a failed save"
      when={<>The last step lists what each step chose. Plugins counts what was installed and what was skipped; a plugin refused in step 6 because its files don't match its build certificate (or its id is an unofficial <code>com.tasty.*</code>) is not counted but listed by name with its reason. When some were skipped, a line says where to install them later. <b>Start Tasty</b> (first run) or <b>Finish</b> (reopened) saves the settings once; while saving every button is disabled and the note slot says so. If the save fails the wizard stays on this step with the reason in the note slot and the button enabled again, so pressing it tries again.</>}>
      <Views>
        <View name="setup-finish-first-run" label="First run — Start Tasty" wide><Row><Boot step="finish" /></Row></View>
        <View name="setup-finish-excluded" label="First run — one skipped, one refused in step 6: its name and reason under the counts" wide>
          <Row><Boot step="finish" finish={{ summary: { ...SUMMARY, installed: 4, skipped: 1, excluded: [{ name: "Clipboard viewer", kind: "mismatch" }] } }} /></Row>
        </View>
        <View name="setup-finish-reopen" label="Reopened — Finish, everything installed" wide>
          <Row><Win step="finish" finish={{ summary: { language: "English", appearance: "Light · D2Coding · 13 pt", keybindings: "macOS", shell: "/bin/zsh", cli: "not", installed: 6, skipped: 0, excluded: [] } }} /></Row>
        </View>
        <View name="setup-finish-saving" label="Saving" wide><Row><Boot step="finish" finish={{ phase: "saving" }} /></Row></View>
        <View name="setup-finish-failed" label="The save failed — stays here, the reason in the note slot" wide><Row><Boot step="finish" finish={{ phase: "failed" }} /></Row></View>
      </Views>
      <Meta
        specs={[
          ["summary row", "step label body text-muted, 120 column · value body text-primary · shell path mono · 1px rule under each"],
          ["plugins row", "setup.summary_installed · setup.summary_skipped (only when any was skipped) · setup.install_later caption muted under it while any is skipped · then one line per plugin refused in step 6: alertCircle 14 accent-danger-raised, name caption text-secondary, its step 6 reason (setup.plugin_excluded_mismatch · plugin_excluded_reserved) caption accent-danger-raised under it · refused plugins are in neither count"],
          ["saving", "Spinner 14 + setup.saving in the note slot, caption muted · every button disabled"],
          ["failed", "StatusLine danger setup.save_failed with the reason in the note slot · buttons back to rest · the primary saves again"],
        ]} />
    </Spec>
  );
}

function EntrySpec() {
  return (
    <Spec id="setup-wizard-reopen" title="Reopen — Tools menu and Settings"
      when={<>Setup can be reopened at any time from the <b>Tools</b> menu (<b>Setup…</b>, with the other built-in entries that open a window) and from <b>Settings › General</b> (<b>Run setup again</b>). Both open the modal host.</>}>
      <Views>
        <View name="setup-entry" label="Tools menu row · Settings › General row" wide>
          <ThemePair render={() => (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
              <div style={{ width: "var(--tasty-size-200)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", padding: "var(--tasty-space-xs) 0", boxShadow: "var(--tasty-shadow-popover)" }}>
                <MenuItem label="Presets" />
                <MenuItem label={st("tools_menu_item", "en")} active />
                <MenuItem label="Tutorial…" />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-sm) var(--tasty-space-md)", background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius)" }}>
                <span style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>{st("settings_label", "en")}</span>
                <Button variant="secondary" size="sm">{st("settings_button", "en")}</Button>
              </div>
            </div>
          )} />
        </View>
      </Views>
      <Meta specs={[["Tools menu", "built-in entry setup.tools_menu_item after Presets, before Tutorial… · ends in the ellipsis, it opens a window"], ["Settings › General", "row label setup.settings_label · Button secondary sm setup.settings_button"], ["opens", "the modal host at step 1 with the saved values"]]} />
    </Spec>
  );
}

function LanguagesSpec() {
  return (
    <Spec id="setup-wizard-languages" title="ko, ja, zh-Hans — the longest steps"
      when={<>The rail labels, the command-line step, the waiting and failed plugin step and the failed save in the other three languages.</>}>
      <Views>
        {OTHER_LANGS.map((lang) => (
          <View key={lang} name={"setup-languages-" + lang} label={lang} wide>
            <Row>
              <Boot lang={lang} step="cli" cli={{ state: "linked" }} />
              <Boot lang={lang} step="cli" cli={{ os: "win", state: "msiOtherFirst" }} />
              <Boot lang={lang} step="plugins" plugins={{ phase: "waiting" }} />
              <Boot lang={lang} step="plugins" plugins={{ phase: "unavailable", reason: "no authentication agent is running" }} />
              <Win lang={lang} step="finish" finish={{ phase: "failed" }} />
            </Row>
          </View>
        ))}
      </Views>
    </Spec>
  );
}

export function SetupWizardSection() {
  return (
    <Section id="setupwizard" title="First-run setup wizard">
      <FrameSpec />
      <SettingStepsSpec />
      <HubStepSpec />
      <CliSpec />
      <PluginsSpec />
      <ReviewSpec />
      <FinishSpec />
      <EntrySpec />
      <LanguagesSpec />
      <Note>Keys and values are in <code>ui_kits/terminal/overlays/setup_wizard_copy.js</code> (<code>[setup]</code>) and <code>plugin_auth_copy.js</code> (<code>[plugin_auth]</code>). The shell step reuses <code>boot.shell_setup.*</code>, the theme cards <code>settings.appearance.theme.dark / light</code> and the preset samples the Keybindings tab's action labels.</Note>
      <Do><b>Do</b> keep every step's values staged until the last step, and say on the step itself when something written there stays after a cancel.</Do>
    </Section>
  );
}
