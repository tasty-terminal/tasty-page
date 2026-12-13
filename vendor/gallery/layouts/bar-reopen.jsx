import React from "react";
import { Section, Spec, Stage, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { Icon, IconButton, Tab, Tooltip } from "../../components/index.js";
import { BarReopenButton, BAR_REOPEN_LABEL } from "../../ui_kits/terminal/bar_reopen.jsx";
import { Bar as Band, LogoWidget, Toolbar, collapseItem } from "../../ui_kits/terminal/bay.jsx";
import { StatusBar } from "../../ui_kits/terminal/work.jsx";

// Tasty Gallery: Layouts, the bar reopen button. A collapsed bar is gone from the window and leaves one tab on the
// work area's edge. The frames draw a small main window: the bars around the work area and the tab over it. The
// sidebars stand in as plain columns here; the top and bottom bars are the kit's bars (bay.jsx) with the logo and a
// toolbar holding Collapse.

const cap = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };
const BAND = "var(--tasty-size-32)";
const SIDE = "var(--tasty-size-96)";

// One open bar of the frame: a sidebar, or the top or bottom band. The sidebar shows where its collapse button stands:
// in its head (the default), at its foot, or nowhere, at the row's end on either edge (a sidebar's content is not
// mirrored). onCollapse wires the collapse button, for the live demo. A top or bottom bar is the kit's bar: the logo,
// then a toolbar whose one item is Collapse.
const COLLAPSE_GLYPH = { left: "chevronsLeft", right: "chevronsRight", top: "chevronUp", bottom: "chevronDown" };
function Bar({ side, button = "head", onCollapse }) {
  const vertical = side === "left" || side === "right";
  const edge = { left: "borderRight", right: "borderLeft", top: "borderBottom", bottom: "borderTop" }[side];
  const collapse = (
    <IconButton size="sm" aria-label="Collapse" onClick={onCollapse}><Icon name={COLLAPSE_GLYPH[side]} /></IconButton>
  );
  const end = "flex-end";
  if (!vertical) {
    return (
      <Band side={side}>
        <LogoWidget axis="horizontal" />
        <Toolbar axis="horizontal" items={[{ ...collapseItem(side), onClick: onCollapse }]} />
      </Band>
    );
  }
  return (
    <div style={{ flex: "none", boxSizing: "border-box", display: "flex", flexDirection: vertical ? "column" : "row", alignItems: vertical ? "stretch" : "center",
      width: vertical ? SIDE : undefined, height: vertical ? undefined : BAND, background: "var(--tasty-bg-sidebar)",
      [edge]: "var(--tasty-border-width) solid var(--tasty-separator)", padding: vertical ? "var(--tasty-space-md) var(--tasty-space-sm)" : "0 var(--tasty-space-sm)" }}>
      {vertical && button === "head" && <span style={{ display: "flex", justifyContent: end }}>{collapse}</span>}
      <span style={{ ...cap, fontFamily: "var(--tasty-font-label)", margin: vertical ? "var(--tasty-space-sm) 0 auto" : 0 }}>
        {{ left: "Sidebar", right: "Sidebar", top: "Top bar", bottom: "Bottom bar" }[side]}
      </span>
      {vertical && button === "foot" && <span style={{ display: "flex", justifyContent: end }}>{collapse}</span>}
    </div>
  );
}

// A scroll arrow cell of an overflowing tab strip, as the pane tab strip draws it.
function ScrollArrow({ dir, disabled }) {
  return (
    <span aria-disabled={disabled || undefined} data-ink-grade={disabled ? "none" : undefined} data-ink-why={disabled ? "disabled" : undefined}
      style={{ flex: "none", width: "var(--tasty-tab-scroll-arrow-width)", height: "var(--tasty-tab-height)", display: "inline-flex", alignItems: "center", justifyContent: "center",
        color: disabled ? "var(--tasty-tab-scroll-arrow-fg-disabled)" : "var(--tasty-tab-scroll-arrow-fg)" }}>
      <Icon name={dir === "left" ? "chevronLeft" : "chevronRight"} size="var(--tasty-tab-scroll-arrow-glyph-size)" />
    </span>
  );
}

