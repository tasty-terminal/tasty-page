// Tasty UI kit — the first-run setup wizard (2026-12-10).
// One window of its own, the same on the first run and when reopened (2026-12-30). Its content is the panel, 600 × 440
// (times the UI scale), at a fixed size with nothing around it, on bg-panel. On Linux Tasty draws the title bar above the
// panel (settings_titlebar_linux.jsx with the window's title), so the window is titlebar-height taller; the row does not
// follow the UI scale. With OS decorations the row is not drawn. The title is setup.window_title on every OS.
//   run "first"    opens by itself, without the main window, only when Tasty starts with no settings file. Quit leaves
//                  without saving, and setup opens again on the next start. Start Tasty closes it and opens the main window.
//   run "reopen"   opened over the main window from Tools › Setup…, the only way back. Cancel (or Esc) closes it and
//                  changes no setting. The last button is Finish.
// Closing the window is Quit on the first run and Cancel when reopened.
// Seven steps in a left rail: Language · Appearance · Keybindings · Shell · Command line · Plugins · Finish.
// Settings are saved once, by Finish (Start Tasty on the first run). The command-line link or Path entry (step 5)
// and the plugin install (step 6) happen in their step and stay if the wizard is canceled.
// Step 6 connects on request to Tasty Hub (source "hub") or the latest GitHub release (source "release", 2026-12-31).
// getAll controls the release option. See step 6 for nothingToGet, idOnly and the unreachable, timeout and server reasons.
// Copy: setup_wizard_copy.js (setup.*), hub_plugins_copy.js (hub.plugins.*) and plugin_auth_copy.js (plugin_auth.*). Tokens: --tasty-setup-*.
import React from "react";
import { Button, CenterState, Icon, Input, Select, Checkbox, Switch, Tag, Spinner, Kbd } from "../../../components/index.js";
import { st, stf, reused } from "./setup_wizard_copy.js";
import { AuthStatus, StatusLine, TONE, NeedsConfirm } from "./plugin_auth.jsx";
import { pa, paf } from "./plugin_auth_copy.js";
import { HubThemes, themeRoles } from "./hub_themes.jsx";
import { HUB_PLUGINS, RUNNING_TASTY, VersionWarning, fitsTasty, majorMinor } from "./hub_plugins.jsx";
import { hp } from "./hub_plugins_copy.js";
import { HubProgress } from "./hub_list.jsx";
import { SettingsTitleBarLinux } from "./settings_titlebar_linux.jsx";
import { CAPTURE_QUEUE_COPY } from "./capture_queue_copy.js";

export const SETUP_STEPS = ["language", "appearance", "keybindings", "shell", "cli", "plugins", "finish"];
const RAIL_KEY = { language: "step_language", appearance: "step_appearance", keybindings: "step_keybindings", shell: "step_shell", cli: "step_cli", plugins: "step_plugins", finish: "step_finish" };

const RULE = "var(--tasty-border-width) solid var(--tasty-separator)";
const BODY = { fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)" };
const CAPTION = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" };
const MUTED = { ...CAPTION, color: "var(--tasty-text-muted)", margin: 0 };
const MONO = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", overflowWrap: "anywhere", userSelect: "text" };
const LABEL = { ...CAPTION, color: "var(--tasty-text-secondary)", fontWeight: "var(--tasty-font-weight-semibold)" };
const Col = ({ gap = "var(--tasty-setup-gap)", children, style }) => <div style={{ display: "flex", flexDirection: "column", gap, minWidth: 0, ...style }}>{children}</div>;

// A mono block that shows exactly what a step will write: the link, the rc line, the folder.
function Plan({ children }) {
  return (
    <div style={{ ...MONO, color: "var(--tasty-text-primary)", background: "var(--tasty-surface-raised)", border: "var(--tasty-border-width) solid var(--tasty-border-default)",
      borderRadius: "var(--tasty-radius)", padding: "var(--tasty-space-xs) var(--tasty-space-sm)" }}>{children}</div>
  );
}

// ── Step rail ──────────────────────────────────────────────────────────────
// One 28px row per step. Current: surface-active + selection edge in accent-primary, text-on-active.
// Done: check glyph in accent-success-raised, label text-secondary. Ahead: label text-muted, no glyph.
// The rail is a display: steps move by Back and Next only.
function Rail({ step, lang }) {
  const cur = SETUP_STEPS.indexOf(step);
  return (
    <div style={{ width: "var(--tasty-setup-rail-width)", flex: "none", padding: "var(--tasty-setup-pad) var(--tasty-space-sm)", borderRight: RULE,
      display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      {SETUP_STEPS.map((s, i) => {
        const on = i === cur;
        const done = i < cur;
        return (
          <div key={s} aria-current={on ? "step" : undefined} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", height: "var(--tasty-control-height)",
            padding: "0 var(--tasty-space-sm)", borderRadius: "var(--tasty-radius)", background: on ? "var(--tasty-surface-active)" : "transparent",
            boxShadow: on ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
            <span style={{ display: "inline-flex", flex: "none", width: "var(--tasty-icon-size-sm)", color: "var(--tasty-accent-success-raised)" }}>{done ? <Icon name="check" size="var(--tasty-icon-size-sm)" /> : null}</span>
            <span lang={lang} style={{ ...BODY, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
              color: on ? "var(--tasty-text-on-active)" : done ? "var(--tasty-text-secondary)" : "var(--tasty-text-muted)" }}>{st(RAIL_KEY[s], lang)}</span>
          </div>
        );
      })}
    </div>
  );
}

// ── Footer ─────────────────────────────────────────────────────────────────
// [Quit | Cancel] · note slot · [Back] [Skip | Try again] [Next | Install | Finish | Start Tasty]
// retry: Try again (secondary, lock) beside Next, when some or all of the chosen plugins did not go through.
// busy: every button disabled (OS authentication, installing, saving), the title bar's close too; the window keeps drawing.
function Footer({ run, lang, first, primary, primaryDisabled, skip, retry, busy, note }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-setup-gap)", padding: "var(--tasty-setup-footer-pad-y) var(--tasty-setup-pad)", borderTop: RULE }}>
      <Button variant="ghost" disabled={busy}>{st(run === "first" ? "quit" : "cancel", lang)}</Button>
      <div style={{ flex: 1, minWidth: 0 }}>{note}</div>
      {!first && <Button variant="secondary" disabled={busy}>{st("back", lang)}</Button>}
      {skip && <Button variant="ghost" disabled={busy}>{st("plugins_skip", lang)}</Button>}
      {retry && <Button variant="secondary" disabled={busy} leadingIcon={<Icon name="lock" />}>{st("try_again", lang)}</Button>}
      <Button variant="primary" disabled={busy || primaryDisabled} leadingIcon={primary.lock ? <Icon name="lock" /> : undefined}>{primary.label}</Button>
    </div>
  );
}

