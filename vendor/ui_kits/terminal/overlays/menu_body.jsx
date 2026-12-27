import React from "react";
import { MenuItem } from "../../../components/navigation/MenuItem.jsx";
import { Tooltip } from "../../../components/feedback/Tooltip.jsx";
import { Kbd } from "../../../components/core/Kbd.jsx";
import { isCloseEscape } from "./shared.jsx";

// Tasty UI kit — the body every menu Tasty draws itself shares: the Tools menu (tools_menu.jsx), the fallback context
// menu (fallback_menu.jsx) and the kit's picture of the sidebar's OS menu (sidebar_context_menu.jsx). A menu gives it
// its rows, where its first box goes, the room it may take and its width limits; the rows, the submenus, the size, the
// scroll, the pointer and the keys are all here, so the menus answer the same way.
//
// items: [{ label, id?, icon?, shortcut?, danger?, enabled = true, tooltip?, items? } | { separator: true }]
// items inside a row make it a parent: the row opens them in a box beside it and is never a choice itself. A parent
// that is off, or has no items, draws disabled and does not open. There is no depth limit.
//
// One mark. The marked row draws MenuItem active (surface-active) and is the only row that does. The mark follows the
// pointer and the keys. The parent of an open submenu whose own row holds the mark draws MenuItem open (the hover
// tint), so the way back to it shows. No other row takes a tint: every row draws MenuItem held.
// state: { path, open }. path is the marked row as one index per level, [] while nothing is marked. open is how many
// submenus are open along it. path [1] with open 1 is a parent with its submenu open and no row in it marked yet.
//
// Pointer. A real move onto a row that can run marks it; a menu that opens or scrolls under a still pointer marks
// nothing, and padding, separators and disabled rows leave the mark alone. A parent the pointer marks opens after
// motion-ui-med on it; leaving the row or scrolling the list before that ends the wait, and the next move on the row
// starts it again. A click opens it at once and a second click leaves it open. A submenu the pointer opened has no
// marked row. While a submenu is open, a move that heads for it (inside the triangle from where the pointer left the
// parent row to the submenu's near corners) keeps it: the row passed over is marked only once the pointer has rested
// motion-ui-med; leaving the box or scrolling the list ends that wait. A move that does not head for it marks the row
// at once and folds the submenu.
// Keys. Down or Tab, Up or Shift+Tab move the mark in its own level, skip rows that cannot run and wrap at both ends;
// with no mark they take the first and the last row. Right, Enter or Space on a parent open it and mark its first row
// that can run. Left goes back to the parent and folds. Esc folds the innermost open submenu and leaves its parent
// marked; with none open it closes the menu. Enter or Space on any other row runs it, and on a marked row with no part
// in view it shows the row and runs nothing. A held key's repeats of Enter, Space and Esc do nothing.
// Scroll. Each box is capped at the room and scrolls its own rows inside the ring. It scrolls by itself only to show
// the whole marked row when the mark or the box's height changes. A box the user scrolls folds the submenu its row had
// open and ends a wait of the pointer.
//
// Submenu box. It opens to the right of its parent's box and overlaps it by one border, so the two edges draw as one
// line and the pointer crosses no gap. Its first row sits level with the parent row. With no room on the right it
// opens on the left the same way; with room on neither side it takes the side with more and moves inside the room,
// over its parent. It moves up as far as it needs to end inside the room. It keeps the width limits, the label rule
// and the room of the menu it belongs to. It shows at once, with no fade.

const canRun = (it) => !!it && !it.separator && it.enabled !== false && (!it.items || it.items.length > 0);

// The layout effect runs only in the browser; a server render (the gallery's static frames) takes the plain effect.
const useBeforePaint = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

// A width limit: a token's name, or a number of px.
function limit(el, v, fallback) {
  return typeof v === "number" ? v : readPx(el, v, fallback);
}
function readPx(el, name, fallback) {
  const v = parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
}
// A duration token in milliseconds. The tokens are written in ms; a browser may hand them back in seconds.
function readMs(el, name, fallback) {
  const s = getComputedStyle(el).getPropertyValue(name).trim();
  const v = parseFloat(s);
  if (!Number.isFinite(v)) return fallback;
  return /[^m]s$/.test(s) ? v * 1000 : v;
}

