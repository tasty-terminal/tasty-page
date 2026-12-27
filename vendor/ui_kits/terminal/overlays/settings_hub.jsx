// Tasty UI kit — Settings › General › Tasty Hub: three save slots, the sign-in and the Hub passphrase (2026-12-23).
//   HubHome         the page: signed out, signing in, signed in
//   SlotRow         one slot in every state
//   HubResult       what the last save, clear or get left to say, over the slots
//   SaveSlotScreen  save to a slot: what is in it, how to save, what will be in it, the sections
//   ConfirmPopups   SignOut · ClearSlot · Loss · DamagedSlots · Forget · Reset
//   passphrase popups PasswordPopup (on, change, newKey, off) · EnterPopup · RecoverPopup · UnsurePopup · RecoveryKeyPopup
//   HubPageDemo     all of it wired together, as the Settings window mounts it
// Getting a slot uses ImportScreen of settings_share.jsx. Everything here acts at once: Save and Cancel of the window are
// for the other settings. Copy: settings_hub_copy.js. No tokens of its own.
import React from "react";
import { Button, CenterState, Checkbox, HelpHint, Icon, Input, SecretInput, Tag } from "../../../components/index.js";
import { ht } from "./hub_themes_copy.js";
import { sh } from "./settings_hub_copy.js";
import { ss } from "./settings_share_copy.js";
import { ImportScreen, SHARE_ROWS, importCause, importedToast, useSettledAsk } from "./settings_share.jsx";
import { StatusLine } from "./plugin_auth.jsx";
import { SettingsNote } from "./settings_note.jsx";
import { BODY, BUSY_DELAY_MS, BusyDelay, CAPTION, Col, HEADING, Line, MONO, MUTED, Notice, ONE_LINE, PLATFORM, PopupText, RULE, SHARE_SECTIONS, SectionPicker, SharePage, SharePicker, SharePopup, ShareScreen, WindowLayer, Working, inOrder, listed, sectionName, sectionNames } from "./settings_share_parts.jsx";

export const KEY_FILE = "tasty-hub-recovery-key.txt";
export const PASSWORD_MIN = 10;
export const RECOVERY_KEY = "0004-1061-050R-3GG2-8A1C-60T3-GF6";
const gap = (lang) => (lang === "ja" || lang === "zh-Hans" ? "" : " "); // between two sentences
const SECOND = { ...CAPTION, color: "var(--tasty-text-secondary)" };
// An account as Tasty Hub names it, { name, provider }, both only to be shown: two accounts can have the same name, so which account
// it is, is told by its id. name can be empty · provider: an id, and one this Tasty doesn't know is left out, which is no error.
// {}: the list was never read since the sign-in, so neither is known.
const PROVIDER = { github: "GitHub", google: "Google", naver: "Naver" }; // the same in every language
const ACCOUNT = { name: "Alex Morgan", provider: "github" };
// unreachable, server: the reason sentences of the Tasty Hub themes area · busy: Tasty Hub answered 429, so it did nothing with the
// request · memory: this computer could not give the memory the passphrase needs, before anything was sent
export const hubReason = (r, lang) => (["busy", "memory"].includes(r) ? sh : ht)("reason_" + r, lang);

// ── Sign-in ────────────────────────────────────────────────────────────────
// phase: "out" · "opening" · "waiting" · "openFailed" (still waiting, the address can be copied) · "expired"
// result: the last try's end, on "out". Canceling is no error, so it reads as information.
//   canceled · denied · timeout
//   sign_failed   approved, but Tasty got no sign-in for it, or the browser came back with another refusal. The browser page says failed
//   port_failed   the address on this computer that the browser comes back to could not be opened, so no browser was opened
//   unsure_other  only in UnsurePopup: approved with another account than the one the change was started with, and not taken
// unsure: on "expired", the last change may have been made, so the words ask to see whether it was; also while a notice about imported values that
//         weren't applied is over it. Neither sentence says that the settings or the slots didn't change, as another device may have changed a slot
// A sign-in the key store does not take is no failure: signed in, with HubHome's keystore={false}.
const ENDED = { canceled: "info", denied: "warning", timeout: "warning", unsure_other: "warning", sign_failed: "danger", port_failed: "danger" };
const SignInEnd = ({ lang, result }) => <div role="status"><StatusLine tone={ENDED[result]} small>{sh(result, lang)}</StatusLine></div>;
const SignInWait = ({ lang, phase }) => (phase === "opening"
  ? <Line style={{ minHeight: "var(--tasty-control-height)" }}><Working now>{sh("opening", lang)}</Working></Line>
  : <>
      {phase === "openFailed" && <Notice tone="warning" title={sh("open_failed", lang)}>{sh("open_failed_desc", lang)}</Notice>}
      <Col gap="var(--tasty-space-xs)">
        <Line role="status" style={{ ...BODY, color: "var(--tasty-text-primary)" }}><Working now>{sh("waiting", lang)}</Working></Line>
        <p style={{ ...MUTED, maxWidth: "var(--tasty-measure-md)" }}>{sh("waiting_desc", lang)}</p>
      </Col>
    </>);
export function SignIn({ lang = "en", phase = "out", result, unsure = false, onSignIn, onCancel, onOpenAgain, onCopy }) {
  const start = <Button variant="primary" onClick={onSignIn}>{sh(phase === "expired" ? "sign_in_again" : "sign_in", lang)}</Button>;
  if (phase === "opening") return <SignInWait lang={lang} phase={phase} />;
  if (phase === "waiting" || phase === "openFailed") {
    const failed = phase === "openFailed";
    return (
      <Col gap="var(--tasty-space-md)">
        <SignInWait lang={lang} phase={phase} />
        <Line style={{ flexWrap: "wrap" }}>
          {failed && <Button variant="primary" leadingIcon={<Icon name="copy" size="var(--tasty-icon-size-xs)" />} onClick={onCopy}>{sh("copy_address", lang)}</Button>}
          <Button variant="secondary" onClick={onOpenAgain}>{sh("open_again", lang)}</Button>
          {!failed && <Button variant="ghost" onClick={onCopy}>{sh("copy_address", lang)}</Button>}
          <Button variant="ghost" onClick={onCancel}>{ss("cancel", lang)}</Button>
        </Line>
      </Col>
    );
  }
  if (phase === "expired") return <Notice tone="warning" title={sh("expired", lang)} actions={start}>{sh(unsure ? "expired_unsure" : "expired_desc", lang)}</Notice>;
  return (
    <Col gap="var(--tasty-space-md)">
      {result && <SignInEnd lang={lang} result={result} />}
      <Line gap="var(--tasty-space-md)" style={{ flexWrap: "wrap" }}>
        {start}
        <p style={{ ...MUTED, flex: "1 1 var(--tasty-measure-sm)", minWidth: 0 }}>{sh("sign_in_desc", lang)}</p>
      </Line>
    </Col>
  );
}

