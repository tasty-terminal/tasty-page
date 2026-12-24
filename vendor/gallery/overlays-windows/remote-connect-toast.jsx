// Tasty Gallery — Overlays · Windows › Add remote workspace › the toast after a failed Connect.
// Copy: ui_kits/terminal/overlays/remote_connect_toast_copy.js (base sentence, force-detached reason, the length rule)
// and remote_row_copy.js (the remote.row.reason.* sentences the saved row's connection popup also shows).
import React from "react";
import { Toast } from "../../components/index.js";
import { Spec, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { REMOTE_CONNECT_TOAST_LANGS, connectFailedToast, connectFailedReason } from "../../ui_kits/terminal/overlays/remote_connect_toast_copy.js";
import { MainCorner } from "./settings-font.jsx";

const PROFILE = "host";
// longer than the 26 characters an en target_changed reason has room for, so the reason is shortened
const LONG_PROFILE = "build-farm-eu-west-2-staging-mirror";
const REMOTE_NUMBER = "3";
// stands for an error with no translation; sample text, not app copy
const RAW_SAMPLE = "connection refused";

const text = (kind, lang, arg) => connectFailedToast(lang, connectFailedReason(kind, lang, arg));
const col = (children) => <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)", minWidth: 0 }}>{children}</div>;
const Card = ({ lang = "en", label, children }) => (
  <div lang={lang} style={{ display: "flex", minWidth: 0 }}>
    <MainCorner label={label}><Toast variant="danger">{children}</Toast></MainCorner>
  </div>
);

