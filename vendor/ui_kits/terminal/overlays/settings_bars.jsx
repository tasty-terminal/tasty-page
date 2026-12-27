import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { Icon } from "../../../components/core/Icon.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { Tooltip } from "../../../components/feedback/Tooltip.jsx";
import { Input } from "../../../components/forms/Input.jsx";
import { Select } from "../../../components/forms/Select.jsx";
import { Switch } from "../../../components/forms/Switch.jsx";
import { MenuItem } from "../../../components/navigation/MenuItem.jsx";
import { Bar, Toolbar, collapseItem } from "../bay.jsx";
import { useDraft } from "./settings_draft.jsx";
import { ACCOUNTS_WINDOW_COPY } from "./accounts_window_copy.js";
import { SettingsNote } from "./settings_note.jsx";
import { barsCopy } from "./settings_bars_copy.js";
import { endChildEscape } from "./shared.jsx";

// Tasty UI kit — Settings › Appearance › Bars and Appearance › Toolbars (2026-12-09).
//
// Bars edits the main window's bars where they are: a picture of the window, and under it the bar chosen in the
// picture. The picture is a schematic, not to scale. Each edge is one control: a bar where the edge has one (its
// widgets drawn as chips along it, in order), a thin slot where it has none. Choosing an edge opens its bar below:
// use the bar or not, the width step for a sidebar, and its widgets with their order and length. Where two bars meet,
// a corner button gives the corner to the other bar; the picture redraws at once.
// A widget that cannot go somewhere says so where the choice is made: in Add widget and in a widget's Move to, the
// bar or widget that is not allowed stays in the menu, disabled, with its reason as its tooltip (the command palette's
// unavailable row). The Workspaces widget goes on the sidebars only; Logo, Workspaces and Notifications are placed
// once; toolbars as many times as the user adds them, numbered in the order they were added (Toolbar 1, Toolbar 2).
// Every layout is allowed: any bar may be off, both sidebars included, and any widget may be removed, Workspaces
// included, down to no bar and no widget at all. Nothing blocks it and no notice is shown. The bars only show
// buttons and the like for convenience; placing a widget enables nothing, and every key and command works whatever
// the layout. A key or command never brings out a bar that is off or a widget that is not placed.
//
// Toolbars edits one toolbar's items: a picker that names each toolbar with the bar it is on, a preview of the chosen
// toolbar drawn as its bar draws it (down a sidebar or across a top or bottom bar), and its items with their order.
// Toolbars hold the app's items only (Tools, Plugins, Accounts, Settings, Collapse); items from plugins come later. Add item
// offers those five; one already in this toolbar is disabled with its reason. An id in the settings that is not an app
// item (a plugin id written by hand, git-helper/git) is shown, not run: the toolbar in its bar and the preview draw the
// unknownItem glyph alone as an icon button with the id as its tooltip, and a press does nothing. Its row keeps the
// same glyph and the id as written in mono (one line, ellipsis, the whole id as the tooltip), so it can be seen, moved
// and removed. The settings keep the id as written.
//
// Both sections edit the settings window's draft (settings_draft.jsx): the picture, the preview and the lists follow
// each edit at once, and the main window takes the edits on Save, as every other section but Display's UI scale does.
// Every control takes keyboard focus in the window's Tab order: the picture's edges (left, top, right, bottom), its
// corner buttons, then the section's controls. Space and Enter press. A menu takes the keys while open: Up and Down
// move over the enabled items, Enter picks, Escape closes it and gives focus back to its button.

const t = barsCopy;
const EDGES = ["left", "top", "right", "bottom"];
const SIDEBAR = { left: true, right: true, top: false, bottom: false };
const CORNERS = { tl: ["top", "left"], tr: ["top", "right"], bl: ["bottom", "left"], br: ["bottom", "right"] };
const edgeName = (edge, lang) => t(`settings.bars.edge_${edge}`, lang);

// Names the app already has (lang/*.toml), for the frames that draw other languages.
const APP_NAMES = {
  tools: { en: "Tools", ko: "도구", ja: "ツール", "zh-Hans": "工具" },
  plugins: { en: "Plugins", ko: "플러그인", ja: "プラグイン", "zh-Hans": "插件" },
  accounts: ACCOUNTS_WINDOW_COPY["accounts_window.title"],
  settings: { en: "Settings", ko: "설정", ja: "設定", "zh-Hans": "设置" },
  collapse: { en: "Collapse", ko: "접기", ja: "折りたたむ", "zh-Hans": "折叠" },
};
const appName = (id, lang) => (APP_NAMES[id][lang] || APP_NAMES[id].en);

// Widgets a plugin offers, for the kit (examples, not real plugins).
const PLUGIN_WIDGETS = [{ kind: "plugin", id: "k8s-lens", name: "k8s-lens" }];
const APP_ITEMS = [
  { id: "tools", icon: "tools", kind: "dropdown" },
  { id: "plugins", icon: "plug", kind: "action" },
  { id: "accounts", icon: "user", kind: "action" },
  { id: "settings", icon: "settings", kind: "action" },
  { id: "collapse", kind: "action" },
];

