import React from "react";
import { Icon } from "../core/Icon.jsx";
import { IconButton } from "../core/IconButton.jsx";

/**
 * Tasty KeyRecorder — records one key, with or without modifiers, as the value a setting sends or binds.
 *
 * It draws the Keybindings record slot (the app's kb_record_slot: kb-record-width, the row's height, 1px kb-record
 * border, surface-raised fill, mono caption) and widens what the slot takes. The shortcut slots refuse a letter key with
 * no modifier and read Escape as "clear"; this one takes every key the keyboard sends: a bare key (q, Enter, Tab, F5),
 * a key with modifiers (ctrl+c) and Escape itself. A modifier pressed alone is not a key: the slot keeps waiting.
 * Because every key is a value here, clearing and cancelling are not keys: the button after the slot does them.
 *
 * States: empty (the None slot, no button) · recording (the prompt, a focus edge, the Cancel button) · set (the key in
 * the window's keycap form, the Clear button) · invalid (a saved value that does not parse, as written, with the danger
 * edge and the Clear button; the line under it is the host's) · disabled (another record is waiting: disabled box and
 * ink, no button, takes no click). The button keeps its room in every state, so the slot never moves.
 *
 * The component draws what it is given: value is the key as written ("ctrl+c", "escape"), format turns it into the
 * keycap the window draws (the kit passes bindingKeycap for the window's OS), and labels hold the copy, so the
 * host's language reads through. height: the slot height, kb-record-height unless a host line of 28 passes its own
 * (as the Plugins subtab does with kb-plugin-record-height). os: the window's OS, for the modifier names a key event
 * records (macOS Command → alt, Option → option, as the shortcut slots keep them). recording: pass it (true or false)
 * to own the record from the host, or leave it out and the component owns it. Live, a click (or Enter or Space while it has focus)
 * starts recording, and the next non-modifier key is the value. Leaving the slot or pressing Cancel ends recording and keeps the old value.
 */

const CSS = `
.tasty-keyrec { display: inline-flex; align-items: center; gap: var(--tasty-space-xs); }
.tasty-keyrec__slot {
  height: var(--tasty-kb-record-height); min-width: var(--tasty-kb-record-width); box-sizing: border-box;
  display: inline-flex; align-items: center; justify-content: center; padding: 0 var(--tasty-space-sm);
  border: var(--tasty-border-width) solid var(--tasty-kb-record-border); border-radius: var(--tasty-radius);
  background: var(--tasty-surface-raised); color: var(--tasty-text-primary);
  font-family: var(--tasty-font-mono); font-size: var(--tasty-font-size-caption); white-space: nowrap; cursor: pointer;
}
.tasty-keyrec__slot:hover { border-color: var(--tasty-kb-record-border-hover); }
.tasty-keyrec__slot--empty { color: var(--tasty-kb-record-empty-fg); font-family: var(--tasty-font-ui); }
.tasty-keyrec__slot--recording, .tasty-keyrec__slot--recording:hover {
  border-color: var(--tasty-border-focus); color: var(--tasty-text-muted-raised); font-family: var(--tasty-font-ui); }
.tasty-keyrec__slot--invalid, .tasty-keyrec__slot--invalid:hover { border-color: var(--tasty-kb-plugin-error-fg); }
.tasty-keyrec__slot[disabled], .tasty-keyrec__slot[disabled]:hover {
  background: var(--tasty-state-disabled-fill); border-color: var(--tasty-state-disabled-border);
  color: var(--tasty-state-disabled-fg); cursor: default; pointer-events: none; }
.tasty-keyrec__room { visibility: hidden; }
`;

let injected = false;
function ensureCss() {
  if (injected || typeof document === "undefined") return;
  const el = document.createElement("style");
  el.id = "tasty-keyrec-css";
  el.textContent = CSS;
  document.head.appendChild(el);
  injected = true;
}

const MODIFIER_KEYS = ["Control", "Shift", "Alt", "Meta", "OS", "Super", "Hyper", "Fn", "FnLock", "CapsLock", "NumLock", "ScrollLock", "AltGraph"];
const NAMED = { " ": "space", Escape: "escape", Enter: "enter", Tab: "tab", Backspace: "backspace", Delete: "delete",
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", PageUp: "pageup", PageDown: "pagedown",
  Home: "home", End: "end", Insert: "insert" };
