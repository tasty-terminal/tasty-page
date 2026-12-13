import React from "react";
import { Toast } from "../../components/index.js";
import { Spec, Stage, Meta, Note, Views, View } from "../parts/specimen.jsx";
import { TabCell, Surface as TermSurface, WsRow } from "./move-source.jsx";
import { SurfaceState, StateScreen, LoadingOverlayDim, stateScreenProps } from "../../ui_kits/terminal/surface_state.jsx";
import { SurfaceFocusEdge, surfaceBed } from "../../ui_kits/terminal/surface_focus.jsx";
import { SURFACE_STATE_COPY, stateCopy } from "../../ui_kits/terminal/surface_state_copy.js";

// Tasty Gallery — Layouts › Surface state screens. What a surface shows while its content is not drawn here (local
// rendering paused, connection lost, turned off, could not create), and Loading in every layout scope, full or dimmed.
// Mounted by layouts/index.jsx.

const capS = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", marginBottom: "var(--tasty-space-xs)" };
const Cap = ({ children }) => <div className="g-cap" style={capS}>{children}</div>;
const Cell = ({ label, children }) => <div><Cap>{label}</Cap>{children}</div>;
const row = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-md)", alignItems: "flex-start" };
const stageBox = (children) => <div style={{ ...row, padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)" }}>{children}</div>;

const CWD = "~/dev/tasty";
const ERR = "Failed to spawn PTY: No such file or directory (os error 2)";

// Live terminal content in a surface box of a given size: the move-source terminal mock.
function Term({ w = 360, h = 220, focused = true, edge, cmd = "cargo test --workspace" }) {
  return <div style={{ width: w, height: h, flex: "none", display: "flex" }}><TermSurface focused={focused} edge={edge} cmd={cmd} /></div>;
}
// A page in a webview and a plugin's own mesh drawing: content the host does not paint.
function Page({ focused = true }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)" }}>
      <SurfaceFocusEdge focused={focused} />
      <div data-audit-exempt="html-page" style={{ flex: 1, padding: "var(--tasty-space-md)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", background: "var(--tasty-bg-app)" }}>
        {[90, 70, 80, 40].map((p, i) => <span key={i} style={{ display: "block", height: i ? 8 : 12, width: `${p}%`, borderRadius: "var(--tasty-radius-sm)", background: "var(--tasty-surface-raised)" }} />)}
      </div>
    </div>
  );
}
function Mesh({ focused = true }) {
  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)" }}>
      <SurfaceFocusEdge focused={focused} />
      <div data-audit-exempt="third-party-plugin" style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-md)" }}>
        {[40, 70, 55, 90, 30, 65, 80].map((p, i) => <span key={i} style={{ flex: 1, height: `${p}%`, background: i % 2 ? "var(--tasty-accent-info)" : "var(--tasty-accent-primary)" }} />)}
      </div>
    </div>
  );
}

// The live demo: one terminal surface you can move through the states with the screens' own buttons.
function StateDemo() {
  const [st, setSt] = React.useState("minimized");
  const timer = React.useRef(null);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const after = (next, ms = 1200) => { clearTimeout(timer.current); timer.current = setTimeout(() => setSt(next), ms); };
  const onAction = (k) => {
    if (k === "show_screen") setSt("shown");
    if (k === "turn_on") { setSt("turning-on"); after("running"); }
  };
  const menu = (label, next) => <button type="button" onClick={next} style={{ font: "inherit", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)", background: "none", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", padding: "0 var(--tasty-space-sm)", height: "var(--tasty-button-height-sm)", cursor: "pointer" }}>{label}</button>;
  let body;
  if (st === "shown") body = <Term focused={false} edge="hard" w={420} h={240} />;
  else if (st === "running") body = <Term w={420} h={240} />;
  else if (st === "turning-off") body = <div style={{ position: "relative", width: 420, height: 240 }}><LoadingOverlayDim text={stateCopy("surface_state.turning_off")}><TermSurface focused cmd="cargo test --workspace" /></LoadingOverlayDim></div>;
  else if (st === "turning-on") body = <SurfaceState state="loading" loadingText={stateCopy("surface_state.turning_on")} w={420} h={240} />;
  else body = <SurfaceState state={st} summary={CWD} error={ERR} onAction={onAction} w={420} h={240} />;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
      <div className="g-cap" style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-xs)", alignItems: "center", ...capS, marginBottom: 0 }}>
        <span>set the state:</span>
        {menu("rendering paused", () => setSt("minimized"))}
        {menu("connection lost", () => setSt("disconnected"))}
        {menu(stateCopy("surface_state.turn_off"), () => { setSt("turning-off"); after("off"); })}
        {menu("could not create", () => setSt("error"))}
        {menu(stateCopy("surface_state.minimize_display"), () => setSt("minimized"))}
      </div>
      {body}
    </div>
  );
}

