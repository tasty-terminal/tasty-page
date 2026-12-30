import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Tag } from "../../../components/core/Tag.jsx";
import { Table } from "../../../components/data/Table.jsx";
import { CenterState } from "../../../components/feedback/CenterState.jsx";
import { StatusDot } from "../../../components/feedback/StatusDot.jsx";
import { Checkbox } from "../../../components/forms/Checkbox.jsx";
import { Input } from "../../../components/forms/Input.jsx";
import { ic, Icon } from "../chrome.jsx";
import { Scrim, Spinner, endChildEscape } from "./shared.jsx";
import { pst } from "./port_scanner_copy.js";

// 2026-10-06 — table metrics: header AND body rows = --tasty-table-cell-height (28, on-scale); header pad-x =
// --tasty-table-cell-padding-x (12); body scroll min height = one row (table-cell-height). No port-scanner-only sizes.
// Tasty UI kit — Ports popup (Tools › Ports…). Copy: port_scanner_copy.js.
// Mirrors tasty-terminal/tasty → src/adapters/ui/popup/port_scanner.rs
//   Popup: id "port_scanner", headless, close_on_outside_click.
//   Size = 660×520 (DESIGN CANONICAL — the 7-col table needs the width). The height is fixed, not a maximum, so the
//   window keeps its size on every tab and in every state.
//
// THREE TABS (2026-12-30), under the header: Favorites, the ports running in Tasty, all ports. The popup opens on
// Favorites every time. The tab is the scope: there is no "Show all" checkbox. The bar is the remote connections
// popup's (remote_tool.jsx TabBtn). An unselected tab under the pointer changes its ink only, with no fill, so the bar
// stays plain mantle.
//
// FAVORITES TAB:
//   A favorite is one of two kinds. { kind: "addr", addr, port, label } comes from a star in a table and is judged on its
//   own address. { kind: "port", port } is typed in by number and is open when any local address, IPv4 or IPv6, listens on
//   that number. Neither holds a PID, which changes on every restart. A closed favorite stays in the list.
//   State: open, closed, checking, failed. A failed query is not "closed": nothing is known about the port. Every state
//   has a word beside its mark, so color is never the only sign.
//   The number field takes whole numbers from 1 to 65535. A wrong value stays in the field to be corrected. A number that
//   is already there changes nothing and says so.
//   Delete is immediate, with no confirm step, as turning a star off is.
// 2026-10-08 — Process floor (--tasty-port-process-col-min-width) via Table minWidth; fixed widths are floors.
//        Column budget > 660, so the table body scrolls horizontally at the default size (accepted).



// ── The scan (mock) ──────────────────────────────────────────────────
// ws/tab name the Tasty workspace + tab that opened the port; null = an
// external/system process (shown only in the All ports tab, dashed in-table).
const PORTS = [
  { port: 22,    proto: "tcp",  addr: "0.0.0.0",   proc: "sshd",         pid: 712,   state: "LISTEN",     ws: null,        tab: null },
  { port: 3000,  proto: "tcp",  addr: "127.0.0.1", proc: "node",         pid: 48213, state: "LISTEN",     ws: "Project A", tab: "server" },
  { port: 5173,  proto: "tcp",  addr: "127.0.0.1", proc: "vite",         pid: 48990, state: "LISTEN",     ws: "Project A", tab: "dev" },
  { port: 5432,  proto: "tcp",  addr: "127.0.0.1", proc: "postgres",     pid: 1192,  state: "LISTEN",     ws: null,        tab: null },
  { port: 6379,  proto: "tcp",  addr: "127.0.0.1", proc: "redis-server", pid: 1456,  state: "LISTEN",     ws: null,        tab: null },
  { port: 8080,  proto: "tcp",  addr: "0.0.0.0",   proc: "tasty-agent",  pid: 50321, state: "LISTEN",     ws: "Project B", tab: "agent" },
  { port: 8443,  proto: "tcp6", addr: "::",        proc: "tasty-agent",  pid: 50321, state: "LISTEN",     ws: "Project B", tab: "agent" },
  { port: 9229,  proto: "tcp",  addr: "127.0.0.1", proc: "node",         pid: 48213, state: "CLOSE_WAIT", ws: "Project A", tab: "server" },
  { port: 11434, proto: "tcp",  addr: "127.0.0.1", proc: "ollama",       pid: 3920,  state: "LISTEN",     ws: null,        tab: null },
  { port: 50051, proto: "tcp",  addr: "127.0.0.1", proc: "tasty-host",   pid: 50019, state: "LISTEN",     ws: null,        tab: null },
];

