// Tasty Hub supplies a publisher and a link for uncertified plugins. Only Continue hands the selected version
// to the app. The gallery does not fetch the file or change the installed list.
import React from "react";
import { Button, Icon, Tag } from "../../../components/index.js";
import { readExternalUrl } from "./hub_external_model.js";
import { CAPTION, HubDot, HubProgress, HubRow, ONE_LINE } from "./hub_list.jsx";
import { hp, hpReused } from "./hub_plugins_copy.js";
import { StatusLine } from "./plugin_auth.jsx";
import { st } from "./setup_wizard_copy.js";

// The list has no URLs. Only the selected version's details can supply a source.
export const HUB_EXTERNAL_PLUGINS = [
  { id: "org.example.notes", name: "Workspace notes", desc: "Keeps a notebook for each workspace." },
  { id: "org.example.long", name: "Workspace history and session notes for every terminal in a shared development environment",
    publisher: "IndependentToolsForSharedDevelopmentEnvironmentsAndRemoteWorkspaces".repeat(3), desc: "Indexes notes across workspaces." },
  { id: "org.example.userinfo", name: "Log reader", desc: "Highlights warnings in logs." },
  { id: "org.example.idn", name: "Bookshelf", desc: "Searches reference books." },
  { id: "org.example.missing", name: "Bookmarks", desc: "Saves locations in files." },
  { id: "org.example.http", name: "Color picker", desc: "Samples colors from the screen." },
  { id: "org.example.retry", name: "Task timer", desc: "Tracks time spent on tasks." },
  { id: "org.example.offline", name: "Session journal", desc: "Collects shell history by session." },
].map((p) => ({ certified: false, publisher: "Example Tools", v: "1.2.0", ...p }));

const SOURCES = {
  "org.example.notes": "https://files.example/notes/1.2.0",
  "org.example.long": "https://downloads.workspace-tools.example/history/" + "release-notes-and-session-history-".repeat(12),
  "org.example.userinfo": "https://hub.example@other.example/logs",
  "org.example.idn": "https://bücher.example/本",
  "org.example.missing": null,
  "org.example.http": "http://files.example/colors",
  "org.example.retry": "https://files.example/timer",
};

export function externalDetailOf(id, attempt) {
  if (id === "org.example.offline" || (id === "org.example.retry" && attempt === 1)) return { reason: "reason_unreachable" };
  const plugin = HUB_EXTERNAL_PLUGINS.find((p) => p.id === id);
  return { pluginId: id, version: plugin.v, publisher: plugin.publisher, externalUrl: SOURCES[id] };
}

const MONO = { fontFamily: "var(--tasty-font-mono)" };
const BODY = { fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)" };
const TEXT = { ...CAPTION, margin: 0, color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" };
const BUTTONS = { display: "flex", justifyContent: "flex-end", flexWrap: "wrap", gap: "var(--tasty-space-sm)" };
// At most n lines, then an ellipsis. The whole value is in the element's title.
const lines = (n) => ({ display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: n, overflow: "hidden" });

// One line of the table: the label, then the value. When the two do not fit side by side the value goes under the label.
function Field({ name, label, title, style, children }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: "var(--tasty-space-md)", rowGap: "var(--tasty-label-detail-gap)" }}>
      <dt style={{ ...TEXT, flex: "0 0 var(--tasty-remote-label-col)" }}>{label}</dt>
      <dd data-external-field={name} title={title} style={{ ...BODY, flex: "1 1 var(--tasty-plugins-confirm-text-min-width)", minWidth: 0, margin: 0,
        color: "var(--tasty-text-primary)", overflowWrap: "anywhere", ...style }}>{children}</dd>
    </div>
  );
}