export function SurfaceStateScreensSpec() {
  const t = (k) => stateCopy(`surface_state.${k}`);
  return (
    <Spec id="surface-state-screens" title="State screens — rendering paused, connection lost, turned off, could not create"
      when={<>Four surface states replace the content with a <b>state screen</b>, the widget the explorer and image surfaces already use: glyph, title, a body line, a summary line and a button row, centred, with the one-line compact row under 120. The screen sits where the content would and shows focus the way that kind does. <b>{t("minimized_title")}</b>: this computer stops drawing a surface that is used from another computer; the surface keeps running and the remote side keeps getting what it needs. <b>{t("show_screen")}</b> appears when the surface can be mirrored and is held by another; it draws the content here again, held: the bed paints unfocused, the peach hard ring shows, and input stays off, so it gives no control. <b>{t("minimize_display")}</b> goes back. <b>{t("stop_remote_display")}</b> appears when this surface is shown on another computer at this computer&apos;s request; it ends that showing and nothing else. <b>{t("disconnected_title")}</b>: the computer that holds this surface dropped the connection; the surface there keeps running. It has no button, because reconnecting from here is not defined. <b>{t("off_title")}</b>: the surface keeps its place and what it needs to start again, and its program is stopped; <b>{t("turn_on")}</b> starts it from that. <b>{t("create_failed_title")}</b>: the place was made and its content was not; the system&apos;s message follows, untranslated, and there is no button, because retry and close from here are not defined. Use the buttons and the row above the surface to move through them.</>}>
      <Stage variant="tight" eager>{stageBox(<StateDemo />)}</Stage>
      <Views>
        <View name="surface-state-minimized-focused" label={`${t("minimized_title")}, focused · ${t("show_screen")}`}><SurfaceState state="minimized" summary={CWD} /></View>
        <View name="surface-state-minimized-unfocused" label="unfocused"><SurfaceState state="minimized" focused={false} summary={CWD} /></View>
        <View name="surface-state-minimized-reverse" label={`shown on another computer at this one's request · ${t("show_screen")} and ${t("stop_remote_display")}`}><SurfaceState state="minimized" summary={CWD} reverse /></View>
        <View name="surface-state-minimized-reverse-only" label={`not mirrorable, reverse attach only · ${t("stop_remote_display")}`}><SurfaceState state="minimized" summary={CWD} canShow={false} reverse /></View>
        <View name="surface-state-minimized-no-button" label="neither applies · no button row"><SurfaceState state="minimized" summary={CWD} canShow={false} /></View>
        <View name="surface-state-minimized-shown" label={`after ${t("show_screen")} · content drawn, held: unfocused bed, hard ring, no input`}><Term focused={false} edge="hard" /></View>
        <View name="surface-state-disconnected" label={`${t("disconnected_title")} · host: the attach profile name`}><SurfaceState state="disconnected" host="work-laptop" /></View>
        <View name="surface-state-disconnected-no-profile" label="no profile name · attach.mirror_pill_label (Remote / 원격 / リモート / 远程) in the UI face"><SurfaceState state="disconnected" focused={false} host="Remote" /></View>
        <View name="surface-state-off-focused" label={`${t("off_title")}, focused · ${t("turn_on")}`}><SurfaceState state="off" summary={CWD} /></View>
        <View name="surface-state-off-unfocused" label="unfocused"><SurfaceState state="off" focused={false} summary={CWD} /></View>
        <View name="surface-state-error-focused" label={`${t("create_failed_title")}, focused · the system's message, untranslated`}><SurfaceState state="error" error={ERR} /></View>
        <View name="surface-state-error-unfocused" label="unfocused"><SurfaceState state="error" focused={false} error={ERR} /></View>
        <View name="surface-state-compact" label="Under 120 tall · the compact row: glyph, title, buttons; body and summary in the title's tooltip" wide>
          <div style={row}>
            {["minimized", "disconnected", "off", "error"].map((s) => <SurfaceState key={s} state={s} summary={CWD} error={ERR} w={300} h={96} />)}
          </div>
        </View>
        <View name="surface-state-narrow" label="A narrow split, 180 wide · the body and summary wrap inside the bed less 16 on each side" wide>
          <div style={row}>
            {["minimized", "off", "error"].map((s) => <SurfaceState key={s} state={s} summary="~/dev/tasty/crates/tasty-ui-widgets" error={ERR} reverse w={180} h={260} />)}
          </div>
        </View>
        <View name="surface-state-languages" label="ko · ja · zh-Hans" wide>
          <div style={row}>
            {["ko", "ja", "zh-Hans"].map((l) => <SurfaceState key={`m${l}`} lang={l} state="minimized" summary={CWD} reverse w={300} h={240} />)}
            {["ko", "ja", "zh-Hans"].map((l) => <SurfaceState key={`o${l}`} lang={l} state="off" summary={CWD} w={300} h={200} />)}
            {["ko", "ja", "zh-Hans"].map((l) => <SurfaceState key={`d${l}`} lang={l} state="disconnected" w={300} h={200} />)}
            {["ko", "ja", "zh-Hans"].map((l) => <SurfaceState key={`e${l}`} lang={l} state="error" error={ERR} w={300} h={200} />)}
          </div>
        </View>
      </Views>
      <Meta
        specs={[
          ["widget", "the explorer and image state screen (state_screen): glyph 16 at 1.6× · title body 13, balanced · body caption 11 text-muted · summary caption 11 text-muted · buttons Button secondary sm · stack space-sm, buttons space-xs further"],
          ["lines", "body and summary at most surface-state-line-width 200, or the region less 16 on each side · balanced · a path breaks anywhere"],
          ["compact", "region under explorer-state-compact-below 120: one row, glyph unscaled, title ends in …, body and summary in its tooltip, buttons kept"],
          ["ground", "a bed kind: the bed for the focus state · an edge kind (html, plugin webview, plugin mesh): base under the focus edge, native page hidden while the screen shows"],
          [t("minimized_title"), <>eyeOff · text-muted glyph · title text-secondary · body · summary · <code>show_screen</code> when mirrorable and held by another · <code>stop_remote_display</code> when shown elsewhere at this computer&apos;s request · both: that order</>],
          [t("show_screen"), <>draws the content held: unfocused bed, <span className="tok">--tasty-surface-occupied-hard-border</span> ring, no input · back with the command <code>minimize_display</code></>],
          [t("disconnected_title"), "globeOff · text-muted · body · summary: the host text rule (attach profile name in mono, or the word Remote in the UI face) · no button"],
          [t("off_title"), <>power · text-muted · body · summary · <code>turn_on</code></>],
          [t("create_failed_title"), <>alertTriangle · glyph and title <span className="tok">--tasty-surface-state-error-fg</span> · the system&apos;s message on the summary line, mono · no button</>],
          ["summary", "terminal, explorer: the cwd · markdown, html, image: the document path or URL · a kind with neither: its display name in the UI face, never a made-up path"],
        ]}
        tokens={[
          { tok: "--tasty-surface-state-error-fg", use: "could not create: glyph and title (→ accent-danger-raised)", color: "var(--tasty-surface-state-error-fg)" },
          { tok: "--tasty-surface-state-line-width", use: "body, summary, progress: 200" },
          { tok: "--tasty-explorer-state-compact-below", use: "compact row under 120" },
          { tok: "--tasty-text-muted", use: "glyph, body, summary", color: "var(--tasty-text-muted)" },
          { tok: "--tasty-text-secondary", use: "title", color: "var(--tasty-text-secondary)" },
          { tok: "--tasty-surface-bed-focused", use: "bed, focused", color: "var(--tasty-surface-bed-focused)" },
          { tok: "--tasty-surface-bed-unfocused", use: "bed, unfocused", color: "var(--tasty-surface-bed-unfocused)" },
        ]} />
      <Note>Strings: {Object.entries(SURFACE_STATE_COPY).map(([k, v], i) => <React.Fragment key={k}>{i ? " · " : ""}<code>{k}</code> “{v.en}” / “{v.ko}” / “{v.ja}” / “{v["zh-Hans"]}”</React.Fragment>)}. The keys are the proposed app keys under <code>[surface_state]</code> and <code>[toast]</code>. <code>surface_state.minimize_display</code> and <code>surface_state.turn_off</code> are command names for the palette, the keybinding list and the surface menu; where the menu rows go is set when the product sets how a surface is minimized by hand and where turning off is offered.</Note>
    </Spec>
  );
}

