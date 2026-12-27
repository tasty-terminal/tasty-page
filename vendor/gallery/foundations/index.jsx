import React from "react";
import { PageStates } from "../parts/specimen.jsx";
import { STATES } from "./states.jsx";
import { Icon as FIcon, Button, Tag, StatusDot, Input, Badge } from "../../components/index.js";
import { Section, Spec, Stage, Cluster, Meta, Note, Do, Dont } from "../parts/specimen.jsx";
import shareEn from "../../share/tasty-share-en.png";
import shareKo from "../../share/tasty-share-ko.png";
import shareJa from "../../share/tasty-share-ja.png";
import shareZhHans from "../../share/tasty-share-zh-Hans.png";
import { BrandSection } from "./brand.jsx";
import { PaletteSection } from "./palette.jsx";
import { SemanticElevationSpec, OverlayStatesSpec, AccentMapSpec, AnsiSixteenSpec } from "./color-specs.jsx";
import { LabelFamilySpec, MonospaceSpec, UiSansSpec, WeightsSpec } from "./type-specs.jsx";
import { GridSpec, HeightsSpec, MotionSpec } from "./shape-specs.jsx";
import { ThemeNotFoundModal } from "../../ui_kits/terminal/overlays/info_modal.jsx";
import { SettingsWindow as Kit_SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";

const noop = () => {};

// Tasty Gallery — Foundations. The single reference for brand, color, type and spacing.
// A token is shown in the context that consumes it, and every swatch or step carries
// what it is for. The raw palette is the exception: tier 1 is the subject there.





const NAV = [
  { id: "brand", label: "Brand" },
  { id: "palette", label: "Color — raw palette" },
  { id: "elevation", label: "Color — elevation" },
  { id: "floating", label: "Elevation — floating surfaces" },
  { id: "text", label: "Color — text" },
  { id: "accents", label: "Color — accent roles" },
  { id: "terminal", label: "Color — terminal / ANSI" },
  { id: "type", label: "Type" },
  { id: "spacing", label: "Spacing" },
  { id: "shape", label: "Radius · border · motion" },
  { id: "uiscale", label: "UI scale" },
  { id: "rolegaps", label: "Role gaps — settled" },
  { id: "share", label: "Share image" },
];

// ── the share images, one per site language; alt is the landing title of that language ──
const SHARE_IMAGES = [
  { image: shareEn, lang: "en", alt: "A terminal to your taste." },
  { image: shareKo, lang: "ko", alt: "입맛에 맞게 쓰는 터미널, Tasty." },
  { image: shareJa, lang: "ja", alt: "好みに合わせて使えるターミナル、Tasty。" },
  { image: shareZhHans, lang: "zh-Hans", alt: "按偏好使用的终端，Tasty。" },
];

// ── a share image at the width it is judged at, 400px in a link preview, up to half size ──
function ShareImage({ image, lang, alt, width }) {
  return (
    <img src={image.src ?? image} lang={lang} alt={alt} width={1200} height={630}
      style={{ display: "block", width, maxWidth: "100%", height: "auto", border: "var(--tasty-border-width) solid var(--tasty-border-default)" }} />
  );
}

// ── a labelled surface tile (token + what uses it) ──
function Tile({ bg, name, role, dark }) {
  return (
    <div style={{ background: bg, border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)",
      padding: "11px 13px", minWidth: 168 }}>
      <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11.5, color: "var(--tasty-text-primary)" }}>{name}</div>
      <div className="g-cap" style={{ fontSize: 11.5, color: "var(--tasty-text-muted)", marginTop: 3 }}>{role}</div>
    </div>
  );
}

// ── the two floating-surface shadows, shown on the surfaces that own them ──
function FloatMenu() {
  return (
    <div style={{ width: 180, background: "var(--tasty-surface-raised)", border: "1px solid var(--tasty-border-strong)",
      borderRadius: "var(--tasty-radius)", padding: 4, boxShadow: "var(--tasty-shadow-popover)" }}>
      {["Split pane", "New tab", "Rename…"].map((l, i) => (
        <div key={l} style={{ height: 28, display: "flex", alignItems: "center", padding: "0 8px", fontSize: 13,
          borderRadius: "var(--tasty-radius-sm)", color: i === 0 ? "var(--tasty-menu-item-fg-hover)" : "var(--tasty-menu-item-fg)",
          background: i === 0 ? "var(--tasty-menu-item-bg-hover)" : "transparent" }}>{l}</div>
      ))}
    </div>
  );
}

function FloatModal() {
  return (
    <div style={{ position: "relative", width: 300, height: 148, background: "var(--tasty-scrim-bg)",
      borderRadius: "var(--tasty-radius)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ width: 220, background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)",
        borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)" }}>
        <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--tasty-separator)", fontSize: 13, fontWeight: 600 }}>Delete workspace</div>
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: "8px 14px" }}>
          <Button variant="ghost" size="sm">Cancel</Button>
          <Button variant="danger" size="sm">Delete</Button>
        </div>
      </div>
    </div>
  );
}

function ElevationStack() {
  // a true nested composition: chrome → panel → card → row
  return (
    <div style={{ background: "var(--tasty-bg-app)", border: "1px solid var(--tasty-border-default)",
      borderRadius: "var(--tasty-radius)", padding: 14, width: 360 }}>
      <Lbl tok="--tasty-bg-app">window chrome / deepest</Lbl>
      <div style={{ background: "var(--tasty-bg-sidebar)", border: "1px solid var(--tasty-border-default)",
        borderRadius: "var(--tasty-radius)", padding: 12, marginTop: 8 }}>
        <Lbl tok="--tasty-bg-sidebar">sidebars, side panels</Lbl>
        <div style={{ background: "var(--tasty-bg-panel)", border: "1px solid var(--tasty-border-default)",
          borderRadius: "var(--tasty-radius)", padding: 12, marginTop: 8 }}>
          <Lbl tok="--tasty-bg-panel">primary content panels</Lbl>
          <div style={{ background: "var(--tasty-surface-raised)", border: "1px solid var(--tasty-border-strong)",
            borderRadius: "var(--tasty-radius)", padding: 8, marginTop: 8 }}>
            <Lbl tok="--tasty-surface-raised" raised>cards, inputs, menus</Lbl>
            <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 2 }}>
              <div style={{ background: "var(--tasty-surface-hover)", borderRadius: "var(--tasty-radius-sm)", padding: "5px 8px",
                fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-on-active)" }}>--tasty-surface-hover · hovered row</div>
              <div style={{ background: "var(--tasty-surface-active)", borderRadius: "var(--tasty-radius-sm)", padding: "5px 8px",
                fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-on-active)" }}>--tasty-surface-active · selected row</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
function Lbl({ tok, raised, children }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11.5, color: "var(--tasty-text-primary)" }}>{tok}</span>
      <span className="g-cap" style={{ fontSize: 11, color: raised ? "var(--tasty-text-muted-raised)" : "var(--tasty-text-muted)" }}>{children}</span>
    </div>
  );
}

// ── accent role row: name + live usage ──
function AccentRow({ tok, color, role, demo }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "16px 150px 1fr", alignItems: "center", gap: 13,
      padding: "9px 0", borderBottom: "1px solid var(--tasty-separator)" }}>
      <span style={{ width: 16, height: 16, borderRadius: "var(--tasty-radius-sm)", background: color,
        border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} />
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 12, color: "var(--tasty-text-primary)" }}>{tok}</span>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <span className="g-cap" style={{ fontSize: 12.5, color: "var(--tasty-text-secondary)", width: 168, flex: "none" }}>{role}</span>
        <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>{demo}</span>
      </div>
    </div>
  );
}

// ── spacing demo: real usage on the 4px grid ──
function SpaceUse({ token, px, usedFor, children }) {
  return (
    <div style={{ borderBottom: "1px solid var(--tasty-separator)", padding: "16px 0" }}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, marginBottom: 10 }}>
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 12.5, color: "var(--tasty-text-primary)" }}>{token}</span>
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-accent-info-raised)" }}>{px}</span>
        <span className="g-cap" style={{ fontSize: 12, color: "var(--tasty-text-muted)" }}>used for {usedFor}</span>
      </div>
      <div style={{ position: "relative" }}>
        <div className="gridover" style={{ borderRadius: 2 }} />
        {children}
      </div>
    </div>
  );
}

function typeScaleRow(size, tok, weight, role, sample) {
  return (
    <div key={tok} style={{ display: "grid", gridTemplateColumns: "150px 1fr", alignItems: "baseline", gap: 16,
      padding: "9px 0", borderBottom: "1px solid var(--tasty-separator)" }}>
      <div>
        <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11.5, color: "var(--tasty-text-primary)" }}>{tok}</div>
        <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10.5, color: "var(--tasty-text-muted)", marginTop: 2 }}>{size} · {weight}</div>
      </div>
      <div>
        <div style={{ fontSize: size, fontWeight: weight, color: "var(--tasty-text-primary)", lineHeight: 1.3 }}>{sample}</div>
        <div className="g-cap" style={{ fontSize: 11.5, color: "var(--tasty-text-muted)", marginTop: 3 }}>{role}</div>
      </div>
    </div>
  );
}

// ── terminal / ANSI palette ──
// The 16 SGR colors a terminal cell paints with, plus the four state-fill
// tokens. These are TERMINAL CONTENT colors, distinct from the UI accent roles.
const ANSI_NORMAL = [
  ["--tasty-ansi-black", "30"], ["--tasty-ansi-red", "31"], ["--tasty-ansi-green", "32"], ["--tasty-ansi-yellow", "33"],
  ["--tasty-ansi-blue", "34"], ["--tasty-ansi-magenta", "35"], ["--tasty-ansi-cyan", "36"], ["--tasty-ansi-white", "37"],
];
const ANSI_BRIGHT = [
  ["--tasty-ansi-bright-black", "90"], ["--tasty-ansi-bright-red", "91"], ["--tasty-ansi-bright-green", "92"], ["--tasty-ansi-bright-yellow", "93"],
  ["--tasty-ansi-bright-blue", "94"], ["--tasty-ansi-bright-magenta", "95"], ["--tasty-ansi-bright-cyan", "96"], ["--tasty-ansi-bright-white", "97"],
];

