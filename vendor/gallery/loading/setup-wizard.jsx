// Tasty Gallery — Chrome · Startup › First-run setup wizard (2026-12-10).
// Kit: ui_kits/terminal/overlays/setup_wizard.jsx, hub_plugins.jsx and plugin_auth.jsx. Copy: setup_wizard_copy.js,
// hub_plugins_copy.js, plugin_auth_copy.js.
// Tokens: --tasty-setup-*.
import React from "react";
import { MenuItem } from "../../components/index.js";
import { Section, Spec, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { SetupWizard, SUMMARY, RELEASE_REASON, releaseReason } from "../../ui_kits/terminal/overlays/setup_wizard.jsx";
import { HUB_THEMES } from "../../ui_kits/terminal/overlays/hub_themes.jsx";
import { ht } from "../../ui_kits/terminal/overlays/hub_themes_copy.js";
import { HUB_PLUGINS } from "../../ui_kits/terminal/overlays/hub_plugins.jsx";
import { hp } from "../../ui_kits/terminal/overlays/hub_plugins_copy.js";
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
// The wizard's window on the first run and reopened. windowTheme is the window's theme; theme is the Appearance step's
// choice (dark · light), which the window follows.
const First = (p) => <SetupWizard run="first" {...p} />;
const Again = (p) => <SetupWizard run="reopen" {...p} />;
const THEMES = [["mocha", "Mocha"], ["latte", "Latte"]];
const inThemes = (render, label = "") => THEMES.map(([id, name]) => <Frame key={id + label} label={name + label}>{render(id)}</Frame>);

const GIT_BASH = "C:/Program Files/Git/bin/bash.exe";
const UNIX_SHELL = { os: "unix", check: "valid", value: "/bin/zsh", integration: { kind: "on", shell: "zsh" } };
// The plugin step's rows. kinds: id → the row's kind, or { kind, reason, before }.
const CLAUDE = "com.tasty.claude", CODEX = "com.tasty.codex", EXPLORER = "com.tasty.explorer", MARKDOWN = "com.tasty.markdown", GIT = "com.tasty.git-viewer";
const pluginRows = (kinds) => HUB_PLUGINS.map((p) => (kinds[p.id] ? { ...p, ...(typeof kinds[p.id] === "string" ? { kind: kinds[p.id] } : kinds[p.id]) } : p));
const CHOSEN = [CLAUDE, CODEX, EXPLORER, MARKDOWN];
const all = (kind) => Object.fromEntries(CHOSEN.map((id) => [id, kind]));
const unreachable = (lang) => ({ kind: "failed", reason: hp("reason_unreachable", lang) });
const PARTIAL = (lang) => pluginRows({ [CLAUDE]: "installed", [CODEX]: "mismatch", [EXPLORER]: unreachable(lang), [MARKDOWN]: "installed" });
const REOPEN_ROWS = pluginRows(all({ kind: "installed", before: true }));

// A release reason in place of a row kind marks a failed download. Only a downloaded package supplies metadata.
function releaseRows(kinds, lang) {
  return CHOSEN.map((id, i) => {
    const p = HUB_PLUGINS.find((plugin) => plugin.id === id);
    const kind = kinds[i];
    if (kind === "downloaded" || kind === "installed") return { ...p, certified: false, kind };
    const row = { id, v: p.v, certified: false, idOnly: true };
    return Object.hasOwn(RELEASE_REASON, kind)
      ? { ...row, kind: "failed", reason: releaseReason(kind, lang) }
      : { ...row, kind };
  });
}
const releasePartial = (lang) => ({
  source: "release", phase: "partial", rows: releaseRows(["installed", "installed", "timeout", "server"], lang),
});
const nothingToGet = { source: "release", phase: "nothingToGet" };

function FrameSpec() {
  return (
    <Spec id="setup-wizard-frame" title="Setup wizard — one window, step rail, footer"
      when={<>The first-run setup is a <b>window of its own</b>, the same on the first run and when reopened. Its content is the panel, at a fixed size with nothing around it, on bg-panel. On the <b>first run</b> it opens by itself, without the main window, only when Tasty starts with no settings file; the last step closes it and opens the main window. Reopened from <b>Tools › Setup…</b> it opens over the main window. A rail on the left names the seven steps (current, done with a check, ahead in muted ink); it only shows where you are, and steps move by <b>Back</b> and <b>Next</b>. The footer carries <b>Quit</b> on the first run (leaves Tasty, saves nothing, setup opens again on the next start) or <b>Cancel</b> when reopened (closes, changes no setting), then a note slot, Back and the step's primary button. Closing the window does the same as that left button. Settings are saved once, by the last step. Reopened, every step starts from the saved values.</>}>
      <Views>
        <View name="setup-window-first" label="First run · Language — Quit" wide>
          <Row>{inThemes((t) => <First step="language" windowTheme={t} />)}</Row>
        </View>
        <View name="setup-window-reopen" label="Reopened · Language — Cancel, the rest is the same" wide>
          <Row>{inThemes((t) => <Again step="language" windowTheme={t} />)}</Row>
        </View>
        <View name="setup-window-linux-titlebar" label="Linux, the title bar Tasty draws — active · inactive · close under hover and press, Close tooltip open · close with keyboard focus, Close tooltip open" wide>
          <Row>
            {inThemes((t) => <First step="keybindings" titleBar closeState="rest" windowTheme={t} />, " · active")}
            {inThemes((t) => <First step="keybindings" titleBar closeState="rest" windowActive={false} windowTheme={t} />, " · inactive")}
            {inThemes((t) => <First step="keybindings" titleBar closeState="hover" closeTooltip windowTheme={t} />, " · close hover")}
            {inThemes((t) => <First step="keybindings" titleBar closeState="focus" closeTooltip windowTheme={t} />, " · close focus")}
          </Row>
        </View>
        <View name="setup-window-busy" label="Installing plugins · saving — every button is disabled, close in the title bar too" wide>
          <Row>
            {inThemes((t) => <First step="plugins" titleBar windowTheme={t} plugins={{ phase: "installing", rows: pluginRows(all("downloaded")) }} />, " · installing")}
            {inThemes((t) => <Again step="finish" titleBar windowTheme={t} finish={{ phase: "saving" }} />, " · saving")}
          </Row>
        </View>
        <View name="setup-window-titles" label="The title and the Close tooltip in ko · ja · zh-Hans — close under hover, Close tooltip open" wide>
          <Row>{OTHER_LANGS.map((l) => <Frame key={l} label={l}><First lang={l} step="language" titleBar closeState="hover" closeTooltip /></Frame>)}</Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["panel", "setup-wizard-width 600 × setup-wizard-height 440 · rail setup-rail-width 160 + content · the content scrolls past its height, the rail and footer stay · a pinned strip (on the plugin step: the version warning, downloading, the OS prompt wait, installing, a run that did not install everything) sits under the content, above the footer, and does not scroll"],
          ["window", "content = the panel, 600 × 440 × UI scale, rounded · fixed size, the user can't resize it · nothing outside the panel · bg-panel"],
          ["window edge", "1px border-frame, radius 4, outside the panel's 600 × 440, as the settings window · the panel has no edge, corner or shadow of its own · no shadow, it is a window"],
          ["title bar · Linux", "the settings window's row with a title: titlebar-height 36, not times the UI scale, and the window is that much taller · title centered, body, one line, ellipsis · close only, right end, its name and tooltip titlebar.close in the wizard's language · the rest drags the window · not drawn when the compositor forces server-side decorations"],
          ["title bar · other", "Windows and macOS keep the OS title bar"],
          ["title", "setup.window_title on every OS, in the taskbar and the window list too · follows the language chosen on the first step at once"],
          ["theme", "the whole window follows the theme chosen on the Appearance step at once, the Linux title bar included · on the page that checks an installed plugin's settings both the panel and the title bar are in the app's current theme"],
          ["first run", "no main window behind it · Quit · Start Tasty closes it and opens the main window · Esc does nothing"],
          ["reopened", "over the main window · Cancel · Finish · Esc = Cancel"],
          ["rail row", "control-height 28 · current: surface-active + selection edge accent-primary + text-on-active · done: check glyph accent-success-raised, label text-secondary · ahead: text-muted · display only"],
          ["content", "pad setup-pad 16 · title 14 / 600 text-primary · counter n / 7 mono caption muted, right · sub body text-muted"],
          ["footer", "pad setup-footer-pad-y 12 × setup-pad 16 · rule above · Quit or Cancel (ghost) · note slot (caption, wraps) · Back (secondary, not on step 1) · on the plugin step Skip (ghost), or Try again (secondary, lock glyph) after a run that did not install everything · primary"],
          ["primary", "Next · Install (lock glyph) on the plugin step with something selected · Start Tasty (first run) or Finish (reopened) on the last step"],
          ["busy", "while the version warning or the OS prompt is open, plugins download or install, or settings save: every button disabled, the window keeps drawing · the close button Tasty draws on Linux is disabled too: state-disabled-fg glyph, no hover fill, tooltip or focus, same place · Esc and closing the window do nothing"],
          ["keys", "Enter = the primary when it is enabled · Esc = Cancel when reopened, nothing on the first run · closing the window = Quit on the first run, Cancel when reopened"],
        ]}
        tokens={[
          { tok: "--tasty-setup-wizard-width", use: "→ size-600" }, { tok: "--tasty-setup-wizard-height", use: "→ size-440" },
          { tok: "--tasty-setup-rail-width", use: "→ size-160" }, { tok: "--tasty-setup-pad", use: "→ space-lg 16" },
          { tok: "--tasty-setup-gap", use: "→ space-sm 8" }, { tok: "--tasty-setup-footer-pad-y", use: "→ space-md 12" },
          { tok: "--tasty-bg-panel", use: "window ground", color: "var(--tasty-bg-panel)" },
          { tok: "--tasty-border-frame", use: "window edge", color: "var(--tasty-border-frame)" },
          { tok: "--tasty-titlebar-height", use: "Linux title bar, 36" },
          { tok: "--tasty-titlebar-bg", use: "title bar, active", color: "var(--tasty-titlebar-bg)" },
          { tok: "--tasty-titlebar-bg-inactive", use: "title bar, inactive", color: "var(--tasty-titlebar-bg-inactive)" },
          { tok: "--tasty-titlebar-border", use: "1px line under the title bar", color: "var(--tasty-titlebar-border)" },
          { tok: "--tasty-titlebar-fg", use: "title and close glyph, active", color: "var(--tasty-titlebar-fg)" },
          { tok: "--tasty-titlebar-fg-inactive", use: "title and close glyph, inactive", color: "var(--tasty-titlebar-fg-inactive)" },
          { tok: "--tasty-state-disabled-fg", use: "close glyph while busy", color: "var(--tasty-state-disabled-fg)" },
          { tok: "--tasty-surface-active", use: "current rail row", color: "var(--tasty-surface-active)" },
          { tok: "--tasty-accent-success-raised", use: "done glyph", color: "var(--tasty-accent-success-raised)" },
        ]} />
      <Note>The shell recovery screen (<a href="#shell-path-form-quit-use-this-shell">Shell path form</a>) and the boot error screen stay on the boot surface of the main window; only the wizard has a window of its own. The recovery screen is for a start that has a settings file but no usable shell. On the first run its form is step 4 of this wizard.</Note>
    </Spec>
  );
}

