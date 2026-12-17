// Tasty UI kit — the first-run setup wizard (2026-12-10).
// One panel, drawn in two hosts:
//   host "boot"    the boot surface of the first run, the same window and fill as the shell setup screen and the
//                  boot error screen (bg-app, no chrome, no card, no shadow). It opens by itself only when Tasty
//                  starts with no settings file. Quit leaves without saving; setup opens again on the next start.
//   host "window"  reopened from Tools › Setup… or Settings › General › Run setup again: a Window scope modal,
//                  centered over the shared Scrim (ReopenWindow), bg-panel, border-frame, shadow-modal. Cancel
//                  (or Esc) closes it and changes no setting.
// Seven steps in a left rail: Language · Appearance · Keybindings · Shell · Command line · Plugins · Finish.
// Settings are saved once, by Finish (Start Tasty on the first run). The command-line link or Path entry (step 5)
// and the plugin install (step 6) happen in their step and stay if the wizard is canceled.
// Copy: setup_wizard_copy.js (setup.*) and plugin_auth_copy.js (plugin_auth.*). Tokens: --tasty-setup-*.
import React from "react";
import { Button, Icon, Input, Select, Checkbox, Switch, Tag, Spinner, Kbd } from "../../../components/index.js";
import { st, stf, reused } from "./setup_wizard_copy.js";
import { AuthStatus, StatusLine, TONE, NeedsConfirm } from "./plugin_auth.jsx";
import { HubThemes, themeRoles } from "./hub_themes.jsx";
import { Scrim } from "./shared.jsx";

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
// [Quit | Cancel] · note slot · [Back] [Skip] [Next | Install | Finish | Start Tasty]
// busy: every button disabled (OS authentication, installing, saving); the window keeps drawing.
function Footer({ host, lang, first, primary, primaryDisabled, skip, busy, note }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-setup-gap)", padding: "var(--tasty-setup-footer-pad-y) var(--tasty-setup-pad)", borderTop: RULE }}>
      <Button variant="ghost" disabled={busy}>{st(host === "boot" ? "quit" : "cancel", lang)}</Button>
      <div style={{ flex: 1, minWidth: 0 }}>{note}</div>
      {!first && <Button variant="secondary" disabled={busy}>{st("back", lang)}</Button>}
      {skip && <Button variant="ghost" disabled={busy}>{st("plugins_skip", lang)}</Button>}
      <Button variant="primary" disabled={busy || primaryDisabled} leadingIcon={primary.lock ? <Icon name="lock" /> : undefined}>{primary.label}</Button>
    </div>
  );
}

