// Floating keys: the pad over the workspace, where it goes, its sizes, and the faces of its keys. What a key types, that a
// hold never types and that the whole pad is the handle are the product's; this section draws them. Whether the pad shows, and its place, are kept
// for each screen size (screen-sizes.jsx). The part is
// ../parts/floating-keys.jsx, and the settings pages are in floating-keys-settings.jsx.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { FLOATING_KEYS_TOKENS, FloatingKeys, KEY_GLYPHS, KeyFace, KeyName, padSize, placeAxis } from "../parts/floating-keys.jsx";
import { ListPopup } from "../parts/list-popup.jsx";
import { KEYBOARD_LANDSCAPE, KEYBOARD_PORTRAIT, LANDSCAPE, SHORT, TALL, TabMenu } from "./popup-menu.jsx";
import { fk } from "../strings/floating-keys.js";
import { SpecTable, TokenValue } from "./kit.jsx";
import { ColorIcon, EasyBar, SAMPLE } from "./easy-controls.jsx";
import { PORTRAIT, titles } from "./tab-bar.jsx";
import { TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";

const k = (chord, more) => ({ chord, ...more });
export const FIRST = { rows: 2, cols: 3, keys: ["PageDown", "Up", "PageUp", "Left", "Down", "Right"].map((c) => k(c)) };
// A pad a user made: combinations, plain keys, a letter key, a picked icon and an empty cell.
export const MIXED = { rows: 3, cols: 4, keys: [k("Esc"), k("Ctrl+C"), k("Ctrl+D"), k("Ctrl+Z"), k("Tab"), k("Shift+Tab"), k("/"), k("Y"), k("Alt+T", { icon: "terminal" }), null, k("Up"), k("Enter")] };
const LARGE = { rows: 5, cols: 6, keys: ["Esc", "F1", "F2", "F3", "F4", "F5", "Tab", "1", "2", "3", "Backspace", "Delete", "Ctrl+A", "Ctrl+C", "Ctrl+D", "Ctrl+R", "Home", "End", "Ctrl+L", "Ctrl+Z", "-", "/", "Up", "Enter", "Shift+Tab", "Alt+B", "Alt+F", "Left", "Down", "Right"].map((c) => k(c)) };
const SMALL = { rows: 1, cols: 1, keys: [k("Esc")] };
const ROW = { rows: 1, cols: 4, keys: [k("Esc"), k("Tab"), k("Up"), k("Down")] };

// Dense output, so the pad is seen over text. The lines are an example.
const OUT = ["drwxr-xr-x 12 dev dev  4096 Dec 19 09:12 crates", "-rw-r--r--  1 dev dev 48213 Dec 19 09:10 Cargo.lock", "   Compiling tasty-core v0.4.0 (crates/core)", "warning: unused variable: `rows` in grid.rs:214", "test grid::scroll_region_keeps_margins ... ok", "test grid::wide_cells_wrap_at_the_edge ... ok", "diff --git a/src/pad.rs b/src/pad.rs", "+    let free = area.height - pad.height;"];
const LINE = 20;
const BAR = 33;
export function Output({ height, focused = true }) {
  const n = Math.max(0, Math.floor((height - 8) / LINE));
  return (
    <div style={{ height: `${height}px`, boxSizing: "border-box", overflow: "hidden", padding: "var(--tasty-space-xs) var(--tasty-space-sm)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-term-sm)", lineHeight: `${LINE}px`,
      background: `var(--tasty-surface-terminal-${focused ? "focused" : "unfocused"}-bg)`, color: `var(--tasty-surface-terminal-${focused ? "focused" : "unfocused"}-fg)` }}>
      {Array.from({ length: n }, (_, i) => <div key={i} style={{ height: `${LINE}px`, overflow: "hidden", whiteSpace: "pre" }}>{OUT[i % OUT.length]}</div>)}
    </div>
  );
}

// The workspace with the pad over it. pad: { rows, cols, keys }. x, y: "start", "end" or an offset in the area under the
// top tab bar. keyboard: the height of an open on-screen keyboard. name: the index of a held key, whose name shows.
// Attached edges follow from the place the pad takes.
function Workspace({ width = PORTRAIT, height = TALL, keyboard = 0, pad = FIRST, x = "end", y = 200, pressed, name, dragging, buttons }) {
  const area = { width, height: height - BAR - keyboard };
  const size = padSize(pad.rows, pad.cols);
  const left = placeAxis(x, size.width, area.width);
  const top = placeAxis(y, size.height, area.height);
  const attached = [left <= 0 && "left", left + size.width >= area.width && "right", top <= 0 && "top", top + size.height >= area.height && "bottom"].filter(Boolean);
  return (
    <div style={{ flex: "none", width: `${width}px`, outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      <EasyBar screen={width} buttons={buttons} />
      <div style={{ position: "relative", height: `${area.height}px`, overflow: "hidden" }}>
        <Output height={area.height} />
        <div style={{ position: "absolute", left: `${left}px`, top: `${top}px` }}><FloatingKeys {...pad} pressed={pressed} dragging={dragging} attached={attached} label={fk("pad_name")} /></div>
        {name !== undefined && (
          <div style={{ position: "absolute", left: `${left + 5 + (name % pad.cols) * 52 + 24}px`, top: `${top - 8}px`, transform: "translate(-50%, -100%)" }}><KeyName chord={pad.keys[name].chord} /></div>
        )}
      </div>
      {keyboard > 0 && (
        <div style={{ height: `${keyboard}px`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box", background: "var(--tasty-bg-sidebar)", border: "var(--tasty-border-width) dashed var(--tasty-border-control)",
          fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>On-screen keyboard, stays open</div>
      )}
    </div>
  );
}

// The pad on one flat color, the hardest a terminal can put under it.
function OnColor({ token, pad = MIXED, pressed }) {
  return <div style={{ flex: "none", padding: "var(--tasty-space-lg)", background: `var(--tasty-${token})` }}><FloatingKeys {...pad} pressed={pressed} label={fk("pad_name")} /></div>;
}

// Faces at the pad's own look, with the name under each.
function Faces({ chords }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-md)", background: "var(--tasty-surface-terminal-focused-bg)" }}>
      {chords.map((c) => (
        <span key={c} style={{ minWidth: "var(--tasty-size-96)", display: "inline-flex", flexDirection: "column", alignItems: "center", gap: "var(--tasty-space-xs)" }}>
          <FloatingKeys rows={1} cols={1} keys={[k(c)]} label={c} />
          <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-primary)" }}>{c}</span>
        </span>
      ))}
    </div>
  );
}

const size = (r, c) => { const s = padSize(r, c); return `${s.width} by ${s.height}`; };

export function FloatingKeysSection() {
  return (
    <Section id="floating-keys" title="Floating keys">
      <div>
        <Spec id="pad-states" title="The pad">
          <Stage eager variant="column" style={column}>
            <Cluster label="After a new install: on, the first setup of 2 rows of 3, at the right edge, halfway down"><Workspace y={248} /></Cluster>
            <Cluster label="Free, off every edge"><Workspace x={60} y={200} /></Cluster>
            <Cluster label="A pad the user made: combinations, letter keys, an icon, an empty cell"><Workspace pad={MIXED} x={60} y={200} /></Cluster>
          </Stage>
          <Views>
            <View name="pad-pressed" label="A key pressed: it types on release"><Workspace height={360} x={60} y={120} pressed={1} /></View>
            <View name="pad-held" label="Held: the name shows, and the release types nothing"><Workspace height={360} pad={MIXED} x={12} y={100} pressed={1} name={1} /></View>
            <View name="pad-dragging" label="Moving: no key is pressed, the edge is lighter"><Workspace height={360} x={60} y={140} dragging /></View>
            <View name="pad-right" label="Attached to the right edge" wide><Workspace height={360} y={120} /></View>
            <View name="pad-corner" label="Attached in the bottom right corner" wide><Workspace height={360} y="end" /></View>
            <View name="pad-top" label="Attached to the top: under the tab bar, never over it"><Workspace height={360} x={60} y="start" buttons={SAMPLE.slice(0, 3)} /></View>
            <View name="pad-empty" label="Every cell empty: the pad stays and can be moved"><Workspace height={360} pad={{ rows: 2, cols: 3, keys: [] }} x={60} y={120} /></View>
            <View name="pad-colored" label="A key with an icon in the file's colors"><Workspace height={360} pad={{ rows: 1, cols: 3, keys: [k("Ctrl+R", { iconNode: <ColorIcon size="android-pad-glyph-size" /> }), k("Up"), k("Enter")] }} x={60} y={140} /></View>
          </Views>
          <SpecTable head={["State", "Rule"]}
            rows={[
              ["At rest", "A translucent pad with a border-frame line, rounded corners and the popover shadow. Each key is a square one layer more opaque, so its glyph reads and the terminal still shows in the gaps"],
              ["Pressed", "overlay-active on the key. Nothing is typed yet. The release types the key once; there is no repeat"],
              ["Held", "When the press becomes a long press: one haptic tick, and the key's name as a chip centred over it, 8 dp above the pad, or below the pad when there is no room above, kept inside the workspace. From then on the release types nothing"],
              ["Moving", "Once the finger passes the system's touch slop, anywhere on the pad, the pad follows it. The pressed ground and the name go, the line turns border-control-raised, and the release types nothing, also when the finger came back to where it started"],
              ["Attached", "The pad sits flush on the edge, with no margin. On that side it has no line, and the two corners there are square. In a corner both sides are attached and only the inner corner is rounded"],
              ["Attaching", "While moving, an edge of the pad within android-pad-snap of the workspace's edge goes flush to it at once, with no animation. It comes off when the finger has moved further than that from the edge. The pad never leaves the workspace"],
              ["Empty cell", "The pad's ground alone, with no key and no mark, so the terminal shows through it. A tap does nothing and does not reach the terminal; a drag moves the pad"],
              ["Under the pad", "The pad takes every touch inside its edge, the gaps included. It never takes focus, and never opens or closes the on-screen keyboard"],
              ["Read aloud", "Each key is a button named by its combination, such as Ctrl+C, whatever its picture. An empty cell is skipped"],
            ]} />
        </Spec>

        <Spec id="pad-place" title="Where it goes">
          <Stage eager variant="column" style={column}>
            <Cluster label="1. Free, low on the screen"><Workspace x={60} y={420} /></Cluster>
            <Cluster label="2. The keyboard opens: moved up just enough"><Workspace x={60} y={420} keyboard={KEYBOARD_PORTRAIT} /></Cluster>
            <Cluster label="3. The keyboard closes: back where it was"><Workspace x={60} y={420} /></Cluster>
          </Stage>
          <Views>
            <View name="pad-place-bottom" label="Attached to the bottom, keyboard open: on the keyboard's edge" wide><Workspace y="end" keyboard={KEYBOARD_PORTRAIT} /></View>
            <View name="pad-place-popup" label="A popup open: the pad is under the scrim">
              <div style={{ width: `${PORTRAIT}px`, height: `${TALL}px`, display: "flex" }}><ListPopup title={titles(2)[1]} under={<Workspace y={248} />}><TabMenu index={1} count={2} /></ListPopup></div>
            </View>
            <View name="pad-place-landscape" label="The phone turned: still on the right edge" wide><Workspace width={LANDSCAPE} height={SHORT} y={109} /></View>
            <View name="pad-place-tight" label="Turned, with the keyboard open and 3 rows: the pad is taller than the room, and a drag shows the rest" wide><Workspace width={LANDSCAPE} height={SHORT} keyboard={KEYBOARD_LANDSCAPE} pad={{ rows: 3, cols: 3, keys: ["Esc", "Tab", "Enter", ...FIRST.keys.map((x) => x.chord)].map((c) => k(c)) }} y="end" /></View>
          </Views>
          <SpecTable head={["When", "Rule"]}
            rows={[
              ["Its area", "The workspace under the top row's tab bar, between the bars on the screen's edges, inside the system bars and above an open on-screen keyboard. The bars, the tabs, the Easy controls buttons and the logo are never covered. It may cover a tab bar lower on the screen, when panes are split downwards"],
              ["Under the tab bar", "Attached to the top, the pad covers the 8 dp the bar's buttons reach below the bar, and takes the touches there. The buttons keep their drawn height"],
              ["First place", "The right edge, halfway down: near the thumb, and clear of the prompt at the top or the bottom"],
              ["Remembered place", "In the layout on screen, so every screen size with that layout has it. Each axis is the edge the pad is attached to, or its distance from the area's left or top. It is kept when the app closes, and turning the pad off and on keeps it"],
              ["Keyboard opens", "Attached to the bottom, it moves to the keyboard's edge. Otherwise it stays, and moves up only as far as it must to be whole. When the keyboard closes, it returns"],
              ["Moved while the keyboard is open", "The new place is the remembered one"],
              ["A size with no place of its own", "Where the window comes to a size that uses another size's settings, or is asked about, the pad takes the place of the settings on screen by the next rule"],
              ["Turned, resized, or a bar opens or collapses", "An attached side stays attached. A free axis keeps its share of the free length, so a pad in the middle stays in the middle"],
              ["Larger than the area", "The pad keeps its size and covers the area on that axis; a drag brings either end into view, so every key can be reached. It is not made smaller: the user closes the keyboard or picks a smaller size"],
              ["Popup or menu open", "The pad stays where it is, under the scrim, and takes no touch"],
              ["Page open", "The page covers it, as it covers the rest of the workspace"],
              ["Explorer and viewers", "Surfaces of a tab, so the pad stays over them"],
            ]} />
        </Spec>

        <Spec id="pad-sizes" title="Sizes">
          <Stage eager variant="column" style={column}>
            <Cluster label={`Smallest, 1 by 1: ${size(1, 1)} dp`}><Workspace height={360} pad={SMALL} y={130} /></Cluster>
            <Cluster label={`1 row of 4: ${size(1, 4)} dp`}><Workspace height={360} pad={ROW} x={60} y="end" /></Cluster>
            <Cluster label={`Largest, 5 rows of 6: ${size(5, 6)} dp`}><Workspace pad={LARGE} x={21} y="end" /></Cluster>
          </Stage>
          <Views>
            <View name="pad-sizes-tablet" label="Tablet: the first setup, the same size" wide><Workspace width={TABLET} height={TABLET_HEIGHT} y={228} /></View>
            <View name="pad-sizes-tablet-large" label="Tablet: 5 rows of 6" wide><Workspace width={TABLET} height={TABLET_HEIGHT} pad={LARGE} y="end" /></View>
          </Views>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Rows", "1 to 5. Five are 266 dp, which still fits over a phone turned on its side"],
              ["Columns", "1 to 6. Six are 318 dp, the most that fits a 360 dp phone and leaves room to move"],
              ["First setup", `2 rows of 3, ${size(2, 3)} dp`],
              ["Cell", "48 dp on every screen. The pad does not scale with the window or the font size"],
            ]} />
        </Spec>

        <Spec id="pad-faces" title="Key pictures">
          <Stage eager variant="column">
            <Cluster label="Named keys: a glyph each"><Faces chords={Object.keys(KEY_GLYPHS)} /></Cluster>
            <Cluster label="Letters, digits, symbols, function keys and Insert: the keycap's legend"><Faces chords={["A", "Y", "1", "/", "`", "\\", "[", "F1", "F12", "Insert"]} /></Cluster>
            <Cluster label="With modifiers: their marks over the key"><Faces chords={["Ctrl+C", "Alt+B", "Shift+A", "Meta+K", "Shift+Tab", "Ctrl+Right", "Ctrl+Shift+W", "Alt+F4", "Ctrl+Alt+Delete", "Ctrl+Alt+Shift+Meta+D"]} /></Cluster>
          </Stage>
          <SpecTable head={["Key", "Picture", "Icon"]} mono={[0, 2]}
            rows={Object.entries(KEY_GLYPHS).map(([name, icon]) => [name, <KeyFace chord={name} />, icon])} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["One key", "The glyph at android-pad-glyph-size, or the legend in the mono face at font-size-max, semibold"],
              ["A letter key", "Its legend in upper case, as on a keycap. The key without Shift types the lower-case letter, as a keyboard does; Shift+A shows the Shift mark over the A"],
              ["Modifiers", "A row of marks at android-pad-mark-size over the key, in the order Ctrl, Alt, Shift, Meta, and the key's glyph at icon-size-md. All four fit the cell"],
              ["A picked icon", "Takes the place of the whole picture, marks included, at android-pad-glyph-size. An icon in the file's colors is drawn as it is"],
              ["Forgotten what a picture means", "Hold the key: its name shows and nothing is typed (The pad)"],
              ["Font size", "The legend is drawn in dp, not sp, so a larger font never pushes it out of the cell"],
            ]} />
        </Spec>

        <Spec id="pad-ground" title="On any terminal color">
          <Stage eager variant="column" style={column}>
            <Cluster label="All white under the pad"><OnColor token="capture-edge-light" /></Cluster>
            <Cluster label="All black under the pad"><OnColor token="capture-edge-dark" /></Cluster>
            <Cluster label="White, a key pressed"><OnColor token="capture-edge-light" pad={FIRST} pressed={1} /></Cluster>
            <Cluster label="Black, a key pressed"><OnColor token="capture-edge-dark" pad={FIRST} pressed={1} /></Cluster>
          </Stage>
          <SpecTable head={["text-primary on a key", "Mocha", "Latte"]} mono={[1, 2]}
            rows={[
              ["On the terminal's own ground", "12.00", "7.19"],
              ["The worst color under the pad: white in Mocha, black in Latte", "6.83", "4.91"],
              ["The same, pressed", "4.77", "3.80"],
            ]} />
        </Spec>

        <Spec id="pad-values" title="Values">
          <SpecTable head={["Token", "Reads", "Value", "Sets"]} mono={[0, 1, 2]} rows={FLOATING_KEYS_TOKENS.map(([n, from, use]) => [n, from, <TokenValue name={n} />, use])} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]}
            rows={[
              ["Pad", "android-pad-bg", ""],
              ["Pad line", "", "border-frame"],
              ["Pad line, moving", "", "border-control-raised"],
              ["Key", "android-pad-key-bg", "text-primary"],
              ["Key pressed", "overlay-active", "text-primary"],
              ["Name of a held key", "bg-panel", "the key chip's"],
              ["Lift", "shadow-popover", ""],
            ]} />
        </Spec>
      </div>
    </Section>
  );
}
