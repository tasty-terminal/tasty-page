// The Hub passphrase and the recovery key, under Settings › Import and export › Tasty Hub. One passphrase locks the three
// slots of an account. A recovery key, shown once, opens them when it is forgotten. How the keys are made and kept is the
// product's; this section draws the pages. Every step that makes a recovery key ends on the same page.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Band, FrameButton, Reason } from "../parts/feedback.jsx";
import { Form, FormBar, FormField } from "../parts/form.jsx";
import { PopupButton } from "../parts/input-popup.jsx";
import { ListRow, RowCheck } from "../parts/list-row.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { ProgressBlock } from "../parts/progress.jsx";
import { RecoveryKey, SECRET_TOKENS, SecretField } from "../parts/secret.jsx";
import { Prose, SpecTable, TokenValue } from "./kit.jsx";
import { TextBlock, words } from "./keybindings.jsx";
import { KEYBOARD_PORTRAIT } from "./popup-menu.jsx";
import { ConfirmBody, KeyboardPage, OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { EMPTY, HubPage, LONG_ACCOUNT, NAME_ONLY, SLOTS, Unsure, expired, failedBand, firstBand, otherBand, unreadable, unsureBand } from "./settings-hub.jsx";

const EN = words();
// Both follow the key's form, with a check character that fits, so the second one is well formed and still opens nothing.
const KEY = "3F7A-WHRN-Z282-6X2T-REFH-1AK3-SNZ";
const OTHER_KEY = "0VFT-AC0B-X6B0-YP9R-8BKZ-43AZ-D90";
const LONG = "correct horse battery";
const LEAST = 10;
const eye = (w) => ({ show: w.h("secret_show"), hide: w.h("secret_hide") });
const okBar = (label, disabled, pressed) => <FormBar><FrameButton label={label} primary disabled={disabled} pressed={pressed} /></FormBar>;
const warn = (text) => <div style={{ flex: "none", padding: "0 var(--tasty-android-popup-padding-x) var(--tasty-space-md)" }}><Reason tone="warning">{text}</Reason></div>;

// Two fields for a new passphrase. state: "empty", "typing", "short", "differs" or "ready". shown: the text shows.
function newFields(state, w, shown = false, first = "hub_pass_field") {
  const value = { empty: "", typing: "corr", short: "correct", differs: LONG, ready: LONG }[state];
  const again = { differs: "correct horse batery", ready: LONG }[state] || "";
  return [
    <SecretField key="new" words={eye(w)} label={w.h(first)} value={value} shown={shown} focused={state === "empty" || state === "typing"} caret={state === "empty" || state === "typing"} invalid={state === "short"} reason={w.h("hub_pass_short", LEAST)} />,
    <SecretField key="again" words={eye(w)} label={w.h("hub_pass_again")} value={again} shown={shown} focused={state === "short"} caret={state === "short"} invalid={state === "differs"} reason={state === "differs" ? w.h("hub_pass_differs") : undefined} />,
  ];
}

// band: how the last try ended, on this page and the next two.
export const SetPass = ({ state = "empty", shown, band = null, w = EN }) => (
  <PageFrame title={w.h("hub_pass_set")} bar={okBar(w.h("hub_pass_ok"), state !== "ready")}>
    {band}
    <TextBlock>{w.h("hub_pass_intro")}</TextBlock>
    {warn(w.h("hub_pass_lost"))}
    <Form>{newFields(state, w, shown)}</Form>
  </PageFrame>
);
const PassPage = ({ band = null, pressed, w = EN }) => (
  <PageFrame title={w.h("hub_pass")}>
    {band}
    <ListRow name={w.h("hub_pass_change")} detail={w.h("hub_pass_change_detail")} chevron pressed={pressed === "change"} />
    <ListRow name={w.h("hub_key_new")} detail={w.h("hub_key_new_detail")} chevron pressed={pressed === "key"} />
    <ListRow name={w.h("hub_pass_off")} chevron rule pressed={pressed === "off"} />
  </PageFrame>
);
const nowField = (wrong, w, value = LONG) => <SecretField key="now" words={eye(w)} label={w.h("hub_pass_now")} value={wrong ? "correct house battery" : value} invalid={wrong} reason={wrong ? w.h("hub_pass_wrong") : undefined} focused={!wrong && !value} caret={!wrong && !value} />;
const ChangePass = ({ wrong = false, band = null, w = EN }) => (
  <PageFrame title={w.h("hub_pass_change")} bar={okBar(w.h("hub_pass_change"), wrong)}>
    {band}
    <TextBlock>{w.h("hub_pass_change_body")}</TextBlock>
    <Form>{[nowField(wrong, w), ...newFields("ready", w, false, "hub_pass_new")]}</Form>
    <ListRow name={w.h("hub_forgot")} chevron rule />
  </PageFrame>
);
// A page that asks for the passphrase in effect before it does something.
const AskPass = ({ title, body, ok, wrong = false, band = null, w = EN }) => (
  <PageFrame title={w.h(title)} bar={okBar(w.h(ok), wrong)}>
    {band}
    <TextBlock>{w.h(body)}</TextBlock>
    <Form>{nowField(wrong, w)}</Form>
    <ListRow name={w.h("hub_forgot")} chevron rule />
  </PageFrame>
);
// Entering it on a device that does not have the key. changed: the key is not the one this
// device had, with another passphrase or the same.
// memory: the device could not give the memory the passphrase needs. It was not tried, so it is not marked as wrong.
export const EnterPass = ({ changed = false, wrong = false, memory = false, needs = false, value = "", w = EN }) => (
  <PageFrame title={w.h("hub_enter")} bar={okBar(w.h("hub_unlock"), wrong || !value)}>
    {memory && <Band tone="error" text={w.h("hub_memory")} closable />}
    {changed && <Band tone="warning" title={w.h("hub_changed_title")} text={w.h("hub_changed_body")} />}
    <TextBlock>{w.h("hub_pass_enter_body")}</TextBlock>
    <Form><SecretField words={eye(w)} label={w.h("hub_pass_field")} value={value} invalid={wrong} reason={wrong ? w.h("hub_pass_wrong") : undefined} focused={!wrong} caret={!wrong} /></Form>
    <ListRow name={w.h("hub_forgot")} chevron rule disabled={needs} reason={w.h("hub_pass_needs_slots")} />
  </PageFrame>
);
// The recovery key, entered. state: "empty", "typing", "typo", "other" or "ready".
const Recover = ({ state = "empty", pressed, band = null, w = EN }) => {
  const value = { empty: "", typing: "3f7a-whrn-z2", typo: KEY.replace("6X2T", "6X27"), other: OTHER_KEY, ready: KEY }[state];
  const bad = { typo: "hub_recover_typo", other: "hub_recover_other" }[state];
  return (
    <PageFrame title={w.h("hub_recover")} bar={okBar(w.h("hub_next"), state !== "ready")}>
      {band}
      <TextBlock>{w.h("hub_recover_body")}</TextBlock>
      <Form><FormField mono label={w.h("hub_key")} value={value} focused={!bad} caret={!bad} invalid={Boolean(bad)} reason={bad && w.h(bad)} /></Form>
      <ListRow name={w.h("hub_no_key")} chevron rule pressed={pressed === "none"} />
    </PageFrame>
  );
};
const RecoverNew = ({ state = "empty", band = null, w = EN }) => (
  <PageFrame title={w.h("hub_pass_new")} bar={okBar(w.h("hub_pass_ok"), state !== "ready")}>
    {band}
    <TextBlock>{w.h("hub_recover_new_body")}</TextBlock>
    <Form>{newFields(state, w, false, "hub_pass_new")}</Form>
  </PageFrame>
);
// Clearing all three. open: this device has the key and can still read the slots, so it says to get them first. Cancel is the
// filled button, as nothing brings the slots back. page: where it was asked from.
const ResetAll = ({ open = false, page, w = EN }) => (
  <OverPage lang={w.lang} title={w.h("hub_reset_title")} page={page || <Recover pressed="none" w={w} />} actions={<><PopupButton label={w.h("hub_reset_ok")} /><PopupButton label={w.r("btn_cancel")} primary /></>}>
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
      {open && <Reason tone="warning">{w.h("hub_reset_can_get")}</Reason>}
      <ConfirmBody text={w.h("hub_reset_body")} />
    </div>
  </OverPage>
);

// Slots that cannot be opened, before the three are saved again. page: the form it was asked from. list: number and time.
const DamagedAsk = ({ page, list = [[2, "2026-12-11 20:45"]], w = EN }) => (
  <OverPage lang={w.lang} title={w.h("hub_damaged_ask_title")} page={page || <ChangePass w={w} />} actions={<><PopupButton label={w.h("hub_damaged_ask_ok")} /><PopupButton label={w.r("btn_cancel")} primary /></>}>
    <ConfirmBody ui text={w.h("hub_damaged_ask_body")} list={list.map(([n, time]) => `${w.h("hub_slot", n)} · ${time}`)} />
  </OverPage>
);
const NewKey = (props) => <AskPass title="hub_key_new" body="hub_key_new_body" ok="hub_key_new_ok" {...props} />;
const TurnOff = (props) => <AskPass title="hub_pass_off" body="hub_pass_off_body" ok="hub_pass_off_ok" {...props} />;

// The new recovery key. copied, saved: what was done with it; failed: the file could not be saved. kept: the check is on.
export const KeyPage = ({ copied, saved, failed, kept = false, pressed, w = EN }) => (
  <PageFrame title={w.h("hub_key")} bar={okBar(w.h("hub_done"), !kept, pressed === "done")}>
    <TextBlock>{w.h("hub_key_body")}</TextBlock>
    <RecoveryKey value={KEY} label={w.h("hub_key")} />
    <ListRow icon="copy" name={w.h("hub_key_copy")} rule detail={copied && w.h("hub_key_copied")} detailTone={copied && "accent-success-raised"} pressed={pressed === "copy"} />
    <ListRow icon="download" name={w.h("hub_key_save")} detail={failed ? w.h("hub_key_not_saved") : saved && w.h("hub_key_saved", w.h("hub_key_file"))} detailTone={failed ? "accent-danger-raised" : saved && "accent-success-raised"} pressed={pressed === "save"} />
    <ListRow lead={<RowCheck on={kept} />} name={w.h("hub_key_kept")} rule pressed={pressed === "kept"} />
  </PageFrame>
);
const LeaveKey = ({ w = EN }) => (
  <OverPage lang={w.lang} title={w.h("hub_key_leave_title")} page={<KeyPage w={w} />} actions={<><PopupButton label={w.h("hub_leave")} /><PopupButton label={w.r("btn_cancel")} primary /></>}>
    <ConfirmBody text={w.h("hub_key_leave_body")} />
  </OverPage>
);
// The new recovery key is gone, and the user had not confirmed it: the app was closed, or signed out before the change was known. The button opens the page New recovery key.
const goneBand = (w = EN) => <Band tone="warning" title={w.h("hub_key_gone_title")} text={w.h("hub_key_leave_body")} actions={<FrameButton label={w.h("hub_key_new")} />} closable />;
// The steps that wait. kind: "deriving" can be cancelled, "locking" and "checking" cannot.
// reset: the three slots are being cleared, not saved again.
const Wait = ({ kind, reset = false, w = EN }) => (
  <PageFrame title={w.h("hub_pass")}>
    <ProgressBlock title={w.h(reset ? "hub_reset_working" : `hub_${kind}`)} body={kind === "deriving" ? undefined : w.h(`hub_${kind}_body`)} actions={kind === "deriving" && <FrameButton block label={w.r("btn_cancel")} />} />
  </PageFrame>
);
// The same field in a popup: an SSH key's passphrase.
const SshPopup = ({ shown, short }) => (
  <OverPage title="Passphrase for id_ed25519" {...(short ? { short, width: 914, height: 383, keyboard: 261 } : { keyboard: KEYBOARD_PORTRAIT })} page={<HubPage lock />} actions={<><PopupButton label={EN.r("btn_cancel")} /><PopupButton label={EN.h("hub_unlock")} primary /></>}>
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
      {short && <ConfirmBody text="Passphrase of the key file id_ed25519" />}
      <SecretField bare words={eye(EN)} label="Passphrase" value={LONG} shown={shown} focused caret />
    </div>
  </OverPage>
);

// The length-sensitive spots in one language.
function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <Phone lang={lang}><SetPass state="differs" w={w} /></Phone>
      <Phone lang={lang}><Wait kind="locking" w={w} /></Phone>
      <Phone lang={lang}><KeyPage copied saved w={w} /></Phone>
      <LeaveKey w={w} />
      <Phone lang={lang}><HubPage lock band={goneBand(w)} w={w} /></Phone>
      <Phone lang={lang}><PassPage w={w} /></Phone>
      <Phone lang={lang}><ChangePass wrong w={w} /></Phone>
      <Phone lang={lang}><TurnOff w={w} /></Phone>
      <Phone lang={lang}><NewKey band={failedBand("hub_key_failed", { cleared: [2], w })} w={w} /></Phone>
      <DamagedAsk w={w} />
      <Phone lang={lang}><HubPage lock slots={[{ ...EMPTY, n: 1 }, { ...EMPTY, n: 2 }, { ...SLOTS[1], n: 3 }]} band={firstBand(w, [1, 2])} w={w} /></Phone>
      <Phone lang={lang}><HubPage lock slots={[{ ...EMPTY, n: 1 }, { ...EMPTY, n: 2 }, { ...SLOTS[1], n: 3 }]} band={firstBand(w, [1, 2], true)} w={w} /></Phone>
      <Phone lang={lang}><HubPage band={firstBand(w, null, true, true)} w={w} /></Phone>
      <Phone lang={lang}><HubPage lock slots={[SLOTS[0], { ...EMPTY, n: 2, state: "failed" }, { ...EMPTY, n: 3 }]} w={w} /></Phone>
      <Phone lang={lang}><EnterPass needs w={w} /></Phone>
      <Phone lang={lang}><HubPage lock band={firstBand(w, null, true, true, "key")} w={w} /></Phone>
      <Phone lang={lang}><HubPage band={firstBand(w, null, true, true, "key_first")} w={w} /></Phone>
      <Phone lang={lang}><ChangePass band={failedBand("hub_change_failed", { memory: true, w })} w={w} /></Phone>
      <Phone lang={lang}><ChangePass band={failedBand("hub_change_failed", { newer: [2, 3], w })} w={w} /></Phone>
      <Phone lang={lang}><NewKey band={failedBand("hub_key_failed", { newer: [3], cleared: [1, 2], w })} w={w} /></Phone>
      <Phone lang={lang}><Unsure title={w.h("hub_key_new")} more="key" w={w} /></Phone>
      <Phone lang={lang}><HubPage held band={unsureBand("reset", w)} w={w} /></Phone>
      <Phone lang={lang}><Unsure title={w.h("hub_key_new")} more="key" expired band={otherBand(w)} w={w} /></Phone>
      <Phone lang={lang}><HubPage held band={unsureBand("reset", w, true)} w={w} /></Phone>
      <Phone lang={lang}><EnterPass changed w={w} /></Phone>
      <Phone lang={lang}><Recover state="other" w={w} /></Phone>
      <Phone lang={lang}><RecoverNew w={w} /></Phone>
      <ResetAll open w={w} />
      <Phone lang={lang}><Wait kind="locking" reset w={w} /></Phone>
    </>
  );
}
const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];

