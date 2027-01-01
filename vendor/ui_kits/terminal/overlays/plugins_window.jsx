import React from "react";
import { Badge } from "../../../components/core/Badge.jsx";
import { Button } from "../../../components/core/Button.jsx";
import { Icon as DsIcon } from "../../../components/core/Icon.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Kbd } from "../../../components/core/Kbd.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { Spinner } from "../../../components/feedback/Spinner.jsx";
import { Input } from "../../../components/forms/Input.jsx";
import { Switch } from "../../../components/forms/Switch.jsx";
import { ic, Icon } from "../chrome.jsx";
import { Scrim, Spinner as TastyKit_Spinner, endChildEscape } from "./shared.jsx";
import { attnEmpty, installedEmpty } from "./plugins_attention_copy.js";
import { NeedsConfirm } from "./plugin_auth.jsx";
import { HUB_PLUGINS, HubPlugins, JobStatus, PluginVersionWarning, UpdateCheck, useHubPlugins } from "./hub_plugins.jsx";
import { hp } from "./hub_plugins_copy.js";

// Tasty UI kit — Plugins window (lifecycle: install / enable / uninstall).
// Mirrors tasty-terminal/tasty → src/view/plugins.rs + src/view/plugins/ui/{list,add}.rs

const PwSpinner = Spinner || TastyKit_Spinner;


// ── Plugins — installed list + add/install new plugins ──────────────────
// Opened from the sidebar "Plugins" entry. The Settings › Plugins tab is for
// per-plugin *configuration*; this window is for lifecycle: enable / disable
// installed plugins, and add new ones in two ways (2026-12-28). The Tasty Hub tab (hub_plugins.jsx) lists
// certified and uncertified plugins and contacts Tasty Hub only when its button is pressed. The Add plugin tab takes a LOCAL
// FOLDER: a path or a cloned repo, whose tasty-plugin.toml + signature Tasty verifies before it copies the folder
// into ~/.tasty/plugins. Check for updates, under the installed list, asks Tasty Hub when pressed, never by itself.
const PLUGIN_LIST = [
  { id: "git-helper", name: "git-helper", author: "tasty-labs", version: "1.4.2", cat: "Source control",
    installed: true, status: "running", agent: false, installs: "126k", rating: "4.9", builtin: true,
    homepage: "https://github.com/example/tasty-git-helper", kinds: ["git-blame", "git-branches"],
    desc: "Inline git status, blame, and one-key staging inside any terminal surface. Adds a gutter ribbon and a compact branch switcher to the tab strip.",
    cmd: "git-helper: open panel", key: "Ctrl+Alt+G" },
  { id: "ai-review", name: "ai-review", author: "tasty-labs", version: "0.9.0", cat: "AI",
    installed: true, status: "agent", agent: true, installs: "84k", rating: "4.7",
    desc: "Agent-driven review of staged diffs. Streams suggested patches into a side surface and lets you apply them hunk by hunk.",
    cmd: "ai-review: review staged", key: "Ctrl+Alt+R" },
  { id: "docker", name: "docker", author: "community", version: "2.1.0", cat: "DevOps",
    installed: true, status: "idle", agent: false, installs: "203k", rating: "4.6",
    desc: "A surface for container logs, exec sessions, and compose control. Attaches to the local Docker socket and mirrors `docker ps` live.",
    cmd: "docker: containers", key: "Ctrl+Alt+D" },
  { id: "k8s-lens", name: "k8s-lens", author: "community", version: "0.6.3", cat: "DevOps",
    installed: true, status: "error", agent: false, installs: "57k", rating: "4.1",
    desc: "Kubernetes context switcher and pod log streamer. Currently failing to reach the configured cluster — check kubeconfig.",
    cmd: "k8s-lens: switch context", key: "Ctrl+Alt+K" },
  { id: "vim-mode", name: "vim-mode", author: "ophen", version: "3.2.1", cat: "Editing",
    installed: false, status: "idle", agent: false, installs: "418k", rating: "4.8",
    desc: "Modal editing keybindings for every text surface — normal/insert/visual modes, registers, and the operators you actually use.",
    cmd: "vim-mode: toggle", key: "Ctrl+Alt+V" },
  { id: "theme-studio", name: "theme-studio", author: "tasty-labs", version: "1.0.4", cat: "Appearance",
    installed: false, status: "idle", agent: false, installs: "92k", rating: "4.9",
    desc: "Live-edit surface colors and export a Catppuccin-compatible theme. Hot-reloads every open pane as you drag.",
    cmd: "theme-studio: open", key: "Ctrl+Alt+T" },
  { id: "s3-browser", name: "s3-browser", author: "community", version: "0.4.0", cat: "Cloud",
    installed: false, status: "idle", agent: false, installs: "31k", rating: "4.3",
    desc: "Browse, preview, and stream from S3 buckets as a first-class surface. Drag objects between buckets and your local tree.",
    cmd: "s3-browser: open bucket", key: "" },
  { id: "pomodoro", name: "pomodoro", author: "kettle", version: "2.0.0", cat: "Productivity",
    installed: false, status: "idle", agent: false, installs: "19k", rating: "4.5",
    desc: "A focus timer that lives in the status bar, logs sessions per workspace, and dims inactive panes while you're in a sprint.",
    cmd: "pomodoro: start", key: "" },
];

// The Tasty Hub plugins that are not in the sample list above, as this window's list holds a plugin once it is installed.
const ALL_PLUGINS = [...PLUGIN_LIST, ...HUB_PLUGINS.filter((h) => !PLUGIN_LIST.some((p) => p.id === h.id))
  .map((h) => ({ id: h.id, name: h.name, author: h.publisher, version: h.v, cat: "Official", installed: false, status: "running", agent: false, desc: h.desc }))];

// ── Needs-attention cases ───────────────────────────────────────────────
// Plugins that are installed/bundled but were REJECTED at registration
// (signature/trust) or are ENABLED-but-failing (health error). Mirrors
// tasty-host-plugin/src/bundle_sig.rs TrustDecision + builtin.rs Skipped
// reasons. Only plugins on this computer show up here, never the list on Tasty Hub.
const ATTN = {
  // 2026-10-19 (plugin-install-warning-and-choice): signature reasons are NOT a dead end any more —
  // the item stays unregistered until the user explicitly picks "Register anyway".
  "unknown-key":        { sev: "danger",  label: "Signature not trusted", unverified: "unknown-key",
    blurb: "Signed by a key that isn't in your trust store. Not registered — you can register it anyway." },
  "signature-invalid":  { sev: "danger",  label: "Signature invalid", unverified: "signature-error",
    blurb: "Signature missing or failed verification. Not registered — you can register it anyway." },
  "health-error":       { sev: "warning", label: "Runtime error",
    blurb: "Enabled, but failing at runtime. See the log for details." },
  // 2026-11-08 (plugin-attention-unknown-official-id): a com.tasty.* id that is not on the official list.
  // Never registered; the only action is Remove. Identity = folder name + id (no manifest text).
  "reserved-id":        { sev: "danger",  label: "Not an official plugin", removeOnly: true,
    blurb: "Registration was rejected because its id uses the com.tasty. prefix, which is reserved for official Tasty plugins, and this is not one of them. You can only remove it." },
};
const SEV_COLOR = { danger: "var(--tasty-accent-danger)", warning: "var(--tasty-accent-warning)" };
// 2026-11-17 — four reasons (unknown key · signature invalid · reserved id · runtime error). TEXT in the
// severity colour (list label, banner title, status text) takes the -raised ink for every reason, as the
// reserved-id label already did: plain accent-danger is 4.46:1 on Latte mantle and accent-warning far less.
// Dots, the selection edge and banner tints keep SEV_COLOR.
const SEV_INK = { danger: "var(--tasty-accent-danger-raised)", warning: "var(--tasty-accent-warning-raised)" };

// Rejected / unregistered plugins — these never made it into the installed list.
const ATTENTION_LIST = [
  { id: "fleet-sync", name: "fleet-sync", author: "tasty-labs", version: "1.2.0", cat: "DevOps",
    reason: "unknown-key", builtin: true, homepage: "https://github.com/example/tasty-fleet-sync",
    desc: "Bundled cluster fleet sync. Its publisher key was rotated and the signature no longer matches a trusted key.",
    detail: { fingerprint: "a13c 4e7f 2b08 9d51  ·  ed25519",
      note: "The built-in publisher key rotated this release; the bundled signature was made with a key not yet in your trust store. Update Tasty or import the new key to restore it." } },
  { id: "remote-shell", name: "remote-shell", author: "community", version: "1.0.0", cat: "DevOps",
    reason: "signature-invalid", homepage: "https://example.invalid/remote-shell",
    desc: "Opens remote SSH surfaces. The bundle's signature file is missing or corrupt.",
    detail: { note: "tasty-plugin.sig is absent or does not match the manifest hash. Re-download the plugin from its source." } },
  // name = the folder name (what the user finds on disk); the manifest's own name/author/homepage/desc are not carried
  { id: "com.tasty.agent-stream-plus", name: "com.tasty.agent-stream-plus", reason: "reserved-id",
    dir: "/home/tasty/.tasty/plugins/com.tasty.agent-stream-plus" },
];

