import React from "react";
import { TitleBar } from "../../ui_kits/terminal/chrome.jsx";
import { StatusBar } from "../../ui_kits/terminal/work.jsx";
import { FallbackMenu } from "../../ui_kits/terminal/overlays/fallback_menu.jsx";
import { DisplayWindowsList, DeleteLayoutDialog } from "../../ui_kits/terminal/overlays/display_windows_list.jsx";
import { barCommandName } from "../../ui_kits/terminal/bar_commands_copy.js";
import { tabHeaderMenu, surfaceMenu, workspaceRowMenu, remoteWorkspaceRowMenu } from "../../ui_kits/terminal/display_window_menus.js";
import { SettingsWindow as Kit_SettingsWindow } from "../../ui_kits/terminal/overlays/settings_window.jsx";
import { dwCopy } from "../../ui_kits/terminal/display_window_copy.js";
import { PaletteFrame, ToolsMenuFrame } from "../parts/overlay-frames.jsx";
import { Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { Pane, Surface, Screen, MoveRing, UNDER_BAR } from "./move-source.jsx";

// Tasty Gallery — Layouts › Display window. A window that shows one workspace of its own: how it looks, how it is
// opened and opened again, and how it is attached to a main window. Mounted by layouts/index.jsx.

const capS = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", marginBottom: "var(--tasty-space-xs)" };
const Cap = ({ children }) => <div className="g-cap" style={capS}>{children}</div>;

// The display window: the app's title bar (the workspace name, as the main window's), the workspace's panes, and the
// workspace status bar. No sidebar. panes: [{ tabs, surfaces: [{ focused, cmd }] }]. A right click on a tab opens the
// tab header menu (display_window_menus.js tabHeaderMenu) at the pointer, inside the window, as the OS menu opens;
// a click elsewhere or Escape closes it. menu: the menu's options (attached, mains, pending); pinned comes from pinnedTabs.
// ring: the armed workspace's dashed move ring around the work area (all its panes), its top edge under the tab
// indicator; the status bar stays.
// pinnedTabs: the labels of the tabs that have a pin; the menu of such a tab has Unpin on.
function DisplayWindow({ ws = "logs", panes, w = 520, h = 260, theme, ring = false, menu = { mains: [{ n: 1, ws: "api" }] }, pinnedTabs = [] }) {
  const ref = React.useRef(null);
  const [open, setOpen] = React.useState(null);
  React.useEffect(() => {
    if (!open) return undefined;
    const close = (e) => { if (e.type !== "keydown" || e.key === "Escape") setOpen(null); };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("keydown", close); };
  }, [open]);
  const onTabMenu = (e, tab) => {
    e.preventDefault();
    const r = ref.current.getBoundingClientRect();
    setOpen({ x: e.clientX - r.left, y: e.clientY - r.top, pinned: !!tab && pinnedTabs.includes(tab.label) });
  };
  return (
    <div ref={ref} {...(theme ? { "data-theme": theme } : {})} style={{ position: "relative", width: w, height: h, display: "flex", flexDirection: "column", overflow: "hidden",
      background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)" }}>
      <TitleBar workspace={ws} />
      <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", gap: "var(--tasty-border-width)", background: "var(--tasty-separator)" }}>
        {panes.map((p, i) => (
          <Pane key={i} tabs={p.tabs} onTabMenu={onTabMenu}>{p.surfaces.map((s, j) => <Surface key={j} {...s} />)}</Pane>
        ))}
        {ring && <MoveRing top={UNDER_BAR} />}
      </div>
      <div inert="" style={{ pointerEvents: "none", flex: "none", display: "flex", flexDirection: "column" }}><StatusBar surfaceId="s_01HY" /></div>
      {open && <div onMouseDown={(e) => e.stopPropagation()}><FallbackMenu items={tabHeaderMenu({ where: "display", ...menu, pinned: open.pinned })} click={{ x: open.x, y: open.y }} /></div>}
    </div>
  );
}

const NEW_PANES = [{ tabs: [{ label: "zsh", active: true }], surfaces: [{ focused: true, cmd: "" }] }];
const SPLIT_PANES = (focus = true) => [
  { tabs: [{ label: "zsh", active: true }, { label: "build.log" }], surfaces: [{ focused: focus, cmd: "tail -f api.log" }] },
  { tabs: [{ label: "server.log", active: true }, { label: "db" }], surfaces: [{ cmd: "npm run dev" }, { cmd: "htop" }] },
];

// A native menu drawn in its item model, opened at click inside a box the size of the window part it opens over.
// The box is never shorter than the whole menu, so every row and a reason shows with no scroll: the click's y, the
// menu's 1px border and popup-content-margin 4 on each side, menu-item-height 28 a row, 9 a separator (1px and
// space-xs 4 above and below), and the fallback-menu-edge-margin 8 below.
const menuHeight = (items, y) => y + 2 + 8 + items.reduce((n, it) => n + (it.separator ? 9 : 28), 0) + 8;
function MenuBox({ items, w = 360, h = 360, click = { x: 16, y: 16 }, tip = -1, theme }) {
  const fit = Math.max(h, menuHeight(items, click.y));
  return (
    <div {...(theme ? { "data-theme": theme } : {})} style={{ position: "relative", width: w, height: fit, overflow: "hidden", background: "var(--tasty-bg-app)",
      border: "var(--tasty-border-width) solid var(--tasty-separator)", borderRadius: "var(--tasty-radius)" }}>
      <FallbackMenu items={items} click={click} tip={tip} />
    </div>
  );
}
const rowAt = (items, label) => items.findIndex((it) => it.label === label);

// The command palette rows that open a display window or its list, after the app's rows. A display window runs
// every command a main window runs except the ones its kind cannot: new workspace, switch workspace, switch category
// and the four bar and sidebar toggles (top bar, bottom bar, left sidebar, right sidebar: it has no bars and no
// sidebar). They are hidden everywhere in it: its OS menus, its palette and its other menus (a hidden
// action, not a disabled one).
const DW_COMMANDS = [
  { label: dwCopy("display_window.new"), sc: "", icon: "layers" },
  { label: dwCopy("display_window.list_title"), sc: "", icon: "layers" },
];
const MAIN_NEW = [
  { label: "New workspace", sc: "Alt+N", icon: "plus" },
  { label: "New tab", sc: "Alt+T", icon: "terminal" },
  ...DW_COMMANDS,
];
const DISPLAY_NEW = MAIN_NEW.filter((c) => c.label !== "New workspace");
// The three workspace move commands are keybinding commands, so they are palette commands too. A display window has
// no pop out (it is one already) and keeps the two move commands.
const WS_MOVE_CMDS = ["move_workspace", "move_workspace_here", "pop_out_workspace"]
  .map((k) => ({ id: k, label: dwCopy(`settings.keybindings.${k}_label`).replace(/[:：]$/, ""), sc: "", icon: "command" }));
const MAIN_WS = [
  { label: "New workspace", sc: "Alt+N", icon: "plus" },
  { label: "Switch workspace", sc: "Alt+1", icon: "command" },
  { label: "Toggle left sidebar", sc: "Ctrl+Shift+B", icon: "command" },
  { label: "Close workspace", sc: "Alt+Shift+W", icon: "command" },
  ...WS_MOVE_CMDS,
];
const DISPLAY_WS = MAIN_WS.filter((c) => c.label === "Close workspace" || (c.id && c.id !== "pop_out_workspace"));
// The bar and sidebar toggles: a display window has no bars (Bay) and no sidebar, so all four are left out there.
const BAR_TOGGLES = ["top_bar", "bottom_bar", "left_sidebar", "right_sidebar"]
  .map((k) => ({ label: barCommandName(`settings.keybindings.toggle_${k}_label`), sc: k === "left_sidebar" ? "Ctrl+Shift+B" : "", icon: "command" }));
const MAIN_TOGGLE = [...BAR_TOGGLES, { label: "Toggle settings", sc: "Ctrl+,", icon: "command" }];
const DISPLAY_TOGGLE = MAIN_TOGGLE.filter((c) => c.label === "Toggle settings");

const LAYOUTS = [
  { name: "logs", sub: "~/work/api", open: true },
  { name: "db-console", sub: "~/work/api/db", open: false },
  { name: "release-watch", sub: "~/work/tasty", open: false },
];

export function DisplayWindowShapeSpec() {
  return (
    <Spec id="display-window-one-workspace-no-sidebar" title="Display window — one workspace, no sidebar"
      when={<>A <b>display window</b> shows <b>one workspace</b> that belongs to no window. It can stand alone or be attached to a main window, and it is not made for being attached: a new one opens alone. A new display window makes a new workspace with one terminal that fills the window. Inside, the workspace works as in a main window: split, resize and close panes, each pane has its own tab strip, and the tab strip, tabs and surfaces are the main window&apos;s. The window has <b>no sidebar</b>, since it has one workspace. Its title bar is the main window&apos;s title bar with its own workspace name: it never names a main window, attached or not. The workspace status bar stays, as it describes that workspace. A display window has <b>no bars</b> (Bay), whatever the bar settings say. Actions a display window cannot have by its kind (new workspace, switch workspace, switch category, and all four bar and sidebar toggles: top bar, bottom bar, left sidebar, right sidebar) are <b>left out</b> everywhere in it (its OS menus, its palette and its other menus), not drawn off.</>}>
      <Stage variant="tight" style={{ gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)" }}>
        <div><Cap>new · one terminal fills the window</Cap><DisplayWindow ws="workspace 4" panes={NEW_PANES} w={360} /></div>
        <div><Cap>split · two panes, tabs in each</Cap><DisplayWindow panes={SPLIT_PANES()} /></div>
      </Stage>
      <Views>
        <View name="display-window-new" label="New: a new workspace, one terminal filling the window"><DisplayWindow ws="workspace 4" panes={NEW_PANES} w={360} /></View>
        <View name="display-window-split" label="Split and tabs: the main window's panes and tab strips" wide><DisplayWindow panes={SPLIT_PANES()} /></View>
        <View name="display-window-unfocused" label="The OS focus is in another window: the window's unfocused drawing, nothing new" wide><DisplayWindow panes={SPLIT_PANES(false)} /></View>
        <View name="display-window-latte" label="Latte" wide><DisplayWindow panes={SPLIT_PANES()} theme="latte" /></View>
        <View name="display-window-palette-new" label="Query new · main window, then display window: New workspace left out there" wide>
          <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap" }}>
            <div><Cap>main window</Cap><PaletteFrame value="new" rows={4} commands={MAIN_NEW} /></div>
            <div><Cap>display window</Cap><PaletteFrame value="new" rows={4} commands={DISPLAY_NEW} /></div>
          </div>
        </View>
        <View name="display-window-palette-toggle" label="Query toggle · the display window has no bars and no sidebar: all four toggles left out" wide>
          <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap" }}>
            <div><Cap>main window</Cap><PaletteFrame value="toggle" rows={5} commands={MAIN_TOGGLE} /></div>
            <div><Cap>display window</Cap><PaletteFrame value="toggle" rows={5} commands={DISPLAY_TOGGLE} /></div>
          </div>
        </View>
        <View name="display-window-palette-workspace" label="Query workspace · main window, then display window: it keeps only what its kind can run, the two workspace move commands but no pop out" wide>
          <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap" }}>
            <div><Cap>main window</Cap><PaletteFrame value="workspace" rows={7} commands={MAIN_WS} /></div>
            <div><Cap>display window</Cap><PaletteFrame value="workspace" rows={7} commands={DISPLAY_WS} /></div>
          </div>
        </View>
      </Views>
      <Meta
        specs={[
          ["title bar", "the main window's title bar, the workspace name — tasty · no main window name, attached or not"],
          ["work area", "the workspace's panes as in a main window: split, resize, close · each pane's tab strip, tabs and surfaces unchanged"],
          ["status bar", "the workspace status bar, as in a main window"],
          ["not drawn", "sidebar · workspace list · category band · bars (Bay), whatever the bar settings say"],
          ["new", "a new workspace belonging to no window, one terminal filling the window · opens alone (attached to nothing)"],
          ["left out by kind", "new workspace · switch workspace · switch category · the four bar and sidebar toggles (top bar, bottom bar, left sidebar, right sidebar): not in the OS menus, the palette or any other menu of a display window (hidden, not disabled)"],
          ["focus", "with the OS focus in another window it draws as any unfocused window: strips on mantle, surfaces on the unfocused bed · no mark of its own"],
          ["window", "its own entry in the task bar and Alt-Tab · minimize and restart as a main window"],
          ["closing", "closing the window ends its surfaces and keeps the layout (Display windows list) · closing its last surface, tab, pane or workspace closes the window with no question and the layout goes · when it is the last window, its close button follows the close behavior setting as any last window does"],
        ]}
        tokens={[
          { tok: "--tasty-titlebar-height", use: "title bar, as the main window" },
          { tok: "--tasty-separator", use: "pane dividers", color: "var(--tasty-separator)" },
        ]} />
      <Note>Leaving out the actions a display window cannot have follows the unavailable action rule: an action the target can never have by its kind is hidden, and one it could have in another state is shown off. Switching workspaces is not something a display window could ever do, so no row reads as a promise.</Note>
      <Dont><b>Don&apos;t</b> show which main window a display window is attached to anywhere in its frame, and don&apos;t mark the surface that would take a sent key: both are left to what the window already draws.</Dont>
    </Spec>
  );
}

export function DisplayWindowOpenSpec() {
  return (
    <Spec id="display-window-open-and-open-again" title="Opening a display window, and opening a kept layout again"
      when={<>Two commands open what a display window needs, from any window, with no key by default (Settings › Keybindings › General): <b>{dwCopy("display_window.new")}</b> and <b>{dwCopy("display_window.list_title")}</b>. Both are palette commands. The Tools menu carries both in the submenu of one row, <b>{dwCopy("display_window.list_title")}</b>, right after Command palette…: <b>{dwCopy("display_window.new")}</b> opens a window at once, and <b>{dwCopy("display_window.list_menu_item")}</b> opens a popup that lists every kept layout and has a button for a new window. A layout is kept when its display window is <b>closed</b> (its surfaces end, its panes and tabs stay); the list opens it again with new surfaces, started as a main window restores its layout. A layout whose window is open is listed too, marked open: <b>Show</b> brings that window to the front, since one layout has one window. A kept layout can be deleted without opening it, and the list asks first because it cannot come back. A display window closed by closing its last surface, tab, pane or workspace leaves no layout, so it is not listed.</>}>
      <Stage variant="tight" style={{ gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)" }}>
        <DisplayWindowsList layouts={LAYOUTS} />
      </Stage>
      <Views>
        <View name="display-window-tools-menu" label="Tools menu · Display windows after Command palette…, its submenu open on Display windows…"><ToolsMenuFrame width={380} active={dwCopy("display_window.list_menu_item")} /></View>
        <View name="display-window-list" label="Display windows · two kept layouts, one open"><DisplayWindowsList layouts={LAYOUTS} /></View>
        <View name="display-window-list-delete-reason" label="Open row · its trash is off while the window is open, with the reason"><div style={{ paddingBottom: "var(--tasty-space-xl)" }}><DisplayWindowsList layouts={LAYOUTS} tip={0} /></div></View>
        <View name="display-window-list-empty" label="No kept layout"><DisplayWindowsList layouts={[]} /></View>
        <View name="display-window-delete-confirm" label="Delete a kept layout · asked first"><DeleteLayoutDialog name="db-console" /></View>
        <View name="display-window-list-ko" label="Display windows · Korean"><DisplayWindowsList layouts={LAYOUTS} lang="ko" /></View>
        <View name="display-window-palette-commands" label="Palette · query display">
          <PaletteFrame value="display" rows={4} commands={MAIN_NEW} />
        </View>
      </Views>
      <Meta
        specs={[
          ["commands", "display_window.new · display_window.list_title (opens the list) · palette and Settings › Keybindings › General, no default key · run from a main window or a display window"],
          ["Tools menu", "parent display_window.list_title, the second built-in row, after Command palette… · its submenu: display_window.new, then display_window.list_menu_item · neither is in the menu's first level · pressing the parent only opens the submenu"],
          ["list", "info modal shell 440 · title display_window.list_title · rows in the order the layouts were made · button row: New display window (secondary)"],
          ["row", "name (body, text-primary) over its subtitle (caption mono, text-muted) · space-sm padding, 1px separator under each"],
          ["closed row", "Open (secondary sm) · trash IconButton sm, tooltip display_window.list_delete"],
          ["open row", "Tag display_window.list_state_open · Show (secondary sm) brings the window to the front · trash disabled, reason display_window.list_delete_disabled"],
          ["delete", "asks first: display_window.delete_title, delete_body with the name, Cancel and Delete (danger) · no undo"],
          ["empty", "CenterState, layers glyph, list_empty_title over list_empty_body"],
          ["kept", "closing the window keeps the layout, whatever the layout restore setting; across a restart the kept layouts follow that setting as a main window's do"],
          ["not kept", "a window closed by closing its last surface, tab, pane or workspace"],
        ]} />
      <Do><b>Do</b> say Show, not Open, on a row whose window is open: pressing it moves no layout and starts no surface.</Do>
    </Spec>
  );
}

export function DisplayWindowAttachSpec() {
  const ONE = [{ n: 1, ws: "api-server" }];
  const TWO = [{ n: 1, ws: "api-server" }, { n: 3, ws: "docs-site" }];
  const alone1 = tabHeaderMenu({ where: "display", mains: ONE });
  const alone2 = tabHeaderMenu({ where: "display", mains: TWO });
  const alone0 = tabHeaderMenu({ where: "display", mains: [] });
  const attached = tabHeaderMenu({ where: "display", attached: true, mains: ONE });
  return (
    <Spec id="display-window-attach-and-detach" title="Attaching a display window to a main window, and detaching it"
      when={<>Only the user attaches or detaches, from the display window&apos;s <b>tab header menu</b> (the OS menu). A display window that stands alone has the attach row at the end of that menu; once attached, the row becomes <b>{dwCopy("display_window.detach")}</b>. That pair is the only sign of the relation: the window names no main window. With one main window open the row is <b>{dwCopy("display_window.attach_to_main")}</b>. With two or more, a disabled <b>{dwCopy("display_window.attach_to")}</b> heading leads one row per main window. They stay flat, not in a submenu: main windows are few, and the choice is one press away: each names the window by its number in open order (the number the child graph picker gives it) and its current workspace, so two windows never read the same. With no main window the row is off and says why. A main window can hold many display windows, and a display window is never a main window for another. Nothing attaches by itself: a new window, a popped out window and a window opened from the list start alone. The main window shows no list of what is attached, and it draws nothing new when a display window reacts.</>}>
      <Stage variant="tight" style={{ gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)" }}>
        <div><Cap>alone · two main windows</Cap><MenuBox items={alone2} h={400} /></div>
        <div><Cap>attached</Cap><MenuBox items={attached} h={560} /></div>
      </Stage>
      <Views>
        <View name="display-window-tab-menu-alone-one-main" label="Alone · one main window: Attach to main window"><MenuBox items={alone1} h={400} /></View>
        <View name="display-window-tab-menu-alone-two-mains" label="Alone · two main windows: heading and one row per window"><MenuBox items={alone2} h={420} /></View>
        <View name="display-window-tab-menu-alone-no-main" label="Alone · no main window: the row is off, reason on hover"><MenuBox items={alone0} w={520} h={400} tip={rowAt(alone0, dwCopy("display_window.attach_to_main"))} /></View>
        <View name="display-window-tab-menu-attached" label="Attached: Detach from main window"><MenuBox items={attached} h={560} /></View>
        <View name="display-window-tab-menu-latte" label="Latte · alone, two main windows"><MenuBox items={alone2} h={420} theme="latte" /></View>
      </Views>
      <Meta
        specs={[
          ["where", "the display window's tab header menu (OS menu), after the move rows, behind a separator · not in a main window's menus"],
          ["alone, one main", "display_window.attach_to_main"],
          ["alone, two or more", "display_window.attach_to (disabled heading), then display_window.attach_window per main window in open order: its number and its current workspace name"],
          ["alone, none", "display_window.attach_to_main, off, reason display_window.attach_no_main"],
          ["attached", "display_window.detach only"],
          ["relation", "one main window holds any number of display windows · a display window is never a main window · move to another main window = detach, then attach"],
          ["auto attach", "none: new, popped out and reopened windows start alone"],
          ["main window side", "no list of attached windows, no detach row, nothing drawn when the display window reacts"],
          ["submenu", "none · main windows are few, so they are flat rows under a disabled heading, one press away · a category has no such limit, so Move to category opens a submenu"],
        ]} />
      <Dont><b>Don&apos;t</b> name the main window in the display window&apos;s title or frame to show the relation: the attach and detach rows already tell it, and a name there would go stale when the main window&apos;s workspace changes.</Dont>
    </Spec>
  );
}

// The pin example: the main window turns to workspace api with surface s_02 in focus. The display window has two pins
// for that change: api → left pane a.log and right pane b.log, and s_02 → left pane c.log. Merged by pane, later level
// over earlier: left c.log, right b.log, drawn once.
// The merge frames are an attached display window: a right click on a tab opens its menu with the pin rows, Unpin on
// for the pinned tabs a.log, b.log and c.log.
const MERGE_MENU = { attached: true, mains: [{ n: 1, ws: "api" }] };
const MERGE_PINNED = ["a.log", "b.log", "c.log"];
const MERGE_BEFORE = [
  { tabs: [{ label: "a.log" }, { label: "c.log" }, { label: "x.log", active: true }], surfaces: [{ cmd: "tail -f x.log" }] },
  { tabs: [{ label: "b.log" }, { label: "y.log", active: true }], surfaces: [{ cmd: "tail -f y.log" }] },
];
const MERGE_AFTER = [
  { tabs: [{ label: "a.log" }, { label: "c.log", active: true }, { label: "x.log" }], surfaces: [{ cmd: "tail -f c.log" }] },
  { tabs: [{ label: "b.log", active: true }, { label: "y.log" }], surfaces: [{ cmd: "tail -f b.log" }] },
];
function MainWindowMini({ ws }) {
  return (
    <Screen ws={[{ name: "docs", active: ws === "docs" }, { name: "api", active: ws === "api", status: "running" }]}>
      <Pane tabs={[{ label: "zsh", active: true }]}><Surface focused cmd="cargo test" id={ws === "api" ? "s_02" : "s_07"} /></Pane>
    </Screen>
  );
}

export function DisplayWindowPinSpec() {
  const unpinned = tabHeaderMenu({ where: "display", attached: true, mains: [{ n: 1, ws: "api" }] });
  const pinned = tabHeaderMenu({ where: "display", attached: true, mains: [{ n: 1, ws: "api" }], pinned: true });
  const alone = tabHeaderMenu({ where: "display", mains: [{ n: 1, ws: "api" }] });
  const main = tabHeaderMenu({ where: "main" });
  return (
    <Spec id="display-window-pin-a-tab-to-the-main-window" title="Pinning a display window tab to the main window"
      when={<>While a display window is <b>attached</b>, its tab header menu has four pin rows and Unpin, before the detach row. A pin maps one element of the main window to the tab: <b>{dwCopy("display_window.pin_workspace")}</b> (or pane, tab, surface) takes what is current in the main window when the row is chosen, even if the main window does not hold the OS focus. Whenever that element becomes active again (the selection moves into it from outside), the pinned tab is selected in the pane it is in then. A tab can have many pins and one element can pin tabs in several panes. One element maps to <b>at most one tab per pane</b>, since one pane shows one tab: pinning another tab of the same pane to the same element replaces the earlier pin with no notice, and so does moving a tab in: when a pinned tab moves into a pane where another tab is pinned to the same element, the earlier pin is removed and the moved tab&apos;s pin stays. So for one element of the main window (one event) there is only one mapping to a given display pane; pins of different elements can point at the same pane, as the merge example below shows. When one change in the main window matches several pins, they merge by pane, workspace first, then pane, tab and surface: a later level wins the panes it names and the others keep the earlier result, and the window is drawn once, with the result only. <b>{dwCopy("display_window.unpin")}</b> removes every pin of the tab and is off while the tab has none. A pin also goes when its tab closes or leaves the window, when its element closes, and when the window is detached. A display window that stands alone and every main window have no pin rows.</>}>
      <Stage variant="tight" style={{ gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)" }}>
        <div><Cap>attached · the tab has a pin</Cap><MenuBox items={pinned} h={560} /></div>
      </Stage>
      <Views>
        <View name="display-window-pin-menu-unpinned" label="Attached · no pin on this tab: Unpin off, reason on hover"><MenuBox items={unpinned} w={560} h={560} tip={rowAt(unpinned, dwCopy("display_window.unpin"))} /></View>
        <View name="display-window-pin-menu-pinned" label="Attached · the tab has a pin: Unpin on"><MenuBox items={pinned} h={560} /></View>
        <View name="display-window-pin-menu-alone" label="Standing alone: no pin rows"><MenuBox items={alone} h={420} /></View>
        <View name="display-window-pin-menu-main-window" label="Main window tab header menu: no pin rows"><MenuBox items={main} h={380} /></View>
        <View name="display-window-pin-merge" label="Merge · pins api → left a.log, right b.log and s_02 → left c.log · the main window turns to api with s_02 in focus" wide>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
            <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
              <div style={{ width: 420 }}><Cap>main window · before: docs</Cap><MainWindowMini ws="docs" /></div>
              <div><Cap>display window · before</Cap><DisplayWindow panes={MERGE_BEFORE} w={460} h={200} menu={MERGE_MENU} pinnedTabs={MERGE_PINNED} /></div>
            </div>
            <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
              <div style={{ width: 420 }}><Cap>main window · after: api, s_02 in focus</Cap><MainWindowMini ws="api" /></div>
              <div><Cap>display window · after: left c.log (surface pin over workspace pin), right b.log</Cap><DisplayWindow panes={MERGE_AFTER} w={460} h={200} menu={MERGE_MENU} pinnedTabs={MERGE_PINNED} /></div>
            </div>
          </div>
        </View>
        <View name="display-window-pin-menu-latte" label="Latte · attached, pinned"><MenuBox items={pinned} h={560} theme="latte" /></View>
      </Views>
      <Meta
        specs={[
          ["rows", "display_window.pin_workspace · pin_pane · pin_tab · pin_surface · unpin, flat, after the move rows and before display_window.detach, behind a separator · no submenu: there are always these four and Unpin, and side by side each shows what it pins to"],
          ["shown", "only in an attached display window's tab header menu · none in a standalone display window or a main window"],
          ["pin", "what is current in the main window when the row is chosen, OS focus or not · the tab right-clicked"],
          ["Unpin", "removes every pin of the tab · off with display_window.unpin_disabled while the tab has none"],
          ["same element, same pane", "one mapping per main window element and display pane: a new pin, or the pin of a tab moved into the pane, replaces the earlier one for that element, no notice · pins of other elements in that pane stay · same element, same tab: nothing happens"],
          ["merge", "by pane: workspace, then pane, tab, surface · a later level wins the panes it names · drawn once, the result only"],
          ["result", "a plain tab switch in each pane that changes · a tab already shown stays and counts as no change · the window keeps its unfocused drawing while the main window has the OS focus"],
          ["goes", "Unpin · the tab closes or leaves the window · the element closes · the window is detached"],
          ["not drawn", "no mark on a pinned tab · no list of pins · no toast when a pin is set or replaced · nothing extra when pins apply"],
        ]} />
      <Note><b>Why no mark and no list.</b> A pin is a mapping from something in another window, whose names change and can repeat; a mark on the tab could only say that some pin exists, which Unpin being on already says, and the tab strip&apos;s status cluster stays for what the tab itself is doing. Unpin removes all of a tab&apos;s pins, so there is nothing to pick one by one.</Note>
      <Dont><b>Don&apos;t</b> show the intermediate tab when pins merge (a.log, then c.log): the pane switches once, to the result.</Dont>
    </Spec>
  );
}

// Pop out and the workspace move. Pop out is an action of its own, not a step of the move: the main window's menus
// carry a one-step pop out row after each move pair. The workspace gets a move pair of its own, in the sidebar row
// menu and in a display window's tab header menu. One move is armed in the whole app.
const POPPED_MAIN_BEFORE = [{ tabs: [{ label: "zsh" }, { label: "api.log", active: true }], surfaces: [{ focused: true, cmd: "tail -f api.log" }] }];
const POPPED_MAIN_AFTER = [{ tabs: [{ label: "zsh", active: true }], surfaces: [{ focused: true, cmd: "cargo test" }] }];
const POPPED_DW = [{ tabs: [{ label: "api.log", active: true }], surfaces: [{ cmd: "tail -f api.log" }] }];

// A main window with the given panes in workspace api (or the given sidebar rows).
const API_DOCS = [{ name: "api", active: true, status: "running" }, { name: "docs" }];
function MainWindowPanes({ panes, ws = API_DOCS }) {
  return (
    <div style={{ width: 360 }}>
      <Screen ws={ws}>
        {panes.map((p, i) => <Pane key={i} tabs={p.tabs}>{p.surfaces.map((s, j) => <Surface key={j} {...s} />)}</Pane>)}
      </Screen>
    </div>
  );
}

// A display window whose workspace is armed: the dashed ring around its work area (all its panes), as a ringed pane
// takes its tab strip and content.
// The window is the plain DisplayWindow, status bar included; only the ring is added.
function ArmedDisplayWindow({ w = 460, h = 200, theme }) {
  return <DisplayWindow panes={SPLIT_PANES(false)} w={w} h={h} theme={theme} ring menu={{ mains: [{ n: 1, ws: "api" }], pending: "workspace" }} />;
}


const LAST_BEFORE = [{ tabs: [{ label: "zsh", active: true }], surfaces: [{ focused: true, cmd: "cargo test" }] }];
const LAST_AFTER = [{ tabs: [{ label: "zsh", active: true }], surfaces: [{ focused: true, cmd: "" }] }];
const LAST_DW = [{ tabs: [{ label: "zsh", active: true }], surfaces: [{ cmd: "cargo test" }] }];
const noop = () => {};

export function DisplayWindowPopOutSpec() {
  const mainTab = tabHeaderMenu({ where: "main" });
  const mainSurface = surfaceMenu({ where: "main" });
  const dwSurface = surfaceMenu({ where: "display" });
  const wsRow = workspaceRowMenu({});
  const wsRowArmed = workspaceRowMenu({ pending: "workspace" });
  const dwTab = tabHeaderMenu({ where: "display", mains: [{ n: 1, ws: "api" }] });
  const dwTabArmed = tabHeaderMenu({ where: "display", mains: [{ n: 1, ws: "api" }], pending: "workspace" });
  const popTab = dwCopy("tab_context_menu.pop_out_tab");
  const remoteRow = remoteWorkspaceRowMenu({});
  const remoteTab = tabHeaderMenu({ where: "main", remote: true });
  const remoteSurface = surfaceMenu({ where: "main", remote: true });
  return (
    <Spec id="display-window-pop-out-and-move-workspace" title="Pop out to a display window, and move a workspace"
      when={<><b>Pop out</b> is an action of its own, not a step of the move: one row takes a main window&apos;s surface, tab, pane or workspace straight out into a <b>new display window</b>, and the new workspace, pane and tab it needs are made for it. Nothing is armed and nothing is asked, and pop out neither uses nor clears the armed move: an armed item that is popped out stays armed. The terminal keeps running. The row sits after each move pair: <b>{popTab}</b> and its pane row in the tab header menu, <b>{dwCopy("surface_context_menu.pop_out")}</b> in the surface menu, and the same row in the sidebar workspace row menu. Popping out a workspace takes it out of the main window. The new window has <b>no tie to the window it came from</b>: it opens alone, attached to nothing, and stays when that window closes. Pop out stays <b>on for the main window&apos;s last content</b> (its only workspace, or the only tab, pane or surface of it): the main window then gets a new empty workspace with one terminal and does not close. In a <b>remote</b> (mirror) workspace only the whole workspace pops out: its row menu has the pop out row and the workspace pair, and the tab, pane and surface pop out rows inside it are left out, hidden by kind. A display window has no pop out row: moving out of it or into it uses the move rows. The <b>workspace</b> gets a move pair like the tab&apos;s and the pane&apos;s: <b>{dwCopy("context_menu.move_workspace")}</b> arms it, and <b>{dwCopy("context_menu.move_workspace_here")}</b> puts it in another workspace&apos;s place (that workspace closes, as every move replaces). A main window carries the pair in the sidebar row menu; a display window, which has no sidebar, in its tab header menu. An armed workspace wears the dashed move ring: on its sidebar row, or around the whole work area of a display window. <b>One move is armed in the whole app</b>: arming in any window drops the earlier one, in whichever window it was, and a here row in any window takes the one that is armed. Moving the workspace (arming it and Move workspace here) and popping it out are also keybinding commands (Settings › Keybindings › Workspace, no default key) and so palette commands, acting on the focused window&apos;s active workspace; in a display window, which has no sidebar, they are the keyboard and palette path for the workspace move. Tab, pane and surface pop out have no keybinding. A remote workspace&apos;s tab and pane never move, in any window: Move Tab Here and Move Pane Here stay off when the armed item or the row is in a remote workspace. A remote surface moves only within its own mirror workspace: Move Surface Here with a remote side is on only when both sides are in the same mirror workspace. When the last thing in a display window moves out, its workspace is empty and the window closes, as when its last tab is closed. A <b>main window</b> never closes because of a move: when a move takes its last content into another window, it gets a new empty workspace with one terminal, the same result as popping out its last content.</>}>
      <Stage variant="tight" style={{ gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)" }}>
        <div><Cap>main window · tab header menu</Cap><MenuBox items={mainTab} h={440} /></div>
        <div><Cap>main window · sidebar workspace row, a workspace armed</Cap><MenuBox items={wsRowArmed} h={440} /></div>
      </Stage>
      <Views>
        <View name="display-window-pop-out-tab-menu" label="Main window tab header menu · pop out after each move pair"><MenuBox items={mainTab} h={440} /></View>
        <View name="display-window-pop-out-surface-menu" label="Main window surface menu · pop out after the move pair"><MenuBox items={mainSurface} h={300} /></View>
        <View name="display-window-surface-menu" label="Display window surface menu · no pop out row"><MenuBox items={dwSurface} h={300} /></View>
        <View name="display-window-workspace-row-menu" label="Main window workspace row · nothing armed: Move workspace here off"><MenuBox items={wsRow} h={380} /></View>
        <View name="display-window-workspace-row-menu-armed" label="Main window workspace row · a workspace armed: Move workspace here on"><MenuBox items={wsRowArmed} h={380} /></View>
        <View name="display-window-tab-menu-workspace-pair" label="Display window tab header menu · the workspace pair, nothing armed"><MenuBox items={dwTab} h={560} /></View>
        <View name="display-window-tab-menu-tab-armed" label="Display window tab header menu · a tab armed in the main window: Move Tab Here on"><MenuBox items={tabHeaderMenu({ where: "display", mains: [{ n: 1, ws: "api" }], pending: "tab", pendingFrom: "other" })} /></View>
        <View name="display-window-remote-tab-armed-elsewhere" label="Tab header menu in a remote workspace · a tab armed in another window: Move Tab Here off"><MenuBox items={tabHeaderMenu({ where: "main", remote: true, pending: "tab", pendingFrom: "other" })} /></View>
        <View name="display-window-tab-armed-remote-elsewhere" label="Display window tab header menu · a remote tab armed in the main window: Move Tab Here off"><MenuBox items={tabHeaderMenu({ where: "display", mains: [{ n: 1, ws: "api" }], pending: "tab", pendingFrom: "other", pendingRemote: true })} /></View>
        <View name="display-window-tab-menu-workspace-armed" label="Display window tab header menu · a workspace armed: Move workspace here on"><MenuBox items={dwTabArmed} h={560} /></View>
        <View name="display-window-workspace-armed-main" label="Armed workspace in a main window · the ring on its sidebar row" wide>
          <Screen ws={[{ name: "api", active: true, status: "running" }, { name: "logs", ring: true }, { name: "docs" }]}>
            <Pane tabs={[{ label: "zsh", active: true }]}><Surface focused cmd="cargo test" /></Pane>
          </Screen>
        </View>
        <View name="display-window-workspace-armed-display" label="Armed workspace in a display window · the ring around its work area"><ArmedDisplayWindow /></View>
        <View name="display-window-pop-out-result" label="After Pop tab out to display window · the tab leaves, a new display window opens alone with it" wide>
          <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            <div><Cap>main window · before</Cap><MainWindowPanes panes={POPPED_MAIN_BEFORE} /></div>
            <div><Cap>main window · after</Cap><MainWindowPanes panes={POPPED_MAIN_AFTER} /></div>
            <div><Cap>new display window · alone, a new workspace</Cap><DisplayWindow ws="workspace 5" panes={POPPED_DW} w={360} h={200} /></div>
          </div>
        </View>
        <View name="display-window-workspace-move-result" label="Move workspace here with the display window's workspace armed · it replaces api, and the display window closes" wide>
          <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            <div><Cap>before · logs armed in its display window, Move workspace here on api&apos;s row</Cap><ArmedDisplayWindow w={420} h={180} /></div>
            <div style={{ width: 420 }}><Cap>after · logs in api&apos;s place, api closed, the display window closed</Cap>
              <Screen ws={[{ name: "logs", active: true, status: "running" }, { name: "docs" }]}>
                {SPLIT_PANES(true).map((p, i) => <Pane key={i} tabs={p.tabs}>{p.surfaces.map((s, j) => <Surface key={j} {...s} />)}</Pane>)}
              </Screen></div>
          </div>
        </View>
        <View name="display-window-pop-out-last-workspace" label="Pop out the main window's only workspace · it opens in a new display window, the main window gets a new empty workspace and stays" wide>
          <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            <div><Cap>main window · before: api, its only workspace</Cap><MainWindowPanes panes={LAST_BEFORE} ws={[{ name: "api", active: true, status: "running" }]} /></div>
            <div><Cap>main window · after: a new empty workspace, one terminal</Cap><MainWindowPanes panes={LAST_AFTER} ws={[{ name: "workspace 2", active: true }]} /></div>
            <div><Cap>new display window · api</Cap><DisplayWindow ws="api" panes={LAST_DW} w={360} h={200} /></div>
          </div>
        </View>
        <View name="display-window-move-empties-main" label="Move workspace here in a display window takes the main window's only workspace · the main window gets a new empty workspace and stays" wide>
          <div style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            <div style={{ width: 360 }}><Cap>main window · before: api, its only workspace, armed</Cap>
              <Screen ws={[{ name: "api", active: true, status: "running", ring: true }]}>
                <Pane tabs={[{ label: "zsh", active: true }]}><Surface focused cmd="cargo test" /></Pane>
              </Screen></div>
            <div><Cap>main window · after: a new empty workspace, one terminal</Cap><MainWindowPanes panes={LAST_AFTER} ws={[{ name: "workspace 2", active: true }]} /></div>
            <div><Cap>display window · after: api in logs&apos; place</Cap><DisplayWindow ws="api" panes={LAST_DW} w={360} h={200} /></div>
          </div>
        </View>
        <View name="display-window-remote-row-menu" label="Remote workspace row (mirror) · the workspace pair and pop out, as on a local row"><MenuBox items={remoteRow} h={480} /></View>
        <View name="display-window-remote-tab-menu" label="Tab header menu in a remote workspace · no tab or pane pop out"><MenuBox items={remoteTab} h={400} /></View>
        <View name="display-window-remote-surface-menu" label="Surface menu in a remote workspace · no pop out"><MenuBox items={remoteSurface} h={280} /></View>
        <View name="display-window-keybindings-workspace" label="Settings › Keybindings › Workspace · Move workspace, Move workspace here and Pop out workspace, no default key" wide>
          <div style={{ position: "relative", flex: "none", width: 1140, height: 740 }}>
            <Kit_SettingsWindow os="windows" initialL1="Keybindings" initialL2="Workspace" theme="mocha" onTheme={noop} uiScale={1} onUiScale={noop} onClose={noop} />
          </div>
        </View>
        <View name="display-window-pop-out-latte" label="Latte · main window tab header menu"><MenuBox items={mainTab} h={440} theme="latte" /></View>
      </Views>
      <Meta
        specs={[
          ["pop out rows", "tab_context_menu.pop_out_tab after Move Tab Here · tab_context_menu.pop_out_pane after Move Pane Here · surface_context_menu.pop_out after Move Surface Here · context_menu.pop_out_workspace after the workspace pair · main window only"],
          ["pop out", "an action of its own, not a step of the move · one step, nothing armed · into a new display window: a new workspace belonging to no window, with the pane and tab the item needs · terminals keep running · no tie to the window it came from: opens alone, attached to nothing, outlives that window"],
          ["last content", "pop out stays on for the main window's only workspace, or its only tab, pane or surface · the main window gets a new empty workspace (one terminal) and stays open"],
          ["remote", "a remote (mirror) workspace pops out and moves as a whole workspace only · its row menu: the workspace pair and pop out · inside it, the tab, pane and surface pop out rows are left out (hidden by kind) · its tab and pane never move: Move Tab Here and Move Pane Here off when the armed item or the row is remote, in any window · its surface moves only within its own mirror workspace: Move Surface Here with a remote side on only when both sides are in the same mirror workspace"],
          ["one armed move", "one in the whole app · arming in any window drops the earlier one · a here row in any window takes it"],
          ["keybindings", "Settings › Keybindings › Workspace: settings.keybindings.move_workspace_label · move_workspace_here_label · pop_out_workspace_label · no default key · the focused window's active workspace · palette commands too (every keybinding command is) · a display window's palette has the two move commands, no pop out (display-window-palette-workspace) · no keybinding for tab, pane or surface pop out"],
          ["armed and pop out", "pop out neither uses nor clears the armed move · an armed item that is popped out stays armed"],
          ["workspace pair", "context_menu.move_workspace · context_menu.move_workspace_here (on only while a workspace is armed) · sidebar row menu after Move Up and Move Down · a display window's tab header menu after the pane pair"],
          ["arming", "toast.workspace_cut, as the tab, pane and surface moves say theirs · the dashed move ring on the sidebar row, or around a display window's work area, its top edge under the 2px tab indicator"],
          ["replace", "the armed workspace takes the place of the one chosen; that one closes, as every move replaces"],
          ["main window emptied", "its last content moved into another window by Move … here: a new empty workspace (one terminal), the window stays open, as after pop out"],
          ["display window emptied", "its last surface, tab, pane or workspace moved out: the workspace goes and the window closes, no question"],
          ["display window", "no pop out row in any of its menus"],
        ]}
        tokens={[{ tok: "--tasty-move-source-ring", use: "armed workspace ring", color: "var(--tasty-move-source-ring)" }]} />
      <Dont><b>Don&apos;t</b> make pop out arm anything or ask where to go: there is only one place it goes, a new display window.</Dont>
    </Spec>
  );
}
