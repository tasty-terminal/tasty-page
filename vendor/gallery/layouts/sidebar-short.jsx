import React from "react";
import { View } from "../parts/specimen.jsx";
import { Sidebar } from "../../ui_kits/terminal/chrome.jsx";

// The full sidebar in a column shorter than itself: the landing picture is 440 tall from a viewport of 701 to 1000px
// (above 1000 it is 44vw, up to 600), so there the sidebar gets 404 under the 36 title bar. The landing's sidebar
// content is 463 and this specimen's 455, both measured with the 8px end space an overflowing part takes. The app keeps the head
// and the summary and footer pinned and scrolls the part between them (heading, rows, New Workspace); the kit Sidebar
// does the same. The app frames pass onAccounts, so their footer has four items: the Accounts row is 24 plus the footer's
// gap 2, and the part that scrolls is 26 shorter. The landing draws a released app with no Accounts item yet, so only the
// landing frames leave onAccounts out; 463 and 455 are measured without it. A change of active workspace scrolls the
// part just enough to show the new row, as the app does; the first render does not scroll, and a workspace picked while
// the sidebar is collapsed counts as a change when it opens again.
const WORKSPACES = [
  { id: "prod", name: "agents-prod", status: "running", notif: 0 },
  { id: "infra", name: "infra", subtitle: "mirror → prod-web", status: "idle", notif: 0, mirror: true, mirrorTarget: "prod-web" },
  { id: "api", name: "api-gateway", description: "deploy to staging on every push to main", status: "agent", notif: 2, attached: true },
  { id: "scratch", name: "scratch", status: "idle", notif: 0 },
];
const noop = () => {};

// switchTo: the workspace made active after the first render, so the frame shows the scroll a change makes.
// accounts: the footer has the Accounts item, as the app does.
function Column({ h, activeWs, switchTo, accounts }) {
  const [ws, setWs] = React.useState(activeWs);
  React.useEffect(() => { if (switchTo) setWs(switchTo); }, [switchTo]);
  return (
    <div inert="" style={{ pointerEvents: "none", display: "flex", height: h, width: "max-content", boxSizing: "content-box",
      border: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
      <Sidebar workspaces={WORKSPACES} activeWs={ws} onWs={noop} onToggle={noop} onTools={noop} onPlugins={noop} onAccounts={accounts ? noop : undefined} onSettings={noop} />
    </div>
  );
}

export function SidebarShortColumnViews() {
  return (
    <>
      <View name="sidebar-short-column-app-404" label="the app, 404 tall · footer of four (Tools, Plugins, Accounts, Settings) pinned · the rows scroll in 26 less">
        <Column h={404} activeWs="prod" accounts />
      </View>
      <View name="sidebar-short-column-app-404-last-active" label="the app, 404 tall · the last workspace made active · scrolled just enough to show its row">
        <Column h={404} activeWs="prod" switchTo="scratch" accounts />
      </View>
      <View name="sidebar-short-column-404" label="the landing at 701 to 1000, 404 tall · a released app with no Accounts: footer of three · the rows scroll, head and footer stay">
        <Column h={404} activeWs="prod" />
      </View>
      <View name="sidebar-short-column-404-last-active" label="the landing, 404 tall, footer of three · the last workspace made active · scrolled just enough to show its row">
        <Column h={404} activeWs="prod" switchTo="scratch" />
      </View>
    </>
  );
}
