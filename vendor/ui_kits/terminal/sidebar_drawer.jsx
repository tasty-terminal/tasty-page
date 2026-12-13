import React from "react";
import { Icon } from "../../components/core/Icon.jsx";
import { IconButton } from "../../components/core/IconButton.jsx";

// Tasty UI kit — the sidebar drawer of the landing page's window picture. Site only: the app has no drawer form. Its
// sidebar is open or collapsed at any window width, and a collapsed sidebar leaves the bar reopen button
// (bar_reopen.jsx). The gallery specimen is "Landing at 700px and below — the sidebar drawer" in the Layouts page's
// sidebar section (gallery/layouts/sidebar-drawer.jsx).
//
// Two parts, and the host places both:
// - SidebarDrawerToggle: the first cell of the tab row, before the kit TabStrip. It shares the strip's ground and
//   height, and holds one IconButton sm: chevronsRight while the drawer is closed, chevronsLeft while it is open.
//   aria-expanded carries the state, so the name stays one noun (label). While open the cell sits above the scrim
//   (z-index 2), so it stays lit and a second press closes the drawer.
// - SidebarDrawer: the scrim and the panel, laid over the window body (everything below the title bar). The host gives
//   it a positioned container that is the body. The scrim covers the whole body (z-index 1); the panel starts below
//   the tab row (top: the tab height), runs to the body's bottom, is as wide as the sidebar inside it, and takes
//   shadow-modal because it floats over a scrim. The panel is the frame on the scrim, so its ground is base
//   (bg-panel), the only ground that sits on a scrim (RULES, Scrim and Modal dialog); the Sidebar fills it with its
//   own mantle. The panel is a dialog named by label, not aria-modal: the toggle that closes it stays outside it in
//   the tab row and in the Tab ring, so the host makes the rest of the body inert instead (the tab strip, the panes,
//   the status bar: everything under the scrim but the toggle cell). It takes focus when the drawer opens (tabindex
//   -1, so it is no Tab stop) and draws no ring: it is a container, not a control, and its arrival shows where focus
//   went. Closed, the panel is inert and hidden and the scrim takes no press.
//
// Motion: the panel slides in from the left edge and the scrim fades, both motion-ui (120ms) with ease-ui; reduced
// motion, both are instant. Focus and inert change at once, not at the end of the slide. Terminal content under the
// scrim never moves or animates.
//
// The parts hold no focus logic and set no inert outside the panel. The host moves focus, wraps Tab, makes what is
// under the scrim inert, shows the active row on each open and closes the drawer as the specimen's contract says.
// In short: a press that starts outside the panel and the toggle closes it on release, with any button or modifier,
// and its click or auxclick is swallowed (only those: focus and other press defaults still happen, then focus goes to
// the toggle); it ends at its contextmenu when that comes first; a press that starts inside never closes it; a swipe
// or pan closes nothing; focus that lands outside another way closes it and stays where it landed. The rules of a
// plain non-modal drawer.

const CSS = `
.tasty-sidebar-drawer { position: absolute; inset: 0; z-index: 1; pointer-events: none; }
.tasty-sidebar-drawer__scrim {
  position: absolute; inset: 0; background: var(--tasty-scrim-bg); opacity: 0;
  transition: opacity var(--tasty-motion-ui) var(--tasty-ease-ui);
}
.tasty-sidebar-drawer__panel {
  position: absolute; top: var(--tasty-control-height-tab); left: 0; bottom: 0; display: flex;
  background: var(--tasty-bg-panel); box-shadow: var(--tasty-shadow-modal); transform: translateX(-100%); visibility: hidden;
  transition: transform var(--tasty-motion-ui) var(--tasty-ease-ui), visibility 0s linear var(--tasty-motion-ui);
}
.tasty-sidebar-drawer__panel:focus { outline: none; }
.tasty-sidebar-drawer--open { pointer-events: auto; }
.tasty-sidebar-drawer--open .tasty-sidebar-drawer__scrim { opacity: 1; }
.tasty-sidebar-drawer--open .tasty-sidebar-drawer__panel {
  transform: none; visibility: visible;
  transition: transform var(--tasty-motion-ui) var(--tasty-ease-ui), visibility 0s;
}
@media (prefers-reduced-motion: reduce) {
  .tasty-sidebar-drawer__scrim, .tasty-sidebar-drawer__panel,
  .tasty-sidebar-drawer--open .tasty-sidebar-drawer__panel { transition: none; }
}
`;

let injected = false;
function ensureCss() {
  if (injected || typeof document === "undefined") return;
  const el = document.createElement("style");
  el.id = "tasty-sidebar-drawer-css";
  el.textContent = CSS;
  document.head.appendChild(el);
  injected = true;
}

// focused: the pane holds key focus, so the strip is raised (TabStrip's own rule); the cell takes the same ground.
// controls: the panel's id, for aria-controls. onToggle(event): the press; event.currentTarget is the button.
export function SidebarDrawerToggle({ open = false, onToggle, label = "Sidebar", controls, focused = true }) {
  return (
    <div className="tasty-sidebar-drawer-toggle" style={{ display: "flex", alignItems: "center", flex: "none",
      padding: "0 var(--tasty-space-sm)", background: focused ? "var(--tasty-tab-bg-raised)" : "var(--tasty-tab-bg)",
      position: "relative", zIndex: open ? 2 : "auto" }}>
      <IconButton size="sm" aria-label={label} title={label} aria-expanded={open ? "true" : "false"}
        aria-controls={controls} onClick={onToggle}>
        <Icon name={open ? "chevronsLeft" : "chevronsRight"} />
      </IconButton>
    </div>
  );
}

// onScrim: a press on the scrim (a host that closes on every press outside the panel can handle it there instead).
// children: the kit Sidebar with collapsible={false}; its workspace part scrolls by default.
export function SidebarDrawer({ open = false, id, label = "Sidebar", onScrim, children }) {
  ensureCss();
  return (
    <div className={`tasty-sidebar-drawer${open ? " tasty-sidebar-drawer--open" : ""}`}>
      <div className="tasty-sidebar-drawer__scrim" aria-hidden="true" onClick={onScrim} />
      <div id={id} className="tasty-sidebar-drawer__panel" role="dialog" aria-label={label} tabIndex={-1}
        {...(open ? {} : { inert: "" })}>
        {children}
      </div>
    </div>
  );
}
