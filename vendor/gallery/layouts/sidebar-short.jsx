import React from "react";
import { View } from "../parts/specimen.jsx";
import { Sidebar } from "../../ui_kits/terminal/chrome.jsx";

// The full sidebar in a column shorter than itself: the landing picture from 701 to about 1130px wide is 440 tall, so
// the sidebar gets 404 under the 36 title bar, and its content is 455. The app keeps the head and the summary and
// footer pinned and scrolls the part between them (heading, rows, New Workspace); the kit Sidebar does the same.
const WORKSPACES = [
  { id: "prod", name: "agents-prod", status: "running", notif: 0 },
  { id: "infra", name: "infra", subtitle: "mirror → prod-web", status: "idle", notif: 0, mirror: true, mirrorTarget: "prod-web" },
  { id: "api", name: "api-gateway", description: "deploy to staging on every push to main", status: "agent", notif: 2, attached: true },
  { id: "scratch", name: "scratch", status: "idle", notif: 0 },
];
const noop = () => {};

function Column({ h, activeWs }) {
  return (
    <div inert="" style={{ pointerEvents: "none", display: "flex", height: h, width: "max-content",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      <Sidebar workspaces={WORKSPACES} activeWs={activeWs} onWs={noop} onToggle={noop} onTools={noop} onPlugins={noop} onSettings={noop} />
    </div>
  );
}

export function SidebarShortColumnViews() {
  return (
    <>
      <View name="sidebar-short-column-404" label="404 tall (landing at 800) · the rows scroll, head and footer stay">
        <Column h={404} activeWs="prod" />
      </View>
      <View name="sidebar-short-column-404-last-active" label="404 tall · the last workspace active · scrolled to show its row">
        <Column h={404} activeWs="scratch" />
      </View>
    </>
  );
}