// Punctuation keys by their physical position (KeyboardEvent.code), as the app's capture names them, so a modifier
// that changes the character (Shift, Option) still records the key: Option+/ is option+/, Shift+= is shift+=.
const CODE_KEYS = { Minus: "minus", Equal: "=", Comma: ",", Period: ".", Semicolon: ";", BracketLeft: "[", BracketRight: "]",
  Backslash: "\\", Backquote: "`", Slash: "/" };

// A key event as the value the setting keeps: modifiers in the app's order (ctrl, alt, option, shift), then the key.
// The modifier names follow the app's key mapping per OS, as the shortcut slots store them: on macOS Command is alt and
// Option is option; elsewhere Alt is alt and Win / Super is option. Returns null for a modifier pressed alone.
function keyEventValue(e, os) {
  if (MODIFIER_KEYS.includes(e.key)) return null;
  let key = NAMED[e.key] ?? (/^F\d{1,2}$/.test(e.key) ? e.key.toLowerCase() : null);
  if (key == null && e.code && CODE_KEYS[e.code]) key = CODE_KEYS[e.code];
  if (key == null) key = e.code && /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.code && /^Digit\d$/.test(e.code) ? e.code.slice(5) : String(e.key).toLowerCase();
  const mods = [];
  if (e.ctrlKey) mods.push("ctrl");
  const mac = os === "macos";
  if (mac ? e.metaKey : e.altKey) mods.push("alt");
  if (mac ? e.altKey : e.metaKey) mods.push("option");
  if (e.shiftKey) mods.push("shift");
  return [...mods, key].join("+");
}

const DEFAULT_LABELS = { empty: "None", recording: "Press a key…", clear: "Clear", cancel: "Cancel", record: "Click, then press a key" };

export function KeyRecorder({
  value = "",
  invalid = false,
  recording: recordingProp,
  disabled = false,
  os,
  format = (v) => v,
  height,
  labels: labelsProp,
  onChange,
  onRecordingChange,
  className = "",
  style,
  ...rest
}) {
  ensureCss();
  const labels = { ...DEFAULT_LABELS, ...labelsProp };
  // One owner for recording: a host that passes recording (true or false) owns it and hears onRecordingChange; with
  // no recording prop the component keeps its own. Never both, so the first key or Cancel ends the record at once.
  const controlled = recordingProp !== undefined;
  const [recordingState, setRecordingState] = React.useState(false);
  const recording = controlled ? !!recordingProp : recordingState;
  const setRecording = (on) => { if (!controlled) setRecordingState(on); onRecordingChange && onRecordingChange(on); };
  const state = disabled ? "disabled" : recording ? "recording" : invalid && value ? "invalid" : value ? "set" : "empty";

  const onKeyDown = (e) => {
    if (!recording) return;
    // Every key belongs to the record while it waits: Escape, Tab and Enter included, so none closes, moves focus or
    // presses a button behind it.
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    const v = keyEventValue(e, os);
    if (v == null) return;
    setRecording(false);
    onChange && onChange(v);
  };
  const text = state === "empty" ? labels.empty : state === "recording" ? labels.recording : state === "set" ? format(value) : value;
  const button = state === "recording" ? { label: labels.cancel, run: () => setRecording(false) }
    : state === "set" || state === "invalid" ? { label: labels.clear, run: () => onChange && onChange("") } : null;

  return (
    <span className={["tasty-keyrec", className].filter(Boolean).join(" ")} style={style} data-keyrec-state={state} {...rest}>
      <button type="button" className={`tasty-keyrec__slot tasty-keyrec__slot--${state}`} disabled={disabled} style={height ? { height } : undefined}
        title={state === "recording" ? undefined : labels.record} aria-pressed={recording}
        onClick={() => !recording && setRecording(true)} onKeyDown={onKeyDown} onBlur={() => recording && setRecording(false)}>
        {text}
      </button>
      <IconButton size="sm" className={button ? "" : "tasty-keyrec__room"} aria-hidden={button ? undefined : true} tabIndex={button ? undefined : -1}
        title={button ? button.label : undefined} aria-label={button ? button.label : undefined}
        onMouseDown={(e) => e.preventDefault()} onClick={() => button && button.run()}>
        <Icon name="close" />
      </IconButton>
    </span>
  );
}

export { keyEventValue };
