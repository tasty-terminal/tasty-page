import React from "react";
import { WindowToast } from "../../ui_kits/terminal/overlays/settings_share_parts.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";

// Frames for the settings file and Tasty Hub specimens (settings-share.jsx, settings-hub.jsx).
export const SHARE_LANGS = ["en", "ko", "ja", "zh-Hans"];
const cap = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };
// The Settings content area: bg-panel, as wide as the column gets. A frozen frame takes no keys or presses.
const PANEL = { minWidth: 0, background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" };
export const pair = (label, draw) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", marginBottom: "var(--tasty-space-md)" }}>
    <span className="g-cap" style={cap}>{label}</span>
    <ThemePair render={() => <div inert="" style={PANEL}>{draw()}</div>} />
  </div>
);
// One frame per language, the themes in turn.
export const perLang = (draw, langs = SHARE_LANGS.slice(1)) => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, var(--tasty-measure-lg)), 1fr))", gap: "var(--tasty-space-md)" }}>
    {langs.map((lang, i) => (
      <div key={lang} lang={lang} data-theme={i % 2 ? "latte" : "mocha"} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" }}>
        <span className="g-cap" style={cap}>{lang}</span>
        <div inert="" style={PANEL}>{draw(lang)}</div>
      </div>
    ))}
  </div>
);
// h: only the top of the screen, for a state that shows there.
export const Screen = ({ h, children }) => <div style={{ display: "flex", flexDirection: "column", ...(h ? { height: "var(--tasty-size-320)" } : {}) }}>{children}</div>;
// A popup over the dimmed window. The frame stands for the window, so nothing is drawn under the scrim.
export const Popup = ({ children }) => <div style={{ display: "flex", justifyContent: "center", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>{children}</div>;

// Toasts, one under the other. In a window one shows at a time, over any popup. An entry is a text, for a success, or
// [variant, text].
export const Toaster = ({ list }) => <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-lg)" }}>{list.map((x) => (Array.isArray(x) ? x : ["success", x])).map(([variant, text]) => <WindowToast key={text} still variant={variant}>{text}</WindowToast>)}</div>;

export function CopyTable({ copy }) {
  const td = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", textAlign: "left", verticalAlign: "top", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ borderCollapse: "collapse", minWidth: "100%" }}>
        <thead><tr>{["key", ...SHARE_LANGS].map((h) => <th key={h} style={{ ...td, color: "var(--tasty-text-muted)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{h}</th>)}</tr></thead>
        <tbody>{Object.entries(copy).map(([k, v]) => (
          <tr key={k}><td style={{ ...td, fontFamily: "var(--tasty-font-mono)" }}>{k}</td>{SHARE_LANGS.map((l) => <td key={l} lang={l} style={{ ...td, fontFamily: "var(--tasty-font-ui)" }}>{v[l]}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