// ── Panel ──────────────────────────────────────────────────────────────────
// pinned: a status that must stay in view whatever the content's length (the OS prompt wait and the install that
// follows). It sits under the scrolling content, above the footer, across the content column; the rail runs past it.
export function WizardPanel({ lang = "en", step = "language", title, sub, counter, body, pinned, footer }) {
  return (
    <div lang={lang} style={{ width: "var(--tasty-setup-wizard-width)", height: "var(--tasty-setup-wizard-height)", flex: "none", display: "flex", flexDirection: "column", textAlign: "left", background: "var(--tasty-bg-panel)" }}>
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        <Rail step={step} lang={lang} />
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "var(--tasty-setup-pad)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: "var(--tasty-setup-gap)" }}>
              <span style={{ flex: 1, minWidth: 0, fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{title}</span>
              <span style={{ ...MONO, color: "var(--tasty-text-muted)", flex: "none" }}>{counter}</span>
            </div>
            {sub && <p style={{ ...BODY, margin: 0, color: "var(--tasty-text-muted)", marginTop: "calc(-1 * var(--tasty-space-xs))" }}>{sub}</p>}
            {body}
          </div>
          {pinned && <div style={{ flex: "none", padding: "var(--tasty-setup-gap) var(--tasty-setup-pad)", borderTop: RULE }}>{pinned}</div>}
        </div>
      </div>
      {footer}
    </div>
  );
}

// ── Window ─────────────────────────────────────────────────────────────────
// The wizard's OS window: the title bar Tasty draws on Linux (titleBar), then the panel. The 1px edge and the radius are
// the settings window's and lie outside the panel's 600 × 440. No shadow: it is a window, not a surface floating in one.
// theme: the theme of the whole window, title bar included. It is the one chosen on the Appearance step; on the page
// that checks an installed plugin's settings it is the app's current theme, for the title bar as well.
export function WizardWindow({ lang = "en", theme, titleBar = false, active = true, closeState, closeTooltip = false, busy = false, children }) {
  return (
    <div lang={lang} {...(theme ? { "data-theme": theme } : {})} data-setup-window="" style={{ boxSizing: "content-box", width: "var(--tasty-setup-wizard-width)", flex: "none", display: "flex", flexDirection: "column",
      background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
      {titleBar && <SettingsTitleBarLinux title={st("window_title", lang)} active={active} closeState={closeState} tooltipOpen={closeTooltip} closeDisabled={busy} closeLabel={CAPTURE_QUEUE_COPY["titlebar.close"][lang]} />}
      {children}
    </div>
  );
}

// ── Step 1 · Language ──────────────────────────────────────────────────────
// Each language in its own name (the app's language select labels). Choosing one switches the wizard at once.
const LANGS = [["en", "English"], ["ko", "한국어"], ["ja", "日本語"], ["zh-Hans", "简体中文"]];
function ChoiceRow({ on, children, lang }) {
  return (
    <div role="radio" aria-checked={on} lang={lang} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minHeight: "var(--tasty-control-height)", padding: "0 var(--tasty-space-sm)",
      borderRadius: "var(--tasty-radius)", background: on ? "var(--tasty-surface-active)" : "transparent", boxShadow: on ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
      <span style={{ ...BODY, flex: 1, minWidth: 0, color: on ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)" }}>{children}</span>
      {on && <span style={{ display: "inline-flex", color: "var(--tasty-text-on-active)" }}><Icon name="check" size="var(--tasty-icon-size-sm)" /></span>}
    </div>
  );
}
function LanguageBody({ lang }) {
  return <Col gap="var(--tasty-space-xs)">{LANGS.map(([id, name]) => <ChoiceRow key={id} on={id === lang} lang={id}>{name}</ChoiceRow>)}</Col>;
}

// ── Step 2 · Appearance ────────────────────────────────────────────────────
// Theme: one card per theme, each a sample of that theme: Dark and Light (their own data-theme), then the themes installed
// from Tasty Hub in install order, in the same card, two to a row. The step scrolls, the cards have no scroll of their own.
// Font family Select + size, then a terminal preview in the chosen theme, font and size. Last, under a rule, the Tasty Hub
// area (hub_themes.jsx): it opens downward and moves nothing above it. hub: its props, or null for no area.
// theme: "dark" · "light" · the id of an installed theme.
function ThemeCard({ theme, roles, on, label }) {
  return (
    <div role="radio" aria-checked={on} style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-xs)",
      borderRadius: "var(--tasty-radius)", border: "var(--tasty-border-width) solid " + (on ? "var(--tasty-accent-primary)" : "var(--tasty-border-default)") }}>
      <div data-theme={theme} style={{ ...roles, height: "var(--tasty-size-40)", borderRadius: "var(--tasty-radius-sm)", background: "var(--tasty-bg-app)", display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", padding: "0 var(--tasty-space-sm)" }}>
        <span style={{ width: "var(--tasty-size-24)", height: "var(--tasty-size-16)", borderRadius: "var(--tasty-radius-sm)", background: "var(--tasty-surface-raised)" }} />
        <span style={{ ...MONO, color: "var(--tasty-text-primary)" }}>~ $</span>
      </div>
      <span style={{ ...BODY, display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", color: "var(--tasty-text-secondary)", minWidth: 0 }}>
        {on && <span style={{ display: "inline-flex", flex: "none" }}><Icon name="check" size="var(--tasty-icon-size-sm)" /></span>}
        <span title={roles ? label : undefined} style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span></span>
    </div>
  );
}
function AppearanceBody({ lang, theme = "dark", size = 14, installed = [], hub = {} }) {
  const own = installed.find((t) => t.id === theme);
  const mode = (c) => (c.dark ? "mocha" : "latte");
  return (
    <Col gap="var(--tasty-space-md)">
      <Col gap="var(--tasty-space-xs)"><span style={LABEL}>{st("theme_label", lang)}</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "var(--tasty-setup-gap)" }}>
          <ThemeCard theme="mocha" on={theme === "dark"} label={reused("settings.appearance.theme.dark", lang)} />
          <ThemeCard theme="latte" on={theme === "light"} label={reused("settings.appearance.theme.light", lang)} />
          {installed.map((t) => <ThemeCard key={t.id} theme={mode(t.colors)} roles={themeRoles(t.colors)} on={theme === t.id} label={t.name} />)}
        </div>
      </Col>
      <div style={{ display: "flex", gap: "var(--tasty-setup-gap)", alignItems: "flex-end" }}>
        <Col gap="var(--tasty-space-xs)" style={{ flex: 1 }}><span style={LABEL}>{st("font_label", lang)}</span><Select block options={["D2Coding", "JetBrains Mono", "Menlo"]} defaultValue="D2Coding" /></Col>
        <Col gap="var(--tasty-space-xs)" style={{ width: "var(--tasty-size-88)" }}><span style={LABEL}>{st("size_label", lang)}</span><Input block mono defaultValue={String(size)} addon="pt" /></Col>
      </div>
      <Col gap="var(--tasty-space-xs)"><span style={LABEL}>{st("preview_label", lang)}</span>
        <div data-theme={own ? mode(own.colors) : theme === "dark" ? "mocha" : "latte"} style={{ ...(own ? themeRoles(own.colors) : {}), borderRadius: "var(--tasty-radius)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", background: "var(--tasty-surface-terminal-focused-bg)",
          padding: "var(--tasty-space-sm)", fontFamily: "var(--tasty-font-mono)", fontSize: size, lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-primary)" }}>
          <div>~/project $ tasty list info</div><div style={{ color: "var(--tasty-text-secondary)" }}>window w_01 · 2 workspaces</div>
        </div>
      </Col>
      {hub && <div style={{ borderTop: RULE, paddingTop: "var(--tasty-space-md)" }}><HubThemes {...hub} host="setup" lang={lang} /></div>}
    </Col>
  );
}

// ── Step 3 · Keybindings ───────────────────────────────────────────────────
// One row per preset: name, then three sample shortcuts from that preset. Labels of the samples are the Keybindings
// tab's action labels. The preset matching this OS is selected on the first run. The keys are each preset's own
// definition (new_tab, split_surface_vertical, toggle_settings); macOS shows alt as Command, as its keybinding rows do.
const PRESETS = [
  { id: "tasty", name: "Tasty", keys: ["Alt+T", "Alt+D", "Ctrl+,"] },
  { id: "mac", name: "macOS", keys: ["⌘T", "⌘D", "⌘,"] },
  { id: "windows", name: "Windows", keys: ["Alt+T", "Alt+D", "Ctrl+,"] },
  { id: "linux", name: "Linux", keys: ["Alt+T", "Alt+D", "Ctrl+,"] },
];
const SAMPLE_ACTIONS = ["settings.keybindings.new_tab_label", "settings.keybindings.split_surface_vertical_label", "settings.keybindings.toggle_settings_label"];
function KeybindingsBody({ lang, preset = "linux" }) {
  return (
    <Col gap="var(--tasty-space-xs)">
      {PRESETS.map((p) => {
        const on = p.id === preset;
        return (
          <div key={p.id} role="radio" aria-checked={on} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-sm)", borderRadius: "var(--tasty-radius)",
            background: on ? "var(--tasty-surface-active)" : "transparent", boxShadow: on ? "inset var(--tasty-selection-edge-width) 0 0 var(--tasty-accent-primary)" : "none" }}>
            <span style={{ ...BODY, display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", color: on ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)" }}>{p.name}{on && <Icon name="check" size="var(--tasty-icon-size-sm)" />}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-xs) var(--tasty-space-md)" }}>
              {p.keys.map((k, i) => (
                <span key={k + i} style={{ ...CAPTION, display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", color: on ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)" }}>
                  {reused(SAMPLE_ACTIONS[i], lang)}<Kbd keys={k} ground={on ? "active" : undefined} /></span>
              ))}
            </div>
          </div>
        );
      })}
    </Col>
  );
}

// ── Step 4 · Shell ─────────────────────────────────────────────────────────
// The shell recovery form (path Input, validation line, Windows Git Bash notice) followed by the shell integration
// line. Next is disabled until the path passes, as Use this shell is on the shell recovery screen.
// check: one line per host verdict, the same as the shell recovery screen and the Settings shell check —
//   empty (blank, height kept) · missing (no file, every OS) · notShell (not Git Bash, Windows only) ·
//   directory (a folder, macOS and Linux) · notExecutable (no permission to run, macOS and Linux) · valid.
// found (Windows only): the default-location Git Bash search. It picks the notice, not the verdict, so the notice
//   stays while typing: a path → git_bash_required ending with that path in mono, selectable to copy, separators
//   shown as / (showing it fills nothing) · none → git_bash_missing.
const SHELL_CHECK = {
  empty: null,
  missing: { tone: "danger", key: "check_missing" },
  notShell: { tone: "danger", key: "check_not_shell" },
  directory: { tone: "danger", key: "check_directory" },
  notExecutable: { tone: "danger", key: "check_not_executable" },
  valid: { tone: "success", key: "check_valid", keyWin: "check_valid_git_bash" },
};
const INTEGRATION_KEY = { on: "shell_integration_on", pending: "shell_integration_pending", none: "shell_integration_none" };
// The found path: whole on one line when it fits, broken inside only when longer than the line.
function GitBashNotice({ lang, found }) {
  if (!found) return <span>{reused("boot.shell_setup.git_bash_missing", lang)}</span>;
  const [head, tail = ""] = reused("boot.shell_setup.git_bash_required", lang).split("{}");
  return <span>{head}<span style={{ display: "inline-block", maxWidth: "100%", fontFamily: "var(--tasty-font-mono)", overflowWrap: "anywhere", userSelect: "text" }}>{found.replace(/\\/g, "/")}</span>{tail}</span>;
}
function ShellBody({ lang, os = "unix", check = "valid", value = "/bin/zsh", found = null, integration = { kind: "on", shell: "zsh" } }) {
  const c = SHELL_CHECK[check];
  const win = os === "win";
  return (
    <Col>
      {win && (
        <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-xs)", ...CAPTION, color: "var(--tasty-accent-warning-raised)" }}>
          <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-size-1)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" /></span>
          <GitBashNotice lang={lang} found={found} />
        </div>
      )}
      <Input block mono defaultValue={value} placeholder={win ? "C:/Program Files/Git/bin/bash.exe" : "/bin/zsh"} invalid={c && c.tone === "danger"} />
      <div style={{ minHeight: "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))", ...CAPTION, display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", color: c ? TONE[c.tone].fg : undefined }}>
        {c && <><Icon name={TONE[c.tone].glyph} size="var(--tasty-icon-size-sm)" />{reused("boot.shell_setup." + ((win && c.keyWin) || c.key), lang)}</>}
      </div>
      {check === "valid" && integration && (
        <StatusLine tone={integration.kind === "on" ? "success" : "info"}>{stf(INTEGRATION_KEY[integration.kind], lang, integration.shell)}</StatusLine>
      )}
    </Col>
  );
}

// ── Step 5 · Command line ──────────────────────────────────────────────────
// state (Linux, macOS): ready · unregistered · linked (link made, folder not on PATH) · rcUnobserved · otherFirst ·
//   conflict · broken · failed.  (Windows ZIP): ready · unregistered · pathUnobserved · otherFirst · failed.
//   (Windows MSI): msi, whatever PATH holds — setup registers nothing. (Unknown source): unknown.
// justDone: this step wrote the link, the rc line or the Path entry, so effect_kept follows its success line.
export const CLI_SAMPLE = {
  entry: "/opt/tasty/tasty", link: "~/.local/bin/tasty", dir: "~/.local/bin", rc: "~/.bashrc",
  rcLine: 'export PATH="$HOME/.local/bin:$PATH"', other: "/usr/local/bin/tasty",
  winDir: "C:/Users/me/Apps/tasty", msiDir: "C:/Program Files/tasty/bin", winOther: "C:/Tools/old-tasty/tasty.exe",
};
function CliBody({ lang, os = "unix", state = "unregistered", justDone = false, reason = "Permission denied (os error 13)" }) {
  const s = CLI_SAMPLE;
  const win = os === "win";
  const kept = justDone ? <p style={MUTED}>{st("effect_kept", lang)}</p> : null;
  const checkAgain = <div><Button variant="secondary" size="sm" leadingIcon={<Icon name="refresh" />}>{st("cli_check_again", lang)}</Button></div>;
  switch (state) {
    case "ready":
      return <Col><StatusLine tone="success">{st("cli_ready", lang)}</StatusLine><span style={{ ...MONO, color: "var(--tasty-text-muted)" }}>{win ? s.winDir + "/tasty.exe" : s.link}</span>{kept}</Col>;
    case "unregistered":
      return win
        ? <Col><StatusLine tone="info">{st("cli_not_on_path", lang)}</StatusLine><p style={MUTED}>{st("cli_path_plan", lang)}</p><Plan>{s.winDir}</Plan>
            <div><Button variant="secondary" size="sm">{st("cli_add_to_path", lang)}</Button></div></Col>
        : <Col><StatusLine tone="info">{st("cli_not_on_path", lang)}</StatusLine><p style={MUTED}>{st("cli_link_plan", lang)}</p><Plan>{s.link} → {s.entry}</Plan>
            <div><Button variant="secondary" size="sm" leadingIcon={<Icon name="link" />}>{st("cli_create_link", lang)}</Button></div></Col>;
    case "linked":
      return <Col><StatusLine tone="info">{stf("cli_dir_not_on_path", lang, s.dir)}</StatusLine><p style={MUTED}>{stf("cli_rc_plan", lang, s.rc)}</p><Plan>{s.rcLine}</Plan>
        <div><Button variant="secondary" size="sm">{st("cli_add_line", lang)}</Button></div></Col>;
    case "rcUnobserved":
      return <Col><StatusLine tone="success">{stf("cli_rc_unobserved", lang, s.rc)}</StatusLine>{kept}</Col>;
    case "pathUnobserved":
      return <Col><StatusLine tone="success">{st("cli_path_unobserved", lang)}</StatusLine><span style={{ ...MONO, color: "var(--tasty-text-muted)" }}>{s.winDir}</span>{kept}</Col>;
    case "otherFirst":
      return <Col><StatusLine tone="warning">{st("cli_other_first", lang)}</StatusLine><Plan>{win ? s.winOther : s.other}</Plan><p style={MUTED}>{st("cli_other_first_note", lang)}</p>{checkAgain}</Col>;
    case "conflict":
      return <Col><StatusLine tone="warning">{stf("cli_conflict", lang, s.link)}</StatusLine>{checkAgain}</Col>;
    case "broken":
      return <Col><StatusLine tone="warning">{stf("cli_broken_link", lang, s.link)}</StatusLine>{checkAgain}</Col>;
    case "failed":
      return <Col><StatusLine tone="danger">{stf("cli_failed", lang, reason)}</StatusLine><div><Button variant="secondary" size="sm">{st("try_again", lang)}</Button></div></Col>;
    case "msi":
      return <Col><StatusLine tone="info">{st("cli_not_on_path", lang)}</StatusLine><p style={MUTED}>{st("cli_msi", lang)}</p><Plan>{s.msiDir}</Plan>{checkAgain}</Col>;
    case "msiOtherFirst":
      return <Col><StatusLine tone="warning">{st("cli_other_first", lang)}</StatusLine><Plan>{s.winOther}</Plan><p style={MUTED}>{st("cli_msi", lang)}</p><Plan>{s.msiDir}</Plan>{checkAgain}</Col>;
    case "unknown":
      return <Col><StatusLine tone="info">{st("cli_not_on_path", lang)}</StatusLine><p style={MUTED}>{st("cli_unknown_source", lang)}</p><Plan>{win ? s.winDir : "/home/me/apps/tasty-linux-x64"}</Plan>{checkAgain}</Col>;
    default:
      return null;
  }
}

// ── Step 6 · Plugins ───────────────────────────────────────────────────────
// source "hub" (default) lets the user choose plugins. "release" downloads all missing official plugins from GitHub
// without a selection step or a Hub hash check. Only the Hub flow shows plugins_sub.
// phase:
//   closed      nothing fetched. getAll: false hides the release button and its note. noHub: no hub address, no buttons
//   loading · empty · unreachable   one message in the list's place. Next goes on without plugins in each
//   nothingToGet   no new plugins in the release. Offer the Hub list and keep Next enabled
//   select      the list, nothing selected to begin with
//   versionWarn Install was pressed with a plugin made for another Tasty version selected: asked once for all, pinned
//   downloading each file in turn · waiting · installing: one OS prompt for all of them
//   canceled · failed · unavailable   what the prompt came to: nothing installed
//   installed · partial · noneDownloaded   partial: some did not download or match · noneDownloaded: none did, so the OS was never asked
// Release rows have certified: false. Until a package supplies its name, description and target, idOnly shows the id
// and release version. The list and failed rows take a localized reason from releaseReason (unreachable, timeout,
// server). File save failures use hub.plugins.reason_write for both sources. Only Hub downloads can have a mismatch.
// row.before: installed before this run, so the partial count leaves it out.
// row.kind: certified (selectable) · installed · downloading · downloaded · pending (chosen, its turn to come) ·
//   mismatch (the hash differs from the hub's) · failed (reason: a sentence for the source)
// The Finish summary's notInstalled also takes what the OS prompt came to: canceled · authFailed · unavailable (reason from
// the system). A row of this step never has those kinds: its list stays as it was and AuthStatus under it says so.
export const RELEASE_REASON = {
  unreachable: "plugins_release_unreachable",
  timeout: "plugins_release_timeout",
  server: "plugins_release_server",
};
export const releaseReason = (kind, lang) => st(RELEASE_REASON[kind], lang);
const PLUGIN_ERROR = (p, lang) => {
  switch (p.kind) {
    case "mismatch": return st("plugin_excluded_mismatch", lang);
    case "canceled": return pa("canceled", lang);
    case "authFailed": return paf("failed", lang, p.reason);
    case "unavailable": return paf("unavailable", lang, p.reason);
    default: return stf("plugin_download_failed", lang, p.reason);
  }
};
const isLeftOut = (p) => p.kind === "mismatch" || p.kind === "failed";
function PluginRow({ p, lang, checked, busy, done }) {
  const left = isLeftOut(p);
  const installed = p.kind === "installed";
  const name = p.idOnly ? p.id : p.name;
  const glyph = (name, ink) => <span style={{ display: "inline-flex", color: `var(--tasty-${ink})` }}><Icon name={name} size="var(--tasty-icon-size-md)" /></span>;
  const slot = left ? glyph("alertCircle", "accent-danger")
    : installed || p.kind === "downloaded" ? glyph("check", "accent-success-raised")
    : p.kind === "downloading" ? <Spinner size="var(--tasty-icon-size-md)" label={hp("downloading", lang)} />
    : done ? null
    : <Checkbox checked={checked || p.kind === "pending"} disabled={busy} readOnly aria-label={name} />;
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-setup-gap) 0", borderBottom: RULE }}>
      <span style={{ display: "inline-flex", flex: "none", width: "var(--tasty-icon-size-md)", justifyContent: "center", marginTop: "var(--tasty-size-2)" }}>{slot}</span>
      <Col gap="var(--tasty-size-2)" style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
          <span style={{ ...(p.idOnly ? MONO : {}), ...BODY, minWidth: 0, overflowWrap: "anywhere", color: left ? "var(--tasty-text-secondary)" : "var(--tasty-text-primary)" }}>{name}</span>
          <span style={{ ...MONO, color: "var(--tasty-text-muted)" }}>{p.v}</span>
          <span style={{ flex: 1 }} />
          {!p.idOnly && (installed ? <Tag variant="success">{st("plugin_installed", lang)}</Tag> : !left && p.certified && <Tag variant="success">{st("plugin_certified", lang)}</Tag>)}
        </div>
        {left ? <p style={{ ...CAPTION, margin: 0, color: "var(--tasty-accent-danger-raised)" }}>{PLUGIN_ERROR(p, lang)}</p>
          : !p.idOnly && <p style={MUTED}>{p.desc}</p>}
        {!p.idOnly && !left && !installed && !fitsTasty(p) && <StatusLine tone="warning" small>{hp("version_warn_body", lang, majorMinor(p.target), majorMinor(RUNNING_TASTY))}</StatusLine>}
      </Col>
    </div>
  );
}
// What happens to the whole choice (version warning, downloading, the OS prompt, installing) is drawn in the panel's
// pinned strip (SetupWizard), not after the list.
const PLUGINS_BUSY = ["versionWarn", "downloading", "waiting", "installing"];
const PLUGINS_DONE = ["installed", "partial", "noneDownloaded"];
const PLUGINS_NO_LIST = ["closed", "noHub", "loading", "empty", "unreachable", "nothingToGet"];
function PluginsBody({ lang, phase, rows, selected, reason, source = "hub", getAll }) {
  const showPlugins = <Button variant="secondary" size="sm" leadingIcon={<Icon name="search" />}>{st("plugins_show", lang)}</Button>;
  const later = <p style={{ ...MUTED, textAlign: phase === "noHub" ? undefined : "center" }}>{st("install_later", lang)}</p>;
  switch (phase) {
    case "closed":
      return (
        <Col>
          <p style={MUTED}>{st("plugins_intro", lang)}</p>
          {getAll !== false && <p style={MUTED}>{st("plugins_get_all_note", lang)}</p>}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-setup-gap)" }}>
            {showPlugins}
            {getAll !== false && <Button variant="secondary" size="sm" leadingIcon={<Icon name="download" />}>{st("plugins_get_all", lang)}</Button>}
          </div>
        </Col>
      );
    case "noHub": return later;
    case "loading": return <CenterState natural variant="loading" title={hp("loading", lang)} />;
    case "empty": return <Col><CenterState natural glyph="plug" title={hp("empty_title", lang)} />{later}</Col>;
    case "nothingToGet":
      return <CenterState natural glyph="plug" title={st("plugins_release_nothing", lang)} action={showPlugins} />;
    case "unreachable": {
      const sub = reason || (source === "release" ? releaseReason("unreachable", lang) : hp("reason_unreachable", lang));
      return <Col><CenterState natural variant="error" title={hp("load_failed", lang)} sub={sub} action={<Button variant="secondary" size="sm">{st("try_again", lang)}</Button>} />{later}</Col>;
    }
    default: break;
  }
  const busy = PLUGINS_BUSY.includes(phase);
  const done = PLUGINS_DONE.includes(phase);
  const selectable = rows.filter((p) => p.kind === "certified");
  return (
    <Col gap="var(--tasty-space-sm)">
      {!done && !busy && selectable.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <Checkbox checked={selected.length === selectable.length} mixed={selected.length > 0 && selected.length < selectable.length} readOnly label={<span style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{st("plugins_all_official", lang)}</span>} />
          <span style={{ flex: 1 }} />
          <span style={{ ...CAPTION, color: "var(--tasty-text-muted)" }}>{stf("plugins_selected", lang, String(selected.length))}</span>
        </div>
      )}
      <div style={{ borderTop: RULE }}>{rows.map((p) => <PluginRow key={p.id} p={p} lang={lang} checked={selected.includes(p.id)} busy={busy} done={done} />)}</div>
      {phase === "select" && selected.length > 0 && <NeedsConfirm lang={lang} />}
      {(phase === "canceled" || phase === "failed" || phase === "unavailable") && (
        <AuthStatus lang={lang} phase={phase} result="installed" reason={reason} />
      )}
      {phase === "installed" && <StatusLine tone="success">{st("plugins_installed_note", lang)}</StatusLine>}
    </Col>
  );
}
// The strip above the footer. The results of a run that did not install everything stay there too, so they are in view
// whatever the list's length.
function pluginsPinned(phase, rows, selected, lang) {
  const count = (...kinds) => rows.filter((p) => kinds.includes(p.kind)).length;
  switch (phase) {
    case "versionWarn": {
      const names = rows.filter((p) => selected.includes(p.id) && !fitsTasty(p)).map((p) => p.name).join(", ");
      return <VersionWarning plain lang={lang} body={stf("plugins_version_warn", lang, names)} go={hp("install_anyway", lang)} />;
    }
    case "downloading": {
      const past = count("downloaded", "mismatch", "failed");
      return <HubProgress>{stf("plugins_downloading", lang, String(past + 1), String(past + count("downloading", "pending")))}</HubProgress>;
    }
    case "waiting": case "installing": return <AuthStatus lang={lang} phase={phase} result="installed" />;
    case "partial": return <div role="status"><StatusLine tone="warning">{stf("plugins_partial", lang, String(rows.filter((p) => p.kind === "installed" && !p.before).length), String(count("mismatch", "failed")))}</StatusLine></div>;
    case "noneDownloaded": return <div role="alert"><StatusLine tone="danger">{pa("nothing_installed", lang)}</StatusLine></div>;
    default: return null;
  }
}