// A widget's length is the user's, in px along the bar, inside the UI zoom; it never follows the content. A new widget
// starts Fixed at its kind's length on that bar's axis (down a sidebar, across a top or bottom bar), measured at UI scale
// 1 and rounded up to 4px: down, what the default layout draws it at; across, what the gallery's top and bottom bars
// draw it at (a toolbar: Tools, Plugins, Accounts and Settings). Across, the app starts Logo, Notifications and a toolbar at the
// larger of that and their content's length measured in the app (its font and language, at UI scale 1, rounded up to
// 4px), so a label never starts cut; after that the length is the user's and does not follow the content. This kit
// measures nothing and starts them at the table length: in the gallery font the default toolbar's content length is
// the table length (376). Workspaces is the exception: it goes on sidebars only and starts at Fill, as in the default
// layout; Fixed starts it at 240. A plugin's widget is drawn by the plugin and has no content length either; it starts
// at 48 down and 160 across, which hold the stopped form (bay.jsx PluginWidget). Moving a widget to a bar on the other axis starts it again
// at its kind's length there; a Fill workspace moved to the other sidebar keeps Fill.
const START_LENGTH = {
  logo: { down: 40, across: 100 },
  workspaces: { down: 240 },
  notifications: { down: 60, across: 232 },
  toolbar: { down: 120, across: 376 },
  plugin: { down: 48, across: 160 },
};
const axisOf = (edge) => (SIDEBAR[edge] ? "down" : "across");
const startLength = (kind, edge) => START_LENGTH[kind][axisOf(edge)];

// The default layout: the left sidebar alone with Logo, Workspaces (Fill), Notifications and Toolbar 1.
const DEFAULT_BARS = {
  bars: {
    left: { on: true, width: "medium", widgets: [{ kind: "logo", length: 40 }, { kind: "workspaces", length: "fill" }, { kind: "notifications", length: 60 }, { kind: "toolbar", n: 1, length: 120 }] },
    top: { on: false, widgets: [] },
    right: { on: false, width: "medium", widgets: [] },
    bottom: { on: false, widgets: [] },
  },
  corners: { tl: "left", tr: "right", bl: "left", br: "right" },
  next: 2,
};
const DEFAULT_TOOLBARS = { 1: ["tools", "plugins", "accounts", "settings"] };

const widgetName = (w, lang) => {
  if (w.kind === "toolbar") return t("settings.bars.widget_toolbar", lang, w.n);
  if (w.kind === "plugin") return w.name;
  return t(`settings.bars.widget_${w.kind}`, lang);
};
const sameWidget = (a, b) => a.kind === b.kind && (a.kind !== "toolbar" || a.n === b.n) && (a.kind !== "plugin" || a.id === b.id);
const placedAnywhere = (layout, w) => EDGES.some((e) => layout.bars[e].widgets.some((x) => sameWidget(x, w)));
// Why a widget cannot go on an edge, or null.
function reasonFor(layout, w, edge, lang) {
  if (!layout.bars[edge].on) return t("settings.bars.reason_bar_off", lang);
  if (w.kind === "workspaces" && !SIDEBAR[edge]) return t("settings.bars.reason_sidebars_only", lang);
  return null;
}
// Where each toolbar stands: { n: edge }.
function toolbarPlaces(layout) {
  const out = {};
  for (const e of EDGES) for (const w of layout.bars[e].widgets) if (w.kind === "toolbar") out[w.n] = e;
  return out;
}

// ── Local rows (the settings window's row grid, by its tokens) ──
const labelStyle = { width: "var(--tasty-settings-label-width)", flex: "none", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)", lineHeight: "var(--tasty-line-height-ui)" };
function PaneRow({ label, children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-settings-label-gap)", minHeight: "var(--tasty-settings-row-min-height)" }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </div>
  );
}
const Mono = ({ children }) => (
  <div style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" }}>{children}</div>
);
// a state in place of the list it would hold (empty, bar off). What the page shares is a SettingsNote instead.
const Note = ({ children }) => (
  <p style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", margin: 0, maxWidth: "var(--tasty-measure-md)", lineHeight: "var(--tasty-line-height-ui)" }}>{children}</p>
);