// Every kind: a state screen on a bed kind takes the bed, on an edge kind base under the edge.
const KINDS = [
  { kind: "terminal", label: "terminal · cwd", summary: CWD },
  { kind: "explorer", label: "explorer · its folder", summary: "~/dev/tasty/src" },
  { kind: "markdown", label: "markdown · the document path · webview hidden", summary: "~/dev/tasty/README.md" },
  { kind: "image", label: "image · the file path", summary: "~/Pictures/diagram.png" },
  { kind: "html", label: "html · the URL · base under the edge", summary: "https://docs.example.com/guide" },
  { kind: "plugin-mesh", label: "plugin mesh · no cwd, no target: the kind's display name", summary: "Flame Graph", mono: false },
];
export function SurfaceStateKindsSpec() {
  return (
    <Spec id="surface-state-kinds" title="Every kind — the same screen on a bed or under the edge"
      when={<>Every surface that can be held from another computer can pause its local rendering, and a surface whose kind can be turned off shows the same off screens, so the screens hold on every kind that has them. A <b>bed kind</b> (terminal, explorer, markdown, image, workflow) puts the screen on its bed for the focus state. An <b>edge kind</b> (html, a plugin webview, a plugin mesh) puts it on <b>base under the focus edge</b>, as the webview chrome tiles do, and the native page is hidden while the screen shows. The summary line says which surface it is: the cwd, the document path or URL, or, for a kind with neither, its display name in the UI face. Nothing makes up a path for a kind that has none.</>}>
      <Stage variant="tight">{stageBox(KINDS.slice(0, 3).map((k) => <Cell key={k.kind} label={k.label}><SurfaceState kind={k.kind} state="minimized" summary={k.summary} summaryMono={k.mono !== false} w={280} h={220} /></Cell>))}</Stage>
      <Views>
        {KINDS.map((k) => (
          <View key={k.kind} name={`surface-state-kind-${k.kind}`} label={`${k.label} · paused and off, focused and unfocused`} wide>
            <div style={row}>
              <SurfaceState kind={k.kind} state="minimized" summary={k.summary} summaryMono={k.mono !== false} w={260} h={220} />
              <SurfaceState kind={k.kind} state="minimized" focused={false} summary={k.summary} summaryMono={k.mono !== false} w={260} h={220} />
              <SurfaceState kind={k.kind} state="off" summary={k.summary} summaryMono={k.mono !== false} w={260} h={200} />
              <SurfaceState kind={k.kind} state="off" focused={false} summary={k.summary} summaryMono={k.mono !== false} w={260} h={200} />
            </div>
          </View>
        ))}
      </Views>
      <Meta specs={[["bed kinds", "terminal, explorer, markdown, image, workflow: surface-bed-focused / -unfocused"], ["edge kinds", "html, plugin webview, plugin mesh: base, focus edge across the top, native page hidden"], ["mesh", "the host stops compositing the plugin's mesh here; the plugin keeps producing what the remote side needs"]]} />
    </Spec>
  );
}

