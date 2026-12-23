import React from "react";
import { Icon } from "../core/Icon";
import { IconButton } from "../core/IconButton";
import { Input } from "./Input";

/**
 * Tasty SecretInput: an Input whose text is masked, with a button that shows it (2026-12-23).
 *
 * The field is the shared Input with every state it has (focus, invalid, disabled). Each character draws as one dot,
 * and the caret, selection and paste work as in any Input. The button sits after the field, outside its box, as the
 * Passkeys rows place theirs, so the field keeps the Input contract and the button the IconButton contract.
 *
 * reveal: starts hidden every time the field opens and is not remembered. Hiding or showing keeps the text and the
 *   focus where they are. The button stays enabled while the field is invalid, and is disabled with the field.
 * Copy and cut are off while the text is hidden, as in an OS password field.
 */
export function SecretInput({ showLabel = "Show password", hideLabel = "Hide password", revealed, defaultRevealed = false, onReveal, disabled = false, style, ...rest }) {
  const [own, setOwn] = React.useState(defaultRevealed);
  const shown = revealed ?? own;
  const label = shown ? hideLabel : showLabel;
  const toggle = () => { setOwn(!shown); if (onReveal) onReveal(!shown); };
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)", minWidth: 0, ...style }}>
      <Input block type={shown ? "text" : "password"} autoComplete="off" spellCheck={false} disabled={disabled} {...rest} />
      <IconButton aria-label={label} title={label} aria-pressed={shown} disabled={disabled} onClick={toggle}><Icon name={shown ? "eyeOff" : "eye"} /></IconButton>
    </div>
  );
}
