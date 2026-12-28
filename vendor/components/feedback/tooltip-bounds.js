import { createContext } from "react";

/**
 * The box a forced (`open`) Tooltip bubble must not start left of: a DOM element, or null for no box. Whoever draws
 * the box provides it, and the Tooltip moves its bubble right to the box's scroll start plus the offset. A null
 * provider inside a box leaves the bubbles under it where they are.
 */
export const TooltipBounds = createContext(null);
