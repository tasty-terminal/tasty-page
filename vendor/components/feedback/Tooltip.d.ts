import * as React from "react";

export interface TooltipProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Bubble content — short, terse copy (1–3 sentences). */
  content?: React.ReactNode;
  /**
   * Bubble position relative to the anchor. A hovered left or right bubble whose side has less room than
   * --tasty-tooltip-min-width goes above the anchor, then below.
   */
  placement?: "top" | "bottom" | "left" | "right";
  /** Cross-axis alignment: centred on the anchor, or the bubble's end edge on the anchor's end edge. */
  align?: "center" | "end";
  /**
   * Force the bubble visible (for specimens / always-on demos). Drawn in place, next to the anchor. Inside a
   * TooltipBounds box it does not start left of the box's scroll start.
   */
  open?: boolean;
  /** The anchor the tooltip explains (a HelpHint, label, or icon). */
  children?: React.ReactNode;
}

/**
 * Hover/focus bubble that explains its anchor. Opaque raised card, 1px edge,
 * popover lift, no arrow. Shows on anchor hover or keyboard focus-within after
 * a short delay; minimal fade (suppressed under reduced-motion). A hovered bubble
 * opens in the top layer, above every surface, placed and clamped to the window,
 * and is placed again when its own size changes. It leaves without the fade when
 * its anchor is clipped or covered. A left or right one with less room than
 * --tasty-tooltip-min-width goes above, then below.
 */
export function Tooltip(props: TooltipProps): JSX.Element;