// The plugin identity mark — a square with the name's initial (plugin manifests
// carry no image). CANONICAL, single copy: every avatar in this window goes
// through here. Two sizes only — "sm" (32) on list rows, "lg" (46) on a detail
// or manifest-preview identity block. The tint mixes into surface-raised, a
// FIXED bed, so the mark reads the same on default / hover / selected rows, and
// the colour never varies by plugin: a manifest has no category field, so the
// mark carries identity (the initial), not classification.
// 2026-10-09 — keycap rule: split the manifest chord on "+", trim, Title-case each part
// (single letters upper-case). 2026-10-10 (b11, plugins-macos-keycaps): on macOS the chord first goes
// through the keybinding mapping (alt → Command, option → Option, ctrl → Control), modifiers sort
// Ctrl ⌥ ⇧ ⌘ (Apple order ⌃ ⌥ ⇧ ⌘), and each follows the user's modifier display style exactly like
// the Settings keybinding rows and the modifier hint. Ctrl stays the word "Ctrl" (no style, no glyph).
function kbdKeys(chord) {
  return String(chord).split("+").map((k) => k.trim()).filter(Boolean)
    .map((k) => k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1).toLowerCase());
}
function PluginAvatar({ plugin, size = "sm" }) {
  const lg = size === "lg";
  return (
    <span style={{ width: `var(--tasty-plugin-avatar-size-${lg ? "lg" : "sm"})`, height: `var(--tasty-plugin-avatar-size-${lg ? "lg" : "sm"})`,
      flex: "none", borderRadius: "var(--tasty-plugin-avatar-radius)",
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      background: "var(--tasty-plugin-avatar-bg)",
      border: "var(--tasty-plugin-avatar-border-width) solid var(--tasty-plugin-avatar-border)",
      fontFamily: "var(--tasty-font-mono)", fontWeight: "var(--tasty-plugin-avatar-initial-weight)",
      color: "var(--tasty-plugin-avatar-fg)",
      fontSize: `var(--tasty-plugin-avatar-initial-font-size-${lg ? "lg" : "sm"})`, lineHeight: 1 }}>
      {plugin.name.charAt(0).toUpperCase()}
    </span>
  );
}

// ── Add plugin — local folder install (no catalog) ─────────────────────
// Mirrors src/view/plugins/ui/add.rs: pick a local folder (or clone), read its
// tasty-plugin.toml manifest, judge trust by signature, then Install /
// TrustAndInstall. A sample manifest stands in for a real folder read.
const SAMPLE_MANIFEST = {
  id: "com.aurelia.logwatch", name: "logwatch", version: "0.3.1", author: "aurelia",
  trusted: false, fingerprint: "9f2c 4ad1 b770 e3a6  ·  ed25519",
  desc: "Tails and highlights structured log files as a dedicated surface — severity filters, a jump-to-error gutter, and live follow on the active workspace.",
  surfaces: ["logwatch.viewer"],
  path: "~/dev/tasty-logwatch",
};

// Fingerprint line (2026-09-29): mono text + IconButton sm `copy` right after it — the copy
// action lives with the value, not in the action bar. No fingerprint → no line, no button.
// 2026-10-06: a long colon-hex fingerprint (> 16 bytes, e.g. SHA-256 = 95 chars) shows the first 8 and last 8
// bytes joined by " … "; tooltip and copy carry the full value. Short forms show as given.
function shortFingerprint(v) {
  const parts = String(v).split(":");
  return parts.length > 16 ? parts.slice(0, 8).join(":") + " … " + parts.slice(-8).join(":") : v;
}
function FingerprintLine({ value, onCopy }) {

  if (!value) return null;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", fontFamily: "var(--tasty-font-mono)",
      fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>
      <span style={{ color: "var(--tasty-text-secondary)" }}>fingerprint</span>
      <span title={value} style={{ whiteSpace: "nowrap" }}>{shortFingerprint(value)}</span>
      <IconButton size="sm" aria-label="Copy fingerprint" title="Copy fingerprint" onClick={onCopy}><DsIcon name="copy" /></IconButton>
    </div>
  );
}

// Add plugin — a verified manifest that can't be added (2026-09-29): the button stays in its slot,
// DISABLED (shared ink rule), and the reason sits on the left of the bar.
// 2026-11-17 (plugin permissions removed): the left of the bar holds ONLY that reason. When Add is not
// blocked the left is empty — the manifest card and the trust box above already say everything, so the
// bar adds no summary line. The buttons keep their right-aligned slot; the bar height does not change.
//   manifest.blocked: "installed" | "missing-pubkey" | "signature-error"
//   2026-10-06: "unsigned-no-key" → "missing-pubkey". The host state (UntrustedNoPubkey) IS signed — by a key
//   not in the trust store — and the .pub that would let us trust it is missing or unreadable.
// 2026-10-19: missing-pubkey / signature-error are no longer blocked — they take the unverified
// warning + an explicit "Add anyway". Only "installed" still disables Add.
const ADD_BLOCKED = {
  "installed": "Already installed",
};