const NO_PORTS = [];

// A favorite's identity: the address and the port, or the port alone. The two kinds never share a key.
const favKey = (f) => (f.kind === "port" ? String(f.port) : `${f.addr}:${f.port}`);
const byNumber = (port) => ({ kind: "port", port });
const byAddress = (addr, port, label) => ({ kind: "addr", addr, port, label });

// Demo sets. The default mixes both kinds and both answers: a Tasty-owned port, a system-owned one, and two that are not running.
const FAVS_DEFAULT = [byAddress("127.0.0.1", 5173, "vite"), byNumber(3000), byAddress("0.0.0.0", 8080, "tasty-agent"),
  byAddress("127.0.0.1", 5432, "postgres"), byNumber(4000), byAddress("127.0.0.1", 9999, "python3")];
// More than the list shows at once.
const FAVS_MANY = [...FAVS_DEFAULT, byNumber(8443), byAddress("127.0.0.1", 6379, "redis-server"), byAddress("127.0.0.1", 11434, "ollama"),
  byAddress("::", 8443, "tasty-agent"), ...[8000, 8081, 9000, 9090, 50051].map(byNumber)];
// Every state on both kinds, for a gallery frame. `state` holds a row in one state whatever the scan says.
const FAVS_STATES = [
  { ...byNumber(3000), state: "open" }, { ...byAddress("127.0.0.1", 5173, "vite"), state: "open" },
  { ...byNumber(4000), state: "closed" }, { ...byAddress("127.0.0.1", 9999, "python3"), state: "closed" },
  { ...byNumber(8000), state: "checking" }, { ...byAddress("127.0.0.1", 5432, "postgres"), state: "checking" },
  { ...byNumber(9000), state: "failed" }, { ...byAddress("2001:db8:85a3::8a2e:370:7334", 8443, "a long process name that takes more room than the row has left for it"), state: "failed" },
];

// The port number a draft holds, or null when it is not a whole number from 1 to 65535.
function parsePort(draft) {
  const text = draft.trim();
  const n = /^[0-9]+$/.test(text) ? Number(text) : 0;
  return n >= 1 && n <= 65535 ? n : null;
}

const Dash = () => <span style={{ color: "var(--tasty-text-muted)" }}>—</span>;

// ── Star toggle — 22×22, gold when registered, muted outline when not ──
// Registers or unregisters the row's address and port. No confirm step: click =
// immediate. Hover/active are the derived overlay tokens only.
function PortStar({ on, onToggle, label }) {
  const [hot, setHot] = React.useState(false);
  return (
    <button type="button" aria-label={label} aria-pressed={on} title={label}
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
      onMouseEnter={() => setHot(true)} onMouseLeave={() => setHot(false)}
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none",
        width: "var(--tasty-control-height-tree)", height: "var(--tasty-control-height-tree)", padding: 0,
        border: "var(--tasty-border-width) solid transparent", borderRadius: "var(--tasty-radius-sm)", cursor: "pointer",
        background: hot ? "var(--tasty-overlay-hover)" : "transparent",
        color: on ? "var(--tasty-port-star-on)" : "var(--tasty-port-star-off)",
        transition: "background var(--tasty-motion-ui-fast) var(--tasty-ease-ui), color var(--tasty-motion-ui-fast) var(--tasty-ease-ui)" }}>
      <Icon name={on ? "starFill" : "star"} size="var(--tasty-icon-size-sm)" />
    </button>
  );
}

