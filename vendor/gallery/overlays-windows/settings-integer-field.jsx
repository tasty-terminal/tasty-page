import React from "react";
import { Input } from "../../components/index.js";
import { Spec, Stage, Meta, Note, Dont } from "../parts/specimen.jsx";
import { ATTACH_COPY } from "../parts/settings-attach-section.jsx";

// Tasty Gallery — Overlays · Windows › Numbers in settings: a field declared whole numbers only (a plugin number
// item with integer = true). The field does not take characters that cannot be part of a whole number (".", "e",
// letters): a keystroke of one changes nothing and shows nothing (user decision 2026-12-09). It takes digits, and a
// leading minus when the range minimum is negative or not declared (open below); with a minimum of 0 or more a
// minus is not taken either (user decision 2026-12-09). A value in the settings file that is not whole is turned
// into a whole number when Tasty runs the plugin (the setting is rewritten too), and the settings page of a plugin
// that is off does not show in the settings window, so the field never holds a value that is not whole and there is
// no "not a whole number" line. A whole number out of range keeps the range line. A paste drops the characters not
// taken and puts in what remains (the digits, and a leading minus where the field takes one), with no notice (user
// decision 2026-12-09). No frame draws a paste.
// The frames are static: each frame names the line it shows, and its value cannot be edited.

// The plugin items the frames show, as if declared integer = true. zoom: the HTML viewer's Default zoom, 25 to 500.
// count: an example item with the range 1 to 10 (gallery label, en only, not a key).
const ITEMS = {
  zoom: { label: { en: "Default zoom" }, unit: "%", min: 25, max: 500 },
  count: { label: { en: "Retry count" }, unit: null, min: 1, max: 10 },
};

