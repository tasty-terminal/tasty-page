// SSH config (S3) and Add host (S4). How a save is written, and the order of the steps in adding a host, are the
// product's; this section draws them.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Editor } from "../parts/editor.jsx";
import { Band, FrameButton } from "../parts/feedback.jsx";
import { Form, FormBar, FormField } from "../parts/form.jsx";
import { GroupHeading, ListRow, RowCheck, RowValue } from "../parts/list-row.jsx";
import { PageFrame, TitleButton } from "../parts/page-frame.jsx";
import { ProgressBlock } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { AddResultRow, CONFIG, ConfirmActions, ConfirmBody, OverPage, Phone, StepList, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";

const details = (line) => <RemoteText label={s("text_details")} lines={[line]} />;

function ConfigPage({ lines = CONFIG, saved = true, bands = null, children, bar }) {
  return (
    <PageFrame title={s("config_title")} actions={<TitleButton icon="check" label={s("config_save")} disabled={saved} />} bar={bar}>
      {bands}
      {children || <Editor lines={lines} />}
    </PageFrame>
  );
}

// After a save: the single-alias Host blocks that can become hosts. [alias, state, reason key].
const BLOCKS = [
  ["build-box", "has", "config_host_added_already"],
  ["nas", "on"],
  ["win-dev", "off"],
  ["staging db", "bad", "config_host_bad_alias"],
  ["lab", "bad", "config_host_same_alias"],
  ["-oProxyCommand", "bad", "config_host_not_destination"],
];

function BlockList({ blocks = BLOCKS }) {
  return (
    <>
      <GroupHeading label={s("config_hosts_heading")} />
      {blocks.map(([alias, state, reason]) => (
        <ListRow key={alias} lead={<RowCheck on={state === "on"} disabled={state === "has" || state === "bad"} />} name={alias} disabled={state === "has" || state === "bad"} reason={reason && s(reason)} />
      ))}
    </>
  );
}

const addBar = (n) => <FormBar><FrameButton primary label={s("config_add_selected", n)} disabled={n === 0} /></FormBar>;

const STEPS = ["add_step_config", "add_step_profile", "add_step_register", "add_step_inspect"];
const Steps = (props) => <StepList steps={STEPS} {...props} />;

function AddPage({ alias = {}, host = {}, user = {}, port = {}, ok = false, children, bar }) {
  return (
    <PageFrame title={s("add_title")} bar={bar || <FormBar><FrameButton primary label={s("add_ok")} disabled={!ok} /></FormBar>}>
      {children || (
        <Form>
          <FormField label={s("add_alias")} placeholder={s("add_alias_hint")} {...alias} />
          <FormField label={s("add_hostname")} placeholder={s("add_hostname_hint")} mono {...host} />
          <FormField label={s("add_user")} placeholder={s("add_user_hint")} mono {...user} />
          <FormField label={s("add_port")} placeholder={s("add_port_hint")} mono {...port} />
        </Form>
      )}
    </PageFrame>
  );
}

export function RemoteConfigSection() {
  return (
    <Section id="remote-config" title="SSH config and Add host">
      <div>
        <Spec id="remote-config-edit" title="SSH config" when={COPY.remoteConfigWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Changed, Save available"><Phone><ConfigPage saved={false} /></Phone></Cluster>
            <Cluster label="Saved: pick the Host blocks to add"><Phone><ConfigPage bands={<Band tone="success" text={s("config_saved_band")} closable />} bar={addBar(1)}><BlockList /></ConfigPage></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><ConfigPage saved={false} /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="config-loading" label="Reading"><Phone><ConfigPage><ProgressBlock title={s("config_loading")} /></ConfigPage></Phone></View>
            <View name="config-empty" label="No config, or an empty one"><Phone><ConfigPage lines={[]}><Editor lines={[]} placeholder={s("config_empty_hint")} /></ConfigPage></Phone></View>
            <View name="config-conflict" label="Conflict: not written"><Phone><ConfigPage saved={false} bands={<Band tone="error" text={s("config_conflict_band")} actions={<FrameButton label={s("btn_reload")} />} />} /></Phone></View>
            <View name="config-save-failed" label="Not saved"><Phone><ConfigPage saved={false} bands={<Band tone="error" title={s("save_failed")} text={s("fail_io")} detail={details("write ssh/config.tmp: No space left on device (os error 28)")} closable />} /></Phone></View>
            <View name="config-sync-failed" label="Saved, sync failed"><Phone><ConfigPage bands={<Band tone="warning" text={s("save_sync_failed")} detail={details("fsync ssh/config: I/O error (os error 5)")} closable />} bar={addBar(1)}><BlockList /></ConfigPage></Phone></View>
            <View name="config-save-unchanged" label="Saved, nothing changed: the Host blocks, no band"><Phone><ConfigPage bar={addBar(1)}><BlockList /></ConfigPage></Phone></View>
            <View name="config-no-blocks" label="Saved, every block already a host">
              <Phone><ConfigPage bands={<Band tone="success" text={s("config_saved_band")} closable />} bar={addBar(0)}><BlockList blocks={[["build-box", "has", "config_host_added_already"]]} /><ListRow name={s("config_hosts_none")} /></ConfigPage></Phone>
            </View>
            <View name="config-added" label="Add result, per alias">
              <Phone><ConfigPage bar={<FormBar><FrameButton label={s("btn_go_remote")} /><FrameButton primary label={s("btn_try_again")} /></FormBar>}>
                <GroupHeading label={s("config_hosts_heading")} />
                <AddResultRow alias="nas" />
                <AddResultRow alias="win-dev" reason={s("fail_profile_invalid")} detail={'alias "win-dev" is already used by another host'} />
              </ConfigPage></Phone>
            </View>
            <View name="config-discard" label="Leaving with changes">
              <OverPage title={s("discard_title")} page={<ConfigPage saved={false} />} actions={<ConfirmActions cancel={s("discard_keep")} ok={s("discard_ok")} />}>
                <ConfirmBody text={s("discard_body")} />
              </OverPage>
            </View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Title row", "Back, SSH config, the check button that saves. Save is not available while nothing changed"],
              ["Editor", "The whole config: the multi-line editor, for typing or pasting a desktop config"],
              ["Results", "Bands over the editor: saved, not saved with the reason, saved with a sync failure, and a conflict, which says nothing was written and gives Reload. Nothing changed (the file already held these lines) has no band: the page goes on to the Host blocks as after a save. A file that is not all UTF-8 opens with U+FFFD in place of what could not be read, with no band; a save writes it as UTF-8 (decided 2026-12-04, C9)"],
              ["After a save", "The editor gives way to the Host blocks with a single alias. A block already a host, or one whose alias Tasty cannot use, stays in place, not available, and says why. The bottom bar adds the picked ones; a retry skips the ones already added"],
              ["Add result", "Each alias with Added or Not added at the row's end. For one not added, under its row: the kind's words (P3 c), then the failure's own text, such as which alias is already used, in a Details box (P4). Both wrap, and a long text folds with Show all, so each reads in full. When any alias was not added, Try again adds the ones not added and skips the ones that now have a host; Go to Remote leaves"],
              ["Reload after a conflict", "Reload reads the file again. With unsaved edits it asks first. Discard drops the edits and reads the file again. Keep editing leaves the editor as it was"],
              ["Leaving with changes", "Back asks: Keep editing or Discard"],
            ]} />
          <Prose k="remoteConfigNote" />
        </Spec>

        <Spec id="remote-add-host" title="Add host" when={COPY.remoteAddWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Empty: Add not available"><Phone><AddPage alias={{ focused: true, caret: true }} /></Phone></Cluster>
            <Cluster label="Filled"><Phone><AddPage alias={{ value: "build-box" }} host={{ value: "build.example.com" }} user={{ value: "dev" }} port={{ value: "2222", focused: true, caret: true }} ok /></Phone></Cluster>
            <Cluster label="Tablet"><Phone width={TABLET} height={TABLET_HEIGHT}><AddPage alias={{ value: "build-box" }} host={{ value: "build.example.com" }} ok /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="add-refused-rules" label="Alias against the rules, port out of range">
              <Phone><AddPage alias={{ value: "my box", invalid: true, reason: s("add_alias_rules") }} host={{ value: "box.example.com" }} port={{ value: "0", invalid: true, reason: s("add_port_range", 1, 65535) }} /></Phone>
            </View>
            <View name="add-refused-long" label="Alias longer than 255 bytes">
              <Phone><AddPage alias={{ value: `${"lab-gateway-".repeat(21)}internal`, invalid: true, reason: s("add_alias_too_long", 255) }} /></Phone>
            </View>
            <View name="add-refused-hash" label="Alias starting with #"><Phone><AddPage alias={{ value: "#box", invalid: true, reason: s("add_alias_hash") }} /></Phone></View>
            <View name="add-refused-equals" label="Alias starting with =: the same reason"><Phone><AddPage alias={{ value: "=office", invalid: true, reason: s("add_alias_hash") }} /></Phone></View>
            <View name="add-refused-value" label="HostName or User with a character SSH config cannot hold: one reason for both fields">
              <Phone><AddPage alias={{ value: "build-box" }} host={{ value: "build%h.example.com", invalid: true, reason: s("add_value_chars") }} user={{ value: "'dev'", invalid: true, reason: s("add_value_chars") }} /></Phone>
            </View>
            <View name="add-refused-destination" label="Alias SSH cannot use as a destination"><Phone><AddPage alias={{ value: "-oProxyCommand", invalid: true, reason: s("add_alias_not_destination") }} /></Phone></View>
            <View name="add-refused-exists" label="Alias already there"><Phone><AddPage alias={{ value: "nas", invalid: true, reason: s("add_alias_exists", "nas") }} host={{ value: "10.0.0.21" }} /></Phone></View>
            <View name="add-progress" label="In progress: step 3 of 4">
              <Phone><AddPage bar={<FormBar><FrameButton primary label={s("add_ok")} disabled /></FormBar>}><GroupHeading label="build-box" /><Steps at={2} /></AddPage></Phone>
            </View>
            <View name="add-stopped" label="Stopped at a step">
              <Phone><AddPage bar={<FormBar><FrameButton primary label={s("btn_try_again")} /></FormBar>}>
                <Band tone="error" title={s("add_stopped_band", s("add_step_register"))} text={s("fail_profile_store")} detail={details("cannot read /data/user/0/dev.tasty.android/files/tasty/profiles.toml: I/O error (os error 5)")} />
                <GroupHeading label="build-box" /><Steps at={2} failed />
              </AddPage></Phone>
            </View>
            <View name="add-sync-then-stopped" label="The first step's sync failed, then stopped at the third: both bands, the warning first (decided 2026-12-04, C4)">
              <Phone><AddPage bar={<FormBar><FrameButton primary label={s("btn_try_again")} /></FormBar>}>
                <Band tone="warning" title={s("add_step_config")} text={s("save_sync_failed")} detail={details("fsync ssh/config: I/O error (os error 5)")} closable />
                <Band tone="error" title={s("add_stopped_band", s("add_step_register"))} text={s("fail_profile_store")} detail={details("cannot read /data/user/0/dev.tasty.android/files/tasty/profiles.toml: I/O error (os error 5)")} />
                <GroupHeading label="build-box" /><Steps at={2} failed />
              </AddPage></Phone>
            </View>
            <View name="add-stopped-conflict" label="Stopped at the first step: SSH config changed">
              <Phone><AddPage bar={<FormBar><FrameButton primary label={s("btn_try_again")} /></FormBar>}>
                <Band tone="error" title={s("add_stopped_band", s("add_step_config"))} text={s("config_conflict_band")} />
                <GroupHeading label="build-box" /><Steps at={0} failed />
              </AddPage></Phone>
            </View>
            <View name="add-stopped-unsaved" label="Stopped at the second step: the block added, the host not created">
              <Phone><AddPage bar={<FormBar><FrameButton primary label={s("btn_try_again")} /></FormBar>}>
                <Band tone="error" title={s("add_stopped_band", s("add_step_profile"))} text={`${s("add_profile_failed_body")} ${s("fail_io")}`} detail={details("write profiles.toml.tmp: No space left on device (os error 28)")} />
                <GroupHeading label="build-box" /><Steps at={1} failed />
              </AddPage></Phone>
            </View>
            <View name="add-stopped-inspect" label="Stopped at the last step: the settings check failed">
              <Phone><AddPage bar={<FormBar><FrameButton primary label={s("btn_try_again")} /></FormBar>}>
                <Band tone="error" title={s("add_stopped_band", s("add_step_inspect"))} text={s("inspect_failed_title")} detail={details("open ssh/config: Permission denied (os error 13)")} />
                <GroupHeading label="build-box" /><Steps at={3} failed />
              </AddPage></Phone>
            </View>
            <View name="add-differs" label="Done, other values in effect">
              <Phone><AddPage bar={<FormBar><FrameButton primary label={s("add_open_host")} /></FormBar>}>
                <Band tone="warning" text={s("add_differs_band")} />
                <GroupHeading label="build-box" />
                <ListRow name={s("add_hostname")} detail={s("add_entered", "build.example.com")} detailMono end={<RowValue mono>build.internal</RowValue>} />
                <ListRow name={s("add_user")} detail={s("add_entered", "dev")} detailMono end={<RowValue mono>ci</RowValue>} />
                <ListRow name={s("add_port")} detail={s("add_entered", "22")} detailMono end={<RowValue mono>2222</RowValue>} />
              </AddPage></Phone>
            </View>
            <View name="add-sync-failed" label="Done, the second step's sync failed: the warning names the step">
              <Phone><AddPage bar={<FormBar><FrameButton primary label={s("add_open_host")} /></FormBar>}>
                <Band tone="warning" title={s("add_step_profile")} text={s("save_sync_failed")} detail={details("fsync profiles.toml: I/O error (os error 5)")} closable />
                <GroupHeading label="build-box" /><Steps at={4} />
              </AddPage></Phone>
            </View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Fields", `${s("add_alias")}, ${s("add_hostname")}, ${s("add_user")}, ${s("add_port")}, in that order. ${s("add_hostname")}, ${s("add_user")} and ${s("add_port")} are the SSH config keywords their fields write, so those three labels read the same in every language. ${s("add_alias")} is a word, not a keyword: it is translated, as it is in the reasons under its field. Placeholders are example values, the same in every language`],
              ["Refused field", "Its edge and ring in input-border-invalid, its reason under it. Add stays not available while a field is refused"],
              ["Alias reasons", `One reason shows, the first that applies in this order. Longer than 255 bytes: ${s("add_alias_too_long", 255)}. A space, a control character, or one of * ? ! , " ' \\: ${s("add_alias_rules")}. # or = at the start: ${s("add_alias_hash")}. Not usable as a destination (ssh:// at the start, - at the start, an @ anywhere, or one of \` $ ; & < > | ( ) { }): ${s("add_alias_not_destination")}. An empty alias has no reason: Add is not available until there is one`],
              ["Empty fields", "The save accepts an empty User or Port. An empty field counts as absent and its line is omitted. HostName is required: while it is empty, Add is not available (decided 2026-12-04, C5)"],
              ["HostName and User values", `Refused with one reason for both fields (${s("add_value_chars")}) when the value holds a control character, a double or single quote, a backslash, a percent sign, or a dollar sign followed by an opening brace. A space inside the value, or # or = at its start, is not refused: the save writes such a value in double quotes`],
              ["Add", "The bottom bar's one button"],
              ["In progress", "The four steps in order: done, the one running as a progress row, the ones waiting"],
              ["Done, values as entered", "The new host's page opens, and Back from it goes to Remote. Always this page, never Remote (decided 2026-12-04, C3)"],
              ["Done, other values in effect", "A warning band, then each field that differs: the value in effect at the end, what you entered under the name"],
              ["Stopped", "An error band naming the step and why, the steps with the failed one marked, and Try again, which goes on from what is already done"],
              ["Where a stop comes from", "Step 1, the Host block into SSH config: the config conflict, or a save that failed before writing (Not saved. Nothing changed. and the kind). Step 2, the host: the block is already in SSH config, so the band says the block was added and only the host was not created, then the cause (a save that failed before writing, or a ProfileFailure). Nothing changed is said only for a stop at step 1. Step 3, registering: the registration failure kinds. Step 4, reading the values in effect: the settings check failure. A sync failure after a save does not stop the steps; it shows as a warning band named for its step, as the next row says"],
              ["Save results per step", "Steps 1 and 2 each write, and each write gives one of the four save results. Written: the step is done and the next one runs. Nothing changed (the same block, or the same host, is already there): the step counts as done, with no band, and the next one runs. Failed before writing: the steps stop there, as above. Written, sync failed: the step is done, the steps go on, and a warning band shows at once. Its title is the step's name (Add the Host block to SSH config, or Create the host), its text Saved, but syncing to disk failed., its Details the failure, so a warning from step 1 and one from step 2 read apart. How long the band lasts (decided 2026-12-04, C4): it shows at once, stays above whatever comes later (a stop at step 3 or 4, the other values in effect, or the other step's sync warning, each its own band below it), and stays until it is closed or the page is left, Try again neither bringing it back nor removing it. Step 1 can also meet the config conflict, which stops it"],
              ["Try again", "Reads what is there and does only the steps left. A Host block already in SSH config is never added again, and a host already saved is not saved twice"],
            ]} />
          <Prose k="remoteAddNote" />
        </Spec>
      </div>
    </Section>
  );
}