// ── A menu under a button (Add widget, Move to, Add item) ──
// items: { key, label, icon, reason, heading, separator }. An item with a reason is disabled and shows the reason as
// its tooltip (tip: the key of one to draw with its tooltip open, for a fixed frame); the reason is also its
// description (aria-describedby). The menu takes focus when it opens, with the first enabled item active, and Up, Down
// and Enter while it is open. Escape, a press outside the menu and its button, and focus leaving them close it: the
// button that opened it listens (MenuButton).
const MENU_CSS = ".tasty-bars-menu:focus{outline:none}";
// floating: false draws it in the flow (a contract cell).
function MenuPanel({ items, onPick = () => {}, onClose, tip, align = "start", floating = true }) {
  const ref = React.useRef(null);
  const uid = React.useId();
  const enabled = items.map((it, i) => (!it.reason && !it.heading && !it.separator ? i : -1)).filter((i) => i >= 0);
  const [kb, setKb] = React.useState(enabled.length ? enabled[0] : -1);
  React.useEffect(() => { if (ref.current && onClose) ref.current.focus(); }, []);
  const onKeyDown = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const at = enabled.indexOf(kb);
      const next = e.key === "ArrowDown" ? enabled[Math.min(enabled.length - 1, at + 1)] : enabled[Math.max(0, at < 0 ? 0 : at - 1)];
      setKb(next == null ? -1 : next);
    }
    if ((e.key === "Enter" || e.key === " ") && kb >= 0) { e.preventDefault(); onPick(items[kb]); }
  };
  return (
    <div ref={ref} role="menu" tabIndex={-1} className="tasty-bars-menu" onKeyDown={onKeyDown}
      style={{ ...(floating ? { position: "absolute", top: "calc(100% + var(--tasty-space-xs))", [align === "end" ? "right" : "left"]: 0, zIndex: 5 } : null), minWidth: "var(--tasty-tools-menu-min-width)", maxWidth: "var(--tasty-tools-menu-max-width)",
        padding: "var(--tasty-space-xs)", background: "var(--tasty-surface-raised)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-popover)", display: "flex", flexDirection: "column" }}>
      <style dangerouslySetInnerHTML={{ __html: MENU_CSS }} />
      {items.map((it, i) => {
        if (it.separator) return <MenuItem key={"sep" + i} separator />;
        if (it.heading) return <div key={"h" + i} data-part="heading" style={{ padding: "var(--tasty-space-xs) var(--tasty-space-sm)", fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted-raised)" }}>{it.label}</div>;
        const why = it.reason ? `${uid}-why-${i}` : undefined;
        const row = <MenuItem label={it.label} icon={it.icon} disabled={!!it.reason} active={i === kb} aria-describedby={why} onClick={it.reason ? undefined : () => onPick(it)} onMouseEnter={() => !it.reason && setKb(i)} />;
        if (!it.reason) return <React.Fragment key={it.key}>{row}</React.Fragment>;
        return (
          <Tooltip key={it.key} placement="right" open={tip === it.key} content={it.reason}>
            <div style={{ display: "flex", flexDirection: "column", width: "100%" }}>{row}<span id={why} hidden>{it.reason}</span></div>
          </Tooltip>
        );
      })}
    </div>
  );
}

// A button that opens a MenuPanel. open: draw it open (a fixed frame); otherwise it follows presses.
// trigger: attributes for the button itself (a fixed frame's selector).
function MenuButton({ icon, label, iconOnly = false, items, onPick, open: fixed, tip, align, disabled, trigger: triggerProps }) {
  const [own, setOwn] = React.useState(false);
  const open = fixed != null ? fixed : own;
  const wrap = React.useRef(null);
  // The components take no ref, so focus goes back through the wrapper's own button.
  const close = (refocus) => { setOwn(false); const b = refocus && wrap.current && wrap.current.querySelector("button"); if (b) b.focus(); };
  // While a live menu is open: Escape closes it alone (the settings window keeps the key and stays open, as the window's
  // other child menus do), and a press outside the menu and its button closes it.
  React.useEffect(() => {
    if (!own || fixed != null) return undefined;
    const onKey = (e) => { endChildEscape(e, () => close(true)); };
    const onDoc = (e) => { if (wrap.current && !wrap.current.contains(e.target)) setOwn(false); };
    window.addEventListener("keydown", onKey, true);
    document.addEventListener("mousedown", onDoc);
    return () => { window.removeEventListener("keydown", onKey, true); document.removeEventListener("mousedown", onDoc); };
  }, [own, fixed]);
  // Focus that leaves the menu and its button (Tab, Shift+Tab) closes it.
  const onBlur = (e) => { if (own && fixed == null && wrap.current && !wrap.current.contains(e.relatedTarget)) setOwn(false); };
  const trigger = iconOnly
    ? <IconButton size="sm" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} disabled={disabled} onClick={() => setOwn(!own)} {...triggerProps}><Icon name={icon} /></IconButton>
    : <Button variant="ghost" size="sm" disabled={disabled} leadingIcon={<Icon name={icon} />} trailingIcon={<Icon name="chevronDown" size="var(--tasty-toolbar-dropdown-glyph-size)" />}
        aria-haspopup="menu" aria-expanded={open} onClick={() => setOwn(!own)} {...triggerProps}>{label}</Button>;
  return (
    <span ref={wrap} onBlur={onBlur} style={{ position: "relative", display: "inline-flex", flex: "none" }}>
      {trigger}
      {open && <MenuPanel items={items} tip={tip} align={align} onClose={fixed != null ? undefined : close} onPick={(it) => { onPick && onPick(it); close(true); }} />}
    </span>
  );
}

// ── The picture ──
// The rules go in as raw HTML: as a text child, the server would escape the quotes and the page would not hydrate.
const PICTURE_CSS = [
  // The focus ring draws inside the edge's border and the chosen edge's accent line, with a gap of at least 1px
  // (focus-ring-offset), so a chosen edge with focus shows both, on a bar and on a dashed slot.
  ".tasty-bars-edge{appearance:none;margin:0;font:inherit;cursor:pointer;position:relative;outline-offset:calc(-1 * (var(--tasty-border-width) + var(--tasty-selection-edge-width) + var(--tasty-focus-ring-offset) + var(--tasty-focus-ring-width)))}",
  ".tasty-bars-edge::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:transparent}",
  ".tasty-bars-edge:hover::after{background:var(--tasty-overlay-hover)}",
].join("");
const PictureStyle = () => <style dangerouslySetInnerHTML={{ __html: PICTURE_CSS }} />;
const SIDE_W = (bar) => `var(--tasty-bars-picture-sidebar-${bar.width || "medium"})`;

