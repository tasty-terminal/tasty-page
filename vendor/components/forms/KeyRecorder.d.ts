import * as React from "react";

export interface KeyRecorderLabels {
  /** The empty slot's word ("None"). */
  empty?: string;
  /** The prompt while recording ("Press a key…"). */
  recording?: string;
  /** The button's name while a key is set or invalid ("Clear"). */
  clear?: string;
  /** The button's name while recording ("Cancel"). */
  cancel?: string;
  /** The slot's tooltip when it is not recording ("Click, then press a key"). */
  record?: string;
}

export interface KeyRecorderProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "onChange"> {
  /** The key as the setting keeps it: modifiers, then the key, joined by "+" ("ctrl+c", "escape", "f5"). "" = none. */
  value?: string;
  /** The saved value does not parse: shown as written, with the danger edge. The line that says so is the host's. */
  invalid?: boolean;
  /** Own the recording state from outside (gallery frames, or a host that allows one record at a time). Passed (true
   * or false), the host owns it and hears onRecordingChange; left out, the component owns it. */
  recording?: boolean;
  /** The window's OS, for the modifier names a key event records: on macOS Command is alt and Option is option. */
  os?: "windows" | "macos" | "linux";
  /** Another record is waiting: disabled box and ink, no button, no click. */
  disabled?: boolean;
  /** The keycap text for a set value, as the window draws keys for its OS. Defaults to the value itself. */
  format?: (value: string) => string;
  /** The slot height (a CSS length). kb-record-height unless the host line is 28 (kb-plugin-record-height). */
  height?: string;
  /** Copy, in the host's language. */
  labels?: KeyRecorderLabels;
  /** A new value: the recorded key, or "" after Clear. */
  onChange?: (value: string) => void;
  onRecordingChange?: (recording: boolean) => void;
}

/**
 * Records one key, bare or with modifiers, Escape included. Clear and Cancel are the button after the slot, never a key.
 */
export function KeyRecorder(props: KeyRecorderProps): JSX.Element;

/** A keydown event as the value KeyRecorder keeps, or null for a modifier pressed alone. */
export function keyEventValue(e: KeyboardEvent | React.KeyboardEvent, os?: "windows" | "macos" | "linux"): string | null;
