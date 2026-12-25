// Tasty Hub, under Settings › Import and export: signing in with the browser, the account, the three slots that hold
// settings, and saving to one and getting from one. The passphrase that locks the slots is in hub-passphrase.jsx. What the
// Hub keeps, how it is encrypted and when a save is refused are the product's; this section draws the pages. Nothing here
// syncs by itself: a slot changes only when the user saves to it, clears it or changes the passphrase.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Band, FrameButton, Reason, Replace, RowNote } from "../parts/feedback.jsx";
import { FormBar } from "../parts/form.jsx";
import { PopupButton, PopupField } from "../parts/input-popup.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowValue } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { ProgressBar, ProgressBlock, ProgressRow } from "../parts/progress.jsx";
import { Prose, SpecTable } from "./kit.jsx";
import { TextBlock, words } from "./keybindings.jsx";
import { KEYBOARD_PORTRAIT } from "./popup-menu.jsx";
import { ConfirmBody, OverPage, Phone, TABLET, TABLET_HEIGHT, column } from "./remote-kit.jsx";
import { Applying, LIMIT, MAC, MixedImport, PARTS, PartRows, SIZES_OVER, SLOT_PARTS, draftBand, origin, outBand, overBand, partList, partName, sentences, TransferPage, updatedBand } from "./settings-transfer.jsx";

const EN = words();
export const ACCOUNT = "Alex Morgan";
// An account as the Hub names it: { name, provider }, both only shown. name can be empty; a provider the app does not know is left
// out, which is no error. {}: the Hub has not been read since the app started or signed in, so neither is known.
const PROVIDER = { github: "GitHub", google: "Google", naver: "Naver" };
const NAMED = { name: ACCOUNT, provider: "github" };
export const NAME_ONLY = { name: ACCOUNT, provider: "other" };
export const LONG_ACCOUNT = { name: "Observatory Terminal Configuration and Tooling Team of the Northern Field Stations", provider: "google" };
const NAMES = { android: "Android", macos: "macOS" };
const OLD = "2026-12-11 20:45";

// Sample slots. state: "plain" holds settings this device can read, encrypted or not; "empty"; "locked" (encrypted, no key
// here), "newer", "older" (older than what this device saw), "damaged", "failed" (could not be loaded), "loading", or "saving" and "clearing" (under way in the app, on a page that did not start it). saved: when, and by which platform and device.
const WORK = { n: 1, name: "Work", state: "plain", saved: { os: "macos", time: "2026-12-18 09:12", device: "studio-mac" }, parts: [["general", MAC], ["theme", MAC], ["keybindings", MAC], ["language", MAC]] };
const PHONE_SLOT = { n: 2, state: "plain", saved: { os: "android", time: "2026-12-20 14:02", device: "Pixel 9" }, parts: PARTS.map((id) => [id, { os: "android", version: "0.4.0", time: "2026-12-20 14:02" }]) };
export const EMPTY = { n: 3, state: "empty" };
// A slot with a part this version has no name for.
const STRANGE = { ...WORK, parts: [...WORK.parts, ["workspace_groups", MAC]] };
const NEWER = { n: 1, state: "newer", saved: { time: OLD } };
const DAMAGED = { n: 1, state: "damaged", saved: { time: OLD } };
const CLEAR = [1, 2, 3].map((n) => ({ n, state: "empty" }));
const OLDER = { n: 2, state: "older", saved: { time: OLD } };
// The older version of the slot was an empty one, so the Hub gave no time.
const OLDER_EMPTY = { n: 2, state: "older" };
const CHANGED = { ...WORK, saved: { os: "macos", time: "2026-12-23 08:30", device: "studio-mac" } };
// The same after a save that had to leave the layouts out.
const PARTLY_SAVED = { ...PHONE_SLOT, parts: PHONE_SLOT.parts.filter(([id]) => id !== "layouts") };
export const SLOTS = [WORK, PHONE_SLOT, EMPTY];
// What a device without the key knows: the number and the time.
const locked = (s) => (s.state === "empty" ? s : { n: s.n, state: "locked", saved: { time: s.saved.time } });

export const slotName = (s, w = EN) => (s.name ? w.h("hub_slot_named", s.n, s.name) : w.h("hub_slot", s.n));
// A sentence about a slot this device cannot read, after the one thing it knows of it: when it was saved.
const withTime = (s, key, w) => sentences([w.h("hub_saved_at", s.saved.time), w.h(key)], w);
const savedBy = (s) => [NAMES[s.saved.os], s.saved.device].filter(Boolean).join(", ");
const MARKS = { locked: ["neutral", "hub_locked"], newer: ["warning", "hub_newer"], older: ["warning", "hub_older"], damaged: ["danger", "hub_damaged"], failed: ["danger", "hub_not_loaded"] };

// One slot on the Hub page: the name with when it was saved, and under it who saved it and which parts it holds.
function SlotRow({ s, pressed, disabled, w }) {
  const under = { loading: "hub_loading_slot", saving: "hub_saving", clearing: "hub_clearing" }[s.state];
  if (under) return <ProgressRow label={w.h(under, s.n)} />;
  const mark = MARKS[s.state];
  return (
    <>
      <ListRow name={slotName(s, w)} detail={s.saved ? s.saved.time : s.state === "empty" ? w.h("hub_empty") : undefined} chevron disabled={disabled} pressed={pressed}
        end={mark && <Mark tone={mark[0]} pressed={pressed}>{w.h(mark[1])}</Mark>} />
      {s.parts && !disabled && <RowNote><Reason>{savedBy(s)}</Reason><Reason>{partList(s.parts.map(([id]) => id), w)}</Reason></RowNote>}
    </>
  );
}

const plainBand = (w) => <Band tone="warning" title={w.h("hub_plain_title")} text={w.h("hub_plain_body")} />;
const done = (text) => <Band tone="success" text={text} closable />;
const retry = (w) => <FrameButton label={w.r("btn_try_again")} />;
// Tasty Hub answered 429: it did nothing with the request, and the network is not the cause.
const busy = (w) => <Band tone="error" title={w.h("hub_busy_title")} text={w.h("hub_busy_body")} actions={retry(w)} />;
export const unreadable = (w) => <Band tone="error" title={w.h("hub_unreadable_title")} text={w.h("hub_unreadable_body")} actions={retry(w)} />;
// How a change of the Hub ends when it was not made, or when nobody can tell. failedBand: certain that nothing changed; cleared:
// the numbers of the damaged slots that had been cleared first; newer: the numbers of the slots that only a newer version can open, which stopped it before anything was sent; memory: the device could not give the memory the passphrase needs. firstBand: the state changed in the meantime, over the page with the latest state; unsure: a
// try before it had no certain answer, so the change may have been made and the words do not say that it was not; same: the state is still the one from before; unread: the Hub refused the only try and the latest state could not be read, so
// the words say only that this attempt changed nothing, or, with unsure too, as an earlier change is not known, not even that; more, with same or unread: a new recovery key is held, as for unsureBand. unsureBand:
// no answer, and the check failed too; more: "key" (a new recovery key replaces an old one), "key_first" (there is no old one) or "reset", what else has to be known then.
const slotList = (list, w) => list.map((n) => w.h("hub_slot", n)).join(w.lang === "ja" || w.lang === "zh-Hans" ? "、" : ", ");
const failedText = ({ cleared, newer, w }) => {
  if (newer) return cleared ? w.h("hub_stopped_newer_cleared", slotList(newer, w), slotList(cleared, w)) : w.h("hub_stopped_newer", slotList(newer, w));
  return cleared ? w.h("hub_only_cleared", slotList(cleared, w)) : w.h("hub_nothing_changed");
};
export const failedBand = (title, { cleared, newer, n, memory, w = EN } = {}) => <Band tone="error" title={w.h(title, n)} text={sentences([memory && w.h("hub_memory"), failedText({ cleared, newer, w })], w)} closable />;
export const firstBand = (w = EN, cleared, unsure, same, more, unread) => <Band tone="warning" title={w.h(same ? "hub_unsure_title" : "hub_first_title")} text={sentences([unread ? !unsure && failedText({ cleared, w }) : w.h(unsure ? "hub_first_unsure" : "hub_first_body"), (!unread || unsure) && cleared && w.h("hub_first_cleared", slotList(cleared, w)), more && w.h(more === "key_first" ? "hub_unsure_key_first" : "hub_unsure_key")], w)} closable />;
// expired: the sign-in ran out meanwhile. The button signs in, with the same account, and the app then checks by itself.
const expiredText = ({ name, provider }, w) => (!name ? w.h("hub_unsure_expired_same") : PROVIDER[provider] ? w.h("hub_unsure_expired", name, PROVIDER[provider]) : w.h("hub_unsure_expired_name", name));
const unsureText = (more, w, expired, account = NAMED) => sentences([expired ? expiredText(account, w) : w.h("hub_unsure_body"), more && w.h(`hub_unsure_${more}`)], w);
export const unsureBand = (more, w = EN, expired) => <Band tone="warning" title={w.h("hub_unsure_title")} text={unsureText(more, w, expired)} actions={<FrameButton label={w.h(expired ? "hub_sign_in" : "hub_check_again")} primary={expired} />} />;
export const otherBand = (w = EN) => <Band tone="warning" title={w.h("hub_failed_title")} text={w.h("hub_unsure_other")} closable />;
export const Unsure = ({ title, more, expired = false, account, band = null, w = EN }) => (
  <PageFrame title={title}>{band}<Replace tone="warning" title={w.h("hub_unsure_title")} body={unsureText(more, w, expired, account)} actions={<FrameButton block primary label={w.h(expired ? "hub_sign_in" : "hub_check_again")} />} /></PageFrame>
);
const offline = (w) => <Band tone="error" title={w.h("hub_offline_title")} text={w.h("hub_offline_body")} actions={retry(w)} />;
export const expired = (w = EN) => <Band tone="warning" title={w.h("hub_expired_title")} text={w.h("hub_expired_body")} actions={<FrameButton label={w.h("hub_sign_in")} primary />} />;

// The Hub page before signing in. band: why the last try ended. The device's name stands here too, as the Hub gets it with the
// sign-in. pressed: "in" or "device".
export function SignedOut({ band = null, device = "Pixel 9", pressed, w = EN }) {
  return (
    <PageFrame title={w.h("hub_title")}>
      {band}
      <Replace tone="empty" glyph="globe" title={w.h("hub_intro_title")} body={w.h("hub_intro_body")} actions={<FrameButton block primary label={w.h("hub_sign_in")} pressed={pressed === "in"} />} />
      <ListRow name={w.h("hub_device")} rule pressed={pressed === "device"} end={<RowValue pressed={pressed === "device"}>{device || w.t("compare_none")}</RowValue>} />
      <RowNote><Reason>{w.h("hub_device_sent")}</Reason></RowNote>
    </PageFrame>
  );
}
// The sign-in or the key kept on this device could not be read: neither the signed-in nor the signed-out page is drawn.
// why: "store" when the secure storage did not open, which also holds the key to the slots; "unread" for any other reason. band: a save or a clear that is not known.
const Unread = ({ why = "store", band = null, w = EN }) => (
  <PageFrame title={w.h("hub_title")}>{band}<Replace tone="error" title={w.h(`hub_${why}_title`)} body={w.h(`hub_${why}_body`)} actions={<FrameButton block primary label={w.r("btn_try_again")} />} /></PageFrame>
);
// The file with this device's name and, for each account, how new its data was. kind: "" did not open, "newer" or "bad".
const RECORD = { "": "hub_record_body", newer: "hub_record_newer_body", bad: "hub_record_bad_body" };
const Record = ({ kind = "", pressed, w = EN }) => (
  <PageFrame title={w.h("hub_title")}><Replace tone={kind === "newer" ? "warning" : "error"} title={w.h("hub_record_title")} body={w.h(RECORD[kind])}
    actions={<><FrameButton block primary label={w.r("btn_try_again")} />{kind === "bad" && <FrameButton block label={w.h("hub_forget")} pressed={pressed} />}</>} /></PageFrame>
);
const DeleteRecord = ({ w = EN }) => (
  <OverPage lang={w.lang} title={w.h("hub_record_delete_title")} page={<Record kind="bad" pressed w={w} />} actions={<><PopupButton label={w.h("hub_record_delete_ok")} /><PopupButton label={w.r("btn_cancel")} primary /></>}>
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
      <ConfirmBody text={w.h("hub_record_delete_body")} />
      <Reason tone="warning">{w.h("hub_record_delete_risk")}</Reason>
    </div>
  </OverPage>
);
const recordUnsaved = (w = EN) => <Band tone="warning" title={w.h("hub_record_unsaved_title")} text={w.h("hub_record_unsaved_body")} closable />;
// The slots are open, but the device could not write down their key.
const keyUnsaved = (w = EN) => <Band tone="warning" title={w.h("hub_slot_key_unsaved_title")} text={w.h("hub_slot_key_unsaved_body")} closable />;
// Signed out here, but the Hub could not be told.
const leftBand = (w = EN) => <Band tone="warning" title={w.h("hub_sign_out_left_title")} text={w.h("hub_sign_out_left_body")} closable />;
const SignIn = ({ back = false, w = EN }) => (
  <PageFrame title={w.h("hub_title")}>
    {back
      ? <ProgressBlock title={w.h("hub_signing_in")} actions={<FrameButton block label={w.r("btn_cancel")} />} />
      : <ProgressBlock title={w.h("hub_wait_title")} body={w.h("hub_wait_body")} actions={<><FrameButton block label={w.h("hub_open_again")} /><FrameButton block label={w.r("btn_cancel")} /></>} />}
  </PageFrame>
);

