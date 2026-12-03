// App strings of the Android Settings page and its first setting, the app language. The same form as remote.js: the
// one source the Android app copies into its string resources, English set here by the design, a key per resource
// name, %1$s the resource's own argument mark.
//
// The names of the languages are values, not copy, and are never translated: each language shows under its own name
// on every screen language. They are in LANGUAGE_NAMES, in the order the list shows them, after System default. The
// tag is the stored value's name, the same as the desktop's general.language.
import { fill, pick } from "./remote.js";

export const LANGUAGE_NAMES = [
  ["en", "English"],
  ["ja", "日本語"],
  ["ko", "한국어"],
  ["zh-Hans", "简体中文"],
];

export const SETTINGS_STRINGS = {
  // The Tasty menu
  menu_settings: { en: "Settings" },

  // The Settings page
  settings_title: { en: "Settings" },
  settings_general_heading: { en: "General" },

  // The language setting
  settings_language: { en: "Language" },
  settings_language_popup_title: { en: "Language" },
  settings_language_system: { en: "System default", note: "The choice that follows the device language. Android's own app language screen uses the same words" },
  settings_language_using: { en: "Using %1$s", note: "Detail line of the Language row when the stored choice does not name the language on screen: System default, or a value not in the list", args: ["name of the language on screen, in its own words"] },
  settings_language_missing: { en: "%1$s (not found)", note: "A stored value that is not one of the choices, on the row and as the last row of the list", args: ["stored value"] },
};

// One string, with its arguments put in.
export function st(key, ...args) {
  const entry = SETTINGS_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  return fill(pick(entry.en, args[0]), args);
}

// The same string in another language from a table of the same shape, for the length frames. Falls back to en.
export function stIn(table, lang, key, ...args) {
  const row = table[key];
  const value = lang === "en" || !row || !row[lang] ? SETTINGS_STRINGS[key].en : row[lang];
  return fill(pick(value, args[0]), args);
}