// ── Slots ──────────────────────────────────────────────────────────────────
// slot: { n, state, name, at, platform, device, sections, from }
//   from: { section: { platform, version, at } }, for the sections an earlier save wrote. The others have the source of the
//         slot's last save: platform, version and at of the slot itself (sourceOf)
//   empty    nothing in it
//   saved    its contents are known here: an unencrypted slot, or an encrypted one this computer has the key for
//   locked   encrypted, no key here: only the time is known. One button asks for the passphrase
//   newer    saved in a format this Tasty cannot read: only the time is
//            known, and it can be saved to with Start fresh or cleared, not received
//   damaged  it does not open although this computer has the key: only the time is known. The same two ways on as newer
//   older    Tasty Hub gave an older version than this computer saw. It is not read, saved to or cleared: the one way on
//            is deleting this computer's record. The older version can be an empty slot, which has no time (at): then the
//            sentence without one. The other lines with a time are only drawn for contents, which always have one
export function savedLine(slot, lang) {
  if (slot.state !== "saved") return sh("saved_at", lang, slot.at);
  return sh("saved_from", lang, slot.at, PLATFORM[slot.platform]) + (slot.device ? " · " + slot.device : "");
}
// loading: Get… was pressed and the slot is on its way. This row's buttons are disabled at once, and after the busy delay the line
// takes the place of the one with the time, so neither the name nor the buttons move. "saving": the same while a save to it goes on that
// was started before Settings was closed and opened again
export function SlotRow({ slot, lang = "en", loading = false, onSave, onGet, onClear, onUnlock, onForget }) {
  const s = slot.state;
  const known = s === "saved";
  const line = s === "empty" || s === "older" ? null : savedLine(slot, lang);
  const saved = line && <span title={line} style={{ ...MUTED, ...ONE_LINE }}>{line}</span>;
  return (
    <Col gap="var(--tasty-space-xs)" data-hub-slot={slot.n} style={{ padding: "var(--tasty-space-md) 0", borderBottom: RULE }}>
      <Line gap="var(--tasty-space-md)">
        <Col gap="var(--tasty-label-detail-gap)" style={{ flex: 1 }}>
          <Line>
            <span style={{ ...BODY, flex: "none", color: "var(--tasty-text-secondary)" }}>{sh("slot", lang, slot.n)}</span>
            {s === "locked" && <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}><Icon name="lock" size="var(--tasty-icon-size-sm)" /></span>}
            {s === "empty" && <span style={{ ...BODY, color: "var(--tasty-text-muted)" }}>{sh("empty", lang)}</span>}
            {known && (slot.name
              ? <span title={slot.name} style={{ ...BODY, ...ONE_LINE, fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{slot.name}</span>
              : <span style={{ ...BODY, color: "var(--tasty-text-muted)", fontStyle: "var(--tasty-font-style-absent)" }}>{sh("untitled", lang)}</span>)}
          </Line>
          {loading ? <Working before={saved}>{sh(loading === "saving" ? "saving" : "getting", lang)}</Working> : saved}
        </Col>
        <Line gap="var(--tasty-space-xs)" style={{ flex: "none" }}>
          {s === "older" ? <Button variant="secondary" size="sm" onClick={onForget}>{sh("forget", lang)}</Button> : s === "locked" ? <Button variant="secondary" size="sm" onClick={onUnlock}>{sh("pw_enter", lang)}</Button> : <Button variant="secondary" size="sm" data-hub-action="save" disabled={loading} onClick={onSave}>{sh("save_here", lang)}</Button>}
          {known && <Button variant="secondary" size="sm" data-hub-action="get" disabled={loading} onClick={onGet}>{sh("get", lang)}</Button>}
          {s !== "empty" && s !== "older" && <Button variant="ghost" size="sm" disabled={loading} onClick={onClear}>{sh("clear", lang)}</Button>}
        </Line>
      </Line>
      {known && <span style={SECOND}>{sectionNames(slot.sections, lang)}</span>}
      {s === "locked" && <span style={SECOND}>{sh("locked_desc", lang)}</span>}
      {s === "newer" && <StatusLine tone="warning" small>{sh("newer_desc", lang)}</StatusLine>}
      {s === "damaged" && <StatusLine tone="warning" small>{sh("damaged_desc", lang)}</StatusLine>}
      {s === "older" && <StatusLine tone="warning" small>{slot.at ? sh("slot_older", lang, slot.at) : sh("slot_older_no_time", lang)}</StatusLine>}
    </Col>
  );
}

// ── Results ────────────────────────────────────────────────────────────────
// n, name: the slot. Its line stands under a title that does not have the number. The same kinds as a file's, in the words of slots.
//   { kind: "saved", leftOut, repaired, kept }   saved, but not all of it as it is here. kept: the slot already had one of leftOut
//   { kind: "notSaved", cause, osError }         nothing was sent: none (every chosen section would be left out) · made (Tasty could
//                                                not make the settings to save: not ready, the theme folder, another cause) ·
//                                                asked (made, but Settings closed before a question about them was answered) ·
//                                                locked (the slot is as it was, but this computer has no key any more, so it can't be saved to
//                                                before the passphrase is entered. noKey: still so; once it is entered, the text of those four) ·
//                                                busy · unreachable · server (it is certain that Tasty Hub did not save it. After a try that
//                                                lost its answer nothing is certain, also with a 429 to the next one: saveUnsure) ·
//                                                refused (at the only try, and the slot could not be read again: certain too, so only what is there now is not known)
//   { kind: "saveUnsure" | "clearUnsure" | "getFailed", reason } · { kind: "tooLarge", size }
//   { kind: "conflict" }                         the slot read again holds something else than what was sent. The words name nobody: it
//                                                may be another device, or an earlier save from here that was not confirmed
//   { kind: "emptied" }                          the slot read again is empty: cleared on another device or on the website
//   { kind: "keyChanged" }                       the passphrase or the key was changed, or the first save met other data. An earlier try may have
//                                                reached the slot, so the words don't say that nothing was saved
//   { kind: "saveUnknown" }                      Tasty Hub gave a state that the page refuses, or the slot is as it was after a refusal, so nobody can tell. Also a refused save that could not be read again while an earlier save to this slot is not known
// The title says what had changed and stays. The text is picked while drawing, from what the slot's row shows now, so it asks only for what
// can be done now. That is for those four and for getChanged; the other texts say nothing about what is shown.
// shape: the state in that slot's row, or "unseen": no list, or the slot is being cleared or saved, or its row is refused
//   those four   saved, empty: check it, save again · locked: the row's sentence, enter the passphrase · newer, damaged: this computer can't show it and
//                a save replaces it · unseen: not shown yet, refresh
//   getChanged   saved, unseen: check the slot, get again · locked, newer, damaged: the row's sentence · empty: there was nothing to get, when it
//                was empty already then
//   { kind: "getChanged", keys, empty, same }         the slot is not what its row showed when Get… was pressed, so nothing was brought here. keys: the key
//                                                state is another one, so the settings in it may be the same: the title doesn't
//                                                say that its contents changed · empty: there was nothing in it when it was read again · same: it is as it was,
//                                                but this computer has no key any more, so only the title of getFailed fits. Not used when the row is older now or no slot is listed: the page says that itself
//   { kind: "importFailed", cause, at, osError } · { kind: "notApplied", names }   the slot came, importing it ended like this.
//                                                About this computer, so a sign-out leaves them, without n: the slot was that sign-in's
// An import that may be half done, or cannot be undone, is never here: ResultNotice on Import / Export has it, for files and slots.
const notSavedText = (cause, lang) => (["busy", "unreachable", "server"].includes(cause) ? hubReason(cause, lang) : sh({ none: "save_none", asked: "save_not_asked" }[cause] ?? "save_not_made", lang));
export function HubResult({ lang = "en", result: r, shape = "saved", noKey = false, onClose }) {
  const check = (key, unseen) => sh({ locked: "locked_desc", newer: "conflict_hidden", damaged: "conflict_hidden", unseen }[shape] ?? key, lang);
  const got = () => (["locked", "newer", "damaged"].includes(shape) ? sh("get_failed_desc", lang, sh(shape + "_desc", lang)) : sh(r.empty && shape === "empty" ? "get_emptied_desc" : "get_changed_desc", lang));
  const draw = (title, text, { tone, detail, slot = false } = {}) => (
    <Notice tone={tone} title={title} detail={detail} actions={<Button variant="secondary" size="sm" onClick={onClose}>{sh("unsure_close", lang)}</Button>}>
      <Col gap="var(--tasty-space-xs)">{slot && r.n && <span>{sh("slot", lang, r.n)}{r.name && " · " + r.name}</span>}<span>{text}</span></Col>
    </Notice>
  );
  if (r.kind === "saved") {
    const out = r.leftOut?.length > 0, changed = r.repaired?.length > 0;
    const text = <>{out && sh("left_out_desc", lang, sectionNames(r.leftOut, lang)) + (r.kept ? gap(lang) + sh("left_out_kept", lang) : "")}{changed && <span style={out ? { display: "block", paddingTop: "var(--tasty-space-xs)" } : undefined}>{ss("repaired_desc", lang, sectionNames(r.repaired, lang))}</span>}</>;
    return draw(sh(out ? "left_out" : "repaired", lang, r.n), text, { tone: out ? "warning" : "info" });
  }
  if (r.kind === "notSaved") return draw(sh("not_saved", lang, r.n), r.cause !== "locked" && r.cause !== "refused" ? notSavedText(r.cause, lang) : r.cause === "locked" && noKey ? sh("pw_locked_desc", lang) : check("save_check", "save_check_unread"), { detail: r.osError });
  if (r.kind === "saveUnsure") return draw(sh("save_failed", lang), sh("save_failed_desc", lang, hubReason(r.reason, lang)), { slot: true });
  if (r.kind === "conflict") return draw(sh("conflict", lang, r.n), check("conflict_desc", "conflict_unread"), { tone: "warning" });
  if (r.kind === "emptied") return draw(sh("emptied", lang, r.n), check("conflict_desc", "conflict_unread"), { tone: "warning" });
  if (r.kind === "saveUnknown") return draw(sh("save_failed", lang), check("save_check", "save_check_unread"), { slot: true });
  if (r.kind === "keyChanged") return draw(sh("op_conflict", lang), check("save_check", "save_check_unread"), { tone: "warning", slot: true });
  if (r.kind === "tooLarge") return draw(sh("too_large", lang), sh("too_large_desc", lang, r.size), { slot: true });
  if (r.kind === "clearUnsure") return draw(sh("slot", lang, r.n), sh("clear_failed", lang, hubReason(r.reason, lang)));
  if (r.kind === "getFailed") return draw(sh("get_failed", lang), sh("get_failed_desc", lang, hubReason(r.reason, lang)), { slot: true });
  if (r.kind === "getChanged") return draw(r.keys ? sh("op_conflict", lang) : r.same ? sh("get_failed", lang) : sh(r.empty ? "emptied" : "conflict", lang, r.n), got(), { tone: r.same ? undefined : "warning", slot: r.keys || r.same });
  if (r.kind === "notApplied") return draw(ss("not_applied", lang), ss("not_applied_desc", lang, listed(r.names, lang)), { tone: "warning", slot: true });
  return draw(ss("import_failed", lang), importCause(r.cause, lang, r.at, true), { detail: r.osError, slot: true });
}

// ── The page ───────────────────────────────────────────────────────────────
// hint: the description of the one field under the heading, which is its label
const Head = ({ children, right, hint }) => (
  <Line style={{ minHeight: "var(--tasty-button-height-sm)" }}>
    <span style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: "var(--tasty-help-hint-gap)" }}>
      <span style={{ ...HEADING, minWidth: 0 }}>{children}</span>{hint && <HelpHint label={hint} placement="bottom" />}
    </span>{right}
  </Line>
);

// password: "off" · "on" · "locked" (on, and this computer has no key). Off names who can read the slots.
// needsSlots: a slot is older than this computer remembers, so not all three are here to be saved again. Entering the passphrase needs none of them
// keySaved: false while the slots are open with a key that is only in memory. Off and locked have no key, so nothing is said
export function PasswordArea({ lang = "en", password = "off", needsSlots = false, keySaved = true, onOpen = () => {} }) {
  const held = needsSlots && password !== "locked";
  const act = (kind, label, variant = "ghost") => <Button variant={variant} size="sm" disabled={held} onClick={() => onOpen(kind)}>{sh(label, lang)}</Button>;
  return (
    <Col>
      <Head>{sh("password", lang)}</Head>
      <Line style={{ alignItems: "flex-start" }}>
        <Tag variant={password === "on" ? "success" : password === "locked" ? "warning" : "default"}>{sh("pw_" + password, lang)}</Tag>
        <p style={{ ...SECOND, flex: 1 }}>{sh(`pw_${password}_desc`, lang)}</p>
      </Line>
      {password === "on" && !keySaved && <StatusLine small>{sh("pw_key_unsaved", lang)}</StatusLine>}
      {held && <StatusLine small>{sh("pw_needs_slots", lang)}</StatusLine>}
      <Line style={{ flexWrap: "wrap" }}>
        {password === "off" && act("on", "pw_turn_on", "secondary")}
        {password === "locked" && act("enter", "pw_enter", "secondary")}
        {password === "on" && <>{act("change", "pw_change", "secondary")}{act("newKey", "pw_new_key")}{act("off", "pw_turn_off")}</>}
      </Line>
    </Col>
  );
}
// The typed name applies on Set name or Enter. An empty name is allowed. Spaces at the ends are cut off without a word, before the
// name is checked. Only spaces (Zs) are cut: trim() would also cut a tab or a line separator, which have to be told. DEVICE_BAD: what Tasty Hub does not take in a name: control characters, line and paragraph separators, and the
// characters that change the text direction. They are not cut out silently, as most of them cannot be seen.
export const DEVICE_MAX = 64;
// The two descriptions of the field, as two paragraphs of one bubble.
export const deviceHint = (lang) => <span style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}><span>{sh("device_desc", lang)}</span>{" "}<span>{sh("device_sent", lang)}</span></span>;
const DEVICE_BAD = /[\u0000-\u001F\u007F-\u009F\u2028\u2029\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
export function DeviceArea({ lang = "en", device = "", typed, onSet = () => {} }) {
  const [v, setV] = React.useState(typed ?? device);
  const name = v.replace(/^\p{Zs}+|\p{Zs}+$/gu, "");
  const error = DEVICE_BAD.test(name) ? "device_bad_chars" : [...name].length > DEVICE_MAX ? "device_too_long" : null;
  const same = name === device;
  const set = () => { if (!error && !same) onSet(name); };
  return (
    <Col>
      <Head hint={deviceHint(lang)}>{sh("device", lang)}</Head>
      <Line>
        <Input block invalid={!!error} aria-label={sh("device", lang)} placeholder={sh("device_placeholder", lang)} value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); set(); } }} style={{ maxWidth: "var(--tasty-field-width-xl)" }} />
        <Button variant="secondary" disabled={!!error || same} onClick={set}>{sh("device_set", lang)}</Button>
      </Line>
      {error && <StatusLine tone="danger" small>{sh(error, lang)}</StatusLine>}
    </Col>
  );
}