function Chip({ label, fill, vertical }) {
  return (
    <span data-bars-chip="" style={{ flex: fill ? "1 1 0" : "none", minWidth: vertical ? 0 : undefined, minHeight: "var(--tasty-bars-picture-chip-height)", maxWidth: "100%", boxSizing: "border-box", display: "flex", alignItems: vertical && fill ? "flex-start" : "center",
      padding: "0 var(--tasty-space-xs)", background: "var(--tasty-surface-raised)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius-sm)",
      fontSize: "var(--tasty-font-size-micro)", lineHeight: "calc(var(--tasty-bars-picture-chip-height) - 2 * var(--tasty-border-width))", color: "var(--tasty-text-secondary-raised)", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{label}</span>
  );
}

// One edge of the picture: a bar with its widgets as chips, or a dashed slot where the edge has no bar. chosen: the edge
// the section edits (the accent line). style: its place in the picture's grid.
const SEP_SIDE = { left: "borderRight", right: "borderLeft", top: "borderBottom", bottom: "borderTop" };
function PictureEdge({ edge, bar, chosen, lang = "en", onSelect = () => {}, style }) {
  const vertical = SIDEBAR[edge];
  const ring = chosen ? { boxShadow: "inset 0 0 0 var(--tasty-selection-edge-width) var(--tasty-accent-primary)" } : null;
  const label = bar.on ? edgeName(edge, lang) : `${edgeName(edge, lang)}: ${t("settings.bars.edge_off", lang)}`;
  if (!bar.on) {
    return (
      <button type="button" className="tasty-bars-edge" data-bars-edge={edge} aria-pressed={chosen} aria-label={label} title={label} onClick={() => onSelect(edge)}
        style={{ minWidth: 0, minHeight: 0, padding: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", color: "var(--tasty-text-muted)",
          border: "var(--tasty-border-width) dashed var(--tasty-border-control)", ...style, ...ring }}>
        <Icon name="plus" size="var(--tasty-icon-size-xs)" />
      </button>
    );
  }
  return (
    <button type="button" className="tasty-bars-edge" data-bars-edge={edge} aria-pressed={chosen} aria-label={label} onClick={() => onSelect(edge)}
      style={{ minWidth: 0, minHeight: 0, boxSizing: "border-box", border: 0, [SEP_SIDE[edge]]: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)",
        display: "flex", flexDirection: vertical ? "column" : "row", alignItems: "stretch", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-xs)", overflow: "hidden", ...style, ...ring }}>
      {bar.widgets.map((w, i) => <Chip key={i} label={widgetName(w, lang)} fill={vertical && w.length === "fill"} vertical={vertical} />)}
    </button>
  );
}

// layout: the draft value. selected: the chosen edge. focus: an edge or a corner key to draw with keyboard focus (a
// fixed frame sets data-force on it; the live picture takes real focus). cornerTip: a corner key whose tooltip is open.
function BarsPicture({ layout, selected, onSelect = () => {}, onCorner = () => {}, lang = "en", cornerTip }) {
  const { bars, corners } = layout;
  const on = (e) => bars[e].on;
  const thick = {
    left: on("left") ? SIDE_W(bars.left) : "var(--tasty-bars-picture-off)",
    right: on("right") ? SIDE_W(bars.right) : "var(--tasty-bars-picture-off)",
    top: on("top") ? "var(--tasty-bars-picture-band)" : "var(--tasty-bars-picture-off)",
    bottom: on("bottom") ? "var(--tasty-bars-picture-band)" : "var(--tasty-bars-picture-off)",
  };
  // A bar takes a corner when it owns it and both bars are on, or when the other bar is off. An off slot never takes one.
  const takes = (edge, c) => on(edge) && (corners[c] === edge || !on(CORNERS[c].find((x) => x !== edge)));
  const span = {
    top: { gridRow: 1, gridColumn: `${takes("top", "tl") ? 1 : 2} / ${takes("top", "tr") ? 4 : 3}` },
    bottom: { gridRow: 3, gridColumn: `${takes("bottom", "bl") ? 1 : 2} / ${takes("bottom", "br") ? 4 : 3}` },
    left: { gridColumn: 1, gridRow: `${takes("left", "tl") ? 1 : 2} / ${takes("left", "bl") ? 4 : 3}` },
    right: { gridColumn: 3, gridRow: `${takes("right", "tr") ? 1 : 2} / ${takes("right", "br") ? 4 : 3}` },
  };
  const corner = (c) => {
    const [band, side] = CORNERS[c];
    if (!on(band) || !on(side)) return null;
    const owner = corners[c];
    const other = owner === band ? side : band;
    const pos = { [c[0] === "t" ? "top" : "bottom"]: 0, [c[1] === "l" ? "left" : "right"]: 0, width: thick[side], height: thick[band] };
    const name = t(`settings.bars.corner_${c}`, lang);
    const label = `${name}: ${t("settings.bars.corner_taken_by", lang, edgeName(owner, lang))}. ${t("settings.bars.corner_give", lang, edgeName(other, lang))}`;
    return (
      <span key={c} style={{ position: "absolute", ...pos, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 2, pointerEvents: "none" }}>
        <span style={{ pointerEvents: "auto", display: "inline-flex" }}>
          <Tooltip open={cornerTip === c} placement={c[0] === "t" ? "bottom" : "top"} content={<>{name}<br />{t("settings.bars.corner_taken_by", lang, edgeName(owner, lang))}</>}>
            <IconButton size="sm" data-bars-corner={c} aria-label={label} onClick={() => onCorner(c, other)}><Icon name="swap" /></IconButton>
          </Tooltip>
        </span>
      </span>
    );
  };
  return (
    <div role="group" aria-label={t("settings.bars.picture", lang)} style={{ width: "100%", height: "var(--tasty-bars-picture-height)", boxSizing: "border-box", display: "flex", flexDirection: "column",
      border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden", background: "var(--tasty-bg-app)" }}>
      <PictureStyle />
      <div aria-hidden style={{ flex: "none", height: "var(--tasty-bars-picture-titlebar-height)", background: "var(--tasty-titlebar-bg)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }} />
      <div style={{ position: "relative", flex: 1, minHeight: 0, display: "grid", gridTemplateColumns: `${thick.left} minmax(0, 1fr) ${thick.right}`, gridTemplateRows: `${thick.top} minmax(0, 1fr) ${thick.bottom}` }}>
        <div aria-hidden style={{ gridRow: 2, gridColumn: 2, background: "var(--tasty-surface-terminal-focused-bg)" }} />
        {EDGES.map((e) => {
          const bar = bars[e];
          const vertical = SIDEBAR[e];
          if (!bar.on) {
            const place = { left: { gridColumn: 1, gridRow: 2 }, right: { gridColumn: 3, gridRow: 2 }, top: { gridRow: 1, gridColumn: 2 }, bottom: { gridRow: 3, gridColumn: 2 } }[e];
            return <PictureEdge key={e} edge={e} bar={bar} chosen={selected === e} lang={lang} onSelect={onSelect} style={place} />;
          }
          const pad = vertical
            ? { paddingTop: takes(e, e === "left" ? "tl" : "tr") && on("top") ? `calc(${thick.top} + var(--tasty-space-xs))` : undefined, paddingBottom: takes(e, e === "left" ? "bl" : "br") && on("bottom") ? `calc(${thick.bottom} + var(--tasty-space-xs))` : undefined }
            : { paddingLeft: takes(e, e === "top" ? "tl" : "bl") && on("left") ? `calc(${thick.left} + var(--tasty-space-xs))` : undefined, paddingRight: takes(e, e === "top" ? "tr" : "br") && on("right") ? `calc(${thick.right} + var(--tasty-space-xs))` : undefined };
          return <PictureEdge key={e} edge={e} bar={bar} chosen={selected === e} lang={lang} onSelect={onSelect} style={{ ...span[e], ...pad }} />;
        })}
        {Object.keys(CORNERS).map(corner)}
      </div>
    </div>
  );
}

// ── Bars ──
const lengthKind = (w) => (w.length === "fill" ? "fill" : "fixed");

// The Fixed length field, 1 to 8192 px. What is typed stays in the field while it has focus. Whole digits go to the
// draft, put inside the range by the field itself (9000 is taken as 8192, 0 as 1); nothing marks it, no edge and no
// line. Anything else leaves the draft at its last value. Enter and leaving the field show the draft's value, so the
// field then reads the number it holds.
const LENGTH_MIN = 1;
const LENGTH_MAX = 8192;
const clampLength = (n) => Math.min(LENGTH_MAX, Math.max(LENGTH_MIN, n));

function LengthInput({ value, text, setText, disabled, lang, focused, onCommit }) {
  const onChange = (e) => {
    const s = e.target.value;
    setText(s);
    if (/^\d+$/.test(s)) onCommit(clampLength(Number(s)));
  };
  return <Input mono aria-label={t("settings.bars.length", lang)} value={text} disabled={disabled} focused={focused}
    onChange={onChange} onBlur={() => setText(String(value))} onKeyDown={(e) => { if (e.key === "Enter") setText(String(value)); }} style={{ width: "var(--tasty-number-field-min-width)" }} />;
}

// typed: text fixed in the length field, for a frame (drawn focused).
function WidgetRow({ w, i, count, edge, layout, lang, onChange, onMove, onMoveTo, onRemove, disabled, moveOpen, moveTip, typed }) {
  const kind = lengthKind(w);
  const [text, setText] = React.useState(typed != null ? typed : String(w.length));
  // The draft changed from elsewhere (a move, a reset): show it, unless the field already reads that number. Not on the
  // first draw, so a frame's typed text stays.
  const last = React.useRef(w.length);
  React.useEffect(() => {
    if (last.current === w.length) return;
    last.current = w.length;
    setText((cur) => (/^\d+$/.test(cur) && clampLength(Number(cur)) === w.length ? cur : String(w.length)));
  }, [w.length]);
  const options = [...(w.kind === "workspaces" && SIDEBAR[edge] ? [{ value: "fill", label: t("settings.bars.length_fill", lang) }] : []), { value: "fixed", label: t("settings.bars.length_fixed", lang) }];
  const targets = EDGES.filter((e) => e !== edge).map((e) => ({ key: e, label: edgeName(e, lang), reason: reasonFor(layout, w, e, lang) }));
  return (
    <div data-bars-widget-row="" style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minHeight: "var(--tasty-settings-row-min-height)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <span data-part="index" style={{ width: "var(--tasty-space-lg)", flex: "none", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: disabled ? "var(--tasty-state-disabled-fg)" : "var(--tasty-text-muted)" }} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : {})}>{i + 1}</span>
      <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
        {w.kind === "plugin" && <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "var(--tasty-radius-pill)", background: "var(--tasty-accent-agent)", flex: "none" }} />}
        <span data-part="name" style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-body)", color: disabled ? "var(--tasty-state-disabled-fg)" : "var(--tasty-text-secondary)" }} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : {})}>{widgetName(w, lang)}</span>
      </span>
      <span style={{ display: "inline-flex", width: "var(--tasty-field-width-md)", flex: "none" }}>
        <Select block aria-label={t("settings.bars.length", lang)} options={options} value={kind} disabled={disabled} onChange={(e) => onChange({ ...w, length: e.target.value === "fixed" ? startLength(w.kind, edge) : e.target.value })} />
      </span>
      {kind === "fixed" && (
        <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-number-field-unit-gap)", flex: "none" }}>
          <LengthInput value={w.length} text={text} setText={setText} disabled={disabled} lang={lang} focused={typed != null || undefined} onCommit={(n) => onChange({ ...w, length: n })} />
          <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: disabled ? "var(--tasty-state-disabled-fg)" : "var(--tasty-number-field-unit-fg)" }} {...(disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : {})}>px</span>
        </span>
      )}
      <IconButton size="sm" aria-label={t("settings.bars.move_up", lang)} title={t("settings.bars.move_up", lang)} disabled={disabled || i === 0} onClick={() => onMove(i, -1)}><Icon name="chevronUp" /></IconButton>
      <IconButton size="sm" aria-label={t("settings.bars.move_down", lang)} title={t("settings.bars.move_down", lang)} disabled={disabled || i >= count - 1} onClick={() => onMove(i, 1)}><Icon name="chevronDown" /></IconButton>
      <MenuButton iconOnly icon="move" label={t("settings.bars.move_to", lang)} disabled={disabled} items={targets} open={moveOpen} tip={moveTip} align="end" onPick={(it) => onMoveTo(i, it.key)} />
      <IconButton size="sm" aria-label={t("settings.bars.remove", lang)} title={t("settings.bars.remove", lang)} disabled={disabled} onClick={() => onRemove(i)}><Icon name="close" /></IconButton>
    </div>
  );
}

