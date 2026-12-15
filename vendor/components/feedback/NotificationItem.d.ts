import * as React from "react";
import { NotificationLevel } from "./NotificationBadge";

export type NotificationSourceKind = "surface" | "workspace" | "plugin" | "host" | "none";

/** The row's fixed words in one language. sourcePlugin holds the plugin ID at {}. English when omitted. */
export interface NotificationItemLabels {
  jump?: string; markRead?: string; more?: string; less?: string; closed?: string; sourceClosed?: string;
  sourcePlugin?: string; sourceHost?: string; sourceNone?: string;
}

export interface NotificationItemProps extends React.HTMLAttributes<HTMLDivElement> {
  level?: NotificationLevel;
  title?: string;
  /** Full body. Clamped to 2 lines (3 when wide); "More" appears only when cut. */
  body?: string;
  /** surface: "workspace › #id". workspace: its name. plugin: the bare plugin ID. host and none: not read, the labels give the words.
   *  Kept after the source closes so the record stays readable. */
  source?: string;
  /** What raised the notification. Only surface (default) and workspace have Jump; the others hide it. */
  sourceKind?: NotificationSourceKind;
  /** Source workspace/surface is gone → "· closed" tag, Jump disabled ("Source closed"). */
  sourceClosed?: boolean;
  /** Elapsed time, e.g. "2m", "1h", "3d". */
  time?: string;
  unread?: boolean;
  /** Body shown in full and wrapping. Caller marks the item read when it expands. */
  expanded?: boolean;
  /** Fullscreen stage — body clamp 3 lines. */
  wide?: boolean;
  /** Keyboard selection / forced states for specimens. */
  selected?: boolean;
  hover?: boolean;
  labels?: NotificationItemLabels;
  /** Force the tooltip of the source line, or of a closed source's Jump, for specimens. */
  tipOpen?: "source" | "jump";
  onToggle?: (e: React.MouseEvent) => void;
  onMarkRead?: (e: React.MouseEvent) => void;
  onJump?: (e: React.MouseEvent) => void;
}

/** One notifications-list row: level glyph · title · time · unread dot / body / source · mark read · Jump. */
export function NotificationItem(props: NotificationItemProps): JSX.Element;
