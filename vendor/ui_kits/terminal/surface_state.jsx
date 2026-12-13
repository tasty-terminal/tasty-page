import React from "react";
import { Button, Icon, Spinner } from "../../components/index.js";
import { surfaceBed, SurfaceFocusEdge } from "./surface_focus.jsx";
import { stateCopy } from "./surface_state_copy.js";

// Surface state screens: what a surface shows in place of its content while the content is not drawn here. They are
// one widget, the explorer and image state screen (tasty-ui-widgets state_screen): a glyph, a title, an optional
// body line, an optional summary line and an optional button row, centred and stacked space-sm apart, the button row
// space-xs further down. The glyph is the 16 icon drawn at 1.6×. Title body 13, balanced wrap. Body caption 11,
// text-muted, balanced, at most surface-state-line-width 200 wide. The summary line is caption 11, text-muted, 200 wide,
// in mono when it is a path, a URL or a host and in the UI face when it is a word (a kind name). A region under
// explorer-state-compact-below 120 takes the compact row: the glyph unscaled, the title on one line ending in …, the
// body and summary moved to the title's tooltip, the buttons kept.
//
// The screen sits where the content would: on a bed kind (terminal, markdown, explorer, image, workflow) on the bed for
// the focus state; on an edge kind (html, a plugin webview, a plugin mesh) on base under the focus edge, as the
// webview chrome tiles do, and the native page is hidden while the screen shows.
//
// state: "minimized" | "disconnected" | "off" | "error" | "loading"
const EDGE_KINDS = new Set(["html", "plugin-webview", "plugin-mesh"]);
export const isEdgeKind = (kind) => EDGE_KINDS.has(kind);

const lineS = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-muted)",
  maxWidth: "var(--tasty-surface-state-line-width)", textWrap: "balance" };

export function Glyph({ name, spinner, color, scaled = true }) {
  const g = spinner
    ? <Spinner size="var(--tasty-icon-size-md)" />
    : <Icon name={name} size="var(--tasty-icon-size-md)" />;
  return <span style={{ display: "inline-flex", flex: "none", color, transform: scaled ? "scale(1.6)" : undefined }}>{g}</span>;
}

// The progress bar of a Loading that reports progress: Progress's track and fill, as wide as the summary line.
export function StateProgress({ value, width = "var(--tasty-surface-state-line-width)" }) {
  return (
    <span role="progressbar" aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}
      style={{ display: "block", width, maxWidth: "100%", height: "var(--tasty-progress-height)", borderRadius: "var(--tasty-progress-radius)",
        background: "var(--tasty-progress-track-bg)", overflow: "hidden", flex: "none" }}>
      <span style={{ display: "block", width: `${value * 100}%`, height: "100%", background: "var(--tasty-progress-fill-bg)" }} />
    </span>
  );
}

// One state screen in the region it is given (the parent sizes it). compact: the region is under 120 tall.
export function StateScreen({ glyph, spinner, glyphColor = "var(--tasty-text-muted)", title, titleColor = "var(--tasty-text-secondary)",
  body, summary, summaryMono = true, progress, actions, compact = false }) {
  if (compact) {
    const tip = [body, summary].filter(Boolean).join("\n") || undefined;
    return (
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: "var(--tasty-space-xs)", padding: "0 var(--tasty-space-sm)", boxSizing: "border-box" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0, maxWidth: "100%" }}>
          <Glyph name={glyph} spinner={spinner} color={glyphColor} scaled={false} />
          {title && <span title={tip} style={{ minWidth: 0, fontSize: "var(--tasty-font-size-body)", color: titleColor, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{title}</span>}
          {actions && <span style={{ display: "flex", flex: "none", gap: "var(--tasty-space-xs)" }}>{actions}</span>}
        </div>
        {progress != null && <StateProgress value={progress} />}
      </div>
    );
  }
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
      gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-lg)", boxSizing: "border-box", textAlign: "center", overflow: "hidden" }}>
      <Glyph name={glyph} spinner={spinner} color={glyphColor} />
      {title && <div style={{ fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: titleColor, textWrap: "balance", marginTop: "var(--tasty-space-xs)" }}>{title}</div>}
      {progress != null && <StateProgress value={progress} />}
      {body && <div style={lineS}>{body}</div>}
      {summary && <div style={{ ...lineS, fontFamily: summaryMono ? "var(--tasty-font-mono)" : "var(--tasty-font-ui)", overflowWrap: "anywhere", textWrap: "wrap" }}>{summary}</div>}
      {actions && <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "var(--tasty-space-sm)", marginTop: "var(--tasty-space-xs)" }}>{actions}</div>}
    </div>
  );
}

