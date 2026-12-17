// The remote screens' length-sensitive spots in each language the app ships: en, ja, ko, zh-Hans. The ja, ko and zh-Hans
// words are the length samples (../strings/length-samples.js), not reviewed translations; they show that the frames hold
// the longest words without cutting a button, a mark or a title. The page prose stays English, as the README says.
import React from "react";
import { Cluster, Section, Spec, Stage } from "../../gallery/parts/specimen.jsx";
import { Band, FrameButton, Reason, Replace } from "../parts/feedback.jsx";
import { PopupField } from "../parts/input-popup.jsx";
import { Form, FormBar, FormField } from "../parts/form.jsx";
import { Editor } from "../parts/editor.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { GroupHeading, ListRow, RowCheck, RowValue } from "../parts/list-row.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { ProgressBlock, ProgressRow } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { sIn } from "../strings/remote.js";
import { stIn } from "../strings/settings.js";
import { SAMPLES } from "../strings/length-samples.js";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { Screen, TALL } from "./popup-menu.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { AddResultRow, ConfirmActions, ConfirmBody, FontScale, HOSTS, LONG_STDERR, OverPage, Phone, column } from "./remote-kit.jsx";
import { FULL_END_KEYS, KeysPage, LARGE_TYPE, NARROW } from "./remote-keys.jsx";
import { HostRow, TastyMenuWithRemote } from "./remote-page.jsx";

export const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];
const tr = (lang) => (key, ...args) => sIn(SAMPLES, lang, key, ...args);
const trSettings = (lang) => (key, ...args) => stIn(SAMPLES, lang, key, ...args);

const LONG_ALIAS = "lab-gateway.internal.example.com";
// The owner words that take the most room in a language: a wide (CJK) character counts as two.
const OWNERS = ["conn_owner_check", "conn_owner_explorer", "conn_owner_git", "conn_owner_viewer"];
const room = (w) => [...w].reduce((n, c) => n + (c.codePointAt(0) >= 0x2e80 ? 2 : 1), 0);
const longestOwner = (t) => OWNERS.map((k) => t(k)).reduce((a, b) => (room(b) > room(a) ? b : a));
const USERS = ["build-box", "nas", "win-dev", LONG_ALIAS, "staging"];

