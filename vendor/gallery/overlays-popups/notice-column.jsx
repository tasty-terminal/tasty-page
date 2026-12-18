import React from "react";
import * as DS from "../../components/index.js";
import { NoticeColumn as Kit_NoticeColumn, RestoreNotice as Kit_RestoreNotice } from "../../ui_kits/terminal/overlays/restore_notice.jsx";
import { Spec, Stage, Meta, Note } from "../parts/specimen.jsx";
import { SearchBarG } from "../parts/overlay-frames.jsx";

// Tasty Gallery — Overlays · Popups › Notice column: restore-failure / save-halt non-focus notice +
// response-wait chip placement (2026-10-19). Kit: ui_kits/terminal/overlays/restore_notice.jsx.



const { Icon, NotificationItem, NotificationBadgeGroup, Tab } = DS;
const PendingIndicator = DS.PendingIndicator || (() => null); // until the bundle recompiles
const K = () => ({ NoticeColumn: Kit_NoticeColumn, RestoreNotice: Kit_RestoreNotice });

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const cap = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };
const mono = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-muted)" };
const LINES = ["~ $ ls", "Cargo.toml  crates  docs  src", "~ $ cargo build", "   Compiling tasty v0.9.4", "~ $ ▌"];
// drawn just inside the work column, on its tab strip and terminal: outside it, the mark would cross the sidebar's active row.
// Its own box sits above the terminal (which is positioned and would cover it) and under the notice column, and takes no input.
const ANNOT = { position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none",
  outline: "var(--tasty-border-width) dashed var(--tasty-specimen-annotation-border)", outlineOffset: "calc(-1 * var(--tasty-border-width))" };