// Settings › Import and export › Tasty Hub, signed in. lock: the Hub passphrase is on. unset: the account has nothing saved, so it
// is neither on nor off. held: a change of the passphrase, of the recovery key or of all three slots is not confirmed, so the slots, the passphrase and signing out cannot be used until it is. device: this device's name. band: a
// result or a condition. refuse: no slot is loaded, because the key state the Hub gave is older than the one this device
// remembers ("stale"), is gone ("missing"), or is the same one but says the passphrase is off ("claim"), or cannot be read
// because it is in a newer format ("newer") or makes no sense ("bad").
// account: not known by default while no slot was ever read.
// going: a save or a clear is under way that another page or another window started, so the passphrase and signing out wait for it.
// pressed: "device", "slot-<n>", "pass", "out", "forget" or "reset".
export function HubPage({ slots = SLOTS, lock = false, unset = false, held = false, going = false, account, device = "Pixel 9", band = null, refuse, pressed, w = EN }) {
  // Only what the Hub's data says for certain is shown: no value while it is loading, not loaded, refused or not confirmed.
  const unread = slots.every((s) => s.state === "loading" || s.state === "failed");
  const { name, provider } = account || (unread ? {} : NAMED);
  const mode = refuse || held || unread ? null : unset ? "unset" : lock ? "on" : "off";
  const off = Boolean(refuse) || held;
  // Every change of the passphrase saves all three slots again, so it needs them all. A slot that is still loading gives no reason: its row says so.
  const missing = slots.some((s) => s.state === "older" || s.state === "failed"), waiting = slots.some((s) => s.state === "loading");
  const value = mode && (mode === "unset" ? w.h("hub_pass_unset") : w.t(`value_${mode}`));
  return (
    <PageFrame title={w.h("hub_title")}>
      {band}
      {(refuse === "stale" || refuse === "missing") && <Band tone="warning" title={w.h(`hub_${refuse}_title`)} text={w.h(`hub_${refuse}_body`)} actions={<FrameButton label={w.h("hub_forget")} pressed={pressed === "forget"} />} />}
      {refuse === "claim" && <Band tone="error" title={w.h("hub_plain_claim_title")} text={w.h("hub_plain_claim_body")} />}
      {refuse === "newer" && <Band tone="warning" title={w.h("hub_key_newer_title")} text={w.h("hub_key_newer_body")} />}
      {refuse === "bad" && <Band tone="error" title={w.h("hub_key_bad_title")} text={w.h("hub_key_bad_body")} actions={<><FrameButton label={w.h("hub_reset_ok")} pressed={pressed === "reset"} />{retry(w)}</>} />}
      {mode === "off" && plainBand(w)}
      <GroupHeading label={w.h("hub_slots_heading")} />
      {slots.map((s) => <SlotRow key={s.n} s={off ? { n: s.n } : s} disabled={off} pressed={pressed === `slot-${s.n}`} w={w} />)}
      <ListRow name={w.h("hub_pass")} detail={mode === "on" || mode === "unset" ? w.h(`hub_pass_${mode}_detail`) : undefined} chevron rule disabled={!mode || going || missing || waiting} reason={mode && !going && missing ? w.h("hub_pass_needs_slots") : mode && mode !== "off" ? w.h(`hub_pass_${mode}_detail`) : undefined} pressed={pressed === "pass"} end={value && <RowValue pressed={pressed === "pass"}>{value}</RowValue>} />
      <GroupHeading label={w.h("hub_account_heading")} rule />
      <ListRow name={name || w.h("hub_account_unnamed")} detail={PROVIDER[provider] && w.h("hub_with", PROVIDER[provider])} />
      <ListRow name={w.h("hub_device")} pressed={pressed === "device"} end={<RowValue pressed={pressed === "device"}>{device || w.t("compare_none")}</RowValue>} />
      <ListRow name={w.h("hub_sign_out")} rule disabled={held || going} pressed={pressed === "out"} />
    </PageFrame>
  );
}

// out: before signing in, when the name is about to be sent.
// state: "long", or "bad": a character the Hub does not take in a name. It may not be visible, so it is not cut out silently.
// short: as the app draws it in 122 dp over the keyboard of a phone on its side.
function DeviceName({ value = "Pixel 9", state, out = false, short = false, w = EN }) {
  const wrong = { long: ["name_too_long", 64], bad: ["hub_device_bad"] }[state];
  return (
    <OverPage lang={w.lang} title={w.h("hub_device")} {...(short ? { short, width: 914, height: 383, keyboard: 261 } : { keyboard: KEYBOARD_PORTRAIT })} page={out ? <SignedOut pressed="device" w={w} /> : <HubPage lock pressed="device" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.q("btn_save")} primary disabled={Boolean(wrong)} /></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
        <PopupField value={state === "long" ? "The phone that is always on the charger next to my big desk at home" : value} placeholder={w.h("hub_device")} selected={!state} caret={state && "end"} />
        {wrong ? <Reason tone="error">{state === "long" ? w.z(...wrong) : w.h(...wrong)}</Reason> : <Reason>{w.h(out ? "hub_device_sent" : "hub_device_hint")}</Reason>}
      </div>
    </OverPage>
  );
}