// The focused pane's tab strip in a work area, as the pane tab strip spec lays it out: the tab run with the + as its last
// item, then the empty right slot (tab-strip-action-slot) at the right end. overflow ("start" or "end", the end of the
// run in view) puts a scroll arrow at each end of the run, the right one just left of the slot. "auto" draws the strip
// that fits and turns to "start" when the work area is too narrow for all of tabs, the + and the slot. tabs: the tab
// labels, the same list in either layout; the first is active, or the last when the run is scrolled to its end. Shared
// with the main window frames of the bars page.
function WorkAreaTabStrip({ overflow, tabs = ["zsh"] }) {
  const ref = React.useRef(null);
  const [fit, setFit] = React.useState(null);
  React.useLayoutEffect(() => {
    if (overflow !== "auto" || !ref.current) return;
    const el = ref.current;
    setFit(el.scrollWidth > el.clientWidth + 0.5 ? "start" : undefined);
  }, [overflow]);
  const mode = overflow === "auto" ? fit : overflow;
  const plus = <span style={{ flex: "none", display: "flex", alignItems: "center", padding: "0 var(--tasty-space-sm)" }}><IconButton size="sm" aria-label="New tab"><Icon name="plus" /></IconButton></span>;
  return (
    <div ref={ref} style={{ flex: "none", display: "flex", height: "var(--tasty-tab-height)", background: "var(--tasty-surface-raised)" }}>
      {mode ? (
        <>
          <ScrollArrow dir="left" disabled={mode === "start"} />
          <div style={{ flex: 1, minWidth: 0, display: "flex", justifyContent: mode === "end" ? "flex-end" : "flex-start", overflow: "hidden" }}>
            <span style={{ flex: "none", display: "flex" }}>
              {tabs.map((t, i) => <Tab key={t} label={t} active={mode === "end" ? i === tabs.length - 1 : i === 0} ground="raised" />)}
              {plus}
            </span>
          </div>
          <ScrollArrow dir="right" disabled={mode === "end"} />
        </>
      ) : (
        <>
          <span style={{ flex: "none", display: "flex" }}>{tabs.map((t, i) => <Tab key={t} label={t} active={i === 0} ground="raised" />)}</span>
          {plus}
          <span style={{ flex: 1 }} />
        </>
      )}
      <span aria-hidden="true" style={{ flex: "none", width: "var(--tasty-tab-strip-action-slot)" }} />
    </div>
  );
}