// Trust judgment box (2026-10-06) — one box. 2026-11-17: five kinds (trusted + the four unverified);
// "permissions-changed" left with plugin permissions, so no trust box is warning-toned any more.
// Tone: success = can add as is · danger = unverified, added only by an explicit choice. Box = tint-fill + tint-border of the tone, pad space-md / 14,
// title row (glyph md + 13/600 in the tone) > body (term-sm, text-secondary) > fingerprint line (absent
// when there is no fingerprint — signature-error never has one).
//   manifest.trust: "trusted" | "unknown-key" | "missing-pubkey" | "unsigned" | "signature-error"
//   2026-10-19 (plugin-install-warning-and-choice): the four UNVERIFIED kinds (unknown-key · missing-pubkey ·
//   unsigned · signature-error) share ONE danger box: same title, same risk paragraph; only the cause line
//   differs. All four are addable through an explicit "Add anyway" (danger button, never the initial focus).
//   Title ink is text-primary (accent titles failed 4.5:1 in Latte); only the glyph carries the tone.
const UNVERIFIED_TITLE = "Unverified plugin";
const UNVERIFIED_RISK = "Tasty can't confirm who made this plugin or that its files are unchanged. A plugin runs as a program with your account's access: it can read and change your files, use the network, and start other programs. Add it only if you trust where it came from.";
const UNVERIFIED_CAUSE = {
  "unknown-key":     "It is signed by a key that isn't in your trust store.",
  "missing-pubkey":  "It is signed, but the publisher's public key file (tasty-plugin.toml.pub) is missing or unreadable.",
  "unsigned":        "It has no signature.",
  "signature-error": "Its signature could not be verified against these files.",
};
const TRUST_KIND = {
  "trusted":             { tone: "success", glyph: "shieldCheck",  title: null },
  "unknown-key":         { tone: "danger", glyph: "alertCircle", title: UNVERIFIED_TITLE, unverified: true, after: "Adding it also trusts this key." },
  "missing-pubkey":      { tone: "danger", glyph: "alertCircle", title: UNVERIFIED_TITLE, unverified: true },
  "unsigned":            { tone: "danger", glyph: "alertCircle", title: UNVERIFIED_TITLE, unverified: true, noFingerprint: true },
  "signature-error":     { tone: "danger", glyph: "alertCircle", title: UNVERIFIED_TITLE, unverified: true, noFingerprint: true },
};
const trustKindOf = (m) => m.trust || (m.trusted ? "trusted" : "unknown-key");
function TrustBox({ manifest }) {
  const kind = trustKindOf(manifest);
  const k = TRUST_KIND[kind];
  const box = { display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)",
    borderRadius: "var(--tasty-radius)", color: "var(--tasty-text-secondary)",
    background: "var(--tasty-tint-" + k.tone + "-bg)",
    border: "var(--tasty-border-width) solid var(--tasty-tint-" + k.tone + "-border)" };
  if (kind === "trusted") return (
    <div style={{ ...box, flexDirection: "row", alignItems: "center", fontSize: "var(--tasty-font-size-term-sm)" }}>
      {/* 2026-10-27: inks split from the tone — glyph + body → accent-success-ink (Latte ≥ 5.5:1 on mantle/base+tint); fill/border keep accent-success */}
      <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-plugin-trust-glyph-success)" }}><Icon name="shieldCheck" size="var(--tasty-icon-size-md)" /></span>
      <span style={{ color: "var(--tasty-plugin-trust-body-trusted-fg)" }}>Signed by a <b>trusted publisher</b> — its key is in your trust store.</span>
    </div>
  );
  const p = { margin: 0, fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-plugin-trust-body-fg)", overflowWrap: "anywhere" };
  return (
    <div style={box} role={k.unverified ? "alert" : undefined}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", color: "var(--tasty-plugin-trust-title-fg)", fontSize: "var(--tasty-font-size-heading)", fontWeight: "var(--tasty-font-weight-semibold)" }}>
        <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-plugin-trust-glyph-" + k.tone + ")" }}><Icon name={k.glyph} size="var(--tasty-icon-size-md)" /></span><span>{k.title}</span>
      </div>
      <p style={p}>{UNVERIFIED_CAUSE[kind]}</p>
      <p style={p}>{UNVERIFIED_RISK}{k.after ? " " + k.after : ""}</p>
      {!k.noFingerprint && <FingerprintLine value={manifest.fingerprint} />}
    </div>
  );
}
// Primary action for a verdict. Unverified = danger "Add anyway" ("Trust key & add anyway" when the .pub is
// present, because adding also trusts the key). Never autoFocus: Cancel holds the initial focus.
function addActionLabel(m) {
  const kind = trustKindOf(m);
  if (kind === "trusted") return "Add plugin";
  return kind === "unknown-key" ? "Trust key & add anyway" : "Add anyway";
}
// The Add plugin tab's action bar. Cancel clears the tab, so it shows only while there is something to clear
// (canCancel), and always, disabled, while an add runs (busy). With neither button the bar keeps its height and its top
// rule, so nothing moves when the first character of a path brings Cancel in. In the app a read error and a reinstall
// started from Attention count as something to clear too; the kit has neither.
// 2026-10-19: wraps on narrow windows (buttons drop under the reason, right-aligned). Unverified verdict: initial
// focus = Cancel (Enter on it cancels), Esc = Cancel, Tab → "Add anyway". No implicit default button.
function AddPluginBar({ manifest = null, busy = false, canCancel = false, onKeyDown, onCancel, onAdd }) {
  const unverified = !!manifest && !!TRUST_KIND[trustKindOf(manifest)].unverified;
  return (
    <div data-plugins-add-bar="" onKeyDown={onKeyDown} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)",
      borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", flex: "none" }}>
      {manifest && manifest.blocked ? (
        <span style={{ flex: "1 1 auto", minWidth: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>
          {ADD_BLOCKED[manifest.blocked]}
        </span>
      ) : <div style={{ flex: 1 }} />}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", marginLeft: "auto", minHeight: "var(--tasty-control-height)" }}>
        {busy && <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}><PwSpinner size="var(--tasty-icon-size-sm)" label="Adding" />Adding…</span>}
        {(canCancel || busy) && <Button key={manifest ? manifest.path + trustKindOf(manifest) : "none"} variant="ghost" autoFocus={unverified} disabled={busy} onClick={onCancel}>Cancel</Button>}
        {manifest && (manifest.blocked
          ? <Button variant="primary" disabled>Add plugin</Button>
          : <Button variant={unverified ? "danger" : "primary"} disabled={busy} aria-busy={busy || undefined} onClick={onAdd}>{addActionLabel(manifest)}</Button>)}
      </div>
    </div>
  );
}
// initial: { path, manifest } a frame opens the tab with.
function AddPluginForm({ onAdded, initial = null }) {
  const [path, setPath] = React.useState(initial?.path || "");
  const [manifest, setManifest] = React.useState(initial?.manifest || null);
  const [busy, setBusy] = React.useState(false);
  const setPathReset = (v) => { setPath(v); setManifest(null); }; // re-verify after any edit
  const verify = () => {
    const p = path.trim() || SAMPLE_MANIFEST.path;
    setPath(p);
    // demo: a path under ~/.tasty/plugins stands in for "already installed" (disabled Add);
    // "unsigned" / "nopub" / "badsig" in the path pick the other unverified verdicts
    const trust = /unsigned/.test(p) ? "unsigned" : /nopub/.test(p) ? "missing-pubkey" : /badsig/.test(p) ? "signature-error" : undefined;
    setManifest({ ...SAMPLE_MANIFEST, path: p, trust, fingerprint: trust === "unsigned" || trust === "signature-error" ? null : SAMPLE_MANIFEST.fingerprint,
      blocked: p.startsWith("~/.tasty/plugins") ? "installed" : undefined });
  };
  // explicit choice → busy (no double add) → the existing result path (onAdded / toast)
  const add = () => { if (busy) return; setBusy(true); setTimeout(() => { setBusy(false); onAdded(manifest); }, 900); };
  // Cancel empties the tab and stays in it, as the app's does. Its button goes with what it cleared, so the focus goes
  // to the path field, where the next plugin starts (vendor/RULES.md section 4, Keyboard focus inside the popup).
  const fieldRef = React.useRef(null);
  const cancel = () => { setPathReset(""); fieldRef.current?.querySelector("input")?.focus({ preventScroll: true }); };
  // The bar ends every Esc that reaches it and an unmodified one cancels (endChildEscape). While the add runs it has
  // no cancel path, and its Cancel and Add are disabled, so the focus leaves the bar for the page body and no key
  // reaches the bar. For that time a window capture listener takes every Esc, as the Attention panel's Remove confirm
  // does, ends it and closes nothing, so no Esc, modified or not, reaches the window's Esc behind it and closes Plugins
  // mid-add. It goes when the add ends or the form goes.
  const onBarKey = (e) => { endChildEscape(e, () => { if (!busy) cancel(); }); };
  React.useEffect(() => {
    if (!busy) return undefined;
    const onKey = (e) => { endChildEscape(e, () => {}); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [busy]);
  const pick = () => setPathReset("~/dev/tasty-logwatch"); // stands in for the native rfd folder picker

  const Mono = ({ children }) => (
    <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase",
      letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" }}>{children}</div>
  );
  const code = { fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-secondary)" };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
      <div className="tasty-scroll" style={{ flex: 1, overflow: "auto", padding: "var(--tasty-plugins-add-pad-y) var(--tasty-space-xl) var(--tasty-plugins-add-pad-bottom)",
        display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
        {/* path picker */}
        <div style={{ maxWidth: "var(--tasty-measure-xl)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
          <Mono>Plugin folder</Mono>
          <div ref={fieldRef} style={{ display: "flex", gap: "var(--tasty-space-sm)" }}>
            <Input mono icon={ic.folder} placeholder="~/dev/my-plugin" aria-label="Plugin folder"
              value={path} onChange={(e) => setPathReset(e.target.value)} style={{ flex: 1 }} />
            <Button variant="secondary" leadingIcon={ic.folder} onClick={pick}>Find folder…</Button>
            <Button variant="primary" disabled={!path.trim() && !manifest} onClick={verify}>Verify</Button>
          </div>
          <p style={{ margin: 0, fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)" }}>
            Point Tasty at a local folder containing a <code style={code}>tasty-plugin.toml</code>. Verifying reads its
            manifest and checks the signature; adding copies it into <code style={code}>~/.tasty/plugins</code>.
          </p>
        </div>

        {/* 2026-10-07 — empty hint keeps the dashed edge (border-dash / border-dash-gap 4 / 4, corners solid).
            A manifest that can't be read takes the same box, solid accent-danger edge — see gallery Plugins › Add plugin read error. */}
        {!manifest ? (
          <div style={{ maxWidth: "var(--tasty-measure-xl)", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
            padding: "var(--tasty-plugins-inset) var(--tasty-space-lg)", borderRadius: "var(--tasty-radius)", border: "var(--tasty-border-width) dashed var(--tasty-border-default)",
            color: "var(--tasty-text-muted)", fontSize: "var(--tasty-font-size-term-sm)" }}>
            <span style={{ display: "inline-flex", color: "var(--tasty-text-muted)" }}>{ic.folder}</span>
            <span>Choose a folder and press <b style={{ color: "var(--tasty-text-secondary)" }}>Verify</b> to read its manifest.</span>
          </div>
        ) : (
          <div style={{ maxWidth: "var(--tasty-measure-xl)", display: "flex", flexDirection: "column", gap: "var(--tasty-plugins-inset)" }}>
            {/* manifest preview */}
            <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-strong)", borderRadius: "var(--tasty-radius)",
              background: "var(--tasty-surface-raised)", padding: "var(--tasty-space-lg)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
              <div style={{ display: "flex", gap: "var(--tasty-space-md)", alignItems: "flex-start" }}>
                <PluginAvatar plugin={manifest} size="lg" />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{manifest.name}</span>
                    <Tag mono>{"v" + manifest.version}</Tag>
                  </div>
                  <div style={{ marginTop: "var(--tasty-plugins-manifest-meta-gap)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)",
                    color: "var(--tasty-text-muted)" }}>{manifest.id} · {manifest.author}</div>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)" }}>{manifest.desc}</p>
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
                <Mono>Surface kinds</Mono>
                <div style={{ display: "flex", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>{manifest.surfaces.map((s) => <Tag key={s} mono>{s}</Tag>)}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
                <Mono>Source</Mono>
                <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-term-sm)", color: "var(--tasty-text-secondary)",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{manifest.path}</span>
              </div>
            </div>

            {/* trust judgment */}
            <TrustBox manifest={manifest} />
          </div>
        )}
      </div>

      <AddPluginBar manifest={manifest} busy={busy} canCancel={path !== "" || !!manifest} onKeyDown={onBarKey} onCancel={cancel} onAdd={add} />
    </div>
  );
}

// ── Attention tab — rejected / failing plugins with reason + action ─────
function RegisterAnyway({ name, onFlash }) {
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => setBusy(false), [name]);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
      {busy && <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}><PwSpinner size="var(--tasty-icon-size-sm)" label="Registering" />Registering…</span>}
      <Button variant="danger" disabled={busy} aria-busy={busy || undefined}
        onClick={() => { setBusy(true); setTimeout(() => { setBusy(false); onFlash && onFlash("Registered " + name); }, 900); }}>
        Register anyway
      </Button>
    </span>
  );
}
// Remove (reserved id only) — secondary with danger ink at rest; the confirm replaces the bar in place
// (Installed Uninstall recipe), Cancel holds focus, Esc / a new selection cancels. Busy → both disabled, and
// Esc / a new selection are ignored (no cancel path once removing has started). busy lives in AttentionPanel.
// A confirm canceled before it is confirmed (its Cancel, or Esc) leaves the action bar as it was before it opened, so
// the focus goes back to the button that opened it (data-confirm-opener), where it falls to the page body otherwise
// with the confirm's Cancel gone (vendor/RULES.md section 4, Keyboard focus inside the popup). Only a cancel does this,
// and only while the focus is lost: a new selection or a confirmed action leaves the focus where it went.
function useConfirmReturn(barRef, open) {
  const back = React.useRef(false);
  React.useEffect(() => {
    if (open || !back.current) return;
    back.current = false;
    const at = document.activeElement;
    if (at && at !== document.body && at.isConnected) return;
    barRef.current?.querySelector("[data-confirm-opener]")?.focus({ preventScroll: true });
  }, [open]);
  return () => { back.current = true; };
}
function RemoveReserved({ item, confirming, busy, onBusy, onConfirm, onCancel, onRemove, onFlash }) {
  if (!confirming)
    return (
      <>
        <span style={{ fontSize: "var(--tasty-font-size-term-sm)", color: "var(--tasty-accent-danger-raised)", display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%", background: "var(--tasty-accent-danger)" }} />
          Not registered
        </span>
        <div style={{ flex: 1 }} />
        <Button variant="secondary" data-confirm-opener="" onClick={onConfirm} style={{ color: "var(--tasty-accent-danger-raised)" }}>Remove</Button>
      </>
    );
  return (
    <>
      <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-attention-raised)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>
      <div data-remove-confirm="" tabIndex={busy ? -1 : undefined} style={{ flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column" }}>
        <span style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>Remove {item.name}?</span>
        <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Its folder is deleted from your plugins folder.</span>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", marginLeft: "auto" }}>
        {busy && <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}><PwSpinner size="var(--tasty-icon-size-sm)" label="Removing" />Removing…</span>}
        <Button variant="ghost" autoFocus disabled={busy} onClick={onCancel}>Cancel</Button>
        <Button variant="danger" disabled={busy} aria-busy={busy || undefined}
          onClick={() => { onBusy(true); setTimeout(() => { onBusy(false); onRemove && onRemove(item); onFlash && onFlash("Removed '" + item.name + "'."); }, 700); }}>Remove</Button>
      </div>
    </>
  );
}
function AttentionPanel({ items, onFlash, onConfigure, onRemove, lang = "en" }) {
  const [selId, setSelIdRaw] = React.useState(items[0] ? items[0].id : null);
  const [confirmId, setConfirmId] = React.useState(null);
  const [removing, setRemoving] = React.useState(false); // reserved-id removal in progress: no cancel path
  const setSelId = (id) => { if (removing) return; setSelIdRaw(id); setConfirmId(null); };
  const sel = items.find((p) => p.id === selId) || items[0] || null;
  React.useEffect(() => {
    if (!confirmId) return;
    // While the removal runs the confirm has no cancel path, but it still ends every Esc, so a modified Esc cannot
    // reach the window's Esc and close Plugins mid-removal; only the close is locked (endChildEscape).
    const onKey = (e) => { endChildEscape(e, () => { if (!removing) { cancelBack(); setConfirmId(null); } }); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [confirmId, removing]);
  // Where the focus goes while a removal runs and after it (vendor/RULES.md section 4, Keyboard focus inside the popup:
  // a press that moves focus). The confirmed Remove and Cancel turn disabled and would drop the focus to the page body,
  // so the confirm's question, in the action bar, takes it (a focus target only, never a Tab stop, its ring inside the
  // bar's padding) and keeps it in the window until the removal ends. Then the removed row is gone with its confirm:
  // the focus and the selection go to the next row in the list, else the row before it, else, with the list empty, to
  // the window's first control. A row is a focus target the same way (tabIndex -1), so it is no new Tab stop; the
  // focus moves into view with it. This happens only when, as the removal ends, the focus is still in the window or
  // fell to the page body with the confirm: on the body it comes back only while the last pointer press or focus was
  // in the window (as a popup inside Settings reads a body Tab), so a control or a press outside the window that
  // took it meanwhile keeps it.
  // While the removal runs a press on the list takes no focus either (its mousedown default is held back), as the
  // selection does not move then, so the focus stays on the confirm's question.
  const listRef = React.useRef(null);
  const barRef = React.useRef(null);
  const cancelBack = useConfirmReturn(barRef, !!confirmId);
  const focusAfter = React.useRef(null);
  React.useEffect(() => { if (removing) barRef.current?.querySelector("[data-remove-confirm]")?.focus({ preventScroll: true }); }, [removing]);
  const lastIn = React.useRef(true);
  React.useEffect(() => {
    if (!removing) return undefined;
    lastIn.current = true; // the confirm in the window holds the focus as the removal starts
    const list = listRef.current;
    const host = list?.closest("[data-plugins-window]") || list?.parentElement;
    const mark = (e) => { lastIn.current = e.target instanceof Node && !!host?.contains(e.target); };
    window.addEventListener("pointerdown", mark, true);
    window.addEventListener("focusin", mark, true);
    return () => { window.removeEventListener("pointerdown", mark, true); window.removeEventListener("focusin", mark, true); };
  }, [removing]);
  React.useEffect(() => {
    const to = focusAfter.current;
    if (!to || removing) return;
    focusAfter.current = null;
    const list = listRef.current;
    const row = to.id && list?.querySelector(`[data-attn-row="${CSS.escape(to.id)}"]`);
    if (row) { row.focus(); return; }
    const win = list?.closest("[data-plugins-window]");
    const first = win && Array.from(win.querySelectorAll("a[href], button, input, select, textarea, [tabindex]"))
      .find((el) => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length > 0);
    first?.focus({ preventScroll: true });
  });
  const removed = (it) => {
    const at = items.findIndex((p) => p.id === it.id);
    const next = items[at + 1] || items[at - 1] || null;
    const list = listRef.current;
    const host = list?.closest("[data-plugins-window]") || list?.parentElement;
    const now = document.activeElement;
    const lost = !now || now === document.body;
    focusAfter.current = (lost ? lastIn.current : host?.contains(now)) ? { id: next ? next.id : null } : null;
    setSelIdRaw(next ? next.id : null);
    setConfirmId(null);
    onRemove && onRemove(it);
  };

  const Mono = ({ children }) => (
    <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase",
      letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" }}>{children}</div>
  );

  if (items.length === 0) {
    const [emptyTitle, emptyBody, emptyLang] = attnEmpty(lang);
    return (
      <React.Fragment>
        {/* The app keeps the (empty) list panel and draws two lines of text, no glyph, on the default
            panel (mantle): the title 8 + 2 × space-xl (56) below the detail panel edge, the lines
            8 apart (item spacing 4 + space-xs 4), no width cap: [plugins] attn_empty_title, attn_empty_body. */}
        <div ref={listRef} style={{ width: "var(--tasty-plugins-attention-list-width)", flex: "none", background: "var(--tasty-bg-sidebar)",
          borderRight: "var(--tasty-border-width) solid var(--tasty-separator)" }} />
        <div lang={emptyLang} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", background: "var(--tasty-bg-sidebar)",
          gap: "var(--tasty-space-sm)", color: "var(--tasty-text-muted)", padding: "calc(var(--tasty-space-sm) + 2 * var(--tasty-space-xl)) var(--tasty-space-sm) 0" }}>
          <div style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>{emptyTitle}</div>
          <div style={{ fontSize: "var(--tasty-font-size-term-sm)", textAlign: "center", lineHeight: "var(--tasty-line-height-ui)" }}>{emptyBody}</div>
        </div>
      </React.Fragment>
    );
  }

  const meta = sel && ATTN[sel.reason];
  const c = sel && SEV_COLOR[meta.sev];
  const ink = sel && SEV_INK[meta.sev];
  return (
    <React.Fragment>
      {/* list */}
      <div ref={listRef} className="tasty-scroll" onMouseDown={(e) => { if (removing) e.preventDefault(); }}
        style={{ width: "var(--tasty-plugins-attention-list-width)", flex: "none", overflow: "auto", padding: "var(--tasty-space-sm)",
        background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)",
        display: "flex", flexDirection: "column", gap: "var(--tasty-plugins-list-row-gap)" }}>
        {items.map((p) => {
          const on = p.id === sel.id;
          const pc = SEV_COLOR[ATTN[p.reason].sev];
          return (
            <div key={p.id} data-attn-row={p.id} tabIndex={-1} onClick={() => setSelId(p.id)} style={{ display: "flex", alignItems: "center",
              gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-sm)", borderRadius: "var(--tasty-radius)", cursor: "pointer",
              background: on ? "var(--tasty-surface-active)" : "transparent",
              boxShadow: on ? `inset var(--tasty-selection-edge-width) 0 0 ${pc}` : "none" }}>
              <PluginAvatar plugin={p} size="sm" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: "var(--tasty-font-size-body)", color: on ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</div>
                <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", color: on ? "var(--tasty-text-on-active)" : SEV_INK[ATTN[p.reason].sev],
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ATTN[p.reason].label}</div>
              </div>
              <span style={{ flex: "none", width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%", background: pc }} />
            </div>
          );
        })}
      </div>

      {/* detail */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div className="tasty-scroll" style={{ flex: 1, overflow: "auto", padding: "var(--tasty-space-lg)",
          display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
          {/* identity */}
          <div style={{ display: "flex", gap: "var(--tasty-space-md)", alignItems: "flex-start" }}>
            <PluginAvatar plugin={sel} size="lg" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
                <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-normal)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{sel.name}</span>
                {sel.version && <Tag mono>{"v" + sel.version}</Tag>}
                {sel.builtin && <Tag>built-in</Tag>}
              </div>
              <div style={{ marginTop: "var(--tasty-space-xs)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)",
                display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
{/* 2026-10-09 b10 — each separator travels WITH the item after it (one nowrap span), so a wrapped item never leaves a dangling · */}
{/* 2026-11-08 — reserved id: the meta line is the id alone (no author, no homepage) */}
                {meta.removeOnly ? <span style={{ overflowWrap: "anywhere" }}>{sel.id}</span> : [sel.author, sel.id, sel.reason !== "signature-invalid" && sel.homepage && /^https?:\/\//.test(sel.homepage) && <a href={sel.homepage} target="_blank" rel="noreferrer" style={{ color: "var(--tasty-accent-primary-raised)", textDecoration: "underline", textUnderlineOffset: "var(--tasty-plugins-link-underline-offset)" }}>{sel.homepage.replace(/^https?:\/\//, "")}</a>].filter(Boolean).map((part, i) => (
                  <span key={i} style={{ display: "inline-flex", gap: "var(--tasty-space-sm)", whiteSpace: "nowrap" }}>{i > 0 && <span>·</span>}{part}</span>
                ))}
              </div>
            </div>
          </div>

          {/* 2026-11-08 — reserved id: the description is always hidden (an unofficial com.tasty.* manifest can word itself as Tasty) */}
          {/* 2026-10-09 b10 — an invalid signature means the manifest text is unverified: no description, no homepage (untrusted-key items still show both) */}
          {meta.removeOnly
            ? <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Description hidden — it is not an official plugin.</p>
            : sel.reason === "signature-invalid"
            ? <p style={{ margin: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Description hidden — the signature is invalid.</p>
            : sel.desc && <p style={{ margin: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)",
            color: "var(--tasty-text-secondary)", maxWidth: "var(--tasty-measure-lg)" }}>{sel.desc}</p>}

          {/* reason banner — 2026-10-19: signature reasons take the shared unverified box (same risk copy as Add) */}
          {meta.unverified ? <TrustBox manifest={{ trust: meta.unverified, fingerprint: null }} /> :
          meta.removeOnly ? (
          <div role="alert" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)", borderRadius: "var(--tasty-radius)",
            background: "var(--tasty-tint-danger-bg)",
            border: "var(--tasty-border-width) solid var(--tasty-tint-danger-border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", color: "var(--tasty-plugin-trust-title-fg)", fontSize: "var(--tasty-font-size-heading)", fontWeight: "var(--tasty-font-weight-semibold)" }}>
              <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-plugin-trust-glyph-danger)" }}><Icon name="alertCircle" size="var(--tasty-icon-size-md)" /></span>
              <span>{meta.label}</span>
            </div>
            <p style={{ margin: 0, fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-plugin-trust-body-fg)", overflowWrap: "anywhere" }}>{meta.blurb}</p>
          </div>) :
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)",
            borderRadius: "var(--tasty-radius)", color: "var(--tasty-text-secondary)",
            background: `var(--tasty-tint-${meta.sev}-bg)`,
            border: `var(--tasty-border-width) solid var(--tasty-tint-${meta.sev}-border)` }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", color: ink, fontSize: "var(--tasty-font-size-heading)", fontWeight: "var(--tasty-font-weight-semibold)" }}>
              <Icon name={meta.sev === "danger" ? "alertCircle" : "alertTriangle"} size="var(--tasty-icon-size-md)" />
              <span>{meta.label}</span>
            </div>
            <p style={{ margin: 0, fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)" }}>{meta.blurb}</p>
          </div>}

          {/* reason-specific detail */}
          {(sel.reason === "unknown-key" || sel.reason === "signature-invalid") && (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
              <Mono>Signature</Mono>
              <FingerprintLine value={sel.detail.fingerprint} onCopy={() => onFlash && onFlash("Fingerprint copied")} />
              {!sel.detail.note && sel.reason === "signature-invalid" && <p style={{ margin: 0, fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)",
                color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-measure-lg)" }}>The signature does not match this plugin's files.</p>}
              {sel.detail.cause && <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{sel.detail.cause}</span>}
              {sel.detail.note && <p style={{ margin: 0, fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)",
                color: "var(--tasty-text-muted)", maxWidth: "var(--tasty-measure-lg)" }}>{sel.detail.note}</p>}
            </div>
          )}

          {meta.removeOnly && (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
              <Mono>Folder</Mono>
              <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)",
                wordBreak: "break-all", userSelect: "text" }}>{sel.dir}</span>
            </div>
          )}

          {/* 2026-11-17: the runtime-error detail shows where the log is, not an error message. Header "Log"
              (plugins.attn_error), path in the same muted, selectable mono as Folder above and the Installed "Log:" line. */}
          {sel.reason === "health-error" && sel.detail.logPath && (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
              <Mono>Log</Mono>
              <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)",
                wordBreak: "break-all", userSelect: "text" }}>{sel.detail.logPath}</span>
            </div>
          )}
        </div>

        {/* action bar */}
        <div ref={barRef} style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)",
          borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", flex: "none" }}>
          {meta.removeOnly ? (
            <RemoveReserved item={sel} confirming={confirmId === sel.id} busy={removing} onBusy={setRemoving} onConfirm={() => setConfirmId(sel.id)}
              onCancel={() => { cancelBack(); setConfirmId(null); }} onRemove={removed} onFlash={onFlash} />
          ) : (<>
          <span style={{ fontSize: "var(--tasty-font-size-term-sm)", color: ink, display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
            <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%", background: c }} />
            {meta.sev === "danger" ? "Not registered" : "Needs review"}
          </span>
          <div style={{ flex: 1 }} />
          {sel.reason === "health-error" && (
            <Button variant="ghost" leadingIcon={ic.settings}
              onClick={() => onConfigure && onConfigure()}>Configure</Button>
          )}
          {/* unknown-key · signature-invalid (2026-10-19): explicit "Register anyway" (danger). Not focused on selection;
              not acting = stays unregistered. Busy → button disabled, Spinner + "Registering…" beside it. */}
          {meta.unverified && <RegisterAnyway name={sel.name} onFlash={onFlash} />}
          </>)}
        </div>
      </div>
    </React.Fragment>
  );
}