// signedIn: false draws the sign-in (sign: SignIn's props), and the device name when one is set, since signing in sends it.
// signOutLeft: signed out here, but Tasty Hub could not be told to end the connection. A notice over the page, until it is
//              closed, Sign in… is pressed or Settings closes. When Settings closed before the answer, it waits for the next time
//              the page is drawn. Never after Tasty Hub answered 200, also for a connection that was already gone.
// signOutItems: { osError, keyOnly, unsaved, keyUnsaved }. Signed out, but the sign-in was in memory only and the key store can't be used, so what an earlier one
//              saved there may be left. A notice under signOutLeft's, each with its own Close, and gone in the same ways, or
//              once the items are deleted. An earlier sign-in has a connection of its own that this sign-out did not end, so the words
//              point to the website; with keyOnly, only a slot key may be left and nothing is said about a connection. Also shown
//              after a 200 answer. unsaved, for a sign-in: the record could not be written either · keyUnsaved, for a slot key: the record in the
//              file doesn't say to drop it, which an unwritten record alone doesn't mean. Then nothing is sure after Tasty quits, and the words
//              say what the next start may do. With both, the next start may be signed in or not. Neither is about recordUnsaved's
//              notice, which may be closed by then. When it waited for the page to be drawn again, it is picked after Tasty tried to delete the items.
// signOutFailed: { osError }. Settings closed at once after Sign out, and the system key store kept the sign-in or the slot key:
//              still signed in, so the signed-in page starts with it, until it is closed or Try again opens the popup at work.
// slotsView: "loading" · "list" · "failed" (reason)
//   "refused"  the key state this computer remembers as on, but not encrypted. Turning the passphrase off always makes a newer state, so this is
//              never the user's doing, and nothing accepts it
//   "stale"    the key state is older than the one this computer remembers, ForgetPopup is the way on
//   "missing"  this computer remembers the account, with a passphrase or without, and Tasty Hub has no saved data (no key state) for it: the
//              same way on
//   "keyNewer" the key state itself is in a newer format than this Tasty knows. Updating is the one way on: clearing would delete what
//              a newer Tasty can still open
//   "keyBad"   the key state is in a format this Tasty knows and still makes no sense. ResetPopup is offered next to Try again, as
//              starting over needs only the key epoch, which a single slot's answer has too
//              Both are the whole account's. One slot in a newer format or damaged is a row of "list" (SlotRow)
// account: see PROVIDER. It comes with the list and is kept in memory only, so while the first list loads, or when it did not load, there
//          is no name. Loading the list again keeps the one that was read
// store: the saved sign-in is not read yet. "reading": the key store has not answered, which can take as long as its unlock window is
//              open · "failed" ({ osError }): it is locked or refused. It may be the sign-in or only the slot key that can't be read, so the words
//              name neither. Not for a system without a key store, which is keystore={false}
//        { osError, other: true }: it could not be read for another reason, in Tasty or on this computer. The same place, words of its
//        own that name no cause, and a restart as the next thing when Try again keeps failing
// A newer key state that says the passphrase is off is no state of its own: on the same account it is the user's doing on
// another device. This computer forgets the key and draws "list" with password "off", with no notice and no question.
// keystore: false when the sign-in could not be put in the system key store, so it lasts until Tasty closes. It says nothing about the slot key.
// keySaved: false when the slot key could not be put there, as in PasswordArea. Each of the two can be saved without the other
// message: a notice over the slots, one at a time and without Close. It goes once it was seen and the slots are refreshed, another
//          change starts or Settings closes · clearing, getting: the slot being cleared (or several), or loaded for Get…
// saving: the slot a save goes on to (or several), when Settings was closed and opened again before its end. While it was not, the save screen shows it
// results: HubResult's, over the slots. Saves and clears first, then gets, newest first in each. They stay as ShareHome's do.
//          Signed out, or with the sign-in expired, only what an import did on this computer is drawn, first on the page and without the slot.
//          After a sign-out the others are gone. After an expiry they are kept with the account and drawn when its list is here again: their
//          words ask for things that can't be done before the sign-in
const itemsBody = ({ keyOnly, unsaved, keyUnsaved }) => "sign_out_items_body" + (keyOnly ? (keyUnsaved ? "_key_unsaved" : "_key") : unsaved ? (keyUnsaved ? "_both_unsaved" : "_unsaved") : "");
export function HubHome({ lang = "en", signedIn = true, sign, record, recordUnsaved, store, slotsView = "list", account = ["loading", "failed"].includes(slotsView) ? {} : ACCOUNT, keystore = true, keySaved = true, slots = SLOTS, reason = "unreachable", password = "off", device = "", typedDevice, clearing, getting, saving, message, results = [], onCloseResult,
  signOutLeft = false, signOutItems, signOutFailed, onCloseLeft, onCloseItems, onSignOutAgain, onSignOut, onRefresh, onForget, onStartOver, onReadStore, onReadRecord, onDeleteRecord, onCloseRecord, onSlot = () => {}, onPassword, onDevice }) {
  const left = signOutLeft && <Notice tone="warning" title={sh("sign_out_left_title", lang)} actions={<Button variant="secondary" size="sm" onClick={onCloseLeft}>{sh("unsure_close", lang)}</Button>}>{sh("sign_out_left_body", lang)}</Notice>;
  const items = signOutItems && <Notice tone="warning" title={sh("sign_out_items_title", lang)} detail={signOutItems.osError} actions={<Button variant="secondary" size="sm" onClick={onCloseItems}>{sh("unsure_close", lang)}</Button>}>{sh(itemsBody(signOutItems), lang)}</Notice>;
  if (record)
    return (
      <SharePage lang={lang}>
        {left}
        <Notice tone={record.kind === "newer" ? "warning" : "danger"} title={sh("record_title", lang)} detail={record.osError}
          actions={<><Button variant="secondary" size="sm" onClick={onReadRecord}>{ss("try_again", lang)}</Button>{record.kind === "bad" && <Button variant="ghost" size="sm" onClick={onDeleteRecord}>{sh("forget", lang)}</Button>}</>}>{sh({ newer: "record_newer_body", bad: "record_bad_body" }[record.kind] ?? "record_body", lang)}</Notice>
      </SharePage>
    );
  if (store)
    return (
      <SharePage lang={lang}>
        {store === "reading"
          ? <CenterState natural variant="loading" title={sh("store_reading", lang)} />
          : <Notice title={sh(store.other ? "login_unread_title" : "store_title", lang)} detail={store.osError} actions={<Button variant="secondary" size="sm" onClick={onReadStore}>{ss("try_again", lang)}</Button>}>{sh(store.other ? "login_unread_body" : "store_body", lang)}</Notice>}
      </SharePage>
    );
  const unsaved = recordUnsaved && <Notice tone="warning" title={sh("record_unsaved_title", lang)} detail={recordUnsaved.osError} actions={<Button variant="secondary" size="sm" onClick={onCloseRecord}>{sh("unsure_close", lang)}</Button>}>{sh(recordUnsaved.signIn ? "record_unsaved_sign_in" : "record_unsaved_body", lang)}</Notice>;
  const being = [].concat(clearing ?? []), kept = [].concat(saving ?? []);
  const shapeOf = (n) => { const state = slots.find((s) => s.n === n)?.state; return slotsView !== "list" || being.includes(n) || kept.includes(n) || state === "older" ? "unseen" : state; };
  const notices = (signedIn ? results : results.filter((r) => ["importFailed", "notApplied"].includes(r.kind)).map((r) => ({ ...r, n: undefined })))
    .map((r, i) => <HubResult key={i} lang={lang} result={r} shape={shapeOf(r.n)} noKey={slotsView === "list" && password === "locked"} onClose={() => onCloseResult?.(r)} />);
  if (!signedIn)
    return (
      <SharePage lang={lang}>
        {left}
        {items}
        {unsaved}
        {notices}
        <Col><SettingsNote>{sh("intro", lang)}</SettingsNote><SettingsNote>{sh("no_sync", lang)}</SettingsNote></Col>
        <SignIn lang={lang} {...sign} />
        {device !== "" && <DeviceArea key={device} lang={lang} device={device} onSet={onDevice} />}
      </SharePage>
    );
  return (
    <SharePage lang={lang}>
      {signOutFailed && <Notice title={sh("sign_out_failed", lang)} detail={signOutFailed.osError} actions={<><Button variant="secondary" size="sm" onClick={onSignOutAgain}>{ss("try_again", lang)}</Button><Button variant="ghost" size="sm" onClick={onCloseLeft}>{sh("unsure_close", lang)}</Button></>}>{sh("sign_out_failed_body", lang)}</Notice>}
      {unsaved}
      <Col>
        <Head>{sh("account", lang)}</Head>
        <Line gap="var(--tasty-space-md)">
          <Col gap="var(--tasty-label-detail-gap)" style={{ flex: 1 }}>
            <span title={account.name || undefined} style={{ ...BODY, ...ONE_LINE, color: "var(--tasty-text-primary)" }}>{account.name || sh("account_unnamed", lang)}</span>
            {PROVIDER[account.provider] && <span style={{ ...MUTED, ...ONE_LINE }}>{sh("signed_in_with", lang, PROVIDER[account.provider])}</span>}
          </Col>
          <Button variant="ghost" size="sm" onClick={onSignOut}>{sh("sign_out", lang)}</Button>
        </Line>
        {!keystore && <StatusLine small>{sh("keystore", lang)}</StatusLine>}
      </Col>
      <Col>
        <Head right={<Button variant="ghost" size="sm" disabled={slotsView === "loading"} onClick={onRefresh}>{sh("refresh", lang)}</Button>}>{sh("slots", lang)}</Head>
        <SettingsNote>{sh("no_sync", lang)}</SettingsNote>
        {message}
        {notices}
        {slotsView === "loading" && <CenterState natural variant="loading" title={sh("loading", lang)} />}
        {slotsView === "failed" && <CenterState natural variant="error" title={sh("load_failed", lang)} sub={hubReason(reason, lang)} action={<Button variant="secondary" size="sm" onClick={onRefresh}>{ss("try_again", lang)}</Button>} />}
        {slotsView === "refused" && <Notice title={sh("refused_title", lang)} actions={<Button variant="secondary" size="sm" onClick={onRefresh}>{ss("try_again", lang)}</Button>}>{sh("refused_body", lang)}</Notice>}
        {["stale", "missing"].includes(slotsView) && <Notice tone="warning" title={sh(slotsView + "_title", lang)} actions={<><Button variant="secondary" size="sm" onClick={onRefresh}>{ss("try_again", lang)}</Button><Button variant="ghost" size="sm" onClick={onForget}>{sh("forget", lang)}</Button></>}>{sh(slotsView + "_body", lang)}</Notice>}
        {slotsView === "keyNewer" && <Notice tone="warning" title={sh("key_newer_title", lang)} actions={<Button variant="secondary" size="sm" onClick={onRefresh}>{ss("try_again", lang)}</Button>}>{sh("key_newer_body", lang)}</Notice>}
        {slotsView === "keyBad" && <Notice title={sh("key_bad_title", lang)} actions={<><Button variant="secondary" size="sm" onClick={onRefresh}>{ss("try_again", lang)}</Button><Button variant="ghost" size="sm" onClick={onStartOver}>{sh("start_over", lang)}</Button></>}>{sh("key_bad_body", lang)}</Notice>}
        {slotsView === "list" && <div style={{ borderTop: RULE }}>{slots.map((s) => (being.includes(s.n)
          ? <div key={s.n} style={{ padding: "var(--tasty-space-md) 0", borderBottom: RULE }}><Line><span style={{ ...BODY, color: "var(--tasty-text-secondary)" }}>{sh("slot", lang, s.n)}</span><Working>{sh("clearing", lang)}</Working></Line></div>
          : <SlotRow key={s.n} slot={s} lang={lang} loading={kept.includes(s.n) ? "saving" : getting === s.n} onSave={() => onSlot("save", s)} onGet={() => onSlot("get", s)} onClear={() => onSlot("clear", s)} onUnlock={() => onSlot("unlock", s)} onForget={onForget} />))}</div>}
      </Col>
      {/* The passphrase's state comes with the slots, so nothing is said about it before they are here. */}
      {slotsView === "list" && <PasswordArea lang={lang} password={password} keySaved={keySaved} needsSlots={slots.some((s) => s.state === "older")} onOpen={onPassword} />}
      <DeviceArea key={device} lang={lang} device={device} typed={typedDevice} onSet={onDevice} />
    </SharePage>
  );
}

