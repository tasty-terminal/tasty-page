// The terminal notice: what a terminal view draws over its last rows when the shell exited or could not start, in each
// language the app ships and at full and split widths. The part is ../parts/terminal-notice.jsx, the words
// ../strings/terminal.js. What a tap does is the app's; this section only draws it.
import React from "react";
import { Cluster, Section, Spec, Stage } from "../../gallery/parts/specimen.jsx";
import { NOTICE_ROWS, TERMINAL_NOTICE_TOKENS, TerminalNotice } from "../parts/terminal-notice.jsx";
import { SAMPLES } from "../strings/length-samples.js";
import { sIn } from "../strings/remote.js";
import { tmIn, tmLead } from "../strings/terminal.js";
import { SpecTable } from "./kit.jsx";
import { LANGS } from "./remote-languages.jsx";
import { column } from "./remote-kit.jsx";

const v = (name) => `var(--tasty-${name})`;

// 360 is the narrow phone of the widths section and 180 its half, split left and right. 320 is the narrowest phone the
// app is checked at and 160 its half.
const WIDTHS = [[360, "Full width, 360 dp"], [180, "Half of 360 dp, split"], [320, "Full width, 320 dp"], [160, "Half of 320 dp, split"]];
// Reasons are the system's text and are not translated. The long one is a path and an OS error, longer than any view.
const SHORT_REASON = "Permission denied (os error 13)";
const LONG_REASON = "spawn /data/user/0/dev.tasty.android/files/usr/bin/login: No such file or directory (os error 2)";
// What the shell left on screen before it exited. Short lines, so no line wraps at the narrowest width.
const LEFT = ["$ cd ~/work", "$ git status", "On branch main", "$ make", "built in 4.8s", "$ exit"];
const ROWS = LEFT.length;

// A terminal view of ROWS rows with the notice over its last rows. Rows hold what the shell left; a shell that never
// started left nothing.
function TermView({ width, lang, lines, children }) {
  return (
    <div lang={lang} style={{ position: "relative", flex: "none", width: `${width}px`, boxSizing: "border-box", padding: `0 ${v("space-sm")}`,
      minHeight: `calc(${ROWS} * ${v("font-size-term")} * ${v("line-height-term")})`, background: v("surface-terminal-focused-bg"), color: v("surface-terminal-focused-fg"),
      fontFamily: v("font-mono"), fontSize: v("font-size-term"), lineHeight: v("line-height-term"), outline: `${v("border-width")} solid ${v("border-frame")}` }}>
      {lines.map((l) => <div key={l} style={{ whiteSpace: "pre" }}>{l}</div>)}
      {children}
    </div>
  );
}

export const Exited = ({ lang }) => <TerminalNotice words={tmIn(lang, "terminal_exited")} />;
export const Failed = ({ lang, reason }) => (
  <TerminalNotice lead={tmLead(lang, "terminal_start_failed")} reason={reason} action={tmIn(lang, "terminal_start_failed_action")} />
);

function Widths({ lang }) {
  return (
    <div style={{ display: "flex", gap: v("space-lg"), alignItems: "flex-start" }}>
      {WIDTHS.map(([width, label]) => (
        <div key={width} style={{ display: "flex", flexDirection: "column", gap: v("space-md"), flex: "none" }}>
          <span className="spec-note" style={{ margin: 0 }}>{label}</span>
          <TermView width={width} lang={lang} lines={LEFT}><Exited lang={lang} /></TermView>
          <TermView width={width} lang={lang} lines={[]}><Failed lang={lang} reason={SHORT_REASON} /></TermView>
          <TermView width={width} lang={lang} lines={[]}><Failed lang={lang} reason={LONG_REASON} /></TermView>
        </div>
      ))}
    </div>
  );
}

export function TerminalNoticeSection() {
  return (
    <Section id="terminal-notice" title="Terminal notice">
      <div>
        {LANGS.map(([lang, name]) => (
          <Spec key={lang} id={`terminal-notice-${lang}`} title={name}>
            <Stage eager variant="column" style={column}>
              <Cluster label={`${name}: shell exited; could not start, short reason; could not start, long reason`}><Widths lang={lang} /></Cluster>
              <Cluster label="Remote terminal connecting, disconnected and refused">
                <TermView width={320} lang={lang} lines={[]}><TerminalNotice words={tmIn(lang, "remote_term_connecting")} /></TermView>
                <TermView width={320} lang={lang} lines={LEFT.slice(0, 5)}><TerminalNotice words={tmIn(lang, "remote_term_ended")} /></TermView>
                <TermView width={320} lang={lang} lines={[]}><TerminalNotice words={sIn(SAMPLES, lang, "conn_auth_failed")} action={tmIn(lang, "terminal_start_failed_action")} /></TermView>
              </Cluster>
            </Stage>
          </Spec>
        ))}
        <Spec id="terminal-notice-rules" title="Rows, cut and words">
          <SpecTable head={["Part", "Rule"]}
            rows={[
              ["Remote terminal", "Show Connecting until ready. Keep the last screen when disconnected, with a tap to reconnect. A normal SSH shell exit keeps the shell exit message. A failed connection shows its connection error title with Tap to try again on the next line"],
              ["Place", "Over the last rows of the terminal view, full width, on top of what the shell left. The grid keeps its size and the rows above stay in place"],
              ["Rows", `The terminal's own cells: its face, size and row height, one line per row. Wraps at word ends to the view's width; a word longer than a line breaks where the line ends; CJK breaks between characters. At most ${NOTICE_ROWS} rows`],
              ["Shell exited", `${tmIn("en", "terminal_exited")} Tasty's words only, drawn whole and never cut`],
              ["Could not start", `${tmLead("en", "terminal_start_failed")}and the system's reason, then ${tmIn("en", "terminal_start_failed_action")} on a row of its own`],
              ["Cut", `Only the reason is cut, at its end, with an ellipsis. The words before the reason and the reason share the rows the action line leaves; when the Tasty words alone (the words before the reason with the ellipsis, and the action line) take more than ${NOTICE_ROWS} rows, the notice grows to fit them and the reason shows only the ellipsis. An empty reason is drawn as nothing, with no ellipsis, before any of this.`],
              ["Reason", "The system's text as it comes, not translated, in the same face."],
              ["Ground and ink", "surface-raised under text-primary, one rule in border-strong (the separator role on a raised ground) inside the top edge. Canon roles, not the program's palette, so the notice reads the same whatever the program painted"],
              ["Tap", "After an exit, disconnection or failure, a tap anywhere in the view starts a shell or reconnects. Connecting has no tap action. The notice has no pressed state"],
              ["Words", "terminal_exited, terminal_start_failed, terminal_start_failed_action, remote_term_connecting and remote_term_ended, in all four languages"],
            ]} />
          <SpecTable head={["Token", "Sets"]} mono={[0]} rows={TERMINAL_NOTICE_TOKENS.map(([name, , use]) => [name, use])} />
        </Spec>
      </div>
    </Section>
  );
}