// ── Tab bar ──────────────────────────────────────────────────────────
// Each tab is a keyboard stop, pressed with Space or Enter. In a window too narrow for the three names each ends in an
// ellipsis. The focus ring sits inside the tab, clear of its underline, as on the remote connections tabs.
const PORTS_TABS = ["favorites", "tasty", "all"];
function PortsTabs({ tab, onTab, hoverTab, lang }) {
  const [hot, setHot] = React.useState(null);
  const over = hoverTab || hot;
  return (
    <div role="group" aria-label={pst("tabs_label", lang)} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-ports-tab-gap)", padding: "0 var(--tasty-space-sm)", flex: "none",
      borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
      {PORTS_TABS.map((id) => {
        const on = tab === id;
        return (
          <button key={id} type="button" data-ports-tab={id} aria-pressed={on} onClick={() => onTab(id)}
            onMouseEnter={() => setHot(id)} onMouseLeave={() => setHot(null)}
            style={{ flex: "0 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", border: 0, background: "transparent", cursor: "pointer",
              height: "var(--tasty-ports-tab-height)", padding: "0 var(--tasty-space-md)", fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-body)",
              color: on ? "var(--tasty-text-primary)" : over === id ? "var(--tasty-text-secondary)" : "var(--tasty-text-muted)",
              fontWeight: on ? "var(--tasty-font-weight-semibold)" : "var(--tasty-font-weight-normal)",
              borderBottom: `var(--tasty-tab-indicator-width) solid ${on ? "var(--tasty-accent-primary)" : "transparent"}`,
              outlineOffset: "calc(-2 * var(--tasty-focus-ring-width) + -1 * var(--tasty-focus-ring-offset))", borderRadius: "var(--tasty-radius-none)" }}>
            {pst(`tab_${id}`, lang)}
          </button>
        );
      })}
    </div>
  );
}

// ── Favorites tab ────────────────────────────────────────────────────
// Judged against the FULL system scan, never the Tasty scope: a favorite opened outside Tasty still reads open.
function favHit(fav, ports) {
  return ports.find((p) => p.port === fav.port && p.state === "LISTEN" && (fav.kind === "port" || p.addr === fav.addr)) || null;
}
function favState(fav, ports, phase) {
  if (fav.state) return fav.state;
  if (phase === "loading") return "checking";
  if (phase === "failed") return "failed";
  return favHit(fav, ports) ? "open" : "closed";
}
function FavState({ state, lang }) {
  const word = pst(`state_${state}`, lang);
  if (state === "checking") {
    return (
      <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>
        <Spinner size="var(--tasty-icon-size-sm)" label={null} />{word}
      </span>
    );
  }
  return <StatusDot status={{ open: "running", closed: "idle", failed: "error" }[state]} pulse={state === "open"} label={word} />;
}

