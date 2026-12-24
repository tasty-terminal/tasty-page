import React from "react";
import { Button, IconButton, Icon, Tag, CenterState } from "../../components/index.js";
import { PopupTabBarG } from "../parts/overlay-frames.jsx";
import { WorkspaceRow } from "../../ui_kits/terminal/chrome.jsx";
import { PICKER_COPY } from "./picker-copy.js";
import { NETWORK_COPY } from "./network-copy.js";

// Tutorial picker: the topic popup with the popup tab strip (Basic · Advanced · In-depth · Custom), each topic's
// status and the footer action for the selected topic. The tab strip is the Remote connections window's strip
// (PopupTabBarG), so the picker draws no tab of its own. Every frame here is the en copy.

const C = PICKER_COPY.en;
const NC = NETWORK_COPY.en;

// The app's existing tutorial keys, en values: popup_title, esc_hint, status_*, btn_start, btn_resume, btn_restart, btn_replay.
const APP_EN = {
  title: "Tutorial", esc: "Esc to close",
  status: { new: "Not started", progress: "In progress", done: "Completed" },
  start: "Start", resume: "Resume", restart: "Restart", replay: "Replay",
};

export const PICKER_TABS = [["basic", C.tab_basic], ["advanced", C.tab_advanced], ["in-depth", C.tab_in_depth], ["custom", C.tab_custom]];

// Topic sets per tab. status: new · progress · done. The status values are sample progress for the frames.
export const PICKER_TOPICS = {
  basic: [
    { id: "screen", title: C.topic_screen_title, desc: C.topic_screen_desc, status: "done" },
    { id: "layout-concepts", title: C.topic_layout_concepts_title, desc: C.topic_layout_concepts_desc, status: "done" },
    { id: "split-layout", title: C.topic_split_layout_title, desc: C.topic_split_layout_desc, status: "progress" },
  ],
  advanced: [
    { id: "layout-usage", title: C.topic_layout_usage_title, desc: C.topic_layout_usage_desc, status: "done" },
    { id: "explorer", title: C.topic_explorer_title, desc: C.topic_explorer_desc, status: "new" },
    { id: "file-handlers", title: C.topic_file_handlers_title, desc: C.topic_file_handlers_desc, status: "new" },
    { id: "screenshot", title: C.topic_screenshot_title, desc: C.topic_screenshot_desc, status: "new" },
  ],
  "in-depth": [
    { id: "pipeline", title: C.topic_pipeline_title, desc: C.topic_pipeline_desc, status: "new" },
    { id: "remote-setup", title: C.topic_remote_setup_title, desc: C.topic_remote_setup_desc, status: "done" },
    { id: "network", title: NC.topic_network_title, desc: NC.topic_network_desc, status: "new" },
    { id: "plugins", title: C.topic_plugins_title, desc: C.topic_plugins_desc, status: "progress" },
    { id: "lua", title: C.topic_lua_title, desc: C.topic_lua_desc, status: "new" },
  ],
  // Plugin guides: the title and description are the plugin's own copy, the origin is its plugin id. Sample plugins.
  custom: [
    { id: "deploy", title: "Deploy a release", desc: "Run the deploy task and follow its log.", origin: "acme.deploy", status: "new" },
    { id: "notes", title: "Keep notes", desc: "Pin a notes surface beside a terminal.", origin: "acme.notes", status: "progress" },
  ],
};

// Status → Tag variant. The label is the app's status_* key.
const STATUS_TAG = { new: "default", progress: "accent", done: "success" };

