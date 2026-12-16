// Remote parts: the shared parts the remote screens are built from (P1 to P6, P9, P10) and the confirmation popup. The
// parts are in ../parts/. Later remote screens use them as they are.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { EDITOR_TOKENS, Editor } from "../parts/editor.jsx";
import { Band, FEEDBACK_TOKENS, FrameButton, Reason, Replace } from "../parts/feedback.jsx";
import { FORM_TOKENS, Form, FormBar, FormField } from "../parts/form.jsx";
import { GroupHeading, LIST_ROW_TOKENS, ListRow, RowButton, RowCheck, RowValue } from "../parts/list-row.jsx";
import { MARK_TOKENS, MARK_TONES, Mark } from "../parts/mark.jsx";
import { PAGE_FRAME_TOKENS, PageFrame, TitleButton, TitleRow } from "../parts/page-frame.jsx";
import { PROGRESS_TOKENS, ProgressBar, ProgressBlock, ProgressRow } from "../parts/progress.jsx";
import { REMOTE_TEXT_TOKENS, RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable, TokenValue } from "./kit.jsx";
import { CONFIG, ConfirmActions, ConfirmBody, KeyboardPage, LONG_STDERR, OverPage, PHONE, Phone, STDERR, column, s } from "./remote-kit.jsx";

