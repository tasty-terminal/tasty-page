import React from "react";
import { ClearSlotPopup, ConflictNotice, DamagedSlotsPopup, EnterPopup, ForgetPopup, HubHome, KEY_FILE, LONG, LossPopup, PasswordArea, PasswordPopup, RECOVERY_KEY, RecoverPopup, RecoveryKeyPopup, ResetPopup, SLOTS, SaveSlotScreen, SignIn, SignOutPopup, SlotRow, UnsurePopup, hubReason, lossOf, recoveryKeyFile, slotRows } from "../../ui_kits/terminal/overlays/settings_hub.jsx";
import { ImportScreen } from "../../ui_kits/terminal/overlays/settings_share.jsx";
import { Notice, SHARE_SECTIONS, UnsavedPopup } from "../../ui_kits/terminal/overlays/settings_share_parts.jsx";
import { ss } from "../../ui_kits/terminal/overlays/settings_share_copy.js";
import { SETTINGS_HUB_COPY, sh } from "../../ui_kits/terminal/overlays/settings_hub_copy.js";
import { signInPage } from "../../ui_kits/terminal/pages/hub_sign_in.js";
import { CopyTable, Popup, SHARE_LANGS, Screen, Toaster, pair, perLang } from "./settings-share-frames.jsx";
import { Window } from "./settings-share.jsx";
import { Section, Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";

// Tasty Gallery — Overlays · Windows › Settings › General › Tasty Hub (2026-12-23).
// Every frame is the live kit part: ui_kits/terminal/overlays/settings_hub.jsx, copy in settings_hub_copy.js.
// The browser page is the file the app sends, pages/hub_sign_in.html.

const [SAVED, UNNAMED, EMPTY] = SLOTS;
const LOCKED = { n: 1, state: "locked", at: "2026-12-22 21:40" };
const LOCKED_ALL = [LOCKED, { n: 2, state: "locked", at: "2026-12-14 08:15" }, EMPTY];
const NEWER = { n: 3, state: "newer", at: "2026-12-23 09:12" };
const DAMAGED = { n: 2, state: "damaged", at: "2026-12-14 08:15" };
const OLDER = { n: 2, state: "older", at: "2026-12-14 08:15" };
const FULL = { ...SAVED, n: 2, name: LONG.name, device: LONG.device, sections: SHARE_SECTIONS };
const PHONE = { n: 3, state: "saved", name: "Phone", at: "2026-12-21 07:55", platform: "android", version: "0.6.0", device: "Pixel", sections: ["language", "easy_controls", "key_remote", "layouts"] };
const CONFLICTED = { ...SAVED, name: "Daily setup", at: "2026-12-23 13:58", platform: "macos", device: "Laptop", sections: ["language", "general", "theme", "keybindings", "bars", "notification"] };
const DIFF = { added: ["notification"], changed: ["keybindings"], removed: ["terminal_input", "appearance"] };
const PICK = ["theme", "keybindings", "notification"];
const LONG_PW = "a1b2c3d4e5f6g7";
const OTHER_KEY = "7ZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZ*"; // right in form, of another account
const TYPO_KEY = RECOVERY_KEY.replace("50R", "50P");
// What an overwrite asks about: values lost, none lost, not countable, and all three.
const LOST_SOME = lossOf(SAVED, ["general"]);
const LOST_NONE = lossOf(PHONE, ["language"]);
const LOST_UNKNOWN = [{ id: "bars", platform: "macos", n: null }];
const LOST_MIXED = [...lossOf(SAVED, ["general", "keybindings"]), ...LOST_UNKNOWN, { id: "notification", platform: "windows", n: 0 }];
const TOASTS = (lang) => [sh("signed_in", lang), sh("address_copied", lang), sh("device_saved", lang), sh("saved", lang, 2), sh("cleared", lang, 2), sh("reset_done", lang), sh("forget_done", lang)];
// Settings was closed before Tasty Hub answered the sign-out, and the answer was an error or never came.
const LEFT_TOAST = (lang) => ["warning", ss("toast_details", lang, sh("sign_out_left_title", lang), sh("l2", lang))];
// Settings was closed at once after Sign out, and the key store kept the sign-in or the key.
const KEPT_TOAST = (lang) => ["danger", ss("toast_details", lang, sh("sign_out_failed", lang), sh("l2", lang))];
const KEPT = "Item could not be deleted: the key store is locked";
const KEY_TOASTS = (lang) => [sh("key_copied", lang), sh("key_saved", lang, "~/Documents/" + KEY_FILE)];
const each = (list, label, draw) => list.map((x) => <React.Fragment key={label(x)}>{pair(label(x), () => draw(x))}</React.Fragment>);
const popup = (el) => <Popup>{el}</Popup>;
const inset = { padding: "0 var(--tasty-space-lg)" };

// The page in a frame of its own. The gallery cannot change what the browser prefers, so the frame settles the query.
const Browser = ({ result, lang, dark }) => (
  <iframe title={`${result}, ${lang}, ${dark ? "dark" : "light"}`} tabIndex={-1} srcDoc={signInPage(result, lang).replace("(prefers-color-scheme: dark)", dark ? "all" : "not all")}
    style={{ display: "block", width: "100%", height: "var(--tasty-size-200)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }} />
);
const Browsers = ({ result }) => (
  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, var(--tasty-measure-md)), 1fr))", gap: "var(--tasty-space-md)" }}>
    {SHARE_LANGS.flatMap((lang) => [false, true].map((dark) => <Browser key={lang + dark} {...{ result, lang, dark }} />))}
  </div>
);

