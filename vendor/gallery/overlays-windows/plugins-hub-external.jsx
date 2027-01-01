// Tasty Gallery — Overlays · Windows › Plugins window: uncertified plugins on Tasty Hub (2027-01-01).
// Each frame uses the same Tasty Hub rows and version details as the interactive Plugins window.
import React from "react";
import { Button } from "../../components/index.js";
import { Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { PluginsWindow, PluginAvatar } from "../../ui_kits/terminal/overlays/plugins_window.jsx";
import { HubPlugins, HUB_PLUGINS } from "../../ui_kits/terminal/overlays/hub_plugins.jsx";
import { HUB_EXTERNAL_PLUGINS, externalDetailOf } from "../../ui_kits/terminal/overlays/hub_external.jsx";
import { HUB_PLUGINS_LANGS } from "../../ui_kits/terminal/overlays/hub_plugins_copy.js";
import { Cap, CopyTable, Frames } from "./plugins-hub.jsx";

const THEMES = [["Mocha", "mocha"], ["Latte", "latte"]];
const noop = () => {};
const sampleId = (short) => "org.example." + short;
// One uncertified plugin with the job a frame pins on it. warn reads the details the kit's sample gives on the first try.
const ext = (short, job) => ({ ...HUB_EXTERNAL_PLUGINS.find((p) => p.id === sampleId(short)), job: job ? { what: "external", ...job } : null });
const warn = (short) => ext(short, { step: "warn", detail: externalDetailOf(sampleId(short), 1) });
const official = (i, more) => ({ ...HUB_PLUGINS[i], ...more });

// The tab's content column on bg-panel. narrow: the least width the tab is drawn at, where the table turns into one column.
function XFrame({ theme, label, narrow = false, children }) {
  const side = narrow ? "var(--tasty-space-md)" : "var(--tasty-space-xl)";
  return (
    <div data-theme={theme} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", minWidth: 0, maxWidth: "100%", background: "var(--tasty-bg-app)" }}>
      <Cap>{label}</Cap>
      <div style={{ width: narrow ? "var(--tasty-measure-sm)" : "calc(var(--tasty-measure-xl) + 2 * var(--tasty-space-xl))", maxWidth: "100%", boxSizing: "border-box",
        padding: "var(--tasty-plugins-add-pad-y) " + side + " var(--tasty-plugins-add-pad-bottom)",
        background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
    </div>
  );
}
const avatar = (p) => <PluginAvatar plugin={p} size="sm" />;
const List = ({ rows, ...props }) => <HubPlugins avatar={avatar} onQuery={noop} view="list" rows={rows} {...props} />;
const both = (label, rows, props, frame) => (
  <Frames>{THEMES.map(([l, t]) => <XFrame key={t} theme={t} label={l + " · " + label} {...frame}><List rows={rows} {...props} /></XFrame>)}</Frames>
);

// The live window. It takes the stage's width up to its own, so a narrow page draws a narrower window and not a scroll.
function LiveExternal() {
  const [lang, setLang] = React.useState("en");
  const [last, setLast] = React.useState("");
  return (
    <div data-external-live="" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", width: "100%", minWidth: 0 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-xs)" }}>
        {HUB_PLUGINS_LANGS.map((l) => (
          <Button key={l} size="sm" variant={l === lang ? "primary" : "secondary"} aria-pressed={l === lang} data-external-lang={l} onClick={() => setLang(l)}>{l}</Button>
        ))}
      </div>
      <div style={{ position: "relative", width: "var(--tasty-plugins-window-width)", maxWidth: "100%", height: "var(--tasty-plugins-window-height)" }}>
        <PluginsWindow initialTab="hub" lang={lang} onClose={noop} onConfigure={noop} onFlash={noop} onExternal={(plugin) => setLast("continued:" + plugin.id)} />
      </div>
      <span data-external-last={last}><Cap>{last ? "You chose Continue for " + last.slice("continued:".length) + ". The demo stops here." : "Choose Continue to see the plugin ID here."}</Cap></span>
    </div>
  );
}

export function PluginsHubExternalSpecs() {
  const rest = [official(0), official(1, { installed: "0.15.0" }), ext("notes"), ext("idn")];
  const under = [ext("idn"), official(0)];
  return (
    <Spec id="plugins-hub-external" title="Tasty Hub tab — uncertified plugins"
      when={<>Tasty Hub lists uncertified plugins by publisher. The list has no download URLs. Select <b>Find plugins on Tasty Hub</b> and search for <b>Workspace notes</b> to try the warning, <b>Task timer</b> to retry a failed request, or <b>Bookmarks</b> to see a missing link. The demo reads the selected version's details and shows the source before you decide. <b>Cancel</b> has initial focus.</>}>
      <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", justifyContent: "flex-start" }}><LiveExternal /></Stage>
      <Views>
        <View name="plugins-hub-external-rows" label="Uncertified plugins beside certified plugins — the tag, the meta line and the button" wide>{both("rows", rest)}</View>
        <View name="plugins-hub-external-reading" label="Reading the link's details — the progress takes the button's place" wide>{both("reading", [ext("notes", { step: "reading" }), ...under])}</View>
        <View name="plugins-hub-external-read-failed" label="Could not load details — Try again and Cancel" wide>
          {both("read failed", [ext("retry", { step: "readFailed", reason: "reason_unreachable" }), ...under])}
          {both("focus on Try again", [ext("offline", { step: "readFailed", reason: "reason_unreachable" }), ...under], { showFocus: true })}
        </View>
        <View name="plugins-hub-external-warning" label="Uncertified plugin warning" wide>{both("warning", [warn("notes"), ...under])}</View>
        <View name="plugins-hub-external-warning-focus" label="As it opens — the focus on Cancel" wide>{both("focus", [warn("notes"), ...under], { showFocus: true })}</View>
        <View name="plugins-hub-external-long" label="A long name, publisher and address — the publisher on two lines at most, the address on three, the host whole" wide>
          {both("at rest", [ext("long"), official(0)])}{both("warning", [warn("long"), official(0)])}
        </View>
        <View name="plugins-hub-external-userinfo" label="An address with a name before the @ — the host line shows where it really leads" wide>{both("userinfo", [warn("userinfo"), official(0)])}</View>
        <View name="plugins-hub-external-idn" label="A host in another script — shown in its ASCII form" wide>{both("IDN", [warn("idn"), official(0)])}</View>
        <View name="plugins-hub-external-missing" label="No link on Tasty Hub — the reason and Close, focus on Close" wide>
          {both("no link", [ext("missing", { step: "unavailable", why: "missing" }), official(0)])}
          {both("focus on Close", [ext("missing", { step: "unavailable", why: "missing" }), official(0)], { showFocus: true })}
        </View>
        <View name="plugins-hub-external-http" label="HTTP URL — Close only" wide>{both("http", [ext("http", { step: "unavailable", why: "not-https" }), official(0)])}</View>
        <View name="plugins-hub-external-narrow" label="A narrow column — each label over its value, the buttons wrap to the right" wide>
          {both("warning", [warn("long")], null, { narrow: true })}
          {both("read failed", [ext("retry", { step: "readFailed", reason: "reason_unreachable" }), ext("http", { step: "unavailable", why: "not-https" })], null, { narrow: true })}
        </View>
        <View name="plugins-hub-external-languages" label="en · ko · ja · zh-Hans — the row, the warning, the failure and the two refusals" wide>
          <Frames>{HUB_PLUGINS_LANGS.flatMap((lang) => THEMES.map(([l, t]) => (
            <XFrame key={lang + t} theme={t} label={l + " · " + lang}>
              <List lang={lang} rows={[ext("notes"), warn("idn"), ext("retry", { step: "readFailed", reason: "reason_unreachable" }), ext("missing", { step: "unavailable", why: "missing" }), ext("http", { step: "unavailable", why: "not-https" }), ext("offline", { step: "reading" })]} />
            </XFrame>
          )))}</Frames>
        </View>
        <View name="plugins-hub-external-copy" label="New keys for uncertified plugins" wide><CopyTable only={(k) => k.startsWith("hub.plugins.external_")} /></View>
      </Views>
      <Meta
        specs={[
          ["row", "the Tasty Hub row: avatar 32, name body 13 / 600, description and meta caption text-muted · meta is publisher · version, the version mono · no Tasty version, no Installed, no Update"],
          ["tag", "Tag danger where Certified stands · setup.plugin_uncertified"],
          ["button", "Button secondary sm with the link glyph · no lock, as it does not lead to the system prompt · disabled while another plugin's job runs"],
          ["reading", "Spinner icon-size-sm + external_reading in the button's place, caption text-muted, 24 high"],
          ["not read", "under the row: StatusLine danger small, external_read_failed with a reason sentence · Cancel ghost sm and Try again secondary sm at the right, wrapping under the line · first focus on Try again, which stands in the pressed button's place"],
          ["cannot go on", "under the row: StatusLine warning small · external_missing with no link, external_invalid when the link is not https or is not an address · Close ghost sm alone, with the first focus"],
          ["box", "tint-danger fill and 1px edge on base, radius 4 · padding space-sm 8 × space-md 12 · gap space-sm 8 between the text and the table, space-xs 4 inside each · role alert"],
          ["title", "alertCircle 16 accent-danger · body 13 / 600 text-primary"],
          ["text", "three paragraphs, caption text-secondary, in this order: it may be malicious · Tasty Hub neither hosts nor verifies it · the system's approval is asked separately"],
          ["table", <>publisher · plugin ID · version · source host · full address, gap space-xs 4 · label caption text-secondary in a column of <span className="tok">--tasty-remote-label-col</span> 112 · value body 13 text-primary, gap space-md 12</>],
          ["values", "publisher: two lines at most, then an ellipsis, whole in the title · plugin ID and version: mono · host: mono 600, in ASCII, wraps anywhere and is never shortened · full address: caption mono text-secondary, wraps anywhere, three lines at most, whole in the title, text and not a link"],
          ["narrow", <>the value wraps below its label if it has less than <span className="tok">--tasty-plugins-confirm-text-min-width</span> 200 · gap <span className="tok">--tasty-label-detail-gap</span> 2</>],
          ["buttons", "under the box, right, gap space-sm 8, wrapping, on bg-panel · Cancel: ghost sm, first focus, Esc · Continue: danger sm, no glyph · no implicit default button"],
          ["row while asking", "the row's own button is gone while the warning, the failure or the refusal is open · a search or another page closes what was not answered"],
          ["link", "only an absolute HTTPS URL allows Continue · show the parsed ASCII hostname separately so user information before @ cannot obscure it"],
        ]}
        tokens={[{ tok: "--tasty-tint-danger-bg", use: "box fill" }, { tok: "--tasty-tint-danger-border", use: "box edge" }, { tok: "--tasty-accent-danger", use: "box glyph", color: "var(--tasty-accent-danger)" },
          { tok: "--tasty-accent-danger-raised", use: "failure line", color: "var(--tasty-accent-danger-raised)" }, { tok: "--tasty-accent-warning-raised", use: "refusal line", color: "var(--tasty-accent-warning-raised)" },
          { tok: "--tasty-remote-label-col", use: "label column" }, { tok: "--tasty-plugins-confirm-text-min-width", use: "least width of a value and of a status line" }]} />
      <Note>Cancel, Esc and Continue return focus to the row. Only Continue records <code>continued:&lt;id&gt;</code>. The app decides what happens next. The demo never opens the link or downloads a file.</Note>
      <Dont>A link alone must never give a plugin a Certified or Installed tag or a successful hash check. Keep the entire host visible.</Dont>
    </Spec>
  );
}