// A question over a page.
const Ask = ({ w, title, page, ok, children }) => (
  <OverPage lang={w.lang} title={title} page={page} actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={ok} primary /></>}>{children}</OverPage>
);
// state: "wait" while the device deletes the sign-in and the key and the Hub is told, "failed" when the device could not delete one.
function SignOut({ state, w = EN }) {
  const wait = state === "wait";
  return (
    <OverPage lang={w.lang} title={w.h(state === "failed" ? "hub_sign_out_failed" : "hub_sign_out_title")} page={<HubPage lock pressed="out" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} disabled={wait} /><PopupButton label={state === "failed" ? w.r("btn_try_again") : w.h("hub_sign_out")} primary disabled={wait} /></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
        <ConfirmBody text={w.h(state === "failed" ? "hub_sign_out_failed_body" : "hub_sign_out_body")} />
        {wait && <div role="status" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}><Reason>{w.h("hub_signing_out")}</Reason><ProgressBar /></div>}
      </div>
    </OverPage>
  );
}
// The question before this device's record of the account is deleted: what can be wrong, and what happens. Cancel is the
// filled button, as staying is the safe way. plain: what the device would take is not encrypted, which is then said as a
// fact. none: the Hub has no key state for the account, so there is nothing to take and no risk to name. page: where it was asked from.
function Forget({ page, plain = false, none = false, width, height, w = EN }) {
  return (
    <OverPage lang={w.lang} width={width} height={height} title={w.h("hub_forget_title")} page={page || <HubPage refuse="stale" pressed="forget" w={w} />}
      actions={<><PopupButton label={w.h("hub_forget_ok")} /><PopupButton label={w.r("btn_cancel")} primary /></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
        {plain && <Reason tone="warning">{w.h("hub_forget_plain_now")}</Reason>}
        {none && <ConfirmBody text={w.h("hub_forget_none_now")} />}
        <ConfirmBody text={w.h(none ? "hub_forget_none_body" : "hub_forget_body")} />
        {!none && <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          {(plain ? ["settings"] : ["settings", "pass", "plain"]).map((k) => <Reason key={k} tone="warning">{w.h(`hub_forget_risk_${k}`)}</Reason>)}
        </div>}
        <ConfirmBody text={w.h(none ? "hub_forget_after_none" : plain ? "hub_forget_after_plain" : "hub_forget_after")} />
      </div>
    </OverPage>
  );
}

// One slot's page.
export function SlotPage({ s = WORK, band = null, pressed, w = EN }) {
  const clear = <FrameButton block label={w.h("hub_clear")} pressed={pressed === "clear"} />;
  const save = (primary) => <FrameButton block primary={primary} label={w.h("hub_save_here")} />;
  const forms = {
    empty: () => <Replace tone="empty" glyph="download" title={w.h("hub_empty_title")} body={w.h("hub_empty_body")} actions={save(true)} />,
    locked: () => <Replace tone="empty" glyph="lock" title={w.h("hub_locked_title")} body={w.h("hub_locked_body", s.saved.time)} actions={<><FrameButton block primary label={w.h("hub_enter")} />{clear}</>} />,
    newer: () => <Replace tone="warning" title={w.h("hub_newer_title")} body={withTime(s, "hub_newer_body", w)} actions={<>{save()}{clear}</>} />,
    older: () => <Replace tone="warning" title={w.h("hub_older_title")} body={s.saved ? w.h("hub_older_body", s.saved.time) : w.h("hub_older_no_time")} actions={<FrameButton block label={w.h("hub_forget")} pressed={pressed === "forget"} />} />,
    damaged: () => <Replace tone="error" title={w.h("hub_damaged_title")} body={withTime(s, "hub_damaged_body", w)} actions={<>{save()}{clear}</>} />,
    loading: () => <ProgressBlock title={w.h("hub_getting")} actions={<FrameButton block label={w.r("btn_cancel")} />} />,
    failed: () => <Replace tone="error" title={w.h(s.busy ? "hub_busy_title" : "hub_offline_title")} body={w.h(s.busy ? "hub_busy_body" : "hub_offline_body")} actions={<FrameButton block primary label={w.r("btn_try_again")} />} />,
  };
  return (
    <PageFrame title={slotName(s, w)}>
      {band}
      {forms[s.state] ? forms[s.state]() : (
        <>
          <ListRow name={w.h("hub_get")} detail={w.t("transfer_import_detail")} chevron pressed={pressed === "get"} />
          <ListRow name={w.h("hub_save_here")} chevron pressed={pressed === "save"} />
          <ListRow name={w.h("hub_last_saved")} rule end={<RowValue>{s.saved.time}</RowValue>} />
          <ListRow name={w.h("hub_saved_from")} end={<RowValue>{savedBy(s)}</RowValue>} />
          <GroupHeading label={w.h("hub_in_slot")} rule />
          {s.parts.map(([id, from]) => <ListRow key={id} name={partName(id, w) || id} nameMono={!partName(id, w)} detail={origin(from)} />)}
          <ListRow name={w.h("hub_clear")} rule pressed={pressed === "clear"} />
        </>
      )}
    </PageFrame>
  );
}
function ClearSlot({ s = WORK, w = EN }) {
  const text = s.state === "locked" ? `${w.h("hub_clear_locked")}${w.lang === "ja" || w.lang === "zh-Hans" ? "" : " "}${w.h("hub_clear_body")}` : w.h("hub_clear_body");
  return <Ask w={w} title={w.h("hub_clear_title", s.n)} ok={w.h("hub_clear_ok")} page={<SlotPage s={s} pressed="clear" w={w} />}><ConfirmBody text={text} /></Ask>;
}

// Saving to a slot. way: "over" replaces the picked parts and keeps the rest, "new" clears the slot first. off: parts not
// picked. lock: the Hub passphrase is on. unset: the account's first save, which also settles whether there is one. sizes: each part's size, when they are too large together.
export function SavePage({ s = WORK, way = "over", off = [], lock = true, unset = false, band = null, sizes, pressed, w = EN }) {
  const used = s.state === "plain";
  const unseen = s.state === "newer" || s.state === "damaged";
  const inSlot = used ? s.parts.map(([id]) => id) : [];
  const picked = PARTS.filter((id) => !off.includes(id));
  const stay = inSlot.filter((id) => !picked.includes(id));
  const details = used ? Object.fromEntries(s.parts.filter(([id, from]) => picked.includes(id) && from.os !== "android").map(([id, from]) => [id, w.h("hub_replaces", NAMES[from.os])])) : {};
  return (
    <PageFrame title={w.h("hub_save_title", s.n)} sub={s.name}
      bar={<FormBar><FrameButton label={w.h("hub_save")} primary disabled={!picked.length} pressed={pressed === "ok"} /></FormBar>}>
      {band}
      {!lock && !unset && plainBand(w)}
      {unseen && <TextBlock>{withTime(s, "hub_lost_unseen", w)}</TextBlock>}
      {used && <TextBlock>{w.h("hub_slot_now", partList(inSlot, w), s.saved.time, savedBy(s))}</TextBlock>}
      <GroupHeading label={w.h("hub_what")} rule={used} />
      <PartRows off={off} details={details} sizes={sizes} pressed={pressed} w={w} />
      {used && <ListRow name={w.h("hub_way")} rule pressed={pressed === "way"} end={<RowValue pressed={pressed === "way"}>{w.h(`hub_way_${way}`)}</RowValue>} />}
      {used && <RowNote>{!stay.length ? <Reason>{w.h("hub_way_over_none")}</Reason> : way === "new" ? <Reason tone="warning">{w.h("hub_way_new_note", partList(stay, w))}</Reason> : <Reason>{w.h("hub_way_over_note", partList(stay, w))}</Reason>}</RowNote>}
      <ListRow name={w.h("hub_slot_name")} rule pressed={pressed === "name"} end={<RowValue pressed={pressed === "name"}>{s.name || w.t("compare_none")}</RowValue>} />
      {unset && <ListRow name={w.h("hub_pass")} chevron rule pressed={pressed === "pass"} end={<RowValue pressed={pressed === "pass"}>{w.h("hub_pass_unset")}</RowValue>} />}
      {unset && <RowNote><Reason tone="warning">{w.h("hub_first_note")}</Reason></RowNote>}
    </PageFrame>
  );
}
function WayList({ w = EN }) {
  return (
    <OverPage kind="list" lang={w.lang} title={w.h("hub_way")} page={<SavePage pressed="way" w={w} />}>
      <ListPopupRow label={w.h("hub_way_over")} current />
      <ListPopupRow label={w.h("hub_way_new")} />
    </OverPage>
  );
}
function SlotNamePopup({ state, w = EN }) {
  return (
    <OverPage lang={w.lang} title={w.h("hub_slot_name")} keyboard={KEYBOARD_PORTRAIT} page={<SavePage s={EMPTY} pressed="name" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.q("btn_save")} primary disabled={state === "long"} /></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
        <PopupField value={state === "long" ? "Phone settings from before the trip" : ""} placeholder={w.h("hub_slot_name_hint")} caret="end" />
        {state === "long" && <Reason tone="error">{w.z("name_too_long", 32)}</Reason>}
      </div>
    </OverPage>
  );
}

// The one question before a save: what the slot loses. It goes by where each part in the slot comes from, not by who saved the
// slot last. s, way and off as above. keys: how many keybindings go, or null when they cannot be counted. width, height: the window.
export function LostValues({ s = WORK, way = "over", off = [], keys = 23, width, height, w = EN }) {
  const picked = PARTS.filter((id) => !off.includes(id));
  const lost = { language: w.h("hub_lost_none"), keybindings: keys === null ? w.h("hub_lost_unknown") : keys ? w.h("hub_lost_keys", keys) : w.h("hub_lost_none") };
  const parts = s.parts || [];
  const lines = parts.filter(([id, from]) => picked.includes(id) && from.os !== "android").map(([id, from]) => w.h("hub_lost_line", partName(id, w), NAMES[from.os], lost[id]));
  const gone = way === "new" ? parts.map(([id]) => id).filter((id) => !picked.includes(id)) : [];
  return (
    <OverPage wide lang={w.lang} width={width} height={height} title={w.h("hub_lost_title", s.n)} page={<SavePage s={s} way={way} off={off} pressed="ok" w={w} />}
      actions={<><PopupButton label={w.r("btn_cancel")} /><PopupButton label={w.h("hub_lost_ok")} primary /></>}>
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
        {!s.parts && <ConfirmBody text={withTime(s, "hub_lost_unseen", w)} />}
        {lines.length > 0 && <ConfirmBody ui text={w.h("hub_lost_body")} list={lines} />}
        {gone.length > 0 && <ConfirmBody text={w.h("hub_lost_parts", partList(gone, w))} />}
      </div>
    </OverPage>
  );
}
// A save found something else on the Hub. conflict: other contents in the slot; emptied: the slot is empty; both over the save page,
// drawn again. checkBand: the same on another page, or the passphrase or the key changed too, so that nobody can tell whether an
// earlier try was saved. from: the slot, where nothing else says which one it was. shape: what the app last read of the slot, which
// picks the words: "unseen" is a newer format or damaged; with "refused" and "unread" no slot is drawn that could be checked.
const emptied = (w) => <Band tone="warning" title={w.h("hub_emptied_title")} text={w.h("hub_emptied_body")} />;
const checkBand = (w = EN, title = "hub_first_title", from, shape) => <Band tone="warning" title={w.h(title)} text={shape === "refused" || shape === "unread" ? undefined : w.h(shape === "unseen" ? "hub_lost_unseen" : "hub_save_check")} detail={from && <Reason>{from}</Reason>} closable />;
// unsureSame: a try had no certain answer, and the slot is as it was before. Not "not saved": only a certain answer allows that.
const unsureSame = (w = EN, title = "hub_unsure_title", n) => <Band tone="warning" title={w.h(title, n)} text={w.h("hub_first_unsure")} closable />;
const clearWaits = (w = EN) => <Band tone="warning" title={w.h("hub_clear_unsure_title", 1)} text={w.h("hub_clear_check")} closable />;
// unseen: the slot now holds what this device cannot show. The page says so itself right under the band, so the band has the title alone.
const conflict = (w, unseen) => <Band tone="warning" title={w.h("hub_conflict_title")} text={unseen ? undefined : w.h("hub_conflict_body")} />;
// Getting from a slot that is not what the page showed: what changed, then the same sentence for all. The page under it shows the slot.
const notGot = (w = EN, title = w.h("hub_conflict_title")) => <Band tone="warning" title={title} text={w.t("transfer_failed_body")} closable />;
// sent: the request has left, so there is nothing to cancel. check: its answer did not arrive.
const Saving = ({ sent = false, check = false, w = EN }) => (
  <PageFrame title={w.h("hub_save_title", 1)} sub="Work">
    {check ? <ProgressBlock title={w.h("hub_checking")} body={w.h("hub_checking_body")} /> : <ProgressBlock title={w.h("hub_saving", 1)} actions={!sent && <FrameButton block label={w.r("btn_cancel")} />} />}
  </PageFrame>
);
const Got = (props) => <MixedImport title={(props.w || EN).h("hub_get_title", 1)} from={slotName(WORK, props.w)} unread={[]} unused={["general", "theme"]} parts={SLOT_PARTS(props.w || EN)} {...props} />;
// Signing out failed after the page was left. Its button opens the Tasty Hub page with the question, under way again.
const signOutFailed = (w = EN) => <Band tone="error" title={w.h("hub_sign_out_failed")} text={w.h("hub_sign_out_failed_body")} actions={<FrameButton label={w.r("btn_try_again")} />} closable />;
const noneOut = (w) => <Band tone="error" text={sentences([w.t("transfer_none_out"), w.h("hub_not_saved")], w)} closable />;
const Clearing = ({ w = EN }) => <PageFrame title={slotName(WORK, w)}><ProgressBlock title={w.h("hub_clearing", 1)} /></PageFrame>;

// The length-sensitive spots in one language.
function Frames({ lang }) {
  const w = words(lang);
  return (
    <>
      <Phone lang={lang}><SignedOut band={<Band tone="error" title={w.h("hub_no_browser_title")} text={w.h("hub_no_browser_body")} closable />} w={w} /></Phone>
      <Phone lang={lang}><SignedOut band={<Band tone="error" title={w.h("hub_failed_title")} text={w.h("hub_unfinished_body")} closable />} w={w} /></Phone>
      <Phone lang={lang}><SignedOut band={<Band tone="error" title={w.h("hub_failed_title")} text={w.h("hub_not_kept_body")} closable />} w={w} /></Phone>
      <Phone lang={lang}><Unread w={w} /></Phone>
      <Phone lang={lang}><Unread why="unread" w={w} /></Phone>
      <Phone lang={lang}><Record w={w} /></Phone>
      <Phone lang={lang}><Record kind="newer" w={w} /></Phone>
      <Phone lang={lang}><Record kind="bad" w={w} /></Phone>
      <DeleteRecord w={w} />
      <Phone lang={lang}><HubPage lock band={recordUnsaved(w)} w={w} /></Phone>
      <Phone lang={lang}><HubPage lock band={keyUnsaved(w)} w={w} /></Phone>
      <DeviceName out w={w} />
      <DeviceName state="bad" w={w} />
      <Phone lang={lang}><SignIn w={w} /></Phone>
      <Phone lang={lang}><HubPage w={w} /></Phone>
      <Phone lang={lang}><HubPage lock slots={[{ ...OLDER, n: 1 }, { n: 2, state: "newer", saved: { time: OLD } }, { n: 3, state: "damaged", saved: { time: OLD } }]} band={expired(w)} w={w} /></Phone>
      <Phone lang={lang}><HubPage refuse="claim" w={w} /></Phone>
      <Phone lang={lang}><HubPage refuse="newer" w={w} /></Phone>
      <Phone lang={lang}><HubPage refuse="bad" w={w} /></Phone>
      <Phone lang={lang}><HubPage refuse="stale" w={w} /></Phone>
      <Forget w={w} />
      <Phone lang={lang}><HubPage refuse="missing" w={w} /></Phone>
      <Forget none page={<HubPage refuse="missing" pressed="forget" w={w} />} w={w} />
      <Phone lang={lang}><HubPage unset slots={CLEAR} band={done(w.h("hub_forget_done"))} w={w} /></Phone>
      <Forget plain w={w} />
      <Phone lang={lang}><HubPage slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={unreadable(w)} w={w} /></Phone>
      <Phone lang={lang}><HubPage slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={busy(w)} w={w} /></Phone>
      <Phone lang={lang}><HubPage lock slots={SLOTS.map(locked)} band={done(w.h("hub_forget_done"))} w={w} /></Phone>
      <DeviceName w={w} />
      <SignOut w={w} />
      <SignOut state="wait" w={w} />
      <SignOut state="failed" w={w} />
      <Phone lang={lang}><TransferPage account={ACCOUNT} band={signOutFailed(w)} w={w} /></Phone>
      <Phone lang={lang}><SlotPage s={PARTLY_SAVED} band={outBand(w.h("hub_saved", 2), { parts: ["layouts"], icons: 2, changed: ["key_remote"], w })} w={w} /></Phone>
      <Phone lang={lang}><SavePage off={PARTS.filter((id) => id !== "layouts")} band={noneOut(w)} w={w} /></Phone>
      <Phone lang={lang}><Got band={updatedBand(w, ["keybindings"])} w={w} /></Phone>
      <Phone lang={lang}><SignedOut band={leftBand(w)} w={w} /></Phone>
      <Phone lang={lang}><SlotPage s={OLDER} w={w} /></Phone>
      <Phone lang={lang}><SlotPage s={OLDER_EMPTY} w={w} /></Phone>
      <Phone lang={lang}><SlotPage s={CHANGED} band={notGot(w)} w={w} /></Phone>
      <Phone lang={lang}><SlotPage s={locked(WORK)} band={notGot(w, w.h("hub_first_title"))} w={w} /></Phone>
      <Phone lang={lang}><SlotPage s={locked(WORK)} w={w} /></Phone>
      <Phone lang={lang}><SlotPage s={{ n: 2, state: "newer", saved: { time: OLD } }} w={w} /></Phone>
      <Phone lang={lang}><SlotPage s={DAMAGED} w={w} /></Phone>
      <Phone lang={lang}><SavePage s={NEWER} w={w} /></Phone>
      <LostValues s={NEWER} way="new" w={w} />
      <ClearSlot s={locked(WORK)} w={w} />
      <Phone lang={lang}><SlotPage band={failedBand("hub_clear_failed", { n: 1, w })} w={w} /></Phone>
      <Phone lang={lang}><Unsure title={slotName(WORK, w)} w={w} /></Phone>
      <Phone lang={lang}><Unsure title={slotName(WORK, w)} expired account={NAME_ONLY} w={w} /></Phone>
      <Phone lang={lang}><Unsure title={slotName(WORK, w)} expired account={{}} w={w} /></Phone>
      <Phone lang={lang}><TransferPage signed="in" w={w} /></Phone>
      <Phone lang={lang}><TransferPage signed="expired" w={w} /></Phone>
      <Phone lang={lang}><SlotPage band={unsureSame(w, "hub_clear_unsure_title", 1)} w={w} /></Phone>
      <Phone lang={lang}><TransferPage account={ACCOUNT} band={clearWaits(w)} w={w} /></Phone>
      <Phone lang={lang}><SavePage band={unsureSame(w)} w={w} /></Phone>
      <Phone lang={lang}><HubPage band={<>{checkBand(w, "hub_unsure_title", slotName(WORK, w))}{clearWaits(w)}</>} w={w} /></Phone>
      <Phone lang={lang}><SavePage s={EMPTY} unset w={w} /></Phone>
      <Phone lang={lang}><SavePage way="new" lock={false} band={conflict(w)} w={w} /></Phone>
      <Phone lang={lang}><SavePage s={NEWER} band={conflict(w, true)} w={w} /></Phone>
      <Phone lang={lang}><SavePage s={{ ...EMPTY, n: 1 }} band={emptied(w)} w={w} /></Phone>
      <Phone lang={lang}><HubPage lock slots={[NEWER, locked(PHONE_SLOT), EMPTY]} band={checkBand(w, "hub_first_title", w.h("hub_slot", 1), "unseen")} w={w} /></Phone>
      <Phone lang={lang}><HubPage lock slots={SLOTS.map(locked)} band={checkBand(w, "hub_first_title", slotName(WORK, w))} w={w} /></Phone>
      <Phone lang={lang}><TransferPage account={ACCOUNT} band={checkBand(w, "hub_emptied_title", slotName(EMPTY, w))} w={w} /></Phone>
      <Phone lang={lang}><SavePage w={w} /></Phone>
      <WayList w={w} />
      <LostValues way="new" w={w} />
      <LostValues keys={null} off={["language"]} w={w} />
      <Phone lang={lang}><Saving check w={w} /></Phone>
      <Phone lang={lang}><Got w={w} /></Phone>
    </>
  );
}
const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];