// Step 6, after the install: one page per installed plugin that declares settings, in install order. The items are
// the plugin's declared items in the Settings window's plugin page recipe, with the same declared-rule messages.
function ReviewBody({ lang, invalid = false }) {
  const row = { display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-md)", padding: "var(--tasty-setup-gap) 0", borderBottom: RULE };
  return (
    <div style={{ borderTop: RULE }}>
      <div style={row}>
        <Col gap="var(--tasty-size-2)" style={{ flex: 1 }}><span style={{ ...BODY, color: "var(--tasty-text-primary)" }}>Attach --dangerously-skip-permissions</span>
          <p style={MUTED}>Off by default. On: new sessions start without permission prompts.</p></Col>
        <Switch checked={false} readOnly aria-label="Attach --dangerously-skip-permissions" />
      </div>
      <div style={row}>
        <Col gap="var(--tasty-size-2)" style={{ flex: 1 }}><span style={{ ...BODY, color: "var(--tasty-text-primary)" }}>Restart attempts</span>
          {invalid && <p style={{ ...CAPTION, margin: 0, color: "var(--tasty-accent-danger-raised)" }}>Between 0 and 10. Value to save: 10.</p>}</Col>
        <div style={{ width: "var(--tasty-size-88)" }}><Input block mono defaultValue={invalid ? "40" : "3"} invalid={invalid} /></div>
      </div>
    </div>
  );
}