// One topic row: index cap, title and description, then the status Tag (and a plugin guide's origin Tag).
// Selected = surface-active fill, the tutorial selected edge and the accent index cap, as the topic popup has drawn it.
function PickerTopic({ n, topic, sel }) {
  const ground = sel ? "active" : undefined;
  return (
    <div data-topic={topic.id} data-topic-status={topic.status} style={{ display: "flex", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm)", borderRadius: "var(--tasty-radius)", alignItems: "flex-start",
      border: "var(--tasty-border-width) solid " + (sel ? "var(--tasty-tutorial-topic-selected-border)" : "transparent"),
      background: sel ? "var(--tasty-surface-active)" : "transparent" }}>
      <div style={{ width: "var(--tasty-size-20)", height: "var(--tasty-size-20)", flex: "none", borderRadius: "var(--tasty-radius-sm)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", display: "grid", placeItems: "center",
        background: sel ? "var(--tasty-accent-primary)" : "var(--tasty-surface-raised)", color: sel ? "var(--tasty-text-on-accent)" : "var(--tasty-text-muted)" }}>{n}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <b style={{ display: "block", fontSize: "var(--tasty-font-size-body)", color: sel ? "var(--tasty-text-on-active)" : "var(--tasty-text-primary)", fontWeight: "var(--tasty-font-weight-medium)", lineHeight: "var(--tasty-line-height-ui)" }}>{topic.title}</b>
        <span style={{ display: "block", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", lineHeight: "var(--tasty-line-height-ui)" }}>{topic.desc}</span>
        {topic.origin && <span style={{ display: "inline-flex", marginTop: "var(--tasty-space-xs)" }}><Tag mono ground={ground}>{topic.origin}</Tag></span>}
      </div>
      <span style={{ flex: "none", display: "inline-flex" }}><Tag variant={STATUS_TAG[topic.status]} ground={ground}>{APP_EN.status[topic.status]}</Tag></span>
    </div>
  );
}

// Footer action for the selected topic's status: not started → Start; in progress → Restart (secondary) + Resume
// (primary); completed → Replay. No selection (an empty Custom tab) → no action.
function PickerActions({ status }) {
  if (!status) return null;
  if (status === "progress") return <><Button size="sm">{APP_EN.restart}</Button><Button size="sm" variant="primary">{APP_EN.resume}</Button></>;
  return <Button size="sm" variant="primary">{status === "done" ? APP_EN.replay : APP_EN.start}</Button>;
}

export function TutorialPicker({ tab = "basic", selected, empty = false }) {
  const topics = empty ? [] : PICKER_TOPICS[tab];
  const sel = topics.find((t) => t.id === selected);
  return (
    <div data-tutorial-picker={tab} style={{ position: "relative", zIndex: 2, width: "var(--tasty-tutorial-picker-size)", height: "var(--tasty-tutorial-picker-size)", boxSizing: "border-box", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm) var(--tasty-space-sm) var(--tasty-space-sm) var(--tasty-space-lg)", flex: "none", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <b style={{ fontSize: "var(--tasty-font-size-heading)", color: "var(--tasty-text-primary)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{APP_EN.title}</b>
        <div style={{ flex: 1 }} />
        <IconButton size="sm" aria-label="Close"><Icon name="close" /></IconButton>
      </div>
      <PopupTabBarG tabs={PICKER_TABS} on={tab} />
      {/* The list region takes the height the header, tabs and footer leave, so it is one height on every tab. */}
      {empty ? (
        <div style={{ flex: 1, minHeight: 0, display: "flex" }}>
          <CenterState glyph="plug" title={C.custom_empty_title} sub={C.custom_empty_sub} />
        </div>
      ) : (
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "var(--tasty-space-sm)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          {topics.map((t, i) => <PickerTopic key={t.id} n={i + 1} topic={t} sel={t.id === selected} />)}
        </div>
      )}
      {/* The footer keeps a button's height without an action too, so the list region is one height on every tab. */}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-space-lg)", flex: "none", boxSizing: "border-box",
        minHeight: "calc(var(--tasty-button-height-sm) + 2 * var(--tasty-space-md) + var(--tasty-border-width))", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <span style={{ marginRight: "auto", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)", fontFamily: "var(--tasty-font-mono)" }}>{APP_EN.esc}</span>
        <PickerActions status={sel && sel.status} />
      </div>
    </div>
  );
}

// Remote lesson picture: a static, cropped picture of a sidebar row of a remote workspace (the kit WorkspaceRow with its
// Remote tag), framed as the capture view frames a picture. It is an image: no hover, no pointer.
export function RemoteBadgeShot() {
  return (
    <div role="img" aria-label={C.remote_badge_image_alt} data-tutorial-shot="remote-badge"
      style={{ position: "relative", height: "var(--tasty-size-56)", overflow: "hidden", pointerEvents: "none", background: "var(--tasty-bg-sidebar)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
      <div aria-hidden="true" style={{ padding: "0 var(--tasty-space-xs)" }}>
        <WorkspaceRow ws={{ name: "prod-web", mirror: true, status: "idle" }} active={false} />
      </div>
    </div>
  );
}