// The work area: the focused pane's tab strip, the terminal bed and the status bar. Positioned, so the tabs it is
// given sit on its edges. overflow: as WorkAreaTabStrip. status: the status bar is the kit's StatusBar, as the app
// draws it, inert as every fixed kit sample (its buttons take no key stop). aside: the status bar's first cell shown
// starts after the bottom bar's tab, while the tab stands: the tab's end (corner inset and length, inside the UI
// zoom) and space-xs, given to the kit as leadInset.
const ASIDE = "calc((var(--tasty-bar-reopen-corner-inset) + var(--tasty-bar-reopen-length)) * var(--tasty-ui-scale) + var(--tasty-space-xs))";
function WorkArea({ overflow, status = false, aside = false, children }) {
  return (
    <div style={{ position: "relative", flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <WorkAreaTabStrip overflow={overflow} tabs={overflow ? ["zsh", "build", "logs"] : ["zsh"]} />
      <div data-terminal-content="" style={{ flex: 1, minHeight: 0, padding: "var(--tasty-space-sm) var(--tasty-space-md)", background: "var(--tasty-surface-terminal-focused-bg)",
        color: "var(--tasty-surface-terminal-focused-fg)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)", overflow: "hidden" }}>
        <div>~/tasty main</div>
        <div>$ cargo build</div>
      </div>
      {status ? <div inert="" style={{ pointerEvents: "none", flex: "none", display: "flex", flexDirection: "column" }}><StatusBar surfaceId="s_01HX" leadInset={aside ? ASIDE : undefined} /></div> : (
        <div style={{ flex: "none", display: "flex", alignItems: "center", height: "var(--tasty-status-bar-height)", padding: "0 var(--tasty-statusbar-pad-x)", background: "var(--tasty-bg-app)",
          borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", whiteSpace: "nowrap", overflow: "hidden" }}>
          <span style={{ marginLeft: "auto" }}>s_01HX</span>
        </div>
      )}
      {children}
    </div>
  );
}

// bars: which bars are open, each `true` or, for a sidebar, where its collapse button stands ("head", "foot", "none").
// corners: "bars" gives the corners to the top and bottom bars, "sides" to the sidebars. tabs: the reopen tabs.
// overflow: as WorkArea; an open sidebar leaves the work area too narrow for a tab, the + and the slot, so its strip
// overflows unless told otherwise.
function Frame({ label, bars = {}, corners = "sides", tabs = null, overflow, status, aside, onCollapse }) {
  const side = (s) => bars[s] && <Bar side={s} button={bars[s] === true ? "head" : bars[s]} onCollapse={onCollapse} />;
  const middle = (
    <div style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex" }}>
      {corners === "bars" && side("left")}
      <WorkArea overflow={overflow ?? (bars.left || bars.right ? "start" : undefined)} status={status} aside={aside}>{tabs}</WorkArea>
      {corners === "bars" && side("right")}
    </div>
  );
  const column = (
    <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
      {side("top")}{middle}{side("bottom")}
    </div>
  );
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", width: "var(--tasty-size-288)" }}>
      <div className="g-cap" style={cap}>{label}</div>
      <div style={{ display: "flex", height: "var(--tasty-size-180)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)",
        borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
        {corners === "sides" && side("left")}{column}{corners === "sides" && side("right")}
      </div>
    </div>
  );
}

const stage = { padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" };
// Where the sidebar's collapse button stands from the top of the sidebar: the head's top padding.
const HEAD = "var(--tasty-space-md)";
// The same button once the top band has grown into the corner above it: the work area begins one band lower.
const HEAD_UNDER_BAND = `calc(${HEAD} - ${BAND})`;
// A collapse button at the sidebar's foot, read from the work area's top: past the end, so the hold places it.
const FOOT = "100%";
const SIDE_KEYS = ["left", "right", "top", "bottom"];
const TIP = { left: "right", right: "left", top: "bottom", bottom: "top" };
// The fixed open frames draw the collapse buttons the demo draws, without wiring them.
const NOOP = () => {};
const labelKey = (side) => (side === "top" || side === "bottom" ? side : "sidebar");

// The demo: one bar on one edge, collapsed at first. A press on the tab opens the bar, and its collapse button closes it
// again. The control that was pressed goes as it is pressed, so the focus moves to the one that takes its place.
function LiveFrame({ side, name }) {
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  const moved = React.useRef(false);
  React.useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    ref.current?.querySelector(open ? 'button[aria-label="Collapse"]' : "[data-bar-reopen]")?.focus({ preventScroll: true });
  }, [open]);
  const toggle = (next) => { moved.current = true; setOpen(next); };
  const vertical = side === "left" || side === "right";
  return (
    <div ref={ref} style={{ display: "contents" }}>
      <Frame label={`${name} ${open ? "open" : "collapsed"}`} bars={open ? { [side]: vertical ? "head" : true } : {}} onCollapse={() => toggle(false)}
        tabs={open ? null : <BarReopenButton side={side} at={vertical ? HEAD : undefined} onClick={() => toggle(true)} />} />
    </div>
  );
}

// One tab alone on a bed, for the fixed states and the tooltips.
function Bed({ children, style }) {
  return (
    <div style={{ display: "flex", gap: "var(--tasty-space-lg)", alignItems: "center", justifyContent: "center", flexWrap: "wrap", padding: "var(--tasty-space-lg)",
      background: "var(--tasty-surface-terminal-focused-bg)", borderRadius: "var(--tasty-radius)", ...style }}>{children}</div>
  );
}

function BarReopenSection() {
  return (
    <Section id="barreopen" title="Bar reopen button">
      <Spec id="bar-reopen-button-one-tab-on-each-edge" title="Bar reopen button — one tab on each edge"
        when={<>A bar that is collapsed is <b>gone</b>: no rail, no strip, and the work area takes its room. What stays is <b>one tab on the work area's edge</b> where the bar was, and a press on it opens the bar again. The tab does nothing else and shows nothing else: no notification count, no status dot, no badge. Each of the four bars has its own: a sidebar on the left or the right edge, the top bar, the bottom bar. The tab is drawn <b>over the work area</b> (the tab strips, the surfaces and the status bar), flush to the edge, above what the work area draws in place and under every popup layer. The app gives it no keyboard stop, as the bars take the pointer only: the bar's shortcut opens it from the keys. The demo and the landing move the focus to the tab after a collapse for the page; in the app the tab has no keyboard stop.</>}>
        <Stage variant="solo center" style={stage}>
          <LiveFrame side="left" name="left sidebar" />
          <LiveFrame side="right" name="right sidebar" />
          <LiveFrame side="top" name="top bar" />
          <LiveFrame side="bottom" name="bottom bar" />
        </Stage>
        <Views>
          <View name="edges" label="the four edges collapsed" wide>
            <div inert="" style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start", pointerEvents: "none" }}>
              <Frame label="left sidebar collapsed" tabs={<BarReopenButton side="left" at={HEAD} />} />
              <Frame label="right sidebar collapsed" tabs={<BarReopenButton side="right" at={HEAD} />} />
              <Frame label="top bar collapsed" tabs={<BarReopenButton side="top" />} />
              <Frame label="bottom bar collapsed" tabs={<BarReopenButton side="bottom" />} />
            </div>
          </View>
          <View name="open" label="the four edges open, as the demo opens them" wide>
            <div inert="" style={{ display: "flex", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start", pointerEvents: "none" }}>
              <Frame label="left sidebar open" bars={{ left: "head" }} onCollapse={NOOP} />
              <Frame label="right sidebar open" bars={{ right: "head" }} onCollapse={NOOP} />
              <Frame label="top bar open" bars={{ top: true }} onCollapse={NOOP} />
              <Frame label="bottom bar open" bars={{ bottom: true }} onCollapse={NOOP} />
            </div>
          </View>
          <View name="states" label="rest, hover and press on each edge">
            <Bed style={{ flexDirection: "column", alignItems: "flex-start" }}>
              <div inert="" style={{ pointerEvents: "none", display: "contents" }}>
                {SIDE_KEYS.map((side) => (
                  <div key={side} style={{ display: "flex", gap: "var(--tasty-space-lg)", alignItems: "center" }}>
                    {["rest", "hover", "press"].map((state) => <BarReopenButton key={state} side={side} placed={false} state={state} />)}
                  </div>
                ))}
              </div>
            </Bed>
          </View>
          {SIDE_KEYS.map((side) => (
            <View key={side} name={`tooltip-${side}`} label={`tooltip — ${side} edge, opens into the window`}>
              <Bed style={{ padding: "var(--tasty-size-40) var(--tasty-size-120)" }}>
                <div inert="" style={{ pointerEvents: "none", display: "contents" }}>
                  <Tooltip open placement={TIP[side]} content={BAR_REOPEN_LABEL[labelKey(side)].en}>
                    <BarReopenButton side={side} placed={false} title={undefined} />
                  </Tooltip>
                </div>
              </Bed>
            </View>
          ))}
          {Object.keys(BAR_REOPEN_LABEL.sidebar).map((lang) => (
            <View key={lang} name={`label-${lang}`} label={`label — ${lang}: sidebar, top bar, bottom bar`}>
              <Bed style={{ flexDirection: "column", gap: "var(--tasty-size-40)", padding: "var(--tasty-size-40) var(--tasty-size-120) var(--tasty-space-lg)" }}>
                <div inert="" style={{ pointerEvents: "none", display: "contents" }}>
                  {["sidebar", "top", "bottom"].map((key) => (
                    <span key={key} lang={lang}>
                      <Tooltip open placement="top" content={BAR_REOPEN_LABEL[key][lang]}>
                        <BarReopenButton side={key === "sidebar" ? "left" : key} placed={false} lang={lang} title={undefined} />
                      </Tooltip>
                    </span>
                  ))}
                </div>
              </Bed>
            </View>
          ))}
        </Views>
        <Meta
          specs={[
            ["Along the edge", <><code>--tasty-bar-reopen-length</code></>],
            ["Out of the edge", <><code>--tasty-bar-reopen-depth</code></>],
            ["Glyph", <><code>--tasty-bar-reopen-icon-size</code></>],
            ["Corners off the edge", <><code>--tasty-bar-reopen-radius</code></>],
            ["Border", <>1px on the three sides off the edge, none on the edge side</>],
            ["Glyph by edge", <>left <code>chevronRight</code> · right <code>chevronLeft</code> · top <code>chevronDown</code> · bottom <code>chevronUp</code>: one chevron that points into the window</>],
            ["Shadow", <>none: the tab stays while the bar is collapsed and reads as part of the window edge</>],
            ["Scale", <>its measures follow the UI scale, as the bar's own controls do</>],
          ]}
          tokens={[
            { tok: "--tasty-bar-reopen-bg", use: "fill, the raised ground", color: "var(--tasty-bar-reopen-bg)" },
            { tok: "--tasty-bar-reopen-bg-hover", use: "hover wash over the fill" },
            { tok: "--tasty-bar-reopen-bg-press", use: "press wash over the fill" },
            { tok: "--tasty-bar-reopen-border", use: "the three sides off the edge", color: "var(--tasty-bar-reopen-border)" },
            { tok: "--tasty-bar-reopen-fg", use: "glyph, in every state", color: "var(--tasty-bar-reopen-fg)" },
          ]} />
        <Do>Keep the tab the only thing a collapsed bar leaves. Counts and state stay with the bar and come back when it opens.</Do>
        <Dont>Do not draw a collapsed bar as a narrow rail of icons, and do not put a badge or dot on the tab.</Dont>
      </Spec>

      <Spec id="bar-reopen-button-place-along-the-edge" title="Bar reopen button — its place along the edge"
        when={<>A sidebar's tab keeps <b>the height of the collapse button it answers</b>, read at the moment the bar collapses, so the pointer finds it on the line it left. That height is held <code>bar-reopen-edge-inset</code> inside both ends of the work area's edge. A sidebar with no collapse button in it, collapsed by its shortcut, leaves the tab at the <b>top end</b> of its edge. The top bar's tab sits at the <b>right end</b> of the work area's top edge and the bottom bar's at the <b>left end</b> of its bottom edge, each <code>bar-reopen-corner-inset</code> from that end. The tab belongs to the work area's edge, not to the window's: when the collapsed bar held a corner and the next bar grows into it, the edge moves and the tab moves with it, so <b>a tab never lies over a bar</b>. Two collapsed bars at one corner keep their tabs apart by the corner inset. One rule for every window size, bar set and UI scale.</>}>
        <Stage variant="solo center" style={stage}>
          <Frame label="open — the collapse button stands in the sidebar's head" bars={{ left: "head" }} />
          <Frame label="collapsed — the tab at that height" tabs={<BarReopenButton side="left" at={HEAD} />} />
          <Frame label="no collapse button in the bar, collapsed by the shortcut — the top end" tabs={<BarReopenButton side="left" />} />
          <Frame label="the sidebar holds the top left corner beside the top bar" bars={{ left: "head", top: true }} corners="sides" />
          <Frame label="collapsed — the top bar grows into the corner, and the tab moves down with the work area's edge" bars={{ top: true }}
            tabs={<BarReopenButton side="left" at={HEAD_UNDER_BAND} />} />
          <Frame label="collapse button at the sidebar's foot, the bottom bar in the corner — held inside the edge's lower end" bars={{ bottom: true }}
            tabs={<BarReopenButton side="left" at={FOOT} />} />
          <Frame label="right sidebar and top bar collapsed — the corner inset keeps the two tabs apart"
            tabs={<><BarReopenButton side="right" /><BarReopenButton side="top" /></>} />
          <Frame label="left sidebar (button at its foot) and bottom bar collapsed"
            tabs={<><BarReopenButton side="left" at={FOOT} /><BarReopenButton side="bottom" /></>} />
          <Frame label="all four collapsed"
            tabs={<><BarReopenButton side="left" at={HEAD} /><BarReopenButton side="right" at={HEAD} /><BarReopenButton side="top" /><BarReopenButton side="bottom" /></>} />
          <Frame label="the tabs overflow, right sidebar and top bar collapsed — both tabs over the strip's empty right slot, clear of the right arrow"
            overflow="start" tabs={<><BarReopenButton side="right" at={HEAD} /><BarReopenButton side="top" /></>} />
          <Frame label="the same, scrolled to the end — the + beside the right arrow, clear of both tabs"
            overflow="end" tabs={<><BarReopenButton side="right" at={HEAD} /><BarReopenButton side="top" /></>} />
          <Frame label="the tabs overflow, left sidebar collapsed — the tab over the left arrow cell's lower part"
            overflow="end" tabs={<BarReopenButton side="left" at={HEAD} />} />
          <Frame label="bottom bar collapsed, the kit status bar — the first cell shown (here the branch) starts after the tab (its end and space-xs), so it shows whole"
            status aside tabs={<BarReopenButton side="bottom" />} />
          <Frame label="bottom bar open — the kit status bar, its first cell at its own place"
            status bars={{ bottom: true }} />
        </Stage>
        <Meta
          specs={[
            ["Sidebar tab, held inside the edge's ends", <><code>--tasty-bar-reopen-edge-inset</code></>],
            ["Top bar tab from the right end, bottom bar tab from the left end", <><code>--tasty-bar-reopen-corner-inset</code></>],
            ["Sidebar tab along the edge", <>the collapse button's top, from the work area's top, held between the two insets; the top inset when the bar has no collapse button</>],
            ["Layer", <>above the tab strips, surfaces and status bar; under menus, toasts, banners, the search bar, windows and scrims</>],
            ["Bottom bar tab and the status bar", <>while the tab stands, the first cell the status bar shows (the branch; the remote cell on a remote mirror; outside a repo, the next cell) starts at the tab's end (<code>--tasty-bar-reopen-corner-inset</code> + <code>--tasty-bar-reopen-length</code>, inside the UI zoom) + <code>--tasty-space-xs</code>, the kit StatusBar's leadInset; back at its own place when the bottom bar opens</>],
            ["Over the rightmost tab strip", <>the top bar's tab, and the right sidebar's when it stands at the strip's height, lie in the strip's empty right slot (<code>--tasty-tab-strip-action-slot</code>), whether the tabs overflow or not</>],
          ]} />
        <Note>The tab covers what the work area draws under it. A sidebar's tab meets the tab strip only when it stands at the strip's height, as it does when the collapse button is in the sidebar's head (the default); held lower on the edge, as with the button at the sidebar's foot, it lies over the terminal or the status bar and clear of the strip. At the strip's height the left sidebar's tab lies over the first 16px of the leftmost pane's tab strip, or over the lower part of the left scroll arrow cell (x 0 to 16) when the tabs overflow, and the right sidebar's tab over the last 16px of the rightmost pane's tab strip. The top bar's tab lies 20px to 44px from the right end of the tab strip. The bottom bar's tab stands at the status bar's left end, over the first cell the status bar shows (the branch; the remote cell on a remote mirror; outside a repo, the next cell); while it is there that cell starts after it (the tab's end and space-xs), so it shows whole. The right sidebar's tab at the strip's height and the top bar's tab both fall inside the strip's empty right slot (66px), and the slot stays at the strip's right end when the tabs overflow, with the right scroll arrow and the <code>+</code> to its left (see the pane tab strip). So, whether the tabs overflow or not, those two tabs cover only that empty slot and never an arrow, the <code>+</code> or a tab. Apart from the status bar's first cell, nothing in the work area moves aside for a tab.</Note>
      </Spec>
    </Section>
  );
}

export { BarReopenSection, WorkAreaTabStrip };