// ── Step 7 · Finish ────────────────────────────────────────────────────────
// phase: rest · saving (every button disabled, Spinner + Saving… in the note slot) · failed (danger line in the note
// slot, Finish enabled again: pressing it tries the save again; the wizard stays on this step and the window stays open,
// on the first run and reopened alike; Quit or Cancel leaves without saving).
// Plugins row: how many were installed, then how many did not go through, each of those by name with its step 6 reason.
// Every plugin chosen in step 6 and not installed when the step is left is one of those: a file left out before the OS
// prompt keeps its download reason (mismatch · failed), and when the prompt was canceled, failed or had no way to confirm
// and Skip was pressed, the rest carry that (canceled · authFailed · unavailable). Plugins that were not chosen are not
// counted. install_later follows when none was installed or some did not go through.
// notInstalled: [{ name, idOnly, kind, reason }]. With idOnly, name holds the release id. kind as in PLUGIN_ERROR,
// reason for failed, authFailed and unavailable.
export const SUMMARY = { language: "English", appearance: "Dark · D2Coding · 14 pt", keybindings: "Linux", shell: "/bin/zsh", cli: "ready", installed: 4, notInstalled: [] };
function FinishBody({ lang, s = SUMMARY }) {
  const left = s.notInstalled || [];
  const rows = [
    ["step_language", s.language], ["step_appearance", s.appearance], ["step_keybindings", s.keybindings],
    ["step_shell", <span style={{ ...MONO, fontSize: "var(--tasty-font-size-body)" }}>{s.shell}</span>],
    ["step_cli", st(s.cli === "ready" ? "summary_cli_ready" : "summary_cli_not_set", lang)],
    ["step_plugins", <>{stf("summary_installed", lang, String(s.installed))}{left.length > 0 && <> · {stf("summary_not_installed", lang, String(left.length))}</>}</>],
  ];
  return (
    <Col gap="0">
      <div style={{ borderTop: RULE }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: "flex", gap: "var(--tasty-space-md)", padding: "var(--tasty-setup-gap) 0", borderBottom: RULE }}>
            <span style={{ ...BODY, width: "var(--tasty-size-120)", flex: "none", color: "var(--tasty-text-muted)" }}>{st(k, lang)}</span>
            <Col gap="var(--tasty-size-2)" style={{ flex: 1 }}>
              <span style={{ ...BODY, color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{v}</span>
              {k === "step_plugins" && (s.installed === 0 || left.length > 0) && <p style={MUTED}>{st("install_later", lang)}</p>}
              {k === "step_plugins" && left.map((x) => (
                <div key={x.name} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-xs)", marginTop: "var(--tasty-size-2)" }}>
                  <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-size-2)", color: "var(--tasty-accent-danger)" }}><Icon name="alertCircle" size="var(--tasty-icon-size-sm)" /></span>
                  <Col gap="0">
                    <span style={{ ...(x.idOnly ? MONO : CAPTION), color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>{x.name}</span>
                    <p style={{ ...CAPTION, margin: 0, color: "var(--tasty-accent-danger-raised)" }}>{PLUGIN_ERROR(x, lang)}</p>
                  </Col>
                </div>
              ))}
            </Col>
          </div>
        ))}
      </div>
    </Col>
  );
}

