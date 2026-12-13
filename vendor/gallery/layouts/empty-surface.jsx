import React from "react";
import { Spec, Stage, Meta, Note, Views, View } from "../parts/specimen.jsx";
import { EmptySurface, emptyReasonKey, lineFit } from "../../ui_kits/terminal/empty_surface.jsx";
import { EMPTY_SURFACE_COPY } from "../../ui_kits/terminal/empty_surface_copy.js";

// Tasty Gallery — Layouts › Empty surface. The bed, the Surface Type button, and the reason a surface turned empty.
// Mounted by layouts/index.jsx in the Surface focus states section.

const capS = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", marginBottom: "var(--tasty-space-xs)" };
const Cap = ({ children }) => <div className="g-cap" style={capS}>{children}</div>;
const Cell = ({ label, children }) => <div><Cap>{label}</Cap>{children}</div>;
const grid = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-md)", alignItems: "flex-start" };

const MD = { kind: "disabled", plugin: "Markdown Viewer" };
const LONG = { kind: "disconnected", plugin: "Acme Corporation Internal Observability Dashboards and Trace Explorer (beta build)" };

// Two empty surfaces side by side in one split, each with the split line between them, as a narrow split leaves them.
function Split({ reason, w = 180, h = 220 }) {
  return (
    <div style={{ display: "flex", gap: "var(--tasty-border-width)", background: "var(--tasty-border-frame)", flex: "none" }}>
      <EmptySurface focused reason={reason} w={w} h={h} />
      <EmptySurface focused={false} reason={reason} w={w} h={h} />
    </div>
  );
}