export function HubPassphraseSection() {
  const w = EN;
  const h = w.h;
  const done = (text) => <Band tone="success" text={text} closable />;
  return (
    <Section id="hub-passphrase" title="Hub passphrase and recovery key">
      <div>
        <Spec id="secret-field" title="The field for a secret">
          <Views>
            {[["empty", "Empty"], ["typing", "Typing"], ["short", "Too short, after leaving the field"], ["differs", "The two differ"], ["ready", "Both the same"]].map(([k, label]) => <View key={k} name={`secret-${k}`} label={label}><Phone height={440}><SetPass state={k} /></Phone></View>)}
            <View name="secret-shown" label={`${h("secret_show")} tapped`}><Phone height={440}><SetPass state="ready" shown /></Phone></View>
            <View name="secret-popup" label="In a popup: an SSH key's passphrase"><SshPopup /></View>
            <View name="secret-popup-shown" label="The same, shown"><SshPopup shown /></View>
          </Views>
          <div data-scroll-specimen="">
            <Views>
              <View name="secret-popup-short" label="A phone on its side with the keyboard open, and words over the field: the title is left out, and the buttons are reached by scrolling" wide><SshPopup short /></View>
            </Views>
          </div>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["One field everywhere", "A form's field, or a popup's without its label. The passphrase and password popups of Remote take it too, so a secret is entered the same way in the whole app"],
              ["Hidden", "Each character is a dot, also the last one typed. The keyboard is asked not to learn or suggest"],
              [h("secret_show"), `The eye at the field's end, a row unit square. It turns that field's text to the mono face until it is tapped again, and the glyph and its description turn to ${h("secret_hide")}. A long phrase typed on a phone needs it. It is hidden again whenever the page or popup opens`],
              ["Reasons", `${h("hub_pass_short", LEAST)} stands under the field from the start, and turns to an error once the field is left too short. ${h("hub_pass_differs")} comes when the second field is left. The button is not available until both are right`],
              ["Strength", "Not measured. The one rule is the length, and it is said in words"],
            ]} />
          <SpecTable head={["Token", "Reads", "Value", "Sets"]} mono={[0, 1, 2]} rows={SECRET_TOKENS.map(([n, from, use]) => [n, from, <TokenValue name={n} />, use])} />
        </Spec>

        <Spec id="hub-pass-set" title="Setting a passphrase">
          <Stage eager variant="column" style={column}>
            <Cluster label={`1. ${h("hub_pass")} tapped while it is off`}><Phone><SetPass /></Phone></Cluster>
            <Cluster label="2. Working out the key"><Phone><Wait kind="deriving" /></Phone></Cluster>
            <Cluster label="3. The three slots are saved again, locked"><Phone><Wait kind="locking" /></Phone></Cluster>
            <Cluster label="4. The recovery key"><Phone><KeyPage /></Phone></Cluster>
            <Cluster label="5. Done"><Phone><HubPage lock /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="hub-pass-keyboard" label="With the keyboard open" wide>
              <KeyboardPage title={h("hub_pass_set")} focus={0} bar={okBar(h("hub_pass_ok"), true)} form={<Form>{newFields("typing", w)}</Form>} />
            </View>
            <View name="hub-pass-checking" label="The answer did not arrive"><Phone><Wait kind="checking" /></Phone></View>
            <View name="hub-pass-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SetPass state="ready" /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Before", "What it does, and with a warning glyph what happens when both the passphrase and the key are lost. Both are read before anything is typed"],
              [h("hub_deriving"), "Heavy on purpose and with no known length, so the bar has no value. Cancel returns to the form with what was typed"],
              [h("hub_locking"), "No Cancel, and the system back does nothing here: the three slots change together or not at all. The words say so"],
              [h("hub_checking"), "Only when the answer did not arrive. The recovery key is not shown before the save is confirmed. How it ends is in How a change ends"],
              ["Another device saved meanwhile", `Not repeated by itself: ${h("hub_first_title")}, over the latest state (How a change ends)`],
            ]} />
        </Spec>

        <Spec id="hub-key" title="The recovery key">
          <Stage eager variant="column" style={column}>
            <Cluster label="Shown once"><Phone><KeyPage /></Phone></Cluster>
            <Cluster label="Copied and saved, and the check is on"><Phone><KeyPage copied saved kept /></Phone></Cluster>
            <Cluster label="The file could not be saved"><Phone><KeyPage failed /></Phone></Cluster>
            <Cluster label="Back without the check"><LeaveKey /></Cluster>
          </Stage>
          <Views>
            <View name="hub-key-narrow" label="A window 240 wide: parted between groups only"><Phone width={240} height={480}><KeyPage /></Phone></View>
            <View name="hub-key-copy-pressed" label={`${h("hub_key_copy")} pressed`}><Phone><KeyPage pressed="copy" /></Phone></View>
            <View name="hub-key-gone" label="The key is gone and was not confirmed: Android closed the app while it was shown or before the change that made it was known, or the user signed out before that"><Phone><HubPage lock band={goneBand()} /></Phone></View>
            <View name="hub-key-expired" label="1. The sign-in expired while the key is shown: the page has no band and can do all it could"><Phone><KeyPage copied saved kept /></Phone></View>
            <View name="hub-key-expired-done" label={`2. ${h("hub_done")}: only now the Hub page says it`}><Phone><HubPage lock band={expired()} /></Phone></View>
            <View name="hub-key-landscape" label="A phone on its side" wide><Phone width={800} height={360}><KeyPage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["One page", "Setting, changing, recovering and a new key all end here"],
              ["The key", "27 characters in groups of four, the last of three, in the mono face at the largest text size. A line is parted only after a group's dash. It can be selected"],
              [h("hub_key_copy"), "Copies the key with its dashes, marked as sensitive, so Android's own preview hides it. The detail line says it was copied"],
              [h("hub_key_save"), `The save picker, which suggests ${h("hub_key_file")}. A text file with four lines: Tasty Hub recovery key, the account's display name, the date, and the key. Without a display name it has the other three. The picker belongs to the account and the key it was opened for. When it comes back, that very key is still held, or nothing is written and nothing is said. An expired sign-in does not matter, as the key is held on; signing out and another account drop it. Never the key that is there by then. The file the picker made is then deleted, if it is still empty. When the window was closed meanwhile nothing is written, and the key is on its page again`],
              [h("hub_key_kept"), `A check the user sets. ${h("hub_done")} is not available before it. Copying or saving does not set it, and it does not need them: a key written on paper counts. The key is not asked for again`],
              ["Leaving", `Back or the system back without the check asks once. ${w.r("btn_cancel")} is the filled button, as staying is the safe way. The passphrase is on either way`],
              ["Whatever else happened", `A key that is confirmed waits for nothing. Its page comes before the Hub page in every state of that page: while it loads, when nothing loaded, when the sign-in expired, when the secure storage did not open, and when the data is refused. It has no band about them, and copying, saving to a file, the check and ${h("hub_done")} work without the Hub. ${h("hub_done")} and leaving open the Hub page, which then says what is wrong. Android may close the app at any time, and the key is gone with it, so it is shown at the first moment it can be. A reading that goes on behind it can still find a newer change: then the key opens nothing any more, and its page goes. A key whose change is not known is never shown early (How a change ends)`],
              ["The sign-in is gone", `${w.r("btn_try_again")} on ${h("hub_store_title")} can find that the kept sign-in is gone for good, as when Android made the storage's key unusable. The user did not sign out, so the key is held on and its page stays, or comes first; ${h("hub_done")} and leaving open the signed-out page. A key whose change is not known is held on too, and is compared once the same account signs in again; until then ${h("hub_unsure_title")} stands alone on the signed-out page. What has no recovery key is in Account and slots. The key to the slots and a passphrase that was being typed are dropped. A sign-out by the user and a sign-in with another account drop every key, as always`],
              ["Screen captures", "Not blocked: a picture is one more way to keep the key"],
              ["The app comes back", "The key stays on the page while the app is only in the background or drawn anew, as when it is turned. The app never stores it. If Android closed the app, the key is gone, and a new one is made with the passphrase. The same after signing out, or signing in with another account"],
              [h("hub_key_gone_title"), `Before it sends a change that makes a recovery key, the app notes in its record of the account a fingerprint of the key state it sends, the number of the key state it replaces and the revision of the account the request asks for, never the key. Every try has a note of its own, without a limit, as the first of many may be the one that arrives; they are compared one by one, each with its own number and revision. The order of the fields must not count: what was sent and what was read are both written out in the same fixed form first. The note goes when the user has set the check and tapped ${h("hub_done")}, has left without it, or the change is known not to be made. Each time the Hub page is read and the note is there, but the key is not in memory, the app compares. The same key state: this band, also while a slot is older than this device remembers, as the key state itself was read. Not read, a key state that is refused, or still the number from before, with that revision or an older one, as the change may yet arrive: the note stays, nothing is said, and it is compared at the next reading. Another key state, with a newer number, or with the same number and a newer revision: the note goes without a word. Signing out leaves the note in the record, so the band can stand after the next sign-in too; it names no cause. When only the window was closed, the app still has the key, and the Hub page opens on the page that shows it, with no band. ${h("hub_key_new")} opens that page. While a slot is older or could not be loaded no new key can be made, so the band has no button until all three are there; the row of the passphrase says why. The band and its note go when the band is closed or a newer recovery key is made. Closing it takes only the note of that key: the note of another try that may still arrive stays. ${h("hub_forget_ok")} deletes the notes with the record, but not one that is the same as the key state on the Hub now: that button is the way out of an older slot, and this band has to outlast it`],
            ]} />
        </Spec>

        <Spec id="hub-pass-on" title="Changing it and turning it off">
          <Stage eager variant="column" style={column}>
            <Cluster label={`${h("hub_pass")} while it is on`}><Phone><PassPage /></Phone></Cluster>
            <Cluster label={h("hub_pass_change")}><Phone><ChangePass /></Phone></Cluster>
            <Cluster label={h("hub_key_new")}><Phone><NewKey /></Phone></Cluster>
            <Cluster label={h("hub_pass_off")}><Phone><TurnOff /></Phone></Cluster>
            <Cluster label="Turned off"><Phone><HubPage band={done(h("hub_pass_off_done"))} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="hub-pass-change-wrong" label="The current one is wrong"><Phone><ChangePass wrong /></Phone></View>
            <View name="hub-pass-off-wrong" label="It does not open the slots, while turning it off"><Phone><TurnOff wrong /></Phone></View>
            <View name="hub-key-new-wrong" label="It does not open the slots, while making a new recovery key"><Phone><NewKey wrong /></Phone></View>
            <View name="hub-pass-row-pressed" label="A row pressed"><Phone><PassPage pressed="change" /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              [h("hub_pass_change"), "The current passphrase, then the new one twice. The same waiting steps, then the new recovery key"],
              [h("hub_key_new"), "The current passphrase, the waiting steps, the new key. The passphrase stays, but the key to the slots is a new one, so other devices ask for the same passphrase again"],
              [h("hub_pass_off"), "The current passphrase, under the words that the administrator can then read the slots. The waiting steps, then the Hub page with a band and the warning over the slots. No second question: the passphrase is one. Other devices follow without a question"],
              [h("hub_forgot"), "On every page that asks for the passphrase, to the recovery key"],
            ]} />
        </Spec>

        <Spec id="hub-pass-result" title="How a change ends">
          <Stage eager variant="column" style={column}>
            <Cluster label="Failed: nothing was changed, and what was typed is still there"><Phone><ChangePass band={failedBand("hub_change_failed")} /></Phone></Cluster>
            <Cluster label="The state changed in the meantime: the Hub page, loaded again"><Phone><HubPage lock band={firstBand()} /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="1. No answer: the app asks the Hub whether the change was made"><Phone><Wait kind="checking" /></Phone></Cluster>
            <Cluster label="2. That failed too: nobody can tell"><Phone><Unsure title={h("hub_key_new")} more="key" /></Phone></Cluster>
            <Cluster label="3. Back from there: the Hub page waits with it"><Phone><HubPage held band={unsureBand("key")} /></Phone></Cluster>
            <Cluster label={`4. ${h("hub_check_again")}, and the change was made: only now the recovery key`}><Phone><KeyPage /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="A damaged slot: asked before anything is changed"><DamagedAsk /></Cluster>
            <Cluster label="Then the change failed: the slot was cleared all the same"><Phone><ChangePass band={failedBand("hub_change_failed", { cleared: [2] })} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="hub-set-failed" label="Setting failed"><Phone><SetPass state="ready" band={failedBand("hub_set_failed")} /></Phone></View>
            <View name="hub-set-unsure" label="Setting for the first time, and nobody can tell: there is no old key"><Phone><Unsure title={h("hub_pass_set")} more="key_first" /></Phone></View>
            <View name="hub-unsure-expired" label="Nobody can tell, and the sign-in expired: signing in comes first"><Phone><Unsure title={h("hub_key_new")} more="key" expired /></Phone></View>
            <View name="hub-unsure-expired-name-only" label="The same, with a sign-in service the app does not know"><Phone><Unsure title={h("hub_key_new")} more="key" expired account={NAME_ONLY} /></Phone></View>
            <View name="hub-unsure-expired-no-name" label="The same, without a display name"><Phone><Unsure title={h("hub_key_new")} more="key" expired account={{}} /></Phone></View>
            <View name="hub-unsure-expired-long" label="The same, with a long display name"><Phone><Unsure title={h("hub_key_new")} more="key" expired account={LONG_ACCOUNT} /></Phone></View>
            <View name="hub-unsure-other" label="Signed in with a different account"><Phone><Unsure title={h("hub_key_new")} more="key" expired band={otherBand()} /></Phone></View>
            <View name="hub-unsure-expired-page" label="Back from there: the Hub page"><Phone><HubPage held band={unsureBand("key", EN, true)} /></Phone></View>
            <View name="hub-key-failed" label="A new recovery key failed"><Phone><NewKey band={failedBand("hub_key_failed")} /></Phone></View>
            <View name="hub-off-failed" label="Turning off failed"><Phone><TurnOff band={failedBand("hub_off_failed")} /></Phone></View>
            <View name="hub-off-unsure" label="Turning off, and nobody can tell"><Phone><Unsure title={h("hub_pass_off")} /></Phone></View>
            <View name="hub-first-off" label="It changed in the meantime, and the passphrase is off now"><Phone><HubPage band={firstBand()} /></Phone></View>
            <View name="hub-first-unsure" label="Turning it off had no answer, and the key state there now is newer and not the one that was sent: the change may have been made"><Phone><HubPage band={firstBand(EN, null, true)} /></Phone></View>
            <View name="hub-first-same" label="A change had no answer, and what is there now is still the state from before"><Phone><HubPage band={firstBand(EN, null, true, true)} /></Phone></View>
            <View name="hub-first-same-key" label="The same, and a new recovery key is held, as the change may arrive late"><Phone><HubPage lock band={firstBand(EN, null, true, true, "key")} /></Phone></View>
            <View name="hub-first-unread" label="Refused at the only try, and the latest state could not be read: certainly not made"><Phone><HubPage lock slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={<>{firstBand(EN, null, false, false, null, true)}{unreadable(w)}</>} /></Phone></View>
            <View name="hub-first-unread-unsure" label="The same while an earlier change of this device is not known: the title alone, so that nothing denies that one"><Phone><HubPage lock slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={<>{firstBand(EN, null, true, false, null, true)}{unreadable(w)}</>} /></Phone></View>
            <View name="hub-first-unread-key" label="The same after a damaged slot was cleared, and the key of that earlier change is held"><Phone><HubPage lock slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={<>{firstBand(EN, [2], true, false, "key", true)}{unreadable(w)}</>} /></Phone></View>
            <View name="hub-first-same-key-first" label="The same after setting the first passphrase, when there is no old key"><Phone><HubPage band={firstBand(EN, null, true, true, "key_first")} /></Phone></View>
            <View name="hub-result-memory" label="Not enough free memory for the passphrase: nothing was sent"><Phone><ChangePass band={failedBand("hub_change_failed", { memory: true })} /></Phone></View>
            <View name="hub-set-newer" label="Setting stopped: only a newer version can open one slot"><Phone><SetPass state="ready" band={failedBand("hub_set_failed", { newer: [3] })} /></Phone></View>
            <View name="hub-change-newer" label="Changing stopped by two such slots: both are named"><Phone><ChangePass band={failedBand("hub_change_failed", { newer: [2, 3] })} /></Phone></View>
            <View name="hub-key-newer" label="A new recovery key stopped by one"><Phone><NewKey band={failedBand("hub_key_failed", { newer: [3] })} /></Phone></View>
            <View name="hub-off-newer" label="Turning off stopped by one"><Phone><TurnOff band={failedBand("hub_off_failed", { newer: [3] })} /></Phone></View>
            <View name="hub-recover-newer" label="A new passphrase after the recovery key stopped by one"><Phone><RecoverNew state="ready" band={failedBand("hub_change_failed", { newer: [3] })} /></Phone></View>
            <View name="hub-result-expired" label="Sign-in expired"><Phone><ChangePass band={expired()} /></Phone></View>
            <View name="hub-damaged-set" label="A damaged slot while setting a passphrase"><DamagedAsk page={<SetPass state="ready" />} /></View>
            <View name="hub-damaged-off" label="Two damaged slots while turning it off"><DamagedAsk page={<TurnOff />} list={[[1, "2026-12-11 20:45"], [2, "2026-12-12 07:10"]]} /></View>
            <View name="hub-damaged-key" label="A damaged slot while making a new recovery key"><DamagedAsk page={<NewKey />} /></View>
            <View name="hub-damaged-recover" label="A damaged slot while setting a new passphrase after the recovery key"><DamagedAsk page={<RecoverNew state="ready" />} /></View>
            <View name="hub-damaged-clearing" label="Clearing it"><Phone><PageFrame title={h("hub_pass")}><ProgressBlock title={h("hub_clearing", 2)} /></PageFrame></Phone></View>
            <View name="hub-damaged-clear-failed" label="Clearing it failed: nothing was cleared"><Phone><ChangePass band={failedBand("hub_change_failed")} /></Phone></View>
            <View name="hub-damaged-clear-part" label="Two damaged slots, and only the first was cleared"><Phone><TurnOff band={failedBand("hub_off_failed", { cleared: [1] })} /></Phone></View>
            <View name="hub-damaged-clear-unsure" label="Nobody can tell whether it was cleared"><Phone><Unsure title={h("hub_pass_change")} /></Phone></View>
            <View name="hub-damaged-first" label="Cleared, then the state changed in the meantime"><Phone><HubPage lock slots={[SLOTS[0], { ...EMPTY, n: 2 }, SLOTS[2]]} band={firstBand(EN, [2])} /></Phone></View>
            <View name="hub-damaged-newer" label="Cleared, then a slot that only a newer version can open was found: it stopped there"><Phone><ChangePass band={failedBand("hub_change_failed", { newer: [3], cleared: [2] })} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Where it holds", "Setting, changing and turning off the passphrase, a new recovery key, and a new passphrase after the recovery key. Clearing all three slots ends the same three ways"],
              ["Failed", `Only when it is certain that nothing was changed. The form is back with an error band that says so. What was typed stays until the page is left. Too many requests at the only try is such a case too; after a try that lost its answer it is not. When the device has too little free memory for the passphrase, nothing was sent, and ${h("hub_memory")} stands first`],
              ["The state changed in the meantime", `The Hub refused the only try, and the key state or a slot is not what it was. The key that was made for this try is thrown away, as the try was certainly not made, while one held from an earlier try is compared first (hub-key); the latest state is loaded, and the Hub page shows it under ${h("hub_first_title")}. Nothing is tried again by itself. When the key changed, the slots are locked and the passphrase in use is asked for`],
              ["Refused, and not read again", `The only try was refused, so the change was not made, and nothing says that it may have been. The page of the change gives way to the Hub page, whose slots did not load, with ${h("hub_first_title")} and ${h("hub_nothing_changed")}, or the damaged slots that were cleared before it (hub-first-unread). The band stands over the one that says why nothing loaded, also when the sign-in expired or the storage did not open, as it is true without the slots. Nothing is held: the slots and signing out wait for no answer. While an earlier change of this device is not known, a save or a clear too, the Hub may have refused this one because that one arrived late. Nothing may then deny it, so the title stands alone (hub-first-unread-unsure), followed by ${h("hub_first_cleared", h("hub_slot", 2))} when a damaged slot was cleared, and by the sentence about a key when one is held from it (hub-first-unread-key). Once the state is read, the band is picked anew: ${h("hub_first_body")}, or ${h("hub_first_unsure")} when an earlier change is still not told, or not known when it is still the one from before. An earlier change of the passphrase or the key is told by then when only the account is newer: it was not made. A damaged slot that was being cleared before the change ends the same way`],
              ["The same after a try without a certain answer", `With a newer key state the change may have been made and then overtaken, so the words are ${h("hub_first_unsure")} It does not matter whether the app then sent it again and was refused. With the same number of the key state, and a newer revision of the account than the request asked for, as a slot was saved or cleared since, it was certainly not made: it would have made a newer key state. So ${h("hub_first_body")} stands there, as for a change that the Hub refused at the only try, or ${h("hub_first_unsure")} while an earlier save or clear of this device is not known. The app remembers that refusal, also when the state could be read only later. Refused, but the state is still the one from before: not called changed, but not known, with ${h("hub_unsure_title")} and ${h("hub_first_unsure")} The key made for it is thrown away all the same, and nothing is said about a key unless one from an earlier try is held`],
              ["No answer", `First the app asks the Hub and compares what is there with what it sent. After a change that leaves the passphrase on, the same key state means that the change was made; the slots are not compared, as another device may have saved to them since. After one that leaves it off, turning it off or clearing all three slots, the key state has nothing of its own to know it by, so the bytes of all three slots have to be the same too. A newer number alone never proves it. Neither of them: the Hub page with the latest state and ${h("hub_first_unsure")} When only the account is newer, and not the key state, the change was certainly not made, and it is ${h("hub_first_body")} The title is ${h("hub_first_title")}, or ${h("hub_unsure_title")} when the state is still the one from before, as nothing changed then. The new recovery key of a try that lost its answer then stays held, as the change may arrive late. Once a slot was saved or cleared since, it can't arrive any more and was not made, and its key is thrown away. While any key is held ${h("hub_unsure_key")} follows, or ${h("hub_unsure_key_first")} while the passphrase is off. When this fails too, or the next try is answered with too many requests, the page ${h("hub_unsure_title")} stands here and a new recovery key is kept`],
              ["Not known", `Never shown as done or as failed. ${h("hub_check_again")} asks the Hub again. Back goes to the Hub page, which keeps the band, and the slots, the passphrase and signing out cannot be used until it is known. Only after a try that lost its answer; one that was refused at its only try is not here. The sentence about a key stands there while one is held, also one from an earlier try. It is named by the change that made it, as the last change may have been another, such as turning the passphrase off. Nothing is sent again by itself. Only a change made here holds them: a save or a clear of one slot, also of a damaged one before the change, has no key to keep, so Back leaves a band that can be closed`],
              ["The sign-in expired meanwhile", `Nothing can be checked before the same account signs in again. The words name the account and its service, the name alone when the app does not know the service, and say the same account when there is no name; ${h("hub_sign_in")} takes the place of ${h("hub_check_again")}, here, on the Hub page, and when a save or a clear is not known. The browser and coming back are as in Signing in; then this page is back, and the app checks by itself. Ended without a sign-in: this page with the band for that. A different account: ${h("hub_unsure_other")} The app drops that sign-in and asks the Hub to end it, sends nothing for that account, and keeps the change as it was. It compares the account's id, never the name or the service, as another account can have the same name`],
              ["The recovery key meanwhile", "Kept in memory, not thrown away and not shown, as it may not be the key in use. Every try that made one is held on its own, with the key to the slots, however many were made from the same key state, as any of them may be the one that arrives, and one that ends as certainly not made, such as one the Hub refused at its only try, drops only its own, also when the state cannot be read again; each time the Hub page is read the key state is compared with all of them before anything else is said. Each keeps the number of the key state it started from and the revision of the account its request asked for, and is judged by itself. The same key state: that change was made, so the slots open without asking for the passphrase, its key is shown, and those that started from the same number are thrown away. One that started from the key state this change made can still arrive, so it stays, with its note and its band. Another key state with a newer number than the one it started from: it is thrown away, as it can't arrive any more, or was made and then replaced; when its key was on screen, that page goes too, and a save picker opened for it writes nothing. Another key state with the number it started from, and a newer revision of the account, as a slot was saved or cleared since: its change was certainly not made, as the Hub takes a change only at the revision its request asked for, so it is thrown away with its note, and no band speaks of it any more; one that was sent from the newer revision stays. Another key state, but the number it started from, with that revision or an older one: it stays. Not read, or a key state that is refused: nothing is judged, and it stays. One slot older than this device remembers refuses that slot alone, so the key state counts as read, and a key that fits is shown first. Only the window closed: they stay, and a key that was being shown is there again with the check off. Signed out, another account, or the app closed: they are gone"], ["When it is shown", `Confirmed while the user waits on the page of the change, or taps Check again: at once. Found later: its page opens over the Hub page, once the app is in front and the Hub page is on screen with no popup over it, whatever that page shows, also an expired sign-in (The recovery key). On a slot's page, while saving, on a passphrase page or a preview it waits for the way back to the Hub page, without a band or a notification. With two windows it stands in the place of the Hub page in both, and ends in both. Another change confirmed before that: it is thrown away, and the newer key is shown. The band ${h("hub_unsure_title")} of a try from the same key state goes away with it; another band stays on the Hub page under it and counts as seen only after it`], ["An earlier try was the one made", `Both started from the same key state, so the later one was certainly not made, also when it lost its answer. When both leave the passphrase on and the later one's passphrase opens the key state of the earlier, they wanted the same, and nothing more is said. Otherwise, also when the later one turns the passphrase off or clears all three slots: the key first, then the Hub page with ${h("hub_first_title")} and ${h("hub_first_body")} Whether the passphrase is the same is tried when the later change is made, and only yes or no is kept`], ["A change after a key that was not confirmed", `The key was shown, the user has not said that it is saved, and the next change, sent from the key state it made, loses its answer. Reading that key state again says only that the later one has not been made yet, not that it failed: the first key is shown, and under it the Hub page keeps ${h("hub_unsure_title")} and ${h("hub_first_unsure")}, with the sentence about a key when the later one made one. When a slot was saved or cleared since as well, the later one can't arrive any more: its key and its note go, and as it was certainly not made the band is ${h("hub_first_title")} and ${h("hub_first_body")}, or ${h("hub_first_unsure")} without that sentence while an earlier save or clear of this device is not known. The same when it turns the passphrase off or clears all three slots. When the later one turns out to be made, the first key goes, with its page and an open save picker, and the later one's key is shown, if it made one`], ["The key to the slots could not be stored", `The recovery key comes first, then the Hub page has the band ${h("hub_slot_key_unsaved_title")} (hub-slot-key-unsaved). If the key is still not stored when the app closes, the slots are locked the next time and the passphrase is asked for. When only the key could not be stored, ${h("hub_changed_title")} does not stand there, as this device made the key state and its record says so`], ["While it is held", "When Android closes the app first, the key is gone: if the change was made, the Hub page says so after the next start (hub-key-gone), and a new one is made with the passphrase. The words also say to keep the old key, which still works if the change was not made; after setting the first passphrase there is none, and they leave that out"],
              ["A damaged slot", `When a slot cannot be opened, it cannot be saved again with the others. After the button of the form, and before anything is changed, a popup names the slots with their times. ${h("hub_damaged_ask_ok")} clears them and goes on. ${w.r("btn_cancel")} is the filled button and changes nothing. A new passphrase after the recovery key asks the same, as it saves all three slots again too`],
              ["Clearing damaged slots", `One at a time, before the change itself. A slot that could not be cleared ends the change: the form is back with its band, which names the slots that were cleared, or says that nothing was changed when none was. When the answer does not arrive the app asks the Hub, and when that fails too it is ${h("hub_unsure_title")}, with no word about a recovery key, as none has been made. After ${h("hub_check_again")} the form is back; if the slot was cleared, the band names it, and the user starts the change again`],
              ["After they were cleared", "A failure of the change names the cleared slots, and so does the band when the state changed in the meantime, as they stay empty. All of them cleared, and only reading the slots again failed: nothing is asked again, the form is back with its failure title and the slots that were cleared, and its button reads first. What was read is refused as a whole: that page alone when none was cleared. With cleared ones a band over it names them, under the title that the state changed when the change was not sent or was refused at its only try, and under the title that the change could not be confirmed when a try lost its answer, as neither is certain then. The sentence about a key follows while one is held, also one from an earlier try. The band is picked anew once the state is read and accepted. Once a change made here is confirmed, this one or a later one, no band names the cleared slots any more, seen or not, as after any change that was made: the clearing was agreed to for such a change, none can be made with a damaged slot there, and the slots say that they are empty. When a damaged slot was saved to in the meantime, that slot is not cleared, and the band is the same"], ["Stopped by the app", "It had seen another state since the page was opened, so nothing was sent. When another window saw that only a slot changed and the key state did not, the form's button is not stopped and sends the change from that newer state; only clearing all slots is stopped by it. The key state and the three slots are read again. All as they were: the page of the change with its failure title and that nothing changed, or the slots that were cleared before it. Not read again: the same page and words, as nothing was sent and that is certain; the next press reads first. Two reasons have a way on of their own and come first. The secure storage did not open: its page stands in place of the form (The secure storage did not open). The sign-in expired: the form has the band for that (hub-result-expired), and once the same account has signed in, the same words as when it was not read. Anything else that was read: the band that the state changed in the meantime. Nothing is sent by itself; the next press goes out from what was read"],
              ["The state read while a form is open", "The form stays, with what was typed: a page is not taken away under the user's hands. The page for the recovery key and the new passphrase after it stay too. So does the question before all slots are cleared, but it is bound to what was there when it was asked: anything else by the time its button is tapped, one slot too, and nothing is cleared (hub-reset-first). The state is read then only from another window, as coming back to the front reads nothing. The form's button goes out from the newest state that was read; what stops it then is said as above. In the background, turned, or in the browser for a sign-in, the form stays too. Closed by Android it is gone: a passphrase is never stored, so the Hub page opens, without a word, as nothing was sent"],
              ["The secure storage did not open", `Nothing was sent. ${h("hub_store_title")} or ${h("hub_unread_title")} stands in place of the form, and what was typed is kept under it. ${w.r("btn_try_again")} brings the form back with its failure title and that nothing changed, or the slots that were cleared before it. Back goes to the Hub page, where the same page stands, and drops what was typed. Slots that were cleared are then named there once it is read, under the failure title`],
              ["A slot in a newer format", `Not damaged. When only the settings in it are in a newer format, it still opens, and it is saved again as it is, without being read. When this version cannot open the slot at all, the change stops before it is sent: every slot has to be saved again. The form is back with the title of a change that failed and ${h("hub_stopped_newer", h("hub_slot", 3))} The mark ${h("hub_newer")} stands on both kinds, so the words name every slot that stopped it, by number. Trying again helps only after an update, so ${h("hub_nothing_changed")} does not stand there. The button stays available and starts from the beginning. Nothing says that clearing the slot would let the change go on, as a newer version can still open it`],
              ["Such a slot and a damaged one", `The slot that only a newer version can open comes first: the change stops, and nothing is asked or cleared. When it is found only as the slots are read again after damaged ones were cleared, the words name those too: ${h("hub_stopped_newer_cleared", h("hub_slot", 3), h("hub_slot", 2))} When the key state changed in the meantime, the band for that comes first. Clearing all three slots opens none, so it never stops for this`],
            ]} />
        </Spec>

        <Spec id="hub-unlock" title="On another device, and when it is forgotten">
          <Stage eager variant="column" style={column}>
            <Cluster label="A new device, the first locked slot"><Phone><EnterPass /></Phone></Cluster>
            <Cluster label="The key is not the one this device had: with a new passphrase, or only a new recovery key"><Phone><EnterPass changed /></Phone></Cluster>
            <Cluster label={`${h("hub_forgot")} tapped`}><Phone><Recover state="ready" /></Phone></Cluster>
            <Cluster label={`${h("hub_next")}: a new passphrase, then a new key`}><Phone><RecoverNew /></Phone></Cluster>
            <Cluster label={`${h("hub_no_key")} tapped, on a device that cannot open the slots`}><ResetAll /></Cluster>
            <Cluster label="On a device that still can"><ResetAll open /></Cluster>
          </Stage>
          <Views>
            <View name="hub-enter-wrong" label="It does not open the slots"><Phone><EnterPass wrong value={LONG} /></Phone></View>
            <View name="hub-enter-memory" label="Not enough free memory to try it"><Phone><EnterPass memory value={LONG} /></Phone></View>
            <View name="hub-enter-needs" label="Another slot is older or could not be loaded: this one can be opened, but no new passphrase can be set"><Phone><EnterPass needs /></Phone></View>
            <View name="hub-recover-typing" label="Typing a key"><Phone><Recover state="typing" /></Phone></View>
            <View name="hub-recover-typo" label="A wrong character"><Phone><Recover state="typo" /></Phone></View>
            <View name="hub-recover-other" label="It opens nothing"><Phone><Recover state="other" /></Phone></View>
            <View name="hub-reset-unread" label="Asked where the key state cannot be read"><ResetAll page={<HubPage refuse="bad" pressed="reset" />} /></View>
            <View name="hub-reset-working" label="Clearing the three slots"><Phone><Wait kind="locking" reset /></Phone></View>
            <View name="hub-reset-failed" label="Not cleared, and nothing changed"><Phone><Recover band={failedBand("hub_reset_failed")} /></Phone></View>
            <View name="hub-reset-first" label="The state changed in the meantime: nothing was cleared"><Phone><HubPage lock band={firstBand()} /></Phone></View>
            <View name="hub-reset-unsure" label="Nobody can tell whether they were cleared"><Phone><Unsure title={h("hub_pass")} more="reset" /></Phone></View>
            <View name="hub-reset-done" label="Every slot cleared"><Phone><HubPage slots={[1, 2, 3].map((n) => ({ n, state: "empty" }))} band={done(h("hub_reset_done"))} /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["When it is asked", `When a locked slot is opened, once for the three. The way back is where it was asked from. The key is then kept on the device until ${h("hub_sign_out")}`],
              [h("hub_changed_title"), "The same page with a warning band. The old key no longer opens anything, so the slots show as locked until the passphrase in use is in. A new recovery key alone does this too, with the passphrase unchanged, so the words never say that the passphrase changed. They name no device either: a change made here can arrive after Android closed the app. The band stands only when this device remembers that the slots were encrypted already, with an older key state than the one on the Hub, and has no key for the new one. When it remembers them without a passphrase, there was no key here that could change, so the page is the ordinary one: another device set the first passphrase, or this one did and could save neither its record nor the key"],
              ["The state read meanwhile", `The page never closes by itself, and what was typed stays. It is read while the page is open only from another window. ${h("hub_unlock")} tries the newest key state. When the key changed in the meantime, the band ${h("hub_changed_title")} comes over the field, by the same rule as above. When the slots are open by then, or the passphrase is off, the button only goes back to where it was asked from. A slot that is older or did not load turns ${h("hub_forgot")} off at once`],
              ["The key as typed", "Any letter case, with or without dashes or spaces. The app shows what was typed and reads it in its own form"],
              ["The state read while the key is typed", `The page stays, with the key. ${h("hub_next")} tries it on the newest key state: after a change on another device it no longer fits, and ${h("hub_recover_other")} stands under the field. When the passphrase is off by then, the button only goes back to where it was asked from`], ["Refused", `Both on the device: the key is never sent. ${h("hub_recover_typo")} when it does not have 27 characters, starts with one over 7, or its check character does not fit. ${h("hub_recover_other")} when it is well formed and opens nothing`],
              ["Does not open", `A passphrase or a key that does not open the slots may be wrong, or the data on the Hub may have been changed; the two cannot be told apart. ${h("hub_pass_wrong")} The words under the field always name both, on every page that asks`],
              [h("hub_no_key"), `Asks once, then clears the three slots and turns the passphrase off in one step, so that the account can be used again. The words say that everything is deleted, not that it is lost already: a device that has the key can still get the settings, and there ${h("hub_reset_can_get")} stands first. ${w.r("btn_cancel")} is the filled button. It fails, meets another device or cannot be confirmed as in How a change ends`],
            ]} />
        </Spec>

        <Spec id="hub-pass-languages" title="Passphrase words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: setting it, waiting, the recovery key, leaving it, the page while it is on, changing, turning off, changes that failed or were overtaken, a changed one, recovering, a new one, clearing every slot`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <Prose k="passphraseNote" />
        </Spec>
      </div>
    </Section>
  );
}