export function SettingsHubSection() {
  const w = EN;
  const h = w.h;
  const signErr = (title, text) => <Band tone="error" title={title} text={text} closable />;
  return (
    <Section id="settings-hub" title="Tasty Hub">
      <div>
        <Spec id="hub-sign-in" title="Signing in">
          <Stage eager variant="column" style={column}>
            <Cluster label="1. Signed out"><Phone><SignedOut /></Phone></Cluster>
            <Cluster label={`2. ${h("hub_sign_in")} tapped: the browser opens over this`}><Phone><SignIn /></Phone></Cluster>
            <Cluster label="3. Back from the browser"><Phone><SignIn back /></Phone></Cluster>
            <Cluster label="4. Signed in"><Phone><HubPage slots={[1, 2, 3].map((n) => ({ n, state: "loading" }))} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="hub-no-browser" label="No browser"><Phone><SignedOut band={signErr(h("hub_no_browser_title"), h("hub_no_browser_body"))} /></Phone></View>
            <View name="hub-cancelled" label="Cancelled in the browser"><Phone><SignedOut band={<Band tone="info" text={h("hub_cancelled")} closable />} /></Phone></View>
            <View name="hub-failed" label="Refused"><Phone><SignedOut band={signErr(h("hub_failed_title"), h("hub_failed_body"))} /></Phone></View>
            <View name="hub-timeout" label="Took too long"><Phone><SignedOut band={signErr(h("hub_failed_title"), h("hub_timeout_body"))} /></Phone></View>
            <View name="hub-sign-in-unfinished" label="Approved, but the app got no sign-in for it"><Phone><SignedOut band={signErr(h("hub_failed_title"), h("hub_unfinished_body"))} /></Phone></View>
            <View name="hub-sign-in-not-kept" label="The device could not save the sign-in"><Phone><SignedOut band={signErr(h("hub_failed_title"), h("hub_not_kept_body"))} /></Phone></View>
            <View name="hub-sign-in-unread" label="The secure storage of the device did not open, for the sign-in or for the key to the slots"><Phone><Unread /></Phone></View>
            <View name="hub-sign-in-unknown" label="The sign-in or the key to the slots could not be read for any other reason: neither signed in nor signed out"><Phone><Unread why="unread" /></Phone></View>
            <View name="hub-record" label="The device's own Tasty Hub record did not open"><Phone><Record /></Phone></View>
            <View name="hub-record-newer" label="A newer version of the app saved it"><Phone><Record kind="newer" /></Phone></View>
            <View name="hub-record-bad" label="It is damaged"><Phone><Record kind="bad" /></Phone></View>
            <View name="hub-record-delete" label="Deleting a damaged record"><DeleteRecord /></View>
            <View name="hub-record-unsaved" label="The action is done, but the device could not write its record"><Phone><HubPage lock band={recordUnsaved()} /></Phone></View>
            <View name="hub-slot-key-unsaved" label="The slots are open, but the device could not save their key"><Phone><HubPage lock band={keyUnsaved()} /></Phone></View>
            <View name="hub-unsaved-both" label="Neither the record nor the key could be saved, as when the device is full"><Phone><HubPage lock band={<>{recordUnsaved()}{keyUnsaved()}</>} /></Phone></View>
            <View name="hub-sign-in-offline" label="No network"><Phone><SignedOut band={<Band tone="error" title={h("hub_offline_title")} text={h("hub_offline_body")} closable />} /></Phone></View>
            <View name="hub-sign-in-device" label={`${h("hub_device")} tapped before signing in`}><DeviceName out /></View>
            <View name="hub-sign-in-no-device" label="No name is sent"><Phone><SignedOut device="" /></Phone></View>
            <View name="hub-sign-out-left" label="After signing out, when the Hub could not be told"><Phone><SignedOut band={leftBand()} /></Phone></View>
            <View name="hub-sign-in-landscape" label="A phone on its side" wide><Phone width={800} height={360}><SignIn /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Signed out", "What an account gives, and that nothing is sent by itself, before the one button"],
              [h("hub_device"), `Under it, because the Hub gets the name with the sign-in and keeps it with the list of connected apps, readable also when the slots are encrypted. The words say so before anything is sent. An empty name is not sent. It is the same name as on the page after signing in`],
              ["In the browser", `The page keeps waiting for as long as the sign-in is valid. It shows the same when the user comes back alone, without finishing: the app does not know what the browser shows. ${h("hub_open_again")} opens the same sign-in, and ${w.r("btn_cancel")} returns to the first page`],
              ["Closed meanwhile", "When Android closed the app during the sign-in and the browser brings the user back, the app opens this page and goes on with step 3"],
              ["Back in the app", "Progress until the account is known, with Cancel"],
              ["Ended without an account", `The first page again with a band that says why. ${h("hub_sign_in")} stands under it, so the band has no button. Cancelling is not an error and takes the info tone`],
              ["Not finished", `${h("hub_failed_body")} only when the Hub refused. When it did not answer, answered with an error or with something the app cannot read, ${h("hub_unfinished_body")} Without a network, the band for that. The code from the browser works once and for a minute, so the app does not try it again later`],
              ["Not saved on the device", `The sign-in is kept in the device's secure storage and nowhere else, as Android may close the app at any time. When it cannot be saved there the user is not signed in, and the app asks the Hub to end the connection it has just made, without a word when that fails: ${h("hub_not_kept_body")}`],
              ["A slot key that cannot be read while signing in", `A key from before can still be on the device, and it must not be lost to a sign-in while the app cannot tell whose it is. So the new sign-in is not kept and its connection is ended in the same way, but the page says what is in the way: ${h("hub_store_title")}, or ${h("hub_unread_title")} when the storage is not the cause. Nothing is deleted. ${w.r("btn_try_again")} reads the key again. Once that works, the page the sign-in was started from is back, with what was picked or typed on it, and the band ${h("hub_failed_title")} with ${h("hub_not_kept_body")}: the user allowed Tasty in the browser and has to be told that it takes another sign-in. The app does not start one by itself. Left before that, the band waits for that page`],
              [h("hub_store_title"), `The secure storage holds the sign-in and the key to the slots, and it did not open for one of them. The words fit both. It may open the next time, so nothing is deleted and the page does not say signed out. ${w.r("btn_try_again")} reads it again. The Tasty Hub row on Import and export has no value meanwhile, whichever of the two it was. The same when it is found while a slot is saved, cleared, got or read again (Saving). When Android has made the storage's key unusable for good, the sign-in and the slot key are deleted and the first page is drawn. When the storage opened but one of the two is damaged, only that one is deleted: the first page without the sign-in, locked slots without the key`],
              [h("hub_unread_title"), `The sign-in or the key to the slots could not be read, and the storage is not the cause, as when a file did not open. The words fit both, so they do not say that the sign-in is not known. The same page with words of its own and the same button, and at every moment it does what ${h("hub_store_title")} does: nothing is deleted, and the row on Import and export has no value. It shows no words of the system`],
              [h("hub_record_title"), `The device keeps a file with its name and, for each account, whether the passphrase was on and how new the data was. Without it the app could not see that the Hub went back to older data, so there is no signing in and no slot, and nothing else is on the page. It is read before the sign-in. No file at all is a new device. In a newer format there is only ${w.r("btn_try_again")}, as a newer app can still read it; only a damaged one can be deleted. The Tasty Hub row on Import and export has no value meanwhile`],
              [h("hub_record_delete_title"), `Words of its own, as nothing is known of the account or of what the Hub has. ${w.r("btn_cancel")} is the filled button. The app deletes the key and the sign-in, then the record, and asks the Hub to end the connection, also when only the record could not be deleted, with the sign-in that was read before. When the Hub cannot be told, ${h("hub_sign_out_left_title")} stands on that page as after signing out. Then the first page with ${h("hub_forget_done")} When one of them could not be deleted, the page with the damaged record is back`],
              [h("hub_record_unsaved_title"), `Nothing that was done is undone, and the app goes on with what it holds in memory. One band on the Hub page or on the first page, under a band that says how an action ended. It goes after the next write that works or when it is closed, and comes back only when a write fails after one that worked. A sign-in works all the same and lasts, as it is kept apart from the record, in the secure storage of the device`],
              [h("hub_slot_key_unsaved_title"), `Only the key can fail alone. A new sign-in that cannot be saved is not used (Not saved on the device), and one that cannot be saved when it is renewed closes the page (${h("hub_store_title")}), so nothing ever says that a sign-in lasts only until the app closes. The key is held in memory and the slots stay open. After a passphrase was entered, set or changed, or a new recovery key was made, the band stands on the Hub page, under the one about the record. The recovery key comes first. The app tries again each time the page is read; the band goes when that works, when the device has no key any more, or when it is closed, and a closed one comes back only when a save fails after one that worked. It is drawn while the page shows slots, also when they did not load or the sign-in expired, not where ${h("hub_store_title")} or a refusal takes the place of the page. After the app was closed the slots are locked. When only the key could not be saved, the page that asks for the passphrase has no band then, as the key is the one this device remembers. When the record could not be saved either, and the one from before has the passphrase on with an older key state, that page has the band ${h("hub_changed_title")}`],
            ]} />
        </Spec>

        <Spec id="hub-page" title="Account and slots">
          <Stage eager variant="column" style={column}>
            <Cluster label="No Hub passphrase: the warning stands over the slots"><Phone><HubPage /></Phone></Cluster>
            <Cluster label="With a passphrase, on a device that has it"><Phone><HubPage lock /></Phone></Cluster>
            <Cluster label="Nothing saved yet: whether there is a passphrase is not settled"><Phone><HubPage unset slots={CLEAR} /></Phone></Cluster>
            <Cluster label="On a device that does not have it yet"><Phone><HubPage lock slots={SLOTS.map(locked)} /></Phone></Cluster>
            <Cluster label="A newer format, a damaged slot, and one that did not load"><Phone><HubPage lock slots={[{ n: 1, state: "newer", saved: { time: OLD } }, { n: 2, state: "damaged", saved: { time: OLD } }, { n: 3, state: "failed" }]} /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label={`${h("hub_device")} tapped`}><DeviceName /></Cluster>
            <Cluster label={`${h("hub_sign_out")} tapped`}><SignOut /></Cluster>
          </Stage>
          <Views>
            <View name="hub-offline" label="No network"><Phone><HubPage lock slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={offline(w)} /></Phone></View>
            <View name="hub-unreadable" label="An answer that cannot be read, or an error of the Hub"><Phone><HubPage lock slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={unreadable(w)} /></Phone></View>
            <View name="hub-busy" label="Too many requests"><Phone><HubPage lock slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={busy(w)} /></Phone></View>
            <View name="hub-expired" label="Sign-in expired"><Phone><HubPage lock band={expired()} /></Phone></View>
            <View name="hub-expired-unread" label="The same, and nothing was read since the app started, so the account's name is not known"><Phone><HubPage slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={expired()} /></Phone></View>
            <View name="hub-account-name-only" label="A sign-in service the app does not know"><Phone><HubPage lock account={NAME_ONLY} /></Phone></View>
            <View name="hub-account-no-name" label="An account without a display name"><Phone><HubPage lock account={{ name: "", provider: "naver" }} /></Phone></View>
            <View name="hub-account-long" label="A long display name"><Phone><HubPage lock account={LONG_ACCOUNT} /></Phone></View>
            <View name="hub-slot-pressed" label="A slot pressed"><Phone><HubPage lock pressed="slot-1" /></Phone></View>
            <View name="hub-sign-out-wait" label={`${h("hub_sign_out")} tapped in the question, once it takes longer than a moment`}><SignOut state="wait" /></View>
            <View name="hub-sign-out-failed" label="The device could not delete the sign-in or the key"><SignOut state="failed" /></View>
            <View name="hub-sign-out-failed-later" label="The same, when the Tasty Hub page was no longer open: it waits on Import and export"><Phone><TransferPage account={ACCOUNT} band={signOutFailed()} /></Phone></View>
            <View name="hub-device-none" label="No device name"><Phone><HubPage lock device="" /></Phone></View>
            <View name="hub-device-long" label="A device name over 64 characters"><DeviceName state="long" /></View>
            <View name="hub-device-bad" label="A character that can't be used"><DeviceName state="bad" value={"Pixel\u202E 9"} /></View>
            <View name="hub-page-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><HubPage lock /></Phone></View>
          </Views>
          <div data-scroll-specimen="">
            <Views>
              <View name="hub-device-short" label="A phone on its side with the keyboard open: the hint under the field stays, as a reason does" wide><DeviceName short /></View>
              <View name="hub-device-short-out" label="A hint too long for the area: the field at the top, then the whole lines that fit" wide><DeviceName short out /></View>
              <View name="hub-device-short-bad" label="A character that can't be used, there" wide><DeviceName short state="bad" value={"Pixel\u202E 9"} /></View>
            </Views>
          </div>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Order", "The slots first, as they are what the page is opened for; then the passphrase that locks them, the account and signing out"],
              ["A slot", `The number, then the user's name for it, or the number alone. The time of the last save under it. Below the row, in caption size: the platform and device, and the parts it holds. An empty slot says ${h("hub_empty")}`],
              [h("hub_locked"), "A mark. The device has no key, so the Hub gives it only the number and the time: no name, no device and no parts"],
              ["Other marks", `${h("hub_newer")}, ${h("hub_older")}, ${h("hub_damaged")} and ${h("hub_not_loaded")}. A slot that cannot be read is never shown as empty or as not encrypted. Each opens its page, which says what can be done`],
              ["Loading", "Each slot is a progress row until it is there. The rest of the page can be used. Until the Hub has answered, the passphrase row has no value and is not available, and there is no warning: neither is known"],
              [h("hub_plain_title"), "A warning band for as long as the passphrase is off, here and on the page that saves. It has no button: the row for the passphrase is on this page, and nothing asks again when it is left off"],
              [h("hub_pass"), `Whether the slots are encrypted can be told here whenever the Hub has said it. On: the value On and the line ${h("hub_pass_on_detail")}, also on a device that has no key yet. Off: the value Off and the band over the slots. An account with nothing saved is neither: ${h("hub_pass_unset")} and ${h("hub_pass_unset_detail")}. No value while the page is loading, was not loaded or was refused. The row has a chevron to its page (Hub passphrase and recovery key)`],
              ["Changed on another device", "Turned off there, or every slot cleared there: the key state is newer and the passphrase is off in it. It is the same account, so it is taken as the user's own doing. Nothing is asked and nothing marks the change: the device forgets its key, remembers the newer state, reads the slots, and the page is the ordinary one with the passphrase off. Turned on or changed there, or given a new recovery key, the slots are locked until the passphrase in use is entered"],
              ["Account", "The display name, and the service it signed in with. No e-mail address: the app does not get one. Not a target. The name is cut at its end. A service the app does not know has no line, and is no error. Without a name the row says " + h("hub_account_unnamed") + ". So it does, without a service, until the Hub has answered for the first time since the app started or signed in, also when that failed or the sign-in expired; a later load keeps the name. Name and service are only shown: two accounts can have the same name, so the app tells accounts apart by their id"],
              [h("hub_device"), "Starts as the phone's model name, without the characters the Hub does not take, at most 64 characters, and may be empty; then a slot is saved with the platform alone. Not put into an exported file. A change goes into later saves; the name sent at the last sign-in stays on the Hub. Spaces at the ends (Unicode Zs) are cut off without a word, and nothing else is: a tab or a line separator there is not taken either. Control characters, line and paragraph separators and characters that change the text direction are not taken: the reason stands under the field, before the one about the length, and Save is not available"],
              [h("hub_sign_out"), "Last, after a rule. Asks once. The device deletes the sign-in and its key, so the passphrase is asked for after the next sign-in. The passphrase itself is never kept. What the device remembers of how new the account's data was stays, so signing out and in again is no way past a refusal. After the sign-in expired the row stays and works: the sign-in is gone already, so only the key is deleted, the Hub is not asked and no band says that a connection may be left. While a change of the passphrase, of the recovery key or of all three slots is not known the row cannot be tapped, as signing out would drop what is needed to check it. A save or a clear that is not known does not hold it"],
              ["While signing out", `Both buttons are off from the tap on, and Back and a tap outside do nothing. The device first deletes the key and then the sign-in. Only when both are gone is it signed out, and then it tells the Hub and waits up to 5 seconds. Longer than motion-busy-delay, the popup shows progress. It goes on while the app is in the background. When the app is closed meanwhile, nothing is said later: the device is signed out`],
              [h("hub_sign_out_failed"), `When the device cannot delete the key or the sign-in. The popup stays with the reason, and the Hub is not told, so the sign-in still works and the words are true. ${w.r("btn_try_again")} starts from the beginning. ${w.r("btn_cancel")} goes back to the page, signed in. When only the key was deleted, the slots are locked until the passphrase is entered. A key or a sign-in that is not there counts as deleted. When the Tasty Hub page is no longer open, Import and export has the same words in a band with ${w.r("btn_try_again")}, which opens the Tasty Hub page with the question under way again, and a close button`],
              [h("hub_sign_out_left_title"), `Signing out also tells the Hub to end the connection. When the Hub answers with an error or cannot be reached, the device is signed out all the same: the sign-in and the key are deleted, and the signed-out page has a warning band that can be closed. It says that the connection may still be there and where to end it (hub-sign-out-left, in Signing in). The app does not try again, as it has nothing left to try with. When the Hub ended the connection, or answers that it was ended before, there is no band`],
              [h("hub_unreadable_title"), `An answer the app cannot read, as one that contradicts itself, or any error of the Hub but 429 (5xx), while the page or one slot is loaded: the same band as with no network, with words of its own, as the network is not the cause, and ${w.r("btn_try_again")}. They say only that no slot was loaded, never that nothing changed, as it can follow a save or a clear. On a slot's page it gives way to the Hub page, where no slot is loaded then. After a save or a clear such an answer is a lost one`],
              ["A band about the slots", `Words that say what this page shows, or ask to check a slot on it, are drawn only over slots that were read after what they tell. While the slots are loading, did not load or wait for a sign-in the band is kept and not drawn, and it is not seen. That a save or a clear is not known is true without the slots, so its title is drawn at all of these times, alone, for a save with the slot's name (hub-save-unsure-unread), also over a page that stands in place of the Hub page (hub-save-store). Once the slots are read the band is picked anew, with its words. On a refused page only the title stands (hub-refused-save). A band of a result stands over a band of a condition`],
              ["When the page is read", `When it is opened, with ${w.r("btn_try_again")}, after signing in, and after a save, a clear or a change of the passphrase. Not when the app comes back to the front. A slot's page shows what the Hub page has read; ${h("hub_get")} reads the slot again, and so does opening a slot whose last save or clear is not known`],
              ["Two windows", `The app holds one state for all its windows: what is read, what is under way, how it ended and what was seen. Each window has only its own pages. One save, clear or change of the passphrase at a time: meanwhile the slot's row and its page show that it goes on (hub-save-goes-on), and Save, Clear, the passphrase and signing out are not available in any window. Getting is. A change of the passphrase shows its progress in place of the Hub page. The same when the one window was closed and opened again. A band stands in the window whose page started it. When only that window was closed and another shows the same slot's progress, the result takes the place of the progress there, on the slot's page: a save that did not end as saved has the title with ${h("hub_save_check")}, or ${h("hub_not_saved")} when that is certain, as the picks are gone. When the slot could not be read after it, the Hub page has the title alone, and for a save the slot's name; the sentence is on Import and export. With neither open in any window it stands on Import and export in all of them. Whether the app was in the background changes none of this: a page that is still open has its result when the app comes back, and only then can it be seen. Seen or closed in one is seen or closed in all`],
              [h("hub_busy_title"), `The Hub answered 429, whatever else is in the answer. It did nothing with that request, and the network is not the cause. The same band on a slot's page and on the save page, where it means that nothing was saved, so only when no earlier try of the same save, clear or change lost its answer. After one that did, 429 to the next one leaves it not known: ${h("hub_unsure_title")}. The app sends nothing by itself before the time the Hub names. A change of the passphrase that was answered so at its only try says ${h("hub_nothing_changed")}`],
              [h("hub_expired_title"), "A band with the button on the page where it was noticed. After signing in, that page is back as it was, with what was picked on it, and nothing is sent by itself. It says nothing of what was changed, so it can stand after any change. Results are kept and drawn once the same account's slots are read. With another account the Hub page opens, and what was picked and the results of the account before are dropped; an import applied here is still told, without the slot's name"],
              ["The sign-in is gone", `Found when the secure storage is read again (Signing in). The user did not sign out, so all is kept as after an expired sign-in: how a save or a clear ended, what was picked on the save page, and every change that is not known, as it can still arrive. The signed-out page takes the place of the page. That a change is not known is true there too, so its title stays over it, alone: ${h("hub_unsure_title")}, with the slot's name for a save, or ${h("hub_clear_unsure_title", 1)}. Other results wait until the slots are read. When the same account signs in, the page the user was on is back with what was picked, the slots are read, and the bands are picked anew; nothing is sent by itself. A page of the passphrase is not back, as what was typed is dropped: the Hub page opens. Another account, or the app closed: all of it is dropped`],
            ]} />
        </Spec>

        <Spec id="hub-slot" title="One slot">
          <Stage eager variant="column" style={column}>
            <Cluster label="A slot a desktop saved"><Phone><SlotPage /></Phone></Cluster>
            <Cluster label={`${h("hub_get")}: the import page, for a slot`}><Phone><Got /></Phone></Cluster>
            <Cluster label="Settings came in"><Phone><SlotPage band={done(h("hub_got", 1))} /></Phone></Cluster>
            <Cluster label={`${h("hub_clear")} tapped`}><ClearSlot /></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="Empty"><Phone><SlotPage s={EMPTY} /></Phone></Cluster>
            <Cluster label="Locked, with no key here"><Phone><SlotPage s={locked(WORK)} /></Phone></Cluster>
            <Cluster label="Clearing it without the key"><ClearSlot s={locked(WORK)} /></Cluster>
          </Stage>
          <Views>
            <View name="hub-slot-newer" label="A newer format"><Phone><SlotPage s={NEWER} /></Phone></View>
            <View name="hub-slot-damaged" label="Damaged"><Phone><SlotPage s={DAMAGED} /></Phone></View>
            <View name="hub-slot-loading" label="Loading"><Phone><SlotPage s={{ n: 1, state: "loading" }} /></Phone></View>
            <View name="hub-slot-failed" label="No network"><Phone><SlotPage s={{ n: 1, state: "failed" }} /></Phone></View>
            <View name="hub-slot-busy" label="Too many requests"><Phone><SlotPage s={{ n: 1, state: "failed", busy: true }} /></Phone></View>
            <View name="hub-slot-unknown" label="A part this version does not know: its name in the document"><Phone><SlotPage s={STRANGE} /></Phone></View>
            <View name="hub-slot-clearing" label="Clearing"><Phone><Clearing /></Phone></View>
            <View name="hub-slot-clear-failed" label="Not cleared, and that is certain"><Phone><SlotPage band={failedBand("hub_clear_failed", { n: 1 })} /></Phone></View>
            <View name="hub-slot-clear-first" label="The slot changed in the meantime: the newer contents, not cleared"><Phone><SlotPage s={CHANGED} band={<Band tone="warning" title={h("hub_conflict_title")} text={h("hub_first_body")} closable />} /></Phone></View>
            <View name="hub-slot-clear-first-unsure" label="The same after a try to clear it had no answer: it may have been cleared before that save"><Phone><SlotPage s={CHANGED} band={<Band tone="warning" title={h("hub_conflict_title")} text={h("hub_first_unsure")} closable />} /></Phone></View>
            <View name="hub-slot-clear-emptied" label="Refused, and the slot is empty but some steps newer: this device did not clear it"><Phone><SlotPage s={{ ...EMPTY, n: 1 }} band={<Band tone="warning" title={h("hub_emptied_title")} text={h("hub_first_body")} closable />} /></Phone></View>
            <View name="hub-slot-clear-refused" label="Refused at the only try, and the slot could not be read again: certainly not cleared by it"><Phone><SlotPage s={{ n: 1, state: "failed" }} band={firstBand(EN, null, false, false, null, true)} /></Phone></View>
            <View name="hub-slot-clear-same" label="A try had no answer, and the slot is as it was"><Phone><SlotPage band={unsureSame(EN, "hub_clear_unsure_title", 1)} /></Phone></View>
            <View name="hub-clear-waits" label="Not known, when the slot's page is no longer open"><Phone><TransferPage account={ACCOUNT} band={clearWaits()} /></Phone></View>
            <View name="hub-slot-clear-unsure" label="A try to clear it had no answer, and it could not be read: nobody can tell"><Phone><Unsure title={slotName(WORK)} /></Phone></View>
            <View name="hub-slot-clear-unsure-back" label="Back from there: the Hub page read the slots again, and this one is as it was. A band that can be closed, and nothing is held"><Phone><HubPage band={clearWaits()} /></Phone></View>
            <View name="hub-slot-cleared" label="Cleared"><Phone><SlotPage s={{ ...EMPTY, n: 1 }} band={done(h("hub_cleared", 1))} /></Phone></View>
            <View name="hub-slot-get-applying" label="Applying what the slot holds"><Phone><Applying title={h("hub_get_title", 1)} from={slotName(WORK)} /></Phone></View>
            <View name="hub-slot-get-updated" label="Apply tapped, but it would no longer do what the list showed: the new list"><Phone><Got band={updatedBand(EN, ["keybindings"])} /></Phone></View>
            <View name="hub-slot-get-changed" label="Get settings tapped, but the slot holds something else now"><Phone><SlotPage s={CHANGED} band={notGot()} /></Phone></View>
            <View name="hub-slot-get-newer" label="The same, in a newer format now. A damaged slot has the same band"><Phone><SlotPage s={NEWER} band={notGot()} /></Phone></View>
            <View name="hub-slot-get-emptied" label="It was cleared"><Phone><SlotPage s={{ ...EMPTY, n: 1 }} band={notGot(EN, h("hub_emptied_title"))} /></Phone></View>
            <View name="hub-slot-get-key-changed" label="The passphrase or the key changed: not called a change of the contents"><Phone><SlotPage s={locked(WORK)} band={notGot(EN, h("hub_first_title"))} /></Phone></View>
            <View name="hub-slot-get-key-gone" label="Nothing changed on the Hub, but this device no longer has the key"><Phone><SlotPage s={locked(WORK)} band={notGot(EN, w.t("transfer_failed_title"))} /></Phone></View>
            <View name="hub-slot-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SlotPage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              [h("hub_get"), "First, a chevron. The same import page as for a file, with the slot on the second line, the same checks, notes and Apply, and the same words when an import is not applied: none of them speaks of a file. The slot is read first, over this page and with Cancel (hub-slot-loading). Apply returns here with a band. When an import ends neither way, Import and export opens with its band"],
              ["Not what the page showed", `What was read is compared with what the page showed, and the first that fits is the title: the key state is newer, ${h("hub_first_title")}, as then the settings may be the same; the slot is newer and empty, ${h("hub_emptied_title")}; it is newer and holds anything, ${h("hub_conflict_title")}; it is the same but this device no longer has the key, ${w.t("transfer_failed_title")}. The same slot, readable: the import page opens, also when only other slots changed. The words under every title are ${w.t("transfer_failed_body")} They do not go by the slot, as the page under the band shows it with its own buttons. Older data is refused as always, with no band. Not read: this page says why, as when it did not load`],
              ["Leaving while it is read", `${w.r("btn_cancel")}, Back, a closed window and a sign-out drop it without a word: nothing was changed. Another window does not take it over, as only the one that asked shows it. In the background it goes on: when the app comes back and this page is still open, the import page or the band is there`],
              [h("hub_save_here"), "A chevron to the page that picks what to save. On an empty slot it is the one button. When the passphrase is on and this device has no key, it opens the page that asks for the passphrase first, and then the save page, also for an empty slot, a damaged one and one in a newer format"],
              ["What is in it", "When it was last saved and from where, then every part with its own origin, as each may come from another platform. The rows are read, not tapped"],
              [h("hub_clear"), "Last, after a rule. Asks once. The slot's name goes too. Also on a slot this device cannot read, where the question says that first"],
              ["How clearing ends", `When the Hub refuses it, or no answer comes, the app reads the slot and the key state. First of all, anything older than this device remembers is refused (When the Hub's data is refused). An empty slot that is exactly one step newer was cleared, whoever did it: ${h("hub_cleared", 1)} A slot that is as it was, with the same key, is not known: ${h("hub_first_unsure")} under ${h("hub_clear_unsure_title", 1)}. Otherwise the first of these that fits: the key state is newer, and the Hub page has ${h("hub_first_title")}; the slot is empty but some steps newer, ${h("hub_emptied_title")}; it holds something else, ${h("hub_conflict_title")}. Under each stands ${h("hub_first_body")} When a try before it had no answer, the slot may have been cleared before that, so it is ${h("hub_first_unsure")} When it cannot be read again, that depends on the answers too. Refused at the only try, and no earlier change of this slot is not known: it was not cleared by it, so the slot's page, which did not load, has ${h("hub_first_title")} with ${h("hub_nothing_changed")} (hub-slot-clear-refused), and once the slot is read the list above picks the band. Refused at the only try, and only an earlier save, or a change of the passphrase or the key that did not clear the slots, is not known: the same page has ${h("hub_clear_failed", 1)} alone, which is certain of this clear and denies nothing of the other, whose band stays. A try lost its answer, or an earlier clear of this slot, or of all three, is not known: ${h("hub_unsure_title")} stands in place of the slot, with ${h("hub_check_again")}. Back from there leaves a band that can be closed, and nothing is held. Nothing is cleared again until the user asks. From the button of the question until the end there is no Cancel and Back does nothing, also while the app reads the slot`],
              ["Clearing, when this page is no longer open", `Import and export has the band. ${h("hub_clear_failed", 1)} is only for a clear that certainly was not made, while no earlier clear of the slot, or of all three, is not known. Not known, or changed or not read again after a try without an answer or while such an earlier clear is not known: ${h("hub_clear_unsure_title", 1)}, with ${h("hub_clear_check")} That can be done whatever the slot holds, as its page always says whether it is empty, also when it cannot show what is in it. When its data is refused, the title stands alone`],
              [h("hub_locked_title"), `${h("hub_enter")} opens the passphrase page, which leads to the recovery key. After it, this page shows the slot`],
              [h("hub_newer_title"), `Only the number and the time, as for a locked slot: the platform, the name and the parts are in what this version cannot read. The time stands first on this page, on the save page and in its question. Getting and overwriting need the update. ${h("hub_save_here")} saves with ${h("hub_way_new")} only, and asks first`],
              [h("hub_damaged_title"), "The same two buttons, and the time in the same three places. Nothing is taken from it"],
              [h("hub_older"), "Nothing is taken from it, and it cannot be saved to or cleared, as this device cannot tell what it would replace. The one way on is the question in When the Hub's data is refused. When the older version is an empty slot the Hub gives no time, so the row has none and the page says it without one; it does not say that the slot is empty. Everywhere else a time stands only for a slot that holds something, and the Hub always gives it then"],
            ]} />
        </Spec>

        <Spec id="hub-refused" title="When the Hub's data is refused">
          <Stage eager variant="column" style={column}>
            <Cluster label="1. The key state is older than the one this device remembers"><Phone><HubPage refuse="stale" /></Phone></Cluster>
            <Cluster label={`2. ${h("hub_forget")} tapped`}><Forget /></Cluster>
            <Cluster label={`3. ${h("hub_forget_ok")}: loaded again, as on a new device. Here a passphrase is on`}><Phone><HubPage lock slots={SLOTS.map(locked)} band={done(h("hub_forget_done"))} /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="This device remembers the account, but the Hub has no key state: the same way on"><Phone><HubPage refuse="missing" /></Phone></Cluster>
            <Cluster label="Its question. Nothing is there to be read, so no risk is named"><Forget none page={<HubPage refuse="missing" pressed="forget" />} /></Cluster>
            <Cluster label="Loaded again: three empty slots, and the passphrase is chosen anew"><Phone><HubPage unset slots={CLEAR} band={done(h("hub_forget_done"))} /></Phone></Cluster>
            <Cluster label="The next save there settles it"><Phone><SavePage s={EMPTY} unset /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="Only one slot is older"><Phone><HubPage lock slots={[WORK, OLDER, EMPTY]} /></Phone></Cluster>
            <Cluster label="Its page"><Phone><SlotPage s={OLDER} /></Phone></Cluster>
            <Cluster label="Asked from there"><Forget page={<SlotPage s={OLDER} pressed="forget" />} /></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="The same key state, but the passphrase is off: refused, with no way to accept it"><Phone><HubPage refuse="claim" /></Phone></Cluster>
            <Cluster label="A key state in a newer format"><Phone><HubPage refuse="newer" /></Phone></Cluster>
            <Cluster label="A key state that makes no sense"><Phone><HubPage refuse="bad" /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="hub-forget-plain" label="An older key state with the passphrase off"><Forget plain /></View>
            <View name="hub-refused-off" label="Off in a newer key state, and one slot is older: only that slot is refused"><Phone><HubPage slots={[WORK, OLDER, EMPTY]} /></Phone></View>
            <View name="hub-refused-older-empty" label="The older version of the slot is an empty one: no time on its row"><Phone><HubPage lock slots={[WORK, OLDER_EMPTY, EMPTY]} /></Phone></View>
            <View name="hub-refused-older-no-time" label="Its page: the words without a time"><Phone><SlotPage s={OLDER_EMPTY} /></Phone></View>
            <View name="hub-refused-save" label="Noticed after a save was sent: the title alone, as no slot can be checked here"><Phone><HubPage refuse="stale" band={checkBand(EN, "hub_unsure_title", slotName(WORK), "refused")} /></Phone></View>
            <View name="hub-forget-landscape" label="The question on a phone on its side" wide><Forget width={800} height={360} /></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["What is compared", "This device remembers, for each account, whether the passphrase was on and how new the key state and each slot were. Anything older is refused before it is read. The Hub was restored from a backup, or someone put old data back; the device cannot tell which"],
              ["Which comes first", "An answer that cannot be read; then no key state; then a key state that cannot be read; then an older key state; then the passphrase off in the same key state; then an older slot. So the same key state with the passphrase off stays refused with no way on when slots are older too. A newer key state with the passphrase off is taken over, and a slot in it that is older is still refused"],
              ["The passphrase row", "No value on a refused page. What the Hub gave is not believed, and what the device remembers may not hold any more"],
              ["An older key state", "It counts for all three slots: none is loaded, saved to or cleared, and the slots and the passphrase row are not available. A warning band with one button. The account and signing out stay"],
              ["No key state", `The Hub has none, but this device remembers the account, with a passphrase or without. Its three slots are empty. The band says ${h("hub_missing_title")}. The words fit an account that had a passphrase and one that never did, so they name none, and they do not say record, which is what the button deletes on this device. The question says that nothing is saved and that a passphrase, if wanted, is set before the next save. It names no risk, and does not speak of what an administrator can read or of a passphrase that is off. Going on shows the page of a new account. An account this device has no record of is a new one, and is not refused`],
              ["A key state in a newer format", `It belongs to all three slots, so none is loaded, saved to or cleared, unlike one slot marked ${h("hub_newer")}. A warning band with no button: the update is the way on, and a newer app can still open the slots, so clearing them is not offered`],
              ["A key state that makes no sense", `In a format the app knows, but damaged, with an unknown mode or key method, or with values it does not take. Every device reads the same, so waiting for another one does not help. ${w.r("btn_try_again")}, or ${h("hub_reset_ok")}, which asks first with the question of When it is forgotten (hub-reset-unread). Starting over does not open the slots, and needs of the key state only its number, which the answer for one slot has too`],
              ["An older slot", `The mark ${h("hub_older")} on that slot, and its page with the same button. The other slots can be used. The passphrase cannot be changed meanwhile, and its row says so`],
              ["The passphrase row while a slot is missing", `One slot is older, or could not be loaded, and the key state was read. Setting, changing and turning off the passphrase and a new recovery key save all three slots again, so the row cannot be tapped. Its value stays, as that is certain, and the line under it is ${h("hub_pass_needs_slots")}, as the marks over it do not say what they have to do with the passphrase. The way on is that slot: its record button, or loading it again. While a slot is still loading the row waits without that line. A locked slot, one in a newer format and a damaged one leave the row as it is. A locked slot is opened from its own page, so that is never held up; ${h("hub_forgot")} there has the same line and cannot be tapped, as it ends in a new passphrase. Found only after a page of the passphrase was opened: nothing is sent, and the Hub page shows the slot`],
              [h("hub_forget"), `Opens the question, and deletes nothing by itself. The question says when it is right to go on, what can be wrong, and what happens then. When what the device would take is not encrypted, that stands first, as a fact and not as a risk: ${h("hub_forget_plain_now")} The two risks about the passphrase are then left out. ${w.r("btn_cancel")} is the filled button, as staying is the safe way, and it changes nothing: the refusal stands`],
              [h("hub_forget_ok"), "Deletes what this device remembers of the account, for all three slots, also when it was asked from one. Only the note of a new recovery key that is the same as the key state on the Hub now stays, so the band about that key does too. The key goes with it. Then the Hub page loads again as after the first sign-in: locked slots ask for the passphrase, and the slots of an account without one are read, under the usual warning. What it finds is what it remembers from then on"],
              ["Off, in a newer key state", "Not refused. Turning the passphrase off makes a newer key state, so this is the ordinary page with the passphrase off (Account and slots)"],
              ["Off, in the same key state", "The key state is the same one this device remembers, but the passphrase is off in it. Turning it off always makes a newer key state, so this is not taken as the user's doing. An error band with no button and no question: nothing on this page accepts it. The words name the one way out: a passphrase set on another device makes a newer key state, which this one takes"],
              ["An answer that contradicts itself", `No key state, but slots that are encrypted, or slots in the other form than the key state says. The app cannot read such an answer: ${h("hub_unreadable_title")}, with ${w.r("btn_try_again")}, and not one of the pages here`],
              ["While saving or getting", "The same check, and the page where it was noticed gives way to the one drawn here. When a save or a clear had been sent, a band with the title alone stands over it, for a save with the slot's name (hub-refused-save): " + h("hub_unsure_title") + ", or for a clear " + h("hub_clear_unsure_title", 1) + ", or " + h("hub_clear_failed", 1) + " when the Hub refused the only try and no earlier clear of the slot, or of all three, is not known. A passphrase turned off elsewhere while the user picks what to save is not refused: the key state is newer, so it is The passphrase or the key changed in Saving to a slot, and the Hub page has the usual warning that the slots are not encrypted"],
            ]} />
        </Spec>

        <Spec id="hub-save" title="Saving to a slot">
          <Stage eager variant="column" style={column}>
            <Cluster label="An empty slot, with a passphrase"><Phone><SavePage s={EMPTY} /></Phone></Cluster>
            <Cluster label={`A slot in use: ${h("hub_way_over")}`}><Phone><SavePage /></Phone></Cluster>
            <Cluster label={`${h("hub_way")} tapped`}><WayList /></Cluster>
            <Cluster label={h("hub_way_new")}><Phone><SavePage way="new" /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label={`${h("hub_save")} tapped, and parts from another platform are replaced`}><LostValues /></Cluster>
            <Cluster label={`The same with ${h("hub_way_new")}: the parts that go whole are named`}><LostValues way="new" /></Cluster>
            <Cluster label="Saving"><Phone><Saving /></Phone></Cluster>
            <Cluster label="The slot changed in the meantime: the page again, with the newer contents"><Phone><SavePage band={conflict(w)} s={CHANGED} /></Phone></Cluster>
          </Stage>
          <Stage eager variant="column" style={column}>
            <Cluster label="What the slot loses, on a phone on its side"><LostValues way="new" width={800} height={360} /></Cluster>
          </Stage>
          <Views>
            <View name="hub-save-plain" label="With no passphrase"><Phone><SavePage s={EMPTY} lock={false} /></Phone></View>
            <View name="hub-save-one" label="One part picked"><Phone><SavePage off={PARTS.filter((id) => id !== "keybindings")} /></Phone></View>
            <View name="hub-save-all-own" label={`${h("hub_way_new")}, and every part in the slot is picked`}><Phone><SavePage s={PHONE_SLOT} way="new" /></Phone></View>
            <View name="hub-save-unknown" label={`${h("hub_way_new")} on a slot with a part this version does not know`}><Phone><SavePage s={STRANGE} way="new" /></Phone></View>
            <View name="hub-save-first" label="The account's first save"><Phone><SavePage s={EMPTY} unset /></Phone></View>
            <View name="hub-save-newer" label="A slot in a newer format"><Phone><SavePage s={NEWER} /></Phone></View>
            <View name="hub-save-newer-ask" label="Its question"><LostValues s={NEWER} way="new" /></View>
            <View name="hub-save-damaged" label="A damaged slot"><Phone><SavePage s={DAMAGED} /></Phone></View>
            <View name="hub-save-damaged-ask" label="Its question"><LostValues s={DAMAGED} way="new" /></View>
            <View name="hub-save-lost-none" label="The question when nothing is lost"><LostValues keys={0} /></View>
            <View name="hub-save-lost-unknown" label="The question when it cannot be counted"><LostValues keys={null} off={["language"]} /></View>
            <View name="hub-save-lost-parts" label="The question when only whole parts go"><LostValues s={PHONE_SLOT} way="new" off={["key_remote"]} /></View>
            <View name="hub-save-none" label="None picked"><Phone><SavePage off={PARTS} /></Phone></View>
            <View name="hub-save-over" label={`Over ${LIMIT}`}><Phone><SavePage band={overBand(EN, h("hub_over_kept"))} sizes={SIZES_OVER} /></Phone></View>
            <View name="hub-save-draft" label="Keybindings has changes that are not saved"><Phone><SavePage band={draftBand()} /></Phone></View>
            <View name="hub-save-name" label={`${h("hub_slot_name")} tapped`}><SlotNamePopup /></View>
            <View name="hub-save-name-long" label="A name over 32 characters"><SlotNamePopup state="long" /></View>
            <View name="hub-save-sent" label="Sent: nothing to cancel, and Back does nothing until it has ended"><Phone><Saving sent /></Phone></View>
            <View name="hub-save-goes-on" label="The Hub page while a save goes on that another window started, or this app before its window was closed"><Phone><HubPage lock going slots={[{ n: 1, state: "saving" }, PHONE_SLOT, EMPTY]} /></Phone></View>
            <View name="hub-save-check" label="The answer did not arrive"><Phone><Saving check /></Phone></View>
            <View name="hub-save-unsure" label="A try had no answer, and the slot could not be read: nobody can tell whether it was saved"><Phone><Unsure title={h("hub_save_title", 1)} /></Phone></View>
            <View name="hub-save-unsure-back" label="Back from there: the Hub page read the slots again, and this one is as it was. A band that can be closed, and nothing is held"><Phone><HubPage band={checkBand(EN, "hub_unsure_title", slotName(WORK))} /></Phone></View>
            <View name="hub-save-unsure-unread" label="Back from there, and the slots did not load: the title alone says that the save is not known, over the band that says why"><Phone><HubPage lock slots={[1, 2, 3].map((n) => ({ n, state: "failed" }))} band={<>{checkBand(EN, "hub_unsure_title", slotName(WORK), "unread")}{unreadable(w)}</>} /></Phone></View>
            <View name="hub-save-store" label="No answer, and the secure storage did not open when the slot was read again"><Phone><Unread band={checkBand(EN, "hub_unsure_title", slotName(WORK), "unread")} /></Phone></View>
            <View name="hub-save-same" label="A try had no answer, and the slot is as it was, also when that is only seen after checking again: it can be saved again"><Phone><SavePage band={unsureSame()} /></Phone></View>
            <View name="hub-save-changed-newer" label="The slot changed in the meantime to a newer format: the title alone, as the page says what cannot be shown"><Phone><SavePage s={NEWER} band={conflict(w, true)} /></Phone></View>
            <View name="hub-save-changed-damaged" label="The same, damaged"><Phone><SavePage s={DAMAGED} band={conflict(w, true)} /></Phone></View>
            <View name="hub-save-changed-locked" label="The slot changed, and this device no longer has the key: the slot's page"><Phone><SlotPage s={locked(CHANGED)} band={checkBand(EN, "hub_conflict_title")} /></Phone></View>
            <View name="hub-save-emptied" label="The slot was cleared in the meantime, on another device or on the website: the page of an empty slot, with the same picks"><Phone><SavePage s={{ ...EMPTY, n: 1 }} band={emptied(w)} /></Phone></View>
            <View name="hub-save-key-changed" label="The passphrase or the key changed in the meantime, or the first save met other data: the Hub page, locked when this device has no key now"><Phone><HubPage lock slots={SLOTS.map(locked)} band={checkBand(EN, "hub_first_title", slotName(WORK))} /></Phone></View>
            <View name="hub-save-key-changed-newer" label="The same, and the slot is in a newer format or damaged now"><Phone><HubPage lock slots={[NEWER, locked(PHONE_SLOT), EMPTY]} band={checkBand(EN, "hub_first_title", h("hub_slot", 1), "unseen")} /></Phone></View>
            <View name="hub-save-waits" label="The same and a save that is not known, when the save page is no longer open"><Phone><TransferPage account={ACCOUNT} band={<>{checkBand(EN, "hub_first_title", slotName(WORK))}{checkBand(EN, "hub_emptied_title", slotName(EMPTY))}{checkBand(EN, "hub_conflict_title", slotName(PHONE_SLOT))}{checkBand(EN, "hub_unsure_title", slotName(WORK))}</>} /></Phone></View>
            <View name="hub-not-saved-waits" label="Certainly not saved, whatever the reason, when the save page is no longer open"><Phone><TransferPage account={ACCOUNT} band={<Band tone="error" text={h("hub_not_saved")} detail={<Reason>{slotName(WORK)}</Reason>} closable />} /></Phone></View>
            <View name="hub-saved" label="Saved"><Phone><SlotPage s={PHONE_SLOT} band={done(h("hub_saved", 2))} /></Phone></View>
            <View name="hub-not-saved" label="Not saved, and that is certain"><Phone><SavePage band={<Band tone="error" text={h("hub_not_saved")} closable />} /></Phone></View>
            <View name="hub-saved-out" label="Saved, with a part and two icons left out and values changed"><Phone><SlotPage s={PARTLY_SAVED} band={outBand(h("hub_saved", 2), { parts: ["layouts"], icons: 2, changed: ["key_remote"] })} /></Phone></View>
            <View name="hub-save-none-out" label="Every picked part has a value that cannot be saved"><Phone><SavePage off={PARTS.filter((id) => id !== "layouts")} band={noneOut(w)} /></Phone></View>
            <View name="hub-save-offline" label="No network"><Phone><SavePage band={offline(w)} /></Phone></View>
            <View name="hub-save-busy" label="Too many requests at the first try: nothing was saved"><Phone><SavePage band={busy(w)} /></Phone></View>
            <View name="hub-save-expired" label="Sign-in expired"><Phone><SavePage band={expired()} /></Phone></View>
            <View name="hub-save-tablet" label="Tablet" wide><Phone width={TABLET} height={TABLET_HEIGHT}><SavePage /></Phone></View>
          </Views>
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["The slot now", "On a slot in use, the text at the top says what is in it and who saved it last, so it is in view while the choice is made"],
              [h("hub_what"), "The rows of an export, all picked at first. A part the slot has from another platform says so on its detail line"],
              [h("hub_way"), `Only on a slot in use. ${h("hub_way_over")} is chosen first, as it removes the least. The words under the row name the parts that stay, or with ${h("hub_way_new")} those that go, and follow each check. When every part in the slot is picked, both say ${h("hub_way_over_none")} Only a picked row says that it replaces a part`],
              [h("hub_slot_name"), `Starts as the slot's name. At most 32 characters, and may be empty: then the slot is ${h("hub_slot", 1)}`],
              ["Questions", `One at most, and it goes by where each part in the slot comes from. It opens when a picked part was last saved on another platform, or when parts go whole with ${h("hub_way_new")}. Each replaced part has a line: its platform and how many values are removed, ${h("hub_lost_none")}, or ${h("hub_lost_unknown")} when this version cannot read it. A slot this device cannot read at all, in a newer format or damaged, says when it was last saved and ${h("hub_lost_unseen")} An empty slot, and parts Android wrote itself, are saved without a question`],
              ["The first save", `An account with nothing saved has not settled whether the slots are locked. The row ${h("hub_pass")} opens the page that sets one and comes back here. Saving without it is saving without encryption, and the words say who can read it. No popup asks`],
              ["A part with no name here", "The name in the document, as on the import page"],
              ["The slot read again", "When the Hub refuses a save, or no answer comes, the app reads the slot and the key state. First of all, anything older than this device remembers is refused (When the Hub's data is refused). Then the first of these that fits: the slot holds the very bytes that were sent, and it was saved; the key state is newer; the slot is as it was, also when it was empty all along, or the save was refused for another key while the key is the same; the slot is newer and empty; it is newer and holds something else. A slot that is as it was is not known, as nothing changed and the words may not say that it was not saved: the save page has a warning band and the same picks, and it can be saved again. Nothing is sent again by itself. When the app stopped by itself instead, as it had seen another state since the page was opened, nothing was sent, so a slot that is as it was is certain: the page says that it was not saved, or not cleared and that nothing changed, unless an earlier save or clear of this slot is not known. The next press goes out from what was read"],
              ["Something else in it", "The title says that the slot changed, not who changed it, as an earlier try without an answer may have been saved and changed since. Not a second question: the page is shown again with a band, the slot's new contents and the same choices. Save then asks about what the slot would lose now. When the slot is in a newer format or damaged now, the band has the title alone: the page right under it says when the slot was saved and that saving deletes all of it, there is no way to choose, and Save asks first"],
              ["This device has no key any more", "Found when Save is tapped: the page that asks for the passphrase opens over this one, and after it this page is back with the same picks. Nothing is sent by itself. Found when the slot is read again after a refusal: this page gives way to the slot's page, with the same title and " + h("hub_save_check") + " A slot that is as it was has " + h("hub_unsure_title") + " there"],
              [h("hub_emptied_title"), "The page of an empty slot, with the same picks and name and no way to choose, as there is nothing to keep. The words name nobody, as a slot can be cleared on the website too. Save asks nothing"],
              ["The passphrase or the key changed", `The slots were made again with a new key, so nothing tells whether an earlier try was saved. The save page gives way to the Hub page with the latest state, locked when this device has no key now, under ${h("hub_first_title")} The words ask to check the slot and do not say that it was not saved. For a slot in a newer format or a damaged one they are ${h("hub_lost_unseen")} (hub-save-key-changed-newer)`],
              ["The first save, refused or without an answer", `It makes the key state, so two devices can make it at once and end with the same numbers. It was saved only when the key state and all three slots are what was sent. Anything else there: as when the key changed, also when this slot is still empty. Refused at the only try, and no key state yet: made again from what was read, once and with nothing said, but when this device remembers one, ${h("hub_missing_title")}. Refused again, it ends as when the key changed; when it could not be read after that, ${h("hub_first_title")} has the slot's name alone on the Hub page and ${h("hub_save_check")} on Import and export, and once it is read the list picks the band anew. A try lost its answer and there is no key state: the save page with ${h("hub_unsure_title")} and the same picks, as for a slot that is as it was, and it can be saved again. Not read: the page ${h("hub_unsure_title")}, or ${h("hub_not_saved")} on the save page when the first request was refused at its only try`],
              ["The page is no longer open", `Import and export has the title with ${h("hub_save_check")} and the slot's name under it, as that page does not show the slot. ${h("hub_unsure_title")} stands there the same way. A locked slot can be checked too, as its page asks for the passphrase. When the app last read a newer format or a damaged slot the words are ${h("hub_lost_unseen")}, and when its data is refused the title stands alone. They are picked anew each time the band is drawn. A save that certainly was not made, whatever stopped it, has ${h("hub_not_saved")} with the slot's name (hub-not-saved-waits)`],
              ["Leaving the save page", "Back drops what was picked and the bands on it, which were in view. A question that was not answered is no save, so a window closed over it leaves no band. What the user has not seen is never dropped: when the window was closed or the page gave way before the band was drawn, it waits on Import and export. While the app is in the background nothing is seen"],
              ["A save or a clear that is not known", `The app remembers it for as long as it runs: a fingerprint of what was sent and which version of the slot it was to replace, never the contents or a key. While that is still the slot's version the request may yet arrive, so nothing says that the slot is as it was. A change of the passphrase, of the recovery key or of all three slots that is not known counts for each slot, until the key state or the account has moved on. A later try on the slot that the Hub did not take is then followed by reading it, and it ends as after a lost answer, also when that reading fails. Until the slot was read ${h("hub_not_saved")} and ${h("hub_nothing_changed")} are left out of every band, also after a change of the passphrase that failed or was refused: its title is enough. There are two exceptions, and in both the band about the other stays. A save while no earlier save, the first one too, is not known, only a clear or such a change: not sent, or not taken and the slot not read after it, it has ${h("hub_not_saved")}, as that is certain of the save. A clear while no earlier clear, of all three slots too, is not known, only a save or another such change: not sent, answered at once with too many requests, or refused and the slot not read after it, it has ${h("hub_clear_failed", 1)} alone, as that is certain of the clear. A later try of the same kind that could not be sent leaves the earlier one not known: away from this page ${h("hub_unsure_title")} for a save, and for a clear ${h("hub_clear_unsure_title", 1)}, on the slot's page alone. After a clear that is not known, a save that could not be sent says why on its own page, with ${h("hub_not_saved")}, as that is certain of the save; the band about the clear stays as it is. Whenever the slot is read again, the same list picks the band anew, so it can turn into ${h("hub_saved", 1)}, or ${h("hub_cleared", 1)} when the slot is empty and exactly one step newer than a clear that is not known expected, whatever was sent since. Saved is said only when the slot holds what was sent last: saved again with other picks, and the slot holds the earlier try, it is ${h("hub_conflict_title")}. A band the user closed does not come back`],
              ["The app was closed by Android", `The save page, its question and the page that checks cannot be drawn again. The app opens the page under them, reads it anew and says nothing of the save. The slot's page shows the slot as it is now, which does not tell whether this save was made. What was picked is gone. The same for a clear and for getting. An import that had begun to be applied is told, as after any start`],
              ["Saving", `Shown after motion-busy-delay. ${w.r("btn_cancel")} and Back return to this page only until the request has left; from then on there is no button and Back does nothing, as what was sent cannot be called back (hub-save-sent). It goes on in the background. After a refusal the app reads the slot while the page still says ${h("hub_saving", 1)} When the answer does not arrive it asks the Hub under ${h("hub_checking")} When the Hub asked the app to wait before the next request, the app does not wait for it: that counts as not read. The sign-in or the key could not be read before anything was sent: ${h("hub_store_title")} or ${h("hub_unread_title")} stands in place of the page, and after ${w.r("btn_try_again")} this page is back with ${h("hub_not_saved")} Found only when the slot was read again after a lost answer, that page stands under the title that the save is not known (hub-save-store), and ${w.r("btn_try_again")} goes on with reading. Back works there, as nothing is under way, and goes to the Hub page, where the same title stays. Saved is only said when the Hub has shown it, and ${h("hub_not_saved")} only when it is certain: no try lost its answer, and the Hub did not save it. Refused at the only try and not read again is certain too: the save page is back with the same picks and ${h("hub_not_saved")}, as when nothing could be sent, and the next press reads the slot first and sends only when it is as it was. When a try lost its answer, or an earlier save to this slot is not known, and that fails too, ${h("hub_unsure_title")} and ${h("hub_check_again")}; nothing is sent again by itself. Back from there leaves a band that can be closed, and nothing is held, as there is no key to keep`],
              ["Cannot be saved", "What is saved is put together before the question. A part with a value that cannot be saved is left out: it counts as not picked for what the slot loses, and the band after the save names it. When every picked part is left out, nothing is sent and the error band stands here"],
              ["Too large", `Over ${LIMIT} for the whole slot, with what stays in it. As on the export page: the band, and every row's size. When ${h("hub_way_over")} keeps parts in the slot, the band also says that they count and that ${h("hub_way_new")} leaves them out`],
              ["Width of the question", "Up to android-popup-wide-width, so that it stays short on a phone on its side"],
            ]} />
        </Spec>

        <Spec id="hub-languages" title="Tasty Hub words in each language">
          <Stage eager variant="column">
            {LANGS.map(([lang, label]) => (
              <Cluster key={lang} label={`${label}: signed out, the device name, in the browser, the Hub page, refused data and its questions, an answer that cannot be read, a slot in three states, clearing one and how it ends, the first save, saving, the questions before it, checking, an import`}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Frames lang={lang} /></div>
              </Cluster>
            ))}
          </Stage>
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Words", "Every key has its ja, ko and zh-Hans words in strings/hub.js, written by Codex"],
              ["Names", "The account's, the device's and the slot's names are values. Long ones are cut at the end in a row and whole in their popup"],
            ]} />
          <Prose k="hubNote" />
        </Spec>
      </div>
    </Section>
  );
}
