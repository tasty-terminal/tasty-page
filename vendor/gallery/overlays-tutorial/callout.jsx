import React from "react";
import { Button } from "../../components/index.js";

// The faux app, the marker, the scrim and the plain 244 callout that every tutorial specimen shares.

// ── faux app shell the overlays float above ──
export function App({ children, activeWs = 0 }) {
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex" }}>
      <div style={{ width: 116, flex: "none", background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)", padding: "10px 8px" }}>
        {["web", "api", "db"].map((w, i) => (
          <div key={w} style={{ height: 22, borderRadius: "var(--tasty-radius-sm)", display: "flex", alignItems: "center", gap: 6, padding: "0 6px", marginBottom: 3,
            background: i === activeWs ? "var(--tasty-surface-active)" : "transparent", color: i === activeWs ? "var(--tasty-text-on-active)" : "var(--tasty-text-muted)", fontSize: 11 }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--tasty-accent-success)", flex: "none" }} />{w}
          </div>
        ))}
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div style={{ height: 24, flex: "none", display: "flex", background: "var(--tasty-bg-panel)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          {["zsh", "logs", "vim"].map((t, i) => (
            <div key={t} style={{ display: "flex", alignItems: "center", padding: "0 12px", fontSize: 11, borderRight: "var(--tasty-border-width) solid var(--tasty-separator)",
              background: i === 0 ? "var(--tasty-surface-terminal-focused-bg)" : "transparent", color: i === 0 ? "var(--tasty-text-primary)" : "var(--tasty-text-muted)" }}>{t}</div>
          ))}
        </div>
        <div data-terminal-content="" style={{ flex: 1, background: "var(--tasty-surface-terminal-focused-bg)", color: "var(--tasty-text-muted)", fontFamily: "var(--tasty-font-mono)", fontSize: 11, padding: "10px 12px" }}>
          <div data-audit-exempt="terminal-attributes" style={{ opacity: 0.5 }}>$ kubectl get pods -n prod</div>
        </div>
        <div style={{ height: 20, flex: "none", background: "var(--tasty-bg-sidebar)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }} />
      </div>
      {children}
    </div>
  );
}

const ring = { position: "absolute", borderRadius: "var(--tasty-radius)", pointerEvents: "none", border: "var(--tasty-focus-ring-width) solid var(--tasty-accent-primary)" };
const glowShadow = "0 0 0 3px var(--tasty-tutorial-marker-glow-inner), 0 0 16px 2px var(--tasty-tutorial-marker-glow-outer)";

export function Marker({ style, kind = "ring" }) {
  const s = { ...ring, ...style };
  if (kind === "glow") s.boxShadow = glowShadow;
  return <div style={s} />;
}

export function Scrim() { return <div style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)", pointerEvents: "none" }} />; }

// ── Callout ──
// Every callout here is the ko copy, so its buttons read the app's ko values: tutorial.btn_skip, btn_back, btn_next.
// As the app's callout.rs, btn_skip is a ghost Sm button, btn_back a secondary Sm and btn_next a primary Sm.
// The ghost sits on the raised callout, so it takes ground="raised" (button-ghost-raised-fg). The app's callout.rs passes
// no ground and gets the panel ink, button-ghost-fg, which is 4.05:1 on raised in Latte: the app should pass the raised ground.
export const CALLOUT_KO = { skip: "목록", back: "이전", next: "다음" };
export const CALLOUT_EN = { skip: "Topics", back: "Back", next: "Next" };

// media: an optional static picture between the title and the body (the remote lesson's cropped screenshot).
export function Callout({ tail = "up", step, total = 5, title, body, media, first, labels = CALLOUT_KO, style }) {
  const base = {
    position: "absolute", width: 244, background: "var(--tasty-surface-raised)",
    border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)",
    boxShadow: "var(--tasty-shadow-modal)", padding: "var(--tasty-space-md) var(--tasty-space-lg)", zIndex: 3, ...style,
  };
  const tailBase = { position: "absolute", width: 12, height: 12, background: "var(--tasty-surface-raised)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", transform: "rotate(45deg)" };
  const tailPos = {
    up:    { top: -7, left: 28, borderRight: 0, borderBottom: 0 },
    down:  { bottom: -7, left: 28, borderLeft: 0, borderTop: 0 },
    left:  { left: -7, top: 24, borderTop: 0, borderRight: 0 },
    right: { right: -7, top: 24, borderBottom: 0, borderLeft: 0 },
  }[tail];
  return (
    <div style={base}>
      <div style={{ ...tailBase, ...tailPos }} />
      <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10, color: "var(--tasty-accent-primary-raised)", fontWeight: 600 }}>{step} / {total}</div>
      <h4 style={{ margin: "4px 0 6px", fontSize: 13, color: "var(--tasty-text-primary)", fontWeight: 600 }}>{title}</h4>
      {media && <div style={{ marginBottom: "var(--tasty-space-sm)" }}>{media}</div>}
      <p style={{ margin: "0 0 var(--tasty-space-md)", fontSize: 11, color: "var(--tasty-text-secondary-raised)", lineHeight: "var(--tasty-line-height-ui)" }}>{body}</p>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <div style={{ display: "flex", gap: 4, marginRight: "auto" }}>
          {Array.from({ length: total }).map((_, i) => (
            <span key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: i === step - 1 ? "var(--tasty-accent-primary)" : "var(--tasty-surface-active)" }} />
          ))}
        </div>
        <Button size="sm" variant="ghost" ground="raised">{labels.skip}</Button>
        {!first && <Button size="sm">{labels.back}</Button>}
        <Button size="sm" variant="primary">{labels.next}</Button>
      </div>
    </div>
  );
}