function AnsiRow({ tok, sgr }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "16px 1fr auto", alignItems: "center", gap: 10,
      padding: "7px 2px", borderBottom: "1px solid var(--tasty-separator)" }}>
      <span style={{ width: 16, height: 16, borderRadius: "var(--tasty-radius-sm)", background: `var(${tok})`,
        border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} />
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11.5, color: "var(--tasty-text-primary)",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{tok.replace("--tasty-", "")}</span>
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10.5, color: "var(--tasty-text-muted)" }}>SGR {sgr}</span>
    </div>
  );
}
function AnsiCol({ heading, rows }) {
  return (
    <div>
      <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10, textTransform: "uppercase",
        letterSpacing: ".06em", color: "var(--tasty-text-muted)", marginBottom: 4 }}>{heading}</div>
      {rows.map(([tok, sgr]) => <AnsiRow key={tok} tok={tok} sgr={sgr} />)}
    </div>
  );
}
// state fill rendered onto a faux terminal line
// A word with the line a terminal cell draws. One thickness for every kind; the browser draws the pattern.
function CellLine({ kind = "solid", line = "underline", color, style, children }) {
  return <span style={{ textDecorationLine: line, textDecorationStyle: kind, textDecorationThickness: "var(--tasty-border-width)", textUnderlineOffset: "var(--tasty-border-width)", textDecorationColor: color, ...style }}>{children}</span>;
}
// A hidden (SGR 8) run: the cells keep their width and the overlay fill, and draw no glyph.
const HIDDEN_RUN = "\u00a0".repeat(6);
function CellLinesFrame({ label, th, focused, kinds, sgr, overlap, hidden }) {
  const bed = focused ? "var(--tasty-surface-bed-focused)" : "var(--tasty-surface-bed-unfocused)";
  const ink = focused ? "var(--tasty-surface-terminal-focused-fg)" : "var(--tasty-surface-terminal-unfocused-fg)";
  const cap = { fontSize: 11, color: "var(--tasty-text-muted)", marginTop: 6 };
  const row = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-md)" };
  return (
    <div data-theme={th} style={{ flex: "1 1 40%", minWidth: 0, padding: "8px 12px", background: bed, borderRadius: "var(--tasty-radius)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-term)", lineHeight: "var(--tasty-line-height-term)", color: ink }}>
      <div className="g-cap" style={{ ...cap, marginTop: 0 }}>{label}</div>
      <div className="g-cap" style={cap}>{kinds}</div>
      <div data-terminal-content="" style={row}>
        <CellLine>single</CellLine>
        <CellLine kind="double">double</CellLine>
        <CellLine kind="wavy">curly</CellLine>
        <CellLine kind="dotted">dotted</CellLine>
        <CellLine kind="dashed">dashed</CellLine>
        <CellLine line="line-through">strike</CellLine>
        <CellLine line="overline">over</CellLine>
      </div>
      <div className="g-cap" style={cap}>{sgr}</div>
      <div data-terminal-content="" style={row} data-audit-exempt="terminal-attributes">
        <CellLine color="var(--tasty-ansi-red)">default</CellLine>
        <CellLine color="var(--tasty-ansi-red)" style={{ background: "var(--tasty-selection-bg)", color: "var(--tasty-text-on-active)" }}>selected</CellLine>
        <CellLine color="var(--tasty-ansi-red)" style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-text-primary)" }}>match</CellLine>
        <span style={{ background: "var(--tasty-selection-bg)" }}><CellLine color="var(--tasty-ansi-red)" style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-search-match-selected-fg)" }}>selected match</CellLine></span>
        <CellLine color="var(--tasty-ansi-red)" style={{ color: `color-mix(in srgb, ${ink} 50%, ${bed})` }}>dim</CellLine>
        <CellLine color="var(--tasty-ansi-red)" style={{ background: ink, color: bed }}>reverse</CellLine>
      </div>
      <div className="g-cap" style={cap}>{overlap}</div>
      <div data-terminal-content="" style={row}>
        <CellLine style={{ background: "var(--tasty-selection-bg)", color: "var(--tasty-text-on-active)" }}>selected</CellLine>
        <CellLine style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-text-primary)" }}>match</CellLine>
        <CellLine style={{ background: "var(--tasty-search-match-active-bg)", color: focused ? "var(--tasty-search-match-active-fg)" : "var(--tasty-search-match-active-unfocused-fg)" }}>active</CellLine>
        <span style={{ background: "var(--tasty-selection-bg)" }}><CellLine style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-search-match-selected-fg)" }}>selected match</CellLine></span>
        <span style={{ background: "var(--tasty-selection-bg)" }}><CellLine style={{ background: "var(--tasty-search-match-active-selected-bg)", color: "var(--tasty-search-match-selected-fg)" }}>selected active</CellLine></span>
        <CellLine style={{ background: "var(--tasty-vi-cursor-bg)", color: "var(--tasty-vi-cursor-fg)" }}>vi</CellLine>
        <span style={{ background: "var(--tasty-vi-cursor-bg)" }}><CellLine style={{ background: "var(--tasty-search-match-active-bg)", color: "var(--tasty-search-match-selected-fg)" }}>active vi</CellLine></span>
        {focused && <CellLine style={{ background: ink, color: bed }}>block</CellLine>}
        {focused && <span style={{ background: ink }}><CellLine style={{ background: "var(--tasty-search-match-active-bg)", color: "var(--tasty-search-match-selected-fg)" }}>active block</CellLine></span>}
        <CellLine color="var(--tasty-accent-primary-raised)" style={{ background: "var(--tasty-selection-bg)", color: "var(--tasty-text-on-active)" }}>link</CellLine>
      </div>
      <div className="g-cap" style={cap}>{hidden}</div>
      <div data-terminal-content="" style={row}>
        <span>selected <span style={{ background: "var(--tasty-selection-bg)" }}>{HIDDEN_RUN}</span></span>
        <span>match <span style={{ background: "var(--tasty-search-match-bg)" }}>{HIDDEN_RUN}</span></span>
        <span>active <span style={{ background: "var(--tasty-search-match-active-bg)" }}>{HIDDEN_RUN}</span></span>
        <span>selected match <span style={{ background: "var(--tasty-selection-bg)" }}><span style={{ background: "var(--tasty-search-match-bg)" }}>{HIDDEN_RUN}</span></span></span>
        <span>selected active <span style={{ background: "var(--tasty-selection-bg)" }}><span style={{ background: "var(--tasty-search-match-active-selected-bg)" }}>{HIDDEN_RUN}</span></span></span>
        <span>vi <span style={{ background: "var(--tasty-vi-cursor-bg)" }}>{"\u00a0"}</span></span>
        {focused && <span>block <span style={{ background: ink }}>{"\u00a0"}</span></span>}
        <span>link <CellLine color="var(--tasty-accent-primary-raised)" style={{ background: "var(--tasty-selection-bg)" }}>{HIDDEN_RUN}</CellLine></span>
      </div>
    </div>
  );
}
function Hi({ tok, children }) {
  return <span style={{ background: `var(${tok})`, color: tok.includes("match-active") ? "var(--tasty-search-match-active-fg)" : tok.includes("selection") ? "var(--tasty-text-on-active)" : "var(--tasty-text-primary)", borderRadius: 2, padding: "0 1px" }}>{children}</span>;
}
function SemRow({ tok, role }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "16px 1fr", alignItems: "center", gap: 10, padding: "6px 0",
      borderBottom: "1px solid var(--tasty-separator)" }}>
      <span style={{ width: 16, height: 16, borderRadius: "var(--tasty-radius-sm)", background: `var(${tok})`,
        border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} />
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
        <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11.5, color: "var(--tasty-text-primary)" }}>{tok.replace("--tasty-", "")}</span>
        <span className="g-cap" style={{ fontSize: 11.5, color: "var(--tasty-text-muted)" }}>{role}</span>
      </div>
    </div>
  );
}