// ── Panel ──────────────────────────────────────────────────────────────────
// pinned: a status that must stay in view whatever the content's length (the OS prompt wait and the install that
// follows). It sits under the scrolling content, above the footer, across the content column; the rail runs past it.
export function WizardPanel({ host = "boot", lang = "en", step = "language", title, sub, counter, body, pinned, footer }) {
  const shell = host === "window"
    ? { background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }
    : { background: "var(--tasty-bg-app)" };
  return (
    <div lang={lang} style={{ width: "var(--tasty-setup-wizard-width)", height: "var(--tasty-setup-wizard-height)", flex: "none", display: "flex", flexDirection: "column", textAlign: "left", ...shell }}>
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
// row.kind: certified · uncertified (selectable, checked by default) · mismatch · reserved (left out, no checkbox,
// reason in danger) · installed (installed before or just now: no checkbox, Installed tag).
export const BUNDLED = [
  { id: "com.tasty.claude", name: "Claude Code", v: "0.15.0", desc: "Runs Claude Code sessions in Tasty surfaces.", kind: "certified" },
  { id: "com.tasty.codex", name: "Codex", v: "0.15.0", desc: "Runs Codex sessions in Tasty surfaces.", kind: "certified" },
  { id: "com.tasty.explorer", name: "Explorer", v: "0.15.0", desc: "File manager surface.", kind: "certified" },
  { id: "com.tasty.markdown", name: "Markdown viewer", v: "0.15.0", desc: "Markdown surface.", kind: "certified" },
  { id: "com.tasty.git-viewer", name: "Git viewer", v: "0.15.0", desc: "Worktrees and diffs.", kind: "uncertified" },
  { id: "com.tasty.clipboard", name: "Clipboard viewer", v: "0.15.0", desc: "Clipboard history.", kind: "mismatch" },
];
function PluginRow({ p, lang, checked = true, busy }) {
  const left = p.kind === "mismatch" || p.kind === "reserved";
  const installed = p.kind === "installed";
  const slot = left
    ? <span style={{ display: "inline-flex", color: "var(--tasty-accent-danger-raised)" }}><Icon name="alertCircle" size="var(--tasty-icon-size-md)" /></span>
    : installed ? <span style={{ display: "inline-flex", color: "var(--tasty-accent-success-raised)" }}><Icon name="check" size="var(--tasty-icon-size-md)" /></span>
    : <Checkbox checked={checked} disabled={busy} readOnly aria-label={p.name} />;
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", padding: "var(--tasty-setup-gap) 0", borderBottom: RULE }}>
      <span style={{ display: "inline-flex", flex: "none", width: "var(--tasty-icon-size-md)", justifyContent: "center", marginTop: "var(--tasty-size-2)" }}>{slot}</span>
      <Col gap="var(--tasty-size-2)" style={{ flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
          <span style={{ ...BODY, color: left ? "var(--tasty-text-secondary)" : "var(--tasty-text-primary)" }}>{p.name}</span>
          <span style={{ ...MONO, color: "var(--tasty-text-muted)" }}>{p.v}</span>
          <span style={{ flex: 1 }} />
          {p.kind === "certified" && <Tag variant="success">{st("plugin_certified", lang)}</Tag>}
          {p.kind === "uncertified" && <Tag variant="warning">{st("plugin_uncertified", lang)}</Tag>}
          {installed && <Tag variant="success">{st("plugin_installed", lang)}</Tag>}
        </div>
        {left
          ? <p style={{ ...CAPTION, margin: 0, color: "var(--tasty-accent-danger-raised)" }}>{st(p.kind === "mismatch" ? "plugin_excluded_mismatch" : "plugin_excluded_reserved", lang)}</p>
          : <p style={MUTED}>{p.desc}</p>}
        {p.kind === "uncertified" && <p style={MUTED}>{st("plugin_uncertified_note", lang)}</p>}
      </Col>
    </div>
  );
}
// phase: select · waiting · installing · canceled · failed · unavailable · installed · nothing
// waiting and installing are drawn in the panel's pinned strip (SetupWizard), not after the list.
function PluginsBody({ lang, phase = "select", rows = BUNDLED, unchecked = [], reason }) {
  const busy = phase === "waiting" || phase === "installing";
  const shown = phase === "installed" ? rows.map((p) => (p.kind === "certified" || p.kind === "uncertified") && !unchecked.includes(p.id) ? { ...p, kind: "installed" } : p) : rows;
  const selectable = rows.filter((p) => p.kind === "certified" || p.kind === "uncertified");
  const selected = selectable.filter((p) => !unchecked.includes(p.id)).length;
  return (
    <Col gap="var(--tasty-space-sm)">
      {phase !== "installed" && selectable.length > 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <Checkbox checked={selected === selectable.length} disabled={busy} readOnly label={<span style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{st("plugins_select_all", lang)}</span>} />
          <span style={{ flex: 1 }} />
          <span style={{ ...CAPTION, color: "var(--tasty-text-muted)" }}>{stf("plugins_selected", lang, String(selected))}</span>
        </div>
      )}
      <div style={{ borderTop: RULE }}>{shown.map((p) => <PluginRow key={p.id} p={p} lang={lang} checked={!unchecked.includes(p.id)} busy={busy} />)}</div>
      {phase === "select" && selected > 0 && <NeedsConfirm lang={lang} />}
      {(phase === "nothing" || (phase === "select" && selected === 0)) && <p style={MUTED}>{st("plugins_nothing", lang)}</p>}
      {(phase === "canceled" || phase === "failed" || phase === "unavailable") && (
        <AuthStatus lang={lang} phase={phase} result="installed" reason={reason} />
      )}
      {phase === "installed" && <StatusLine tone="success">{st("plugins_installed_note", lang)}</StatusLine>}
    </Col>
  );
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
// slot, Finish enabled again: pressing it tries the save again; the wizard stays on this step).
// Plugins row: installed and skipped (the user cleared or skipped them) are counted; a plugin refused in step 6
// before the OS prompt (files not matching the build certificate, an unofficial com.tasty.* id) is never counted
// and is listed under the counts by name with its step 6 reason. install_later follows the counts while any is skipped.
export const SUMMARY = { language: "English", appearance: "Dark · D2Coding · 14 pt", keybindings: "Linux", shell: "/bin/zsh", cli: "ready", installed: 4, skipped: 2, excluded: [] };
const EXCLUDED_KEY = { mismatch: "plugin_excluded_mismatch", reserved: "plugin_excluded_reserved" };
function FinishBody({ lang, s = SUMMARY }) {
  const excluded = s.excluded || [];
  const rows = [
    ["step_language", s.language], ["step_appearance", s.appearance], ["step_keybindings", s.keybindings],
    ["step_shell", <span style={{ ...MONO, fontSize: "var(--tasty-font-size-body)" }}>{s.shell}</span>],
    ["step_cli", st(s.cli === "ready" ? "summary_cli_ready" : "summary_cli_not_set", lang)],
    ["step_plugins", <>{stf("summary_installed", lang, String(s.installed))}{s.skipped > 0 && <> · {stf("summary_skipped", lang, String(s.skipped))}</>}</>],
  ];
  return (
    <Col gap="0">
      <div style={{ borderTop: RULE }}>
        {rows.map(([k, v]) => (
          <div key={k} style={{ display: "flex", gap: "var(--tasty-space-md)", padding: "var(--tasty-setup-gap) 0", borderBottom: RULE }}>
            <span style={{ ...BODY, width: "var(--tasty-size-120)", flex: "none", color: "var(--tasty-text-muted)" }}>{st(k, lang)}</span>
            <Col gap="var(--tasty-size-2)" style={{ flex: 1 }}>
              <span style={{ ...BODY, color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{v}</span>
              {k === "step_plugins" && s.skipped > 0 && <p style={MUTED}>{st("install_later", lang)}</p>}
              {k === "step_plugins" && excluded.map((x) => (
                <div key={x.name} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-xs)", marginTop: "var(--tasty-size-2)" }}>
                  <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-size-2)", color: "var(--tasty-accent-danger-raised)" }}><Icon name="alertCircle" size="var(--tasty-icon-size-sm)" /></span>
                  <Col gap="0">
                    <span style={{ ...CAPTION, color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>{x.name}</span>
                    <p style={{ ...CAPTION, margin: 0, color: "var(--tasty-accent-danger-raised)" }}>{st(EXCLUDED_KEY[x.kind], lang)}</p>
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
// SetupWizard draws one step in one host. Each step's state lives in its own prop:
//   shell, cli, plugins ({ phase, rows, unchecked, reason }), review ({ name, index, total, invalid }), finish ({ phase, reason, summary }) ·
//   installedThemes (the cards after Dark and Light) · hub (the Tasty Hub area on the Appearance step, null for none)
export function SetupWizard({ host = "boot", lang = "en", step = "language", theme, size, preset, shell, cli, plugins = {}, review, finish = {}, installedThemes, hub }) {
  const i = SETUP_STEPS.indexOf(step);
  const counter = `${i + 1} / ${SETUP_STEPS.length}`;
  const reopenNote = host === "window" ? <p style={MUTED}>{st("note_reopen", lang)}</p> : null;
  let title, sub, body, pinned = null, primary = { label: st("next", lang) }, primaryDisabled = false, skip = false, busy = false, note = reopenNote;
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
        return <WizardPanel host={host} lang={lang} step={step} title={title} sub={sub} counter={`${review.index} / ${review.total}`} body={body}
          footer={<Footer host={host} lang={lang} primary={primary} note={note} />} />;
      }
      const ph = plugins.phase || "select";
      const rows = plugins.rows || BUNDLED;
      const unchecked = plugins.unchecked || [];
      const selected = rows.filter((p) => (p.kind === "certified" || p.kind === "uncertified") && !unchecked.includes(p.id)).length;
      title = st("plugins_title", lang); sub = st("plugins_sub", lang);
      body = <PluginsBody lang={lang} phase={ph} rows={rows} unchecked={unchecked} reason={plugins.reason} />;
      busy = ph === "waiting" || ph === "installing";
      if (busy) pinned = <AuthStatus lang={lang} phase={ph} result="installed" />;
      if ((ph === "select" || busy) && selected > 0) { primary = { label: st("plugins_install", lang), lock: true }; skip = true; }
      // After canceled, failed or no way to confirm the rows are editable again; the primary asks again.
      if ((ph === "canceled" || ph === "failed" || ph === "unavailable") && selected > 0) { primary = { label: st("try_again", lang), lock: true }; skip = true; }
      break;
    }
    case "finish": {
      title = st("finish_title", lang); sub = st("finish_sub", lang); body = <FinishBody lang={lang} s={finish.summary} />;
      primary = { label: st(host === "boot" ? "start" : "finish", lang) };
      if (finish.phase === "saving") { busy = true; note = <span style={{ ...CAPTION, display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", color: "var(--tasty-text-muted)" }}><Spinner size="var(--tasty-icon-size-sm)" label={st("saving", lang)} />{st("saving", lang)}</span>; }
      if (finish.phase === "failed") note = <StatusLine tone="danger">{stf("save_failed", lang, finish.reason || "the settings file changed on disk")}</StatusLine>;
      break;
    }
    default: break;
  }
  return <WizardPanel host={host} lang={lang} step={step} title={title} sub={sub} counter={counter} body={body} pinned={pinned}
    footer={<Footer host={host} lang={lang} first={i === 0} primary={primary} primaryDisabled={primaryDisabled} skip={skip} busy={busy} note={note} />} />;
}

// The reopened host: the app window (bg-app) under the shared Scrim, the panel centered in the scrim's room as the
// Plugins window is. The window is drawn at 800 × 560 by default; the panel keeps its own size.
export function ReopenWindow({ w = 800, h = 560, theme, children }) {
  return (
    <div style={{ display: "inline-block", minWidth: "max-content", border: "var(--tasty-border-width) solid var(--tasty-titlebar-csd-border)", borderRadius: "var(--tasty-titlebar-csd-radius)", overflow: "hidden" }}>
      <div {...(theme ? { "data-theme": theme } : {})} style={{ position: "relative", width: w, height: h, background: "var(--tasty-bg-app)" }}>
        <Scrim>{children}</Scrim>
      </div>
    </div>
  );
}

// The first-run window: the panel centered on the boot surface (bg-app), the window at its minimum 640 × 480 or larger.
export function BootWindow({ w = 640, h = 480, theme, children }) {
  return (
    <div style={{ display: "inline-block", minWidth: "max-content", border: "var(--tasty-border-width) solid var(--tasty-titlebar-csd-border)", borderRadius: "var(--tasty-titlebar-csd-radius)", overflow: "hidden" }}>
      <div {...(theme ? { "data-theme": theme } : {})} style={{ width: w, height: h, background: "var(--tasty-bg-app)", display: "flex", alignItems: "center", justifyContent: "center" }}>{children}</div>
    </div>
  );
}