// A terminal draws its cursor only while its bed paints focused (RULES.md section 4, Terminal cursor), so an unfocused
// one drops the trailing cursor cell and keeps the prompt.
function Term({ lines = LINES, search, focused = true }) {
  const shown = focused ? lines : lines.map((l) => (typeof l === "string" ? l.replace(/▌$/, "") : l));
  return (
    <div style={{ position: "relative", flex: 1, minWidth: 0, padding: "var(--tasty-space-sm)", background: focused ? "var(--tasty-surface-terminal-focused-bg, var(--tasty-bg-panel))" : "var(--tasty-surface-terminal-unfocused-bg)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-term-sm)", lineHeight: 1.5, color: focused ? "var(--tasty-surface-terminal-focused-fg)" : "var(--tasty-surface-terminal-unfocused-fg)", overflow: "hidden" }}>
      {shown.map((l, i) => <div data-terminal-content="" key={i} style={{ whiteSpace: "nowrap" }}>{l}</div>)}
      {/* the common search bar, open in this pane and holding key focus while the user types in it: popup-border-focused
          and the field's focus edge (the app focuses the field when the bar takes the keys, search_bar.rs). A picture, inert. */}
      {search && <SearchBarG value="health" count="1/1" focused />}
    </div>
  );
}
// One pane holds key focus in a frame (Win's focus, the pane index, 0 by default), and that one value picks its strip
// and its terminal bed, as the app does (tab_bar/view.rs is_focused; RULES.md section 4, Key focus): the focused pane's
// strip is surface-raised over a focused bed, the other strip bg-sidebar over an unfocused bed. The notice takes no
// keys, so it changes neither. The strip's tabs are the Tab component on the ground this strip paints, so the fill, ink
// and active mark follow tabLook as everywhere else (an active tab keeps the strip's fill and draws the tab-indicator bar). The strip is one tab
// tall with no line under it, as the app's (tab_bar/view.rs), so the 24px Tab fills it and the column's top offset of
// one tab height starts right below it. As the app's strip, each tab keeps its full width and the strip clips it at the
// pane's edge (tab_bar/view.rs clips the tabs to the strip's viewport), so a narrow pane cuts the tab, not the pane.
// The strip is a picture: inert, so its close buttons take neither the pointer nor focus.
function Strip({ tabs = ["main"], focused = true }) {
  return (
    <div inert="" style={{ flex: "none", pointerEvents: "none", minWidth: 0, height: "var(--tasty-tab-height)", display: "flex", overflow: "hidden", background: focused ? "var(--tasty-surface-raised)" : "var(--tasty-bg-sidebar)" }}>
      {tabs.map((t, i) => <Tab key={t} label={t} icon={<Icon name="terminal" />} active={i === 0} ground={focused ? "raised" : "mantle"} style={{ flex: "none" }} />)}
    </div>
  );
}
function Banner({ text }) {
  return (
    <div style={{ position: "absolute", top: "calc(var(--tasty-tab-height) + var(--tasty-banner-margin))", left: "var(--tasty-banner-margin)", right: "var(--tasty-banner-margin)", height: "var(--tasty-size-32)", zIndex: 31, display: "flex", alignItems: "center", gap: "var(--tasty-banner-gap)", padding: "0 var(--tasty-banner-padding-x)", background: "var(--tasty-banner-bg)", border: "var(--tasty-border-width) solid var(--tasty-banner-border)", borderRadius: "var(--tasty-banner-radius)", boxShadow: "var(--tasty-banner-shadow)", fontSize: "var(--tasty-banner-title-font-size)", color: "var(--tasty-banner-fg)" }}>
      <span style={{ display: "inline-flex", color: "var(--tasty-accent-warning-glyph)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-sm)" /></span>{text}
    </div>
  );
}
// The split's right pane runs a log tail. With the search bar open, its one match is the newest line, below the notice
// column: the bar and the notice cover the lines above it, and the match stays whole in view (the frame is tall enough).
const MATCH = <mark style={{ background: "var(--tasty-search-match-active-bg)", color: "var(--tasty-search-match-active-unfocused-fg)" }}>health</mark>;
const TAIL = ["$ tail -f app.log", "INFO listening on :8080", ...Array.from({ length: 15 }, (_, i) => `INFO GET /api/items/${i + 1} 200`)];
// Window: LNB strip (summary dot) · work area with panes. The notice column is relative to the WORK AREA.
// search: the top-right pane's search bar is open and holds key focus (the user is typing in it), so that pane's
// terminal paints unfocused like every surface (RULES.md "One focus") and draws the one match in the active-match pair
// for an unfocused terminal, as the search bar frames do. The pane stays the focused pane, so its strip is unchanged.
// fixed: the window keeps its width on a narrow page (the caller puts it in a box that scrolls sideways), for a frame
// whose content needs the room, as the split with the search bar open does.
function Win({ w = 640, h = 300, split, search, banner, notifErr, children, annotate, focus = 0, colTop = "var(--tasty-tab-height)", fixed = false }) {
  const NoticeColumn = K().NoticeColumn || (({ children }) => <div>{children}</div>);
  return (
    <div style={{ width: w, ...(fixed ? { flex: "none" } : { maxWidth: "100%" }), height: h, display: "flex", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", background: "var(--tasty-bg-app)" }}>
      <div style={{ width: 120, flex: "none", display: "flex", flexDirection: "column", background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <div style={{ padding: "var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-primary)", background: "var(--tasty-surface-active)" }}>Default</div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-sm)", borderTop: "var(--tasty-border-width) solid var(--tasty-separator)", fontSize: "var(--tasty-font-size-caption)", color: notifErr ? "var(--tasty-text-secondary)" : "var(--tasty-text-muted)" }}>
          <Icon name="bell" size="var(--tasty-icon-size-sm)" />{notifErr && NotificationBadgeGroup ? <NotificationBadgeGroup error={1} /> : null}
        </div>
      </div>
      <div style={{ position: "relative", flex: 1, minWidth: 0, display: "flex" }}>
        <div style={{ position: "relative", flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}><Strip tabs={["main"]} focused={focus === 0} /><Term focused={focus === 0} />{annotate && <div aria-hidden="true" style={ANNOT} />}</div>
        {split && <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", borderLeft: "var(--tasty-border-width) solid var(--tasty-separator)" }}><Strip tabs={["logs"]} focused={focus === 1} /><Term lines={search ? [...TAIL, <>INFO GET /{MATCH} 200</>] : ["$ tail -f app.log", "INFO listening on :8080", "INFO GET /health 200"]} search={search} focused={focus === 1 && !search} /></div>}
        {banner && <Banner text={banner} />}
        {children && <NoticeColumn topOffset={colTop}>{children}</NoticeColumn>}
      </div>
    </div>
  );
}
const Themed = ({ attr, children }) => (
  <div data-theme={attr || undefined} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", minWidth: 0 }}>{children}</div>
);
const RN = (p) => { const R = K().RestoreNotice; return R ? <R {...p} /> : null; };
const LONG = "/home/me/.local/share/com.example.tasty/profiles/work-laptop-2026/session/layout.journal";

function GalleryNoticeColumn() {
  return (
    <>
      <Spec id="restore-notice" title="Restore failure — non-focus notice, top right"
        when={<>When the saved layout <b>cannot be read at all</b> at boot, Tasty does not stop: it opens one <b>default workspace</b> in its initial state and shows a small notice in the window's <b>top-right notice column</b>. No scrim, no centred modal, no focus move: the terminal keeps the keyboard, and keys, selection and scroll outside the notice behave as if it were not there. The notice is the shared popup frame (PopupTitleBar with ×, popup shadow): cause line with an error glyph, the <b>saved-layout path</b> (selectable, wraps anywhere, copy button), what happened and that the original is untouched, then <b>Continue</b>. <b>×</b> and <b>Continue</b> are the same action. The same error is recorded in <b>Notifications</b>, so dismissing loses nothing. Not for: a home locked by another instance, the first shell failing to start, an explicit webhook port failure.</>}>
        <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
          {THEMES.map(([label, attr]) => (
            <Themed key={label} attr={attr}>
              <span className="g-cap" style={cap}>{label} · one flow</span>
              <span style={mono}>1 · boot, store unreadable → default workspace opens (nothing restored)</span>
              <Win />
              <span style={mono}>2 · notice shown — terminal keeps focus (dashed = input passes through)</span>
              <Win annotate notifErr><RN cause="denied" /></Win>
              <span style={mono}>3 · Continue / × → notice gone · terminal unchanged · error stays in Notifications</span>
              <Win notifErr />
            </Themed>
          ))}
        </Stage>
        <Meta
          specs={[["place", "notice column · work-area top-right, under the top-right pane's tab strip · inset 8 · width 360 (max = work area − 16)"], ["frame", "PopupTitleBar (28 · title centred · ×) · bg-panel · 1px border-frame · radius 4 · shadow-popover · no scrim"], ["body", "pad 12 · gap 8 · glyph alertCircle 16 notify-error + cause 13 text-primary · label 10 caps · path box · explanation term-sm text-secondary · Continue (secondary sm) right"], ["path", "mono 12 · bg-sidebar box, 1px border-default · selectable · overflow-wrap anywhere · copy IconButton sm"], ["focus", "never on appear · Enter / Esc NOT captured · role=status aria-live=polite"], ["explicit controls", "after a click inside: × / copy / Continue are normal buttons · Esc inside = Continue → focus back to the surface"], ["dismiss", "= continue in the initial state · never quits · never deletes / moves / overwrites the saved layout"], ["not shown", "internal method / class names · retry / reset / recovery buttons · any promise that changes are saved"]]}
          tokens={[{ tok: "--tasty-restore-notice-width", use: "→ notice-column-width → size-360" }, { tok: "--tasty-restore-notice-glyph", use: "→ notify-error → accent-danger", color: "var(--tasty-restore-notice-glyph)" }, { tok: "--tasty-restore-notice-padding", use: "→ space-md 12" }, { tok: "--tasty-restore-notice-gap", use: "→ space-sm 8" }, { tok: "--tasty-restore-notice-body-fg", use: "→ text-secondary", color: "var(--tasty-restore-notice-body-fg)" }, { tok: "--tasty-restore-notice-label-fg", use: "→ text-muted", color: "var(--tasty-restore-notice-label-fg)" }, { tok: "--tasty-restore-notice-path-bg", use: "→ bg-sidebar", color: "var(--tasty-restore-notice-path-bg)" }, { tok: "--tasty-restore-notice-path-border", use: "→ border-default", color: "var(--tasty-restore-notice-path-border)" }, { tok: "--tasty-restore-notice-path-fg", use: "→ text-primary", color: "var(--tasty-restore-notice-path-fg)" }]} />
        <Note><b>Contrast</b> (on bg-panel): cause text-primary Mocha ≈ 11:1 · Latte ≈ 7.1:1 · explanation text-secondary Mocha ≈ 8:1 · Latte n1000 ≈ 5.9:1 · label text-muted Mocha ≈ 5.4:1 · Latte n900 ≈ 4.6:1 · path text-primary on bg-sidebar Mocha ≈ 11.6:1 · Latte ≈ 6.5:1 · glyph accent-danger Mocha ≈ 6.5:1 · Latte ≈ 4.6:1 (≥ 3).</Note>
      </Spec>

      <Spec id="restore-notice-variants" title="Narrow · long path · split + search bar · save halt · ko / ja · the notification record"
        when={<>Narrow window: the notice takes the work area minus 8 on each side; the path wraps, the button never leaves the frame. With a <b>split</b>, the column still belongs to the window's top-right; if the top-right pane has its <b>search bar</b> open, the column starts under it (the bar is where the user is typing and keeps its place). <b>Save halt</b> (running, saving stopped) uses the same notice: current output and input go on, and it says layout changes from now on may not be restored. The <b>Notifications</b> record is an ordinary error item with the same title, cause and path.</>}>
        <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
          {THEMES.map(([label, attr]) => (
            <Themed key={label} attr={attr}>
              <span className="g-cap" style={cap}>{label}</span>
              <span style={mono}>narrow window (work area ≈ 260) · long path · corrupt</span>
              <Win w={380} h={420}><RN cause="corrupt" path={LONG} /></Win>
              <span style={mono}>split · search bar open in the top-right pane → column below it</span>
              {/* notice-split-specimen-width (760), so the top-right pane (≈ 320) holds the whole search row at the app's fixed
                  widths: field 60 + counter 40 + six 24 buttons + eight space-xs gaps + divider, about 291 with the bar's margin
                  and border. A narrow page scrolls this box sideways instead of squeezing the row. */}
              <div style={{ maxWidth: "100%", overflowX: "auto" }}>
                <Win w="var(--tasty-notice-split-specimen-width)" h={380} split search focus={1} fixed colTop="calc(var(--tasty-tab-height) + var(--tasty-space-sm) + var(--tasty-input-height) + 2 * var(--tasty-popup-content-margin) + 2 * var(--tasty-border-width))"><RN cause="denied" /></Win>
              </div>
              <span style={mono}>running · save halt variant</span>
              <Win w={640} h={330} split><RN variant="halt" cause="write" /></Win>
            </Themed>
          ))}
          <Themed attr="mocha">
            <span className="g-cap" style={cap}>Mocha · ko / ja length</span>
            <RN lang="ko" cause="corrupt" path={LONG} />
            <RN lang="ja" variant="halt" cause="write" />
            <span className="g-cap" style={cap}>Notifications › the error record (existing NotificationItem)</span>
            <div style={{ width: "var(--tasty-notifications-popup-width)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
              {NotificationItem && <NotificationItem level="error" title="Couldn't restore your last session" body={"Tasty doesn't have permission to read the saved layout.\n" + LONG} sourceKind="host" time="1m" unread expanded />}
            </div>
          </Themed>
        </Stage>
        <Meta specs={[["narrow", "width = work area − 2 × 8 · path wraps · Continue stays inside"], ["split", "column = window top-right, not the focused pane"], ["search bar", "column top = tab strip + 8 + search bar + 8"], ["halt", "same frame · cause write · says output/input continue · no save promise"], ["record", "NotificationItem error · title + cause + path in body · source Tasty"], ["i18n", "notice.restore_failed_title / _body · notice.save_halted_title / _body · notice.cause_read_denied / _corrupt / _write_failed · notice.saved_layout_label · notice.copy_path · notice.continue"]]} />
      </Spec>

      <Spec id="notice-column" title="Notice column — what sits where, top right"
        when={<>One column, the window's work-area top-right, inset 8. Order top → bottom: <b>restore / save-halt notice</b>, then the <b>response-wait chip</b> (PendingIndicator), 8 apart, right-aligned. The column starts <b>below a window-scope banner</b> (resize failure, reconnect) and <b>below an open search bar</b> in the top-right pane; neither is moved by it. Pane- and surface-scope banners stay inside their own scope and do not move the column. While a <b>reconnect</b> banner is up the chip is gone (the request ended in the disconnect path). The chip never becomes a scrim or a full-width bar.</>}>
        <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
          {THEMES.map(([label, attr]) => (
            <Themed key={label} attr={attr}>
              <span className="g-cap" style={cap}>{label}</span>
              <span style={mono}>notice + waiting chip</span>
              <Win w={640} h={360} notifErr><RN cause="denied" /><PendingIndicator count={1} elapsed={12} tooltip="Close tab · 12s" /></Win>
              <span style={mono}>window banner (resize failed) → column under it · 3 pending, oldest 1m 04s</span>
              <Win w={640} h={200} banner="Couldn't resize the remote terminal." colTop="calc(var(--tasty-tab-height) + var(--tasty-size-32) + var(--tasty-banner-margin))"><PendingIndicator count={3} elapsed={64} tooltip={"Move tab · 1m 04s\nClose tab · 20s\nRestore closed tab · 3s"} /></Win>
              <span style={mono}>narrow → compact chip (spinner + time)</span>
              <Win w={300} h={140}><PendingIndicator count={2} elapsed={9} compact /></Win>
            </Themed>
          ))}
        </Stage>
        <Meta specs={[["column", "work area top-right · inset 8 · width 360 · gap 8 · items right-aligned"], ["order", "restore / halt notice › PendingIndicator"], ["moves below", "window-scope banner · top-right pane's open search bar"], ["never covers", "the tab strip: the column starts under the top-right pane's tab strip (tab-height + 8), so close / scroll arrows stay reachable"], ["input", "column itself pointer-events none; only the restore / halt notice box takes the pointer · the response-wait chip (any wait, clipboard copy included) is not a keyboard or pointer target: clicks, drags and the wheel over it reach the terminal underneath; hover only shows its detail lines"]]}
          tokens={[{ tok: "--tasty-notice-column-inset", use: "→ space-sm 8" }, { tok: "--tasty-notice-column-gap", use: "→ space-sm 8" }, { tok: "--tasty-notice-column-width", use: "→ size-360" }]} />
      </Spec>
    </>
  );
}

export { GalleryNoticeColumn };
