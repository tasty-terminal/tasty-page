// Keys (S5): the keys the app keeps, reached from the Remote page's More. What creating, importing and deleting a key do
// is the product's; this section draws them.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { PopupField } from "../parts/input-popup.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { Band, FrameButton, Reason, Replace } from "../parts/feedback.jsx";
import { GroupHeading, ListRow, RowButton } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { ProgressBlock } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { ConfirmActions, ConfirmBody, FontScale, KEYBOARD, KEYS, OverPage, Phone, StepList, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";

const DELETE_STEPS = ["delete_step_refs", "delete_step_key", "delete_step_public", "delete_step_mark"];
const details = (line) => <RemoteText label={s("text_details")} lines={[line]} />;

// The detail line: the hosts that use the key, by alias, then that a passphrase is asked when it is locked. used: the
// aliases. The line is cut at its end; the count comes first so a cut list still says how many.
const keyDetail = (k, t = s) => [k.used.length ? t("key_used_by_hosts", k.used.length, k.used.join(", ")) : t("key_unused"), k.locked && t("key_locked")].filter(Boolean).join(" · ");

// A key row. The marks say what the row cannot do or is doing; the button at the end opens the key's actions. The
// button is measured first and keeps its 48 dp; the marks take what is left of the end's half and are cut at their end
// (list-row.jsx). t: the words, for the length frames.
export function KeyRow({ k, pressed, t = s }) {
  return (
    <ListRow icon="lock" name={k.name} nameMono detail={keyDetail(k, t)} pressed={pressed === k.name}
      end={<>
        {k.noPublic && <Mark cut pressed={pressed === k.name}>{t("key_no_public")}</Mark>}
        {k.deleting && <Mark cut tone="warning" pressed={pressed === k.name}>{t("key_deleting")}</Mark>}
        <RowButton icon="more" label={t("key_more", k.name)} pressed={pressed === `${k.name}:more`} />
      </>} />
  );
}

export function KeysPage({ keys = KEYS, bands = null, pressed, children, t = s }) {
  return (
    <PageFrame title={t("keys_title")} actions={<TitleButton icon="plus" label={t("keys_add")} pressed={pressed === "add"} />} pressed={pressed}>
      {bands}
      {children || keys.map((k) => <KeyRow key={k.name} k={k} pressed={pressed} t={t} />)}
    </PageFrame>
  );
}

// A delete that stopped, with its steps under the list, drawn from the result: the steps done, the one that failed,
// the ones left. The list is the stored key names, so the key's row is there until the step that deletes the stored
// key is done (at past that step), and gone after it, whatever comes later. While a delete runs no steps show.
function Deleting({ at, failed, bands }) {
  const keys = at > DELETE_STEPS.indexOf("delete_step_key") ? KEYS.filter((k) => !k.deleting) : KEYS;
  return (
    <KeysPage bands={bands}>
      {keys.map((k) => <KeyRow key={k.name} k={k} />)}
      <GroupHeading label={s("key_deleting")} rule />
      <StepList steps={DELETE_STEPS} at={at} failed={failed} />
    </KeysPage>
  );
}

// The narrowest phone the app is checked at, with the user's font scale at 1.3: the end of a key row is full. The last
// key has both marks, as a key with no public key that is being deleted.
export const NARROW = 320;
export const LARGE_TYPE = 1.3;
export const FULL_END_KEYS = [...KEYS, { name: "ci-deploy", used: ["staging"], noPublic: true, deleting: true }];

const USERS = ["build-box", "nas", "win-dev", "lab-gateway.internal.example.com", "staging", "ci-runner-01", "ci-runner-02", "backup"];
// The keys when id_ed25519 is on all eight hosts above: the many-hosts row and the delete confirmation over it use this.
const MANY = [{ name: "id_ed25519", used: USERS }, ...KEYS.slice(1)];

export function RemoteKeysSection() {
  return (
    <Section id="remote-keys" title="Keys">
      <div>
        <Spec id="remote-keys-page" title="Keys" when={COPY.remoteKeysWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: four keys"><Phone><KeysPage /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><KeysPage /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="keys-narrow-large-type" label="320 dp, font scale 1.3: the More button keeps its 48 dp, the end takes at most half the row, the marks are cut at their end">
              <Phone width={NARROW}><FontScale scale={LARGE_TYPE}><KeysPage keys={FULL_END_KEYS} /></FontScale></Phone>
            </View>
            <View name="keys-loading" label="Loading"><Phone><KeysPage><ProgressBlock title={s("keys_loading")} /></KeysPage></Phone></View>
            <View name="keys-empty" label="No keys">
              <Phone><KeysPage>
                <Replace tone="empty" glyph="lock" title={s("keys_empty_title")} body={s("keys_empty_body")}
                  actions={<><FrameButton block primary label={s("keys_create")} /><FrameButton block label={s("keys_import")} /></>} />
              </KeysPage></Phone>
            </View>
            <View name="keys-add" label="Add: create or import">
              <OverPage kind="list" title={s("keys_add")} page={<KeysPage pressed="add" />}>
                <ListPopupRow label={s("keys_create")} />
                <ListPopupRow label={s("keys_import")} />
              </OverPage>
            </View>
            <View name="keys-create" label="Create: the name">
              <OverPage title={s("create_key_title")} keyboard={KEYBOARD} page={<KeysPage />} actions={<ConfirmActions ok={s("create_key_ok")} />}>
                <PopupField value="laptop-2026" caret="end" placeholder={s("create_key_hint")} />
              </OverPage>
            </View>
            <View name="keys-create-bad-name" label="Create: a name against the rule">
              <OverPage title={s("create_key_title")} keyboard={KEYBOARD} page={<KeysPage />} actions={<ConfirmActions ok={s("create_key_ok")} okProps={{ disabled: true }} />}>
                <PopupField value="my key" caret="end" placeholder={s("create_key_hint")} />
                <Reason tone="error">{s("fail_key_name")}</Reason>
              </OverPage>
            </View>
            <View name="keys-import-name" label="Import: the name, after the file is picked. The file's name without its last extension, selected">
              <OverPage title={s("import_key_title")} keyboard={KEYBOARD} page={<KeysPage />} actions={<ConfirmActions ok={s("import_key_ok")} />}>
                <PopupField value="id_ed25519_work" selected placeholder={s("create_key_hint")} />
              </OverPage>
            </View>
            <View name="keys-import-bad-name" label="Import: a name against the rule">
              <OverPage title={s("import_key_title")} keyboard={KEYBOARD} page={<KeysPage />} actions={<ConfirmActions ok={s("import_key_ok")} okProps={{ disabled: true }} />}>
                <PopupField value="work key" caret="end" placeholder={s("create_key_hint")} />
                <Reason tone="error">{s("fail_key_name")}</Reason>
              </OverPage>
            </View>
            <View name="keys-row-actions" label="A key's actions">
              <OverPage kind="list" title="id_ed25519" page={<KeysPage pressed="id_ed25519:more" />}>
                <ListPopupRow label={s("key_copy_public")} />
                <ListPopupRow label={s("key_delete")} />
              </OverPage>
            </View>
            <View name="keys-row-actions-no-public" label="A key with no public key: Copy not available">
              <OverPage kind="list" title="work" page={<KeysPage pressed="work:more" />}>
                <ListPopupRow label={s("key_copy_public")} disabled />
                <ListPopupRow label={s("key_delete")} />
              </OverPage>
            </View>
            <View name="keys-row-actions-deleting" label="A key being deleted">
              <OverPage kind="list" title="old-laptop" page={<KeysPage pressed="old-laptop:more" />}>
                <ListPopupRow label={s("key_copy_public")} disabled />
                <ListPopupRow label={s("key_finish_delete")} />
              </OverPage>
            </View>
            <View name="keys-many-hosts" label="A key on many hosts: the count, then the aliases, cut at the end"><Phone><KeysPage keys={MANY} /></Phone></View>
            <View name="keys-created" label="Created"><Phone><KeysPage bands={<Band tone="success" text={s("key_created_band", "laptop-2026")} closable />} keys={[{ name: "laptop-2026", used: [] }, ...KEYS]} /></Phone></View>
            <View name="keys-imported" label="Imported, locked"><Phone><KeysPage bands={<Band tone="success" text={s("key_imported_band", "yubi-backup")} closable />} /></Phone></View>
            <View name="keys-kept" label="Same name: the key already there kept"><Phone><KeysPage bands={<Band tone="info" text={s("key_kept_band", "id_ed25519")} closable />} /></Phone></View>
            <View name="keys-blocked-used" label="Blocked: the name is still on hosts">
              <Phone><KeysPage bands={<Band tone="warning" text={s("key_blocked_used_band", "retired", 2)} actions={<FrameButton label={s("key_remove_from_hosts")} />} closable />} /></Phone>
            </View>
            <View name="keys-blocked-deleting" label="Blocked: the name is being deleted">
              <Phone><KeysPage bands={<Band tone="warning" text={s("key_blocked_deleting_band", "old-laptop")} actions={<FrameButton label={s("key_finish_delete")} />} closable />} /></Phone>
            </View>
            <View name="keys-import-failed" label="Import failed: the key kind's words">
              <Phone><KeysPage bands={<Band tone="error" title={s("save_failed")} text={s("fail_import_unsupported")} detail={details("unsupported key type: ssh-dss")} closable />} /></Phone>
            </View>
            <View name="keys-picker-failed" label="The chosen file could not be read">
              <Phone><KeysPage bands={<Band tone="error" text={s("fail_picker")} closable />} /></Phone>
            </View>
            <View name="keys-copied" label="Copied"><Phone><KeysPage bands={<Band tone="success" text={s("key_copied_band")} closable />} /></Phone></View>
            <View name="keys-delete-used" label="Delete: the hosts that use it">
              <OverPage title={s("delete_key_title")} page={<KeysPage />} actions={<ConfirmActions ok={s("delete_key_ok")} />}>
                <ConfirmBody text={s("delete_key_body_used", "id_ed25519")} list={USERS.slice(0, 2)} />
              </OverPage>
            </View>
            <View name="keys-delete-many" label="Delete: many hosts, five listed">
              <OverPage title={s("delete_key_title")} page={<KeysPage keys={MANY} />} actions={<ConfirmActions ok={s("delete_key_ok")} />}>
                <ConfirmBody text={s("delete_key_body_used", "id_ed25519")} list={USERS.slice(0, 5)} more={USERS.length - 5} />
              </OverPage>
            </View>
            <View name="keys-delete-unused" label="Delete: no host uses it">
              <OverPage title={s("delete_key_title")} page={<KeysPage />} actions={<ConfirmActions ok={s("delete_key_ok")} />}>
                <ConfirmBody text={s("delete_key_body_unused", "yubi-backup")} />
              </OverPage>
            </View>
            <View name="keys-deleted" label="Deleted, no sync failed: the row gone, a success band"><Phone><KeysPage keys={KEYS.filter((k) => k.name !== "old-laptop")} bands={<Band tone="success" text={s("key_deleted_band", "old-laptop")} closable />} /></Phone></View>
            <View name="keys-deleting" label="Deleting: the row's mark alone while the delete runs, no steps"><Phone><KeysPage /></Phone></View>
            <View name="keys-delete-stopped" label="Stopped at the public key file, after the stored key was deleted: the key's row is gone, Try again does what is left">
              <Phone><Deleting at={2} failed bands={<Band tone="error" title={s("key_delete_stopped_band", "old-laptop", s("delete_step_public"))} text={s("fail_io")}
                detail={details("remove ssh/old-laptop.pub: Read-only file system (os error 30)")} actions={<FrameButton label={s("btn_try_again")} />} />} /></Phone>
            </View>
            <View name="keys-delete-unchanged" label="Stopped before anything changed">
              <Phone><KeysPage bands={<Band tone="error" title={s("key_delete_unchanged_band")} text={s("fail_profile_bad_file")} actions={<FrameButton label={s("btn_try_again")} />} closable />} /></Phone>
            </View>
            <View name="keys-delete-no-file" label="Nothing was left to delete (the key went another way while the confirmation was open): not an error, no band, the list read again without the row">
              <Phone><KeysPage keys={KEYS.filter((k) => k.name !== "old-laptop")} /></Phone>
            </View>
            <View name="keys-delete-busy" label="Delete while the same name is already being deleted: this call did nothing">
              <Phone><KeysPage bands={<Band tone="info" text={s("key_blocked_deleting_band", "old-laptop")} closable />} /></Phone>
            </View>
            <View name="keys-delete-sync-failed" label="Deleted, a step's sync failed: the warning band alone, no success band">
              <Phone><KeysPage keys={KEYS.slice(0, 3)} bands={<Band tone="warning" text={s("save_sync_failed")} detail={details("fsync profiles.toml: I/O error (os error 5)")} closable />} /></Phone>
            </View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Place", "A page of its own, from the Remote page's More. Keys are shared by every host, so they sit under Remote, not under one host. A host page's Add key opens it too when no key is saved; Back then returns to that host page"],
              ["Title row", `Back, ${s("keys_title")}, + (${s("keys_add")}), which opens ${s("keys_create")} and ${s("keys_import")}`],
              ["Key row", `Lock glyph, the name in mono, then the hosts that use it by alias (one host: its alias; more: the count, then the aliases), or ${s("key_unused")}, and ${s("key_locked")} for a key locked with a passphrase. The line is cut at its end; the Delete confirmation lists the hosts, five at most, then how many more. Marks: ${s("key_no_public")}, ${s("key_deleting")}. The More button at the end opens the key's actions`],
              ["Full end", "Measured in this order: the More button takes its 48 dp first and never shrinks; the marks take the rest of the end, which is at most half the row; the name and detail take the other half. Marks that do not fit are cut at the end of their words, each keeping its box and glyph, two marks sharing the room; they do not move to another line. The name is never cut to nothing. The row menu says the same: Copy not available for no public key, Finish deleting for a key being deleted"],
              ["Key actions", `${s("key_copy_public")}, not available for a key with no public key. ${s("key_delete")}; for a key being deleted, ${s("key_finish_delete")} in its place`],
              ["Create", "An input popup for the name, and nothing else: no comment is asked. The comment of the public key line is the key's name, so the line pasted on a server says which key it is. A name against the rule keeps Create not available and says the rule under the field"],
              ["Import", `The system file picker, then an input popup for the name (${s("import_key_title")}, ${s("import_key_ok")}). The field opens with the picked file's name without its last extension, selected; when that is not a name the rule takes, the field opens empty. The rule and its reason are Create's. Then the same results as Create`],
              ["Results", "Bands: created or imported, the same name kept, blocked with the way to clear it, the key kind's failure. Copied is a band too: no toast"],
              ["Delete", "A confirmation with the hosts that use the key, five at most, then how many more. While it runs, the key's row says Deleting and nothing else: the steps are not shown one by one. The four steps show under the list only for a delete left unfinished (the references removed, then a later step failed), drawn from the result: the ones done, the one that failed, the ones left. A delete whose first step fails before anything is written shows no steps"],
              ["Deleted", "When no sync failed and at least one step changed something: the row leaves the list and a success band says which key, closable. The other two cases of a finished delete are in Delete results below"],
              ["Delete results", `Deleting gives one of four results. Deleted: the three steps ended, and each says whether it changed nothing, changed something, or changed something with a failed sync. Three cases, read in this order. A sync failed at any step: the warning band, and no success band. No sync failed and at least one step changed something: the success band. No step had anything to do (no reference, no stored key, no public key file): not an error, and nothing is said. In all three the list is read again and the name has no row; when the stored key step changed nothing and only the references or the public key file did, the name had no row to begin with, and the band is all that shows. Unfinished: the references are removed and a later step failed, the Delete stopped row below. Nothing changed: the references could not be removed and everything is as it was, an error band with ${s("key_delete_unchanged_band")} and why. Busy: the same name is already being deleted, so this call did nothing: an info band, ${s("key_blocked_deleting_band", "the name")}, and the row keeps its ${s("key_deleting")} mark`],
              ["Delete stopped", "A delete left unfinished: the references are removed and a later step failed. An error band naming the step and why, with no close, and the steps under the list. Try again reads what is left and does only that. The list holds the stored keys, so a stop at the step that deletes the stored key leaves the key's row with its Deleting mark, and a stop at the public key file comes after the stored key is gone: no row, only the band and the steps. A first step that fails before anything is written is the other result, Nothing changed, not this one: an error band that says nothing changed, closable, with Try again, and no steps. How long an unfinished delete shows: the Deleting mark and Finish deleting live while the delete runs and, after it stopped, for as long as this Keys page stays open; its error band has no close, so it stays until Try again ends or the page is left. A page opened again, or the app started again, does not bring the mark back: a stored key that is still there is a plain row with Delete key, which reads what is left and does only that, as Finish deleting would. In the host page's Add key list a key is not available as being deleted only while the delete runs"],
            ]} />
          <Prose k="remoteKeysNote" />
        </Spec>
      </div>
    </Section>
  );
}