// Remote page, host page rows, the bands and the form, the title row with a second line, text quoted from SSH config, the queue with a long alias in
// a row and in place of the content with its two cancels, the add result bar with two buttons, the config page, the
// list popups, and the confirmations (key and host delete, leaving with changes), one set per language.
function Pages({ lang }) {
  const t = tr(lang);
  return (
    <>
      <Phone lang={lang}>
        <PageFrame title={t("remote_title")} actions={<TitleButton icon="plus" label={t("remote_add_host")} />} more>
          <GroupHeading label={t("remote_hosts_heading")} />
          {/* win-dev with an open session too, so one row has the shell, both counts and a problem mark. */}
          {HOSTS.map((h) => <HostRow key={h.alias} h={h.alias === "win-dev" ? { ...h, open: 1 } : h} t={t} />)}
          <GroupHeading label={t("host_open_heading")} rule />
          <ListRow icon="terminal" name={t("host_open_terminal")} detail={t("host_open_terminal_sub")} chevron />
          <ListRow icon="remote" name={t("host_open_workspaces")} detail={t("host_open_workspaces_sub")} chevron />
          <ListRow icon="folder" name={t("host_open_explorer")} detail={t("host_open_explorer_sub")} chevron />
          <ListRow icon="settings" name={t("host_check_settings")} detail={t("host_check_settings_sub")} chevron />
          <ListRow icon="terminal" name={t("host_shell")} detail={t("host_shell_auto_sub")} end={<RowValue mono>auto</RowValue>} />
          <ListRow icon="plus" name={t("host_add_key")} disabled reason={t("host_add_key_limit")} />
          <ListRow icon="plus" name={t("host_add_key")} detail={t("host_add_key_no_stored")} chevron />
          <ListRow icon="plus" name={t("host_add_key")} disabled reason={t("host_add_key_unreadable")} />
          <ListRow icon="plus" name={t("host_add_key")} disabled reason={t("host_add_key_none_left")} />
          <ProgressRow label={t("conn_queued_title")} cancel={<FrameButton label={t("btn_cancel")} />} />
          <Band tone="info" text={t("conn_queued_body", t("conn_owner_explorer"), "nas")} actions={<FrameButton label={t("btn_cancel_other")} />} />
          <Band tone="error" title={t("conn_local_denied")} text={t("conn_local_denied_body")} actions={<FrameButton label={t("btn_ask_permission")} />} />
          <Band tone="error" title={t("conn_host_key_rejected")} text={t("conn_host_key_rejected_body", t("conn_host_key_reason_revoked_list"))}
            detail={<RemoteText label={t("text_details")} lines={["/data/ssh/revoked_keys"]} />} actions={<FrameButton label={t("btn_try_again")} />} />
          <Band tone="warning" title={t("problem_alias_short")} text={t("problem_alias_long")} actions={<FrameButton label={t("btn_edit_config")} />} />
          <div style={{ padding: "var(--tasty-space-sm) var(--tasty-android-popup-padding-x)" }}>
            <RemoteText label={t("text_from_remote")} lines={LONG_STDERR} showAll={(n) => t("text_show_all", n)} showLess={t("text_show_less")} />
          </div>
        </PageFrame>
      </Phone>
      <Phone lang={lang}>
        <PageFrame title={t("remote_title")} actions={<TitleButton icon="plus" label={t("remote_add_host")} />} more>
          <Band tone="warning" title={t("remote_profiles_reset_title")} text={t("remote_profiles_reset_body")} closable />
          <Replace tone="empty" glyph="remote" title={t("remote_hosts_empty_title")} body={t("remote_hosts_empty_body")}
            actions={<><FrameButton block primary label={t("remote_add_host")} /><FrameButton block label={t("remote_edit_config")} /></>} />
        </PageFrame>
      </Phone>
      <Phone lang={lang}>
        <PageFrame title={t("add_title")} bar={<FormBar><FrameButton primary label={t("add_ok")} disabled /></FormBar>}>
          <Form>
            <FormField label={t("add_alias")} value="-oProxyCommand" invalid reason={t("add_alias_not_destination")} />
            <FormField label={t("add_hostname")} placeholder={t("add_hostname_hint")} mono />
            <FormField label={t("add_user")} placeholder={t("add_user_hint")} mono />
            <FormField label={t("add_port")} value="0" mono invalid reason={t("add_port_range", 1, 65535)} />
          </Form>
        </PageFrame>
      </Phone>
      <OverPage lang={lang} title={t("delete_key_title")} page={<PageFrame title={t("keys_title")} />}
        actions={<ConfirmActions cancel={t("btn_cancel")} ok={t("delete_key_ok")} />}>
        <ConfirmBody text={t("delete_key_body_unused", "yubi-backup")} />
      </OverPage>
      <Phone lang={lang}>
        <PageFrame title={t("host_check_settings")} sub={LONG_ALIAS}>
          <ProgressRow label={t("conn_opening", LONG_ALIAS)} cancel={<FrameButton label={t("btn_cancel")} />} />
          <Band tone="info" text={t("conn_queued_body", t("conn_owner_check"), LONG_ALIAS)} actions={<FrameButton label={t("btn_cancel_other")} />} />
          <div style={{ padding: "var(--tasty-space-sm) var(--tasty-android-popup-padding-x)" }}>
            <RemoteText label={t("text_from_config")} lines={["/home/dev/.ssh/config, line 14: ProxyCommand ssh -W %h:%p jump.internal.example.com -o ServerAliveInterval=15"]} />
          </div>
        </PageFrame>
      </Phone>
      <Phone lang={lang}>
        <PageFrame title={t("host_check_settings")} sub={LONG_ALIAS}>
          <Band tone="info" title={t("inspect_stopped_band")} text={t("inspect_stopped_passphrase")} actions={<FrameButton label={t("btn_try_again")} />} />
          <Band tone="info" title={t("inspect_stopped_band")} text={t("inspect_stopped_changed")} actions={<FrameButton label={t("btn_try_again")} />} />
        </PageFrame>
      </Phone>
      <Phone lang={lang}>
        <PageFrame title={t("host_open_explorer")} sub={LONG_ALIAS}>
          <ProgressBlock title={t("conn_queued_title")} body={t("conn_queued_body", longestOwner(t), LONG_ALIAS)}
            actions={<><FrameButton block label={t("btn_cancel")} /><FrameButton block label={t("btn_cancel_other")} /></>} />
        </PageFrame>
      </Phone>
      <Phone lang={lang}>
        <PageFrame title={t("config_title")} bar={<FormBar><FrameButton label={t("btn_go_remote")} /><FrameButton primary label={t("btn_try_again")} /></FormBar>}>
          <GroupHeading label={t("config_hosts_heading")} />
          <AddResultRow alias="nas" t={t} />
          <AddResultRow alias={LONG_ALIAS} reason={t("fail_profile_invalid")} detail={`alias "${LONG_ALIAS}" is already used by another host`} t={t} />
        </PageFrame>
      </Phone>
      <Phone lang={lang}>
        <PageFrame title={t("host_open_explorer")} sub="~/work/tasty/crates/tasty-gallery/src/components/feedback" path>
          <ProgressRow label={t("conn_opening", LONG_ALIAS)} cancel={<FrameButton label={t("btn_cancel")} />} />
        </PageFrame>
      </Phone>
      <Phone lang={lang}>
        <PageFrame title={t("config_title")} actions={<TitleButton icon="check" label={t("config_save")} />}
          bar={<FormBar><FrameButton primary label={t("config_add_selected", 2)} /></FormBar>}>
          <Band tone="success" text={t("config_saved_band")} closable />
          <Editor lines={["Host nas", "    HostName 10.0.0.20"]} />
          <GroupHeading label={t("config_hosts_heading")} />
          <ListRow lead={<RowCheck disabled />} name="build-box" disabled reason={t("config_host_added_already")} />
          <ListRow lead={<RowCheck on />} name="nas" />
          <ListRow lead={<RowCheck on />} name="win-dev" />
          <ListRow lead={<RowCheck disabled />} name="staging db" disabled reason={t("config_host_bad_alias")} />
          <ListRow lead={<RowCheck disabled />} name="lab" disabled reason={t("config_host_same_alias")} />
        </PageFrame>
      </Phone>
      {/* The Keys page at 320 dp and font scale 1.3: a full row end. */}
      <Phone width={NARROW} lang={lang}><FontScale scale={LARGE_TYPE}><KeysPage keys={FULL_END_KEYS} t={t} /></FontScale></Phone>
      <OverPage lang={lang} kind="list" title={t("host_shell_popup_title")} page={<PageFrame title="build-box" more />}>
        {["auto", "posix", "powershell", "cmd"].map((v) => <ListPopupRow key={v} label={v} current={v === "posix"} />)}
      </OverPage>
      <OverPage lang={lang} kind="list" title={t("host_add_key_popup_title")} page={<PageFrame title="build-box" more />}>
        <ListPopupRow label="work" />
        <ListPopupRow label="yubi-backup" />
        <ListPopupRow label={t("host_key_deleting_row", "old-laptop")} disabled />
      </OverPage>
      <OverPage lang={lang} title={t("delete_key_title")} page={<PageFrame title={t("keys_title")} />}
        actions={<ConfirmActions cancel={t("btn_cancel")} ok={t("delete_key_ok")} />}>
        <ConfirmBody t={t} text={t("delete_key_body_used", "id_ed25519")} list={USERS} more={3} />
      </OverPage>
      <OverPage lang={lang} title={t("import_key_title")} page={<PageFrame title={t("keys_title")} />}
        actions={<ConfirmActions cancel={t("btn_cancel")} ok={t("import_key_ok")} okProps={{ disabled: true }} />}>
        <PopupField value="work key" caret="end" placeholder={t("create_key_hint")} />
        <Reason tone="error">{t("fail_key_name")}</Reason>
      </OverPage>
      <OverPage lang={lang} title={t("delete_host_title")} page={<PageFrame title={LONG_ALIAS} more />}
        actions={<ConfirmActions cancel={t("btn_cancel")} ok={t("delete_host_ok")} />}>
        <ConfirmBody text={t("delete_host_body", LONG_ALIAS)} />
      </OverPage>
      <OverPage lang={lang} title={t("discard_title")} page={<PageFrame title={t("config_title")} />}
        actions={<ConfirmActions cancel={t("discard_keep")} ok={t("discard_ok")} />}>
        <ConfirmBody text={t("discard_body")} />
      </OverPage>
    </>
  );
}