function SettingStepsSpec() {
  return (
    <Spec id="setup-wizard-setting-steps" title="Steps 1–4 — language, appearance, keybindings, shell"
      when={<>The first four steps hold settings and save nothing until the last step. <b>Language</b> switches the wizard at once; each language is listed in its own name. <b>Appearance</b> shows the themes as samples of themselves, the font and size, a terminal preview in the choice, and the Tasty Hub area (next specimen). <b>Keybindings</b> lists the presets with three of each preset's shortcuts. <b>Shell</b> is the shell recovery form with every verdict it has (path, validation line, the Windows Git Bash notice with the path a default-location search found) and a line for shell integration under it; Next waits for a path that passes.</>}>
      <Views>
        <View name="setup-appearance" label="Appearance — Dark selected, D2Coding 14" wide><Row><First step="appearance" /></Row></View>
        <View name="setup-appearance-light" label="Appearance — Light selected, the window and the preview in Latte" wide><Row><First step="appearance" windowTheme="latte" theme="light" /></Row></View>
        <View name="setup-keybindings" label="Keybindings — the preset for this OS selected" wide><Row><First step="keybindings" /></Row></View>
        <View name="setup-shell" label="Shell — found, integration on · bash before its first terminal · fish, no integration" wide>
          <Row>
            <First step="shell" shell={UNIX_SHELL} />
            <First step="shell" shell={{ os: "unix", check: "valid", value: "/bin/bash", integration: { kind: "pending", shell: "bash" } }} />
            <First step="shell" shell={{ os: "unix", check: "valid", value: "/usr/bin/fish", integration: { kind: "none", shell: "fish" } }} />
          </Row>
        </View>
        <View name="setup-shell-invalid" label="Shell — no file at the path (Next disabled) · Windows, no Git Bash in a default location" wide>
          <Row>
            <First step="shell" shell={{ os: "unix", check: "missing", value: "/usr/local/bin/zsh" }} />
            <First step="shell" shell={{ os: "win", check: "missing", value: "C:/Program Files/Git/bin/bash.exe" }} />
          </Row>
        </View>
        <View name="setup-shell-checks" label="Shell — a folder · a file with no permission to run (macOS, Linux) · not Git Bash (Windows). Next disabled" wide>
          <Row>
            <First step="shell" shell={{ os: "unix", check: "directory", value: "/usr/local/bin" }} />
            <First step="shell" shell={{ os: "unix", check: "notExecutable", value: "/home/me/bin/zsh" }} />
            <First step="shell" shell={{ os: "win", check: "notShell", value: "C:/msys64/usr/bin/bash.exe", found: GIT_BASH }} />
          </Row>
        </View>
        <View name="setup-shell-windows-found" label="Windows, Git Bash in a default location — its path ends the notice, selectable to copy · empty path · Git Bash found · the long x86 path" wide>
          <Row>
            <First step="shell" shell={{ os: "win", check: "empty", value: "", found: GIT_BASH }} />
            <First step="shell" shell={{ os: "win", check: "valid", value: "D:/Tools/Git/bin/bash.exe", found: GIT_BASH, integration: { kind: "on", shell: "bash" } }} />
            <First step="shell" shell={{ os: "win", check: "missing", value: "D:/Old/Git/bin/bash.exe", found: "C:/Program Files (x86)/Git/bin/bash.exe" }} />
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
  <div data-theme={frame} style={{ "--tasty-setup-wizard-height": "auto" }}>
    <SetupWizard run="first" step="appearance" theme={frame === "latte" ? "light" : "dark"} {...p} />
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
          <Row><First step="appearance" /><First step="appearance" windowTheme="latte" theme="light" /></Row>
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
            <First step="cli" cli={{ state: "unregistered" }} />
            <First step="cli" cli={{ state: "linked" }} />
            <First step="cli" cli={{ state: "rcUnobserved", justDone: true }} />
            <First step="cli" cli={{ state: "ready" }} />
          </Row>
        </View>
        <View name="setup-cli-unix-problems" label="Linux · macOS — another tasty first · something else at the link · broken link · failed" wide>
          <Row>
            <First step="cli" cli={{ state: "otherFirst" }} />
            <First step="cli" cli={{ state: "conflict" }} />
            <First step="cli" cli={{ state: "broken" }} />
            <First step="cli" cli={{ state: "failed" }} />
          </Row>
        </View>
        <View name="setup-cli-windows-zip" label="Windows ZIP — not on PATH · added to the user Path · another tasty first" wide>
          <Row>
            <First step="cli" cli={{ os: "win", state: "unregistered" }} />
            <First step="cli" cli={{ os: "win", state: "pathUnobserved", justDone: true }} />
            <First step="cli" cli={{ os: "win", state: "otherFirst" }} />
          </Row>
        </View>
        <View name="setup-cli-windows-msi" label="Windows installer copy — PATH option off · another tasty first. Setup writes nothing" wide>
          <Row>
            <First step="cli" cli={{ os: "win", state: "msi" }} />
            <First step="cli" cli={{ os: "win", state: "msiOtherFirst" }} />
          </Row>
        </View>
        <View name="setup-cli-unknown" label="Install source unknown — state and folder only" wide>
          <Row><First step="cli" cli={{ state: "unknown" }} /></Row>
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
  const tall = (p) => <>{["mocha", "latte"].map((t) => <Tall key={t} frame={t} step="plugins" plugins={p} />)}</>;
  const pair = (p) => <><First step="plugins" plugins={p} /><First step="plugins" windowTheme="latte" plugins={p} /></>;
  const MIXED = [CLAUDE, GIT, "git-helper"];
  return (
    <Spec id="setup-wizard-plugins" title="Step 6 — official plugins from Tasty Hub or GitHub and one system prompt"
      when={<>The step starts <b>closed</b>. Tasty connects only after a button press. <b>Show plugins on Tasty Hub</b> lists plugins with none selected. <b>Install</b> downloads the selection and checks each file against its Hub hash. <b>Get all official plugins</b> downloads missing plugins directly from the latest GitHub release. Until a package arrives, its row identifies the plugin by ID alone. Tasty lists the reason for each failed download. The operating system asks <b>once</b> for all the packages ready to install. If any downloads failed, <b>Try again</b> retries just those plugins. <b>Next</b> lets setup continue if either service is unavailable.</>}>
      <Views>
        <View name="setup-plugins-closed" label="As the step opens — nothing asked yet, no connection" wide><Row>{pair({})}</Row></View>
        <View name="setup-plugins-closed-hub-only" label="All official plugins already available locally — only the Hub button" wide>
          <Row>{pair({ getAll: false })}</Row>
        </View>
        <View name="setup-plugins-get-all-downloading" label="GitHub release — first package downloaded, second downloading, two pending" wide>
          <Row>{pair({ source: "release", phase: "downloading", rows: releaseRows(["downloaded", "downloading", "pending", "pending"]) })}</Row>
        </View>
        <View name="setup-plugins-get-all-not-reached" label="GitHub release list — connection failed · timeout · server error" wide>
          <Row>
            <First step="plugins" plugins={{ source: "release", phase: "unreachable" }} />
            <First step="plugins" windowTheme="latte" plugins={{ source: "release", phase: "unreachable", reason: releaseReason("timeout") }} />
            <First step="plugins" plugins={{ source: "release", phase: "unreachable", reason: releaseReason("server") }} />
          </Row>
        </View>
        <View name="setup-plugins-get-all-nothing" label="Nothing new in the latest release — show the Hub list or continue" wide>
          <Row>{pair(nothingToGet)}</Row>
        </View>
        <View name="setup-plugins-get-all-partial" label="GitHub release — two installed, one timeout and one server error" wide>
          <Row>{pair(releasePartial())}</Row>
        </View>
        <View name="setup-plugins-get-all-none" label="GitHub unreachable after the list loaded — all four downloads failed" wide>
          <Row>{pair({ source: "release", phase: "noneDownloaded", rows: releaseRows(CHOSEN.map(() => "unreachable")) })}</Row>
        </View>
        <View name="setup-plugins-loading" label="Loading the list" wide><Row>{pair({ phase: "loading" })}</Row></View>
        <View name="setup-plugins-select" label="The list — nothing selected, so the primary is Next" wide><Row>{pair({ phase: "select" })}</Row></View>
        <View name="setup-plugins-selected" label="Some selected · all selected — Install and Skip" wide>
          <Row><First step="plugins" plugins={{ phase: "select", selected: CHOSEN }} /><First step="plugins" plugins={{ phase: "select", selected: HUB_PLUGINS.map((p) => p.id) }} /></Row>
        </View>
        <View name="setup-plugins-list-whole" label="The whole list — two rows made for another Tasty version, long text" wide><Row>{tall({ phase: "select", selected: CHOSEN })}</Row></View>
        <View name="setup-plugins-unreachable" label="Tasty Hub can't be reached — Try again, or Next without plugins" wide><Row>{pair({ phase: "unreachable" })}</Row></View>
        <View name="setup-plugins-empty" label="Tasty Hub has no plugins · no hub address in the settings file" wide>
          <Row><First step="plugins" plugins={{ phase: "empty" }} /><First step="plugins" plugins={{ phase: "noHub" }} /></Row>
        </View>
        <View name="setup-plugins-version-warning" label="Install pressed with plugins made for another Tasty version selected — asked once for all" wide>
          <Row>{pair({ phase: "versionWarn", selected: MIXED })}</Row>
        </View>
        <View name="setup-plugins-downloading" label="Downloading the third of four · the second did not match its hash" wide>
          <Row>{pair({ phase: "downloading", rows: pluginRows({ [CLAUDE]: "downloaded", [CODEX]: "mismatch", [EXPLORER]: "downloading", [MARKDOWN]: "pending" }) })}</Row>
        </View>
        <View name="setup-plugins-waiting" label="All downloaded — waiting for the one system prompt · then installing" wide>
          <Row><First step="plugins" plugins={{ phase: "waiting", rows: pluginRows(all("downloaded")) }} /><First step="plugins" plugins={{ phase: "installing", rows: pluginRows(all("downloaded")) }} /></Row>
        </View>
        <View name="setup-plugins-installed" label="Installed — they start when setup finishes" wide><Row>{tall({ phase: "installed", rows: pluginRows(all("installed")) })}</Row></View>
        <View name="setup-plugins-partial" label="Some did not go through — how many, each reason, Try again and Next" wide><Row>{pair({ phase: "partial", rows: PARTIAL() })}</Row></View>
        <View name="setup-plugins-none-downloaded" label="None downloaded — no system prompt, nothing installed" wide>
          <Row>{pair({ phase: "noneDownloaded", rows: pluginRows(all(unreachable())) })}</Row>
        </View>
        <View name="setup-plugins-results" label="The system prompt canceled · failed · no way to confirm — nothing installed" wide>
          <Row>
            <Tall frame="mocha" step="plugins" plugins={{ phase: "canceled", selected: CHOSEN }} />
            <Tall frame="latte" step="plugins" plugins={{ phase: "failed", selected: CHOSEN, reason: "polkit agent exited with status 127" }} />
            <Tall frame="mocha" step="plugins" plugins={{ phase: "unavailable", selected: CHOSEN, reason: "no authentication agent is running" }} />
          </Row>
        </View>
        <View name="setup-plugins-reopen" label="Reopened — plugins installed before have no checkbox" wide>
          <Row><Again step="plugins" plugins={{ phase: "select", rows: REOPEN_ROWS }} /></Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["closed", "setup.plugins_intro then setup.plugins_get_all_note in muted captions · secondary sm buttons plugins_show (search) and plugins_get_all (download), wrap with setup-gap 8 · getAll false hides the note and download button together · footer Next"],
          ["get all", "source release hides setup.plugins_sub · download missing official plugins from the latest GitHub release without a Hub hash check · no Certified tag · source hub is the default"],
          ["get all, not reached", "CenterState natural error · hub.plugins.load_failed with setup.plugins_release_unreachable, setup.plugins_release_timeout or setup.plugins_release_server · Try again · setup.install_later below · footer Next"],
          ["get all, nothing to get", "nothingToGet · CenterState natural with plug glyph and setup.plugins_release_nothing · secondary sm plugins_show with search glyph · no install_later · footer Next"],
          ["loading · empty · not reached", "CenterState natural in the list's place · hub.plugins.loading for both sources · Hub errors offer Try again · Hub empty and error states show setup.install_later below · Next enabled in all three"],
          ["no hub address", "setup.install_later alone, no buttons, no sub"],
          ["header", "Checkbox All official plugins: checked, mixed or clear · n selected, caption muted, right · gone while a run goes on and after it"],
          ["row", "slot 16: Checkbox · Spinner (downloading) · check glyph (downloaded, installed) · alertCircle accent-danger (did not go through) · name body text-primary · version mono caption muted · Tag right: Certified or Installed (success) · description caption muted · 1px rule under each"],
          ["row, id only", "idOnly · ID in mono body text-primary, text-secondary on failure · version in muted mono caption · no description, tag or version warning · checked disabled checkbox while pending, Spinner while downloading, alertCircle and reason on failure · name and description appear once downloaded"],
          ["selection", "nothing to begin with, as taking everything is its own button and checkbox · Install (primary, lock) and Skip (ghost) show with the first selected row, NeedsConfirm under the list · no search and no pages, the step scrolls"],
          ["another Tasty version", "StatusLine warning small under the description, hub.plugins.version_warn_body · the row stays selectable"],
          ["version warning", "Install with such a row selected: the Plugins window's warning in the pinned strip, without its tinted box · setup.plugins_version_warn with the names · Cancel (first focus, Esc) goes back to the list · Install anyway goes on with all of the selection · everything else disabled"],
          ["downloading", "pinned strip: Spinner + setup.plugins_downloading, the plugin's number and the total · a plugin whose turn is to come keeps its checked, disabled checkbox"],
          ["did not go through", "name or ID text-secondary · reason in caption accent-danger-raised · plugin_excluded_mismatch for a Hub hash mismatch, otherwise plugin_download_failed with the Hub or GitHub reason · both use hub.plugins.reason_write for a save failure · excluded from the system prompt"],
          ["waiting · installing", "AuthStatus in the pinned strip: under the scrolling content, above the footer, pad setup-gap × setup-pad, rule above · one prompt for every downloaded plugin · all controls disabled, no in-app cancel"],
          ["installed", "rows turn Installed · setup.plugins_installed_note (success) · Next · rows that were not chosen have an empty slot"],
          ["partial", "pinned StatusLine warning setup.plugins_partial, both numbers counting only what was chosen this time, not plugins installed before · footer Try again (secondary, lock), only for the ones that did not go through, and Next (primary)"],
          ["none downloaded", "the system is not asked · pinned StatusLine danger plugin_auth.nothing_installed · the same footer"],
          ["prompt refused", "canceled (info) · failed (danger, OS reason) · unavailable (warning, reason) — each + nothing_installed under the list · rows editable again · footer Skip and Try again (primary, lock), which asks again · after Skip, Finish names every chosen plugin that was waiting for the prompt with this reason"],
          ["reopened", "plugins installed before show Installed and no checkbox; only the rest are selectable · updating them is the Plugins window's work"],
          ["keys", "Enter is the footer's primary, as on every step · on the buttons of the step it presses the focused one"],
        ]}
        tokens={[
          { tok: "--tasty-accent-danger", use: "did not go through, glyph", color: "var(--tasty-accent-danger)" },
          { tok: "--tasty-accent-danger-raised", use: "did not go through, reason", color: "var(--tasty-accent-danger-raised)" },
          { tok: "--tasty-accent-warning-raised", use: "another Tasty version · partial", color: "var(--tasty-accent-warning-raised)" },
          { tok: "--tasty-accent-success-raised", use: "downloaded · installed", color: "var(--tasty-accent-success-raised)" },
          { tok: "--tasty-text-muted", use: "needs_confirm · waiting_note", color: "var(--tasty-text-muted)" },
        ]} />
      <Dont><b>Don't</b> connect when the step opens, ask the system once per plugin or before every download has ended, draw a password field for the prompt, or block Next when a service is unreachable. Don't report a GitHub failure as a Tasty Hub error.</Dont>
    </Spec>
  );
}