const strip = { width: `${PHONE}px`, flex: "none", display: "flex", flexDirection: "column", background: "var(--tasty-bg-app)", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" };
const Strip = ({ children }) => <div style={strip}>{children}</div>;

const tokenRows = (list) => list.map(([name, from, use]) => [name, from || "", <TokenValue name={name} />, use]);
const TOKEN_HEAD = ["Token", "Reads", "Value", "Sets"];

// One line the remote sent with no line break, long enough to wrap past the folded rows at phone width.
const LONG_LINE = "Permission denied (publickey). Offered: " + Array.from({ length: 12 }, (_, i) => `ED25519 SHA256:hY5jw2R8mVq0bJt7Lk3sFq1nZ0aX9cWp4eUy6iO2d${i}`).join(", ");

export function RemotePartsSection() {
  return (
    <Section id="remote-parts" title="Remote parts">
      <div>
        <Spec id="remote-page-frame" title="Page frame" when={COPY.remotePageFrameWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Title only"><Strip><TitleRow title={s("remote_title")} /></Strip></Cluster>
            <Cluster label="Title, alias line, two actions"><Strip><TitleRow title={s("inspect_title")} sub="build-box" actions={<TitleButton icon="refresh" label="Reload" />} more /></Strip></Cluster>
            <Cluster label="Path line, cut at its start"><Strip><TitleRow title="Explorer" sub="/home/dev/projects/website/src/components/navigation/header" path actions={<TitleButton icon="refresh" label="Reload" />} more /></Strip></Cluster>
            <Cluster label="Long title, cut at its end"><Strip><TitleRow title="lab-gateway.internal.example.com" more /></Strip></Cluster>
            <Cluster label="Loading: the bar on the title row's edge"><Strip><TitleRow title={s("config_title")} actions={<TitleButton icon="check" label={s("config_save")} disabled />} busy={<ProgressBar />} /></Strip></Cluster>
            <Cluster label="The first page of a page popup: Close in the back button's place"><Strip><TitleRow close title="build-box" sub="/home/dev/work/tasty" path actions={<TitleButton icon="refresh" label={s("git_reload")} />} /></Strip></Cluster>
            <Cluster label="Back pressed, Save not available"><Strip><TitleRow title={s("config_title")} pressed="back" actions={<TitleButton icon="check" label={s("config_save")} disabled />} /></Strip></Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(PAGE_FRAME_TOKENS)} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Back", "Every page under Remote has a back button at the start of the title row. It does what the system back does: one step back, and from Remote back to the workspace"],
              ["Close", "Only on the first page of a page popup, which is Git: the close glyph in the back button's place, since no page comes before it. It does what the system back does there, and closes the popup. A page opened inside the popup has the back button"],
              ["Page popup", "A page frame in a panel over a scrim: the window's free area less android-popup-margin on every side, at every size, with border-frame, radius and shadow-modal. It does not fit itself to its content"],
              ["Surface", "Explorer and the viewers are not pages: their head is the same row with no button at its start, on bg-sidebar. The Remote surfaces section draws it"],
              ["Title", "One line, cut at its end. The page's name, or the host's alias on a host page"],
              ["Second line", "Optional, caption size, text-secondary. An alias is cut at its end; a path is drawn in the mono face and cut at its start, so its last folder stays in view"],
              ["Actions", "At most two glyph buttons, then More. A page with three or more actions keeps the most used one or two and puts the rest in the More list popup. Words never stand in the title row, so a longer language never pushes the title out"],
              ["Not available", "An action that cannot run now stays in place in text-disabled"],
              ["Loading", "A ProgressBar on the bottom edge of the title row"],
            ]} />
          <Prose k="remotePageFrameNote" />
        </Spec>

        <Spec id="remote-list-row" title="List rows" when={COPY.remoteListRowWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Rows in groups">
              <Strip>
                <GroupHeading label={s("remote_hosts_heading")} />
                <ListRow icon="remote" name="build-box" detail={`posix · ${s("remote_host_sessions", 1)}`} chevron />
                <ListRow icon="remote" name="nas" detail={s("remote_host_no_sessions")} chevron pressed />
                <ListRow icon="remote" name="lab-gateway.internal.example.com" detail={s("remote_host_no_sessions")} end={<Mark tone="warning">{s("remote_host_problem", 2)}</Mark>} chevron />
                <GroupHeading label={s("host_profile_heading")} rule />
                <ListRow icon="terminal" name={s("host_shell")} detail={s("host_shell_auto_sub")} end={<RowValue mono>auto</RowValue>} />
                <ListRow icon="lock" name="id_ed25519" nameMono end={<RowButton icon="close" label={s("host_remove_key", "id_ed25519")} />} />
                <ListRow icon="plus" name={s("host_add_key")} disabled reason={s("host_add_key_limit")} />
                <ListRow lead={<RowCheck on />} name="nas" />
                <ListRow lead={<RowCheck />} name="win-dev" />
                <ListRow lead={<RowCheck disabled />} name="build-box" disabled reason={s("config_host_added_already")} />
                <ListRow icon="file" name="/home/dev/.ssh/config.d/work-hosts.conf" namePath detail={s("inspect_file_read")} />
              </Strip>
            </Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(LIST_ROW_TOKENS)} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]}
            rows={[
              ["Row", "bg-app", "name text-primary, detail text-muted, glyph and chevron text-secondary"],
              ["Row pressed", "overlay-active over bg-app", "name text-primary, detail text-muted-raised"],
              ["Row not available", "bg-app", "name and glyph text-disabled, reason text-muted"],
              ["Group heading", "bg-app", "text-secondary, caption, semibold; menu-separator rule above every group but the first"],
              ["Value at the end", "", "text-secondary, body size"],
              ["End button", "overlay-active when pressed", "icon-button-fg"],
              ["Check box off", "", "border-control edge"],
              ["Check box on", "accent-primary", "check in text-on-accent"],
            ]} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Height", "One row unit, with one line or two. A two-line row is the same unit: the 14 sp name and the 11 sp detail fit in it"],
              ["Long text", "A name or detail is cut at its end; a path at its start. Marks and a value at the end never shrink, so the name gives way"],
              ["Not available", "Stays in place. The detail line says why, in text-muted, so the reason stays readable"],
              ["Opens a page", "A chevron at the end"],
              ["Picks items", "A check box leads the row; the row is the target"],
            ]} />
          <Prose k="remoteListRowNote" />
        </Spec>

        <Spec id="remote-marks" title="Marks" when={COPY.remoteMarksWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Tones at rest">
              <Strip>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-lg)" }}>
                  <Mark>posix</Mark><Mark>powershell</Mark><Mark>{s("key_deleting")}</Mark><Mark tone="info">{s("remote_session_retryable")}</Mark>
                  <Mark tone="success">{s("config_add_done")}</Mark><Mark tone="warning">{s("problem_missing_key_short")}</Mark><Mark tone="danger">{s("config_add_failed")}</Mark>
                  <Mark tone="warning">{s("remote_host_problem", 3)}</Mark><Mark>{s("key_no_public")}</Mark>
                </div>
              </Strip>
            </Cluster>
            <Cluster label="On a pressed row">
              <Strip>
                <ListRow icon="remote" name="win-dev" detail={`powershell · ${s("remote_host_closed", 2)}`} pressed end={<><Mark pressed tone="warning">{s("problem_missing_key_short")}</Mark></>} chevron />
                <ListRow icon="lock" name="old-laptop" nameMono detail={s("delete_step_key")} pressed end={<Mark pressed>{s("key_deleting")}</Mark>} chevron />
              </Strip>
            </Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(MARK_TOKENS)} />
          <SpecTable head={["Tone", "Ink", "Ink on a pressed row", "Glyph", "Glyph on a pressed row", "Glyph name"]} mono={[1, 2, 3, 4, 5]}
            rows={Object.entries(MARK_TONES).map(([tone, row]) => [tone, ...row.map((x) => x || "none")])} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Word", "Always present. The hue and the glyph repeat it, never replace it"],
              ["Size", "The word's own width; never cut. Several marks sit in a row with space-xs between"],
              ["Shell values", "auto, posix, powershell and cmd are values, shown as they are in every language"],
              ["Not a target", "A mark is read. The row it sits in is the target"],
            ]} />
          <Prose k="remoteMarksNote" />
        </Spec>

        <Spec id="remote-feedback" title="Feedback frame" when={COPY.remoteFeedbackWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Replace: an empty list">
              <Phone height={420}><PageFrame title={s("remote_title")} actions={<TitleButton icon="plus" label={s("remote_add_host")} />} more>
                <Replace tone="empty" glyph="remote" title={s("remote_hosts_empty_title")} body={s("remote_hosts_empty_body")}
                  actions={<><FrameButton block primary label={s("remote_add_host")} /><FrameButton block label={s("remote_edit_config")} /></>} />
              </PageFrame></Phone>
            </Cluster>
            <Cluster label="Replace: a failure with text sent by the remote">
              <Phone height={420}><PageFrame title="Explorer" sub="/home/dev" path>
                <Replace tone="error" title={s("file_ended")} body={s("file_ended_body", "255")}
                  detail={<RemoteText label={s("text_from_remote")} lines={STDERR} />} actions={<FrameButton block primary label={s("btn_reconnect")} />} />
              </PageFrame></Phone>
            </Cluster>
            <Cluster label="Bands over content">
              <Strip>
                <Band tone="success" text={s("save_done")} closable />
                <Band tone="info" text={s("host_renamed_band", "build-old")} actions={<FrameButton label={s("btn_edit_config")} />} />
                <Band tone="warning" text={s("conn_maybe_lost_band")} />
                <Band tone="warning" text={s("save_sync_failed")} closable detail={<RemoteText label={s("text_details")} lines={["fsync failed: I/O error (os error 5)"]} />} />
                <Band tone="error" text={s("config_conflict_band")} actions={<FrameButton label={s("btn_reload")} />} />
                <ListRow icon="folder" name="src" chevron />
              </Strip>
            </Cluster>
            <Cluster label="Reasons in a row and under a field">
              <Strip>
                <ListRow icon="plus" name={s("host_add_key")} disabled reason={s("host_add_key_limit")} />
                <Form><FormField label={s("add_alias")} value="my host" invalid reason={s("add_alias_rules")} /></Form>
                <div style={{ padding: "0 var(--tasty-space-lg) var(--tasty-space-lg)" }}><Reason tone="warning">{s("problem_keys_short")}</Reason></div>
              </Strip>
            </Cluster>
          </Stage>
          <Views>
            <View name="feedback-replace-two" label="Replace with two buttons: the main one first">
              <Phone height={460}><PageFrame title={s("remote_title")} actions={<TitleButton icon="plus" label={s("remote_add_host")} />} more>
                <Replace tone="empty" glyph="remote" title={s("remote_hosts_empty_title")} body={s("remote_hosts_empty_body")}
                  actions={<><FrameButton block primary label={s("remote_add_host")} /><FrameButton block label={s("remote_edit_config")} /></>} />
              </PageFrame></Phone>
            </View>
            <View name="feedback-button-states" label="Buttons: pressed, keyboard focus, not available">
              <Strip>
                <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-lg)" }}>
                  <FrameButton block primary pressed label={s("btn_try_again")} />
                  <FrameButton block focused label={s("btn_cancel")} />
                  <FrameButton block primary disabled label={s("btn_reconnect")} />
                </div>
              </Strip>
            </View>
            <View name="feedback-band-closed-pressed" label="Band close pressed"><Strip><Band tone="success" text={s("key_copied_band")} closable closePressed /></Strip></View>
          </Views>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(FEEDBACK_TOKENS)} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]}
            rows={[
              ["Replace", "bg-app", "title text-primary semibold, body text-secondary"],
              ["Replace glyph", "", "error accent-danger, warning accent-warning-glyph, info accent-info-raised; an empty list's kind glyph text-secondary"],
              ["Band", "bg-sidebar, separator rule below", "words text-primary"],
              ["Band edge and glyph", "tint-edge-width edge", "success accent-success-raised, info accent-info-raised, warning accent-warning-glyph, error accent-danger"],
              ["Main button", "button-primary-bg", "button-primary-fg"],
              ["Other button", "border-default edge", "text-primary"],
              ["Button not available", "state-disabled-fill, state-disabled-border", "state-disabled-fg"],
              ["Reason, muted", "", "text-muted"],
              ["Reason, refused field", "", "accent-danger-raised, glyph accent-danger"],
              ["Reason, warning", "", "accent-warning-raised, glyph accent-warning-glyph"],
            ]} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Which form", "Replace when the content cannot be shown. Band when the content stays. Reason inside a row or under a field"],
              ["Tone", "info, success, warning, error. The words say it; the glyph and hue repeat it"],
              ["Buttons", "None, one or two. Replace: stacked, full block width, the main one first and filled. Band: under the words, right-aligned, the main one last, wrapping to a new line when they do not fit. A button word is never cut"],
              ["Closing a band", "A band for a past result (saved, copied, renamed, a sync that failed) has a close button. A band for a condition that still holds has none and goes when the condition goes. The band over a document whose connection is gone has one, as the document reads on without it. Closing changes nothing else"],
              ["Several bands", "Stack in the order they came, newest at the bottom, above the content"],
              ["Short feedback", "Saved, copied and the like are a success band, not a toast: the app has no toast, and a band stays until it is closed or the page is left"],
              ["Text sent by others", "Under the words, as a RemoteText"],
            ]} />
          <SpecTable head={["Button kind", "Words", "Used for"]}
            rows={[
              [s("btn_try_again"), "btn_try_again", "A failed attempt that can run again as it was"],
              [s("btn_reconnect"), "btn_reconnect", "A connection that closed or was lost; not available while there is no network"],
              [s("btn_cancel"), "btn_cancel", "The attempt on this screen, while it opens or waits"],
              [s("btn_cancel_other"), "btn_cancel_other", "The attempt in front, while this one waits"],
              [s("btn_ask_permission"), "btn_ask_permission", "Local network permission that Android can still ask for"],
              [s("btn_open_settings"), "btn_open_settings", "Local network permission that Android will not ask for again"],
              [s("btn_set_shell"), "btn_set_shell", "A screen that needs the host's shell when it is not known; opens the host's shell list"],
              [s("btn_edit_config"), "btn_edit_config", "A problem SSH config can fix: a user name, a config error, an alias"],
              [s("btn_go_remote"), "btn_go_remote", "A host deleted while a screen had it open"],
              [s("btn_reload"), "btn_reload", "SSH config changed after the page read it"],
            ]} />
          <Prose k="remoteFeedbackNote" />
        </Spec>

        <Spec id="remote-text" title="Text sent by others" when={COPY.remoteTextWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Short"><Strip><div style={{ padding: "var(--tasty-space-lg)" }}><RemoteText label={s("text_from_remote")} lines={STDERR} /></div></Strip></Cluster>
            <Cluster label="Long: folded after eight lines"><Strip><div style={{ padding: "var(--tasty-space-lg)" }}><RemoteText label={s("text_from_remote")} lines={LONG_STDERR} showLess={s("text_show_less")} /></div></Strip></Cluster>
            <Cluster label="One long line, wrapped past eight rows: folded too">
              <Strip><div style={{ padding: "var(--tasty-space-lg)" }}><RemoteText label={s("text_from_remote")} lines={[LONG_LINE]} /></div></Strip>
            </Cluster>
            <Cluster label="Long: Show all opened"><Strip><div style={{ padding: "var(--tasty-space-lg)" }}><RemoteText label={s("text_from_remote")} lines={LONG_STDERR} open showLess={s("text_show_less")} /></div></Strip></Cluster>
            <Cluster label="From SSH config, and Details"><Strip><div style={{ padding: "var(--tasty-space-lg)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
              <RemoteText label={s("text_from_config")} lines={["/data/ssh/config line 14: Bad configuration option: identitesonly"]} />
              <RemoteText label={s("text_details")} lines={["profiles.toml: expected a table at line 3, column 1"]} />
            </div></Strip></Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(REMOTE_TEXT_TOKENS)} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]}
            rows={[
              ["Label", "the ground it sits on", "text-secondary, caption, semibold"],
              ["Text", "bg-sidebar, border-default edge", "text-secondary, mono, caption"],
              ["Show all row", "overlay-active when pressed", "text-primary"],
            ]} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Labels", `${s("text_from_remote")}: what the remote sent. ${s("text_from_config")}: what was read from a config file. ${s("text_details")}: the reason text that comes with a failure inside the app`],
              ["Wrapping", "Long lines wrap; nothing scrolls sideways and no part of a line is hidden. The specimen breaks a line at any character. The app breaks where the system's text layout does: at a word boundary first, and inside a word longer than the row. It adds no character to make a break, so what is copied is what was sent"],
              ["Length", "Eight lines show, or two in a band over a document. More lines fold behind Show all, which opens the whole text in place; the block itself never scrolls"],
              ["Selecting", "The text can be selected and copied with the system's long press"],
              ["Keeping", "Only while the screen is open"],
            ]} />
          <Prose k="remoteTextNote" />
        </Spec>

        <Spec id="remote-form" title="Form" when={COPY.remoteFormWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Fields, one focused, one refused">
              <Phone height={520}><PageFrame title={s("add_title")} bar={<FormBar><FrameButton primary label={s("add_ok")} disabled /></FormBar>}>
                <Form>
                  <FormField label={s("add_alias")} value="my host" invalid reason={s("add_alias_rules")} />
                  <FormField label={s("add_hostname")} value="build.example.com" mono focused caret />
                  <FormField label={s("add_user")} placeholder={s("add_user_hint")} />
                  <FormField label={s("add_port")} value="70000" invalid reason={s("add_port_range", 1, 65535)} mono />
                </Form>
              </PageFrame></Phone>
            </Cluster>
            <Cluster label="Keyboard open: every field, the bar on the keyboard">
              <KeyboardPage title={s("add_title")} bar={<FormBar><FrameButton primary label={s("add_ok")} /></FormBar>}
                form={<Form>
                  <FormField label={s("add_alias")} value="build-box" />
                  <FormField label={s("add_hostname")} value="build.example.com" mono />
                  <FormField label={s("add_user")} value="dev" mono />
                  <FormField label={s("add_port")} value="2222" mono focused caret />
                </Form>} />
            </Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(FORM_TOKENS)} />
          <SpecTable head={["Part", "Ground", "Ink"]} mono={[1, 2]}
            rows={[
              ["Label", "bg-app", "text-secondary, caption, semibold"],
              ["Field", "input-bg, input-border edge", "input-fg; placeholder input-placeholder"],
              ["Field focused", "input-border-focus edge and a 1 px ring of the same", ""],
              ["Field refused", "input-border-invalid edge and a 1 px ring of the same", "reason accent-danger-raised with an alertCircle"],
              ["Action bar", "bg-panel, menu-separator rule above", "buttons as the feedback frame's"],
            ]} />
          <Prose k="remoteFormNote" />
        </Spec>

        <Spec id="remote-editor" title="Multi-line editor" when={COPY.remoteEditorWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="A config with a long line"><Phone height={480}><PageFrame title={s("config_title")} actions={<TitleButton icon="check" label={s("config_save")} />}>
              <Editor lines={[...CONFIG.slice(0, 5), "    LocalForward 127.0.0.1:15432 db.internal.example.com:5432 # the reporting database for the nightly jobs", ...CONFIG.slice(5, 9)]} caret={[3, 12]} />
            </PageFrame></Phone></Cluster>
            <Cluster label="The caret inside the long line, at the column where its second row starts: the rows break where they break without it"><Phone height={480}><PageFrame title={s("config_title")} actions={<TitleButton icon="check" label={s("config_save")} />}>
              <Editor lines={[...CONFIG.slice(0, 5), "    LocalForward 127.0.0.1:15432 db.internal.example.com:5432 # the reporting database for the nightly jobs", ...CONFIG.slice(5, 9)]} caret={[5, 47]} />
            </PageFrame></Phone></Cluster>
            <Cluster label="Lines 996 to 1001 of a long config: one gutter width"><Phone height={300}><PageFrame title={s("config_title")} actions={<TitleButton icon="check" label={s("config_save")} />}>
              <Editor first={996} lines={["Host ci-runner-02", "    HostName 10.0.0.42", "    User ci", "", "Host backup", "    HostName 10.0.0.43"]} />
            </PageFrame></Phone></Cluster>
            <Cluster label="Empty"><Phone height={300}><PageFrame title={s("config_title")} actions={<TitleButton icon="check" label={s("config_save")} disabled />}>
              <Editor lines={[]} placeholder={s("config_empty_hint")} />
            </PageFrame></Phone></Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(EDITOR_TOKENS)} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Line numbers", "In a gutter, on the first row of each line. The gutter has one width for the whole file, set by the digits of the largest line number, three at least"],
              ["Long lines", "Wrap. The rows after the first have no number. Nothing scrolls sideways. Where a line breaks is the system's text layout in the app, a word boundary first and inside a word longer than the row; the specimen breaks at any character. No character is added to the text"],
              ["Caret", "Takes no width: a line wraps at the same column with the caret in it as without"],
              ["Typing", "The system keyboard, with autocorrect and automatic capitals off: the config is saved as it was typed"],
              ["Pasting", "The system's long press menu. A whole desktop config pastes at once"],
              ["Save", "The title row's check button. Not available while nothing has changed"],
              ["Results", "Bands above the editor: saved, not saved, sync failed, conflict"],
            ]} />
          <Prose k="remoteEditorNote" />
        </Spec>

        <Spec id="remote-progress" title="Progress" when={COPY.remoteProgressWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Bars: indeterminate, and 40 percent">
              <Strip><div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)", padding: "var(--tasty-space-lg)" }}><ProgressBar /><ProgressBar value={0.4} /></div></Strip>
            </Cluster>
            <Cluster label="In a row"><Strip><ProgressRow label={s("conn_opening", "build-box")} cancel={<FrameButton label={s("btn_cancel")} />} /></Strip></Cluster>
            <Cluster label="Opening, in place of the content">
              <Phone height={400}><PageFrame title="Explorer" sub="build-box"><ProgressBlock title={s("conn_opening", "build-box")} actions={<FrameButton block label={s("btn_cancel")} />} /></PageFrame></Phone>
            </Cluster>
            <Cluster label="Waiting in line for another connection">
              <Phone height={460}><PageFrame title="Explorer" sub="build-box"><ProgressBlock title={s("conn_queued_title")} body={s("conn_queued_body", s("conn_owner_git"), "nas")}
                actions={<><FrameButton block label={s("btn_cancel")} /><FrameButton block label={s("btn_cancel_other")} /></>} /></PageFrame></Phone>
            </Cluster>
            <Cluster label="Loading, no cancel">
              <Phone height={300}><PageFrame title={s("remote_title")}><ProgressBlock title={s("remote_loading")} /></PageFrame></Phone>
            </Cluster>
          </Stage>
          <SpecTable head={TOKEN_HEAD} mono={[0, 1, 2]} rows={tokenRows(PROGRESS_TOKENS)} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Indeterminate", "A third of the bar slides from start to end, one pass per spinner-duration, then starts again. Under reduced motion it stands still where the specimen draws it: the part starts a fifth of the bar's width from the bar's start"],
              ["Determinate", "Fills its share, for receiving with a known size. Unknown size: indeterminate, with the amount in the words"],
              ["Opening", "Has no deadline, so Cancel is always there. The words stay the same however long it takes"],
              ["Waiting in line", "Names the screen and the host that hold the line. Cancel stops this screen's attempt; Cancel other stops the one in front"],
              ["Loading", "Reading the hosts, the keys or SSH config on the phone: the words and the bar, no cancel"],
            ]} />
          <Prose k="remoteProgressNote" />
        </Spec>

        <Spec id="remote-confirm" title="Confirmation popup" when={COPY.remoteConfirmWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Delete a key that hosts use">
              <OverPage title={s("delete_key_title")} page={<PageFrame title={s("keys_title")} />} actions={<ConfirmActions ok={s("delete_key_ok")} />}>
                <ConfirmBody text={s("delete_key_body_used", "work")} list={["build-box", "nas", "win-dev", "lab-gateway.internal.example.com", "staging-db"]} more={3} />
              </OverPage>
            </Cluster>
            <Cluster label="Delete a host">
              <OverPage title={s("delete_host_title")} page={<PageFrame title="nas" more />} actions={<ConfirmActions ok={s("delete_host_ok")} />}>
                <ConfirmBody text={s("delete_host_body", "nas")} />
              </OverPage>
            </Cluster>
          </Stage>
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Frame", "The input popup, unchanged: its title row, the words where the field would be, its buttons"],
              ["Words", "Body size, text-primary, as many lines as they need"],
              ["A list in the words", "Names one per line in the mono face, text-secondary, cut at the end. Five show; the rest are counted in one line"],
              ["Buttons", "Cancel, then the confirming one, filled, right-aligned"],
            ]} />
          <Prose k="remoteConfirmNote" />
        </Spec>
      </div>
    </Section>
  );
}