// initial: the layout the section opens on (the draft's first value). edge: the edge chosen first. lang: the copy's
// language. For fixed frames: addOpen draws Add widget open, moveOpen the Move to menu of that row index, tip the key of
// the disabled menu item whose reason tooltip is open, cornerTip a corner's tooltip.
// typed: { row, text } fixes the text in one row's length field (a frame).
function BarsPane({ initial = DEFAULT_BARS, edge: firstEdge = "left", lang = "en", addOpen, moveOpen, tip, cornerTip, typed }) {
  const [layout, setLayout] = useDraft("appearance.bars", initial);
  const [, setToolbars] = useDraft("appearance.toolbars", DEFAULT_TOOLBARS);
  const [edge, setEdge] = React.useState(firstEdge);
  const bar = layout.bars[edge];
  const setBar = (next) => setLayout((l) => ({ ...l, bars: { ...l.bars, [edge]: { ...l.bars[edge], ...next } } }));
  const setWidgets = (f) => setLayout((l) => ({ ...l, bars: { ...l.bars, [edge]: { ...l.bars[edge], widgets: f(l.bars[edge].widgets) } } }));
  const move = (i, d) => setWidgets((ws) => { const n = ws.slice(); const x = n[i]; n[i] = n[i + d]; n[i + d] = x; return n; });
  const moveTo = (i, to) => setLayout((l) => {
    const w = l.bars[edge].widgets[i];
    const len = w.length === "fill" ? (SIDEBAR[to] ? "fill" : startLength(w.kind, to)) : axisOf(to) === axisOf(edge) ? w.length : startLength(w.kind, to);
    return { ...l, bars: { ...l.bars, [edge]: { ...l.bars[edge], widgets: l.bars[edge].widgets.filter((_, j) => j !== i) }, [to]: { ...l.bars[to], widgets: [...l.bars[to].widgets, { ...w, length: len }] } } };
  });
  const add = (w) => {
    if (!bar.on) return;
    if (w.kind === "toolbar") {
      const n = layout.next || 2;
      setLayout((l) => ({ ...l, next: n + 1, bars: { ...l.bars, [edge]: { ...l.bars[edge], widgets: [...l.bars[edge].widgets, { kind: "toolbar", n, length: startLength("toolbar", edge) }] } } }));
      setToolbars((tb) => ({ ...tb, [n]: [] }));
      return;
    }
    setWidgets((ws) => [...ws, { ...w, length: w.kind === "workspaces" ? "fill" : startLength(w.kind, edge) }]);
  };
  // Removing a toolbar removes its items too (Toolbars): added again, it is a new number with no items.
  const removeAt = (j) => {
    const w = bar.widgets[j];
    setWidgets((ws) => ws.filter((_, k) => k !== j));
    if (w && w.kind === "toolbar") setToolbars((tb) => { const next = { ...tb }; delete next[w.n]; return next; });
  };
  const candidates = [{ kind: "logo" }, { kind: "workspaces" }, { kind: "notifications" }, ...PLUGIN_WIDGETS];
  const addItems = [
    ...candidates.map((w) => ({ key: w.kind === "plugin" ? w.id : w.kind, label: widgetName(w, lang), w,
      icon: w.kind === "plugin" ? <span style={{ width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "var(--tasty-radius-pill)", background: "var(--tasty-accent-agent)" }} /> : null,
      reason: w.kind === "workspaces" && !SIDEBAR[edge] ? t("settings.bars.reason_sidebars_only", lang) : placedAnywhere(layout, w) ? t("settings.bars.reason_placed", lang) : null })),
    { key: "toolbar", label: t("settings.bars.widget_toolbar", lang, layout.next || 2), w: { kind: "toolbar" } },
  ];
  return (
    <div lang={lang} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-gap)" }}>
      <Mono>{t("settings.bars.picture", lang)}</Mono>
      <SettingsNote>{t("settings.bars.hint", lang)}</SettingsNote>
      <BarsPicture layout={layout} selected={edge} lang={lang} cornerTip={cornerTip} onSelect={setEdge}
        onCorner={(c, to) => setLayout((l) => ({ ...l, corners: { ...l.corners, [c]: to } }))} />
      <div style={{ height: "var(--tasty-border-width)", background: "var(--tasty-separator)" }} />
      <div style={{ fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{edgeName(edge, lang)}</div>
      <PaneRow label={t("settings.bars.use_bar", lang)}><Switch checked={bar.on} aria-label={t("settings.bars.use_bar", lang)} onChange={(e) => setBar({ on: e.target.checked })} /></PaneRow>
      {SIDEBAR[edge] && (
        <PaneRow label={t("settings.bars.width", lang)}>
          <span style={{ display: "inline-flex", width: "var(--tasty-field-width-md)" }}>
            <Select block aria-label={t("settings.bars.width", lang)} disabled={!bar.on} value={bar.width || "medium"} onChange={(e) => setBar({ width: e.target.value })}
              options={["narrow", "medium", "wide"].map((s) => ({ value: s, label: t(`settings.bars.width_${s}`, lang) }))} />
          </span>
        </PaneRow>
      )}
      <Mono>{t("settings.bars.widgets", lang)}</Mono>
      {!bar.on && <Note>{t("settings.bars.bar_off", lang)}</Note>}
      {bar.on && bar.widgets.length === 0 && <Note>{t("settings.bars.no_widgets", lang)}</Note>}
      {bar.widgets.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {bar.widgets.map((w, i) => (
            <WidgetRow key={i} w={w} i={i} count={bar.widgets.length} edge={edge} layout={layout} lang={lang} disabled={!bar.on} typed={typed && typed.row === i ? typed.text : undefined}
              moveOpen={moveOpen === i ? true : undefined} moveTip={moveOpen === i ? tip : undefined}
              onChange={(nw) => setWidgets((ws) => ws.map((x, j) => (j === i ? nw : x)))} onMove={move} onMoveTo={moveTo} onRemove={removeAt} />
          ))}
        </div>
      )}
      <div style={{ display: "flex" }}>
        <MenuButton icon="plus" label={t("settings.bars.add_widget", lang)} items={addItems} disabled={!bar.on} open={addOpen} tip={addOpen ? tip : undefined} onPick={(it) => add(it.w)} />
      </div>
    </div>
  );
}

