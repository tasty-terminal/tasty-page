// Tasty UI kit — the integration setup popup a plugin offers after it is installed (2026-12-17).
// The plugin declares it and paints it itself with the shared setup panel. It is separate from package approval: the
// user opens it from the plugin's Tools menu entry, and nothing opens it at boot or after an update. Window scope,
// centered, covers its scope like the other tool popups. From the top: title and close, the description, then each
// field the plugin passes (a text field with its label, or a checkbox with its help under it), Apply, and the result
// line. Header and Apply stay put; the rest scrolls when the scope is short. Close discards the draft.
// Copy: plugin_setup_copy.js. Tokens: the plugin tool popup family, --tasty-account-*.
import React from "react";
import { Button, IconButton, Icon, Input, Checkbox, Spinner } from "../../../components/index.js";
import { st } from "./plugin_setup_copy.js";

const RULE = "var(--tasty-border-width) solid var(--tasty-separator)";
const BODY = { fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", margin: 0 };
const CAPTION = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", margin: 0 };
const UNDER_BOX = "calc(var(--tasty-checkbox-size) + var(--tasty-space-sm))";

// The result line under Apply. saved: neutral, an info glyph (a saved setting is not a restored session).
// partial: danger ink with alertCircle.
function Result({ kind, text }) {
  const danger = kind !== "saved";
  return (
    <div role={danger ? "alert" : "status"} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-account-gap)" }}>
      <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-banner-glyph-offset)", color: danger ? "var(--tasty-accent-danger-raised)" : "var(--tasty-text-muted)" }}>
        <Icon name={danger ? "alertCircle" : "info"} size="var(--tasty-icon-size-sm)" />
      </span>
      <p style={{ ...BODY, flex: 1, minWidth: 0, color: danger ? "var(--tasty-accent-danger-raised)" : "var(--tasty-text-secondary)" }}>{text}</p>
    </div>
  );
}

// state: "idle" | "applying" | "partial" | "saved"
// shell: the checkbox value (new installs start off). reason: the system's reason for partial, verbatim.
// maxBodyHeight: a short scope, so the middle scrolls.
export function PluginSetupPopup({ lang = "en", state = "idle", shell = false, path = "~/.codex/config.toml", reason = "unmanaged Codex shell integration", maxBodyHeight, focused = null }) {
  const applying = state === "applying";
  const showApply = state !== "saved";
  return (
    <div lang={lang} role="dialog" aria-label={st("title", lang)} style={{
      width: "var(--tasty-account-popup-width)", maxWidth: "100%", background: "var(--tasty-bg-panel)", color: "var(--tasty-text-primary)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden",
      boxShadow: "var(--tasty-shadow-modal)", textAlign: "left", display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-account-gap)", padding: "var(--tasty-account-header-pad-y) var(--tasty-account-pad-x)", borderBottom: RULE }}>
        <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{st("title", lang)}</span>
        <IconButton size="sm" aria-label={st("close", lang)} title={st("close", lang)}><Icon name="close" /></IconButton>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", padding: "var(--tasty-account-header-pad-y) var(--tasty-account-pad-x)", maxHeight: maxBodyHeight, overflowY: maxBodyHeight ? "auto" : undefined }}>
        <p style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{st("description", lang)}</p>
        <label style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          <span style={{ ...CAPTION, color: "var(--tasty-text-secondary)" }}>{st("file", lang)}</span>
          <Input mono block readOnly={applying} focused={focused === "file"} defaultValue={path} />
        </label>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          <Checkbox label={st("shell", lang)} checked={shell} disabled={applying} readOnly />
          <p style={{ ...CAPTION, color: "var(--tasty-text-muted)", paddingLeft: UNDER_BOX }}>{st("help", lang)}</p>
        </div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-account-gap)", padding: "var(--tasty-account-footer-pad-y) var(--tasty-account-pad-x)", borderTop: RULE }}>
        {showApply && (
          <Button variant="primary" size="sm" disabled={applying} aria-busy={applying || undefined}
            leadingIcon={applying ? <Spinner size="var(--tasty-icon-size-sm)" /> : undefined}>{st("apply", lang)}</Button>
        )}
        {state === "partial" && <Result kind="partial" text={st("partial", lang, reason)} />}
        {state === "saved" && <Result kind="saved" text={st("written", lang)} />}
      </div>
    </div>
  );
}
