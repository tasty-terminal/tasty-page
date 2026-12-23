import * as React from "react";
import { InputProps } from "./Input";

export interface SecretInputProps extends Omit<InputProps, "type" | "block" | "readOnly" | "addon"> {
  /** Style of the row that holds the field and its button. A width here is the whole row. */
  style?: React.CSSProperties;
  /** Name and tooltip of the button while the text is hidden. */
  showLabel?: string;
  /** Name and tooltip of the button while the text is shown. */
  hideLabel?: string;
  /** Whether the text is shown. Leave out to let the field keep its own state, hidden at first. */
  revealed?: boolean;
  /** The first state when revealed is left out. */
  defaultRevealed?: boolean;
  /** Called with the next state when the button is pressed. */
  onReveal?: (shown: boolean) => void;
}

/**
 * Masked text field for a password, with a show and hide button after it.
 */
export function SecretInput(props: SecretInputProps): JSX.Element;