function Flow({ children }) {
  return <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-sm)", alignItems: "center" }}>{children}</div>;
}
const Arrow = () => <span className="g-cap" style={{ ...capS, marginBottom: 0 }}>→</span>;
const ToastBox = ({ children }) => <div style={{ width: 360, display: "flex", justifyContent: "center", padding: "var(--tasty-space-sm)", background: "var(--tasty-bg-panel)" }}>{children}</div>;

export function SurfaceStatePowerSpec() {
  const t = (k) => stateCopy(`surface_state.${k}`);
  return (
    <Spec id="surface-state-power" title="Turning off and on — the wait and the failure"
      when={<>Turning off saves what the surface needs to start again, then stops it. While that runs the content <b>stays drawn and is dimmed</b> under a Loading card, <b>{t("turning_off")}</b>, because it is still there. Then the {t("off_title")} screen takes its place. Turning on starts it again from what was saved. While that runs there is no content yet, so the screen is the <b>full</b> Loading, <b>{t("turning_on")}</b>; then the content comes back. Neither moves the layout. When turning off fails while saving or preparing the surface <b>stays on</b>, and when turning on fails it <b>stays off</b>: each failure is an error toast and nothing else. A failure after part of it has stopped shows the state it is in, not on; its copy is not set here.</>}>
      <Stage variant="tight">{stageBox(
        <Flow>
          <Term w={240} h={160} />
          <Arrow />
          <div style={{ position: "relative", width: 240, height: 160 }}><LoadingOverlayDim text={t("turning_off")}><TermSurface focused cmd="cargo test --workspace" /></LoadingOverlayDim></div>
          <Arrow />
          <SurfaceState state="off" summary={CWD} w={240} h={160} />
        </Flow>
      )}</Stage>
      <Views>
        <View name="surface-state-turning-off" label={`${t("turn_off")} · ${t("turning_off")} over the dimmed content`}><div style={{ position: "relative", width: 360, height: 220 }}><LoadingOverlayDim text={t("turning_off")}><TermSurface focused cmd="cargo test --workspace" /></LoadingOverlayDim></div></View>
        <View name="surface-state-turn-off-failed" label="Turning off failed while saving or preparing · stays on, error toast" wide>
          <Flow><Term w={360} h={160} /><ToastBox><Toast variant="danger">{stateCopy("toast.surface_turn_off_failed", "en", "No space left on device (os error 28)")}</Toast></ToastBox></Flow>
        </View>
        <View name="surface-state-turning-on" label={`${t("turn_on")} · ${t("turning_on")}, the full Loading`}><SurfaceState state="loading" loadingText={t("turning_on")} /></View>
        <View name="surface-state-turn-on-failed" label="Turning on failed · stays off, error toast" wide>
          <Flow><SurfaceState state="off" summary={CWD} w={360} h={160} /><ToastBox><Toast variant="danger">{stateCopy("toast.surface_turn_on_failed", "en", "The saved folder no longer exists: ~/dev/old-tasty")}</Toast></ToastBox></Flow>
        </View>
        <View name="surface-state-power-toasts-languages" label="The two toasts · ko · ja · zh-Hans" wide>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
            {["ko", "ja", "zh-Hans"].map((l) => (
              <Flow key={l}>
                <ToastBox><Toast lang={l} variant="danger">{stateCopy("toast.surface_turn_off_failed", l, "os error 28")}</Toast></ToastBox>
                <ToastBox><Toast lang={l} variant="danger">{stateCopy("toast.surface_turn_on_failed", l, "os error 2")}</Toast></ToastBox>
              </Flow>
            ))}
          </div>
        </View>
      </Views>
      <Meta specs={[["turning off", "dimmed Loading over the content, text turning_off"], ["turning on", "full Loading, text turning_on"], ["off failed before stopping", "while saving or preparing · stays on · toast.surface_turn_off_failed, {} the error · Toast danger"], ["off failed while stopping", "part of it has already stopped · shows the state it is in, never on · its own copy is a later request"], ["on failed", "stays off · toast.surface_turn_on_failed, {} the error · Toast danger"], ["place", "neither moves the layout"]]} />
    </Spec>
  );
}

