// Tasty Gallery — Overlays · Windows › the toast raised once when the computer's time zone can't be read.
// Copy: ui_kits/terminal/overlays/time_zone_copy.js (toast.time_zone_unread, four languages).
import React from "react";
import { Toast } from "../../components/index.js";
import { Spec, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { TIME_ZONE_LANGS, tzc } from "../../ui_kits/terminal/overlays/time_zone_copy.js";
import { MainCorner } from "./settings-font.jsx";

const col = (children) => <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", minWidth: 0 }}>{children}</div>;
const Card = ({ lang = "en", label }) => (
  <div lang={lang} style={{ display: "flex", minWidth: 0 }}>
    <MainCorner label={label}><Toast variant="warning">{tzc("toast.time_zone_unread", lang)}</Toast></MainCorner>
  </div>
);

export function TimeZoneToastSpec() {
  return (
    <Spec id="time-zone-unread-toast" title="Time zone not read toast"
      when={<>When Tasty can't read the computer's time zone it shows every time in UTC. It says so <b>once per run</b>, with one toast in the main window the first time the zone can't be read, which is at startup. It is the <b>warning</b> card, like the rejected font notice, because Tasty keeps running and only the zone it shows times in is off. Nothing is raised again in that run, however often the zone is asked for and fails again. The next run raises it again if the zone still can't be read, since the fault is the computer's and may have been fixed. The card goes with the toast duration like any toast, so the state stays where it can be checked: the time format row in Settings › General shows <code>UTC</code> as the zone, with a warning callout of the same words (<a href="../explorer-ops/#time-format-setting-settings-general-general">Explorer file ops › Time format setting</a>). There is no action button. A zone that was read, including <code>UTC</code> itself and a zone with no IANA name, raises nothing.</>}>
      <Views>
        <View name="time-zone-toast-en" label="en — at startup, in the main window" wide>
          <ThemePair render={() => col(<Card label="once per run" />)} />
        </View>
        <View name="time-zone-toast-languages" label="Every language" wide>
          <ThemePair render={() => col(TIME_ZONE_LANGS.map((lang) => <Card key={lang} lang={lang} label={lang} />))} />
        </View>
      </Views>
      <Meta
        specs={[
          ["card", "Toast variant warning, which is ToastKind::Warning in the app · rail and body, no icon, no hint, no button"],
          ["text", <><code>toast.time_zone_unread</code>, no value filled in</>],
          ["raised", "the first time in a run that the computer's time zone can't be read, which is at startup"],
          ["once", "per run · not raised again in that run · raised again the next run if the zone still can't be read · nothing is stored"],
          ["not raised", "a zone that was read: an IANA name, UTC, a zone with no IANA name"],
          ["lifetime", "overlay.toast_duration_ms, unchanged (default 2000 ms)"],
          ["after the card", "Settings › General, time format row: zone UTC and a warning callout with props_time_zone_unread, the same words"],
          ["position", "main window stack, toast-stack-offset-bottom"],
          ["long text", "wraps inside toast-max-width · the card grows up from its bottom anchor, never wider"],
        ]}
        tokens={[{ tok: "--tasty-accent-warning", use: "rail", color: "var(--tasty-toast-accent-warning)" }, { tok: "--tasty-toast-max-width", use: "card cap" }, { tok: "--tasty-toast-stack-offset-bottom", use: "main window offset" }]} />
      <Note><b>Copy.</b> <code>toast.time_zone_unread</code>: {TIME_ZONE_LANGS.map((l) => l + " “" + tzc("toast.time_zone_unread", l) + "”").join(" · ")}. It names what happened and what Tasty does instead, and asks nothing: the fix is in the computer's settings, not in Tasty's. Its danger sibling, ToastKind::Error, is for an action that failed, which this isn't. No token and no toast kind was added.</Note>
      <Dont><b>Don't</b> raise it again each time a time is drawn, or add a button to it: the time format row in Settings keeps the state for as long as it lasts.</Dont>
    </Spec>
  );
}