function ReviewSpec() {
  return (
    <Spec id="setup-wizard-plugin-review" title="Step 6 — each installed plugin's settings"
      when={<>After the install, the step shows one page per installed plugin that declares settings, in install order, before setup finishes. The items are the plugin's declared items drawn as on its Settings page, so flags the plugin does not add by default stay off until switched on here or later. A value outside the declared rule gets the Settings window's message as it is typed. The counter counts these pages; Next moves to the next plugin, then to the last step.</>}>
      <Views>
        <View name="setup-review" label="Claude Code settings — page 1 of 2" wide>
          <Row><First step="plugins" review={{ name: "Claude Code", index: 1, total: 2 }} /></Row>
        </View>
        <View name="setup-review-invalid" label="A value outside the declared range — the Settings message" wide>
          <Row><First step="plugins" review={{ name: "Claude Code", index: 1, total: 2, invalid: true }} /></Row>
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
  const pair = (s) => tallPair({ step: "finish", finish: { summary: { ...SUMMARY, ...s } } });
  // The chosen plugins as notInstalled: kind for all of them, or own[id] for the ones with another.
  const chosen = (kind, own = {}) => HUB_PLUGINS.filter((p) => CHOSEN.includes(p.id)).map((p) => ({ name: p.name, ...(own[p.id] || kind) }));
  return (
    <Spec id="setup-wizard-finish" title="Step 7 — summary, save and a failed save"
      when={<>The last step summarizes the choices made during setup. Plugins shows how many of the chosen plugins were installed and how many were left out. For each chosen plugin left out, the summary gives its name or ID and the reason from the download or system prompt. If any were left out or none were installed, a line explains where to install them later. <b>Start Tasty</b> (first run) or <b>Finish</b> (reopened) saves the settings once; while saving every button is disabled and the note slot says so. If the save fails the wizard stays on this step with the reason in the note slot and the buttons enabled again, on the first run and reopened alike: the window stays open, <b>Start Tasty</b> or <b>Finish</b> tries again, and <b>Quit</b> or <b>Cancel</b> leaves without saving.</>}>
      <Views>
        <View name="setup-finish-first-run" label="First run — Start Tasty" wide><Row><First step="finish" /></Row></View>
        <View name="setup-finish-not-installed" label="First run — two did not go through in step 6: their names and reasons under the counts" wide>
          <Row><First step="finish" finish={{ summary: { ...SUMMARY, installed: 2, notInstalled: [{ name: "Codex", kind: "mismatch" }, { name: "Explorer", ...unreachable() }] } }} /></Row>
        </View>
        <View name="setup-finish-get-all-failed" label="GitHub download timed out — plugin ID and reason under the counts" wide>
          <Row>{pair({ installed: 3, notInstalled: [{ name: CODEX, idOnly: true, kind: "failed", reason: releaseReason("timeout") }] })}</Row>
        </View>
        <View name="setup-finish-prompt-failed" label="First run — the system prompt failed, then Skip: every chosen plugin with that reason" wide>
          <Row>{pair({ installed: 0, notInstalled: chosen({ kind: "authFailed", reason: "polkit agent exited with status 127" }) })}</Row>
        </View>
        <View name="setup-finish-prompt-canceled" label="First run — one did not match its hash, the system prompt for the rest was canceled, then Skip" wide>
          <Row>{pair({ installed: 0, notInstalled: chosen({ kind: "canceled" }, { [CODEX]: { kind: "mismatch" } }) })}</Row>
        </View>
        <View name="setup-finish-no-plugins" label="First run — the plugin step passed without plugins" wide>
          <Row><First step="finish" finish={{ summary: { ...SUMMARY, installed: 0 } }} /></Row>
        </View>
        <View name="setup-finish-reopen" label="Reopened — Finish" wide>
          <Row><Again step="finish" finish={{ summary: { language: "English", appearance: "Light · D2Coding · 13 pt", keybindings: "macOS", shell: "/bin/zsh", cli: "not", installed: 6, notInstalled: [] } }} /></Row>
        </View>
        <View name="setup-finish-saving" label="Saving" wide><Row><First step="finish" finish={{ phase: "saving" }} /></Row></View>
        <View name="setup-finish-failed" label="The save failed — stays here, the reason in the note slot" wide><Row><First step="finish" finish={{ phase: "failed" }} /></Row></View>
        <View name="setup-finish-reopen-failed" label="Reopened — the save failed: the same place and words, Finish tries again, Cancel leaves" wide>
          <Row>{inThemes((t) => <Again step="finish" windowTheme={t} finish={{ phase: "failed" }} />)}</Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["summary row", "step label body text-muted, 120 column · value body text-primary · shell path mono · 1px rule under each"],
          ["plugins row", "setup.summary_installed · setup.summary_not_installed (only when any did not go through) · setup.install_later caption muted under them when none was installed or any did not go through · then one line for each that did not: alertCircle 14 accent-danger, name or mono ID in caption text-secondary, its step 6 reason caption accent-danger-raised under it: mismatch setup.plugin_excluded_mismatch · failed setup.plugin_download_failed · canceled plugin_auth.canceled · authFailed plugin_auth.failed · unavailable plugin_auth.unavailable, the last two with the system's reason · plugins that were not chosen are not counted"],
          ["saving", "Spinner 14 + setup.saving in the note slot, caption muted · every button disabled"],
          ["failed", "StatusLine danger setup.save_failed with the reason in the note slot · {} = why the settings file could not be saved, the reason the Settings window showed · the window stays open and on this step, buttons back to rest · the primary saves again · Quit or Cancel, closing the window, and Esc when reopened leave without saving"],
        ]} />
    </Spec>
  );
}

