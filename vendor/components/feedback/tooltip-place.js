/**
 * Where a hovered Tooltip bubble goes in the window. Pure: no DOM, so the rule can be tested on its own.
 *
 * Coordinates are window (viewport) pixels. anchor is the anchor's rect, size the bubble's, bounds the window's
 * size, offset the gap between anchor and bubble (--tasty-tooltip-offset).
 *
 * Candidates: top, then bottom, for placement "top"; any other placement keeps its own side. On each candidate the
 * cross axis is aligned first (centre, or end edge on the anchor's end edge for align "end") and clamped to the
 * window, then the main axis must fit the window. The first that fits wins. When none fits, the first candidate is
 * used with its main axis clamped to the window. An axis on which the bubble is larger than the window starts at 0.
 * The app draws the same window clamp with no offset; the top → bottom order for every top anchor is the web's own
 * choice, as the web has no native content to avoid.
 */

const clamp = (v, size, room) => (size >= room ? 0 : Math.min(Math.max(v, 0), room - size));

export function tooltipCandidates(placement) {
  return placement === "top" ? ["top", "bottom"] : [placement];
}

function onSide(side, { anchor, size, bounds, offset, align }) {
  const vertical = side === "top" || side === "bottom";
  if (vertical) {
    const cross = align === "end" ? anchor.right - size.width : (anchor.left + anchor.right) / 2 - size.width / 2;
    const x = clamp(cross, size.width, bounds.width);
    const y = side === "top" ? anchor.top - offset - size.height : anchor.bottom + offset;
    return { side, x, y, fits: y >= 0 && y + size.height <= bounds.height };
  }
  const cross = align === "end" ? anchor.bottom - size.height : (anchor.top + anchor.bottom) / 2 - size.height / 2;
  const y = clamp(cross, size.height, bounds.height);
  const x = side === "left" ? anchor.left - offset - size.width : anchor.right + offset;
  return { side, x, y, fits: x >= 0 && x + size.width <= bounds.width };
}

export function placeTooltip({ anchor, size, bounds, offset = 0, placement = "top", align = "center" }) {
  const options = tooltipCandidates(placement).map((side) => onSide(side, { anchor, size, bounds, offset, align }));
  const hit = options.find((o) => o.fits);
  if (hit) return { side: hit.side, x: hit.x, y: hit.y };
  const first = options[0];
  const vertical = first.side === "top" || first.side === "bottom";
  return vertical
    ? { side: first.side, x: first.x, y: clamp(first.y, size.height, bounds.height) }
    : { side: first.side, x: clamp(first.x, size.width, bounds.width), y: first.y };
}

/**
 * The width the bubble may wrap to, or null for the token width. Above or below the anchor that is the window less
 * an offset on each side; beside it, the room on that side less the offset.
 */
export function tooltipMaxWidth({ anchor, bounds, offset = 0, placement = "top", tokenWidth }) {
  const room = placement === "left" ? anchor.left - offset
    : placement === "right" ? bounds.width - anchor.right - offset
    : bounds.width - 2 * offset;
  const w = Math.max(0, Math.floor(room));
  return w < tokenWidth ? w : null;
}