const ELLIPSIS = { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
// The address and the label start from the same width and only the label grows. In a narrow window the two shrink together and
// end in an ellipsis, so both stay in view with the port, the state and the delete button, without a sideways scroll.
function FavoriteRow({ fav, ports, phase, onRemove, lang }) {
  const key = favKey(fav);
  const state = favState(fav, ports, phase);
  const hit = fav.kind === "addr" && state === "open" ? favHit(fav, ports) : null;
  // The label saved with the address, then what the scan knows of the process now.
  const detail = [fav.label, hit && hit.proc !== fav.label && hit.proc, hit && hit.pid, hit && hit.ws].filter(Boolean).join(" · ");
  const remove = pst("remove_favorite", lang, key);
  return (
    <div role="listitem" data-favorite={key} data-favorite-state={state} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-md)", boxSizing: "border-box",
      height: "var(--tasty-port-favorites-list-row-height)", padding: "0 var(--tasty-ports-pad-x)", fontSize: "var(--tasty-font-size-caption)",
      borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
      <span style={{ flex: "none", width: "var(--tasty-port-port-col-width)", fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-primary)" }}>{fav.port}</span>
      {fav.kind === "port"
        ? <span style={{ ...ELLIPSIS, flex: "0 1 var(--tasty-port-addr-col-min-width)", minWidth: 0, color: "var(--tasty-text-muted)" }}>{pst("any_address", lang)}</span>
        : <span title={fav.addr} style={{ ...ELLIPSIS, flex: "0 1 var(--tasty-port-addr-col-min-width)", minWidth: 0, fontFamily: "var(--tasty-font-mono)", color: "var(--tasty-text-secondary)" }}>{fav.addr}</span>}
      <span title={detail || undefined} style={{ ...ELLIPSIS, flex: "1 1 var(--tasty-port-addr-col-min-width)", minWidth: 0, color: "var(--tasty-text-muted)" }}>{detail}</span>
      <span style={{ flex: "none", display: "inline-flex", whiteSpace: "nowrap", minWidth: "var(--tasty-port-favorites-state-min-width)" }}><FavState state={state} lang={lang} /></span>
      <IconButton size="sm" aria-label={remove} title={remove} onClick={onRemove} style={{ flex: "none" }}><Icon name="trash" /></IconButton>
    </div>
  );
}

// The number field and its button, one line that is always there, then the list or the empty message.
function FavoritesTab({ favs, ports, phase, onAdd, onRemove, initialDraft, initialNote, lang }) {
  const [draft, setDraft] = React.useState(initialDraft);
  const [duplicate, setDuplicate] = React.useState(initialNote === "duplicate");
  const noteId = React.useId();
  const field = React.useRef(null);
  const list = React.useRef(null);
  const focusField = () => field.current?.querySelector("input")?.focus({ preventScroll: true });
  const port = parsePort(draft);
  const invalid = draft.trim() !== "" && port === null;

  const add = () => {
    if (port === null) return;
    // Adding from the button leaves it disabled or useless, so the focus goes back to the field either way.
    focusField();
    if (!onAdd(byNumber(port))) { setDuplicate(true); return; }
    setDraft("");
    setDuplicate(false);
  };
  // A new favorite goes to the end of the list, so the list scrolls there to show it.
  const count = React.useRef(favs.length);
  React.useEffect(() => {
    if (favs.length > count.current && list.current) list.current.scrollTop = list.current.scrollHeight;
    count.current = favs.length;
  }, [favs.length]);
  // Deleting a row takes its button away, so the focus goes to the next row's button, the last row's at the end, or the
  // field when no row is left.
  const removed = React.useRef(-1);
  const remove = (at) => { removed.current = at; onRemove(favKey(favs[at])); };
  React.useEffect(() => {
    const at = removed.current;
    if (at < 0) return;
    removed.current = -1;
    const buttons = list.current ? list.current.querySelectorAll("button") : [];
    if (buttons.length) buttons[Math.min(at, buttons.length - 1)].focus(); else focusField();
  }, [favs]);

  const note = invalid ? pst("add_invalid", lang) : duplicate ? pst("add_duplicate", lang, port) : pst("add_hint_range", lang);
  return (
    <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      <div style={{ flex: "none", padding: "var(--tasty-space-md) var(--tasty-ports-pad-x) var(--tasty-space-xs)", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
        <div ref={field} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
          <Input mono inputMode="numeric" autoComplete="off" invalid={invalid} aria-invalid={invalid} aria-label={pst("add_placeholder", lang)} aria-describedby={noteId}
            placeholder={pst("add_placeholder", lang)} value={draft} style={{ width: "var(--tasty-port-number-field-width)" }}
            onChange={(e) => { setDraft(e.target.value); setDuplicate(false); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); add(); } }} />
          <Button variant="secondary" disabled={port === null} onClick={add}>{pst("add_button", lang)}</Button>
        </div>
        <div id={noteId} role="status" data-ports-note={invalid ? "invalid" : duplicate ? "duplicate" : "hint"} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", height: "var(--tasty-port-favorites-note-height)",
          fontSize: "var(--tasty-font-size-caption)", color: invalid ? "var(--tasty-accent-danger-raised)" : duplicate ? "var(--tasty-text-secondary)" : "var(--tasty-text-muted)" }}>
          {invalid && <span style={{ display: "inline-flex", flex: "none" }}><Icon name="alertCircle" size="var(--tasty-icon-size-sm)" /></span>}
          <span title={note} style={{ ...ELLIPSIS, minWidth: 0 }}>{note}</span>
        </div>
      </div>
      {favs.length === 0
        ? <CenterState glyph="star" title={pst("favorites_empty_title", lang)} sub={pst("favorites_empty_sub", lang)} />
        : (
          <div ref={list} role="list" aria-label={pst("tab_favorites", lang)} className="tasty-scroll" style={{ flex: 1, minHeight: 0, overflowX: "hidden", overflowY: "auto" }}>
            {favs.map((f, i) => <FavoriteRow key={favKey(f)} fav={f} ports={ports} phase={phase} lang={lang} onRemove={() => remove(i)} />)}
          </div>
        )}
    </div>
  );
}