// One header tab. It is a component of its own, not one made inside PluginsWindow's render, so a hover that
// re-renders the window keeps the same button and its keyboard focus.
function PluginsSeg({ value, label, count, danger, on, hover, onPick, onPointer }) {
  return (
    <button data-plugins-tab={value} onClick={() => onPick(value)} onMouseEnter={() => onPointer(value)} onMouseLeave={() => onPointer((t) => (t === value ? null : t))} style={{ appearance: "none", cursor: "pointer", border: 0,
      height: "var(--tasty-plugins-tab-height)", padding: "0 var(--tasty-space-md)", borderRadius: "var(--tasty-radius)", display: "inline-flex",
      alignItems: "center", gap: "var(--tasty-space-sm)", fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-term-sm)",
      fontWeight: on ? "var(--tasty-font-weight-semibold)" : "var(--tasty-font-weight-normal)", color: on ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)",
      background: on ? "var(--tasty-surface-raised)" : hover ? "var(--tasty-overlay-hover)" : "transparent",
      boxShadow: on ? "inset 0 0 0 var(--tasty-border-width) var(--tasty-border-strong)" : "none",
      /* as the app: the tabs sit side by side on the header's mantle, and only the selected one is filled (raised,
         1px border-strong, the partition edge on raised). An unselected tab under the pointer takes the overlay-hover fill; its ink stays.
         The keyboard focus ring is base.css's, 1px off the tab, on mantle: border-focus. */
      outlineOffset: "var(--tasty-focus-ring-offset)" }}>
      {label}
      {count != null && !danger && <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)",
        color: on ? "var(--tasty-text-secondary-raised)" : "var(--tasty-text-muted)" }}>{count}</span>}
      {danger && count > 0 && <Badge variant="danger">{count}</Badge>}
    </button>
  );
}