// ── Save to a slot ─────────────────────────────────────────────────────────
// Two choices, one of them always on: the setup wizard's theme card without its sample. Arrow keys move the choice.
function ModeChoice({ lang, mode, onMode, only }) {
  const box = React.useRef(null);
  const card = (id) => {
    const on = mode === id;
    const off = only && only !== id;
    return (
      <div key={id} role="radio" aria-checked={on} aria-disabled={off || undefined} tabIndex={on ? 0 : -1} onClick={() => { if (!off) onMode(id); }}
        style={{ minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-label-detail-gap)", padding: "var(--tasty-space-sm) var(--tasty-space-md)", borderRadius: "var(--tasty-radius)", cursor: off ? "default" : "pointer", outlineOffset: "var(--tasty-focus-ring-offset)",
          border: "var(--tasty-border-width) solid " + (on ? "var(--tasty-accent-primary)" : "var(--tasty-border-control)") }} {...(off ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : {})}>
        <Line gap="var(--tasty-space-xs)" style={{ ...BODY, color: off ? "var(--tasty-text-disabled)" : "var(--tasty-text-primary)" }}>{on && <span style={{ display: "inline-flex", flex: "none" }}><Icon name="check" size="var(--tasty-icon-size-sm)" /></span>}{sh("mode_" + id, lang)}</Line>
        <span style={{ ...CAPTION, color: off ? "var(--tasty-text-disabled)" : "var(--tasty-text-secondary)" }}>{sh(`mode_${id}_desc`, lang)}</span>
      </div>
    );
  };
  const onKey = (e) => {
    if (only || !["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return;
    e.preventDefault();
    onMode(mode === "new" ? "overwrite" : "new");
    requestAnimationFrame(() => box.current?.querySelector('[aria-checked="true"]')?.focus());
  };
  return <div ref={box} role="radiogroup" aria-label={sh("mode", lang)} onKeyDown={onKey} style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "var(--tasty-space-sm)" }}>{["overwrite", "new"].map(card)}</div>;
}
// What the slot holds afterward, one line per kind, a kind with nothing left out.
export function slotResult(now, selected, mode) {
  const kept = now.filter((id) => !selected.includes(id));
  return { overwritten: selected.filter((id) => now.includes(id)), added: selected.filter((id) => !now.includes(id)), kept: mode === "new" ? [] : kept, removed: mode === "new" ? kept : [] };
}
function ResultLines({ lang, now, selected, mode }) {
  const r = slotResult(now, selected, mode);
  return (
    <Col gap="var(--tasty-space-xs)">
      <Head>{sh("result", lang)}</Head>
      <div role="status" style={{ display: "grid", gridTemplateColumns: "max-content minmax(0, 1fr)", columnGap: "var(--tasty-space-md)", rowGap: "var(--tasty-space-xs)", ...CAPTION }}>
        {["overwritten", "added", "kept", "removed"].filter((k) => r[k].length).map((k) => (
          <React.Fragment key={k}>
            <span style={{ color: k === "removed" ? "var(--tasty-accent-warning-raised)" : "var(--tasty-text-muted)" }}>{sh("result_" + k, lang)}</span>
            <span style={{ color: "var(--tasty-text-secondary)" }}>{sectionNames(r[k], lang)}</span>
          </React.Fragment>
        ))}
      </div>
    </Col>
  );
}
// The selected sections that another platform saved, which a save replaces with either choice. The user is asked about them, also
// when nothing is lost: After saving calls them Overwritten and doesn't say that values go. The ones Start fresh removes are not
// among them, as After saving names those. A slot that can't be shown here has no lines, so ReplacePopup asks about all of it.
// n: how many values are lost, 0 for none, null when the section cannot be read · kinds: the labels of those Tasty can name ·
// more: there are others besides kinds. No kinds with n over 0: Tasty can name none of them, but it is certain that they are lost
// Where a section was last saved: { platform, version, at }. The import preview and the question before an overwrite both read it.
export const sourceOf = (slot, id) => slot.from?.[id] ?? { platform: slot.platform, version: slot.version, at: slot.at };
export const lossOf = (slot, selected, here = "linux") => slot.sections.filter((id) => selected.includes(id) && sourceOf(slot, id).platform !== here)
  .map((id) => { const { platform } = sourceOf(slot, id); return { id, platform, n: 0, ...LOST[platform]?.[id] }; });