// Where a submenu goes. parent: its parent box { left, width } and the parent row's top. inset: the box's border and
// ring, so the first row lines up with the parent row. overlap: one border.
function placeSubmenu(parent, size, room, { inset, overlap }) {
  const right = parent.left + parent.width - overlap;
  const left = parent.left + overlap - size.w;
  const side = right + size.w <= room.right ? "right" : left >= room.left ? "left"
    : room.right - right >= parent.left + overlap - room.left ? "right" : "left";
  return {
    left: Math.max(room.left, Math.min(side === "right" ? right : left, room.right - size.w)),
    top: Math.max(room.top, Math.min(parent.rowTop - inset, room.bottom - size.h)),
  };
}

// Whether p lies in the triangle from a to b and c.
function inTriangle(p, a, b, c) {
  const side = (q, r) => (p.x - r.x) * (q.y - r.y) - (q.x - r.x) * (p.y - r.y);
  const s = [side(a, b), side(b, c), side(c, a)];
  return !(s.some((v) => v < 0) && s.some((v) => v > 0));
}

// A menu where any row has an icon gives every row the icon slot, so the labels share one left edge.
function IconSlot() {
  return <span aria-hidden="true" style={{ display: "inline-block", width: "var(--tasty-icon-size-md)", height: "var(--tasty-icon-size-md)" }} />;
}

function rowsAt(items, path, level) {
  let rows = items;
  for (let k = 0; k < level; k++) rows = (rows[path[k]] && rows[path[k]].items) || [];
  return rows;
}