// line: "range" or null, given by the frame. save: the value the range line names. The gallery does not classify text.
function IntegerFieldRow({ item = "zoom", text, line = null, save = null, focused = false }) {
  const { label: labels, unit, min: MIN, max: MAX } = ITEMS[item];
  const label = labels.en;
  const chars = Math.max(text.length, 1) + 1;
  return (
    <div lang="en" style={{ display: "flex", flexDirection: "row", alignItems: "flex-start", gap: "var(--tasty-settings-label-gap)", minWidth: 0 }}>
      <span style={{ flex: "none", width: "var(--tasty-settings-label-width)", minHeight: "var(--tasty-settings-row-min-height)", display: "flex", alignItems: "center", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-secondary)", overflowWrap: "anywhere" }}>{label}</span>
      <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: "var(--tasty-space-xs)", minWidth: 0 }}>
        <span style={{ display: "flex", alignItems: "center", gap: "var(--tasty-number-field-unit-gap)", minHeight: "var(--tasty-settings-row-min-height)", minWidth: 0 }}>
          <span style={{ display: "inline-flex", flex: "none", maxWidth: "100%", width: "max(var(--tasty-number-field-min-width), calc(" + chars + "ch + 2 * var(--tasty-input-padding-x) + 2 * var(--tasty-border-width)))" }}>
            {/* A fixed value: value with a no-op onChange keeps the typing look. Input's readOnly would repaint the box
                as read only (input-readonly-border over the edge, readonly ink), which is a different state. */}
            <Input block mono value={text} onChange={() => {}} invalid={line !== null} aria-invalid={line !== null || undefined} focused={focused} inputMode="numeric" aria-label={label} inputStyle={{ textAlign: "right" }} />
          </span>
          {unit && <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", whiteSpace: "nowrap" }}>{unit}</span>}
        </span>
        {line === "range" && <span role="status" style={{ fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-accent-danger-raised)", maxWidth: "var(--tasty-measure-md)", overflowWrap: "anywhere" }}>
          {ATTACH_COPY.en.range(MIN, MAX, save)}
        </span>}
      </span>
    </div>
  );
}

// One settings content column: base ground, content inset space-lg, as the real page.
function Frame({ theme, label, children }) {
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" }}>{label}</span>
      <div style={{ width: "var(--tasty-size-560)", maxWidth: "100%", boxSizing: "border-box", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </div>
  );
}

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];

function IntegerFieldSpec() {
  return (
    <Spec id="numbers-in-settings-whole-number-fields-take-digits-only" title="Numbers in settings — a whole-number field takes digits only"
      when={<>A number item that a plugin declares with <code>integer = true</code> takes whole numbers only, and its field does not take a character that cannot be part of one (<code>.</code>, <code>e</code>, letters). A keystroke of one changes nothing: the text, the caret, the edge and a range line already showing stay as they were, and nothing is announced. A value in the settings file that is not whole is turned into a whole number when Tasty runs the plugin (the setting is rewritten too), and the settings page of a plugin that is off does not show in the settings window, so the field never holds a value that is not whole and there is no line for one. A whole number out of range (<code>11</code> in a 1 to 10 field) shows the range line as every numeric field does but the Bars Fixed length (Numbers in settings). A leading minus is taken when the range minimum is negative or not declared (the range is open below); with a minimum of 0 or more it is not taken either (user decision). A paste drops the characters not taken and puts in what remains, the digits and a leading minus where the field takes one, with no notice (user decision). No frame shows a paste.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
        {THEMES.map(([l, t]) => <Frame key={"rest" + l} theme={t} label={l + " · rest · 100"}><IntegerFieldRow text="100" /></Frame>)}
        {THEMES.map(([l, t]) => <Frame key={"dot" + l} theme={t} label={l + " · 120 typed, then “.” · not taken: the field stays 120, no invalid edge, no line, no notice"}><IntegerFieldRow text="120" focused /></Frame>)}
        {THEMES.map(([l, t]) => <Frame key={"range" + l} theme={t} label={l + " · range 1–10 · 11 typed · range line, as every numeric field but the Bars Fixed length"}><IntegerFieldRow item="count" text="11" line="range" save={10} focused /></Frame>)}
      </Stage>
      <Meta
        specs={[["applies to", "a number item declared integer = true · the field shape is Numbers in settings"], ["takes", "digits · a leading minus when the range minimum is negative or not declared · not “.”, “e” or letters (user decision 2026-12-09)"], ["a character not taken", "nothing changes: the current value, caret, edge and range line stay as they were · no new line, no notice, no sound"], ["value from the settings file", "turned into a whole number when Tasty runs the plugin (the setting is rewritten too) · the settings page of a plugin that is off does not show in the settings window · the field never holds a value that is not whole"], ["out of range", "unchanged: invalid edge + the range line (settings.number.range_between)"], ["paste with characters not taken", "the characters not taken are dropped; the digits, and a leading minus where the field takes one, go in · no notice (user decision 2026-12-09) · not drawn"], ["minus with no negative range", "range minimum declared as 0 or more: a minus is not taken, typed or pasted, like any other character not taken (user decision 2026-12-09)"], ["new copy", "none"]]}
        tokens={[{ tok: "--tasty-input-border-invalid", use: "out-of-range edge", color: "var(--tasty-input-border-invalid)" }, { tok: "--tasty-accent-danger-raised", use: "range line", color: "var(--tasty-accent-danger-raised)" }]} />
      <Note><b>No notice for a character not taken.</b> The field says what it takes by what it holds: it only ever shows a whole number, and the range line names the bounds when a typed number is outside them. A short-lived notice would fire on a keystroke the user can see had no effect, would need its own timing and a live-region announcement per key, and would add copy for a state that ends as soon as the next digit is typed. <b>No “not a whole number” line.</b> With these characters not taken and file values turned into whole numbers, no field can hold such a value, so there is no such state, line or key. The example items are the HTML viewer's Default zoom (25 to 500) and a Retry count (1 to 10, gallery label only), both drawn as if declared whole numbers only. No token or key was added.</Note>
      <Dont><b>Don't</b> show a line, a flash or a tooltip when a character is not taken, and don't take it and correct it later.</Dont>
    </Spec>
  );
}

export { IntegerFieldSpec };