export function RemoteConnectToastSpec() {
  return (
    <Spec id="remote-connect-failed-toast" title="Connect failed toast"
      when={<>A connection this popup hands over to be installed, and that then fails, raises one toast in the window where Connect was pressed, or, when the attempt took over a saved row, in the window that has that row: the <b>danger</b> card, because an action the user took failed. Two presses hand one over: <b>Connect</b> on a remote workspace in the list, and <b>Create &amp; connect</b> once the workspace was created and the connection went on (a creation that fails stays in the popup, on its row). Its text is the base sentence followed by the reason in parentheses. Three reasons are sentences the saved row's connection popup also uses (Layouts › a saved remote workspace): target changed, incompatible, and a mirror of a mirror. Any other error is shown as its own text, and a ready connection the remote Tasty force-detached before it was installed has words of its own. A saved row the attempt took over reports the same failure by itself, in its own words for those last two. The card is not raised when that window was closed or shows another View by then. Attempts the user did not start here raise none: a saved row connecting or reconnecting on its own, an automatic attach, a request over IPC. One Connect here raises none either: when the chosen remote workspace has a saved row that still holds its screen from this run (connecting, or dropped with its last screen kept), Connect becomes that row's own reconnect and moves to that row, and a failure shows in the row's connection popup only.</>}>
      <Views>
        <View name="remote-connect-toast-reasons" label="Every reason, en — profile host, remote workspace number 3" wide>
          <ThemePair render={() => col(<>
            <Card label="target_changed · the longest reason">{text("target_changed", "en", PROFILE)}</Card>
            <Card label="incompatible">{text("incompatible", "en", PROFILE)}</Card>
            <Card label="chain · filled with the remote workspace number">{text("chain", "en", REMOTE_NUMBER)}</Card>
            <Card label="force-detached before the connection was installed">{text("force_detached", "en")}</Card>
            <Card label="any other error · its own text, not translated (sample text)">{connectFailedToast("en", RAW_SAMPLE)}</Card>
          </>)} />
        </View>
        <View name="remote-connect-toast-languages" label="Every language — the longest reason and the shortest" wide>
          <ThemePair render={() => col(REMOTE_CONNECT_TOAST_LANGS.flatMap((lang) => [
            <Card key={lang + "t"} lang={lang} label={lang + " · target_changed"}>{text("target_changed", lang, PROFILE)}</Card>,
            <Card key={lang + "f"} lang={lang} label={lang + " · force-detached"}>{text("force_detached", lang)}</Card>,
          ]))} />
        </View>
        <View name="remote-connect-toast-shortened" label="Shortened — en target_changed with a 35-character profile name, 200 characters in all" wide>
          <ThemePair render={() => col(<>
            <Card label={"profile " + LONG_PROFILE + " · the reason loses its middle"}>{text("target_changed", "en", LONG_PROFILE)}</Card>
          </>)} />
        </View>
      </Views>
      <Meta
        specs={[
          ["card", "Toast variant danger, which is ToastKind::Error in the app · rail and body, no icon, no hint, no button"],
          ["text", <>base sentence <code>attach.toast.mirror_connect_failed</code> + space + the reason in parentheses</>],
          ["reason", <><code>remote.row.reason.target_changed</code> and <code>remote.row.reason.incompatible</code>, filled with the profile name · <code>remote.row.reason.chain</code>, filled with the remote workspace number · <code>cli.attach.force_detached</code> when the remote Tasty force-detached a ready connection before it was installed · any other error: its own text, in the language it came in · the first three are also the saved row's sentences; the last two are the toast's alone</>],
          ["unknown profile name", "filled as ?"],
          ["length", "200 characters at most · only the reason is shortened, in its middle, with one … (about a third of what fits before it, the rest after it) · the base sentence and the parentheses stay whole"],
          ["shortened from", "a profile name longer than 26 characters in en, 106 in ko and ja, 141 in zh-Hans, for target_changed, the longest reason"],
          ["long text", "wraps inside toast-max-width · the card grows down, never wider"],
          ["once", "one request per failed attempt · requests with the same text coalesce, as for any toast"],
          ["scope", "Window: the window where Connect was pressed · when the attempt took over a saved row: the window that has that row, which can be another window · not raised when that window was closed or shows another View"],
          ["raised for", "a connection the popup handed over to be installed: Connect on a listed remote workspace · Create & connect after the workspace was created"],
          ["not raised", "a saved row's own attempts (opened, on screen, reconnecting), an automatic attach, a request over IPC · Connect on a remote workspace whose saved row still holds its screen from this run: it becomes that row's reconnect and moves to the row, and a failure shows in the row's connection popup only"],
          ["with a saved row", "when the attempt had taken over a saved row, the row reports the same failure by itself: its mark, its tooltips and its connection popup (Layouts › a saved remote workspace) · target_changed, incompatible and chain read the same in both · for any other error the row shows the reason it sorts the error into, so its sentence can differ from the error text in the card · after a force-detach before the connection was installed the row takes its force-detached form, not a failed reason · a failure does not switch to the row: its mark and tooltips are in that window with the card, its connection popup only when the row is the active workspace there, and the card draws above that popup · the toast answers the press, the row keeps its notice after the card is gone"],
          ["position", "the toast stack of the window in scope, as any Window toast · drawn here in the main window's corner, toast-stack-offset-bottom"],
        ]}
        tokens={[{ tok: "--tasty-toast-accent-danger", use: "rail", color: "var(--tasty-toast-accent-danger)" }, { tok: "--tasty-toast-max-width", use: "card cap" }, { tok: "--tasty-toast-stack-offset-bottom", use: "main window offset" }]} />
      <Note><b>Copy.</b> <code>attach.toast.mirror_connect_failed</code> and <code>cli.attach.force_detached</code> are existing app keys, copied as they are into <code>ui_kits/terminal/overlays/remote_connect_toast_copy.js</code>, four languages each. The <code>remote.row.reason.*</code> sentences stay in <code>remote_row_copy.js</code>. The toast adds no words of its own. The shortened frame follows the app's length rule, so its cut points are the ones the app gives for this text. No token and no toast kind was added.</Note>
      <Dont><b>Don't</b> shorten the base sentence or drop the parentheses to make room. The base says what failed in every language; the reason is the part that can lose its middle.</Dont>
    </Spec>
  );
}