// The mark, the open submenus, the keys and the pointer of one menu.
function useMenu({ items, active, open, live, takeFocus, onRun, onClose }) {
  const [state, setState] = React.useState({ path: active, open });
  const now = React.useRef(state);
  const latest = React.useRef(null);
  latest.current = { items, onRun, onClose };
  const boxes = React.useRef([]); // per level: { box, list, rowEl(i), show(i), shown(i) }
  const timer = React.useRef(null);
  const holding = React.useRef(false); // the timer is the one a move toward the submenu waits on
  const apex = React.useRef(null); // { x, y, level, row }: the pointer's last place on a parent row, its submenu open or not
  const over = React.useRef(null); // the row the pointer was last on
  const stop = () => { clearTimeout(timer.current); timer.current = null; holding.current = false; };
  React.useEffect(() => stop, []);
  const set = (next) => { stop(); now.current = next; setState(next); };
  const wait = (fn) => {
    stop();
    timer.current = setTimeout(fn, readMs(document.documentElement, "--tasty-motion-ui-med", 150));
  };
  const rows = (level) => rowsAt(latest.current.items, now.current.path, level);

  const enter = (path) => {
    const inner = rowsAt(latest.current.items, path, path.length);
    const first = inner.findIndex(canRun);
    set({ path: first < 0 ? path : [...path, first], open: path.length });
  };
  const run = (it) => { stop(); if (latest.current.onRun) latest.current.onRun(it); };
  const fold = () => { const { path, open: n } = now.current; set({ path: path.slice(0, n), open: n - 1 }); };

  // quiet: the menu has no focus and reads the keys on the window, so a key it answers ends here and never reaches the
  // control that does have the focus.
  const onKeyDown = (e, quiet = false) => {
    const end = () => { e.preventDefault(); if (quiet) e.stopImmediatePropagation(); };
    const { path, open: n } = now.current;
    const level = Math.max(0, path.length - 1);
    const list = rows(level);
    const at = path.length ? path[level] : -1;
    const down = e.key === "ArrowDown" || (e.key === "Tab" && !e.shiftKey);
    const up = e.key === "ArrowUp" || (e.key === "Tab" && e.shiftKey);
    if (down || up) {
      end();
      const can = list.map((it, i) => (canRun(it) ? i : -1)).filter((i) => i >= 0);
      if (can.length === 0) return;
      const k = can.indexOf(at);
      const next = k < 0 ? (down ? 0 : can.length - 1) : (k + (down ? 1 : -1) + can.length) % can.length;
      set({ path: [...path.slice(0, level), can[next]], open: level });
    } else if (e.key === "Enter" || e.key === " ") {
      // The menu holds these keys, so neither scrolls it the browser's way, marked row or not.
      end();
      if (e.repeat || !canRun(list[at])) return;
      const box = boxes.current[level];
      if (box && !box.shown(at)) { box.show(at); return; }
      if (list[at].items) enter(path); else run(list[at]);
    } else if (e.key === "ArrowRight") {
      end();
      if (canRun(list[at]) && list[at].items) enter(path);
    } else if (e.key === "ArrowLeft") {
      end();
      if (n > 0) fold();
    }
  };

  // Esc is read on the window, as the key may land outside the menu's boxes (a menu that takes no focus). The Esc that
  // folds a submenu is taken on the way down and ends there, so a host's own Esc does not close the menu with it. The
  // repeats of a held Esc end there too, so one press folds one submenu and never goes on to close the menu.
  // A menu that takes no focus reads its other keys here as well.
  const quietKeys = React.useRef(null);
  quietKeys.current = (e) => onKeyDown(e, true);
  React.useEffect(() => {
    if (!live) return undefined;
    const foldFirst = (e) => {
      if (e.key !== "Escape" && !takeFocus) { quietKeys.current(e); return; }
      if (!isCloseEscape(e) || (now.current.open === 0 && !e.repeat)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) fold();
    };
    const close = (e) => { if (isCloseEscape(e) && latest.current.onClose) latest.current.onClose(); };
    window.addEventListener("keydown", foldFirst, true);
    window.addEventListener("keydown", close);
    return () => { window.removeEventListener("keydown", foldFirst, true); window.removeEventListener("keydown", close); };
  }, [live, takeFocus]);

  const openLater = (path) => wait(() => set({ path, open: path.length }));
  const mark = (level, i) => {
    const path = [...now.current.path.slice(0, level), i];
    set({ path, open: level });
    if (rowsAt(latest.current.items, path, level)[i].items) openLater(path);
  };
  const heading = (level, p) => {
    const box = boxes.current[level + 1] && boxes.current[level + 1].box;
    const own = boxes.current[level] && boxes.current[level].box;
    const from = apex.current;
    if (!from || from.level !== level || from.row !== now.current.path[level] || !box || !own) return false;
    const r = box.getBoundingClientRect(), o = own.getBoundingClientRect();
    const x = r.left + r.width / 2 >= o.left + o.width / 2 ? r.left : r.right;
    return inTriangle(p, from, { x, y: r.top }, { x, y: r.bottom });
  };
  const onMove = (level, e) => {
    if (!e.movementX && !e.movementY) return;
    const p = { x: e.clientX, y: e.clientY };
    const el = e.target instanceof Element ? e.target.closest("[data-menu-row]") : null;
    const i = el ? Number(el.getAttribute("data-menu-row")) : -1;
    const { path, open: n } = now.current;
    const key = `${level}:${i}`;
    const entered = over.current !== key;
    over.current = key;
    const it = rows(level)[i];
    // On padding, a separator or a disabled row: a parent left on the way here does not open any more, and a row passed
    // is not marked any more.
    if (!canRun(it)) { stop(); return; }
    const onParent = () => { if (it.items) apex.current = { ...p, level, row: i }; };
    if (path[level] === i) {
      onParent();
      if (n > level) {
        if (path.length > level + 1 || n > level + 1) set({ path: path.slice(0, level + 1), open: level + 1 });
        else if (holding.current) stop();
      } else if (it.items && entered) openLater(path);
      return;
    }
    if (n > level && heading(level, p)) { wait(() => { onParent(); mark(level, i); }); holding.current = true; }
    else { onParent(); mark(level, i); }
  };
  // Off a box, in another one or outside the menu: whatever waited for the pointer to stay on a row of it ends.
  const onLeave = () => { over.current = null; stop(); };
  const onPress = (level, i, e) => {
    const it = rows(level)[i];
    if (!canRun(it)) return;
    if (it.items) {
      apex.current = { x: e.clientX, y: e.clientY, level, row: i };
      set({ path: [...now.current.path.slice(0, level), i], open: level + 1 });
    } else run(it);
  };
  // The rows moved under the pointer: whatever waited for it to stay on one ends, and the next move counts as a new
  // arrival on the row it is on.
  const onUserScroll = (level) => {
    onLeave();
    const { path, open: n } = now.current;
    if (n > level) set({ path: path.slice(0, level + 1), open: level });
  };
  return { state, boxes, onKeyDown, onMove, onLeave, onPress, onUserScroll };
}