function EntrySpec() {
  return (
    <Spec id="setup-wizard-reopen" title="Reopen — Tools menu"
      when={<>Setup can be reopened at any time from the <b>Tools</b> menu (<b>Setup…</b>, with the other built-in entries that open a window). That is the only way back: Settings › General has no row for it.</>}>
      <Views>
        <View name="setup-entry" label="Tools menu row" wide>
          <ThemePair render={() => (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
              <div style={{ width: "var(--tasty-size-200)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", padding: "var(--tasty-space-xs) 0", boxShadow: "var(--tasty-shadow-popover)" }}>
                <MenuItem label="Presets" />
                <MenuItem label={st("tools_menu_item", "en")} active />
                <MenuItem label="Tutorial…" />
              </div>
            </div>
          )} />
        </View>
      </Views>
      <Meta specs={[["Tools menu", "built-in entry setup.tools_menu_item after Presets, before Tutorial… · ends in the ellipsis, it opens a window"], ["opens", "the wizard's window over the main window, at step 1 with the saved values"]]} />
    </Spec>
  );
}

function LanguagesSpec() {
  return (
    <Spec id="setup-wizard-languages" title="ko, ja, zh-Hans — the longest steps"
      when={<>The rail, command line, plugin step and failed save in the other three languages. The plugin frames show the two download options, a Hub selection, a version warning, the system prompt, partial installs from each source and a GitHub release with nothing new to download.</>}>
      <Views>
        {OTHER_LANGS.map((lang) => (
          <View key={lang} name={"setup-languages-" + lang} label={lang} wide>
            <Row>
              <First lang={lang} step="cli" cli={{ state: "linked" }} />
              <First lang={lang} step="cli" cli={{ os: "win", state: "msiOtherFirst" }} />
              <First lang={lang} step="plugins" />
              <First lang={lang} step="plugins" plugins={{ phase: "select", selected: CHOSEN }} />
              <First lang={lang} step="plugins" plugins={{ phase: "versionWarn", selected: [CLAUDE, GIT] }} />
              <First lang={lang} step="plugins" plugins={{ phase: "waiting", rows: pluginRows(all("downloaded")) }} />
              <First lang={lang} step="plugins" plugins={{ phase: "partial", rows: PARTIAL(lang) }} />
              <First lang={lang} step="plugins" plugins={releasePartial(lang)} />
              <First lang={lang} step="plugins" plugins={nothingToGet} />
              <Again lang={lang} step="finish" finish={{ phase: "failed" }} />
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
      <Note>Keys and values are in <code>ui_kits/terminal/overlays/setup_wizard_copy.js</code> (<code>[setup]</code>), <code>hub_plugins_copy.js</code> (<code>[hub.plugins]</code>) and <code>plugin_auth_copy.js</code> (<code>[plugin_auth]</code>). The shell step reuses <code>boot.shell_setup.*</code>, the theme cards <code>settings.appearance.theme.dark / light</code> and the preset samples the Keybindings tab's action labels.</Note>
      <Do><b>Do</b> keep every step's values staged until the last step, and say on the step itself when something written there stays after a cancel.</Do>
    </Section>
  );
}