// phase: "choose" · "saving" · "failed" (reason) · "tooLarge" (size) · "conflict" (diff: { added, changed, removed }) ·
// "emptied" (the slot was cleared meanwhile, on another device or on the website: it is empty now, so there is nothing to choose or compare) ·
// "notSaved" (cause: none or made, osError: nothing was sent; busy: Tasty Hub answered 429) · "leftOut" (left: section ids that cannot be saved. With Start fresh
// the slot would lose its own ones, which After saving did not say, so nothing was sent and they are no longer in selected)
// After a conflict slot is the latest one, and the same button saves again over it. The latest one can be newer or damaged: then there is
// no diff, Start fresh is the only mode, and the notice says that it replaces what can't be shown here.
// One notice at a time. It goes when the button is pressed again; choosing sections, a mode or a name leaves it there
export const NAME_MAX = 32;
export function SaveSlotScreen({ lang = "en", slot, encrypted = false, selected = SHARE_SECTIONS, onSelected = () => {}, mode = "overwrite", onMode = () => {}, name = "", onName = () => {}, phase = "choose", reason = "unreachable", size = "4.6 MiB", diff, cause = "none", osError, left = [], onBack, onSave, onRefresh }) {
  const s = slot.state;
  const long = [...name].length > NAME_MAX;
  const saving = phase === "saving";
  const shut = s === "newer" || s === "damaged";
  const how = shut ? "new" : mode;
  const keeps = s === "saved" && how === "overwrite" && slot.sections.some((id) => !selected.includes(id));
  const lines = diff && ["added", "changed", "removed"].filter((k) => diff[k]?.length);
  return (
    <ShareScreen lang={lang} title={sh("save_screen", lang, slot.n)} onBack={onBack} action={<>
      {saving && <Working>{sh("saving", lang)}</Working>}
      <Button variant="primary" size="sm" disabled={saving || long || !selected.length} title={selected.length ? undefined : ss("none_selected", lang)} onClick={onSave}>{sh("save_action", lang)}</Button>
    </>}>
      {phase === "failed" && <Notice title={sh("save_failed", lang)} actions={<Button variant="secondary" size="sm" onClick={onRefresh}>{sh("refresh", lang)}</Button>}>{sh("save_failed_desc", lang, hubReason(reason, lang))}</Notice>}
      {phase === "notSaved" && <Notice title={sh("not_saved", lang, slot.n)} detail={osError}>{notSavedText(cause, lang)}</Notice>}
      {phase === "leftOut" && <Notice tone="warning" title={ss("list_updated", lang)}>{sh("left_out_check", lang, sectionNames(left, lang))}</Notice>}
      {phase === "tooLarge" && <Notice title={sh("too_large", lang)}>{sh("too_large_desc", lang, size)}{keeps && gap(lang) + sh("too_large_kept", lang)}</Notice>}
      {phase === "conflict" && <Notice tone="warning" title={sh("conflict", lang, slot.n)} lines={lines ? lines.map((k) => sh("conflict_" + k, lang, sectionNames(diff[k], lang))) : []}>
        {sh(shut ? "conflict_hidden" : "conflict_desc", lang)}</Notice>}
      {phase === "emptied" && <Notice tone="warning" title={sh("emptied", lang, slot.n)}>{sh("emptied_desc", lang)}</Notice>}
      {!encrypted && <StatusLine tone="warning" small>{sh("plain_warn", lang)}</StatusLine>}
      {s !== "empty" && (
        <Col gap="var(--tasty-space-xs)">
          <Head>{sh("in_slot", lang)}</Head>
          {slot.name && <span style={{ ...BODY, color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{slot.name}</span>}
          <span style={{ ...MUTED, overflowWrap: "anywhere" }}>{savedLine(slot, lang)}</span>
          {s === "saved" && <span style={SECOND}>{sectionNames(slot.sections, lang)}</span>}
        </Col>
      )}
      {s !== "empty" && (
        <Col gap="var(--tasty-space-xs)">
          <Head>{sh("mode", lang)}</Head>
          <ModeChoice lang={lang} mode={how} onMode={(m) => { if (!saving) onMode(m); }} only={shut ? "new" : null} />
          {shut && <span style={SECOND}>{sh("mode_" + s, lang)}</span>}
        </Col>
      )}
      {s === "saved" && selected.length > 0 && <ResultLines lang={lang} now={slot.sections} selected={selected} mode={how} />}
      <Col gap="var(--tasty-space-xs)">
        <Head>{sh("slot_name", lang)}</Head>
        <Input block invalid={long} disabled={saving} aria-label={sh("slot_name", lang)} placeholder={sh("slot_name_hint", lang)} value={name} onChange={(e) => onName(e.target.value)} style={{ maxWidth: "var(--tasty-field-width-xl)" }} />
        {long && <StatusLine tone="danger" small>{sh("name_too_long", lang)}</StatusLine>}
      </Col>
      <SectionPicker lang={lang} selected={selected} onSelected={onSelected} disabled={saving} />
    </ShareScreen>
  );
}

// ── Confirms ───────────────────────────────────────────────────────────────
// Cancel has the first focus where something is lost.
const Cancel = ({ lang, onClick, first, disabled, name = "cancel" }) => <Button variant="ghost" disabled={disabled} data-first-focus={first ? "" : undefined} onClick={onClick}>{ss(name, lang)}</Button>;
// busy: the slot key, then the sign-in are deleted from this computer. With both gone it is signed out, and the popup waits for Tasty
// Hub's answer, 5 seconds at most, so it cannot be pressed twice, and then closes whatever the answer is (HubHome signOutLeft).
// failed: the system key store did not delete one of them (osError). Still signed in and Tasty Hub was not told, so the popup stays
// and the same press tries again.
export const SignOutPopup = ({ lang = "en", busy = false, failed = false, osError, onCancel, onConfirm }) => (
  <SharePopup lang={lang} title={sh("sign_out_title", lang)} left={busy && <Working>{sh("signing_out", lang)}</Working>} actions={<><Cancel lang={lang} disabled={busy} onClick={onCancel} /><Button variant="primary" disabled={busy} onClick={onConfirm}>{failed && !busy ? ss("try_again", lang) : sh("sign_out_confirm", lang)}</Button></>}>
    {failed && !busy && <Notice title={sh("sign_out_failed", lang)} detail={osError}>{sh("sign_out_failed_body", lang)}</Notice>}
    <PopupText>{sh("sign_out_body", lang)}</PopupText>
  </SharePopup>
);
export const ClearSlotPopup = ({ lang = "en", slot, onCancel, onConfirm }) => (
  <SharePopup lang={lang} tone="danger" title={sh("clear_title", lang, slot.n)} actions={<><Cancel lang={lang} first onClick={onCancel} /><Button variant="danger" onClick={onConfirm}>{sh("clear_confirm", lang)}</Button></>}>
    <PopupText>{sh("clear_body", lang)}{slot.state !== "saved" && gap(lang) + sh("clear_unknown", lang)}</PopupText>
    <Col gap="var(--tasty-label-detail-gap)">
      {slot.name && <span style={{ ...BODY, color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{slot.name}</span>}
      <span style={{ ...MUTED, overflowWrap: "anywhere" }}>{savedLine(slot, lang)}</span>
      {slot.state === "saved" && <span style={MUTED}>{sectionNames(slot.sections, lang)}</span>}
    </Col>
  </SharePopup>
);
// items: lossOf's rows · from: as SharePopup's
export const LossPopup = ({ lang = "en", items, from, onCancel, onConfirm }) => {
  const some = items.some((i) => i.n > 0), unsure = items.some((i) => i.n !== 0); // null: Tasty cannot tell, so it does not say that values are lost
  const line = (i) => (i.n === null ? sh("loss_row_unknown", lang) : i.n === 0 ? sh("loss_row_none", lang) : !i.kinds ? sh("loss_row_unnamed", lang, i.n) : i.more ? sh("loss_row_more", lang, i.n, i.kinds) : i.n === 1 ? sh("loss_row_one", lang, i.n, i.kinds) : sh("loss_row", lang, i.n, i.kinds));
  return (
    <SharePopup lang={lang} from={from} tone={unsure ? "warning" : undefined} title={sh(some ? "loss_title" : "loss_title_none", lang)}
      actions={<><Cancel lang={lang} first onClick={onCancel} /><Button variant={unsure ? "danger" : "primary"} onClick={onConfirm}>{sh(unsure ? "loss_confirm" : "save_action", lang)}</Button></>}>
      <PopupText>{sh(some ? "loss_body" : "loss_body_none", lang)}</PopupText>
      <div style={{ borderTop: RULE }}>{items.map((i) => (
        <Col key={i.id} gap="var(--tasty-label-detail-gap)" style={{ padding: "var(--tasty-space-sm) 0", borderBottom: RULE }}>
          <Line style={{ justifyContent: "space-between" }}><span style={{ ...BODY, color: "var(--tasty-text-primary)" }}>{sectionName(i.id, lang)}</span><span style={{ ...MUTED, flex: "none" }}>{sh("loss_source", lang, PLATFORM[i.platform])}</span></Line>
          <span style={SECOND}>{line(i)}</span>
        </Col>
      ))}</div>
    </SharePopup>
  );
};
// Before a save to a slot in a newer format or a damaged one: this computer can't show what the save deletes, and Start fresh was
// not the user's choice there, as it is the only one.
export const ReplacePopup = ({ lang = "en", slot, onCancel, onConfirm }) => (
  <SharePopup lang={lang} tone="warning" title={sh("replace_title", lang, slot.n)} actions={<><Cancel lang={lang} first onClick={onCancel} /><Button variant="danger" onClick={onConfirm}>{sh("loss_confirm", lang)}</Button></>}>
    <PopupText>{sh("replace_body", lang)}</PopupText>
    <span style={MUTED}>{savedLine(slot, lang)}</span>
  </SharePopup>
);
// Every change of the passphrase or the recovery key opens all three slots and saves them again, so one that does not open
// stops it. That includes a new passphrase set with the recovery key. Asked after the change is confirmed and before anything
// is sent. Clearing them comes first, then the change.
// failed: a reason. It is not certain that every slot was cleared, so the change was not sent. slots are those still damaged
export const DamagedSlotsPopup = ({ lang = "en", slots, busy = false, failed, onCancel, onConfirm }) => (
  <SharePopup lang={lang} tone="danger" title={sh("damaged_ask_title", lang)} left={busy && <Working>{sh("clearing", lang)}</Working>}
    actions={<><Cancel lang={lang} first disabled={busy} onClick={onCancel} /><Button variant="danger" disabled={busy} onClick={onConfirm}>{sh("damaged_ask_confirm", lang)}</Button></>}>
    {failed && !busy && <Notice>{sh("clear_failed", lang, hubReason(failed, lang))}</Notice>}
    <PopupText>{sh("damaged_ask_body", lang)}</PopupText>
    <div style={{ borderTop: RULE }}>{slots.map((s) => (
      <Line key={s.n} style={{ justifyContent: "space-between", padding: "var(--tasty-space-sm) 0", borderBottom: RULE }}><span style={{ ...BODY, color: "var(--tasty-text-primary)" }}>{sh("slot", lang, s.n)}</span><span style={MUTED}>{savedLine(s, lang)}</span></Line>
    ))}</div>
  </SharePopup>
);
// Deletes what this computer remembers of the account (whether the passphrase was on, how new the key state and the slots
// were, the key), so that it goes on like a computer that never saw the account.
// now: the state Tasty Hub has: "encrypted" · "plain" · "none" (no saved data and no key state, and a passphrase is turned on before the next save)
export const ForgetPopup = ({ lang = "en", now = "encrypted", onCancel, onConfirm }) => (
  <SharePopup lang={lang} tone="warning" title={sh("forget_title", lang)} actions={<><Cancel lang={lang} first onClick={onCancel} /><Button variant="danger" onClick={onConfirm}>{sh("forget_ok", lang)}</Button></>}>
    <PopupText>{sh(now === "none" ? "forget_body_none" : "forget_body", lang)}</PopupText>
    {now !== "none" && <Col gap="var(--tasty-space-xs)">
      {(now === "encrypted" ? ["settings", "pass", "plain"] : ["settings"]).map((k) => <StatusLine key={k} tone="warning" small>{sh("forget_risk_" + k, lang)}</StatusLine>)}
    </Col>}
    {now !== "encrypted" && <Notice tone="warning">{sh("forget_now_" + now, lang)}</Notice>}
    <PopupText>{sh("forget_after", lang)}{now === "encrypted" && gap(lang) + sh("forget_after_pass", lang)}</PopupText>
  </SharePopup>
);
// The record file is damaged, so nothing in it is known: neither the account nor what Tasty Hub had. ForgetPopup is for a record that was read.
// It signs out too, so busy is that of SignOutPopup, and HubHome's signOutLeft follows when Tasty Hub could not be told. failed: the key store did not let
// a sign-in or the slot key be read or deleted. Its body doesn't say that the user is signed in, as SignOutPopup's does: without the record nobody can tell.
export const DeleteRecordPopup = ({ lang = "en", busy = false, failed = false, osError, onCancel, onConfirm }) => (
  <SharePopup lang={lang} tone="warning" title={sh("record_delete_title", lang)} left={busy && <Working>{sh("signing_out", lang)}</Working>} actions={<><Cancel lang={lang} first disabled={busy} onClick={onCancel} /><Button variant="danger" disabled={busy} onClick={onConfirm}>{failed && !busy ? ss("try_again", lang) : sh("record_delete_ok", lang)}</Button></>}>
    {failed && !busy && <Notice title={sh("sign_out_failed", lang)} detail={osError}>{sh("record_delete_failed", lang)}</Notice>}
    <PopupText>{sh("record_delete_body", lang)}</PopupText>
    <StatusLine tone="warning" small>{sh("record_delete_risk", lang)}</StatusLine>
  </SharePopup>
);
// readable: this computer has the key, so its settings can still be received before the slots are cleared
export function ResetPopup({ lang = "en", acked = false, readable = false, busy, failed, onCancel, onConfirm }) {
  const [ok, setOk] = React.useState(acked);
  return (
    <SharePopup lang={lang} tone="danger" title={sh("reset_title", lang)} left={busy && <Working>{sh("clearing", lang)}</Working>}
      actions={<><Cancel lang={lang} first disabled={busy} onClick={onCancel} /><Button variant="danger" disabled={!ok || busy} onClick={onConfirm}>{sh("reset_confirm", lang)}</Button></>}>
      {failed && !busy && <ChangeFailed lang={lang} name="reset_failed" reason={failed} />}
      <PopupText>{sh("reset_body", lang)}</PopupText>
      {readable && <Notice tone="info">{sh("reset_readable", lang)}</Notice>}
      <Checkbox label={sh("reset_ack", lang)} checked={ok} disabled={busy} onChange={(e) => setOk(e.target.checked)} />
    </SharePopup>
  );
}

// ── How a change ends ──────────────────────────────────────────────────────
// Turning the passphrase on or off, changing it, a new recovery key, and clearing all slots are one commit each. Besides
// done there are three ends:
//   failed    it is certain that nothing was committed: ChangeFailed in the popup, what was typed is kept
//   conflict  what is there is neither the earlier state nor what was sent: the popup closes, the page loads the latest state, ConflictNotice over the slots
//   unsure    no answer, and reading the state back failed too: UnsurePopup until an answer comes
// cleared: at least one damaged slot was cleared before it, maybe not all of them, so not everything is as it was. Failed and conflict both say so
// reason: hubReason's, or { newer: [n] }, the slots whose envelope is in a newer format than this Tasty knows. They can't be saved again, so
// the change stopped before it was sent. Trying again doesn't help before an update, and the words say so. Never for clearing all slots
const failedText = (reason, cleared, lang) => (reason.newer
  ? sh(cleared ? "op_newer_cleared" : "op_newer_desc", lang, listed(reason.newer.map((n) => sh("slot", lang, n)), lang))
  : sh(cleared ? "op_failed_cleared" : "op_failed_desc", lang, hubReason(reason, lang)));
const ChangeFailed = ({ lang, name, reason, cleared }) => <Notice title={sh(name, lang)}>{failedText(reason, cleared, lang)}</Notice>;
// unread: the latest state is not on the page, since the list did not load
// unsure: a try had no answer whose result is certain, or, with unread, an earlier change from this computer is not known, whatever it was, so what is there now may have come after a change of this computer that was
// made. The words then don't say that it wasn't applied. A change of the passphrase or the key that lost its answer is certain when the account
// has moved on and the number of the key state has not: it was not made, so it is not unsure
// same: with unsure, and what is there now is still the state from before, so the title doesn't say that something changed. Also with cleared and unread, when the try
// lost its answer and what was read is refused as a whole, as it is not certain then that something changed
// held: with same, or with unsure and unread after a try that lost its answer, a new recovery key is still held, since the change may arrive late: "key", or "first" while the passphrase is off, as there is no old key
// untouched: the passphrase changed elsewhere while a popup of it was open and its button was not pressed. Nothing was sent, and a save or a clear
// that was still running may have just been made, so the title stands alone and nothing is said about what was done on this computer
export const ConflictNotice = ({ lang = "en", cleared, unread, unsure, same, held, untouched }) => (
  <Notice tone="warning" title={sh(same ? "unsure_title" : "op_conflict", lang)}>
    {untouched ? null : <>{sh("op_conflict" + (unsure ? "_unsure" : "") + (cleared ? "_cleared" : "") + (unread ? "_unread" : cleared || unsure ? "" : "_desc"), lang)}{held && gap(lang) + sh(held === "first" ? "unsure_key_first" : "unsure_key", lang)}</>}
  </Notice>
);
// The new recovery key is gone and was not confirmed: Tasty quit, or the user signed out, before that. It names no cause.
// canMake: the slots are open here and none is older, so the button opens the popup New recovery key. Without it only Close is there
export const KeyGoneNotice = ({ lang = "en", canMake = true, onNewKey, onClose }) => (
  <Notice tone="warning" title={sh("key_gone_title", lang)} actions={<>{canMake && <Button variant="secondary" size="sm" onClick={onNewKey}>{sh("pw_new_key", lang)}</Button>}<Button variant={canMake ? "ghost" : "secondary"} size="sm" onClick={onClose}>{sh("unsure_close", lang)}</Button></>}>{sh("key_gone_body", lang)}</Notice>
);
// kind: "on" · "change" · "newKey" · "recover" · "off" · "reset". The first four made a recovery key. It is held, not shown
// as done, and nothing but an answer closes the popup: made, RecoveryKeyPopup shows it; certainly not made, it is dropped and the end
// is failed or conflict; still the state from before, it stays held and the end is ConflictNotice with same and held. Closing Settings
// keeps the state, and the page opens on this popup again.
// sign: the sign-in expired, so nothing can be checked before the same account signs in again, which happens in this popup.
//   { phase: "expired" | "opening" | "waiting" | "openFailed", result }, as in SignIn. With busy: signed in, and being checked.
// held: what is held, "key" or "first" as in ConflictNotice. It follows from kind, except that an earlier try can leave a key while this change
// makes none. A change that Tasty Hub refused at its only try never comes here: it was not made, so it ends as ConflictNotice, with unread when the list did not load, and with unsure then while an earlier change is not known.
// account: the one the change was started with. Without a name the words say the same account.
const unsureExpired = (lang, { name, provider }) => (!name ? sh("unsure_expired_same", lang) : PROVIDER[provider] ? sh("unsure_expired", lang, name, PROVIDER[provider]) : sh("unsure_expired_name", lang, name));
const HELD = { on: "first", change: "key", newKey: "key", recover: "key" };
export function UnsurePopup({ lang = "en", kind, reason = "unreachable", busy = false, account = ACCOUNT, held = HELD[kind], sign, onAgain, onClose, onSignIn, onCancelSignIn, onOpenAgain, onCopy }) {
  const holds = Boolean(held);
  const waits = Boolean(sign) && sign.phase !== "expired", failed = sign?.phase === "openFailed";
  const close = !holds && <Button variant="ghost" disabled={busy} onClick={onClose}>{sh("unsure_close", lang)}</Button>;
  const copy = (first) => <Button variant={first ? "primary" : "ghost"} data-first-focus={first ? "" : undefined} leadingIcon={first ? <Icon name="copy" size="var(--tasty-icon-size-xs)" /> : undefined} onClick={onCopy}>{sh("copy_address", lang)}</Button>;
  const again = <Button variant="secondary" data-first-focus={failed ? undefined : ""} onClick={onOpenAgain}>{sh("open_again", lang)}</Button>;
  return (
    <SharePopup lang={lang} tone="warning" title={sh("unsure_title", lang)} left={busy && <Working>{sh("checking", lang)}</Working>}
      actions={waits
        ? <><Cancel lang={lang} first={sign.phase === "opening"} onClick={onCancelSignIn} />{sign.phase !== "opening" && (failed ? <>{again}{copy(true)}</> : <>{copy()}{again}</>)}</>
        : <>{close}<Button variant="primary" data-first-focus="" disabled={busy} onClick={sign ? onSignIn : onAgain}>{sh(sign ? "sign_in_again" : "unsure_again", lang)}</Button></>}>
      <PopupText>{sign ? <span style={{ overflowWrap: "anywhere" }}>{unsureExpired(lang, account)}</span> : <>{sh("unsure_desc", lang, hubReason(reason, lang))} {sh("unsure_check", lang)}</>}</PopupText>
      {sign?.result && !waits && !busy && <SignInEnd lang={lang} result={sign.result} />}
      {waits && <SignInWait lang={lang} phase={sign.phase} />}
      {holds && <Notice tone="warning">{sh(held === "first" ? "unsure_key_first" : "unsure_key", lang)}</Notice>}
    </SharePopup>
  );
}

// ── Passphrases ──────────────────────────────────────────────────────────────
function Field({ label, hint, error, children }) {
  return <Col gap="var(--tasty-space-xs)"><span style={SECOND}>{label}</span>{children}{error ? <StatusLine tone="danger" small>{error}</StatusLine> : hint && <span style={MUTED}>{hint}</span>}</Col>;
}
const Secret = ({ lang, ...p }) => <SecretInput showLabel={sh("pw_show", lang)} hideLabel={sh("pw_hide", lang)} {...p} />;
// The new passphrase twice. Length is checked when the first field is left and on the button, the match when the second is
// left and on the button. Once an error shows, it clears as soon as the text is right. No strength meter.
function useNewPassword(seed = {}) {
  const [a, setA] = React.useState(seed.a ?? "");
  const [b, setB] = React.useState(seed.b ?? "");
  const [left, setLeft] = React.useState({ a: !!seed.checked, b: !!seed.checked });
  const short = [...a].length < PASSWORD_MIN;
  return { a, b, setA, setB, short, differ: a !== b, showShort: left.a && short && a !== "", showDiffer: left.b && b !== "" && a !== b,
    leave: (k) => setLeft((l) => ({ ...l, [k]: true })), check: () => { setLeft({ a: true, b: true }); return !short && a === b; }, ready: a !== "" && b !== "" };
}
const NewPassword = ({ lang, pw, busy, first }) => (
  <>
    <Field label={sh("pw_new", lang)} hint={sh("pw_min", lang)} error={pw.showShort && sh("pw_short", lang)}>
      <Secret lang={lang} data-first-focus={first ? "" : undefined} aria-label={sh("pw_new", lang)} value={pw.a} invalid={pw.showShort} disabled={busy} onChange={(e) => pw.setA(e.target.value)} onBlur={() => pw.leave("a")} /></Field>
    <Field label={sh("pw_repeat", lang)} error={pw.showDiffer && sh("pw_mismatch", lang)}>
      <Secret lang={lang} aria-label={sh("pw_repeat", lang)} value={pw.b} invalid={pw.showDiffer} disabled={busy} onChange={(e) => pw.setB(e.target.value)} onBlur={() => pw.leave("b")} /></Field>
  </>
);
// kind: "on" · "change" · "newKey" · "off". wrong: the current passphrase did not open the key, which a wrong passphrase and changed data both cause · failed: a reason, see ChangeFailed
// onForgot: a computer that has the key still needs a way to a new passphrase, so the kinds that ask for it have the link
const PW = {
  on: { title: "on_title", desc: "on_desc", confirm: "on_confirm", busy: "encrypting", failed: "on_failed", fresh: true },
  change: { title: "change_title", desc: "change_desc", confirm: "change_confirm", busy: "encrypting", failed: "change_failed", current: true, fresh: true },
  newKey: { title: "new_key_title", desc: "new_key_desc", confirm: "new_key_confirm", busy: "new_key_working", failed: "new_key_failed", current: true },
  off: { title: "off_title", desc: "off_body", confirm: "off_confirm", busy: "off_working", failed: "off_failed", current: true, tone: "warning", action: "danger" },
};
export function PasswordPopup({ lang = "en", kind, seed = {}, busy = false, wrong = false, failed, cleared, onCancel, onConfirm = () => {}, onForgot }) {
  const k = PW[kind];
  const pw = useNewPassword(seed);
  const [now, setNow] = React.useState(seed.now ?? "");
  const [seen, setSeen] = React.useState(false);
  const bad = wrong && !seen;
  const ready = (!k.fresh || pw.ready) && (!k.current || now !== "");
  const go = () => { if (!busy && ready && (!k.fresh || pw.check())) { setSeen(false); onConfirm(now); } };
  return (
    <SharePopup lang={lang} tone={k.tone} title={sh(k.title, lang)} onEnter={go} left={busy ? <Working>{sh(k.busy, lang)}</Working> : k.current && <Button variant="ghost" onClick={onForgot}>{sh("forgot", lang)}</Button>}
      actions={<><Cancel lang={lang} disabled={busy} onClick={onCancel} /><Button variant={k.action || "primary"} disabled={busy || !ready} onClick={go}>{sh(k.confirm, lang)}</Button></>}>
      <PopupText>{sh(k.desc, lang)}</PopupText>
      {failed && !busy && <ChangeFailed lang={lang} name={k.failed} reason={failed} cleared={cleared} />}
      {k.current && <Field label={sh("pw_current", lang)} error={bad && sh("pw_wrong", lang)}>
        <Secret lang={lang} data-first-focus="" aria-label={sh("pw_current", lang)} value={now} invalid={bad} disabled={busy} onChange={(e) => { setNow(e.target.value); setSeen(true); }} /></Field>}
      {k.fresh && <NewPassword lang={lang} pw={pw} busy={busy} first={!k.current} />}
      {k.fresh && <Notice tone="warning">{sh("no_recovery", lang)}</Notice>}
    </SharePopup>
  );
}
// changed: the key this computer remembers is of an older key state. Another device changed the passphrase or only made a
// new recovery key, which this computer cannot tell apart, so it asks for the one in use
// failed: "memory", the passphrase could not be tried. It says nothing about whether it is right, so what was typed stays and is not marked
// needsSlots: as in PasswordArea. Forgot leads to a new passphrase, so it waits too
// remembers: false while the sign-in or the slot key could not be saved, so that the field does not promise that the passphrase is not asked for again
export function EnterPopup({ lang = "en", seed = "", changed = false, remembers = true, busy = false, wrong = false, failed, needsSlots = false, onCancel, onConfirm = () => {}, onForgot }) {
  const [v, setV] = React.useState(seed);
  const [seen, setSeen] = React.useState(false);
  const bad = wrong && !seen;
  const go = () => { if (v && !busy) { setSeen(false); onConfirm(v); } };
  return (
    <SharePopup lang={lang} title={sh("enter_title", lang)} onEnter={go} left={busy ? <Working>{sh("checking", lang)}</Working> : <Button variant="ghost" disabled={needsSlots} onClick={onForgot}>{sh("forgot", lang)}</Button>}
      actions={<><Cancel lang={lang} disabled={busy} onClick={onCancel} /><Button variant="primary" disabled={busy || !v} onClick={go}>{sh("enter_confirm", lang)}</Button></>}>
      {changed && <Notice tone="info">{sh("enter_changed", lang)}</Notice>}
      {failed && !busy && <Notice>{hubReason(failed, lang)}</Notice>}
      <Field label={sh("password", lang)} hint={remembers ? sh("enter_desc", lang) : undefined} error={bad && sh("pw_wrong", lang)}>
        <Secret lang={lang} data-first-focus="" aria-label={sh("password", lang)} value={v} invalid={bad} disabled={busy} onChange={(e) => { setV(e.target.value); setSeen(true); }} /></Field>
      {needsSlots && <StatusLine small>{sh("pw_needs_slots", lang)}</StatusLine>}
    </SharePopup>
  );
}

// ── Recovery key ───────────────────────────────────────────────────────────
// 26 characters of Crockford Base32 for 16 bytes, then one check character: the number modulo 37, where 32 to 36 are
// * ~ $ = U. Typed or pasted in either case, with or without hyphens and spaces, O read as 0 and I and L as 1.
const KEY_SET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ*~$=U";
// The 27 characters, or null for a typo. A key that is right in form can still open nothing.
export function readKey(v) {
  const t = v.toUpperCase().replace(/[-\s]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
  const at = [...t].map((c) => KEY_SET.indexOf(c));
  if (at.length !== 27 || at[0] > 7 || at.some((x, i) => x < 0 || (i < 26 && x > 31))) return null;
  return at.slice(0, 26).reduce((sum, x) => (sum * 32 + x) % 37, 0) === at[26] ? t : null;
}
// step 1 asks for the key, step 2 for the new passphrase, then RecoveryKeyPopup. Back keeps the key.
export function RecoverPopup({ lang = "en", step = 1, seedKey = "", seed, busy = false, error, failed, cleared, onCancel, onNext = () => {}, onBack, onConfirm = () => {}, onLost }) {
  const [key, setKey] = React.useState(seedKey);
  const [seen, setSeen] = React.useState(false);
  const pw = useNewPassword(seed);
  const [typo, setTypo] = React.useState(false);
  const bad = !seen && (typo ? "typo" : error);
  const next = () => { if (!key || busy) return; const ok = readKey(key); setSeen(false); setTypo(!ok); if (ok) onNext(ok); };
  const go = () => { if (!busy && pw.ready && pw.check()) onConfirm(); };
  if (step === 2)
    return (
      <SharePopup lang={lang} key="new" title={sh("recover_new_title", lang)} onEnter={go} left={busy ? <Working>{sh("encrypting", lang)}</Working> : <Cancel lang={lang} name="back" onClick={onBack} />}
        actions={<><Cancel lang={lang} disabled={busy} onClick={onCancel} /><Button variant="primary" disabled={busy || !pw.ready} onClick={go}>{sh("change_confirm", lang)}</Button></>}>
        <PopupText>{sh("recover_new_desc", lang)}</PopupText>
        {failed && !busy && <ChangeFailed lang={lang} name="change_failed" reason={failed} cleared={cleared} />}
        <NewPassword lang={lang} pw={pw} busy={busy} first />
        <Notice tone="warning">{sh("no_recovery", lang)}</Notice>
      </SharePopup>
    );
  return (
    <SharePopup lang={lang} key="key" title={sh("recover_title", lang)} onEnter={next} left={busy ? <Working>{sh("checking", lang)}</Working> : <Button variant="ghost" onClick={onLost}>{sh("lost_both", lang)}</Button>}
      actions={<><Cancel lang={lang} disabled={busy} onClick={onCancel} /><Button variant="primary" disabled={busy || !key} onClick={next}>{sh("next", lang)}</Button></>}>
      <PopupText>{sh("recover_desc", lang)}</PopupText>
      <Field label={sh("recover_field", lang)} hint={sh("recover_hint", lang)} error={bad && sh("recover_" + bad, lang)}>
        <span data-first-focus=""><Input block mono autoComplete="off" spellCheck={false} aria-label={sh("recover_field", lang)} value={key} invalid={!!bad} disabled={busy} onChange={(e) => { setKey(e.target.value); setSeen(true); }} inputStyle={{ fontSize: "var(--tasty-font-size-body)" }} /></span></Field>
    </SharePopup>
  );
}
// Shown once. Esc does nothing and there is no close button: Done, after the checkbox, is the only way out.
// replaced: an earlier key stopped working · saveFailed: the file was not written · acked: the checkbox's first state
export function RecoveryKeyPopup({ lang = "en", value = RECOVERY_KEY, replaced = false, saveFailed = false, acked = false, onCopy, onSave, onDone }) {
  const [ok, setOk] = React.useState(acked);
  return (
    <SharePopup lang={lang} title={sh("key_title", lang)} actions={<Button variant="primary" disabled={!ok} onClick={onDone}>{sh("done", lang)}</Button>}>
      <PopupText>{sh("key_desc", lang)}{replaced && gap(lang) + sh("key_old", lang)}</PopupText>
      <Input block mono readOnly aria-label={sh("recover_field", lang)} value={value} onFocus={(e) => e.target.select()} inputStyle={{ fontSize: "var(--tasty-font-size-max)", textAlign: "center" }} />
      <Line style={{ flexWrap: "wrap" }}>
        <Button variant="secondary" data-first-focus="" leadingIcon={<Icon name="copy" size="var(--tasty-icon-size-xs)" />} onClick={onCopy}>{sh("key_copy", lang)}</Button>
        <Button variant="secondary" leadingIcon={<Icon name="download" size="var(--tasty-icon-size-xs)" />} onClick={onSave}>{sh("key_save", lang)}</Button>
      </Line>
      {saveFailed && <StatusLine tone="danger" small>{sh("key_save_failed", lang)}</StatusLine>}
      <Checkbox label={sh("key_ack", lang)} checked={ok} onChange={(e) => setOk(e.target.checked)} />
    </SharePopup>
  );
}
// The text file Save to a file writes.
export const recoveryKeyFile = (lang, key = RECOVERY_KEY, at = "2026-12-23") => [sh("file_heading", lang), "", key, "", sh("file_use", lang), sh("file_replaced", lang), sh("file_created", lang, at), ""].join("\n");

// ── Samples ────────────────────────────────────────────────────────────────
export const LONG = {
  account: { name: "Observatory Terminal Configuration and Tooling Team of the Northern Field Stations, Second Building", provider: "google" },
  device: "Conference room build machine by the third floor window, shared.",
  name: "Quiet evening setup, wide screen",
};
const VERSION = "0.14.0";
const MAC = { platform: "macos", version: VERSION, at: "2026-12-21 09:12" };
export const SLOTS = [
  { n: 1, state: "saved", name: "Daily setup", at: "2026-12-22 21:40", platform: "linux", version: VERSION, device: "Desk PC", sections: ["language", "general", "terminal_input", "theme", "appearance", "keybindings", "bars"], from: { general: MAC, theme: MAC, keybindings: MAC } },
  { n: 2, state: "saved", name: "", at: "2026-12-14 08:15", platform: "macos", version: VERSION, device: "", sections: ["theme", "keybindings"] },
  { n: 3, state: "empty" },
];
// A slot's rows in the import preview. A section this computer just wrote (JUST_NOW) holds what is here, so nothing changes.
// What the others would change is the file sample's. One this platform saved with this version has every value.
const JUST_NOW = "2026-12-23 14:02";
export const slotRows = (slot) => slot.sections.map((id) => {
  const from = sourceOf(slot, id);
  if (from.at === JUST_NOW) return { id, kind: "ready", from, changes: 0 };
  const row = SHARE_ROWS.find((r) => r.id === id && r.kind === "ready") ?? { changes: 1 };
  return { ...row, id, kind: "ready", from, reset: from.platform === "linux" ? undefined : row.reset };
});
// Values that exist only on one platform, by the labels Settings shows. A section not listed has none.
const LOST = { macos: { general: { n: 2, kinds: "Option as Meta, Link click modifier" }, keybindings: { n: 1, kinds: "Alt key mapping" } } };

// ── Wired ──────────────────────────────────────────────────────────────────
const WAIT_MS = 700;
const BROWSER_MS = 2500;
export function HubPageDemo({ lang = "en", onFlash = () => {} }) {
  const [sign, setSign] = React.useState({ phase: "out" });
  const [signedIn, setSignedIn] = React.useState(false);
  const [slotsView, setSlotsView] = React.useState("loading");
  const [account, setAccount] = React.useState({});
  const [slots, setSlots] = React.useState(SLOTS);
  const [password, setPassword] = React.useState("off");
  const [device, setDevice] = React.useState("");
  const [clearing, setClearing] = React.useState([]);
  const [getting, setGetting] = React.useState(null);
  const [screen, setScreen] = React.useState(null); // { kind: "save" | "get", slot }
  const [form, setForm] = React.useState({ selected: SHARE_SECTIONS, mode: "overwrite", name: "" });
  const [picked, setPicked] = React.useState(undefined);
  const [busy, setBusy] = React.useState(false);
  const [popup, setPopup] = React.useState(null); // { kind, ... }
  const [ask, asking] = useSettledAsk(lang, true);
  // One timer for each thing that can wait at the same time: the page or a popup, the slot on its way, every slot being cleared.
  const timers = React.useRef({});
  const stop = (name = "page") => clearTimeout(timers.current[name]);
  const later = (fn, ms = WAIT_MS, name = "page") => { stop(name); timers.current[name] = setTimeout(fn, ms); };
  const dropGet = () => { stop("get"); setGetting(null); };
  // What still runs for the slots has no result after a sign-out.
  const dropSlots = () => { Object.keys(timers.current).forEach(stop); setGetting(null); setClearing([]); setScreen(null); };
  React.useEffect(() => () => Object.keys(timers.current).forEach(stop), []);
  const load = () => { dropGet(); setSlotsView("loading"); later(() => { setSlotsView("list"); setAccount(ACCOUNT); }); };
  const wait = () => { setSign({ phase: "waiting" }); later(() => { setSignedIn(true); setSign({ phase: "out" }); onFlash(sh("signed_in", lang)); load(); }, BROWSER_MS); };
  const start = () => { setSign({ phase: "opening" }); later(wait); };
  const work = (fn) => { setBusy(true); later(() => { setBusy(false); fn(); }); };
  const close = () => { setPopup(null); setBusy(false); };
  const onSlot = (what, slot) => {
    if (what === "clear") setPopup({ kind: "clear", slot });
    else {
      const open = () => { dropGet(); setPicked(undefined); setForm({ selected: SHARE_SECTIONS, mode: "overwrite", name: slot.name || "" }); setScreen({ kind: what, slot }); };
      if (what === "get") ask(() => { setGetting(slot.n); later(open, WAIT_MS, "get"); }); else open(); // a save asks when its button is pressed
    }
  };
  const save = () => { setPopup(null); work(() => {
    const { slot } = screen;
    const sections = form.mode === "overwrite" && slot.state === "saved" ? inOrder([...slot.sections, ...form.selected]) : inOrder(form.selected);
    setSlots((list) => list.map((s) => (s.n === slot.n ? { n: s.n, state: "saved", name: form.name.trim(), at: JUST_NOW, platform: "linux", version: VERSION, device, sections, from: Object.fromEntries(sections.filter((id) => !form.selected.includes(id)).map((id) => [id, sourceOf(slot, id)])) } : s)));
    setScreen(null); onFlash(sh("saved", lang, slot.n));
  }); };
  const askSave = () => {
    const { slot } = screen;
    if (slot.state === "newer" || slot.state === "damaged") { setPopup({ kind: "replace", slot }); return; }
    const items = slot.state === "saved" ? lossOf(slot, form.selected) : [];
    if (items.length) setPopup({ kind: "loss", items }); else save();
  };
  const saveKey = () => setPopup((p) => ({ ...p, picker: true }));
  const P = () => {
    if (!popup) return null;
    const { kind } = popup;
    const shell = (el, onClose = busy ? null : close) => <WindowLayer key={kind} onClose={onClose}>{el}</WindowLayer>;
    if (kind === "signOut") return shell(<SignOutPopup lang={lang} busy={busy} onCancel={close} onConfirm={() => { dropSlots(); setSignedIn(false); setAccount({}); work(close); }} />);
    if (kind === "clear") return shell(<ClearSlotPopup lang={lang} slot={popup.slot} onCancel={close} onConfirm={() => { const { n } = popup.slot; close(); setClearing((l) => [...l, n]); later(() => { setClearing((l) => l.filter((x) => x !== n)); setSlots((l) => l.map((s) => (s.n === n ? { n, state: "empty" } : s))); onFlash(sh("cleared", lang, n)); }, WAIT_MS, "clear" + n); }} />);
    if (kind === "loss") return shell(<LossPopup lang={lang} items={popup.items} onCancel={close} onConfirm={save} />);
    if (kind === "replace") return shell(<ReplacePopup lang={lang} slot={popup.slot} onCancel={close} onConfirm={save} />);
    if (kind === "key") return shell(popup.picker
      ? <SharePicker mode="save" file={"~/Documents/" + KEY_FILE} title={sh("key_save", lang)} confirm="Save" onClose={() => setPopup({ ...popup, picker: false })} onPick={() => { setPopup({ ...popup, picker: false }); onFlash(sh("key_saved", lang, "~/Documents/" + KEY_FILE)); }} />
      : <RecoveryKeyPopup lang={lang} replaced={popup.replaced} onCopy={() => onFlash(sh("key_copied", lang))} onSave={saveKey} onDone={close} />, null);
    if (kind === "recover") return shell(<RecoverPopup lang={lang} step={popup.step} seedKey={popup.typed} busy={busy} onCancel={close} onNext={(typed) => setPopup({ kind, step: 2, typed })} onBack={() => setPopup({ ...popup, step: 1 })}
      onConfirm={() => work(() => setPopup({ kind: "key", replaced: true }))} onLost={() => setPopup({ kind: "reset" })} />);
    if (kind === "reset") return shell(<ResetPopup lang={lang} readable busy={busy} onCancel={close} onConfirm={() => work(() => { setSlots((l) => l.map((s) => ({ n: s.n, state: "empty" }))); setPassword("off"); close(); onFlash(sh("reset_done", lang)); })} />);
    return shell(<PasswordPopup lang={lang} kind={kind} busy={busy} onForgot={() => setPopup({ kind: "recover", step: 1 })} onCancel={close} onConfirm={() => work(() => { if (kind === "off") { setPassword("off"); close(); return; } setPassword("on"); setPopup({ kind: "key", replaced: kind !== "on" }); })} />);
  };
  const rows = screen?.kind === "get" ? slotRows(screen.slot) : [];
  return (
    <BusyDelay.Provider value={BUSY_DELAY_MS}><div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
      {!screen && <HubHome lang={lang} signedIn={signedIn} account={account} slotsView={slotsView} slots={slots} password={password} device={device} clearing={clearing} getting={getting}
        sign={{ ...sign, onSignIn: start, onCancel: () => { stop(); setSign({ phase: "out", result: "canceled" }); }, onOpenAgain: wait, onCopy: () => onFlash(sh("address_copied", lang)) }}
        onSignOut={() => setPopup({ kind: "signOut" })} onRefresh={load} onSlot={onSlot} onPassword={(kind) => setPopup({ kind })} onDevice={(v) => { setDevice(v); onFlash(sh("device_saved", lang)); }} />}
      {screen?.kind === "save" && <SaveSlotScreen lang={lang} slot={screen.slot} encrypted={password === "on"} {...form} phase={busy ? "saving" : "choose"} onBack={busy ? undefined : () => setScreen(null)}
        onSelected={(selected) => setForm((f) => ({ ...f, selected }))} onMode={(mode) => setForm((f) => ({ ...f, mode }))} onName={(name) => setForm((f) => ({ ...f, name }))} onSave={() => ask(askSave)} />}
      {screen?.kind === "get" && <ImportScreen lang={lang} title={sh("get_screen", lang, screen.slot.n)} source={screen.slot.name || sh("slot", lang, screen.slot.n)} rows={rows} selected={picked} onSelected={setPicked}
        phase={busy ? "importing" : "choose"} onBack={busy ? undefined : () => setScreen(null)} onImport={() => work(() => { onFlash(importedToast(rows, picked ?? rows.map((r) => r.id), lang)); setScreen(null); })} />}
      {P()}
      {asking}
    </div></BusyDelay.Provider>
  );
}