// ── The wizard ─────────────────────────────────────────────────────────────
// SetupWizard draws the window at one step. run: "first" · "reopen". titleBar, windowActive, closeState, closeTooltip and
// windowTheme are the window's (WizardWindow); closeTooltip holds the close button's tooltip open, none while busy. Each step's state lives in its own prop:
//   shell, cli, plugins ({ phase, source, getAll, rows, selected, reason }), review ({ name, index, total, invalid }), finish ({ phase, reason, summary }) ·
//   installedThemes (the cards after Dark and Light) · hub (the Tasty Hub area on the Appearance step, null for none)
export function SetupWizard({ run = "first", titleBar = false, windowActive = true, closeState, closeTooltip = false, windowTheme, lang = "en", step = "language", theme, size, preset, shell, cli, plugins = {}, review, finish = {}, installedThemes, hub }) {
  const i = SETUP_STEPS.indexOf(step);
  const counter = `${i + 1} / ${SETUP_STEPS.length}`;
  let title, sub, body, pinned = null, primary = { label: st("next", lang) }, primaryDisabled = false, skip = false, retry = false, busy = false, note = null;
  const inWindow = (panel) => <WizardWindow lang={lang} theme={windowTheme} titleBar={titleBar} active={windowActive} closeState={closeState} closeTooltip={closeTooltip} busy={busy}>{panel}</WizardWindow>;
  switch (step) {
    case "language": title = st("language_title", lang); sub = st("language_sub", lang); body = <LanguageBody lang={lang} />; break;
    case "appearance": title = st("appearance_title", lang); sub = st("appearance_sub", lang); body = <AppearanceBody lang={lang} theme={theme} size={size} installed={installedThemes} hub={hub} />; break;
    case "keybindings": title = st("keybindings_title", lang); sub = st("keybindings_sub", lang); body = <KeybindingsBody lang={lang} preset={preset} />; break;
    case "shell": {
      const sh = shell || {};
      title = reused("boot.shell_setup.title", lang); sub = reused("boot.shell_setup.subtitle", lang);
      body = <ShellBody lang={lang} {...sh} />; primaryDisabled = sh.check && sh.check !== "valid"; break;
    }
    case "cli": title = st("cli_title", lang); sub = st("cli_sub", lang); body = <CliBody lang={lang} {...(cli || {})} />; break;
    case "plugins": {
      if (review) {
        title = stf("review_title", lang, review.name); sub = st("review_sub", lang); body = <ReviewBody lang={lang} invalid={review.invalid} />;
        return inWindow(<WizardPanel lang={lang} step={step} title={title} sub={sub} counter={`${review.index} / ${review.total}`} body={body}
          footer={<Footer run={run} lang={lang} primary={primary} note={note} />} />);
      }
      const ph = plugins.phase || "closed";
      const rows = (plugins.rows || HUB_PLUGINS).map((p) => ({ kind: "certified", ...p }));
      const selected = plugins.selected || [];
      title = st("plugins_title", lang); sub = ph === "noHub" || plugins.source === "release" ? null : st("plugins_sub", lang);
      body = <PluginsBody lang={lang} phase={ph} rows={rows} selected={selected} reason={plugins.reason} source={plugins.source} getAll={plugins.getAll} />;
      pinned = pluginsPinned(ph, rows, selected, lang);
      busy = PLUGINS_BUSY.includes(ph);
      // Next is the primary until something is selected, so the step can always be passed without plugins.
      if (!PLUGINS_NO_LIST.includes(ph) && !PLUGINS_DONE.includes(ph) && (busy || selected.length > 0)) {
        // After canceled, failed or no way to confirm the rows are editable again; the primary asks again.
        const again = ph === "canceled" || ph === "failed" || ph === "unavailable";
        primary = { label: again ? st("try_again", lang) : st("plugins_install", lang), lock: true }; skip = true;
      }
      // Try again takes only the ones that did not go through.
      retry = ph === "partial" || ph === "noneDownloaded";
      break;
    }
    case "finish": {
      title = st("finish_title", lang); sub = st("finish_sub", lang); body = <FinishBody lang={lang} s={finish.summary} />;
      primary = { label: st(run === "first" ? "start" : "finish", lang) };
      if (finish.phase === "saving") { busy = true; note = <span style={{ ...CAPTION, display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", color: "var(--tasty-text-muted)" }}><Spinner size="var(--tasty-icon-size-sm)" label={st("saving", lang)} />{st("saving", lang)}</span>; }
      if (finish.phase === "failed") note = <StatusLine tone="danger">{stf("save_failed", lang, finish.reason || "the settings file changed on disk")}</StatusLine>;
      break;
    }
    default: break;
  }
  return inWindow(<WizardPanel lang={lang} step={step} title={title} sub={sub} counter={counter} body={body} pinned={pinned}
    footer={<Footer run={run} lang={lang} first={i === 0} primary={primary} primaryDisabled={primaryDisabled} skip={skip} retry={retry} busy={busy} note={note} />} />);
}
