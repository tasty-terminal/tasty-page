// The page Tasty shows in the browser when a Tasty Hub sign-in ends (2026-12-23). hub_sign_in.html is the whole page, one
// file with nothing loaded from outside: the app puts it out as it is, with {lang}, {result}, {title} and {body} filled.
// result: done · denied (canceled or not approved) · failed. lang: the language Tasty runs in, not the browser's, so the
// page reads as the app the user goes back to. The theme follows the browser (prefers-color-scheme).
import template from "./hub_sign_in.html?raw";
import { sh } from "../overlays/settings_hub_copy.js";

const text = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const signInPage = (result, lang = "en") => template
  .replaceAll("{lang}", lang).replaceAll("{result}", result)
  .replaceAll("{title}", () => text(sh(`page_${result}_title`, lang))).replaceAll("{body}", () => text(sh(`page_${result}_body`, lang)));