export function EmptySurfaceReasonSpec() {
  return (
    <Spec id="empty-surface-reason" title="Empty surface — the reason above the button"
      when={<>An empty surface is the bed and the <b>Surface Type</b> button (<code>convert_popup.title</code>, Button secondary, 28) at its centre; the button opens the convert popup. A surface that a plugin drew <b>turns empty</b> when that plugin is disabled, uninstalled or stops responding, and then it says why: one sentence <b>above the button</b>, with the plugin&apos;s display name in it. The sentence is information only. There is no other button, and the Surface Type button does what it did. It stays until the surface turns into another kind. A surface with <b>no reason</b> has no area: the button stands alone at the centre, as it always has. With a reason, the sentence, the 12 gap and the button centre as <b>one block</b>, so the pair sits in the middle of the surface whatever the sentence&apos;s length. The bed shows focus as on every surface, and the sentence takes no glyph and no mark of its own. The sentence is plain text.</>}>
      <Stage variant="tight" eager>
        <div style={{ ...grid, padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)" }}>
          <Cell label="no reason · focused"><EmptySurface focused w={300} h={200} /></Cell>
          <Cell label="no reason · unfocused"><EmptySurface focused={false} w={300} h={200} /></Cell>
          <Cell label="reason · focused"><EmptySurface focused reason={MD} w={300} h={200} /></Cell>
          <Cell label="reason · unfocused"><EmptySurface focused={false} reason={MD} w={300} h={200} /></Cell>
        </div>
      </Stage>
      <Views>
        <View name="empty-surface-no-reason-focused" label="No reason, focused · the button alone, as today"><EmptySurface focused w={360} h={220} /></View>
        <View name="empty-surface-no-reason-unfocused" label="No reason, unfocused"><EmptySurface focused={false} w={360} h={220} /></View>
        <View name="empty-surface-reason-disabled-focused" label="Plugin disabled, focused"><EmptySurface focused reason={MD} w={360} h={220} /></View>
        <View name="empty-surface-reason-disabled-unfocused" label="Plugin disabled, unfocused"><EmptySurface focused={false} reason={MD} w={360} h={220} /></View>
        <View name="empty-surface-reason-removed" label="Plugin uninstalled"><EmptySurface focused reason={{ kind: "removed", plugin: "Git Viewer" }} w={360} h={220} /></View>
        <View name="empty-surface-reason-disconnected" label="Plugin stopped responding"><EmptySurface focused={false} reason={{ kind: "disconnected", plugin: "HTML Viewer" }} w={360} h={220} /></View>
        <View name="empty-surface-reason-long-name" label="An 80-character plugin name · the sentence wraps balanced inside 300, the name breaks only where it must"><EmptySurface focused reason={LONG} w={360} h={220} /></View>
        <View name="empty-surface-reason-narrow-split" label="Narrow split, 180 wide each · the line is the bed less 16 on each side" wide><Split reason={MD} /></View>
        <View name="empty-surface-reason-long-name-narrow" label="Long name in a narrow split · the lines that fit, the last ends in …, the whole sentence is its tooltip" wide><Split reason={LONG} h={170} /></View>
        <View name="empty-surface-reason-short" label={`A short surface, 100 tall · ${lineFit(100)} line fits above the button`}><EmptySurface focused reason={MD} w={360} h={100} /></View>
        <View name="empty-surface-reason-too-short" label={`64 tall · ${lineFit(64)} lines fit: the text is gone, the sentence is the button's tooltip`}><EmptySurface focused reason={MD} w={360} h={64} /></View>
        <View name="empty-surface-reason-languages" label="ko · ja · zh-Hans" wide>
          <div style={grid}>
            {["ko", "ja", "zh-Hans"].map((l) => <EmptySurface key={l} lang={l} focused reason={MD} w={300} h={200} />)}
          </div>
        </View>
      </Views>
      <Meta
        specs={[
          ["no reason", "no area · the button alone at the centre, as the app draws it today"],
          ["block", "reason · empty-surface-reason-gap 12 · button, centred together; empty-surface-padding 16 kept clear on every side"],
          ["reason", "body 13 · line-height-ui · empty-surface-reason-fg (text-secondary) on both beds · centred · balanced wrap · breaks inside a word only when one word is longer than the line"],
          ["line", "empty-surface-reason-max-width 300, or the bed less 16 on each side, whichever is narrower"],
          ["lines", "as many as fit between the top padding and the button · the last that fits ends in … · the whole sentence is the tooltip of the text · none fits: no text, the sentence is the tooltip of the button"],
          ["button", "convert_popup.title · Button secondary md 28 · unchanged, with or without a reason"],
          ["plugin name", "the manifest display name, as given, quoted by each language's sentence · no length limit, so the wrap and the cut above take it"],
          ["kinds", "disabled · uninstalled · stopped responding — one sentence each, one {} each"],
          ["lasts", "until the surface turns into another kind"],
          ["focus", "the bed swaps as on every bed kind · the sentence keeps one ink on both beds"],
        ]}
        tokens={[
          { tok: "--tasty-empty-surface-reason-fg", use: "the sentence (→ text-secondary)", color: "var(--tasty-empty-surface-reason-fg)" },
          { tok: "--tasty-empty-surface-reason-max-width", use: "the line, 300" },
          { tok: "--tasty-empty-surface-reason-gap", use: "reason → button, 12" },
          { tok: "--tasty-empty-surface-padding", use: "clear on every side, 16" },
          { tok: "--tasty-surface-bed-focused", use: "bed, focused", color: "var(--tasty-surface-bed-focused)" },
          { tok: "--tasty-surface-bed-unfocused", use: "bed, unfocused", color: "var(--tasty-surface-bed-unfocused)" },
        ]} />
      <Note>Strings, with {"{}"} the plugin&apos;s display name: {Object.entries(EMPTY_SURFACE_COPY).map(([k, v], i) => <React.Fragment key={k}>{i ? " · " : ""}<code>{k}</code> “{v.en}” / “{v.ko}” / “{v.ja}” / “{v["zh-Hans"]}”</React.Fragment>)}. The keys are the proposed app keys under <code>[empty_surface]</code>; <code>{emptyReasonKey("disabled")}</code> and its two siblings follow the reason kind.</Note>
      <Note>No button for the plugin itself (turn it back on, reinstall) sits next to Surface Type: whether the screen offers one is a product decision not made, so the screen only says why.</Note>
    </Spec>
  );
}
