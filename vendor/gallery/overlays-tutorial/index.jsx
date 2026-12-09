import React from "react";
import { Button } from "../../components/index.js";
import { Section, Spec, Stage, Meta, Note, Do, Views, View } from "../parts/specimen.jsx";
import { TutorialPicker, RemoteBadgeShot, PICKER_TABS } from "./picker.jsx";
import { PICKER_COPY } from "./picker-copy.js";

// Tasty Gallery — Overlays · Tutorial (the 6th overlay family)
// Marker overlay (floating geometric marker) + Callout bubble + Topic picker
// popup (picker.jsx). Opened from the Tools → Tutorial menu. See overlays-*.jsx for the rest.



const NAV = [
  { id: "marker", label: "Marker overlay" },
  { id: "callout", label: "Callout bubble" },
  { id: "topics", label: "Topic picker" },
  { id: "remote-lesson", label: "Remote lesson" },
  { id: "composite", label: "Composite step" },
];

// ── faux app shell the overlays float above ──
function App({ children, activeWs = 0 }) {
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

function Marker({ style, kind = "ring" }) {
  const s = { ...ring, ...style };
  if (kind === "glow") s.boxShadow = glowShadow;
  return <div style={s} />;
}

function Scrim() { return <div style={{ position: "absolute", inset: 0, background: "var(--tasty-scrim-bg)", pointerEvents: "none" }} />; }

// ── Callout ──
// Every callout here is the ko copy, so its buttons read the app's ko values: tutorial.btn_skip, btn_back, btn_next.
// As the app's callout.rs, btn_skip is a ghost Sm button, btn_back a secondary Sm and btn_next a primary Sm.
// The ghost sits on the raised callout, so it takes ground="raised" (button-ghost-raised-fg). The app's callout.rs passes
// no ground and gets the panel ink, button-ghost-fg, which is 4.05:1 on raised in Latte: the app should pass the raised ground.
const CALLOUT_KO = { skip: "목록", back: "이전", next: "다음" };
const CALLOUT_EN = { skip: "Topics", back: "Back", next: "Next" };

// media: an optional static picture between the title and the body (the remote lesson's cropped screenshot).
function Callout({ tail = "up", step, total = 5, title, body, media, first, labels = CALLOUT_KO, style }) {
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

// Each window is never narrower than its popup and a space-lg margin on each side (min-width: max-content), as the
// scrim Backdrop is: in a narrower column the stage scrolls instead of the window cutting the popup.
function PickerWindow({ children }) {
  return (
    <div style={{ position: "relative", minHeight: "var(--tasty-size-360)", minWidth: "max-content", padding: "var(--tasty-space-lg)", display: "grid", placeItems: "center", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <Scrim />{children}
    </div>
  );
}

function Page() {
  return (
    <>
      <Section id="marker" title="Marker overlay — floating geometric marker">
        <Spec id="marker-an-independent-shape-drawn-over-a-target" title="Marker — an independent shape drawn over a target"
          when={<>After Modal / Popup / Toast / Banner / Modifier-hint, <b>Marker</b> is the 6th overlay concept — and the only one carrying <b>no message</b>. It is a pure geometric ring/leader drawn at a rect on the <b>top z-layer</b>, <b>never</b> touching the target widget's own border, <b>pointer-events:none</b> so clicks pass through. Fired only by the <b>Tools → Tutorial</b> flow.</>}>
          <Stage variant="solo" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16, padding: 16, background: "var(--tasty-bg-app)" }}>
            {/* The faux app inside is absolutely placed and has no width of its own, so each window keeps a floor that holds
                the sidebar, the tab row and the terminal line; a narrower column scrolls the stage. */}
            <div style={{ position: "relative", height: 150, minWidth: "var(--tasty-tutorial-marker-specimen-min-width)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
              <App /><Marker kind="ring" style={{ left: 34, top: 38, right: 16, bottom: 22 }} />
              <span style={{ position: "absolute", left: 8, bottom: 6, fontSize: 10, fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-muted)" }}>ring — solid 2px</span>
            </div>
            <div style={{ position: "relative", height: 150, minWidth: "var(--tasty-tutorial-marker-specimen-min-width)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
              <App /><Scrim /><Marker kind="glow" style={{ left: 34, top: 38, right: 16, bottom: 22 }} />
              <span style={{ position: "absolute", left: 8, bottom: 6, fontSize: 10, fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-primary)" }}>glow + spotlight — default</span>
            </div>
          </Stage>
          <Meta
            specs={[["family", "Modal · Popup · Toast · Banner · Modifier-hint · Marker"], ["z-layer", "top — above all content"], ["pointer", "none (clicks pass through)"], ["ring width", "2px (--tasty-focus-ring-width)"], ["radius", "4px (--tasty-radius)"], ["highlight", "static glow default · pulse opt (reduced-motion → static)"], ["fires on", "Tools → Tutorial only"]]}
            tokens={[{ tok: "--tasty-accent-primary", use: "ring", color: "var(--tasty-accent-primary-raised)" }, { tok: "--tasty-tutorial-marker-glow-inner", use: "halo, 3px spread" }, { tok: "--tasty-tutorial-marker-glow-outer", use: "halo, 16px blur" }, { tok: "--tasty-focus-ring-width", use: "2px stroke" }, { tok: "--tasty-scrim-bg", use: "spotlight dim", color: "var(--tasty-scrim-bg)" }, { tok: "--tasty-radius", use: "corner" }]} />
          <Note><b>Decision 3 (강조):</b> default = 2px solid ring + static glow; <b>pulse</b> is opt-in only and falls back to a static ring under <code>prefers-reduced-motion</code>. <b>Decision 1 (딤):</b> spotlight scrim ON by default, user-disableable.</Note>
        </Spec>
      </Section>

      <Section id="callout" title="Callout bubble">
        <Spec id="callout-title-body-progress-back-next-skip-4-way-tail" title="Callout — title · body · progress · Back/Next/Topics · 4-way tail"
          when={<>The guidance bubble pinned to a marker. Fixed <b>244px</b> wide (i18n growth absorbed vertically), a <b>tail</b> points at the marker in one of 4 directions, and edge-avoidance flips the tail + clamps the body into the 8px safe area while the tail keeps aiming at the marker corner.</>}>
          <Stage variant="solo" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 24, padding: 24, background: "var(--tasty-bg-app)", placeItems: "center" }}>
            {/* The basics topic in the app's order (workspace, pane, tab, surface, summary), with its ko copy as written. */}
            <div style={{ position: "relative" }}><Callout tail="up" step={2} title="페인" body="각 페인은 자기 탭 바를 갖습니다. 페인을 나누면 서로 다른 탭을 나란히 볼 수 있어요." style={{ position: "relative" }} /></div>
            <div style={{ position: "relative" }}><Callout tail="down" step={3} title="탭" body="페인 안에서 작업을 전환하는 단위입니다. 탭마다 서피스 배치를 따로 가질 수 있어요." style={{ position: "relative" }} /></div>
            <div style={{ position: "relative" }}><Callout tail="left" step={4} title="서피스" body="터미널이나 문서가 표시되는 작업 영역입니다. 한 탭 안에 여러 서피스를 나눠 놓을 수 있어요." style={{ position: "relative" }} /></div>
            <div style={{ position: "relative" }}><Callout tail="right" step={1} first title="워크스페이스" body="작업에 필요한 페인과 탭을 묶는 공간입니다. 사이드바에서 다른 워크스페이스로 전환할 수 있어요." style={{ position: "relative" }} /></div>
          </Stage>
          <Meta
            specs={[["width", "244px fixed"], ["tail", "up · down · left · right (12px diamond)"], ["progress", "2/5 label + dot rail"], ["buttons", "tutorial.btn_skip (ghost Button) · btn_back (secondary) · btn_next (primary) · en Topics · Back · Next · ko 목록 · 이전 · 다음 · ja 一覧 · 戻る · 次へ · zh-Hans 主题 · 上一步 · 下一步"], ["first step", "Back hidden"], ["last step", "btn_next → btn_done (en Done · ko 완료 · ja 完了 · zh-Hans 完成), reopens topic popup"], ["placement", "below → above → right → left; flip on overflow; clamp to 8px safe area"]]}
            tokens={[{ tok: "--tasty-surface-raised", use: "bubble fill", color: "var(--tasty-surface-raised)" }, { tok: "--tasty-border-frame", use: "1px edge + tail — the popup frame", color: "var(--tasty-border-frame)" }, { tok: "--tasty-shadow-modal", use: "floating lift" }, { tok: "--tasty-accent-primary", use: "step · active dot · Next", color: "var(--tasty-accent-primary-raised)" }]} />
          <Do><b>Do</b> reuse the DS <b>Button</b> for all three actions (primary 다음 / secondary 이전 / ghost Button 목록), with 목록 returning to the topic list popup — the callout is for guidance only.</Do>
        </Spec>
      </Section>

      <Section id="topics" title="Topic picker">
        {/* The spec id stays: the app gallery points at it. */}
        <Spec id="topic-list-centered-popup-scrollable-to-start" title="Topic picker — popup tabs, topic status, one action"
          when={<>The entry surface (CenteredFocused popup, standard scrim). Under the title, the <b>popup tab strip</b> of the Remote connections window splits the topics into <b>Basic</b>, <b>Advanced</b>, <b>In-depth</b> and <b>Custom</b>; Custom lists the guides that plugins add. Each row carries its status as a <b>Tag</b> (Not started · In progress · Completed), and the footer holds the action for the selected topic: <b>Start</b>, <b>Resume</b> with <b>Restart</b>, or <b>Replay</b>. The list region has one height on every tab, so switching tabs never resizes the popup; a longer list scrolls inside it.</>}>
          <Stage variant="solo" style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16, padding: 16, background: "var(--tasty-bg-app)" }}>
            <PickerWindow><TutorialPicker tab="basic" selected="split-layout" /></PickerWindow>
            <PickerWindow><TutorialPicker tab="custom" selected="deploy" /></PickerWindow>
          </Stage>
          {/* Every tab as a frame: the check does not click a tab. Together they hold the three footer actions and the empty Custom tab. */}
          <Views>
            <View wide name="tutorial-picker-basic" label="Basic — Split a layout in progress: Restart · Resume"><PickerWindow><TutorialPicker tab="basic" selected="split-layout" /></PickerWindow></View>
            <View wide name="tutorial-picker-advanced" label="Advanced — Explorer not started: Start"><PickerWindow><TutorialPicker tab="advanced" selected="explorer" /></PickerWindow></View>
            <View wide name="tutorial-picker-in-depth" label="In-depth — Remote workspace setup completed: Replay"><PickerWindow><TutorialPicker tab="in-depth" selected="remote-setup" /></PickerWindow></View>
            <View wide name="tutorial-picker-custom" label="Custom — plugin guides with their plugin id"><PickerWindow><TutorialPicker tab="custom" selected="deploy" /></PickerWindow></View>
            <View wide name="tutorial-picker-custom-empty" label="Custom — no plugin guides: no action"><PickerWindow><TutorialPicker tab="custom" empty /></PickerWindow></View>
          </Views>
          <Meta
            specs={[["type", "CenteredFocused popup + scrim"], ["width", "360px"], ["header", "title (heading 13 · 600) + close IconButton sm"],
              ["tabs", "PopupTabBarG — the Remote connections tab strip: bg-sidebar band, 2px accent underline + weight 600 on the current tab"],
              ["tab order", PICKER_TABS.map(([, l]) => l).join(" · ")],
              ["list", "height 200px on every tab (the topic list cap) → internal scroll · row gap 4"],
              ["row", "index cap 20 · title body 13 / 500 · description caption 11 · status Tag at the trailing edge · Custom: plugin id mono Tag under the description"],
              ["row states", "selected = surface-active + tutorial-topic-selected-border + accent index cap; title ink text-on-active; Tags take ground active"],
              ["status Tag", "Not started = default · In progress = accent · Completed = success (tutorial.status_new · status_progress · status_done)"],
              ["footer", "Esc hint + the selected topic's action: Start (btn_start) · Restart secondary + Resume primary (btn_restart · btn_resume) · Replay (btn_replay) · nothing without a selection"],
              ["Custom empty", "CenterState, glyph plug, in the same 200 region"]]}
            tokens={[{ tok: "--tasty-bg-panel", use: "popup fill", color: "var(--tasty-bg-panel)" }, { tok: "--tasty-bg-sidebar", use: "tab band", color: "var(--tasty-bg-sidebar)" }, { tok: "--tasty-tab-indicator-width", use: "2px underline" }, { tok: "--tasty-scrim-bg", use: "dim behind", color: "var(--tasty-scrim-bg)" }, { tok: "--tasty-surface-active", use: "selected row", color: "var(--tasty-surface-active)" }, { tok: "--tasty-tutorial-topic-selected-border", use: "selected row edge" }, { tok: "--tasty-size-200", use: "list height" }]} />
          <Note><b>Topic counts.</b> Basic 3, Advanced 4, In-depth 4; Custom grows with installed plugins. The statuses in these frames are sample progress.</Note>
        </Spec>
        <Spec id="tutorial-picker-copy" title="Picker copy — new tutorial keys in four languages"
          when={<>The new <code>tutorial.*</code> keys the picker and the remote lesson add. en is the source; ko, ja and zh-Hans are the Codex translations (zh-Hans by the glossary). Status, action, title and Esc labels reuse the app's existing tutorial keys.</>}>
          <Meta specs={Object.keys(PICKER_COPY.en).map((k) => [k, ["en", "ko", "ja", "zh-Hans"].map((l) => PICKER_COPY[l][k]).join("  ·  ")])} />
        </Spec>
      </Section>

      <Section id="remote-lesson" title="Remote lesson — a static picture in the callout">
        <Spec id="tutorial-remote-lesson-badge-picture" title="Remote workspace setup — cropped picture of the Remote badge"
          when={<>The In-depth <b>Remote workspace setup</b> lesson points at something that may not exist yet on this machine, so its callout carries a <b>static cropped picture</b> of a sidebar row of a remote workspace, with its <b>Remote</b> tag, between the title and the setup text. The picture is an image (role img, its alt text a copy key), not a live row: no hover, no pointer. It takes the callout's inner width (210) and a 56px crop, framed with <span className="tok">--tasty-border-frame</span> as the capture view frames a picture.</>}>
          <Stage variant="solo" style={{ display: "grid", placeItems: "center", padding: 24, background: "var(--tasty-bg-app)" }}>
            <div style={{ position: "relative", padding: "0 0 0 var(--tasty-space-md)" }}>
              <Callout tail="left" step={1} total={3} first labels={CALLOUT_EN}
                title={PICKER_COPY.en.step_remote_badge_title} media={<RemoteBadgeShot />} body={PICKER_COPY.en.step_remote_badge_body}
                style={{ position: "relative" }} />
            </div>
          </Stage>
          <Meta
            specs={[["callout", "the tutorial Callout, 244 wide · media slot between title and body · space-sm below"], ["picture", "callout inner width 210 × 56 · bg-sidebar · 1px border-frame · radius 4 · overflow clipped"], ["content", "kit WorkspaceRow: remote workspace, connected, its Remote tag"], ["a11y", "role img · aria-label tutorial.remote_badge_image_alt"], ["copy", "tutorial.step_remote_badge_title · step_remote_badge_body"]]}
            tokens={[{ tok: "--tasty-bg-sidebar", use: "picture ground", color: "var(--tasty-bg-sidebar)" }, { tok: "--tasty-border-frame", use: "picture frame", color: "var(--tasty-border-frame)" }, { tok: "--tasty-size-56", use: "crop height" }]} />
        </Spec>
      </Section>

      <Section id="composite" title="Composite — a tutorial step in place">
        <Spec id="step-1-4" title="Step 1 / 5 — 워크스페이스"
          when={<>Popup closed: marker (glow ring) + spotlight dim + callout only. Per <b>Decision 2</b>, step 1 wraps the whole workspace content area (tabs + surface + status, sidebar excluded), and the marker then shrinks to the pane, tab and surface. The summary shows only the callout.</>}>
          <Stage variant="solo" style={{ padding: 0, background: "var(--tasty-bg-app)" }} minHeight={340}>
            {/* Every part inside is absolutely placed, so the frame takes the stage's width itself (it shrank to its 2px
                border before) and keeps a floor that holds the callout and its tail; a narrower column scrolls the stage. */}
            <div style={{ position: "relative", flex: "1 1 100%", minWidth: "var(--tasty-tutorial-step-specimen-min-width)", height: 340, borderRadius: "var(--tasty-radius)", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
              <App />
              <Scrim />
              <Marker kind="glow" style={{ left: 124, top: 8, right: 10, bottom: 8 }} />
              {/* step 1 of the basics topic's 5 (the app's topic.steps.len()), its ko copy as written */}
              <Callout tail="right" step={1} total={5} first title="워크스페이스"
                body="작업에 필요한 페인과 탭을 묶는 공간입니다. 사이드바에서 다른 워크스페이스로 전환할 수 있어요."
                style={{ left: 150, top: 120 }} />
            </div>
          </Stage>
          <Note><b>동작:</b> 다음 → step 2 (페인으로 마커 축소) · 이전 → 이전 · 목록/Esc → 주제 목록 팝업 복귀 · 마지막 step 완료 → 목록 팝업 재open. 마커·딤은 <code>pointer-events:none</code>.</Note>
        </Spec>
      </Section>
    </>
  );
}

export const page = {
  active: "overlays-tutorial",
  nav: NAV,
  head: {
  title: "Overlays · Tutorial",
  intro: "Explore tutorial markers, callouts, and the topic picker. See how these elements work together to guide someone through the parts of the app.",
  
},
  content: <Page />,
};

export default function GalleryRoute() {
  return page.content;
}