// One box: the first one (place) or a submenu (from). It draws its own open submenu after itself, so the boxes sit
// side by side in the layer and neither cuts the other.
function MenuBox({ m, o, level, items, label, place, from, tick, fonts, tip }) {
  const { path, open } = m.state;
  const marked = path.length - 1 === level ? path[level] : -1;
  const openRow = open > level && canRun(items[path[level]]) && items[path[level]].items ? path[level] : -1;
  const boxRef = React.useRef(null);
  const listRef = React.useRef(null);
  const own = React.useRef(null); // the box's own width and its height at each width it has been drawn at, in the fonts of that count
  const auto = React.useRef(0); // where the box last scrolled itself to
  const [pos, setPos] = React.useState(null);
  const [scrolled, setScrolled] = React.useState(0);
  const [tipAt, setTipAt] = React.useState(null);
  const hasIcon = items.some((it) => it.icon);

  const rowEl = (i) => listRef.current && listRef.current.querySelector(`:scope > [data-menu-row="${i}"]`);
  const show = (i) => {
    const list = listRef.current, el = rowEl(i);
    if (!list || !el) return;
    const top = el.offsetTop, bottom = el.offsetTop + el.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
    else return;
    auto.current = list.scrollTop;
    setScrolled(list.scrollTop);
  };
  const shown = (i) => {
    const list = listRef.current, el = rowEl(i);
    return !list || !el || (el.offsetTop < list.scrollTop + list.clientHeight && el.offsetTop + el.offsetHeight > list.scrollTop);
  };
  useBeforePaint(() => {
    m.boxes.current[level] = { box: boxRef.current, show, shown };
    return () => { m.boxes.current[level] = null; };
  }, []);

  // The box's size: as wide as its longest row between the menu's limits, then cut to the room. A box cut in height
  // scrolls, and a scrollbar that takes room would narrow its rows, so that width is added before the limits. The own
  // sizes are measured with the box uncut and fitted again to every new room, so a cut box grows back. They are
  // measured again when fonts load (fonts counts those), since a late font changes how wide the rows are.
  const fit = () => {
    const el = boxRef.current, list = listRef.current;
    const keep = { width: el.style.width, maxHeight: el.style.maxHeight };
    const overflow = list.style.overflowY, top = list.scrollTop;
    const restore = () => { Object.assign(el.style, keep); list.style.overflowY = overflow; list.scrollTop = top; };
    if (!own.current || own.current.fonts !== fonts) {
      el.style.width = "max-content";
      el.style.maxHeight = "none";
      const w = el.getBoundingClientRect().width;
      list.style.overflowY = "scroll";
      const bar = Math.max(0, list.offsetWidth - list.clientWidth);
      own.current = { w, bar, h: new Map(), fonts };
      restore();
    }
    const n = own.current;
    const heightAt = (w) => {
      if (!n.h.has(w)) {
        el.style.width = `${w}px`;
        el.style.maxHeight = "none";
        n.h.set(w, el.getBoundingClientRect().height);
        restore();
      }
      return n.h.get(w);
    };
    const room = o.room();
    const roomW = Math.max(0, room.right - room.left), roomH = Math.max(0, room.bottom - room.top);
    const min = limit(el, o.minWidth, 0), max = limit(el, o.maxWidth, Infinity);
    const widthOf = (w) => Math.min(roomW, Math.min(max, Math.max(min, w)));
    let w = widthOf(n.w), h = heightAt(w);
    if (h > roomH) { w = widthOf(n.w + n.bar); h = roomH; }
    let at;
    if (place) at = place({ w, h }, room);
    else {
      const p = from.boxRef.current, l = from.listRef.current, r = l.querySelector(`:scope > [data-menu-row="${from.row}"]`);
      const inset = p.clientTop + l.offsetTop;
      at = placeSubmenu({ left: from.pos.left, width: from.pos.width, rowTop: from.pos.top + inset + r.offsetTop - l.scrollTop },
        { w, h }, room, { inset, overlap: p.clientTop });
    }
    const next = { left: at.left, top: at.top, width: w, maxHeight: h };
    setPos((q) => (q && q.left === next.left && q.top === next.top && q.width === next.width && q.maxHeight === next.maxHeight ? q : next));
  };
  useBeforePaint(fit, [tick, fonts, from && from.pos, from && from.row, from && from.scrolled]);

  // The marked row, or the parent of the open submenu, is shown whole when the mark moves and when a fit changes the
  // box. The marked row keeps the mark and, in a menu that takes the keys, the focus.
  const kept = path.length > level ? path[level] : -1;
  useBeforePaint(() => {
    if (!pos) return;
    if (kept >= 0) show(kept);
    auto.current = listRef.current.scrollTop; // a box that grew can have been scrolled back by the browser
    if (marked < 0) return;
    const el = o.takeFocus && rowEl(marked);
    if (el && !el.contains(document.activeElement)) el.firstElementChild.focus({ preventScroll: true });
  }, [pos, kept, marked]);
  // The menu takes the keys once it is placed: until then it is hidden, and a hidden element takes no focus. Showing
  // it is instant (vendor/README.md, State vs transition): the boxes and every element in them that declares no
  // transition of its own transition no property (the rule in MenuBody). visibility is inherited, so without it a host
  // rule that sets transition-duration over every element (a reduced-motion rule) would turn each inherited hidden to
  // visible into a transition, and the box, then the first row a key marks, would refuse the focus.
  React.useEffect(() => { if (o.takeFocus && level === 0 && pos) boxRef.current.focus({ preventScroll: true }); }, [!!pos]);

  // The reason of a disabled row, on the side of the box with room for it. It draws over an open submenu.
  useBeforePaint(() => {
    const el = rowEl(tip);
    if (!pos || tip < 0 || !el) return;
    const room = o.room();
    const toRight = room.right - (pos.left + pos.width), toLeft = pos.left - room.left;
    // the bubble needs its max width plus the tooltip-offset gap
    const need = readPx(el, "--tasty-tooltip-max-width", 240) + readPx(el, "--tasty-tooltip-offset", 4);
    const side = toRight >= need ? "right" : toLeft >= need ? "left" : toRight >= toLeft ? "right" : "left";
    setTipAt({ y: listRef.current.offsetTop + el.offsetTop - listRef.current.scrollTop + el.offsetHeight / 2, side });
  }, [pos, tip]);

  return (
    <>
      <div ref={boxRef} tabIndex={o.takeFocus ? -1 : undefined} role="menu" aria-label={label} data-menu-level={level} {...o.boxProps}
        className={["tasty-menubody", o.className].filter(Boolean).join(" ")}
        onKeyDown={o.live && o.takeFocus ? (e) => m.onKeyDown(e) : undefined} onMouseMove={o.live ? (e) => m.onMove(level, e) : undefined} onMouseLeave={o.live ? m.onLeave : undefined} onClick={(e) => e.stopPropagation()}
        style={{ position: "absolute", left: pos ? pos.left : 0, top: pos ? pos.top : 0, visibility: pos ? "visible" : "hidden",
          width: pos ? pos.width : "max-content", maxHeight: pos ? pos.maxHeight : undefined,
          boxSizing: "border-box", display: "flex", flexDirection: "column",
          background: "var(--tasty-menu-bg)", border: "var(--tasty-border-width) solid var(--tasty-menu-border)",
          borderRadius: "var(--tasty-menu-radius)", padding: "var(--tasty-popup-content-margin)", boxShadow: "var(--tasty-shadow-popover)" }}>
        <div ref={listRef} role="none" className="tasty-scroll" style={{ overflowY: "auto", minHeight: 0, position: "relative" }}
          onScroll={() => { if (listRef.current.scrollTop !== auto.current) { auto.current = listRef.current.scrollTop; m.onUserScroll(level); } }}>
          {items.map((it, i) => (it.separator ? <MenuItem key={i} separator />
            : <div key={i} role="none" data-menu-row={i}>
                <MenuItem {...rowProps(it, hasIcon)} wrap={o.wrap} held={o.held} active={i === marked} open={i === openRow}
                  tabIndex={o.takeFocus ? -1 : undefined} onClick={o.live ? (e) => m.onPress(level, i, e) : undefined} />
              </div>))}
        </div>
        {tipAt && items[tip] && items[tip].tooltip && (
          <span style={{ position: "absolute", zIndex: 1, top: tipAt.y, ...(tipAt.side === "right" ? { left: "100%" } : { right: "100%" }) }}>
            <Tooltip open placement={tipAt.side} content={items[tip].tooltip}><span style={{ display: "block", width: 0, height: 0 }} /></Tooltip>
          </span>
        )}
      </div>
      {openRow >= 0 && pos && (
        <MenuBox key={openRow} m={m} o={o} level={level + 1} items={items[openRow].items} label={items[openRow].label} tick={tick} fonts={fonts} tip={-1}
          from={{ boxRef, listRef, pos, row: openRow, scrolled }} />
      )}
    </>
  );
}

