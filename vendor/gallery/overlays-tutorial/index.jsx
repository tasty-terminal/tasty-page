import React from "react";
import { Section, Spec, Stage, Meta, Note, Do, Views, View } from "../parts/specimen.jsx";
import { TutorialPicker, RemoteBadgeShot, PICKER_TABS } from "./picker.jsx";
import { PICKER_COPY } from "./picker-copy.js";
import { App, Callout, CALLOUT_EN, Marker, Scrim } from "./callout.jsx";
import { NetworkLessonSection } from "./network.jsx";

// Tasty Gallery — Overlays · Tutorial (the 6th overlay family)
// Marker overlay (floating geometric marker) + Callout bubble (callout.jsx) + Topic picker
// popup (picker.jsx) + the network lesson (network.jsx). Opened from the Tools → Tutorial menu. See overlays-*.jsx for the rest.



const NAV = [
  { id: "marker", label: "Marker overlay" },
  { id: "callout", label: "Callout bubble" },
  { id: "topics", label: "Topic picker" },
  { id: "remote-lesson", label: "Remote lesson" },
  { id: "network-lesson", label: "Network lesson" },
  { id: "composite", label: "Composite step" },
];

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
                the sidebar, the tab row and the terminal line; a narrower column scrolls the stage. The caption sits under the
                window, not in it: nothing but the marker is drawn over the scrim. */}
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: "var(--tasty-tutorial-marker-specimen-min-width)" }}>
              <div style={{ position: "relative", height: 150, background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
                <App /><Marker kind="ring" style={{ left: 34, top: 38, right: 16, bottom: 22 }} />
              </div>
              <span style={{ fontSize: "var(--tasty-font-size-micro)", fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-muted)" }}>ring — solid 2px</span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: "var(--tasty-tutorial-marker-specimen-min-width)" }}>
              <div style={{ position: "relative", height: 150, background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)", overflow: "hidden", border: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
                <App /><Scrim /><Marker kind="glow" style={{ left: 34, top: 38, right: 16, bottom: 22 }} />
              </div>
              <span style={{ fontSize: "var(--tasty-font-size-micro)", fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-muted)" }}>glow + spotlight — default</span>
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
          when={<>The entry surface (CenteredFocused popup, standard scrim). Under the title, the <b>popup tab strip</b> of the Remote connections window splits the topics into <b>Basic</b>, <b>Advanced</b>, <b>In-depth</b> and <b>Custom</b>; Custom lists the guides that plugins add. Each row carries its status as a <b>Tag</b> (Not started · In progress · Completed), and the footer holds the action for the selected topic: <b>Start</b>, <b>Resume</b> with <b>Restart</b>, or <b>Replay</b>. The popup is 510 × 510 and the list region fills what the header, tabs and footer leave, so switching tabs never resizes anything; a longer list scrolls inside it.</>}>
          <Stage variant="solo" style={{ display: "grid", padding: 16, background: "var(--tasty-bg-app)" }}>
            <PickerWindow><TutorialPicker tab="in-depth" selected="network" /></PickerWindow>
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
            specs={[["type", "CenteredFocused popup + scrim"], ["size", "--tasty-tutorial-picker-size"], ["in a smaller window", "the popup shrinks with the window and the list gives up the height"], ["header", "title (heading 13 · 600) + close IconButton sm"],
              ["tabs", "PopupTabBarG — the Remote connections tab strip: bg-sidebar band, 2px accent underline + weight 600 on the current tab"],
              ["tab order", PICKER_TABS.map(([, l]) => l).join(" · ")],
              ["list", "the height the header, tabs and footer leave, the same on every tab → internal scroll · row gap 4"],
              ["row", "index cap 20 · title body 13 / 500 · description caption 11 · status Tag at the trailing edge · Custom: plugin id mono Tag under the description"],
              ["row states", "selected = surface-active + tutorial-topic-selected-border + accent index cap; title ink text-on-active; Tags take ground active"],
              ["status Tag", "Not started = default · In progress = accent · Completed = success (tutorial.status_new · status_progress · status_done)"],
              ["footer", "Esc hint + the selected topic's action: Start (btn_start) · Restart secondary + Resume primary (btn_restart · btn_resume) · Replay (btn_replay) · nothing without a selection"],
              ["Custom empty", "CenterState, glyph plug, in the same list region"]]}
            tokens={[{ tok: "--tasty-bg-panel", use: "popup fill", color: "var(--tasty-bg-panel)" }, { tok: "--tasty-bg-sidebar", use: "tab band", color: "var(--tasty-bg-sidebar)" }, { tok: "--tasty-tab-indicator-width", use: "2px underline" }, { tok: "--tasty-scrim-bg", use: "dim behind", color: "var(--tasty-scrim-bg)" }, { tok: "--tasty-surface-active", use: "selected row", color: "var(--tasty-surface-active)" }, { tok: "--tasty-tutorial-topic-selected-border", use: "selected row edge" }, { tok: "--tasty-tutorial-picker-size", use: "popup width and height, 510" }]} />
          <Note><b>Topic counts.</b> Basic 3, Advanced 4, In-depth 5; Custom grows with installed plugins. The statuses in these frames are sample progress.</Note>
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

      <NetworkLessonSection />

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