// The Loading card that floats over dimmed content: raised, 1px border, no shadow (it stays inside the region it
// covers), spinner 16 and the text on one line, the progress bar under them. The text ends in … when the region is too
// narrow, with the whole text as its tooltip.
export function LoadingCard({ text, progress }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "stretch", gap: "var(--tasty-space-sm)", minWidth: 0,
      maxWidth: "min(var(--tasty-measure-sm), calc(100% - 2 * var(--tasty-space-lg)))", boxSizing: "border-box",
      padding: "var(--tasty-surface-state-card-padding)", background: "var(--tasty-surface-state-card-bg)",
      border: "var(--tasty-border-width) solid var(--tasty-surface-state-card-border)", borderRadius: "var(--tasty-radius)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
        <Spinner size="var(--tasty-icon-size-md)" />
        {text && <span title={text} style={{ minWidth: 0, fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-surface-state-card-fg)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{text}</span>}
      </div>
      {progress != null && <StateProgress value={progress} />}
    </div>
  );
}

// The dimmed overlay: content stays drawn and keeps its shape under surface-state-dim-bg, the card at the centre.
// children: the content under it (marked under-scrim, as the check cannot see a ground under a laid-over sibling).
export function LoadingOverlayDim({ text, progress, children }) {
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div data-audit-exempt="under-scrim" style={{ position: "absolute", inset: 0, display: "flex" }}>{children}</div>
      <div style={{ position: "absolute", inset: 0, background: "var(--tasty-surface-state-dim-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <LoadingCard text={text} progress={progress} />
      </div>
    </div>
  );
}

// What each state screen reads. summary: the cwd (terminal, explorer), the document path or URL (markdown, html,
// image), or, for a kind with neither, its display name in the UI face. host: the attach profile name (the host text
// rule), or attach.mirror_pill_label in the UI face when there is no profile name.
export function stateScreenProps(state, { lang = "en", summary, summaryMono = true, host = "work-laptop", error, loadingText, progress,
  canShow = true, reverse = false, onAction } = {}) {
  const t = (k) => stateCopy(`surface_state.${k}`, lang);
  const btn = (k) => <Button key={k} size="sm" variant="secondary" onClick={onAction ? () => onAction(k) : undefined}>{t(k)}</Button>;
  switch (state) {
    case "minimized": {
      const acts = [canShow && btn("show_screen"), reverse && btn("stop_remote_display")].filter(Boolean);
      return { glyph: "eyeOff", title: t("minimized_title"), body: t("minimized_body"), summary, summaryMono, actions: acts.length ? acts : null };
    }
    case "disconnected":
      return { glyph: "globeOff", title: t("disconnected_title"), body: t("disconnected_body"), summary: host, summaryMono: host !== "Remote" };
    case "off":
      return { glyph: "power", title: t("off_title"), body: t("off_body"), summary, summaryMono, actions: [btn("turn_on")] };
    case "error":
      return { glyph: "alertTriangle", glyphColor: "var(--tasty-surface-state-error-fg)", title: t("create_failed_title"), titleColor: "var(--tasty-surface-state-error-fg)", summary: error };
    case "loading":
      return { spinner: true, glyphColor: "var(--tasty-spinner-indicator)", title: loadingText, progress };
    default:
      return {};
  }
}

// A surface showing a state screen: its bed (or base under the focus edge on an edge kind) and the screen.
// overlay: draw children (the live content) dimmed with the Loading card over it instead of a state screen.
export function SurfaceState({ kind = "terminal", focused = true, state, w = 360, h = 220, lang = "en", overlay, children, ...opts }) {
  const edge = isEdgeKind(kind);
  const compact = h < 120;
  const props = stateScreenProps(state, { lang, ...opts });
  return (
    <div lang={lang} style={{ position: "relative", width: w, height: h, flex: "none", display: "flex", flexDirection: "column", overflow: "hidden",
      background: edge ? "var(--tasty-bg-panel)" : surfaceBed(focused) }}>
      {edge && <SurfaceFocusEdge focused={focused} />}
      <div style={{ position: "relative", flex: 1, minHeight: 0 }}>
        {overlay ? <LoadingOverlayDim text={opts.loadingText} progress={opts.progress}>{children}</LoadingOverlayDim> : <StateScreen {...props} compact={compact} />}
      </div>
    </div>
  );
}