// ── Toolbars ──
// An id that is not an app item is unknown: the unknownItem glyph alone, the id as written as its name and tooltip.
function itemView(id, side, lang) {
  if (id === "collapse") return collapseItem(side);
  const app = APP_ITEMS.find((x) => x.id === id);
  if (app) return { id, kind: app.kind, icon: app.icon, label: appName(id, lang) };
  return { id, kind: "action", icon: "unknownItem", label: id, iconOnly: true, unknown: true };
}

// The chosen toolbar as its bar draws it: down a sidebar at that sidebar's width step, or across a top or bottom bar.
// A picture, so it takes no pointer and no keys.
function ToolbarPreview({ side, width = "medium", items }) {
  const vertical = SIDEBAR[side];
  return (
    <div inert="" aria-hidden data-part="frame" style={{ pointerEvents: "none", display: "flex", alignSelf: "flex-start", maxWidth: "100%", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden", "--tasty-ui-scale": "1" }}>
      <Bar side={vertical ? side : "top"} width={vertical ? width : undefined} style={{ border: 0, height: vertical ? "auto" : undefined, minWidth: vertical ? undefined : "var(--tasty-bars-toolbar-preview-min-width)" }}>
        <Toolbar axis={vertical ? "vertical" : "horizontal"} items={items} />
      </Bar>
    </div>
  );
}

// toolbar: the number of the toolbar chosen first. layout: the bars layout it reads the toolbars' places from (the
// window's draft when both sections are in one window). addOpen, tip: fixed frames; idTip: an unknown id whose row
// tooltip (the whole id) is open, for a fixed frame.
function ToolbarsPane({ layout: layoutSeed = DEFAULT_BARS, initial = DEFAULT_TOOLBARS, toolbar: first, lang = "en", addOpen, tip, idTip }) {
  const [layout] = useDraft("appearance.bars", layoutSeed);
  const [toolbars, setToolbars] = useDraft("appearance.toolbars", initial);
  const places = toolbarPlaces(layout);
  const nums = Object.keys(places).map(Number).sort((a, b) => a - b);
  const [pick, setPick] = React.useState(first || nums[0]);
  const n = nums.includes(pick) ? pick : nums[0];
  if (n == null) return <div lang={lang}><Note>{t("settings.toolbars.no_toolbars", lang)}</Note></div>;
  const side = places[n];
  const items = toolbars[n] || [];
  const setItems = (f) => setToolbars((tb) => ({ ...tb, [n]: f(tb[n] || []) }));
  const vertical = SIDEBAR[side];
  const addItems = [
    ...APP_ITEMS.map((a) => ({ key: a.id, label: appName(a.id, lang), icon: <Icon name={a.id === "collapse" ? collapseItem(side).icon : a.icon} />, reason: items.includes(a.id) ? t("settings.toolbars.reason_in_toolbar", lang) : null })),
  ];
  return (
    <div lang={lang} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-settings-row-gap)" }}>
      <PaneRow label={t("settings.toolbars.toolbar", lang)}>
        <span style={{ display: "inline-flex", width: "var(--tasty-field-width-lg)" }}>
          <Select block aria-label={t("settings.toolbars.toolbar", lang)} value={String(n)} onChange={(e) => setPick(Number(e.target.value))}
            options={nums.map((k) => ({ value: String(k), label: `${t("settings.bars.widget_toolbar", lang, k)} · ${edgeName(places[k], lang)}` }))} />
        </span>
      </PaneRow>
      <Mono>{t("settings.toolbars.preview", lang)}</Mono>
      <ToolbarPreview side={side} width={layout.bars[side].width} items={items.map((id) => itemView(id, side, lang))} />
      <Mono>{t("settings.toolbars.items", lang)}</Mono>
      {items.length === 0 && <Note>{t("settings.toolbars.no_items", lang)}</Note>}
      {items.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {items.map((id, i) => {
            const v = itemView(id, side, lang);
            const name = <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-secondary)", fontFamily: v.unknown ? "var(--tasty-font-mono)" : undefined }}>{v.label}</span>;
            return (
              <div key={id} data-toolbar-item-row="" style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minHeight: "var(--tasty-settings-row-min-height)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
                <span style={{ width: "var(--tasty-space-lg)", flex: "none", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{i + 1}</span>
                <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-secondary)" }}><Icon name={v.icon} size="var(--tasty-icon-size-sm)" /></span>
                <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
                  {v.unknown ? <Tooltip content={v.label} open={idTip === id} style={{ minWidth: 0 }}>{name}</Tooltip> : name}
                  {v.kind === "dropdown" && <Tag>{t("settings.toolbars.kind_menu", lang)}</Tag>}
                </span>
                <IconButton size="sm" aria-label={t("settings.bars.move_up", lang)} title={t("settings.bars.move_up", lang)} disabled={i === 0} onClick={() => setItems((xs) => { const a = xs.slice(); [a[i - 1], a[i]] = [a[i], a[i - 1]]; return a; })}><Icon name="chevronUp" /></IconButton>
                <IconButton size="sm" aria-label={t("settings.bars.move_down", lang)} title={t("settings.bars.move_down", lang)} disabled={i >= items.length - 1} onClick={() => setItems((xs) => { const a = xs.slice(); [a[i + 1], a[i]] = [a[i], a[i + 1]]; return a; })}><Icon name="chevronDown" /></IconButton>
                <IconButton size="sm" aria-label={t("settings.bars.remove", lang)} title={t("settings.bars.remove", lang)} onClick={() => setItems((xs) => xs.filter((x) => x !== id))}><Icon name="close" /></IconButton>
              </div>
            );
          })}
        </div>
      )}
      <div style={{ display: "flex" }}>
        <MenuButton icon="plus" label={t("settings.toolbars.add_item", lang)} trigger={{ "data-toolbars-add": "" }} items={addItems} open={addOpen} tip={addOpen ? tip : undefined} onPick={(it) => setItems((xs) => [...xs, it.key])} />
      </div>
    </div>
  );
}

export { BarsPane, ToolbarsPane, BarsPicture, PictureEdge, PictureStyle, WidgetRow, MenuPanel, ToolbarPreview, DEFAULT_BARS, DEFAULT_TOOLBARS, START_LENGTH };