// Keep the ASCII host visible even when a long URL hides the authority. The buttons sit on the panel
// below the tint, as in the version warning.
function ExternalWarning({ detail, url, lang, first, onCancel, onContinue }) {
  return (
    <div data-external-warning="" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", paddingTop: "var(--tasty-space-xs)" }}>
      <div role="alert" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-md)",
        borderRadius: "var(--tasty-radius)", background: "var(--tasty-tint-danger-bg)", border: "var(--tasty-border-width) solid var(--tasty-tint-danger-border)" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          <div style={{ ...BODY, display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>
            <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accent-danger)" }}><Icon name="alertCircle" size="var(--tasty-icon-size-md)" /></span>
            <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>{hp("external_title", lang)}</span>
          </div>
          <p style={TEXT}>{hp("external_risk", lang)}</p>
          <p style={TEXT}>{hp("external_verification", lang)}</p>
          <p style={TEXT}>{hp("external_approval", lang)}</p>
        </div>
        <dl style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", margin: 0 }}>
          <Field name="publisher" label={hp("external_publisher", lang)} title={detail.publisher} style={lines(2)}>{detail.publisher}</Field>
          <Field name="id" label={hp("external_id", lang)} style={MONO}>{detail.pluginId}</Field>
          <Field name="version" label={hp("external_version", lang)} style={MONO}>{detail.version}</Field>
          <Field name="host" label={hp("external_host", lang)} style={{ ...MONO, fontWeight: "var(--tasty-font-weight-semibold)" }}>{url.host}</Field>
          <Field name="url" label={hp("external_url", lang)} title={url.href} style={{ ...CAPTION, ...MONO, ...lines(3), color: "var(--tasty-text-secondary)" }}>{url.href}</Field>
        </dl>
      </div>
      <div style={BUTTONS}>
        <Button variant="ghost" size="sm" data-external-cancel="" {...first} onClick={onCancel}>{hpReused("button.cancel", lang)}</Button>
        <Button variant="danger" size="sm" data-external-continue="" onClick={onContinue}>{hp("external_continue", lang)}</Button>
      </div>
    </div>
  );
}

function ExternalUnavailable({ why, lang, first, onClose }) {
  return (
    <div data-external-unavailable={why} style={{ display: "flex", alignItems: "flex-start", flexWrap: "wrap", gap: "var(--tasty-space-sm)", paddingTop: "var(--tasty-space-xs)" }}>
      <div role="alert" style={{ flex: "1 1 var(--tasty-plugins-confirm-text-min-width)", minWidth: 0 }}>
        <StatusLine tone="warning" small>{hp(why === "missing" ? "external_missing" : "external_invalid", lang)}</StatusLine>
      </div>
      <div style={{ ...BUTTONS, marginLeft: "auto" }}>
        <Button variant="ghost" size="sm" data-external-close="" {...first} onClick={onClose}>{hpReused("about.close", lang)}</Button>
      </div>
    </div>
  );
}

function ExternalReadFailed({ reason, lang, first, onCancel, onRetry }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", flexWrap: "wrap", gap: "var(--tasty-space-sm)", paddingTop: "var(--tasty-space-xs)" }}>
      <div role="alert" style={{ flex: "1 1 var(--tasty-plugins-confirm-text-min-width)", minWidth: 0 }}>
        <StatusLine tone="danger" small>{hp("external_read_failed", lang, hp(reason, lang))}</StatusLine>
      </div>
      <div style={{ ...BUTTONS, marginLeft: "auto" }}>
        <Button variant="ghost" size="sm" data-external-cancel="" onClick={onCancel}>{hpReused("button.cancel", lang)}</Button>
        <Button variant="secondary" size="sm" data-external-retry="" {...first} onClick={onRetry}>{hp("try_again", lang)}</Button>
      </div>
    </div>
  );
}

export function ExternalPluginRow({ p, lang = "en", avatar = () => null, locked = false, live = false, showFocus = false, on, focusStyle }) {
  const job = p.job && p.job.what === "external" ? p.job : null;
  const first = { autoFocus: live, style: showFocus ? focusStyle : undefined };
  const url = job?.step === "warn" ? readExternalUrl(job.detail?.externalUrl) : null;
  // An address that cannot be read never reaches the warning.
  const step = url && !url.ok ? "unavailable" : job?.step;
  const cancel = () => on.cancel(p);
  return (
    <HubRow data-hub-plugin={p.id} lead={avatar(p)} name={p.name} summary={p.desc}
      tags={<span style={{ flex: "none", display: "inline-flex", gap: "var(--tasty-space-xs)" }}><Tag variant="danger">{st("plugin_uncertified", lang)}</Tag></span>}
      meta={<>
        <span style={ONE_LINE}>{p.publisher}</span>
        <HubDot />
        <span style={{ flex: "none", ...MONO }}>{p.v}</span>
      </>}
      actions={!step ? <Button variant="secondary" size="sm" data-external-install="" disabled={locked} leadingIcon={<Icon name="link" />} onClick={() => on.external(p)}>{hp("external_install", lang)}</Button>
        : step === "reading" ? <span data-external-reading="" style={{ display: "inline-flex" }}><HubProgress>{hp("external_reading", lang)}</HubProgress></span>
        : null}
      below={step === "readFailed" ? <ExternalReadFailed reason={job.reason} lang={lang} first={first} onCancel={cancel} onRetry={() => on.retryExternal(p)} />
        : step === "warn" ? <ExternalWarning detail={job.detail} url={url} lang={lang} first={first} onCancel={cancel} onContinue={() => on.continueExternal(p)} />
        : step === "unavailable" ? <ExternalUnavailable why={job.why ?? url?.why} lang={lang} first={first} onClose={cancel} />
        : null} />
  );
}
