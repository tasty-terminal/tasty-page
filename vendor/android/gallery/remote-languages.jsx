// The remote screens' length-sensitive spots in each language the app ships: en, ja, ko, zh-Hans. The ja, ko and zh-Hans
// words are the length samples (../strings/length-samples.js), not reviewed translations; they show that the frames hold
// the longest words without cutting a button, a mark or a title. The page prose stays English, as the README says.
import React from "react";
import { Cluster, Section, Spec, Stage } from "../../gallery/parts/specimen.jsx";
import { Band, FrameButton, Replace } from "../parts/feedback.jsx";
import { Form, FormBar, FormField } from "../parts/form.jsx";
import { GroupHeading, ListRow, RowValue } from "../parts/list-row.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { PopupButton } from "../parts/input-popup.jsx";
import { ProgressRow } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { sIn } from "../strings/remote.js";
import { SAMPLES } from "../strings/length-samples.js";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { Screen, TALL } from "./popup-menu.jsx";
import { PORTRAIT } from "./tab-bar.jsx";
import { HOSTS, LONG_STDERR, OverPage, Phone, column } from "./remote-kit.jsx";
import { HostRow, TastyMenuWithRemote } from "./remote-page.jsx";

export const LANGS = [["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["zh-Hans", "Simplified Chinese"]];
const tr = (lang) => (key, ...args) => sIn(SAMPLES, lang, key, ...args);

// Remote page, host page rows, the bands and the form, one frame per language.
function Pages({ lang }) {
  const t = tr(lang);
  return (
    <>
      <Phone lang={lang}>
        <PageFrame title={t("remote_title")} actions={<TitleButton icon="plus" label={t("remote_add_host")} />} more>
          <GroupHeading label={t("remote_hosts_heading")} />
          {HOSTS.map((h) => <HostRow key={h.alias} h={h} t={t} />)}
          <GroupHeading label={t("host_open_heading")} rule />
          <ListRow icon="folder" name={t("host_open_explorer")} detail={t("host_open_explorer_sub")} chevron />
          <ListRow icon="settings" name={t("host_check_settings")} detail={t("host_check_settings_sub")} chevron />
          <ListRow icon="terminal" name={t("host_shell")} detail={t("host_shell_auto_sub")} end={<RowValue mono>auto</RowValue>} />
          <ListRow icon="plus" name={t("host_add_key")} disabled reason={t("host_add_key_limit")} />
          <ProgressRow label={t("conn_queued_title")} cancel={<FrameButton label={t("btn_cancel")} />} />
          <Band tone="info" text={t("conn_queued_body", t("conn_owner_explorer"), "nas")} actions={<FrameButton label={t("btn_cancel_other")} />} />
          <Band tone="error" title={t("conn_local_denied")} text={t("conn_local_denied_body")} actions={<FrameButton label={t("btn_ask_permission")} />} />
          <Band tone="warning" title={t("problem_alias_short")} text={t("problem_alias_long")} actions={<FrameButton label={t("btn_edit_config")} />} />
          <div style={{ padding: "var(--tasty-space-sm) var(--tasty-android-popup-padding-x)" }}>
            <RemoteText label={t("text_from_remote")} lines={LONG_STDERR} showAll={t("text_show_all", LONG_STDERR.length)} showLess={t("text_show_less")} />
          </div>
        </PageFrame>
      </Phone>
      <Phone lang={lang}>
        <PageFrame title={t("remote_title")} actions={<TitleButton icon="plus" label={t("remote_add_host")} />} more>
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
        actions={<><PopupButton label={t("btn_cancel")} /><PopupButton label={t("delete_key_ok")} primary /></>}>
        <span style={{ fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)" }}>{t("delete_key_body_unused", "yubi-backup")}</span>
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
              <Cluster key={lang} label={name}><div lang={lang}><Screen width={PORTRAIT} height={TALL} held="logo" title="Tasty"><TastyMenuWithRemote t={tr(lang)} /></Screen></div></Cluster>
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
              ["Row name and detail", "One line each, cut at the end; a path is cut at its start. Marks and end values keep their whole word"],
              ["Band words", "Wrap. Buttons keep their whole word, sit right-aligned and wrap to a new line"],
              ["Replace buttons", "Full width, stacked, words wrap inside the button"],
              ["Field reason", "Wraps under the field"],
              ["Confirmation buttons", "The input popup's row, unchanged"],
              ["Samples", "ja, ko and zh-Hans drafts written by Codex from the English with the desktop catalog's terms and the zh-Hans glossary. Not reviewed translations"],
            ]} />
          <Prose k="remoteLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
