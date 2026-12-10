// Tasty UI kit — OS authentication on plugin install, uninstall and re-approval (2026-12-10).
// Tasty draws no password field: the prompt is the OS's own (macOS administrator prompt, Windows UAC, Linux polkit).
// What Tasty draws is where it stands while that prompt is open and what came of it, in one part used by the setup
// wizard's plugin step, the Plugins window's uninstall confirm and the Needs attention recovery actions:
//   before    a lock glyph on the button that asks, and plugin_auth.needs_confirm beside it
//   waiting   Spinner + plugin_auth.waiting, plugin_auth.waiting_note under it. Every control of the screen is
//             disabled until the prompt returns, the window keeps drawing. Tasty has no cancel of its own here:
//             the prompt is answered or canceled in the OS window.
//   working   Spinner + installing / uninstalling / approving, after the OS approved
//   canceled  info line, then the result sentence (nothing installed, removed or changed) and Try again
//   failed    danger line with the OS reason, the result sentence and Try again
//   unavailable warning line with the reason, the result sentence and Try again
// Approved goes straight to the screen's result (installed, removed, approved); an approval the OS gave with no
// prompt (UAC off, root, a passwordless polkit rule) is the same approval and draws nothing else.
// Copy: plugin_auth_copy.js.
import React from "react";
import { Icon, Spinner } from "../../../components/index.js";
import { pa, paf } from "./plugin_auth_copy.js";

const BODY = { fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)" };
const CAPTION = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" };

// A status line: glyph + text in one tone. tone: success · danger · warning · info
export const TONE = {
  success: { glyph: "check", fg: "var(--tasty-accent-success-raised)" },
  danger: { glyph: "alertCircle", fg: "var(--tasty-accent-danger-raised)" },
  warning: { glyph: "alertTriangle", fg: "var(--tasty-accent-warning-raised)" },
  info: { glyph: "info", fg: "var(--tasty-text-secondary)" },
};
export function StatusLine({ tone = "info", children, small }) {
  const t = TONE[tone];
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-xs)", ...(small ? CAPTION : BODY), color: t.fg }}>
      <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-size-2)" }}><Icon name={t.glyph} size="var(--tasty-icon-size-sm)" /></span>
      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{children}</span>
    </div>
  );
}

const WORKING = { installed: "installing", removed: "uninstalling", changed: "approving" };
const NOTHING = { installed: "nothing_installed", removed: "nothing_removed", changed: "nothing_changed" };

// phase: waiting · working · installing · canceled · failed · unavailable
// result: installed · removed · changed — names what did not happen after canceled, failed or unavailable
// retry: the Try again control the host places after a result line
export function AuthStatus({ lang = "en", phase, result = "installed", reason = "", retry = null, small = false }) {
  const spin = (text) => (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)", ...(small ? CAPTION : BODY), color: "var(--tasty-text-secondary)" }}>
      <Spinner size="var(--tasty-icon-size-sm)" label={text} />{text}</span>
  );
  if (phase === "waiting") {
    return (
      <div role="status" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
        {spin(pa("waiting", lang))}
        <span style={{ ...CAPTION, color: "var(--tasty-text-muted)" }}>{pa("waiting_note", lang)}</span>
      </div>
    );
  }
  if (phase === "working" || phase === "installing") return <div role="status">{spin(pa(WORKING[result], lang))}</div>;
  const line = phase === "canceled" ? ["info", pa("canceled", lang)]
    : phase === "failed" ? ["danger", paf("failed", lang, reason)]
    : ["warning", paf("unavailable", lang, reason)];
  return (
    <div role="alert" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
      <StatusLine tone={line[0]} small={small}>{line[1]} {pa(NOTHING[result], lang)}</StatusLine>
      {retry && <div>{retry}</div>}
    </div>
  );
}

// The lock glyph + needs_confirm caption, beside a button that asks the OS.
export function NeedsConfirm({ lang = "en" }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", ...CAPTION, color: "var(--tasty-text-muted)" }}>
      <Icon name="lock" size="var(--tasty-icon-size-sm)" />{pa("needs_confirm", lang)}</span>
  );
}
