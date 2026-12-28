import React, { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { TooltipBounds } from "./tooltip-bounds.js";
import { placeTooltip, tooltipMaxWidth } from "./tooltip-place.js";

/**
 * Tasty Tooltip — a hover/focus bubble that explains its anchor. Opaque
 * surface-raised card, 1px edge, popover lift, no arrow (calm, low-chrome).
 * Wraps any trigger; the bubble shows on hover of the anchor or keyboard
 * focus within it. Motion is minimal — a short fade with a small show delay,
 * suppressed under prefers-reduced-motion. A closed bubble is out of the layout (display: none), as the app draws
 * no closed tooltip.
 *
 * <Tooltip content="Explanation…" placement="top"><HelpHint … /></Tooltip>
 *
 * Two ways to draw, by `open`:
 * - Hovered (no `open`): the app draws tooltips on a layer above every surface, so the bubble goes to the top
 *   layer (popover="manual") and no frame clips it. It stays where it is in the DOM, so it keeps the theme and
 *   tokens of the box it sits in. Its place in the window is placeTooltip (tooltip-place.js): top, then bottom, for
 *   a top anchor; any other side kept, but a left or right side with less room than --tasty-tooltip-min-width goes
 *   top, then bottom; clamped to the window edges. It is placed again when the anchor, the window or the bubble's own
 *   size changes (a font that loads late). It shows only while the anchor is on screen (not clipped away, not
 *   covered), and comes back when the anchor does. It leaves without a fade when the anchor is clipped or covered, so
 *   it is not drawn over what covers it, and with the fade when the pointer or focus leaves. Before hydration, and
 *   where popover is missing, it falls back to the in-place bubble below.
 * - Forced (`open`, specimens and kits that place it themselves): drawn in place, next to the anchor. Under a
 *   TooltipBounds provider (tooltip-bounds.js) that names a box, a bubble that would start left of the box's scroll
 *   start, where no scroll reaches, is moved right to that start plus the offset.
 *
 * `align="end"` puts the bubble's end edge on the anchor's end edge (the Linux settings close button).
 * Tooltips anchored in a pane tab strip or pane head over native content follow Layouts › Pane tab strip.
 */

const CSS = `
.tasty-tooltip { position: relative; display: inline-flex; }
.tasty-tooltip__bubble {
  position: absolute;
  z-index: 40;
  width: max-content;
  max-width: var(--tasty-tooltip-max-width);
  padding: var(--tasty-tooltip-padding-y) var(--tasty-tooltip-padding-x);
  border: var(--tasty-border-width) solid var(--tasty-tooltip-border);
  border-radius: var(--tasty-tooltip-radius);
  background: var(--tasty-tooltip-bg);
  box-shadow: var(--tasty-tooltip-shadow);
  color: var(--tasty-tooltip-fg);
  font-family: var(--tasty-font-ui);
  font-size: var(--tasty-tooltip-font-size);
  line-height: var(--tasty-tooltip-line-height);
  text-align: left;
  white-space: normal;
  display: none;
  opacity: 0;
  pointer-events: none;
  translate: var(--tooltip-shift, 0px) 0;
  transition: opacity var(--tasty-motion-ui-fast) var(--tasty-ease-ui);
}
@supports (transition-behavior: allow-discrete) {
  .tasty-tooltip__bubble {
    transition: opacity var(--tasty-motion-ui-fast) var(--tasty-ease-ui), display var(--tasty-motion-ui-fast) allow-discrete;
  }
}
/* In place: hover and focus before hydration or without popover; open always, with no delay. */
.tasty-tooltip:not(.is-open):hover > .tasty-tooltip__bubble:not([popover]),
.tasty-tooltip:not(.is-open):focus-within > .tasty-tooltip__bubble:not([popover]) {
  display: block;
  opacity: 1;
  transition-delay: var(--tasty-tooltip-delay);
}
@starting-style {
  .tasty-tooltip:not(.is-open):hover > .tasty-tooltip__bubble:not([popover]),
  .tasty-tooltip:not(.is-open):focus-within > .tasty-tooltip__bubble:not([popover]) { opacity: 0; }
}
.tasty-tooltip.is-open > .tasty-tooltip__bubble { display: block; opacity: 1; transition-delay: 0s; }
/* placement (in place) */
.tasty-tooltip--top    > .tasty-tooltip__bubble { bottom: 100%; left: 50%; transform: translateX(-50%); margin-bottom: var(--tasty-tooltip-offset); }
.tasty-tooltip--bottom > .tasty-tooltip__bubble { top: 100%;    left: 50%; transform: translateX(-50%); margin-top: var(--tasty-tooltip-offset); }
.tasty-tooltip--left   > .tasty-tooltip__bubble { right: 100%;  top: 50%;  transform: translateY(-50%); margin-right: var(--tasty-tooltip-offset); }
.tasty-tooltip--right  > .tasty-tooltip__bubble { left: 100%;   top: 50%;  transform: translateY(-50%); margin-left: var(--tasty-tooltip-offset); }
.tasty-tooltip--align-end.tasty-tooltip--top    > .tasty-tooltip__bubble,
.tasty-tooltip--align-end.tasty-tooltip--bottom > .tasty-tooltip__bubble { left: auto; right: 0; transform: none; }
.tasty-tooltip--align-end.tasty-tooltip--left  > .tasty-tooltip__bubble,
.tasty-tooltip--align-end.tasty-tooltip--right > .tasty-tooltip__bubble { top: auto; bottom: 0; transform: none; }
/* Top layer: window coordinates come inline from placeTooltip. The display flip is not delayed, so the bubble
   can be measured and placed before it paints; the opacity keeps the delay. */
.tasty-tooltip--layer > .tasty-tooltip__bubble[popover] {
  position: fixed; inset: auto; margin: 0; transform: none; overflow: visible;
}
@supports (transition-behavior: allow-discrete) and (overlay: auto) {
  .tasty-tooltip--layer > .tasty-tooltip__bubble[popover] {
    transition: opacity var(--tasty-motion-ui-fast) var(--tasty-ease-ui), display var(--tasty-motion-ui-fast) allow-discrete, overlay var(--tasty-motion-ui-fast) allow-discrete;
  }
}
.tasty-tooltip--layer > .tasty-tooltip__bubble[popover]:popover-open { display: block; opacity: 1; transition-delay: var(--tasty-tooltip-delay), 0s, 0s; }
@starting-style {
  .tasty-tooltip--layer > .tasty-tooltip__bubble[popover]:popover-open { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .tasty-tooltip__bubble,
  .tasty-tooltip--layer > .tasty-tooltip__bubble[popover] { transition: none; }
}
`;

let injected = false;
function ensureCss() {
  if (injected || typeof document === "undefined") return;
  const el = document.createElement("style");
  el.id = "tasty-tooltip-css";
  el.textContent = CSS;
  document.head.appendChild(el);
  injected = true;
}

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
const canPopover = () => typeof HTMLElement !== "undefined" && typeof HTMLElement.prototype.showPopover === "function";
// A token's length in px, or null when it cannot be read. No number stands in for a token here.
const px = (el, name) => {
  const v = parseFloat(getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(v) ? v : null;
};
const isOpen = (bubble) => { try { return bubble.matches(":popover-open"); } catch { return false; } };

// The part of the anchor that is on screen: its rect cut by every ancestor that clips, then by the window. Null
// when nothing is left.
function visibleRect(anchor) {
  const r = anchor.getBoundingClientRect();
  let { left, top, right, bottom } = r;
  for (let e = anchor.parentElement; e && e !== document.documentElement; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (s.display === "contents") continue;
    const clipsX = s.overflowX !== "visible", clipsY = s.overflowY !== "visible";
    if (!clipsX && !clipsY) continue;
    const b = e.getBoundingClientRect();
    const x0 = b.left + e.clientLeft, y0 = b.top + e.clientTop;
    if (clipsX) { left = Math.max(left, x0); right = Math.min(right, x0 + e.clientWidth); }
    if (clipsY) { top = Math.max(top, y0); bottom = Math.min(bottom, y0 + e.clientHeight); }
  }
  const root = document.documentElement;
  left = Math.max(left, 0); top = Math.max(top, 0);
  right = Math.min(right, root.clientWidth); bottom = Math.min(bottom, root.clientHeight);
  return right > left && bottom > top ? { left, top, right, bottom } : null;
}

// Whether something that is not the anchor covers all of its visible part (the site's sticky header, a drawer).
// The bubble passes the pointer through, so it is never the hit. An anchor that takes no pointer cannot be hit-tested.
function covered(anchor, rect) {
  if (getComputedStyle(anchor).pointerEvents === "none") return false;
  for (const fx of [1 / 6, 1 / 2, 5 / 6]) {
    for (const fy of [1 / 6, 1 / 2, 5 / 6]) {
      const hit = document.elementFromPoint(rect.left + (rect.right - rect.left) * fx, rect.top + (rect.bottom - rect.top) * fy);
      if (hit && anchor.contains(hit)) return false;
    }
  }
  return true;
}

// A hovered bubble in the top layer. Runs a frame loop while the anchor is hovered or holds focus, open or not, so it
// closes when the anchor is clipped or covered and opens again when the anchor comes back.
function liveTooltip(anchor, bubble, settings) {
  let raf = 0, last = "";
  const intent = () => anchor.matches(":hover") || anchor.matches(":focus-within");
  const metrics = () => {
    const offset = px(bubble, "--tasty-tooltip-offset"), tokenWidth = px(bubble, "--tasty-tooltip-max-width");
    const minWidth = px(bubble, "--tasty-tooltip-min-width");
    return offset === null || tokenWidth === null || minWidth === null ? null : { offset, tokenWidth, minWidth };
  };
  const place = ({ offset, tokenWidth, minWidth }) => {
    const a = anchor.getBoundingClientRect();
    const root = document.documentElement;
    const bounds = { width: root.clientWidth, height: root.clientHeight };
    const { placement, align } = settings();
    const key = [a.left, a.top, a.right, a.bottom, bounds.width, bounds.height, placement, align, bubble.textContent].join(",");
    if (key === last) return;
    last = key;
    const mw = tooltipMaxWidth({ anchor: a, bounds, offset, placement, tokenWidth, minWidth });
    bubble.style.maxWidth = mw === null ? "" : mw + "px";
    // Measured at the window's corner, so the room left of the old place does not narrow the wrap.
    bubble.style.left = "0px";
    bubble.style.top = "0px";
    const b = bubble.getBoundingClientRect();
    const p = placeTooltip({ anchor: a, size: { width: b.width, height: b.height }, bounds, offset, placement, align, minWidth });
    bubble.style.left = p.x + "px";
    bubble.style.top = p.y + "px";
  };
  // Judged from the anchor's place, not from the intent: the engine may drop :hover before this frame sees the cover.
  const close = () => {
    const rect = visibleRect(anchor);
    if (rect !== null && !covered(anchor, rect)) { bubble.hidePopover(); return; }
    bubble.style.transition = "none";
    bubble.hidePopover();
    void getComputedStyle(bubble).opacity; // settles the closed style with no transition, before it is given back
    bubble.style.transition = "";
  };
  const update = () => {
    const want = intent();
    const rect = want ? visibleRect(anchor) : null;
    const show = rect !== null && !covered(anchor, rect);
    const m = show ? metrics() : null;
    if (show && m === null) return want; // the tokens cannot be read: nothing is opened or moved this frame
    if (show && !isOpen(bubble)) { last = ""; bubble.showPopover(); place(m); }
    else if (!show && isOpen(bubble)) close();
    else if (show) place(m);
    return want;
  };
  const tick = () => { raf = 0; if (update()) raf = requestAnimationFrame(tick); };
  // An event may arrive before :hover or :focus-within has changed (Firefox sets :hover after pointerenter), so
  // every event is judged at once and again on the next frame.
  const wake = () => { if (raf) return; update(); raf = requestAnimationFrame(tick); };
  const events = ["pointerenter", "pointerleave", "focusin", "focusout"];
  events.forEach((t) => anchor.addEventListener(t, wake));
  // The bubble's own size is not in the key, so a change of it clears the key and the next frame places it again. The
  // border box is watched, padding and border included, since that is the size place() reads with getBoundingClientRect.
  const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => { last = ""; if (isOpen(bubble)) wake(); }) : null;
  if (ro) ro.observe(bubble, { box: "border-box" });
  wake(); // hovered or focused already when it switched to the layer
  return () => {
    events.forEach((t) => anchor.removeEventListener(t, wake));
    if (ro) ro.disconnect();
    if (raf) cancelAnimationFrame(raf);
    if (isOpen(bubble)) bubble.hidePopover();
    bubble.style.left = bubble.style.top = bubble.style.maxWidth = bubble.style.transition = "";
  };
}

// Forced bubbles inside a TooltipBounds box (a gallery Stage): one watcher per box, called the stage here, moves each
// bubble that would start left of the stage's scroll start. It reruns when a bubble, an anchor or the stage changes size, when anything in the stage changes its style,
// class or children (a kit moving its anchor), and when fonts load.
const stages = new Map();
function measureForced(stage, set) {
  const s = stage.getBoundingClientRect();
  const origin = s.left + stage.clientLeft - stage.scrollLeft;
  for (const bubble of set) {
    const r = bubble.getBoundingClientRect();
    if (r.width === 0 && r.height === 0) continue;
    const prev = parseFloat(bubble.style.getPropertyValue("--tooltip-shift")) || 0;
    const natural = r.left - prev;
    const offset = natural < origin ? px(bubble, "--tasty-tooltip-offset") : 0;
    if (offset === null) continue; // the token cannot be read: this bubble is left where it is
    const shift = natural < origin ? origin + offset - natural : 0;
    if (Math.abs(shift - prev) < 0.5) continue;
    if (shift === 0) bubble.style.removeProperty("--tooltip-shift");
    else bubble.style.setProperty("--tooltip-shift", shift + "px");
  }
}
let fontsHooked = false;
const onFonts = () => stages.forEach((e) => e.run());
function forcedTooltip(stage, bubble, anchor) {
  let entry = stages.get(stage);
  if (!entry) {
    const set = new Set();
    entry = { set, anchors: new Set(), raf: 0 };
    entry.run = () => { if (!entry.raf) entry.raf = requestAnimationFrame(() => { entry.raf = 0; measureForced(stage, set); }); };
    entry.ro = new ResizeObserver(entry.run);
    entry.ro.observe(stage);
    entry.mo = new MutationObserver((records) => { if (records.some((r) => !set.has(r.target))) entry.run(); });
    entry.mo.observe(stage, { subtree: true, childList: true, attributes: true, attributeFilter: ["style", "class"] });
    stages.set(stage, entry);
  }
  if (!fontsHooked && document.fonts) {
    fontsHooked = true;
    document.fonts.addEventListener("loadingdone", onFonts);
  }
  entry.set.add(bubble);
  entry.ro.observe(bubble);
  entry.ro.observe(anchor);
  measureForced(stage, entry.set);
  return () => {
    entry.set.delete(bubble);
    entry.ro.unobserve(bubble);
    entry.ro.unobserve(anchor);
    bubble.style.removeProperty("--tooltip-shift");
    if (entry.set.size === 0) {
      entry.ro.disconnect();
      entry.mo.disconnect();
      if (entry.raf) cancelAnimationFrame(entry.raf);
      stages.delete(stage);
      if (stages.size === 0 && fontsHooked) {
        document.fonts.removeEventListener("loadingdone", onFonts);
        fontsHooked = false;
      }
    }
  };
}

export function Tooltip({ content, placement = "top", align = "center", open = false, className = "", children, ...rest }) {
  ensureCss();
  const anchorRef = useRef(null);
  const bubbleRef = useRef(null);
  const [layer, setLayer] = useState(false);
  const bounds = useContext(TooltipBounds);
  const settings = useRef({ placement, align });
  settings.current = { placement, align };

  useIsoLayoutEffect(() => { setLayer(!open && canPopover()); }, [open]);

  useIsoLayoutEffect(() => {
    const anchor = anchorRef.current, bubble = bubbleRef.current;
    if (!anchor || !bubble) return undefined;
    if (layer && !open) return liveTooltip(anchor, bubble, () => settings.current);
    if (open && bounds && bounds.contains(anchor) && typeof ResizeObserver !== "undefined") return forcedTooltip(bounds, bubble, anchor);
    return undefined;
  }, [layer, open, bounds]);

  const cls = ["tasty-tooltip", `tasty-tooltip--${placement}`, align === "end" ? "tasty-tooltip--align-end" : "",
    layer && !open ? "tasty-tooltip--layer" : "", open ? "is-open" : "", className].filter(Boolean).join(" ");
  return (
    <span ref={anchorRef} className={cls} {...rest}>
      {children}
      <span ref={bubbleRef} className="tasty-tooltip__bubble" role="tooltip" {...(layer && !open ? { popover: "manual" } : {})}>{content}</span>
    </span>
  );
}