export function SettingsHubSection() {
  return (
    <Section id="settingshub" title="General › Tasty Hub — save slots, sign-in and the Hub passphrase">
      <Spec id="settings-hub-page" title="Tasty Hub page"
        when={<>Three places on Tasty Hub to put settings and get them on another device. <b>Nothing syncs by itself</b>, and the page says so before the sign-in and over the slots. Signed out, it holds that and one button. Signed in, four parts stand in the order they are used: account, slots, Hub passphrase, device name. Slots are rows between separators, not cards. Every action applies at once; the window's Save and Cancel are for the other settings. Press <b>Sign in…</b> in the window below to try it.</>}>
        <Stage variant="solo" style={{ padding: 0, background: "var(--tasty-bg-app)", overflowX: "auto", justifyContent: "flex-start" }}>
          <Window initialL1="General" initialL2="Tasty Hub" />
        </Stage>
        <Views>
          <View name="settings-hub-signed-in" label="Signed in, Hub passphrase off" wide>{pair("signed in", () => <HubHome device="Desk PC" />)}</View>
          <View name="settings-hub-encrypted" label="Hub passphrase on · on, and this computer has no key" wide>{pair("on", () => <HubHome password="on" device="Desk PC" />)}{pair("locked", () => <HubHome password="locked" slots={LOCKED_ALL} />)}</View>
          <View name="settings-hub-loading" label="Loading · not loaded: no connection, server error" wide>{pair("loading", () => <HubHome slotsView="loading" />)}{each(["unreachable", "server"], (r) => r, (reason) => <HubHome slotsView="failed" reason={reason} />)}</View>
          <View name="settings-hub-refused" label="The passphrase is off in the same key state this computer remembers: refused, no way to accept it" wide>{pair("refused", () => <HubHome slotsView="refused" />)}</View>
          <View name="settings-hub-stale" label="The key state is older than the one this computer remembers · the account's saved data is gone: refused, then the question" wide>
            {pair("went back", () => <HubHome slotsView="stale" />)}
            {pair("saved data gone", () => <HubHome slotsView="missing" />)}
            {each([["still encrypted", "encrypted"], ["not encrypted", "plain"], ["saved data gone", "none"]], (x) => x[0], (x) => popup(<ForgetPopup now={x[1]} />))}
          </View>
          <View name="settings-hub-older-slot" label="Only one slot is older" wide>{pair("one slot", () => <HubHome password="on" slots={[SAVED, OLDER, EMPTY]} />)}</View>
          <View name="settings-hub-conflict" label="Another device was first when the passphrase or the key was changed or slots were cleared: the page has the latest state · the same after damaged slots were cleared" wide>{pair("conflict", () => <HubHome password="locked" slots={LOCKED_ALL} message={<ConflictNotice />} />)}{pair("after clearing", () => <HubHome password="locked" slots={[LOCKED, { ...EMPTY, n: 2 }, EMPTY]} message={<ConflictNotice cleared />} />)}</View>
          <View name="settings-hub-toasts" label="Success toasts" wide>{pair("toasts", () => <Toaster list={TOASTS("en")} />)}</View>
          <View name="settings-hub-unsaved" label="The window has unsaved edits: the question on this page · the edits were not saved" wide>{pair("unsaved edits", () => popup(<UnsavedPopup slots />))}{pair("not saved", () => popup(<UnsavedPopup slots phase="failed" osError="Permission denied (os error 13)" />))}</View>
          <View name="settings-hub-slot-failed" label="Clearing · clear not confirmed · get failed" wide>
            {pair("clearing", () => <HubHome clearing={1} />)}
            {pair("clear not confirmed", () => <HubHome message={<Notice>{sh("clear_failed", "en", hubReason("unreachable", "en"))}</Notice>} />)}
            {pair("get failed", () => <HubHome message={<Notice title={sh("get_failed", "en")}>{sh("get_failed_desc", "en", hubReason("server", "en"))}</Notice>} />)}
          </View>
          <View name="settings-hub-keystore" label="No system key store: the sign-in lasts until Tasty closes" wide>{pair("no key store", () => <HubHome keystore={false} />)}</View>
          <View name="settings-hub-device" label="Device name typed · over 64 characters" wide>{pair("typed", () => <HubHome slotsView="loading" typedDevice="Desk PC" />)}{pair("too long", () => <HubHome slotsView="loading" typedDevice={LONG.device + " Second floor"} />)}</View>
          <View name="settings-hub-long" label="Long values: account, slot name, device name, all sections" wide>{pair("long", () => <HubHome account={LONG.account} device={LONG.device} slots={[SAVED, FULL, NEWER]} />)}</View>
        </Views>
        <Meta
          specs={[["place", "General L2, last row, under Import / Export"], ["column", "settings-content-max-width 620, inset space-lg 16"], ["order", "account · slots · Hub passphrase · device name"], ["Refresh", "ghost sm at the right of the Slots heading, disabled while loading · the list also loads when the page opens"],
            ["loading, not loaded", "CenterState in the list's place; the Hub passphrase part is hidden, since its state comes with the slots, and the device name stays"], ["what is compared", "this computer remembers, for each account, whether the passphrase was on and how new the key state and each slot were"], ["went back or gone", "the key state is older, or the account's saved data is gone, which is no key state where this computer remembers the account: no slot is listed, saved to or cleared, and the passphrase part is hidden · one older slot: only that row is refused · Delete this computer's record… opens the question and deletes nothing by itself"], ["saved data gone", "the words fit an account that had a passphrase and one that never did, so they name none · they don't say record, which is what the button deletes on this computer"], ["the question", "when it is right to go on, what can be wrong, and what Tasty Hub has when it is not encrypted: slots anyone at Tasty Hub can read, or nothing, and then a passphrase has to be turned on before the next save to be used · Cancel ghost, first focus · Delete the record and continue danger · then the page loads as on a new computer, success toast; the record covers the whole account, also when asked from one slot"], ["off in the same key state", "danger notice, Try again only: turning the passphrase off always makes a newer key state"], ["turned off on another device", "a newer key state that is off: this computer forgets the key and the page is the ordinary one with the passphrase off · no notice, no question, no toast"], ["on or off", "the Tag of the Hub passphrase part: Off, On or Locked, whenever the slots are listed"], ["another device was first", "the popup is gone, the page has loaded the latest state, warning notice over the slots until the next load · when damaged slots were cleared before it, the notice says so"], ["device name", "optional, at most 64 characters · sent at sign-in for the list of connected apps when it is set, so it also stands under Sign in… then · applies on Set name or Enter, not with the window's Save"], ["unsaved edits", "Save here… and Get… ask first, as Export… and Import… do, with this page's own sentence on slots"], ["time", "local time, the format of the import preview"]]} />
        <Dont>Don't add a sync switch, a last-synced time or a badge. A slot changes only when someone presses a button.</Dont>
      </Spec>

      <Spec id="settings-hub-sign-in" title="Sign-in"
        when={<>The browser does the sign-in; the page shows where it stands, in the button's place and without a popup. While Tasty waits, the browser can be opened again, the address copied and the wait canceled. If the browser does not open, <b>Copy address</b> becomes the primary button and Tasty keeps waiting. A canceled try is information; a refusal and a timeout are warnings. All three end on the same Sign in… button.</>}>
        <Views>
          <View name="settings-hub-signed-out" label="Signed out" wide>{pair("signed out", () => <HubHome signedIn={false} />)}</View>
          <View name="settings-hub-signed-out-device" label="Signed out, a device name is set: signing in sends it" wide>{pair("device name set", () => <HubHome signedIn={false} device="Desk PC" />)}</View>
          <View name="settings-hub-sign-in-steps" label="Opening the browser · waiting · the browser did not open" wide>{each(["opening", "waiting", "openFailed"], (p) => p, (phase) => <HubHome signedIn={false} sign={{ phase }} />)}</View>
          <View name="settings-hub-sign-in-ended" label="Canceled · not approved · timed out" wide>{each(["canceled", "denied", "timeout"], (r) => r, (result) => <HubHome signedIn={false} sign={{ result }} />)}</View>
          <View name="settings-hub-expired" label="The sign-in expired" wide>{pair("expired", () => <HubHome signedIn={false} sign={{ phase: "expired" }} />)}</View>
          <View name="settings-hub-sign-out" label="Sign out · waiting for Tasty Hub, already signed out here · Settings closed before the answer, and the connection may be left: in the main window" wide>{pair("sign out", () => popup(<SignOutPopup />))}{pair("waiting", () => popup(<SignOutPopup busy />))}{pair("main window", () => <Toaster list={[LEFT_TOAST("en")]} />)}</View>
          <View name="settings-hub-sign-out-failed" label="The system key store did not delete the sign-in or the slot key: still signed in, in the popup · Settings closed meanwhile: in the main window, then on the page" wide>{pair("not signed out", () => popup(<SignOutPopup failed osError={KEPT} />))}{pair("main window", () => <Toaster list={[KEPT_TOAST("en")]} />)}{pair("on the page", () => <HubHome signOutFailed={{ osError: KEPT }} />)}</View>
          <View name="settings-hub-sign-out-left" label="Signed out here, but Tasty Hub could not be told to end the connection · a device name is set" wide>{pair("connection may be left", () => <HubHome signedIn={false} signOutLeft />)}{pair("device name set", () => <HubHome signedIn={false} signOutLeft device="Desk PC" />)}</View>
        </Views>
        <Meta specs={[["wait", "5 minutes, then timeout · closing Settings cancels"], ["success", "the page turns to the signed-in view, success toast"], ["sign out", "Cancel ghost · Sign out primary · Enter signs out, Esc cancels · slots stay on Tasty Hub"], ["signing out", "on Sign out, the slot key, then the sign-in are deleted from this computer first; with both gone it is signed out, and Tasty Hub is told · the popup waits for the answer, 5 seconds at most: both buttons disabled at once, so a second press does nothing, Signing out… at the left after 200ms, Esc does nothing · then it closes onto the signed-out page, focus on Sign in… · no answer in 5 seconds counts as no connection"], ["Settings or Tasty closed while waiting", "with both deleted this computer is already signed out · Settings closed: the request goes on, 200 says nothing, else a warning toast in the main window and the notice waits on this page for the next time Settings opens while Tasty runs · Tasty quit: it does not wait, and nothing is said later"], ["the key store kept one of them", "not signed out, and nothing says so: danger notice in the popup with the system's words, Cancel ghost, Try again primary with the focus · Tasty Hub is not told, so the sign-in still works · if only the slot key was deleted, the slots are locked on this computer as before the passphrase is entered · Cancel: the signed-in page, no notice · Settings closed: danger toast in the main window, and the notice first on the signed-in page, Try again secondary, which opens the popup at work, Close ghost · if it never works, disconnecting on the website ends what the kept sign-in can do"], ["connection left on Tasty Hub", "signing out also tells Tasty Hub to end the connection · after an error answer or no connection this computer is signed out all the same: the sign-in and the slot key are deleted, and a warning notice stands first on the signed-out page · none after a 200 answer, which Tasty Hub also gives for a connection that was already gone · Tasty does not try again, since the sign-in it would need is deleted"], ["closing that notice", "Close secondary sm under it, on the page's ground · then focus goes to Sign in… · it is also gone when Sign in… is pressed or Settings closes after it was seen"], ["address", "copied whole, never shown on the page"]]} />
      </Spec>

      <Spec id="settings-hub-browser-page" title="The browser page after a sign-in"
        when={<>What the browser shows when the sign-in ends: signed in, canceled, or failed, and the way back to Tasty. One HTML file with nothing loaded from outside. Its language is the one Tasty runs in, because the reader goes back there; its theme is the browser's.</>}>
        <Views>
          <View name="settings-hub-browser-done" label="Signed in: en, ko, ja, zh-Hans, light and dark" wide><Browsers result="done" /></View>
          <View name="settings-hub-browser-denied" label="Canceled or not approved" wide><Browsers result="denied" /></View>
          <View name="settings-hub-browser-failed" label="Failed" wide><Browsers result="failed" /></View>
        </Views>
        <Meta specs={[["file", "ui_kits/terminal/pages/hub_sign_in.html"], ["filled in", "{lang} · {result} done, denied or failed · {title} · {body}, HTML-escaped"], ["when", "sent after Tasty has finished the sign-in, so the page never says signed in before it is true"], ["card", "440 wide at most, padding 24, border 1, radius 4 · on a phone the card fills the width less 16 a side"], ["colors", "written as values, since the page has no token files: Latte, and Mocha when the browser prefers dark"]]} />
        <Dont>Don't put the error's technical text, an account or an address on this page.</Dont>
      </Spec>

      <Spec id="settings-hub-slots" title="Slot rows"
        when={<>A row reads: slot number, name, when and on which platform it was saved, the device if it was named, and the sections in it. A <b>locked</b> slot is encrypted and this computer has no key: only the time is known, and the one way on is the passphrase. A <b>newer</b> slot was saved in a format this Tasty cannot read, and a <b>damaged</b> one does not open although this computer has the key: only the time is known, and it can be saved over as a whole or cleared, not received.</>}>
        <Views>
          <View name="settings-hub-slot-states" label="Saved · no name · empty · locked · newer format · damaged · older than this computer saw · saved on a phone" wide>
            {each([["saved", SAVED], ["no name", UNNAMED], ["empty", EMPTY], ["locked", LOCKED], ["newer format", NEWER], ["damaged", DAMAGED], ["older than this computer saw", OLDER], ["saved on a phone", PHONE]], (x) => x[0], (x) => <div style={inset}><SlotRow slot={x[1]} /></div>)}
          </View>
          <View name="settings-hub-slot-long" label="All seventeen sections, a long name and device" wide>{pair("long", () => <div style={inset}><SlotRow slot={FULL} /></div>)}</View>
        </Views>
        <Meta specs={[["row", "padding space-md 12 above and under, separator under · name body semibold, one line with an ellipsis and a tooltip · saved line caption muted, one line · sections caption, wraps"], ["buttons", "sm at the right · Save here… and Get… secondary · Clear… ghost · an empty slot has Save here… only · a locked slot has Enter passphrase… and Clear… · a newer or damaged slot has Save here… and Clear… · an older slot has Delete this computer's record… only"], ["no name", "No name, muted, absent style"], ["locked", "lock glyph before the line, no name, platform, device or sections shown: Tasty Hub knows the time only"]]} />
      </Spec>

      <Spec id="settings-hub-save" title="Save to a slot"
        when={<>A detail screen like Export, with what is in the slot now, how to save, <b>what the slot will hold afterward</b>, a name and the section list. <b>Overwrite selected</b> is chosen at first because it removes nothing; <b>Start fresh</b> empties the slot first. After saving, four lines name the sections overwritten, added, kept and removed, and only Removed has the warning color. An empty slot has neither the choice nor the lines. While the slots are not encrypted, the first line says who can read them.</>}>
        <Views>
          <View name="settings-hub-save-empty" label="Empty slot" wide>{pair("empty", () => <Screen><SaveSlotScreen slot={EMPTY} /></Screen>)}</View>
          <View name="settings-hub-save-modes" label="Overwrite selected · Start fresh" wide>{each(["overwrite", "new"], (m) => m, (mode) => <Screen><SaveSlotScreen slot={SAVED} name="Daily setup" selected={PICK} mode={mode} /></Screen>)}</View>
          <View name="settings-hub-save-encrypted" label="Hub passphrase on: no line about who can read it" wide>{pair("encrypted", () => <Screen><SaveSlotScreen slot={SAVED} name="Daily setup" selected={PICK} encrypted /></Screen>)}</View>
          <View name="settings-hub-save-newer" label="Newer format: Start fresh only" wide>{pair("newer format", () => <Screen><SaveSlotScreen slot={NEWER} selected={PICK} /></Screen>)}</View>
          <View name="settings-hub-save-damaged" label="Damaged: Start fresh only" wide>{pair("damaged", () => <Screen><SaveSlotScreen slot={DAMAGED} selected={PICK} /></Screen>)}</View>
          <View name="settings-hub-save-conflict" label="Another device saved first: nothing was saved, the page has the slot's latest contents" wide>{each(["overwrite", "new"], (m) => m, (mode) => <Screen><SaveSlotScreen slot={CONFLICTED} name="Daily setup" selected={PICK} mode={mode} phase="conflict" diff={DIFF} /></Screen>)}</View>
          <View name="settings-hub-save-failed" label="Saving · not confirmed: no connection, server error · over 4 MiB, everything selected · over 4 MiB with sections kept in the slot" wide>
            {pair("saving", () => <Screen h><SaveSlotScreen slot={SAVED} name="Daily setup" selected={PICK} phase="saving" /></Screen>)}
            {each(["unreachable", "server"], (r) => r, (reason) => <Screen h><SaveSlotScreen slot={SAVED} name="Daily setup" selected={PICK} phase="failed" reason={reason} /></Screen>)}
            {pair("over 4 MiB, sections kept", () => <Screen h><SaveSlotScreen slot={SAVED} name="Daily setup" selected={PICK} phase="tooLarge" /></Screen>)}
            {pair("over 4 MiB", () => <Screen h><SaveSlotScreen slot={SAVED} name="Daily setup" selected={SHARE_SECTIONS} phase="tooLarge" /></Screen>)}
          </View>
          <View name="settings-hub-save-long" label="Name over 32 characters · long values · nothing selected" wide>{pair("name too long", () => <Screen><SaveSlotScreen slot={FULL} name={LONG.name + " and more"} /></Screen>)}{pair("nothing selected", () => <Screen><SaveSlotScreen slot={EMPTY} selected={[]} /></Screen>)}</View>
          <View name="settings-hub-save-loss" label="Overwriting sections another platform saved: values lost · none lost · not countable · mixed" wide>{each([["values lost", LOST_SOME], ["none lost", LOST_NONE], ["not countable", LOST_UNKNOWN], ["mixed", LOST_MIXED]], (x) => x[0], (x) => popup(<LossPopup items={x[1]} />))}</View>
        </Views>
        <Meta
          specs={[["order", "notice · who can read it · In the slot now · How to save · After saving · name · sections"], ["choice", "radiogroup of two cards, min width half the column · chosen: accent-primary border and check · arrow keys move it"], ["name", "optional, at most 32 characters · starts as the slot's name"], ["button", "Save to slot primary sm at the right of the back bar · disabled with no section, a name too long, or while saving"],
            ["conflict", "warning notice, the slot's contents and After saving redrawn from the latest slot, selection and name kept · the same button saves again"], ["another platform's sections", "asked after the button when Overwrite selected replaces a section another platform saved, by each section's own source and not the slot's last platform, also when nothing is lost · each row: the number of values lost and their labels, No values are lost, or that Tasty cannot tell and the whole section is replaced · title: Some values will be lost only when a number is known, otherwise Replace sections from another platform? · Cancel first focus · Save anyway danger, or Save to slot primary when every row loses nothing"], ["over 4 MiB", "the size is known before sending, so nothing is sent"], ["not confirmed", "Refresh goes to the slot list, which shows whether it was saved"]]} />
        <Dont>Don't retry a save by itself after a conflict or a lost connection.</Dont>
      </Spec>

      <Spec id="settings-hub-get-clear" title="Get and clear"
        when={<><b>Get…</b> opens the import preview of a file, with the slot's name as its source. <b>Clear…</b> asks with the slot's contents in the question, or says that this computer cannot show them.</>}>
        <Views>
          <View name="settings-hub-get" label="Get from a slot" wide>{pair("get", () => <Screen><ImportScreen title={sh("get_screen", "en", 1)} source={SAVED.name} rows={slotRows(SAVED)} /></Screen>)}</View>
          <View name="settings-hub-clear" label="Clear: contents known · locked · newer format · damaged · long values" wide>{each([["known", SAVED], ["locked", LOCKED], ["newer format", NEWER], ["damaged", DAMAGED], ["long", FULL]], (x) => x[0], (x) => popup(<ClearSlotPopup slot={x[1]} />))}</View>
        </Views>
        <Meta specs={[["clear", "Cancel ghost, first focus · Clear slot danger · the row shows Clearing… in its place · success toast · another device was first: settings-hub-conflict"]]} />
      </Spec>

      <Spec id="settings-hub-password" title="Hub passphrase"
        when={<>One passphrase encrypts all three slots; it is entered once on each device. Off, on and locked each have a Tag, a sentence and their buttons. Turning it on and changing it ask for the new passphrase twice and say, in a warning, that once both the passphrase and the recovery key are lost, a new device or one that no longer has the slot key cannot open the slots, and Tasty Hub cannot restore them. A computer that has the key still opens them, also after its sign-in expired and the user signed in again. Signing out deletes the key. The length is checked when the first field is left, the match when the second is, and both on the button. Turning it off asks for the current one; the other devices then show Off without asking.</>}>
        <Views>
          <View name="settings-hub-password-area" label="Off · on · locked" wide>{each(["off", "on", "locked"], (p) => p, (p) => <div style={{ padding: "var(--tasty-space-lg)" }}><PasswordArea password={p} /></div>)}</View>
          <View name="settings-hub-password-on" label="Turn on: empty · too short · not the same · encrypting · failed" wide>
            {each([["empty", {}], ["too short", { seed: { a: "secret", checked: true } }], ["not the same", { seed: { a: LONG_PW, b: LONG_PW + "8", checked: true } }], ["encrypting", { seed: { a: LONG_PW, b: LONG_PW }, busy: true }], ["failed", { seed: { a: LONG_PW, b: LONG_PW }, failed: "unreachable" }]], (x) => x[0], (x) => popup(<PasswordPopup kind="on" {...x[1]} />))}
          </View>
          <View name="settings-hub-password-change" label="Change: empty · the current passphrase does not open the key · encrypting · failed" wide>{each([["empty", {}], ["wrong", { seed: { now: "secret", a: LONG_PW, b: LONG_PW }, wrong: true }], ["encrypting", { seed: { now: LONG_PW, a: LONG_PW + "8", b: LONG_PW + "8" }, busy: true }], ["failed", { seed: { now: LONG_PW, a: LONG_PW + "8", b: LONG_PW + "8" }, failed: "server" }]], (x) => x[0], (x) => popup(<PasswordPopup kind="change" {...x[1]} />))}</View>
          <View name="settings-hub-password-new-key" label="New recovery key: empty · the passphrase does not open the key · working · failed" wide>{each([["empty", {}], ["wrong", { seed: { now: "secret" }, wrong: true }], ["working", { seed: { now: LONG_PW }, busy: true }], ["failed", { seed: { now: LONG_PW }, failed: "server" }]], (x) => x[0], (x) => popup(<PasswordPopup kind="newKey" {...x[1]} />))}</View>
          <View name="settings-hub-password-off" label="Turn off: empty · the passphrase does not open the key · working · failed" wide>{each([["empty", {}], ["wrong", { seed: { now: "secret" }, wrong: true }], ["working", { seed: { now: LONG_PW }, busy: true }], ["failed", { seed: { now: LONG_PW }, failed: "unreachable" }]], (x) => x[0], (x) => popup(<PasswordPopup kind="off" {...x[1]} />))}</View>
          <View name="settings-hub-damaged-first" label="A damaged slot: asked before any of these changes · clearing · not confirmed that they were cleared, so nothing else was sent · cleared, then the change failed" wide>
            {pair("asked", () => popup(<DamagedSlotsPopup slots={[DAMAGED]} />))}
            {pair("clearing two", () => popup(<DamagedSlotsPopup slots={[{ ...DAMAGED, n: 1 }, DAMAGED]} busy />))}
            {pair("clear not confirmed", () => popup(<DamagedSlotsPopup slots={[DAMAGED]} failed="unreachable" />))}
            {pair("cleared, then failed", () => popup(<PasswordPopup kind="change" seed={{ now: LONG_PW, a: LONG_PW + "8", b: LONG_PW + "8" }} failed="unreachable" cleared />))}
          </View>
          <View name="settings-hub-unsure" label="No answer, so the result is not known: a key is held, first or replacing one · checking again · nothing held (turn off, clear all)" wide>{each([["first key held", { kind: "on" }], ["new key held", { kind: "newKey", reason: "server" }], ["checking", { kind: "newKey", busy: true }], ["nothing held", { kind: "off" }]], (x) => x[0], (x) => popup(<UnsurePopup {...x[1]} />))}</View>
          <View name="settings-hub-password-enter" label="Enter: empty · checking · does not open the key · the key changed on another device" wide>{each([["empty", {}], ["checking", { seed: LONG_PW, busy: true }], ["wrong", { seed: LONG_PW, wrong: true }], ["changed", { changed: true }]], (x) => x[0], (x) => popup(<EnterPopup {...x[1]} />))}</View>
        </Views>
        <Meta
          specs={[["popup", "info-modal-width 440, buttons at the right, progress or a side way at the left"], ["fields", "SecretInput, hidden every time a popup opens · at least 10 characters, no other rule, no strength meter"], ["first focus", "the first empty field "], ["Enter, Esc", "the primary button when it is enabled · Cancel; neither does anything while working"], ["working", "fields and buttons disabled, the popup stays"], ["forgot", "Forgot the passphrase? ghost at the left of change, new recovery key and turn off, as in Enter: a computer that remembers the key needs the way to a new passphrase too"], ["failed", "only when it is certain that nothing was committed: danger notice over the fields, what was typed is kept, nothing changed, try again · when damaged slots were cleared before it, the notice says so"], ["another device was first", "the popup closes and the page loads the latest state: settings-hub-conflict · a key made for it is dropped, never shown"], ["no answer", "Tasty sends again or reads the state back. While that fails too: the popup Couldn't confirm the change, first focus Check again. A new recovery key is held and not shown, and that popup has no other button and ignores Esc; closing Settings keeps it, and the page opens on it again. Confirmed: the recovery key popup, or the Off state. Not made: failed, or another device was first"], ["a damaged slot", "asked after the button and before anything is sent · Cancel first focus · Clear and continue danger clears the listed slots first, then makes the change · the same for a new passphrase set with the recovery key"], ["clearing them did not end well", "the change is sent only after every listed slot is known to be cleared · failed, or no answer: Tasty reads the slots back. All cleared: it goes on. Otherwise, or while reading fails too, the popup stays with a danger notice that says it could not confirm the clearing, lists the slots still damaged as far as is known, and the same button tries again · another device changed one of them first: that slot is not cleared, the popup lists the slots still damaged and asks again, and with none left the change goes on · Cancel makes no change, and the page loads the slots, the cleared ones empty"], ["after the clearing", "the change can still end in the three ways above: failed and another device was first say that the damaged slots were cleared · no answer: the same popup as without them, and when the change turns out not made, one of those two"], ["does not open the key", "danger line under the field, gone at the next key · a wrong passphrase and data changed on Tasty Hub cannot be told apart, so the line names both, here and in Enter"]]} />
        <Dont>Don't put Turn off or a new recovery key where a locked computer can press it.</Dont>
      </Spec>

      <Spec id="settings-hub-recovery" title="Recovery key"
        when={<>The key is shown <b>once</b>, after the passphrase is turned on, changed or reset and when a new key is made. It can be copied or saved to a text file. <b>Done</b> is enabled by the checkbox, and neither Esc nor a close button leaves the popup, because the key cannot be shown again. Someone who forgot the passphrase enters the key, sets a new passphrase and gets a new key. Someone with neither can get settings on a computer that still remembers the key, then clear all slots and start over.</>}>
        <Views>
          <View name="settings-hub-key" label="First key · replaced an earlier one, checked · the file was not saved" wide>{each([["first", {}], ["replaced", { replaced: true, acked: true }], ["file not saved", { saveFailed: true }]], (x) => x[0], (x) => popup(<RecoveryKeyPopup {...x[1]} />))}</View>
          <View name="settings-hub-key-stored" label="Copied · saved to a file: the toast over the popup" wide>{each(KEY_TOASTS("en"), (x) => x, (x) => <>{popup(<RecoveryKeyPopup />)}<Toaster list={[x]} /></>)}</View>
          <View name="settings-hub-recover" label="Enter the key: empty · checking · a typo · opens nothing" wide>{each([["empty", {}], ["checking", { seedKey: RECOVERY_KEY, busy: true }], ["typo", { seedKey: TYPO_KEY, error: "typo" }], ["opens nothing", { seedKey: OTHER_KEY, error: "wrong" }]], (x) => x[0], (x) => popup(<RecoverPopup {...x[1]} />))}</View>
          <View name="settings-hub-recover-new" label="Then a new passphrase · failed · a damaged slot: asked after Change passphrase · cleared, then failed" wide>{pair("new passphrase", () => popup(<RecoverPopup step={2} />))}{pair("failed", () => popup(<RecoverPopup step={2} seed={{ a: LONG_PW, b: LONG_PW }} failed="unreachable" />))}{pair("damaged slot", () => popup(<DamagedSlotsPopup slots={[DAMAGED]} />))}{pair("cleared, then failed", () => popup(<RecoverPopup step={2} seed={{ a: LONG_PW, b: LONG_PW }} failed="unreachable" cleared />))}</View>
          <View name="settings-hub-reset" label="No passphrase and no key: asked · asked on a computer that can still open the slots · understood · working · failed" wide>{each([["asked", {}], ["can still open", { readable: true }], ["understood", { acked: true }], ["working", { acked: true, busy: true }], ["failed", { acked: true, failed: "unreachable" }]], (x) => x[0], (x) => popup(<ResetPopup {...x[1]} />))}</View>
          <View name="settings-hub-key-file" label={<>The text file, <code>{KEY_FILE}</code>, in the language Tasty runs in</>} wide>{perLang((lang) => <pre style={{ margin: 0, padding: "var(--tasty-space-lg)", whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-primary)" }}>{recoveryKeyFile(lang)}</pre>, SHARE_LANGS)}</View>
        </Views>
        <Meta
          specs={[["key", "27 characters, six groups of four and one of three, mono, 14, centered, read-only and selected on focus"], ["first focus", "Copy"], ["Enter", "presses the focused control, never Done by itself"], ["form", "26 characters of 0-9 and A-Z without I, L, O and U, the first one 0 to 7, then a check character, which can also be * ~ $ = U"], ["typed key", "either case, hyphens and spaces ignored, O read as 0, I and L as 1 · a typo is found before anything is tried: wrong length, an unknown character, a first one over 7, or a check that does not match · any other key that does not open the slots opens nothing: a newer key replaced it or the data on Tasty Hub was changed, which cannot be told apart, so the line names both"], ["a damaged slot", "a new passphrase set with the recovery key opens all three slots too: asked after Change passphrase and before anything is sent, with the same ends as for the Hub passphrase"], ["file", "UTF-8 text, tasty-hub-recovery-key.txt · no account in it"], ["reset", "checkbox, then Clear all slots danger · all three slots are deleted for good and the Hub passphrase is off afterward, success toast · a computer that remembers the key says that settings can be received first · failed, another device first and no answer as for the Hub passphrase"]]} />
      </Spec>

      <Spec id="settings-hub-languages" title="Tasty Hub in the four languages" when="The same screens and popups in each language.">
        <Views>
          <View name="settings-hub-languages-sign-in" label="Signed out after a timeout · waiting · signed out here only" wide>{perLang((lang) => <><HubHome lang={lang} signedIn={false} device="Desk PC" sign={{ result: "timeout" }} /><div style={{ padding: "0 var(--tasty-space-lg) var(--tasty-space-lg)" }}><SignIn lang={lang} phase="openFailed" /></div><HubHome lang={lang} signedIn={false} signOutLeft /></>, SHARE_LANGS)}</View>
          <View name="settings-hub-languages-page" label="The page · off in the same key state, refused · older data · saved data gone · another device was first · toasts" wide>{perLang((lang) => <><HubHome lang={lang} password="on" keystore={false} slots={[{ ...DAMAGED, n: 1 }, OLDER, NEWER]} /><HubHome lang={lang} slotsView="refused" /><HubHome lang={lang} slotsView="stale" /><HubHome lang={lang} slotsView="missing" /><HubHome lang={lang} password="locked" slots={LOCKED_ALL} message={<><ConflictNotice lang={lang} /><ConflictNotice lang={lang} cleared /></>} /><Toaster list={[...TOASTS(lang), ...KEY_TOASTS(lang), LEFT_TOAST(lang), KEPT_TOAST(lang)]} /></>, SHARE_LANGS)}</View>
          <View name="settings-hub-languages-long" label="Long values: account, slot name, device name, all sections, a name too long" wide>{perLang((lang) => <><HubHome lang={lang} account={LONG.account} device={LONG.device} slots={[{ ...FULL, n: 1 }, UNNAMED, NEWER]} /><SaveSlotScreen lang={lang} slot={FULL} name={LONG.name + " and more"} selected={PICK} mode="new" /></>, SHARE_LANGS)}</View>
          <View name="settings-hub-languages-save" label="Save to a slot: after a conflict · over 4 MiB · damaged · newer format" wide>{perLang((lang) => <Screen><SaveSlotScreen lang={lang} slot={CONFLICTED} name="Daily setup" selected={PICK} mode="new" phase="conflict" diff={DIFF} /><SaveSlotScreen lang={lang} slot={SAVED} selected={PICK} phase="tooLarge" /><SaveSlotScreen lang={lang} slot={DAMAGED} selected={PICK} /><SaveSlotScreen lang={lang} slot={NEWER} selected={PICK} /></Screen>, SHARE_LANGS)}</View>
          <View name="settings-hub-languages-popups" label="Popups" wide>{perLang((lang) => <>{[<SignOutPopup lang={lang} busy />, <SignOutPopup lang={lang} failed osError={KEPT} />, <UnsavedPopup lang={lang} slots phase="failed" osError="Permission denied (os error 13)" />, <PasswordPopup kind="change" lang={lang} failed="server" />, <EnterPopup lang={lang} changed />, <RecoveryKeyPopup lang={lang} replaced />, <RecoverPopup lang={lang} seedKey="0004-1061" error="typo" />, <ResetPopup lang={lang} readable failed="unreachable" />, <PasswordPopup kind="off" lang={lang} failed="server" />, <PasswordPopup kind="on" lang={lang} failed="unreachable" />, <PasswordPopup kind="newKey" lang={lang} failed="server" cleared />, <DamagedSlotsPopup lang={lang} slots={[DAMAGED]} failed="unreachable" />, <PasswordPopup kind="off" lang={lang} seed={{ now: "secret" }} wrong />, <RecoverPopup lang={lang} seedKey={OTHER_KEY} error="wrong" />, <UnsurePopup lang={lang} kind="on" />, <UnsurePopup lang={lang} kind="newKey" />, <UnsurePopup lang={lang} kind="off" />, <LossPopup lang={lang} items={LOST_MIXED} />, <LossPopup lang={lang} items={LOST_NONE} />, <ClearSlotPopup lang={lang} slot={LOCKED} />, <ForgetPopup lang={lang} />, <ForgetPopup lang={lang} now="plain" />, <ForgetPopup lang={lang} now="none" />, <SignOutPopup lang={lang} />].map((el, i) => <Popup key={i}>{el}</Popup>)}</>, SHARE_LANGS)}</View>
        </Views>
        <Note>Lost values in the question about another platform's sections are named by the labels Settings shows, in the language Tasty runs in; the samples here are English.</Note>
        <CopyTable copy={SETTINGS_HUB_COPY} />
      </Spec>
    </Section>
  );
}
