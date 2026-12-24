// Android part: words that must not be seen by others. SecretField is a field for a passphrase: a form's field, or a
// popup's when it is bare, with its characters as dots and a button at its end that shows them. The same field serves the
// Hub passphrase and an SSH key's passphrase. It starts hidden each time it opens. RecoveryKey is the one place a recovery
// key is shown: mono, in groups of four, parted between lines only after a group's dash.
//
// Neither blocks a screen capture: a picture of the key is one more way to keep it. What the app copies from here is
// marked as sensitive, so Android hides it in its own clipboard preview.
import React from "react";
import { Icon } from "../../components/index.js";
import { FormField } from "./form.jsx";

const v = (name) => `var(--tasty-${name})`;

export const SECRET_TOKENS = [
  ["android-popup-row-height", "size-48", "The field, and the square target of Show at its end"],
  ["icon-size-md", "", "The eye glyph"],
  ["font-mono", "", "The text while it shows, and the recovery key, so that like letters differ"],
  ["android-popup-font-size", "font-size-max", "The recovery key"],
  ["bg-sidebar", "", "The recovery key's ground, inside a border-default edge"],
];

// shown: the characters show. words: { show, hide }, the button's content description. The rest is FormField's.
export function SecretField({ value = "", shown = false, words, pressed, ...field }) {
  return (
    <FormField {...field} mono={shown} value={shown ? value : "•".repeat([...value].length)}
      end={(
        <span role="button" aria-label={shown ? words.hide : words.show} style={{ flex: "none", marginLeft: "auto", marginRight: `calc(-1 * ${v("input-padding-x")})`, width: v("android-popup-row-height"), height: v("android-popup-row-height"),
          display: "inline-flex", alignItems: "center", justifyContent: "center", color: v("icon-button-fg"), background: pressed ? v("overlay-active") : "transparent" }}>
          <Icon name={shown ? "eyeOff" : "eye"} size={v("icon-size-md")} />
        </span>
      )} />
  );
}

export function RecoveryKey({ value, label }) {
  const groups = value.split("-");
  return (
    <div role="group" aria-label={label} style={{ flex: "none", margin: `0 ${v("android-popup-padding-x")} ${v("space-md")}`, padding: `${v("space-md")} ${v("space-sm")}`, display: "flex", flexWrap: "wrap", justifyContent: "center", background: v("bg-sidebar"),
      border: `${v("border-width")} solid ${v("border-default")}`, borderRadius: v("radius"), fontFamily: v("font-mono"), fontSize: v("android-popup-font-size"), lineHeight: v("line-height-ui"), color: v("text-primary"), userSelect: "text" }}>
      {groups.map((g, i) => <span key={i} style={{ whiteSpace: "nowrap" }}>{g}{i < groups.length - 1 ? "-" : ""}</span>)}
    </div>
  );
}