// What a row of the item model gives MenuItem.
function rowProps(it, hasIcon) {
  return { label: it.label, icon: it.icon || (hasIcon ? <IconSlot /> : null), danger: !!it.danger, disabled: !canRun(it), submenu: !!it.items,
    shortcut: it.shortcut ? <Kbd keys={it.shortcut} /> : null };
}

// The rows alone, with no box, mark or keys: a picture of a menu's first level in a frame of the caller's own.
export function MenuRows({ items, onRun }) {
  const hasIcon = items.some((it) => it.icon);
  return items.map((it, i) => (it.separator ? <MenuItem key={i} separator />
    : <MenuItem key={i} {...rowProps(it, hasIcon)} onClick={onRun && canRun(it) && !it.items ? () => onRun(it) : undefined} />));
}

// label: the first box's accessible name; a submenu takes its parent row's label.
// place({ w, h }, room): the first box's top left corner, at the size it is drawn at. room(): the rect the boxes may
// take, { top, right, bottom, left }, in the coordinates of the layer the menu is drawn in (its containing block).
// It is read when the menu opens, on every window resize, whenever the layer changes size and when fonts load.
// minWidth, maxWidth: the menu's width limits, a token's name or px. wrap: a label past the max wraps; without it, it ends in ….
// live: the pointer and the keys work. takeFocus: the menu takes key focus once placed and the marked row holds it.
// live without it: the focus stays where it was, as under an OS menu, and the menu reads its keys on the window.
// active, open: the mark as a path and the number of open submenus it starts with; a frozen frame stays there.
// held: rows take no hover tint (always so while live). tip: the disabled row of the first box whose reason shows.
export function MenuBody({ items, label, place, room, minWidth, maxWidth, wrap = false, live = false, takeFocus = live,
  active = [], open = 0, held = live, tip = -1, className, boxProps, onRun, onClose }) {
  const m = useMenu({ items, active, open, live, takeFocus, onRun, onClose });
  const [tick, setTick] = React.useState(0);
  const [fonts, setFonts] = React.useState(0);
  const mark = React.useRef(null);
  React.useEffect(() => {
    const refit = () => setTick((n) => n + 1);
    window.addEventListener("resize", refit);
    // The layer fills the host's room, so its size changes with the room's, also with no window resize.
    const layer = mark.current && mark.current.parentElement;
    const ro = typeof ResizeObserver === "undefined" || !layer ? null : new ResizeObserver(refit);
    if (ro) ro.observe(layer);
    // A font that arrives after the menu opened changes the rows' own widths: the boxes are measured again.
    // A load that ends between the first measure (a layout effect) and this effect sends no loadingdone here, so ready
    // is taken whatever the status is.
    const set = document.fonts;
    let gone = false;
    const remeasure = () => { if (!gone) setFonts((n) => n + 1); };
    if (set) {
      set.ready.then(remeasure);
      set.addEventListener("loadingdone", remeasure);
    }
    return () => {
      gone = true;
      window.removeEventListener("resize", refit);
      if (ro) ro.disconnect();
      if (set) set.removeEventListener("loadingdone", remeasure);
    };
  }, []);
  const o = { room, minWidth, maxWidth, wrap, live, takeFocus, held, className, boxProps };
  return (
    <>
      {/* MenuItem draws every row state, keyboard-active included; the menu only drops the focus ring the fill replaces.
          The transition rule weighs nothing (:where), so a row's own rules stay. */}
      <style ref={mark}>{`.tasty-menubody:focus-visible,.tasty-menubody .tasty-menuitem:focus-visible{outline:none}:where(.tasty-menubody, .tasty-menubody *){transition-property:none}`}</style>
      <MenuBox m={m} o={o} level={0} items={items} label={label} place={place} tick={tick} fonts={fonts} tip={tip} />
    </>
  );
}

export { placeSubmenu };