// hoverTab: a frame pins the pointer hover on one header tab ("installed" | "attention" | "hub" | "add").
// lang: the language of the empty Attention tab and empty Installed list copy, the filter's no-match text included
// (en, ko, ja, zh-Hans; plugins_attention_copy.js). Other copy is English.
// osClose: the window has an OS title bar with a close button, so the header has none. The app's window is an OS window
// and tells which; here the window is drawn in a page with no title bar, so the header's button shows by default.
// initialTab, initialAdd: the tab a frame opens on, and what its Add plugin tab holds ({ path, manifest }).
// hub: null when the settings file has no hub address: no Tasty Hub tab and no Check for updates. A frame pins what the
// tab shows with HubPlugins' props ({ view, rows, … }), the check with updates ({ phase, reason, checked }) and one plugin's
// download or prompt with initialJob ({ id, what, step, reason }). initialSelected: the row the Installed tab opens on.
// onExternal(plugin, detail) receives the selected version only after the user accepts the external source warning.
function PluginsWindow({ onClose, onFlash, onConfigure, onExternal, removedAttention, onRemoveAttention, hoverTab = null, lang = "en",
  osClose = false, initialTab = "installed", initialAdd = null, hub = {}, updates, initialJob = null, initialSelected = "git-helper" }) {
  // 2026-11-08 — removed reserved-id folders. The app keeps this (so the sidebar badge drops too); a
  // standalone window falls back to its own state.
  const [ownRemoved, setOwnRemoved] = React.useState([]);
  const removed = removedAttention || ownRemoved;
  const removeAttention = (it) => onRemoveAttention ? onRemoveAttention(it.id) : setOwnRemoved((r) => [...r, it.id]);
  const [tab, setTab] = React.useState(initialTab); // installed | attention | hub | add
  const [pointerTab, setPointerTab] = React.useState(null);
  const [q, setQ] = React.useState("");
  const [installed, setInstalled] = React.useState(() =>
    Object.fromEntries(ALL_PLUGINS.map((p) => [p.id, p.installed])));
  const [enabled, setEnabled] = React.useState(() =>
    Object.fromEntries(ALL_PLUGINS.map((p) => [p.id, p.installed && p.status !== "idle"])));
  const [updated, setUpdated] = React.useState({}); // id → the version an update put in place
  const plugins = ALL_PLUGINS.map((p) => (updated[p.id] ? { ...p, version: updated[p.id] } : p));
  const [selId, setSelId] = React.useState(initialSelected);
  const [confirmId, setConfirmId] = React.useState(null); // uninstall confirm is bound to one plugin id
  // 2026-10-09 b10 — changing the selection cancels the confirm; Esc cancels it; focus lands on Cancel when it opens.
  const pick = (id) => { setSelId(id); setConfirmId(null); if (id !== selId) hubState.drop(); };
  const barRef = React.useRef(null);
  const cancelBack = useConfirmReturn(barRef, !!confirmId);
  React.useEffect(() => {
    if (!confirmId) return;
    const onKey = (e) => { endChildEscape(e, () => { cancelBack(); setConfirmId(null); }); };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [confirmId]);

  // As the app's list.rs: the filter looks at the name, the authors and the description, not the category.
  const matches = (p, query = q) => {
    const n = query.trim().toLowerCase();
    return !n || `${p.name} ${p.author} ${p.desc}`.toLowerCase().includes(n);
  };
  // The list is INSTALLED-ONLY. A plugin comes in from the Tasty Hub tab or, from a local folder, the Add plugin tab.
  const list = plugins.filter((p) => installed[p.id] && matches(p));
  // As the app's list.rs: nothing installed reads plugins.empty before the filter is looked at, so a leftover or
  // blank query never turns it into no_matches. no_matches is only for installed plugins the query hides.
  const [installedEmptyText, installedEmptyLang] = installedEmpty(lang, plugins.some((p) => installed[p.id]));
  const sel = plugins.find((p) => p.id === selId);
  const selVisible = sel && installed[sel.id] && matches(sel);

  // A confirmed Uninstall takes the plugin out of the list with the confirm and its buttons, so, as on the Attention
  // tab, the selection and the focus go to the next row in the list, else the row before it, else, with the list
  // empty, to the window's first control (vendor/RULES.md section 4, Keyboard focus inside the popup). A row is a
  // focus target only (tabIndex -1), no new Tab stop.
  const listRef = React.useRef(null);
  const focusAfter = React.useRef(null);
  React.useEffect(() => {
    const to = focusAfter.current;
    if (!to) return;
    focusAfter.current = null;
    const list = listRef.current;
    const row = to.id && list?.querySelector(`[data-installed-row="${CSS.escape(to.id)}"]`);
    if (row) { row.focus(); return; }
    const win = list?.closest("[data-plugins-window]");
    const first = win && Array.from(win.querySelectorAll("a[href], button, input, select, textarea, [tabindex]"))
      .find((el) => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length > 0);
    first?.focus({ preventScroll: true });
  });
  const uninstallConfirmed = (p) => {
    const at = list.findIndex((r) => r.id === p.id);
    const next = list[at + 1] || list[at - 1] || null;
    focusAfter.current = { id: next ? next.id : null };
    if (next) setSelId(next.id);
    setConfirmId(null);
    uninstall(p);
  };
  const uninstall = (p) => {
    setInstalled((m) => ({ ...m, [p.id]: false }));
    setEnabled((m) => ({ ...m, [p.id]: false }));
    onFlash && onFlash(`Removed ${p.name}`);
  };
  const toggleEnabled = (p) => setEnabled((m) => ({ ...m, [p.id]: !m[p.id] }));

  const installedCount = plugins.filter((p) => installed[p.id]).length;
  const hubState = useHubPlugins({
    onExternal,
    installed: plugins.filter((p) => installed[p.id]).map((p) => ({ id: p.id, v: p.version })), initialJob, initialCheck: updates,
    onInstalled: (p, what) => {
      setUpdated((m) => ({ ...m, [p.id]: p.v }));
      if (what === "install") { setInstalled((m) => ({ ...m, [p.id]: true })); setEnabled((m) => ({ ...m, [p.id]: true })); }
      onFlash && onFlash(hp(what === "install" ? "installed_toast" : "updated_toast", lang, p.name));
    },
    onRemoved: (p) => uninstall(p),
  });

  // Attention = rejected/unregistered (signature/trust) + enabled-but-failing
  // (health error, pulled live from the installed list).
  const healthErrors = plugins
    .filter((p) => installed[p.id] && enabled[p.id] && p.status === "error")
    .map((p) => ({ id: p.id, name: p.name, author: p.author, version: p.version, cat: p.cat,
      reason: "health-error", desc: p.desc,
      detail: { logPath: `/home/tasty/.local/state/tasty/plugins/${p.id}/plugin.log` } }));
  const attention = [...ATTENTION_LIST.filter((p) => !removed.includes(p.id)), ...healthErrors];
  const attentionCount = attention.length;

  // A tab change drops the Installed tab's uninstall confirm: the confirm goes with the tab it is drawn in, so a
  // confirm left on a hidden tab never takes the Esc meant for the one on screen (the Attention tab's Remove confirm).
  // Picking the tab already shown changes no tab, so its confirm stays.
  const pickTab = (value) => { if (value !== tab) { setConfirmId(null); hubState.drop(); } setTab(value); };
  // A filter that takes the selected row out of the list drops what a new selection or another tab does: a version
  // warning not answered and the line of an update that did not go through. So no question out of view takes the Esc
  // or is open again when the row comes back. A running update goes on, and a filter that keeps the row closes nothing.
  const filter = (value) => { if (selVisible && !matches(sel, value)) hubState.drop(); setQ(value); };
  const segProps = (value) => ({ value, on: tab === value, hover: tab !== value && (hoverTab || pointerTab) === value,
    onPick: pickTab, onPointer: setPointerTab });

  const Mono = ({ children }) => (
    <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase",
      letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" }}>{children}</div>
  );

  function detail() {
    if (!sel || !selVisible)
      return (
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-muted)" }}>
          {list.length ? "Select a plugin" : "No plugins to show"}
        </div>
      );
    const isInstalled = installed[sel.id];
    const isOn = enabled[sel.id];
    // A new version Check for updates found, and the update of this plugin while it is asked about, runs or did not work.
    const next = hub && hubState.updates.find((p) => p.id === sel.id);
    const job = hub && hubState.jobOf(sel.id)?.what === "update" ? hubState.jobOf(sel.id) : null;
    return (
      <>
        <div className="tasty-scroll" style={{ flex: 1, overflow: "auto", padding: "var(--tasty-space-lg)",
          display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
          {/* identity */}
          <div style={{ display: "flex", gap: "var(--tasty-space-md)", alignItems: "flex-start" }}>
            <PluginAvatar plugin={sel} size="lg" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
                <span style={{ fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-normal)", color: "var(--tasty-text-primary)" }}>{sel.name}</span>
                <Tag mono>{"v" + sel.version}</Tag>
                {sel.builtin && <Tag>built-in</Tag>}
                {sel.agent && <Tag variant="agent">agent</Tag>}
              </div>
              {/* 2026-10-09 — meta: author(s) · plugin id · homepage link (each optional; id always present) */}
              <div style={{ marginTop: "var(--tasty-space-xs)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)",
                display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
{/* 2026-10-09 b10 — each separator travels WITH the item after it (one nowrap span), so a wrapped item never leaves a dangling · */}
                {[sel.author, sel.id, sel.homepage && <a href={sel.homepage} target="_blank" rel="noreferrer" style={{ color: "var(--tasty-accent-primary-raised)", textDecoration: "underline", textUnderlineOffset: "var(--tasty-plugins-link-underline-offset)" }}>{sel.homepage.replace(/^https?:\/\//, "")}</a>].filter(Boolean).map((part, i) => (
                  <span key={i} style={{ display: "inline-flex", gap: "var(--tasty-space-sm)", whiteSpace: "nowrap" }}>{i > 0 && <span>·</span>}{part}</span>
                ))}
              </div>
            </div>

          </div>

          <p style={{ margin: 0, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", maxWidth: "var(--tasty-measure-lg)" }}>{sel.desc}</p>

          {sel.status === "error" && isInstalled && isOn && (
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-md)",
              borderRadius: "var(--tasty-radius)", fontSize: "var(--tasty-font-size-term-sm)", color: "var(--tasty-accent-danger-raised)",
              background: "var(--tasty-tint-danger-bg)",
              border: "var(--tasty-border-width) solid var(--tasty-tint-danger-border)" }}>
              <Icon name="alertCircle" size="var(--tasty-icon-size-md)" />
              <span>Failed to connect. Check the plugin's configuration in Settings.</span>
            </div>
          )}

          {/* 2026-11-17 — the Permissions section left with plugin permissions. Order: identity · description ·
              (health box) · Command · Surface kinds (when any) · Install path. The column gap (16) is the only
              spacing between sections, so nothing is added where Permissions was. */}
          {sel.cmd && (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
              <Mono>Command</Mono>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-lg)", minHeight: "var(--tasty-settings-row-min-height)",
                borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
                <span style={{ flex: 1, fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-term-sm)", color: "var(--tasty-text-secondary)" }}>{sel.cmd}</span>
                {sel.key && <Kbd keys={kbdKeys(sel.key)} />}
              </div>
            </div>
          )}

          {sel.kinds && sel.kinds.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
              <Mono>Surface kinds</Mono>
              <div style={{ display: "flex", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
                {sel.kinds.map((k) => <Tag key={k} mono>{k}</Tag>)}
              </div>
            </div>
          )}

          {/* 2026-10-07 — install path + log path. Open folder sits on the caption row (right), never on the
              path row, so a long path can't push it out at 720 or 880. Paths wrap at any character
              (break-all), stay selectable — nothing is truncated, so no tooltip is needed. */}
          {isInstalled && (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
                <Mono>Install path</Mono>
                <div style={{ flex: 1 }} />
                <Button variant="secondary" size="sm" leadingIcon={<Icon name="folder" />}>Open folder</Button>
              </div>
              <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)",
                wordBreak: "break-all", userSelect: "text" }}>{`/home/tasty/.local/share/tasty/plugins/${sel.id}`}</span>
              <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)",
                wordBreak: "break-all", userSelect: "text" }}>{`Log: /home/tasty/.local/state/tasty/plugins/${sel.id}/plugin.log`}</span>
            </div>
          )}
        </div>

        {/* action bar */}
        <div ref={barRef} data-hub-job-bar={sel.id} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)",
          borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", flex: "none" }}>
          {isInstalled && confirmId === sel.id && (
            <>
              {/* 2026-10-09 — uninstall confirm REPLACES the bar contents in place. b10: the bar grows with its text (max(text, control 28) + space-md × 2); the note may wrap. */}
              <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-attention-raised)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
                <span style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-primary)" }}>Uninstall {sel.name}?</span>
                <span style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>
                  {sel.builtin ? "Built-in — it won't be installed again on the next launch." : "Its files are removed. Settings stay until you delete them."}
                </span>
                {/* 2026-12-10 — uninstalling asks the system to confirm (plugin_auth.jsx; gallery plugin-uninstall-os-auth) */}
                <NeedsConfirm />
              </div>
              <Button variant="ghost" autoFocus onClick={() => { cancelBack(); setConfirmId(null); }}>Cancel</Button>
              <Button variant="danger" leadingIcon={<DsIcon name="lock" />} onClick={() => uninstallConfirmed(sel)}>Uninstall</Button>
            </>
          )}
          {/* 2026-12-28 — an update made for another Tasty version asks first: the warning takes the bar's place, as the
              uninstall confirm does. While it runs its status takes the switch's place and the bar's buttons are disabled. */}
          {isInstalled && confirmId !== sel.id && next && job?.step === "warn" && (
            <PluginVersionWarning p={next} what="update" lang={lang} autoFocus={!initialJob} onCancel={() => hubState.on.cancel(next)} onGo={() => hubState.on.proceed(next, "update")} />
          )}
          {isInstalled && confirmId !== sel.id && job?.step !== "warn" && (
            <>
              {job ? <div lang={lang} style={{ flex: "1 1 0", minWidth: 0 }}><JobStatus job={job} lang={lang} /></div> : <label style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", cursor: "pointer" }}>
                <Switch checked={isOn} onChange={() => toggleEnabled(sel)} />
                <span style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)" }}>{isOn ? "Enabled" : "Disabled"}</span>
              </label>}
              {!job && <div style={{ flex: 1 }} />}
              {next && <Button variant="secondary" disabled={hubState.running} leadingIcon={<DsIcon name="lock" />} onClick={() => hubState.on.go(next, "update")}>{hp(job && !hubState.running ? "try_again" : "update", lang)}</Button>}
              <Button variant="ghost" leadingIcon={ic.settings} disabled={!!job && hubState.running}
                onClick={() => onConfigure && onConfigure()}>Configure</Button>
              <Button variant="secondary" data-confirm-opener="" disabled={hubState.running} onClick={() => setConfirmId(sel.id)}
                style={hubState.running ? undefined : { color: "var(--tasty-accent-danger-raised)" }}>Uninstall</Button>
            </>
          )}
        </div>
      </>
    );
  }

  return (
    <Scrim onClose={onClose}>
      <div ref={hubState.boxRef} data-plugins-window="" style={{ width: "var(--tasty-plugins-window-width)", height: "var(--tasty-plugins-window-height)", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden",
        boxShadow: "var(--tasty-shadow-modal)" }}>
        {/* header */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", height: "var(--tasty-plugins-header-height)", flex: "none", paddingLeft: "var(--tasty-plugins-header-pad-left)", paddingRight: "var(--tasty-plugins-header-pad-right)",
          borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
          {/* the header ornament reads plugins-header-glyph (accent-decorative, no contrast target), as the app does */}
          {/* plug to title 12 and search to close 16: the header gap is the app's item spacing 8, and the app adds
              hspace(spacing_xs) after the plug and hspace(spacing_sm) before the close button. With no close button
              (osClose) that second space goes too, and the search ends where the button did, at the header's right
              padding */}
          {/* as the app's header (plugins ui.rs): the left group (plug, title, tabs) comes first and the right cluster
              (close when it shows, then the filter on Installed) sits at the right edge. 2026-12-28: four tabs and the
              full filter need more than the app's narrowest window, 720, so the filter gives way first, from
              field-width-lg down to size-120, and at 720 every tab is whole. A web window can be narrower: the left group then takes
              what is left and scrolls sideways (its scrollbar under the tabs, a wheel, or Tab moving focus), so every
              tab stays reachable. The group's box reaches past its place by the ring's reach on all four sides (padding
              taken back by the margin), and focus scrolling keeps that reach clear (scroll padding), so a tab's keyboard
              ring, focus-ring-offset off its box, is not cut at either end. Sideways the reach has 1px more, as the
              scroll offset snaps to whole pixels and can stop up to 1px short. Chrome does not scroll a tab that is
              partly in view when focus reaches it, so the group brings the focused tab fully into view itself. */}
          <div className="tasty-scroll" data-plugins-header-start="" style={{ flex: "1 1 auto", minWidth: 0, overflowX: "auto", overflowY: "hidden", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
            paddingBlock: "calc(1 * var(--tasty-focus-ring-width) + 1 * var(--tasty-focus-ring-offset))", marginBlock: "calc(-1 * var(--tasty-focus-ring-width) + -1 * var(--tasty-focus-ring-offset))",
            paddingInline: "calc(1 * var(--tasty-focus-ring-width) + 1 * var(--tasty-focus-ring-offset) + 1 * var(--tasty-border-width))",
            marginInline: "calc(-1 * var(--tasty-focus-ring-width) + -1 * var(--tasty-focus-ring-offset) + -1 * var(--tasty-border-width))",
            scrollPaddingInline: "calc(1 * var(--tasty-focus-ring-width) + 1 * var(--tasty-focus-ring-offset) + 1 * var(--tasty-border-width))" }}
            onFocus={(e) => e.target.scrollIntoView({ block: "nearest", inline: "nearest" })}>
            <span data-ink-grade="none" data-ink-why="ornament" style={{ display: "inline-flex", flex: "none", color: "var(--tasty-plugins-header-glyph)", marginRight: "var(--tasty-space-xs)" }}>
              <Icon name="plug" size="var(--tasty-icon-size-md)" />
            </span>
            <span style={{ flex: "none", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-bold)", color: "var(--tasty-text-primary)", letterSpacing: "var(--tasty-letter-spacing-ui)" }}>Plugins</span>
            <span style={{ flex: "none", width: "var(--tasty-border-width)", height: "var(--tasty-plugins-header-divider-height)", background: "var(--tasty-separator)", margin: "0 var(--tasty-space-sm)" }} />
            <div style={{ flex: "none", display: "flex", gap: "var(--tasty-plugins-tab-gap)" }}>
              <PluginsSeg {...segProps("installed")} label="Installed" count={installedCount} />
              <PluginsSeg {...segProps("attention")} label="Attention" count={attentionCount} danger />
              {hub && <PluginsSeg {...segProps("hub")} label="Tasty Hub" />}
              <PluginsSeg {...segProps("add")} label="Add plugin" />
            </div>
          </div>
          {/* the shrink weight lets this cluster reach its least width before the tabs start to scroll */}
          <div data-plugins-header-end="" style={{ flex: "0 1000 auto", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "var(--tasty-space-sm)",
            minWidth: tab === "installed" ? (osClose ? "var(--tasty-plugins-filter-min-width)" : "calc(1 * var(--tasty-plugins-filter-min-width) + 2 * var(--tasty-space-sm) + 1 * var(--tasty-control-height))") : "max-content" }}>
            {tab === "installed" && (
              <Input icon={ic.search} placeholder="Filter installed…"
                value={q} onChange={(e) => filter(e.target.value)} style={{ width: "var(--tasty-field-width-lg)", flex: "0 1 auto", minWidth: 0, marginRight: osClose ? undefined : "var(--tasty-space-sm)" }} />
            )}
            {!osClose && (
              <IconButton aria-label="Close" onClick={onClose} style={{ flex: "none" }}>
                <Icon name="close" />
              </IconButton>
            )}
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
          {tab === "add" ? (
            <AddPluginForm
              initial={initialAdd}
              onAdded={(m) => { onFlash && onFlash("Added " + m.name); setTab("installed"); }} />
          ) : tab === "hub" && hub ? (
            <div className="tasty-scroll" style={{ flex: 1, minWidth: 0, overflow: "auto", padding: "var(--tasty-plugins-add-pad-y) var(--tasty-space-xl) var(--tasty-plugins-add-pad-bottom)" }}>
              <div style={{ maxWidth: "var(--tasty-measure-xl)" }}>
                <HubPlugins {...hubState.list} {...hub} lang={lang} avatar={(p) => <PluginAvatar plugin={p} size="sm" />} />
              </div>
            </div>
          ) : tab === "attention" ? (
            <AttentionPanel items={attention} onFlash={onFlash} onConfigure={onConfigure} onRemove={removeAttention} lang={lang} />
          ) : (
          <React.Fragment>
          {/* list: the rows scroll, Check for updates stays under them */}
          <div style={{ width: "var(--tasty-plugins-list-width)", flex: "none", display: "flex", flexDirection: "column", background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <div ref={listRef} className="tasty-scroll" style={{ flex: 1, minHeight: 0, overflow: "auto", padding: "var(--tasty-space-sm)",
            display: "flex", flexDirection: "column", gap: "var(--tasty-plugins-list-row-gap)" }}>
            {list.map((p) => {
              const on = p.id === selId;
              const isOn = installed[p.id] && enabled[p.id];
              const next = hub && hubState.updates.find((u) => u.id === p.id);
              return (
                <div key={p.id} data-installed-row={p.id} tabIndex={-1} onClick={() => pick(p.id)} style={{ display: "flex", alignItems: "center",
                  gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-sm)", borderRadius: "var(--tasty-radius)", cursor: "pointer",
                  background: on ? "var(--tasty-surface-active)" : "transparent",
                  boxShadow: on ? "inset var(--tasty-listctrl-selected-bar-width) 0 0 var(--tasty-listctrl-selected-bar)" : "none" }}>
                  <PluginAvatar plugin={p} size="sm" />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
                      <span style={{ fontSize: "var(--tasty-font-size-body)", color: on ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)",
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
                    </div>
                    <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", color: on ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)",
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {/* old → new takes the whole line, so the version never shortens */}
                      {next ? `v${p.version} → ${next.v}` : <>{p.author} · v{p.version}</>}
                    </div>
                  </div>
                  {/* info ink on mantle; no hue holds 4.5 on the selected fill, so there it is the row ink (RULES.md, text-info) */}
                  {next && <span lang={lang} style={{ flex: "none", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)",
                    color: on ? "var(--tasty-text-on-active)" : "var(--tasty-accent-info-raised)" }}>{hp("update_tag", lang)}</span>}
                  {installed[p.id] ? (
                    !isOn && <span style={{ flex: "none", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)",
                      color: on ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)" }}>off</span>
                  ) : (
                    <span style={{ flex: "none", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)",
                      color: "var(--tasty-text-muted)" }}>{p.cat}</span>
                  )}
                </div>
              );
            })}
            {list.length === 0 && (
              <div lang={installedEmptyLang} style={{ padding: "var(--tasty-space-lg) 0 0", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-muted)" }}>
                {installedEmptyText}
              </div>
            )}
          </div>
          {hub && <UpdateCheck {...hubState.check} lang={lang} disabled={!installedCount || hubState.running} />}
          </div>

          {/* detail */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            {detail()}
          </div>
          </React.Fragment>
          )}
        </div>
      </div>
    </Scrim>
  );
}

const pluginAttentionCount = ATTENTION_LIST.length + PLUGIN_LIST.filter((p) => p.installed && p.status === "error").length;

export { PluginsWindow, PluginsSeg, PluginAvatar, AddPluginBar, TrustBox, ADD_BLOCKED, SAMPLE_MANIFEST, pluginAttentionCount };