// A window cut down to what the scopes need: sidebar, two panes (the left one split), status bar. scope: which rect the
// Loading covers. mode: "overlay" (content dimmed, card over it) or "full" (the Loading screen in place of the content).
function Win({ scope, mode = "overlay", text, progress, w = 600, h = 236 }) {
  const cover = (name, ground, content) => {
    if (scope !== name) return content;
    if (mode === "full") return <div style={{ position: "relative", flex: 1, minWidth: 0, minHeight: 0, display: "flex", background: ground }}><StateScreen {...stateScreenProps("loading", { loadingText: text, progress })} /></div>;
    return <div style={{ position: "relative", flex: 1, minWidth: 0, minHeight: 0, display: "flex" }}><LoadingOverlayDim text={text} progress={progress}>{content}</LoadingOverlayDim></div>;
  };
  const strip = (tabs, focused) => (
    <div style={{ display: "flex", flex: "none", background: focused ? "var(--tasty-surface-raised)" : "var(--tasty-bg-sidebar)", overflow: "hidden" }}>
      {tabs.map((tb) => <TabCell key={tb.label} ground={focused ? "raised" : "mantle"} {...tb} />)}
    </div>
  );
  const paneA = (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
      {strip([{ label: "zsh", active: true }, { label: "build.log" }], true)}
      <div style={{ flex: 1, minHeight: 0, display: "flex", gap: "var(--tasty-border-width)", background: "var(--tasty-border-frame)" }}>
        <TermSurface focused cmd="cargo test" />
        {cover("surface", surfaceBed(false), <TermSurface cmd="tail -f app.log" />)}
      </div>
    </div>
  );
  const paneBBody = <div style={{ flex: 1, minHeight: 0, display: "flex" }}><TermSurface cmd="npm run dev" /></div>;
  const paneBInner = (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
      {strip([{ label: "server.log", active: true }], false)}
      {cover("tab", "var(--tasty-bg-panel)", paneBBody)}
    </div>
  );
  const work = (
    <div style={{ flex: 1, minWidth: 0, display: "flex", gap: "var(--tasty-border-width)", background: "var(--tasty-border-frame)" }}>
      {paneA}
      {cover("pane", "var(--tasty-bg-panel)", paneBInner)}
    </div>
  );
  const inner = (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
        <div style={{ width: 132, flex: "none", display: "flex", flexDirection: "column", gap: "var(--tasty-size-2)", paddingTop: "var(--tasty-space-sm)", background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <WsRow name="tasty-core" active status="running" />
          <WsRow name="docs-site" />
        </div>
        {cover("workspace", "var(--tasty-bg-panel)", work)}
      </div>
      <div style={{ height: "var(--tasty-size-22)", flex: "none", background: "var(--tasty-bg-app)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }} />
    </div>
  );
  return (
    <div style={{ width: w, height: h, flex: "none", display: "flex", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-app)" }}>
      {cover("view", "var(--tasty-bg-app)", inner)}
    </div>
  );
}

export function SurfaceStateLoadingSpec() {
  const t = (k) => stateCopy(`surface_state.${k}`);
  return (
    <Spec id="surface-state-loading" title="Loading — full or dimmed, with no text, a text or progress"
      when={<>Loading is the screen for <b>waiting with no choice</b>; a wait you can cancel or retry is a popup. It shows in one of two ways. <b>Full</b>, where there is nothing to show yet: the state screen with a spinner for its glyph, the text as its title and the progress bar under it. <b>Dimmed</b>, where the content is there and the next step is slow: the content keeps its place and shape under <span className="tok">--tasty-surface-state-dim-bg</span>, and a card at the centre carries the spinner, the text on one line and the bar. The card is raised with a 1px border and no shadow, as it stays inside the rect it covers. Text and progress are each optional, so a Loading may be the spinner alone. It covers exactly <b>its scope</b> (view, workspace, pane, tab or surface) and takes input only there. A Loading on a remote rect whose connection drops gives way to <b>{t("disconnected_title")}</b>. Where the host cannot draw over a native page (the opaque mode of Popups › Over a web page), the dimmed form over a webview becomes the full form, with the page hidden.</>}>
      <Stage variant="tight">{stageBox(
        <>
          <Cell label="full · text and progress"><SurfaceState state="loading" loadingText="Restoring scrollback…" progress={0.42} w={300} h={200} /></Cell>
          <Cell label="dimmed · text and progress"><div style={{ position: "relative", width: 300, height: 200 }}><LoadingOverlayDim text="Waiting for the remote computer…" progress={0.42}><TermSurface focused cmd="cargo test" /></LoadingOverlayDim></div></Cell>
        </>
      )}</Stage>
      <Views>
        <View name="surface-state-loading-full-plain" label="full · spinner alone"><SurfaceState state="loading" w={300} h={200} /></View>
        <View name="surface-state-loading-full-text" label="full · text"><SurfaceState state="loading" loadingText={t("turning_on")} w={300} h={200} /></View>
        <View name="surface-state-loading-full-progress" label="full · text and progress"><SurfaceState state="loading" focused={false} loadingText="Restoring scrollback…" progress={0.42} w={300} h={200} /></View>
        <View name="surface-state-loading-full-progress-only" label="full · progress, no text"><SurfaceState state="loading" progress={0.7} w={300} h={200} /></View>
        <View name="surface-state-loading-dim-plain" label="dimmed · spinner alone"><div style={{ position: "relative", width: 300, height: 200 }}><LoadingOverlayDim><TermSurface focused cmd="cargo test" /></LoadingOverlayDim></div></View>
        <View name="surface-state-loading-dim-text" label="dimmed · text"><div style={{ position: "relative", width: 300, height: 200 }}><LoadingOverlayDim text="Waiting for the remote computer…"><TermSurface cmd="cargo test" /></LoadingOverlayDim></div></View>
        <View name="surface-state-loading-dim-progress" label="dimmed · text and progress"><div style={{ position: "relative", width: 300, height: 200 }}><LoadingOverlayDim text="Waiting for the remote computer…" progress={0.42}><TermSurface focused cmd="cargo test" /></LoadingOverlayDim></div></View>
        <View name="surface-state-loading-dim-narrow" label="dimmed in a 160 split · the text ends in …, the whole text is its tooltip"><div style={{ position: "relative", width: 160, height: 200 }}><LoadingOverlayDim text="Waiting for the remote computer…" progress={0.42}><TermSurface focused cmd="cargo test" /></LoadingOverlayDim></div></View>
        <View name="surface-state-loading-compact" label="full under 120 · spinner and text on one row, the bar under it"><SurfaceState state="loading" loadingText="Restoring scrollback…" progress={0.42} w={300} h={96} /></View>
        <View name="surface-state-loading-webview" label="Over a webview · dimmed where the host can draw over the page; full, page hidden, in opaque mode" wide>
          <div style={row}>
            <Cell label="transparent mode · dimmed"><div style={{ position: "relative", width: 280, height: 200, display: "flex" }}><LoadingOverlayDim text="Loading page…"><Page /></LoadingOverlayDim></div></Cell>
            <Cell label="opaque mode · full, on base under the edge"><SurfaceState kind="html" state="loading" loadingText="Loading page…" w={280} h={200} /></Cell>
            <Cell label="plugin mesh · dimmed"><div style={{ position: "relative", width: 280, height: 200, display: "flex" }}><LoadingOverlayDim text="Loading…"><Mesh /></LoadingOverlayDim></div></Cell>
          </div>
        </View>
        <View name="surface-state-loading-then-disconnected" label={`A Loading on a remote surface whose connection drops → ${t("disconnected_title")}`} wide>
          <Flow>
            <div style={{ position: "relative", width: 280, height: 180 }}><LoadingOverlayDim text="Waiting for the remote computer…"><TermSurface focused cmd="cargo test" /></LoadingOverlayDim></div>
            <Arrow />
            <SurfaceState state="disconnected" host="work-laptop" w={280} h={180} />
          </Flow>
        </View>
      </Views>
      <Meta
        specs={[
          ["when", "a wait with no choice · a wait with cancel or retry is a popup"],
          ["full", "the state screen: spinner as the glyph (16 at 1.6×, spinner-indicator), text as the title (text-secondary), progress under it · on the scope's ground"],
          ["dimmed", "content stays, under surface-state-dim-bg (the scrim value, no blur) · card at the centre"],
          ["card", "surface-state-card-bg raised · 1px surface-state-card-border · radius 4 · padding surface-state-card-padding 12 · no shadow · spinner 16 + text body surface-state-card-fg on one row, space-sm · progress under, space-sm"],
          ["card width", "its content, at most 300 or the rect less 16 on each side · the text ends in … and the whole text is its tooltip"],
          ["progress", "Progress track and fill · progress-height 4 · surface-state-line-width 200, or the card's inner width"],
          ["optional", "text and progress are each optional; the spinner always shows"],
          ["compact", "full form under 120: spinner and text on one row, the bar under it"],
          ["scope", "covers exactly its rect, takes input only there"],
          ["drop", "connection lost during a remote Loading: the connection lost screen replaces it"],
          ["webview", "opaque mode: the dimmed form becomes the full form, page hidden"],
        ]}
        tokens={[
          { tok: "--tasty-surface-state-dim-bg", use: "dims the content (→ scrim-bg)" },
          { tok: "--tasty-surface-state-card-bg", use: "card (→ surface-raised)", color: "var(--tasty-surface-state-card-bg)" },
          { tok: "--tasty-surface-state-card-border", use: "card edge (→ border-default)", color: "var(--tasty-surface-state-card-border)" },
          { tok: "--tasty-surface-state-card-fg", use: "card text (→ text-primary)", color: "var(--tasty-surface-state-card-fg)" },
          { tok: "--tasty-surface-state-card-padding", use: "12" },
          { tok: "--tasty-spinner-indicator", use: "spinner arc", color: "var(--tasty-spinner-indicator)" },
          { tok: "--tasty-progress-fill-bg", use: "bar fill", color: "var(--tasty-progress-fill-bg)" },
        ]} />
    </Spec>
  );
}

export function SurfaceStateScopesSpec() {
  const SC = [["surface", "Surface · the right half of a split"], ["tab", "Tab · the tab's body, its strip stays"], ["pane", "Pane · strip and body"], ["workspace", "Workspace · every pane; sidebar and status bar stay"], ["view", "View · the whole window"]];
  return (
    <Spec id="surface-state-scopes" title="Loading in each scope"
      when={<>The same Loading covers a <b>surface</b>, a <b>tab</b> (its body; the strip stays live), a <b>pane</b> (strip and body), a <b>workspace</b> (every pane; the sidebar and the status bar stay) or the whole <b>view</b>. A child&apos;s Loading never dims its parent: one surface waiting dims that surface only. The full form sits on the scope&apos;s ground: the bed for a surface, base for a tab, pane or workspace, the window background for the view.</>}>
      <Stage variant="tight">{stageBox(<Win scope="pane" text="Restoring layout…" />)}</Stage>
      <Views>
        {SC.map(([s, label]) => <View key={s} name={`surface-state-scope-${s}`} label={`${label} · dimmed`} wide><Win scope={s} text="Restoring layout…" progress={s === "workspace" ? 0.6 : undefined} /></View>)}
        <View name="surface-state-scope-workspace-full" label="Workspace · full, nothing to show yet" wide><Win scope="workspace" mode="full" text="Restoring layout…" progress={0.6} /></View>
        <View name="surface-state-scope-pane-full" label="Pane · full" wide><Win scope="pane" mode="full" text="Restoring layout…" /></View>
        <View name="surface-state-scope-view-full" label="View · full, spinner alone" wide><Win scope="view" mode="full" /></View>
      </Views>
      <Meta specs={[["surface", "the surface rect · full on the bed"], ["tab", "the body under the strip · full on base"], ["pane", "strip and body · full on base"], ["workspace", "every pane · full on base · sidebar and status bar stay"], ["view", "the window's client area · full on bg-app"], ["nesting", "a child's Loading never covers its parent"]]} />
    </Spec>
  );
}