function Foundations() {
  return (
    <>
      <BrandSection />
      <PaletteSection />

      {/* ELEVATION */}
      <Section id="elevation" title="Color — elevation (surface ramp)">
        <Spec id="depth-reads-through-surface-tint-never-shadow" title="Depth reads through surface tint, never shadow"
          when={<>Nothing inside the page casts a shadow. Only floating surfaces use shadows and shadow tokens (next section). Move one step up the ramp for each nested container. A card on a panel uses <b>--tasty-surface-raised</b> on <b>--tasty-bg-panel</b>.</>}>
          <Stage variant="solo center">
            <ElevationStack />
          </Stage>
          <Meta
            specs={[["ramp order", <>crust→mantle→base→surface0→1→2</>], ["border", <>crust, mantle and base use 1px <span className="tok">--tasty-border-default</span>, raised uses 1px <span className="tok">--tasty-border-strong</span></>], ["shadow", "none in the page; floating surfaces only"]]}
            tokens={[
              { tok: "--tasty-bg-app", use: "window", color: "var(--tasty-bg-app)" },
              { tok: "--tasty-bg-sidebar", use: "sidebar", color: "var(--tasty-bg-sidebar)" },
              { tok: "--tasty-bg-panel", use: "content", color: "var(--tasty-bg-panel)" },
              { tok: "--tasty-surface-raised", use: "cards", color: "var(--tasty-surface-raised)" },
              { tok: "--tasty-surface-hover", use: "hover row", color: "var(--tasty-surface-hover)" },
              { tok: "--tasty-surface-active", use: "selected", color: "var(--tasty-surface-active)" },
            ]} />
          <Do><b>Do</b> tint up exactly one ramp step each time you nest a container.</Do>
          <Dont><b>Don't</b> add a <code>box-shadow</code> to cards or panels — only floating surfaces use shadow (next section).</Dont>
        </Spec>
        <SemanticElevationSpec />
        <OverlayStatesSpec />
      </Section>

      {/* FLOATING SURFACES — the two-shadow exception */}
      <Section id="floating" title="Elevation — floating surfaces (the two shadows)">
        <Spec id="two-shadows-and-the-rule-that-picks-one" title="Two shadows, and the rule that picks one"
          when={<>In-page depth is tint. A surface that <b>leaves the page</b> gets a shadow, and there are exactly two — no third value, no per-component shadow. The rule is the surface's relationship to the ground: <b>anchored and scrim-less</b> (it floats over live content it doesn't own) takes <b>--tasty-shadow-popover</b>; <b>centered and scrim-backed</b> (it owns the viewport) takes <b>--tasty-shadow-modal</b> — <i>and</i> the scrim. The scrim dims the ground but draws no edge, so on a dark theme a dark modal on dimmed dark ground loses its silhouette; the shadow is what carries the edge.</>}>
          <Stage variant="solo center" style={{ gap: 28, flexWrap: "wrap" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
              <FloatMenu />
              <Lbl tok="--tasty-shadow-popover">0 6px 18px · 40% — anchored, scrim-less</Lbl>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }}>
              <FloatModal />
              <Lbl tok="--tasty-shadow-modal">0 20px 60px · 55% — centered, scrim-backed</Lbl>
            </div>
          </Stage>
          <Meta
            specs={[["popover surfaces", "search bar · tools menu · context menu · tooltip · autocomplete · multiselect menu · banner + its more-menu · modifier-hint · tutorial callout · switch-number overlay"],
              ["modal surfaces", "command palette · ports · remote · settings · plugins · preset editor · git viewer · clipboard viewer · workflow popup · centered dialogs"],
              ["not listed", "no shadow"],
              ["layers", "single — never stacked"],
              ["color", "pure black alpha only — no tinted shadow"],
              ["geometry", "integer px, non-negative spread, off the 4px grid on purpose"],
              ["themes", "one value for mocha and latte"],
              ["transition", "none — geometry is fixed; banner / modifier-hint fade by opacity only"]]}
            tokens={[{ tok: "--tasty-shadow-popover", use: "anchored overlays" }, { tok: "--tasty-shadow-modal", use: "scrim-backed surfaces" }, { tok: "--tasty-scrim-bg", use: "the dim behind a modal", color: "var(--tasty-scrim-bg)" }]} />
          <Do><b>Do</b> reference the token. Every floating surface in this system resolves to one of these two values — a hand-written <code>box-shadow</code> is how a third shadow gets into the product.</Do>
          <Dont><b>Don't</b> put a shadow on an anchored surface that already sits inside a shadowed one (a menu opened inside a modal), and don't stack layers to make a "bigger" lift.</Dont>
          <Note>One sanctioned exception lives outside this pair: <code>--tasty-titlebar-csd-shadow</code> (<code>0 18px 50px -8px</code>) is OS window-frame chrome, and its negative spread is functional — it keeps the falloff inside the 8px band that carries the resize edges.</Note>
        </Spec>
      </Section>

      {/* TEXT */}
      <Section id="text" title="Color — text">
        <Spec id="hierarchy-by-text-color-on-any-surface" title="Hierarchy by text color, on any surface"
          when={<>Four text tints carry hierarchy. <b>Headings</b> aren't bigger — they're <b>--tasty-text-primary</b> at weight 600 (see Type). Meta, captions, and IDs drop to <b>--tasty-text-muted</b>.</>}>
          <Stage variant="solo column" style={{ gap: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--tasty-text-primary)" }}>--tasty-text-primary — headings, active labels, terminal foreground</div>
            <div style={{ fontSize: 13, color: "var(--tasty-text-secondary)" }}>--tasty-text-secondary — body labels, descriptions, settings rows</div>
            <div style={{ fontSize: 13, color: "var(--tasty-text-muted)" }}>--tasty-text-muted — meta, captions, hints, monospace IDs</div>
            <div data-ink-grade="none" data-ink-why="disabled" style={{ fontSize: 13, color: "var(--tasty-text-disabled)" }}>--tasty-text-disabled — disabled controls and rows</div>
            <Input block placeholder="--tasty-text-placeholder — empty field hint" style={{ maxWidth: "var(--tasty-field-width-xl)" }} />
          </Stage>
          <Meta tokens={[
            { tok: "--tasty-text-primary", use: "headings, active", color: "var(--tasty-text-primary)" },
            { tok: "--tasty-text-secondary", use: "body, labels", color: "var(--tasty-text-secondary)" },
            { tok: "--tasty-text-muted", use: "meta, IDs", color: "var(--tasty-text-muted)" },
            { tok: "--tasty-text-disabled", use: "disabled", color: "var(--tasty-text-disabled)" },
            { tok: "--tasty-text-placeholder", use: "empty inputs", color: "var(--tasty-text-placeholder)" },
          ]} />
          <Note>A placeholder is text someone reads to act, so it reads the same step as <span className="tok">--tasty-text-muted</span> in both themes. Disabled alone sits below it.</Note>
        </Spec>
      </Section>

      {/* ACCENTS */}
      <Section id="accents" title="Color — accent roles">
        <Spec id="accents-map-to-roles-not-decoration" title="Accents map to roles, not decoration"
          when={<>Each accent owns one meaning. The standout rule: <b>mauve = AI agent</b>. Anything agent-driven is tinted mauve so user-vs-agent stays visible at a glance. Don't reach for an accent for looks — reach for the role.</>}>
          <Stage variant="solo column" style={{ gap: 0, padding: "8px 26px" }}>
            <AccentRow tok="--tasty-accent-primary" color="var(--tasty-accent-primary-raised)" role="primary actions, focus ring"
              demo={<Button variant="primary" size="sm">Save</Button>} />
            <AccentRow tok="--tasty-accent-info" color="var(--tasty-accent-info-raised)" role="informational, neutral status"
              demo={<Tag variant="accent" dot>info</Tag>} />
            <AccentRow tok="--tasty-accent-success" color="var(--tasty-accent-success-raised)" role="running / ok / success"
              demo={<StatusDot status="running" pulse label="running" />} />
            <AccentRow tok="--tasty-accent-warning" color="var(--tasty-accent-warning-raised)" role="warnings, validation"
              demo={<Tag variant="warning" dot>warning</Tag>} />
            <AccentRow tok="--tasty-accent-attention" color="var(--tasty-accent-attention-raised)" role="needs-attention notice (plugins) — peach, NOT yellow"
              demo={<Tag variant="attention" dot>attention</Tag>} />
            <AccentRow tok="--tasty-accent-danger" color="var(--tasty-accent-danger-raised)" role="destructive, errors"
              demo={<Button variant="danger" size="sm">Force detach</Button>} />
            <AccentRow tok="--tasty-accent-agent" color="var(--tasty-accent-agent-raised)" role="AI-agent surfaces & actions"
              demo={<><StatusDot status="agent" pulse /><Tag variant="agent">agent</Tag></>} />
            <AccentRow tok="--tasty-accent-occupied-soft" color="var(--tasty-accent-occupied-soft)" role="occupied, cooperative — green, no write restriction"
              demo={null} />
            <AccentRow tok="--tasty-accent-occupied-hard" color="var(--tasty-accent-occupied-hard)" role="occupied surface notice — peach, its own axis"
              demo={null} />
          </Stage>
          <Meta
            specs={[["fill text", <span className="tok">--tasty-text-on-accent</span>], ["focus ring", <>2px <span className="tok">--tasty-accent-primary</span> in two shapes: a text field turns its 1px edge <span className="tok">--tasty-border-focus</span> and adds a 1px ring flush outside it (<span className="tok">--tasty-border-width</span>, no gap); any other control takes a 2px outline 1px off its box (<span className="tok">--tasty-focus-ring-offset</span>), the switch 2px off its track; a pane tab, a Tab stop only in a web host, and the settings L1 tab, which fills its band at the window top, take it 2px inside the box</>], ["agent rule", "mauve = always agent"]]}
            tokens={[
              { tok: "--tasty-accent-primary", use: "blue", color: "var(--tasty-accent-primary-raised)" },
              { tok: "--tasty-accent-info", use: "sky", color: "var(--tasty-accent-info-raised)" },
              { tok: "--tasty-accent-success", use: "green", color: "var(--tasty-accent-success-raised)" },
              { tok: "--tasty-accent-warning", use: "yellow", color: "var(--tasty-accent-warning-raised)" },
              { tok: "--tasty-accent-attention", use: "peach", color: "var(--tasty-accent-attention-raised)" },
              { tok: "--tasty-accent-danger", use: "red", color: "var(--tasty-accent-danger-raised)" },
              { tok: "--tasty-accent-agent", use: "mauve", color: "var(--tasty-accent-agent-raised)" },
              { tok: "--tasty-accent-occupied-soft", use: "green", color: "var(--tasty-accent-occupied-soft)" },
              { tok: "--tasty-accent-occupied-hard", use: "peach", color: "var(--tasty-accent-occupied-hard)" },
            ]} />
        </Spec>
        <AccentMapSpec />
      </Section>

      {/* TERMINAL / ANSI */}
      <Section id="terminal" title="Color — terminal / ANSI palette">
        <Spec id="the-colors-a-terminal-cell-paints-with-not-ui-chrome" title="The colors a terminal cell paints with — not UI chrome"
          when={<>These are the <b>terminal content</b> colors the renderer writes into cells, kept deliberately separate from the accent roles above. An app's <span className="ic">SGR 32</span> green is <b>--tasty-ansi-green</b> — it is <b>not</b> <span className="tok">--tasty-accent-success</span>, even though both are green. Never wire terminal output to a UI accent, or a theme tweak to one will silently repaint the other. The 16 ANSI colors derive from the same Catppuccin palette; the four state fills are what Tasty itself paints onto cells (selection, vi cursor, search).</>}>
          <Stage variant="solo column" style={{ gap: 18, padding: "10px 26px" }}>
            {/* ANSI 16 — normal + bright, paired by hue */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--tasty-space-xl)" }}>
              <AnsiCol heading="normal · SGR 30–37" rows={ANSI_NORMAL} />
              <AnsiCol heading="bright · SGR 90–97" rows={ANSI_BRIGHT} />
            </div>

            {/* terminal state fills, shown on a faux terminal line */}
            <div>
              <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10, textTransform: "uppercase",
                letterSpacing: ".06em", color: "var(--tasty-text-muted)", marginBottom: 8 }}>terminal state fills — painted onto cells</div>
              <div data-terminal-content="" style={{ background: "var(--tasty-surface-terminal-focused-bg)", border: "1px solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)",
                padding: "12px 14px", fontFamily: "var(--tasty-font-mono)", fontSize: 13, lineHeight: 1.8,
                color: "var(--tasty-surface-terminal-focused-fg)" }}>
                <div><span data-audit-exempt="ansi-content" style={{ color: "var(--tasty-ansi-green)" }}>~/tasty</span> $ vi notes.md</div>
                <div>
                  The <Hi tok="--tasty-selection-bg">selected words</Hi> wrap the <Hi tok="--tasty-search-match-bg">match</Hi> and
                  the <Hi tok="--tasty-search-match-active-bg">active match</Hi> sit&nbsp;
                  <span style={{ background: "var(--tasty-vi-cursor-bg)", color: "var(--tasty-vi-cursor-fg)", borderRadius: 1 }}>h</span>ere
                </div>
                <div>
                  grep <Hi tok="--tasty-selection-bg">selection_bg</Hi> · vi cursor <span style={{ background: "var(--tasty-vi-cursor-bg)", color: "var(--tasty-vi-cursor-fg)", borderRadius: 1 }}>{"\u00a0"}cell{"\u00a0"}</span> · search <Hi tok="--tasty-search-match-bg">match</Hi> <Hi tok="--tasty-search-match-active-bg">active</Hi>
                </div>
              </div>
              <div style={{ marginTop: 10 }}>
                <SemRow tok="--tasty-selection-bg" role="mouse / keyboard selection region" />
                <SemRow tok="--tasty-vi-cursor-bg" role="vi-mode block cursor" />
                <SemRow tok="--tasty-vi-cursor-fg" role="cell ink under the vi cursor" />
                <SemRow tok="--tasty-search-match-bg" role="search matches in scrollback" />
                <SemRow tok="--tasty-search-match-active-bg" role="the current / active match" />
                <SemRow tok="--tasty-search-match-active-fg" role="cell ink inside the active match (2026-10-10)" />
                <SemRow tok="--tasty-search-match-selected-fg" role="ink for selected matches and cursors in the active match" />
                <SemRow tok="--tasty-search-match-active-selected-bg" role="fill for selected active search matches" />
              </div>
            </div>
          </Stage>
          <Meta
            specs={[["set", "16 ANSI (8 normal + 8 bright)"], ["source", "derived from the Catppuccin palette"], ["scope", "terminal cells — not UI chrome"], ["state fills", "selection · vi cursor · search"], ["match ink", "Default, bold and dim read text-primary; ANSI cells keep their color."]]}
            tokens={[
              { tok: "--tasty-ansi-red", use: "SGR 31 red", color: "var(--tasty-ansi-red)" },
              { tok: "--tasty-ansi-green", use: "SGR 32 green", color: "var(--tasty-ansi-green)" },
              { tok: "--tasty-ansi-bright-blue", use: "SGR 94 br.blue", color: "var(--tasty-ansi-bright-blue)" },
              { tok: "--tasty-selection-bg", use: "selection fill", color: "var(--tasty-selection-bg)" },
              { tok: "--tasty-search-match-active-bg", use: "active match", color: "var(--tasty-search-match-active-bg)" },
            ]} />
          <Note><b>Active match ink (2026-10-10 b12).</b> Glyphs inside the <b>active</b> match are drawn in <span className="tok">--tasty-search-match-active-fg</span>, not the cell's own foreground: Mocha's light text on yellow 70% was 1.61 : 1. Mocha ink → neutral-200 (base) <b>6.95 : 1</b>. Latte keeps text-primary ink and drops the active fill to <b>50%</b> → <b>4.68 : 1</b> (70% was 3.94). In ordinary matches with 30% fill, default-ink cells, including bold and dim, read <span className="tok">text-primary</span> on focused beds (6.67 Mocha, 6.06 Latte) and unfocused beds (4.75 Mocha, 4.88 Latte). Dim ink does not stay blended in a match because it would measure 1.81 in both themes on a focused bed. ANSI cells keep their color in ordinary matches, including when dim; only the active match overrides every cell's color set by the app. A link under the pointer uses selection fill and <span className="tok">text-on-active</span> at 4.62 Mocha, 5.40 Latte, with a blue <span className="tok">accent-primary-raised</span> underline at 3.17 Mocha, 3.84 Latte. Neither ordinary nor active match fill paints on it; on the focused active fill, the blue underline would measure 1.25 Mocha, 5.23 Latte. Selection, the vi cursor and a link under the pointer read the same on unfocused and focused terminals because <span className="tok">term-selection</span> and <span className="tok">term-cursor</span> are opaque: selection <span className="tok">text-on-active</span> measures 4.62 Mocha, 5.40 Latte, and <span className="tok">vi-cursor-fg</span> measures 10.48 Mocha, 6.60 Latte. An unfocused terminal draws no block cursor. Selected default-ink cells, including bold and dim, use <span className="tok">text-on-active</span> on both beds at 4.62 Mocha, 5.40 Latte; keeping cell ink would measure 4.62 Mocha, 3.69 Latte focused and 3.00 Mocha, 2.89 Latte unfocused. ANSI and reverse cells keep their ink in a selection. Selected ordinary: <span className="tok">search-match-bg</span> over <span className="tok">selection-bg</span>, with <span className="tok">search-match-selected-fg</span> for default, bold or dim cells (5.07 Mocha, 8.96 Latte); ANSI/reverse cells retain ink without a promised pair. Selected active: <span className="tok">search-match-active-selected-bg</span> over <span className="tok">selection-bg</span>, with <span className="tok">search-match-selected-fg</span> for every cell (9.81 Mocha, 8.20 Latte). The stronger Latte fill separates it from selected ordinary matches by ΔE 0.089, versus ΔE 0.040 with <span className="tok">search-match-active-bg</span>. A block cursor swaps cell ink and fill and takes no selection fill, inside or outside a search match; default and bold cells read 14.52 Mocha, 7.99 Latte with or without a selection. On the selection fill, the swapped ink would measure 3.15 Mocha, 2.16 Latte and hide the cursor's place; dim and colored cells swap their own colors with no pair promised, and an unfocused terminal draws no block cursor. Vi and block cursor cells in the active match use <span className="tok">search-match-selected-fg</span> over <span className="tok">search-match-active-bg</span> on the cursor fill, with or without a selection: 13.26 Mocha, 6.76 Latte for vi on both focused and unfocused beds, and 14.12 Mocha, 4.65 Latte for block on a focused bed only. On a focused bed in Latte, <span className="tok">search-match-active-fg</span> would measure 2.57 on the vi cursor and 1.77 on the block cursor. On a reverse screen (DECSCNM), a dim cell keeps its own blended ink in a selected ordinary match: 1.44 Mocha, 1.02 Latte focused, 1.55 Mocha, 1.12 Latte unfocused. This is program content with no pair promised; the active match still replaces its ink.</Note>
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([lab, th]) => (
              <div key={lab} {...(th ? { "data-theme": th } : {})} data-terminal-content="" style={{ padding: "8px 12px", background: "var(--tasty-surface-terminal-focused-bg)", borderRadius: "var(--tasty-radius)", fontFamily: "var(--tasty-font-mono)", fontSize: 13, color: "var(--tasty-surface-terminal-focused-fg)" }}>
                {lab}, focused: a <span style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-text-primary)" }}>match</span>, a <span style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-text-primary)" }}>dim match</span> and the active <span style={{ background: "var(--tasty-search-match-active-bg)", color: "var(--tasty-search-match-active-fg)" }}>match</span>. <span data-audit-exempt="terminal-attributes" style={{ color: "color-mix(in srgb, var(--tasty-surface-terminal-focused-fg) 50%, var(--tasty-surface-terminal-focused-bg))" }}>Dim outside matches</span>. <span style={{ background: "var(--tasty-selection-bg)", color: "var(--tasty-text-on-active)" }}>Selected words</span>. <span style={{ background: "var(--tasty-selection-bg)" }}><span style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-search-match-selected-fg)" }}>Selected match</span></span>. <span style={{ background: "var(--tasty-selection-bg)" }}><span style={{ background: "var(--tasty-search-match-active-selected-bg)", color: "var(--tasty-search-match-selected-fg)" }}>Selected active match</span></span>. <span style={{ background: "var(--tasty-selection-bg)" }}>{" "}<span style={{ background: "var(--tasty-surface-terminal-focused-fg)", color: "var(--tasty-surface-terminal-focused-bg)" }}>Block cursor in selection</span>{" "}</span>. <span style={{ background: "var(--tasty-vi-cursor-bg)" }}><span style={{ background: "var(--tasty-search-match-active-bg)", color: "var(--tasty-search-match-selected-fg)" }}>Vi cursor in active match</span></span>. <span style={{ background: "var(--tasty-surface-terminal-focused-fg)" }}><span style={{ background: "var(--tasty-search-match-active-bg)", color: "var(--tasty-search-match-selected-fg)" }}>Block cursor in active match</span></span>. <span style={{ background: "var(--tasty-selection-bg)", color: "var(--tasty-text-on-active)", textDecoration: "underline", textDecorationColor: "var(--tasty-accent-primary-raised)" }}>Link under pointer</span>
              </div>
            ))}
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([lab, th]) => (
              <div key={lab} data-theme={th} data-terminal-content="" style={{ padding: "8px 12px", background: "var(--tasty-surface-bed-unfocused)", borderRadius: "var(--tasty-radius)", fontFamily: "var(--tasty-font-mono)", fontSize: 13, color: "var(--tasty-surface-terminal-unfocused-fg)" }}>
                {lab}, unfocused: a <span style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-text-primary)" }}>match</span>, a <span style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-text-primary)" }}>dim match</span>, an <span style={{ background: "var(--tasty-search-match-bg)" }}><span data-audit-exempt="ansi-content" style={{ color: "var(--tasty-ansi-red)" }}>ANSI match</span></span> and the active <span style={{ background: "var(--tasty-search-match-active-bg)", color: "var(--tasty-search-match-active-unfocused-fg)" }}>match</span>. <span data-audit-exempt="terminal-attributes" style={{ color: "color-mix(in srgb, var(--tasty-surface-terminal-unfocused-fg) 50%, var(--tasty-surface-bed-unfocused))" }}>Dim outside matches</span>. <span style={{ background: "var(--tasty-selection-bg)", color: "var(--tasty-text-on-active)" }}>Selected words</span>. <span style={{ background: "var(--tasty-selection-bg)" }}><span style={{ background: "var(--tasty-search-match-bg)", color: "var(--tasty-search-match-selected-fg)" }}>Selected match</span></span>. <span style={{ background: "var(--tasty-selection-bg)" }}><span style={{ background: "var(--tasty-search-match-active-selected-bg)", color: "var(--tasty-search-match-selected-fg)" }}>Selected active match</span></span>. <span style={{ background: "var(--tasty-vi-cursor-bg)", color: "var(--tasty-vi-cursor-fg)" }}>Vi cursor</span>. <span style={{ background: "var(--tasty-vi-cursor-bg)" }}><span style={{ background: "var(--tasty-search-match-active-bg)", color: "var(--tasty-search-match-selected-fg)" }}>Vi cursor in active match</span></span>. <span style={{ background: "var(--tasty-selection-bg)", color: "var(--tasty-text-on-active)", textDecoration: "underline", textDecorationColor: "var(--tasty-accent-primary-raised)" }}>Link under pointer</span>
              </div>
            ))}
          </div>
          <Dont><b>Don't</b> use an ANSI color for UI chrome or an accent for terminal output — <span className="ic">ansi-green</span> and <span className="ic">accent-success</span> are different roles that only happen to share a hue.</Dont>
        </Spec>
        <Spec id="cell-lines-and-color" title="Cell lines and color"
          when={<>A terminal cell can draw a link underline, five program underline kinds (single, double, curly, dotted, dashed), a strikethrough and an overline. All share thickness T = max(1, round(H / 16)) device pixels, where H is cell height in device pixels, so T follows font size and zoom. Lines stay inside their cells and do not animate; program lines without an underline color use the ink the cell draws, following selection, match and cursor ink.</>}>
          <Stage variant="solo column" style={{ gap: 12, padding: "10px 26px" }}>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {[["Mocha, focused", "mocha", true], ["Latte, focused", "latte", true], ["Mocha, unfocused", "mocha", false], ["Latte, unfocused", "latte", false]].map(([lab, th, focused]) => (
                <CellLinesFrame key={lab} label={lab} th={th} focused={focused} kinds="Five underlines and two other lines" sgr="SGR 58 underline color" overlap="Lines on selection, match, cursor, link" hidden="Hidden cells (SGR 8): fill and link underline, no glyph" />
              ))}
            </div>
          </Stage>
          <Meta
            specs={[["thickness", "Shared T = max(1, round(H / 16)) device pixels"], ["position", "Single, dotted, dashed and link underlines: T rows below B. Double and curly underlines rise above baseline if space is insufficient. Strikethrough top: B−round(A/3)−floor(T/2). Overline: cell top."], ["color", "Drawn cell ink; SGR 58 overrides underline where retained"], ["paint order", "Fill, underline, glyph, strikethrough, overline"]]}
            tokens={[
              { tok: "--tasty-accent-primary-raised", use: "link underline", color: "var(--tasty-accent-primary-raised)" },
              { tok: "--tasty-selection-bg", use: "selection and link fill", color: "var(--tasty-selection-bg)" },
              { tok: "--tasty-text-on-active", use: "selection and link ink", color: "var(--tasty-text-on-active)" },
              { tok: "--tasty-search-match-selected-fg", use: "selected match ink", color: "var(--tasty-search-match-selected-fg)" },
              { tok: "--tasty-search-match-active-selected-bg", use: "selected active match fill", color: "var(--tasty-search-match-active-selected-bg)" },
            ]} />
          <Note>SGR 58 colors only the underline and stays on selections, ordinary matches, reverse cells and dim cells with no pair promised, but gives way on active matches, cursor cells and links under the pointer; on a link under the pointer, the blue underline replaces the program underline while strikethrough and overline stay. A row restored from disk scrollback or a replica can lose its underline kind or SGR 58 color, then draws a single underline in cell ink with nothing marking the change. The specimen uses browser text decoration, so exact double, curly, dotted and dashed patterns follow the browser; the app follows the table in RULES section 4. SGR 58 stays on a selected ordinary match and gives way on a selected active match. A hidden cell (SGR 8) draws no glyph under any overlay, so the cursor, selection and match fills still show its place; a link under the pointer keeps its blue underline there, and the cell draws no program underline, strikethrough or overline.</Note>
          <Dont><b>Don't</b> draw a line outside its cell or give each kind its own thickness.</Dont>
        </Spec>
        <AnsiSixteenSpec />
      </Section>

      {/* TYPE */}
      <Section id="type" title="Type">
        <Spec id="two-families-hard-14px-cap-hierarchy-by-weight" title="Two families, hard 14px cap, hierarchy by weight"
          when={<>UI chrome is capped at 14px (13px body, 11px captions) and uses the bundled <b>D2Coding</b> in every language, with a language-specific CJK font for Han, kana, CJK punctuation and full-width forms in Japanese and Simplified Chinese and the system sans as the final fallback. Code and terminal use D2Coding (the brand mono). Only terminal content draws ligatures. Code runs, paths, IDs and keycaps in the UI draw without ligatures. Headings use D2Coding Bold at body size and weight 600. Never scale UI text up for emphasis.</>}>
          <Stage variant="solo column" style={{ gap: 0 }}>
            {typeScaleRow(13, "--tasty-font-size-heading", 600, "section heading — same size as body, weight 600", "New workspace")}
            {typeScaleRow(13, "--tasty-font-size-body", 400, "default UI text, labels, menu rows", "Held by another client. Force detach to take over.")}
            {typeScaleRow(11, "--tasty-font-size-caption", 400, "meta, badges, status-bar, hints", "bash · 80×24 · s_01HX")}
            <div style={{ display: "grid", gridTemplateColumns: "150px 1fr", alignItems: "baseline", gap: 16, padding: "12px 0 0" }}>
              <div style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11.5, color: "var(--tasty-text-primary)" }}>--tasty-font-mono</div>
              <div>
                <div data-terminal-content="" style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 14, color: "var(--tasty-text-primary)" }}>D2Coding — git diff --stat  →  !=  ==&gt;  </div>
                <div className="g-cap" style={{ fontSize: 11.5, color: "var(--tasty-text-muted)", marginTop: 3 }}>terminal cells — ligatures on · code runs, IDs, shortcuts in UI — none</div>
              </div>
            </div>
          </Stage>
          <Meta
            specs={[["UI cap", <span className="tok">--tasty-font-size-max</span>], ["heading", "body size, weight 600, D2Coding Bold"], ["mono", <span className="tok">--tasty-font-mono</span>]]}
            tokens={[
              { tok: "--tasty-font-ui", use: "chrome (D2Coding)" },
              { tok: "--tasty-font-mono", use: "D2Coding — code/term" },
              { tok: "--tasty-font-size-body", use: "13px default" },
              { tok: "--tasty-font-size-caption", use: "11px meta" },
              { tok: "--tasty-font-weight-semibold", use: "600 = heading" },
            ]} />
          <Note>The tokens flag three branding sizes above the 14px cap: <span className="tok">--tasty-font-size-brand-wordmark</span> at 17px for the monospace <b>“tasty”</b> sidebar wordmark, <span className="tok">--tasty-font-size-brand-display</span> at 30px for the first-run title, and <span className="tok">--tasty-font-size-brand-lockup</span> at 38px for the boot lockup shown in Brand and Startup. Nothing else in UI chrome exceeds 14px. <span className="tok">--tasty-font-size-prose-h1</span> is 20px for rendered markdown content, outside chrome. Since the egui_commonmark adoption, it anchors the top of the library's interpolated heading ladder rather than setting a per-level size. Markdown content typography otherwise follows egui_commonmark, which sets the size ladder and line spacing. See the Markdown viewer specimen for details.</Note>
        </Spec>
        <MonospaceSpec />
        <UiSansSpec />
        <WeightsSpec />
        <LabelFamilySpec />
      </Section>

      {/* SPACING — the one that mattered */}
      <Section id="spacing" title="Spacing — the 4px grid, in use">
        <GridSpec />
        <Spec id="five-steps-each-with-a-job" title="Five steps, each with a job"
          when={<>The spacing system uses a <b>4px grid</b> and five tokens. Compare each token in use below, with the 4px rhythm drawn under each example.</>}>
          <Stage variant="solo column" style={{ gap: 0, padding: "4px 26px 14px" }}>
            <SpaceUse token="--tasty-space-xs" px="4px" usedFor="icon↔label gaps, chip insets, tight inner padding">
              <div style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", background: "var(--tasty-surface-raised)",
                border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", padding: "var(--tasty-space-xs) var(--tasty-space-sm)" }}>
                <span style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--tasty-accent-success)" }} />
                <span style={{ fontSize: 12, color: "var(--tasty-text-secondary)" }}>running</span>
              </div>
            </SpaceUse>
            <SpaceUse token="--tasty-space-sm" px="8px" usedFor="gaps between sibling controls, list-row padding">
              <div style={{ display: "inline-flex", gap: "var(--tasty-space-sm)" }}>
                <Button size="sm" variant="secondary">Cancel</Button>
                <Button size="sm" variant="primary">Save</Button>
              </div>
            </SpaceUse>
            <SpaceUse token="--tasty-space-md" px="12px" usedFor="card / panel padding, toolbar insets">
              <div style={{ background: "var(--tasty-surface-raised)", border: "1px solid var(--tasty-border-strong)",
                borderRadius: "var(--tasty-radius)", padding: "var(--tasty-space-md)", fontSize: 12.5, color: "var(--tasty-text-secondary)", display: "inline-block" }}>
                Card padded with --tasty-space-md on all sides
              </div>
            </SpaceUse>
            <SpaceUse token="--tasty-space-lg" px="16px" usedFor="section gaps inside dialogs, form row rhythm">
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
                <span style={{ fontSize: 12.5, color: "var(--tasty-text-secondary)" }}>Setting group A</span>
                <span style={{ fontSize: 12.5, color: "var(--tasty-text-secondary)" }}>Setting group B</span>
              </div>
            </SpaceUse>
            <SpaceUse token="--tasty-space-xl" px="24px" usedFor="major gaps between distinct regions / columns">
              <div style={{ display: "flex", gap: "var(--tasty-space-xl)" }}>
                <div style={{ background: "var(--tasty-surface-raised)", borderRadius: "var(--tasty-radius)", padding: "6px 12px", fontSize: 12, color: "var(--tasty-text-muted)" }}>region</div>
                <div style={{ background: "var(--tasty-surface-raised)", borderRadius: "var(--tasty-radius)", padding: "6px 12px", fontSize: 12, color: "var(--tasty-text-muted)" }}>region</div>
              </div>
            </SpaceUse>
          </Stage>
          <Meta
            specs={[["grid", "4 / 8 / 12 / 16 / 24"], ["rule", "multiples of 4px only"], ["heights", "fixed tokens, on the grid except the 22px tree row"]]}
            tokens={[
              { tok: "--tasty-space-xs", use: "4 · icon gaps" },
              { tok: "--tasty-space-sm", use: "8 · control gaps" },
              { tok: "--tasty-space-md", use: "12 · card pad" },
              { tok: "--tasty-space-lg", use: "16 · sections" },
              { tok: "--tasty-space-xl", use: "24 · regions" },
            ]} />
          <Dont><b>Don't</b> use values off the grid (6px, 10px, 14px). If something needs in-between, you're missing a layout, not a token.</Dont>
        </Spec>
      </Section>

      {/* RADIUS / BORDER / MOTION */}
      <Section id="shape" title="Radius · border · motion">
        <Spec id="crisp-and-rectilinear-it-s-a-terminal" title="Crisp and rectilinear — it's a terminal"
          when={<>Radius is <b>always 4px</b>, with 2px for tiny inner chips. Borders are <b>always 1px</b>. Motion is short UI feedback only. <b>Terminal content never animates (0ms, always).</b></>}>
          <Stage variant="solo" style={{ gap: 26 }}>
            <Cluster label="--tasty-radius · 4px (default)">
              <div style={{ width: 88, height: 48, background: "var(--tasty-surface-raised)", border: "1px solid var(--tasty-border-strong)", borderRadius: "var(--tasty-radius)" }} />
            </Cluster>
            <Cluster label="--tasty-radius-sm · 2px (inner)">
              <div style={{ width: 88, height: 48, background: "var(--tasty-surface-raised)", border: "1px solid var(--tasty-border-strong)", borderRadius: "var(--tasty-radius-sm)" }} />
            </Cluster>
            <Cluster label="--tasty-border-strong · 1px">
              <div style={{ width: 88, height: 48, background: "var(--tasty-surface-raised)", border: "1px solid var(--tasty-border-strong)", borderRadius: "var(--tasty-radius)" }} />
            </Cluster>
            <Cluster label="--tasty-radius-pill · chips/dots">
              <Badge variant="danger">99+</Badge>
            </Cluster>
            <Cluster label="fixed heights">
              <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 11.5, color: "var(--tasty-text-muted)", lineHeight: 1.7 }}>
                tree 22 · control 28<br />tab 24 ×150
              </span>
            </Cluster>
          </Stage>
          <Meta
            specs={[["radius", <>4px (<span className="tok">--tasty-radius</span>)</>], ["border", <>1px (<span className="tok">--tasty-border-width</span>)</>], ["field focus", <>edge <span className="tok">--tasty-border-focus</span> + ring <span className="tok">--tasty-border-width</span> 1px flush outside · no gap · no halo</>], ["control focus", <>outline <span className="tok">--tasty-focus-ring-width</span> 2px · <span className="tok">--tasty-focus-ring-offset</span> 1px off · switch 2px off · pane tab (web host only) and settings L1 tab 2px inside</>], ["UI motion", <>90–120ms <span className="tok">--tasty-ease-ui</span></>], ["terminal motion", "0ms — always"]]}
            tokens={[
              { tok: "--tasty-radius", use: "4px everywhere" },
              { tok: "--tasty-radius-sm", use: "2px inner" },
              { tok: "--tasty-border-strong", use: "1px, divider and partition on raised", color: "var(--tasty-border-strong)" },
              { tok: "--tasty-motion-ui", use: "120ms feedback" },
              { tok: "--tasty-motion-term", use: "0ms — terminal" },
              { tok: "--tasty-border-width", use: "1px border; also the text field focus ring, flush outside the edge" },
              { tok: "--tasty-focus-ring-width", use: "2px control focus outline" },
              { tok: "--tasty-focus-ring-offset", use: "1px gap between a control and its outline" },
            ]} />
          <Note>Inside the page, surface tint communicates elevation. Nothing casts a shadow. Shadow tokens belong only to floating surfaces (Elevation — floating surfaces).</Note>
        </Spec>
        <HeightsSpec />
        <MotionSpec />
      </Section>

      {/* UI SCALE */}
      <Section id="uiscale" title="UI scale — zoom inside the bars, the windows, dialogs and popups">
        <Spec id="one-multiplier-scales-what-is-inside-the-bars-and-the-windows-dialogs-and-popups-the-title-bar-tabs-and-panes-stay-fixed" title="One multiplier scales what is inside the bars and the windows, dialogs and popups; the title bar, tabs and panes stay fixed"
          when={<>UI scale is a <b>single multiplier</b> exposed in <span className="ic">Settings › Appearance › Display</span>. Three named stops feed one active value — components read <b>only</b> <span className="tok">--tasty-ui-scale</span>, never the stops directly. It zooms <b>what is inside the bars</b> (the sidebars, the top bar and the bottom bar: wordmark, workspace list, notifications, toolbars) and the <b>windows, dialogs and popups</b> the app opens. The settings window and the quit confirmation are OS windows: <b>the UI scale does not change their window size</b> (the user can resize the settings window; the quit confirmation cannot be resized), and the UI inside them follows the scale. A popup that opens inside the app follows the scale in its size too, so it grows with what it holds; a popup whose size is set on its own (such as the file chooser) takes the size its own specimen gives. The <b>title bar, tabs and panes are untouched</b>, and the terminal keeps its own glyph size (a separate font-size axis). A sidebar's <b>width is not scaled</b>: it is the sidebar's own width step (narrow, medium, wide; Layouts › Bars and widgets), so the scale changes how much fits, not how much room the sidebar takes. The top and bottom bars' height is inside the zoom, so it grows with the scale (27.2 · 32 · 38.4). Bigger nav targets without changing the sidebar's width.</>}>
          <Stage variant="solo" grid style={{ gap: 22, alignItems: "flex-end" }}>
            {[["sm", "0.85×", "Small"], ["md", "1.0×", "Medium"], ["lg", "1.2×", "Large"]].map(([key, mult, label]) => (
              <Cluster key={key} label={`${label} · ${mult}`}>
                <div style={{ zoom: `var(--tasty-ui-scale-${key})`, display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)",
                  background: "var(--tasty-bg-sidebar)", border: "1px solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)", padding: "6px 9px" }}>
                  <StatusDot status="idle" />
                  <span style={{ fontSize: 13, color: "var(--tasty-text-primary)" }}>agents-prod</span>
                  <Badge variant="primary">2</Badge>
                </div>
              </Cluster>
            ))}
            {/* A popup at each stop (the kit's info modal): its size follows the scale, and what is inside grows with it. */}
            {[["sm", "0.85×", "Small"], ["md", "1.0×", "Medium"], ["lg", "1.2×", "Large"]].map(([key, mult, label]) => (
              <Cluster key={"pop" + key} label={`a popup at ${label} · ${mult}: its size and its content grow`}>
                <div inert="" style={{ pointerEvents: "none", zoom: `var(--tasty-ui-scale-${key})` }}><ThemeNotFoundModal /></div>
              </Cluster>
            ))}
            {/* An OS window at each stop (the kit's settings window, cut to its content column below the tab band, where the UI scale note is): the scale does not change the window's size, the UI inside grows. */}
            {[["sm", "0.85×", "Small"], ["md", "1.0×", "Medium"], ["lg", "1.2×", "Large"]].map(([key, mult, label]) => (
              <Cluster key={"win" + key} label={`the settings window at ${label} · ${mult}: the scale leaves the window's size as it is, the UI inside grows`}>
                <div data-scale-window={key} style={{ width: "var(--tasty-size-520)", height: "var(--tasty-size-320)", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
                  <div inert="" style={{ pointerEvents: "none", width: "max-content", margin: "calc(-1 * (var(--tasty-settings-l1-height) + var(--tasty-border-width))) 0 0 calc(-1 * var(--tasty-settings-sidebar-width))", zoom: `var(--tasty-ui-scale-${key})` }}>
                    <Kit_SettingsWindow frame="bare" initialL1="Appearance" initialL2="Display" theme="mocha" uiScale={key} onTheme={noop} onUiScale={noop} onClose={noop} />
                  </div>
                </div>
              </Cluster>
            ))}
          </Stage>
          <Meta
            specs={[["stops", <>0.85 / 1.0 / 1.2 (<span className="tok">--tasty-ui-scale-sm/md/lg</span>)</>], ["active value", <span className="tok">--tasty-ui-scale</span>], ["consumed by", "each bar's root zoom · the UI inside the windows, dialogs and popups · the size of a popup inside the app"], ["scaled", "what is inside the bars · the UI inside the windows, dialogs and popups · the size of a popup inside the app"], ["not scaled", "a sidebar's width (its width step) · the settings window's and the quit confirmation's OS window size · the size of a popup whose size is set on its own, such as the file chooser · title bar, tabs, panes"], ["control", "Appearance › Display"]]}
            tokens={[
              { tok: "--tasty-ui-scale-sm", use: "0.85 · compact" },
              { tok: "--tasty-ui-scale-md", use: "1.0 · default" },
              { tok: "--tasty-ui-scale-lg", use: "1.2 · roomy" },
              { tok: "--tasty-ui-scale", use: "active — the only one read" },
            ]} />
          <Dont><b>Don't</b> read a named stop (<span className="ic">--tasty-ui-scale-lg</span>) in a component, and <b>don't</b> add per-component scale tokens (no "sidebar = 1.2"). One multiplier, read in one place, the 4px grid intact. The sidebar width steps are not a second scale: they set the bar's room, in pixels, and nothing inside reads them.</Dont>
          <Note>Implementation: each bar's root sets <span className="ic">zoom: var(--tasty-ui-scale)</span>. A sidebar's root also sets <span className="ic">height: 100%</span>, so it fills top-to-bottom at any scale, and <span className="ic">width: calc(var(--tasty-sidebar-width-medium) / var(--tasty-ui-scale))</span> (its own step), which the zoom brings back to the step's pixels: the width is outside the scale. A top or bottom bar's root takes the band height inside the scale, so it is 27.2, 32 and 38.4 tall at the three scales. The windows, dialogs and popups the app opens read it too: the UI scale does not change the settings window's or the quit confirmation's OS window size, and both draw the UI inside at the scale; a popup inside the app follows the scale in its size as well, except a popup whose size is set on its own, such as the file chooser, which keeps its size. How the app applies it is the app's own; the canon sets the result. The title bar, tab strip and panes do not read it, so terminal columns and tab hit-targets never shift.</Note>
        </Spec>
      </Section>

      <Section id="rolegaps" title="Role gaps — settled">
        <Spec id="colors-that-had-no-role-of-their-own" title="Colors that had no role of their own"
          when={<>Seven places were reading a role whose <b>value</b> matched but whose <b>meaning</b> didn't. Four get a name, three move to the role they should always have used. New roles preserve the pixel; moves change it, and each is called out.</>}>
          <Stage variant="solo" style={{ padding: 20, background: "var(--tasty-bg-app)", flexDirection: "column", gap: 10, alignItems: "stretch" }}>
            {[["C1", "pane divider · GPU-inactive surface border · popup frame", "surface-active (a fill)", "--tasty-border-frame", "new role · popup frame MOVES", "var(--tasty-border-frame)"],
              ["C2", "sidebar dim chevron · dim icons", "text-placeholder (unentered text)", "--tasty-glyph-dim", "new role · same pixel", "var(--tasty-glyph-dim)"],
              ["C3", "disabled text in ports / convert / remote", "text-placeholder", "--tasty-text-disabled", "MOVES — disabled is its own ink", "var(--tasty-text-disabled)"],
              ["C4", "tab-strip scroll arrow, disabled", "border-strong (a border)", "--tasty-text-disabled", "MOVES — same rule as C3", "var(--tasty-text-disabled)"],
              ["C5", "status-bar theme indicator", "accent-warning / accent-agent", "--tasty-statusbar-theme-glyph", "MOVES — a glyph, no colour role", "var(--tasty-statusbar-theme-glyph)"],
              ["C6", "StatusDot idle", "text-muted", "--tasty-status-dot-idle", "MOVES — the canonical idle tone", "var(--tasty-status-dot-idle)"],
              ["C7", "Plugins window header glyph", "accent-attention (a state)", "--tasty-accent-decorative", "new role · same pixel", "var(--tasty-accent-decorative)"]].map(([id, place, was, now, verdict, color]) => (
              <div key={id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "8px 10px", background: "var(--tasty-bg-panel)",
                border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                <span style={{ flex: "none", width: 26, fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" }}>{id}</span>
                <span className="g-cap" style={{ flex: 1, minWidth: 0, fontSize: 12, color: "var(--tasty-text-secondary)" }}>{place}</span>
                <span style={{ flex: "none", width: 190, fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" }}>{was}</span>
                <span style={{ flex: "none", width: 20, height: 20, borderRadius: "var(--tasty-radius-sm)", background: color, border: "var(--tasty-border-width) solid var(--tasty-swatch-border)" }} />
                <span style={{ flex: "none", width: 210, fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-primary)" }}>{now}</span>
                <span style={{ flex: "none", width: 200, fontSize: 11, color: /MOVES/.test(verdict) ? "var(--tasty-accent-warning-raised)" : "var(--tasty-text-muted)" }}>{verdict}</span>
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["new semantic roles", "border-frame · glyph-dim · accent-decorative"], ["new component role", "statusbar-theme-glyph (→ glyph-dim)"], ["moves (pixel changes)", "C3 · C4 · C5 · C6"], ["Latte", "all four new roles track the ramp — no per-theme remap"], ["contrast", "C3 / C4 are disabled ink — exempt from 4.5:1; C2 is chrome, not text"]]}
            tokens={[{ tok: "--tasty-border-frame", use: "divider / frame edge", color: "var(--tasty-border-frame)" }, { tok: "--tasty-glyph-dim", use: "dim chrome glyphs", color: "var(--tasty-glyph-dim)" }, { tok: "--tasty-accent-decorative", use: "header ornament", color: "var(--tasty-accent-decorative)" }, { tok: "--tasty-text-disabled", use: "every disabled label / glyph", color: "var(--tasty-text-disabled)" }]} />
          <Note>The three value-preserving holdouts elsewhere (tab hover fill, tab separator, toast border) are confirmed as <b>intended visual changes</b> — move them to canonical; they were never design questions.</Note>
        </Spec>

        <Spec id="c1-correction-the-popup-frame-does-move-and-should-settled" title="C1 correction — the popup frame does move, and should (settled)"
          when={<>C1 was transcribed as “pixel-unchanged”. That holds for two of its three places: the <b>pane divider</b> and the <b>GPU-inactive surface border</b> came from <span className="tok">--tasty-surface-active</span>, the same ramp step. The <b>popup frame</b> came from <span className="tok">--tasty-border-strong</span> one step below, so it moved — neutral-400 → neutral-500. <b>The move is the correct outcome, not a regression.</b> A frame is the edge between a floating surface and everything behind it and needs more separation than a line <i>inside</i> that surface; the popup's internal dividers are hairlines below the frame (<span className="tok">--tasty-separator</span> on a base popup, <span className="tok">--tasty-border-strong</span> on a raised one), so frame and content now read in the right order. The step is chosen for contrast, not for lightness: in Mocha neutral-500 is brighter than the panel, in Latte it is darker. Both gain.</>}>
          <Stage variant="solo" style={{ padding: 20, background: "var(--tasty-bg-app)", gap: 18, flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, attr]) => (
              <div key={label} {...(attr ? { "data-theme": attr } : {})}
                style={{ display: "flex", flexDirection: "column", gap: 8, padding: 14, background: "var(--tasty-bg-app)",
                  border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>{label}</div>
                <div style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                  {[["settled — border-frame", "var(--tasty-border-frame)", true], ["rejected — border-strong", "var(--tasty-border-strong)", false]].map(([cap, edge, on]) => (
                    <div key={cap} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <div className="g-cap" style={{ fontSize: 11, color: on ? "var(--tasty-accent-success-raised)" : "var(--tasty-text-muted)" }}>{cap}</div>
                      <div style={{ width: 216, background: "var(--tasty-bg-panel)", border: "1px solid " + edge, borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
                        <div style={{ height: 28, display: "flex", alignItems: "center", padding: "0 10px", fontSize: 12,
                          color: "var(--tasty-text-secondary)", background: "var(--tasty-bg-sidebar)", borderBottom: "1px solid " + edge }}>Listening ports</div>
                        <div style={{ padding: "10px 10px 0", fontSize: 12, color: "var(--tasty-text-primary)" }}>Show all (system-wide)</div>
                        <div style={{ height: 1, background: "var(--tasty-separator)", margin: "10px 0 0" }} />
                        <div style={{ padding: "8px 10px 12px", fontSize: 11, color: "var(--tasty-text-muted)" }}>Favorites</div>
                      </div>
                    </div>
                  ))}
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>appearance cards — inactive → border-strong</div>
                    <div style={{ display: "flex", gap: 8, padding: 10, width: 150, background: "var(--tasty-bg-panel)", border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                      <div style={{ flex: 1, height: 64, borderRadius: "var(--tasty-radius)", background: "var(--tasty-surface-raised)", border: "2px solid var(--tasty-accent-primary)" }} />
                      <div style={{ flex: 1, height: 64, borderRadius: "var(--tasty-radius)", background: "var(--tasty-surface-raised)", border: "1px solid var(--tasty-border-strong)" }} />
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>pane divider — unchanged</div>
                    <div style={{ display: "flex", height: 104, width: 150, background: "var(--tasty-bg-panel)", border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
                      <div style={{ flex: 1, background: "var(--tasty-bg-app)" }} />
                      <div style={{ width: 1, background: "var(--tasty-border-frame)" }} />
                      <div style={{ flex: 1, background: "var(--tasty-bg-app)" }} />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["popup frame", <span className="tok">--tasty-border-frame</span>], ["popup titlebar underline", <>the same — it is part of the frame</>], ["popup inner dividers", <><span className="tok">--tasty-separator</span> on a base popup, <span className="tok">--tasty-border-strong</span> on a raised one — both below the frame</>], ["pane divider", "border-frame — pixel unchanged"], ["GPU-inactive surface border", "border-frame — pixel unchanged"], ["Mocha frame vs panel", "1.80:1 → 2.46:1"], ["Latte frame vs panel", "1.60:1 → 1.91:1"], ["4.5:1", "not applicable — a 1px structural edge is not text; the move raises separation in both themes"], ["transcription fix", "C1 reads “new role; the popup frame moves one step up”, not “pixel-unchanged”"], ["fifth call site", <>Settings › Appearance <b>inactive card border</b> is NOT a frame — it is the outline of a raised card inside a panel → <span className="tok">--tasty-border-strong</span>, the raised partition (neutral-500 → 400, pixel changes). The frame list stays at <b>four</b>.</>]]}
            tokens={[{ tok: "--tasty-border-frame", use: "popup frame · titlebar underline · pane divider · GPU-inactive surface", color: "var(--tasty-border-frame)" }, { tok: "--tasty-separator", use: "divider inside a base surface", color: "var(--tasty-separator)" }, { tok: "--tasty-border-strong", use: "divider and partition on a raised surface", color: "var(--tasty-border-strong)" }]} />
          <Dont><b>Don't</b> mint a popup-only border role to put the old value back. Three places, one meaning — the edge that bounds a frame — and a fourth role would only record that one of them used to be wrong.</Dont>
          <Note><b>Frame vs partition, stated once.</b> <span className="tok">--tasty-border-frame</span> bounds a surface against what is <i>behind</i> it: popup frame · popup titlebar underline · pane divider · GPU-inactive surface border. Anything drawn <i>inside</i> a surface is not a frame and reads the cell for its ground. A divider or section rule is a separator: <span className="tok">--tasty-separator</span> on crust, mantle and base, <span className="tok">--tasty-border-strong</span> on raised. A card or region outline is a partition: <span className="tok">--tasty-border-default</span> on crust, mantle and base, <span className="tok">--tasty-border-strong</span> on raised. The appearance-tab card border arrived on <code>border_frame()</code> only by a value-preserving port from <code>surface_active()</code>; it moves down one step so the outer-edge &gt; inner-line order holds inside Settings too. The active card keeps its accent edge.</Note>
        </Spec>

        <Spec id="half-pixel-type-sizes-snap-to-the-scale" title="Half-pixel type sizes snap to the scale"
          when={<>A <code>.5</code> font size can never equal a token: UI sizes pass through <code>round()</code> at every zoom. All of them snap, by one rule — <b>text you read snaps up, numeric micro-labels snap down</b>.</>}>
          <Stage variant="solo" style={{ padding: 20, background: "var(--tasty-bg-app)", flexDirection: "column", gap: 10, alignItems: "stretch" }}>
            {[["T1", "Plugins segment label / badge / count", "12.5 / 9.5 / 10.5", "12 / 10 / 10"],
              ["T2", "Plugins Attention title / reason / fingerprint / label", "13.5 / 12.5 / 11.5 / 10.5", "13 / 12 / 11 / 10"],
              ["T3", "sidebar notification badge number", "9.5", "10 (micro)"],
              ["T4", "command palette hint", "10.5", "11 (caption — it is read, not counted)"],
              ["T5", "first-run brand title / warning", "30 / 12.5", "30 kept as --tasty-font-size-brand-display / 12"],
              ["T6", "clipboard image glyph", "30", "28 — icon family, existing exception"]].map(([id, place, was, now]) => (
              <div key={id} style={{ display: "flex", alignItems: "baseline", gap: 12, padding: "8px 10px", background: "var(--tasty-bg-panel)",
                border: "1px solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                <span style={{ flex: "none", width: 26, fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" }}>{id}</span>
                <span className="g-cap" style={{ flex: 1, minWidth: 0, fontSize: 12, color: "var(--tasty-text-secondary)" }}>{place}</span>
                <span style={{ flex: "none", width: 200, fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-muted)" }}>{was}</span>
                <span style={{ flex: "none", width: 330, fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: "var(--tasty-text-primary)" }}>{now}</span>
              </div>
            ))}
            <div style={{ display: "flex", gap: 24, paddingTop: 6, flexWrap: "wrap" }}>
              {[0.85, 1, 1.2].map((z) => (
                <div key={z} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: 10, color: "var(--tasty-text-muted)" }}>ui_scale {z}</span>
                  {[["13", 13], ["12", 12], ["11", 11], ["10", 10]].map(([label, s]) => (
                    <span key={label} style={{ fontSize: Math.round(s * z), color: "var(--tasty-text-secondary)" }}>Needs attention — {Math.round(s * z)}px</span>
                  ))}
                </div>
              ))}
            </div>
          </Stage>
          <Meta
            specs={[["rule", "read text → snap up · numeric micro-label → snap down"], ["scale used", "13 body · 12 term-sm · 11 caption · 10 micro"], ["new primitive", "font-size-30 (branding exception, named)"], ["glyphs", "judged on the icon family, not the type scale"], ["zoom", "integers at 0.85 / 1 / 1.2 — no .5 survives round()"]]}
            tokens={[{ tok: "--tasty-font-size-brand-display", use: "first-run brand title (30)" }, { tok: "--tasty-font-size-caption", use: "11 — hints" }, { tok: "--tasty-font-size-micro", use: "10 — badge counts" }]} />
        </Spec>

        <Spec id="one-tinted-box-recipe-12-fill-36-edge" title="One tinted-box recipe: 12% fill, 36% edge"
          when={<>The same “accent as a soft box” idiom had drifted into four coefficient pairs (0.14/0.45, 0.12/0.35, 0.11/0.36, 0.12/none). They converge on <b>one public pair</b> — <span className="tok">--tasty-tint-fill-alpha</span> 0.12 and <span className="tok">--tasty-tint-border-alpha</span> 0.36 — with two sanctioned partial uses: <b>fill only</b> (warning callout) and <b>border only</b> (the remote chip tag). Every accent uses the same two numbers, so a tinted box is recognisable across the app regardless of hue.</>}>
          <Stage variant="solo" style={{ padding: 20, background: "var(--tasty-bg-app)", flexDirection: "column", gap: 14, alignItems: "flex-start" }}>
            {[["fill + border — the default", true, true], ["fill only — warning callout", true, false], ["border only — remote chip", false, true]].map(([label, fill, border]) => (
              <div key={label} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <span className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>{label}</span>
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                  {[["info", "var(--tasty-accent-info)"], ["warning", "var(--tasty-accent-warning)"], ["danger", "var(--tasty-accent-danger)"], ["success", "var(--tasty-accent-success)"]].map(([name, col]) => (
                    <span key={name} style={{ display: "inline-flex", alignItems: "center", height: 24, padding: "0 10px", borderRadius: "var(--tasty-radius)",
                      fontFamily: "var(--tasty-font-mono)", fontSize: 11, color: col.replace(")", "-strong)"),
                      background: fill ? `var(--tasty-tint-${name}-bg)` : "transparent",
                      border: border ? `1px solid var(--tasty-tint-${name}-border)` : "1px solid transparent" }}>{name}</span>
                  ))}
                </div>
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["fill", <>0.12 — <span className="tok">--tasty-tint-fill-alpha</span></>], ["edge", <>0.36 — <span className="tok">--tasty-tint-border-alpha</span></>], ["retired", "0.14/0.45 · 0.12/0.35 · 0.11/0.36 · 0.12/0.30 · 0.12/0.40 · 0.40 edge-only (2026-11-25)"], ["partial uses", "fill-only · border-only (same coefficients)"], ["affected", "file-picker info badge · keybinding IE notice & migrate card · Plugins error box / Installed badge / Attention banner · warning callout · remote & script badges · chip remote tag"], ["clipboard inset (I1)", "14 → 12 (--tasty-space-md) — the 4px grid wins; no 14 semantic is opened"]]}
            tokens={[{ tok: "--tasty-tint-fill-alpha", use: "every tinted fill" }, { tok: "--tasty-tint-border-alpha", use: "every tinted edge" }, { tok: "--tasty-tint-info-bg", use: "the fill per accent (tint-<hue>-bg), what UI reads" }, { tok: "--tasty-tint-info-border", use: "the edge per accent (tint-<hue>-border), what UI reads" }, { tok: "--tasty-space-md", use: "clipboard header / type-bar / footer inset" }]} />
          <Note>Opacity coefficients are <b>primitives</b> (<span className="tok">--tasty-opacity-tint-fill</span> / <span className="tok">-border</span>) with semantic aliases, so a per-role override stays possible later without re-scattering literals.</Note>
        </Spec>
        <Spec id="disabled-ink-no-contrast-target-latte-one-step-up" title="Disabled ink — no contrast target, Latte one step up"
          when={<>WCAG 1.4.3 and 1.4.11 exempt disabled controls, and a 4.5:1 target would collapse the hierarchy: in Latte the first ramp step that clears 4.5:1 on the panel is neutral-900, one step under <span className="tok">--tasty-text-muted</span> (neutral-1000). So disabled gets <b>no contrast target</b>. Two rules replace it. <b>Order:</b> disabled sits strictly below <span className="tok">--tasty-text-muted</span> on the ramp, <span className="tok">--tasty-text-placeholder</span> shares the muted step, and only the ink step marks disabled, with no extra opacity on the label. <b>Parity:</b> the Latte ramp is compressed at its light end, so <span className="tok">--tasty-text-disabled</span> remaps to <b>neutral-800</b> in Latte (Mocha stays neutral-700). Labels and glyphs still share the one ink. The <b>enabled</b> tab-strip arrow is an active control glyph and moves to <span className="tok">--tasty-text-muted</span>, which clears 3:1 in both themes. Ratios below are flat colour on the control's own ground, and flat colour is the basis of the 3:1 (2026-09-29); rendered AA glyphs measure lower and are not part of the target. Disabled controls take this ink with <b>no opacity</b> (Components › Buttons › Disabled). Arrow shape: Layouts › Pane tab strip.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha", { c3: "3.40", c4: "3.40", en: "5.65" }, { c3: "3.40 (n700, unchanged)", c4: "3.40", en: "4.45 (n800)" }], ["Latte", "latte", { c3: "2.56", c4: "2.56", en: "4.05" }, { c3: "2.07 (n700)", c4: "2.07", en: "2.56 (n800)" }]].map(([label, attr, now, was]) => (
              <div key={label} {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                <div className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
                  <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" }}>C3 · port scanner footer (ink example; the footer stays Close + Copy address) — disabled {now.c3}:1 (was {was.c3})</span>
                  <div style={{ display: "flex", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius)" }}>
                    {[["Close", false, true], ["Copy address", true, false]].map(([l, dis, box]) => (
                      <span key={l} data-ink-grade={dis ? "none" : undefined} data-ink-why={dis ? "disabled" : undefined} style={{ height: "var(--tasty-control-height)", display: "inline-flex", alignItems: "center", padding: "0 var(--tasty-space-md)", borderRadius: "var(--tasty-radius)", background: box ? "var(--tasty-surface-raised)" : "transparent", border: "var(--tasty-border-width) solid " + (box ? "var(--tasty-border-default)" : "transparent"), fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-medium)", color: dis ? "var(--tasty-text-disabled)" : "var(--tasty-text-primary)" }}>{l}</span>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
                  <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" }}>C4 · tab-strip scroll — disabled {now.c4}:1 · enabled {now.en}:1 (was {was.en})</span>
                  <div style={{ display: "flex", alignItems: "stretch", height: "var(--tasty-control-height-tab)", width: "var(--tasty-size-288)", background: "var(--tasty-surface-raised)", borderRadius: "var(--tasty-radius-sm)", overflow: "hidden" }}>
                    <span data-ink-grade="none" data-ink-why="disabled" style={{ width: "var(--tasty-tab-scroll-arrow-width)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--tasty-tab-scroll-arrow-fg-disabled)" }}><FIcon name="chevronLeft" size="var(--tasty-tab-scroll-arrow-glyph-size)" /></span>
                    <span style={{ flex: 1, display: "flex", alignItems: "center", padding: "0 var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>server · dev · vim · logs</span>
                    <span style={{ width: "var(--tasty-tab-scroll-arrow-width)", display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--tasty-tab-scroll-arrow-fg)" }}><FIcon name="chevronRight" size="var(--tasty-tab-scroll-arrow-glyph-size)" /></span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "var(--tasty-space-xs)", alignItems: "center" }}>
                  {[["disabled", "var(--tasty-text-disabled)"], ["muted", "var(--tasty-text-muted)"], ["placeholder", "var(--tasty-text-placeholder)"], ["secondary", "var(--tasty-text-secondary)"], ["primary", "var(--tasty-text-primary)"]].map(([n, v]) => (
                    <span key={n} data-ink-grade={n === "disabled" ? "none" : undefined} data-ink-why={n === "disabled" ? "disabled" : undefined} style={{ padding: "var(--tasty-space-xs) var(--tasty-space-sm)", background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius-sm)", fontSize: "var(--tasty-font-size-caption)", color: v }}>{n}</span>
                  ))}
                </div>
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["A · target", "none — WCAG exempts disabled"], ["rule 1 · order", "disabled < muted = placeholder"], ["rule 2 · parity", "Latte remap n700 → n800"], ["B · ground", "n/a (no target) — report on the control's own ground"], ["C · enabled arrow", "in scope → text-muted (3:1 non-text)"], ["one ink", "labels + glyphs, unchanged principle"], ["pixels", "Latte disabled everywhere · both themes' enabled arrow"]]}
            tokens={[{ tok: "--tasty-text-disabled", use: "Mocha n700 · Latte n800", color: "var(--tasty-text-disabled)" }, { tok: "--tasty-tab-scroll-arrow-fg", use: "→ text-muted", color: "var(--tasty-tab-scroll-arrow-fg)" }, { tok: "--tasty-tab-scroll-arrow-fg-disabled", use: "→ text-disabled", color: "var(--tasty-tab-scroll-arrow-fg-disabled)" }]} />
          <Dont><b>Don't</b> lift disabled to 4.5:1. In Latte that lands one step under text-muted and disabled stops reading as disabled. The hierarchy is the requirement; contrast is reported, not targeted.</Dont>
        </Spec>
        <Spec id="structural-dimensions-the-leftovers" title="Structural dimensions — the leftovers"
          when={<>Four items with no design answer, settled. <b>A · B</b>: the centre glyph 22 and the scripts empty glyph 26 become one <b>CenterState</b> part on a new icon tier, <span className="tok">--tasty-icon-size-lg</span> = 24 (Components › CenterState). <b>C</b>: no nominal block height; the block centres in its list region. <b>D</b>: a 32px in-surface toolbar is a container role, so it gets <span className="tok">--tasty-toolbar-height</span> and <span className="tok">--tasty-git-toolbar-height</span> re-points to it (value unchanged). Scroll max-height 200 stays a <b>screen-only dimension, no DTCG token</b>: it is the <b>tutorial topic popup's topic-list cap</b> (Overlays › Tutorial). It bounds rows that scale, so it <b>scales with ui_scale</b>; a hand-written Theme accessor (not generated from DTCG) is the right holder (2026-09-29). Column min-width 200 is <b>withdrawn</b>: it was an example from the request, and the only such site (port scanner Process column) already has <span className="tok">--tasty-port-process-col-min-width</span> (D7). Borrowing <span className="tok">--tasty-field-width-lg</span> or <span className="tok">--tasty-settings-sidebar-width</span> stays a false coupling. <b>E</b>: popup default sizes stay <b>outside the token system</b>. They are per-popup screen values; a size tier would imply they are interchangeable. Values design owns are fixed below, snapped to the 4px grid.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)" }}>
            <table style={{ borderCollapse: "collapse", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>
              <thead><tr>{["popup", "code today", "canonical W × H", "note"].map((h) => <th key={h} style={{ textAlign: "left", padding: "var(--tasty-space-xs) var(--tasty-space-md)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-muted)", borderBottom: "var(--tasty-border-width) solid var(--tasty-border-default)" }}>{h}</th>)}</tr></thead>
              <tbody>
                {[["notifications","350 × 400","352 × 400","W snapped to grid"],["script changed confirm","360 × 150","360 × 152","H snapped to grid"],["search bar","360 × 28","360 × 28",""],["info modal","440 × 160","440 × 140..360","named: --tasty-info-modal-width / -max-height"],["approval","480 × 240","480 × 240",""],["file picker","640 × 480","640 × 480",""],["port scanner","660 × 520","660 × 520",""],["command palette","540 × 412","540 × 412",""],["Workflow list","560 × 460","560 × 460","already --tasty-workflow-popup-width / -height"],["remote tool","520 × 460","520 × 460",""],["remote attach","680 × 460","680 × 460",""],["transfer progress","400 × 180","400 × 180",""],["transfer error","400 × 200","400 × 200",""],["preset apply ×3","360 × 320","360 × 320",""]].map(([n, a, b, note]) => (
                  <tr key={n}>
                    <td style={{ padding: "var(--tasty-space-xs) var(--tasty-space-md)", borderBottom: "var(--tasty-border-width) solid var(--tasty-border-default)" }}>{n}</td>
                    <td style={{ padding: "var(--tasty-space-xs) var(--tasty-space-md)", fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-muted)", borderBottom: "var(--tasty-border-width) solid var(--tasty-border-default)" }}>{a}</td>
                    <td style={{ padding: "var(--tasty-space-xs) var(--tasty-space-md)", fontFamily: "var(--tasty-font-mono)", color: a === b ? "var(--tasty-text-primary)" : "var(--tasty-accent-warning-raised)", borderBottom: "var(--tasty-border-width) solid var(--tasty-border-default)" }}>{b}</td>
                    <td style={{ padding: "var(--tasty-space-xs) var(--tasty-space-md)", color: "var(--tasty-text-muted)", borderBottom: "var(--tasty-border-width) solid var(--tasty-border-default)" }}>{note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Stage>
          <Meta
            specs={[["A centre glyph", "22 → 24 · --tasty-center-state-glyph-size"], ["B scripts glyph", "26 → 24 · merged with A"], ["C block height", "100 / 120 → none (centres in region)"], ["D toolbar 32", "→ --tasty-toolbar-height (new semantic)"], ["D scroll max 200", "tutorial topic list · no DTCG token · hand-written Theme accessor · scales"], ["D col min 200", "withdrawn — = port Process col (D7)"], ["E popup sizes", "outside tokens · 350 → 352 · 150 → 152"], ["ui_scale", "A–D scale (incl. the tutorial cap) · E popup sizes do not"]]}
            tokens={[{ tok: "--tasty-icon-size-lg", use: "→ size-24 (new tier)" }, { tok: "--tasty-toolbar-height", use: "→ size-32 (new)" }, { tok: "--tasty-git-toolbar-height", use: "→ toolbar-height" }]} />
          <Note>Moving A · B · D onto tokens puts them on ui_scale: at 0.85 / 1.2 the pixels change (glyph 20.4 / 28.8). That is intended — they are UI chrome, not screen frames.</Note>
        </Spec>
      </Section>

      <Section id="share" title="Share image">
        <Spec id="share-image-one-per-language" title="One per language">
          <Stage variant="solo column" style={{ gap: "var(--tasty-space-lg)" }}>
            {[600, 400].flatMap((width) => SHARE_IMAGES.map((s) => <ShareImage key={`${s.lang}-${width}`} {...s} width={width} />))}
          </Stage>
          <Meta
            specs={[["Size", "1200 × 630 PNG"], ["Theme", "Mocha, on every page"], ["Title", "96 / 112 bold, −0.022em"], ["Face", "Noto Sans CJK Bold: KR for en and ko, JP for ja, SC for zh-Hans"], ["Lines", "One span per line, never wrapped: 2 in en, ko and zh-Hans, 4 in ja"], ["Title pane", "796 wide, 64 left"], ["Mark pane", "404 wide"], ["Mark", "272 × 272, centred"], ["Source", "share/tasty-share-<lang>.html, share/render.mjs"]]}
            tokens={[
              { tok: "--tasty-bg-panel", use: "title pane" },
              { tok: "--tasty-bg-app", use: "mark pane" },
              { tok: "--tasty-border-default", use: "edge between the panes" },
              { tok: "--tasty-text-primary", use: "title" },
              { tok: "--tasty-brand-ink", use: "title accent, as on the landing hero" },
            ]} />
        </Spec>
      </Section>
    </>
  );
}

export const page = {
  active: "foundations",
  nav: NAV,
  head: {
    title: "Foundations",
    intro: "See how Tasty's colours, spacing, and typography work in context. Each example shows where a token is used and what it controls.",
    
  },
  content: <Foundations />,
};

export default function GalleryRoute() {
  return <PageStates value={STATES}>{page.content}</PageStates>;
}