// ── Columns chooser — the app's draw_column_chooser (port_scanner.rs) ──
// The Columns IconButton opens a popover under it, at the button's bottom-left with no gap (egui popup_below_widget),
// so it may run past the window's right edge onto the scrim, as the app's popup area does. The kit draws it in the
// scrim, outside the window's clip, at the button's place. The title, then one checkbox per column in table order.
// Like every egui area, the popover is then kept on the screen at its drawn size (egui constrain_window_rect_to_area):
// it moves left until its right edge meets the screen's, then right until its left edge does, and the same down the
// y axis. The kit's screen is the scrim, cut at the sides to the page's viewport; the page scrolls down, so its height
// does not cut it (a gallery frame far down the page keeps the chooser under its button). It places again while open whenever the scrim,
// the window or the popover changes size, the page scrolls, or the viewport resizes, so it stays with its button.
// Port is the identity and default sort column, so it stays shown and its checkbox is disabled.
// The 180 floor is the content's, as the app sets it inside the popup frame: the box adds its margin and edge.
const PORT_COLUMNS = [["port", "Port"], ["proto", "Proto"], ["addr", "Address"], ["proc", "Process"], ["ws", "Workspace"], ["tab", "Tab"], ["state", "State"]];
function ColumnsMenu({ anchor, hidden, onToggle, onClose }) {
  const ref = React.useRef(null);
  const [pos, setPos] = React.useState(null);
  React.useLayoutEffect(() => {
    const el = ref.current, btn = anchor.current;
    if (!el || !btn || !el.offsetParent) return undefined;
    const host = el.offsetParent;
    // One axis of egui's constrain: a box larger than the screen covers it, a smaller one is moved inside it.
    const fit = (at, size, lo, hi) => {
      const spare = Math.max(0, size - (hi - lo));
      return Math.max(Math.min(at, hi + spare - size), lo - spare);
    };
    const place = () => {
      const a = btn.getBoundingClientRect(), o = host.getBoundingClientRect();
      const root = document.documentElement;
      const left = Math.max(o.left, 0), right = Math.min(o.right, root.clientWidth);
      const x = fit(a.left, el.offsetWidth, left, right), y = fit(a.bottom, el.offsetHeight, o.top, o.bottom);
      const next = { left: x - o.left, top: y - o.top };
      setPos((p) => (p && p.left === next.left && p.top === next.top ? p : next));
    };
    place();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    if (ro) [host, el, btn.closest("[data-ports-window]") || btn].forEach((n) => ro.observe(n));
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => { if (ro) ro.disconnect(); window.removeEventListener("resize", place); window.removeEventListener("scroll", place, true); };
  }, [anchor]);
  React.useEffect(() => {
    // Closes on a press outside the menu and its button, as the app's CloseOnClickOutside.
    const down = (e) => { if (!ref.current?.contains(e.target) && !anchor.current?.contains(e.target)) onClose(); };
    document.addEventListener("mousedown", down);
    return () => document.removeEventListener("mousedown", down);
  }, [anchor, onClose]);
  React.useEffect(() => {
    // Keys, as the app's popup over the scanner: the chooser's checkboxes come right after its button in the Tab order
    // (the app builds them after the button), Port's disabled one is skipped, and the last one hands on to the button's
    // next neighbour. The chooser sits after the window in the page, so its checkboxes leave the page's own Tab order
    // (tabIndex -1) and this handler alone steps through them: they come once, between Columns and Refresh, and the
    // window's last control (the footer's Close) leads on out of the window, never back into the chooser. The first Esc closes only the chooser and gives the focus back to the button; no Esc, a modified one
    // included, reaches the window's own Esc while it is open (endChildEscape), so the next Esc closes the window (app port_scanner.rs escape_closes_only_the_open_column_chooser).
    const button = () => anchor.current?.querySelector("button");
    const boxes = () => Array.from(ref.current?.querySelectorAll("input:not(:disabled)") || []);
    const key = (e) => {
      // A gallery frame draws the chooser open inside an inert box: it takes no keys there.
      if (ref.current?.closest("[inert]")) return;
      if (endChildEscape(e, () => { onClose(); button()?.focus(); })) return;
      if (e.key !== "Tab") return;
      const list = boxes(), at = document.activeElement, btn = button();
      if (!list.length || !btn) return;
      const order = Array.from(btn.closest("[data-ports-window]")?.querySelectorAll("button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex='-1'])") || []);
      const after = order[order.indexOf(btn) + 1] || null;
      const i = list.indexOf(at);
      let to = null;
      if (at === btn && !e.shiftKey) to = list[0];
      else if (at === after && e.shiftKey) to = list[list.length - 1];
      else if (i >= 0) to = e.shiftKey ? (list[i - 1] || btn) : (list[i + 1] || after);
      if (to) { e.preventDefault(); to.focus(); }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  }, [anchor, onClose]);
  // The chooser is hidden until it is placed, and Tab hands the focus to its first checkbox right after it opens; a
  // hidden element takes no focus. Showing it is functional, so it is instant (vendor/README.md, State vs transition):
  // the box and every element in it that declares no transition of its own transition no property. visibility is
  // inherited, so without this a host rule that sets transition-duration without changing transition-property (a
  // reduced-motion rule over every element) turns each one's inherited hidden to visible into a transition, and the
  // checkbox the first Tab focuses still reads hidden and refuses it. The rule weighs nothing (:where), so a part
  // that fades its own properties (the checkbox's box) keeps its fade, which never lists visibility.
  return (
    <div ref={ref} role="dialog" aria-label="Show columns" className="tasty-portcols" onClick={(e) => e.stopPropagation()}
      style={{ position: "absolute", left: pos ? pos.left : 0, top: pos ? pos.top : 0, visibility: pos ? "visible" : "hidden", zIndex: 1,
        minWidth: "calc(1 * var(--tasty-port-columns-menu-min-width) + 2 * var(--tasty-popup-content-margin) + 2 * var(--tasty-border-width))", display: "flex", flexDirection: "column", padding: "var(--tasty-popup-content-margin)",
        background: "var(--tasty-menu-bg)", border: "var(--tasty-border-width) solid var(--tasty-menu-border)", borderRadius: "var(--tasty-menu-radius)",
        boxShadow: "var(--tasty-shadow-popover)" }}>
      <style>{`:where(.tasty-portcols, .tasty-portcols *){transition-property:none}`}</style>
      {/* the menu is raised, so the title reads text-muted-raised (the app draws text_muted: app handoff) */}
      <span style={{ fontFamily: "var(--tasty-font-ui)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted-raised)" }}>Show columns</span>
      {/* the title's item spacing (space-xs) plus the app's add_space(space-xs), then item spacing between rows */}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", marginTop: "var(--tasty-space-sm)" }}>
        {PORT_COLUMNS.map(([key, label]) => (
          <Checkbox key={key} ground="raised" label={label} checked={!hidden.includes(key)} disabled={key === "port"}
            tabIndex={-1} onChange={() => onToggle(key)} />
        ))}
      </div>
    </div>
  );
}

// scanMs: how long the mock scan runs. 0 opens on its result, for a gallery frame that must not change.
// The rest pins one state for a gallery frame. columnsOpen: the Columns chooser shown. scan: "loading", "failed" or "empty"
// holds the scan there ("ready" runs the mock). hoverTab: the tab drawn under the pointer. initialDraft: what the number
// field holds. initialNote: "duplicate" shows that the drafted number is already there.
function PortsWindow({ onClose, onFlash, favorites = FAVS_DEFAULT, scanMs = 750, columnsOpen = false, lang = "en", initialTab = "favorites", scan = "ready",
  hoverTab = null, initialDraft = "", initialNote = null }) {
  const [tab, setTab] = React.useState(initialTab);
  const [colsOpen, setColsOpen] = React.useState(columnsOpen);
  const [hidden, setHidden] = React.useState([]);
  const colsBtn = React.useRef(null);
  const closeCols = React.useCallback(() => setColsOpen(false), []);
  const toggleCol = React.useCallback((key) => {
    setHidden((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]));
  }, []);
  const [q, setQ] = React.useState("");
  const [sort, setSort] = React.useState({ key: "port", dir: "asc" });
  const [sel, setSel] = React.useState(null);
  const [reading, setReading] = React.useState(scanMs > 0);
  const [favs, setFavs] = React.useState(favorites);
  const timer = React.useRef(null);

  const phase = scan === "loading" || scan === "failed" ? scan : reading ? "loading" : "ready";
  const ports = scan === "empty" ? NO_PORTS : PORTS;

  // One (mock) scan on open and on refresh. The three tabs read the same one, so changing tab does not start another.
  const read = React.useCallback(() => {
    clearTimeout(timer.current);
    if (scanMs <= 0) { setReading(false); return; }
    setReading(true);
    timer.current = setTimeout(() => setReading(false), scanMs);
  }, [scanMs]);
  React.useEffect(() => { read(); return () => clearTimeout(timer.current); }, [read]);

  // The chooser and the selected row belong to the table that was shown, so both go when the tab changes.
  const openTab = (id) => { if (id === tab) return; setTab(id); setColsOpen(false); setSel(null); };

  const removeFav = React.useCallback((key) => setFavs((list) => list.filter((f) => favKey(f) !== key)), []);
  // Returns whether the favorite is new. One that is already there leaves the list as it is.
  const addFav = (fav) => {
    if (favs.some((f) => favKey(f) === favKey(fav))) return false;
    setFavs([...favs, fav]);
    return true;
  };
  const toggleFav = (fav) => { if (!addFav(fav)) removeFav(favKey(fav)); };

  const onSort = (key) =>
    setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }));

  // The tab is the scope: "tasty" keeps only Tasty-owned ports (ws !== null).
  const scoped = React.useMemo(
    () => (tab === "tasty" ? ports.filter((p) => p.ws !== null) : ports), [tab, ports]);

  const rows = React.useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = scoped.filter((p) => !needle ||
      `${p.port} ${p.proto} ${p.addr} ${p.proc} ${p.pid} ${p.state} ${p.ws ?? ""} ${p.tab ?? ""}`
        .toLowerCase().includes(needle));
    return filtered.slice().sort((a, b) => {
      const av = a[sort.key], bv = b[sort.key];
      // null values (external rows on ws/tab) always sort last, either direction.
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const c = typeof av === "number" ? av - bv : String(av).localeCompare(String(bv));
      return sort.dir === "asc" ? c : -c;
    });
  }, [q, sort, scoped]);

  const allColumns = [
    { key: "fav", header: "", tight: true, width: "var(--tasty-port-star-col-width)",
      render: (_v, row) => {
        const fav = byAddress(row.addr, row.port, row.proc);
        const k = favKey(fav);
        const on = favs.some((f) => favKey(f) === k);
        return <PortStar on={on} onToggle={() => toggleFav(fav)}
          label={`${on ? "Remove" : "Add"} ${k} ${on ? "from" : "to"} favorites`} />;
      } },
    { key: "port", header: "Port", align: "right", mono: true, sortable: true, width: "var(--tasty-port-port-col-width)" },
    { key: "proto", header: "Proto", mono: true, width: "var(--tasty-port-proto-col-width)" },
    { key: "addr", header: "Address", mono: true, sortable: true, width: "var(--tasty-port-addr-col-min-width)" }, // 2026-10-08 (batch 8) — pinned at 140
    { key: "proc", header: "Process", strong: true, sortable: true, width: "100%", minWidth: "var(--tasty-port-process-col-min-width)", // all spare width
      render: (v, row) => (
        // As the app's ports_process_cell: the PID Tag keeps its width and only the name ellipsises, so the row is bound to the cell.
        <span style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0, maxWidth: "100%" }}>
          <span style={{ flex: "0 1 auto", minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{v}</span>
          <span style={{ flex: "none", display: "inline-flex" }}><Tag mono>{row.pid}</Tag></span>
        </span>
      ) },
    { key: "ws", header: "Workspace", sortable: true, width: "var(--tasty-port-workspace-col-width)",
      render: (v) => v || <Dash /> },
    { key: "tab", header: "Tab", sortable: true, width: "var(--tasty-port-tab-col-width)",
      render: (v) => v || <Dash /> },
    { key: "state", header: "State", width: "var(--tasty-port-state-col-width)",
      render: (v) => <StatusDot status={v === "LISTEN" ? "running" : "waiting"} pulse={v === "LISTEN"} label={v} /> },
  ];
  const columns = allColumns.filter((c) => !hidden.includes(c.key));

  // The count beside the heading is the shown tab's: favorites that are open, or ports that listen in the table's scope.
  // None while the count is unknown, and none for a list with nothing in it.
  const onFavorites = tab === "favorites";
  const open = onFavorites ? favs.filter((f) => favState(f, ports, phase) === "open").length : scoped.filter((p) => p.state === "LISTEN").length;
  const count = phase === "loading" ? pst("scanning", lang) : phase === "failed" || (onFavorites ? favs : scoped).length === 0 ? null : pst("open_count", lang, open);

  return (
    <Scrim onClose={onClose}>
      <div data-ports-window="" lang={lang} style={{ width: "var(--tasty-ports-window-width)", height: "var(--tasty-ports-window-height)", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)", color: "var(--tasty-text-primary)",
        border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden",
        boxShadow: "var(--tasty-shadow-modal)" }}>
        {/* header — one refresh for the three tabs, always left of close. The filter and Columns act on a table, so only
            the two table tabs have them. The right cluster (filter, columns, refresh, close) sits at the right edge and keeps its size, as in the app's
            draw_header_row (port_scanner.rs), which lays it out right to left after the heading: close, refresh, the
            Columns chooser, then the 200 wide filter. When the window is
            narrower than both, the left group (icon, heading, count) takes what is left and is cut at its end. That cut
            is the canon: the app has no clip on the left group yet, so there the filter is drawn over the heading and
            the count (app handoff). */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-ports-pad-x)", flex: "none",
          borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <div style={{ flex: "1 1 0", minWidth: 0, overflow: "hidden", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
            <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}>
              <Icon name="port" />
            </span>
            <span style={{ flex: "none", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)" }}>{pst("title", lang)}</span>
            {count && <span style={{ display: "inline-flex", flex: "none", whiteSpace: "nowrap" }}><Tag variant="accent">{count}</Tag></span>}
          </div>
          <div style={{ flex: "none", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
            {!onFavorites && (
              <>
                <Input icon={ic.search} placeholder="Filter…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: "var(--tasty-field-width-lg)" }} />
                <span ref={colsBtn} style={{ display: "inline-flex", flex: "none" }}>
                  <IconButton aria-label="Columns" aria-expanded={colsOpen} onClick={() => setColsOpen((v) => !v)}>
                    <Icon name="columns" />
                  </IconButton>
                </span>
              </>
            )}
            <IconButton aria-label="Refresh" onClick={() => { read(); onFlash && onFlash("Ports refreshed"); }}>
              <Icon name="refresh" />
            </IconButton>
            <IconButton aria-label="Close" onClick={onClose}>
              <Icon name="close" />
            </IconButton>
          </div>
        </div>
        <PortsTabs tab={tab} onTab={openTab} hoverTab={hoverTab} lang={lang} />
        {onFavorites ? (
          <FavoritesTab favs={favs} ports={ports} phase={phase} onAdd={addFav} onRemove={removeFav} initialDraft={initialDraft} initialNote={initialNote} lang={lang} />
        ) : phase === "loading" ? (
          <CenterState variant="loading" title={pst("loading", lang)} />
        ) : phase === "failed" ? (
          <CenterState variant="error" title={pst("scan_failed_title", lang)} sub={pst("scan_failed_sub", lang)}
            action={<Button variant="secondary" size="sm" onClick={read}>{pst("retry", lang)}</Button>} />
        ) : scoped.length === 0 ? (
          <CenterState glyph="port" title={pst(`empty_${tab}`, lang)} />
        ) : (
          <div className="tasty-scroll" style={{ overflow: "auto", flex: 1, minHeight: 0 }}>
            <Table columns={columns} rows={rows} rowKey="port" sort={sort} onSort={onSort}
              selectedKey={sel} onRowClick={(row) => setSel((k) => (k === row.port ? null : row.port))}
              empty={`No ports match “${q}”`} />
          </div>
        )}
        {/* footer */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-sm) var(--tasty-ports-pad-x)", flex: "none",
          borderTop: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
          <span style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>
            {onFavorites ? pst(favs.length === 1 ? "favorites_count_one" : "favorites_count", lang, favs.length)
              : phase !== "ready" ? "—" : `${rows.length} of ${scoped.length} ports`}
          </span>
          <div style={{ flex: 1 }} />
          {!onFavorites && (
            <Button variant="ghost" disabled={sel == null}
              onClick={() => { onFlash && onFlash(sel != null ? `Copied :${sel}` : ""); }}>
              Copy address
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>Close</Button>
        </div>
      </div>
      {colsOpen && <ColumnsMenu anchor={colsBtn} hidden={hidden} onToggle={toggleCol} onClose={closeCols} />}
    </Scrim>
  );
}

export { PortsWindow, PortStar, FAVS_DEFAULT, FAVS_MANY, FAVS_STATES };