export function RemoteLanguagesSection() {
  return (
    <Section id="remote-languages" title="Remote words in each language">
      <div>
        <Spec id="remote-languages-menu" title="The Remote row" when={COPY.remoteLanguagesWhen}>
          <Stage eager variant="column" style={column}>
            {LANGS.map(([lang, name]) => (
              <Cluster key={lang} label={name}><div lang={lang}><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote t={tr(lang)} ts={trSettings(lang)} /></Screen></div></Cluster>
            ))}
          </Stage>
        </Spec>
        {LANGS.map(([lang, name]) => (
          <Spec key={lang} id={`remote-languages-${lang}`} title={name}>
            <Stage eager variant="column"><Cluster label={`${name}: pages, bands, form, confirmation`}><div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><Pages lang={lang} /></div></Cluster></Stage>
          </Spec>
        ))}
        <Spec id="remote-languages-rules" title="Long words">
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Title", "One line, cut at its end. The title buttons keep their place"],
              ["Row name and detail", "One line each, cut at the end; a path is cut at its start. Marks keep their whole word, except beside an end button"],
              ["Row end", "At most half the row. An end button keeps its 48 dp; marks beside it are cut at their end when the half is full (the Keys page at 320 dp and font scale 1.3). An end value is cut at its end"],
              ["Band words", "Wrap. Buttons keep their whole word, sit right-aligned and wrap to a new line"],
              ["Replace buttons", "Full width, stacked, words wrap inside the button"],
              ["Field reason", "Wraps under the field. The reason an alias was not added wraps under its row the same way"],
              ["Title's second line", "One line: an alias cut at its end, a path in mono cut at its start"],
              ["List popup rows", "The list popup's rows, unchanged: one line, cut at the end"],
              ["Progress row", "The label is one line, cut at its end; Cancel keeps its whole word"],
              ["Confirmation buttons", "The input popup's row, unchanged: Cancel and Delete for a key and for a host, Keep editing and Discard"],
              ["Two buttons in place of the content", "Full width, stacked, the screen's own Cancel first; words wrap inside the button"],
              ["Bottom bar", "Right-aligned, the confirming one last. Two buttons that do not fit on one line wrap; neither is cut"],
              ["Samples", "ja, ko and zh-Hans drafts written by Codex from the English with the desktop catalog's terms and the zh-Hans glossary. Not reviewed translations"],
            ]} />
          <Prose k="remoteLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
