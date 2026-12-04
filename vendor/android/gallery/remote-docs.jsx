// The document viewer (S9): one Markdown, HTML or SVG file from Explorer, drawn in a WebView under the page's title row.
// What a document may load, the limits and what each state lets the user do are the product's; this section draws them
// with the parts the other remote pages use, and adds no part of its own. The Markdown style values (D15) are the desktop
// Markdown viewer's, from its document CSS, with the Android changes the tables name.
import React from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Icon } from "../../components/index.js";
import { Band, FrameButton, Replace } from "../parts/feedback.jsx";
import { PageFrame } from "../parts/page-frame.jsx";
import { ProgressBlock } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { ConfirmActions, OverPage, Phone, STDERR, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";
import { LANGS } from "./remote-languages.jsx";
import { ENTRIES, ExplorerPage, FOLDER } from "./remote-files.jsx";
import { sIn } from "../strings/remote.js";
import { SAMPLES } from "../strings/length-samples.js";

// Sample data. Names, paths, sizes and addresses are examples, not product values. The files Explorer lists keep the
// size Explorer shows for them; the others are files of the same folder that Explorer's frames do not list.
const entry = (name) => ENTRIES.find((e) => e.name === name);
const README = entry("README.md");
const SITE = entry("site.html");
const LOGO = entry("logo.svg");
const TRACE = entry("trace.md");
// A document over the size that asks, opened after the confirmation: [name, size, received, share].
const LARGE = ["api-reference.md", "3.2 MiB", "1.1 MiB", 0.34];
// The limits of the request: the body asks over 1 MiB and stops at 8 MiB; one document loads at most 64 files or 16 MiB.
const DOC_ASK = "1.0 MiB";
const DOC_LIMIT = "8.0 MiB";
const SUB_FILES = 64;
const SUB_BYTES = "16.0 MiB";
// The links the README sample holds: a web address, and a link to another file of the folder.
const WEB_LINK = "https://example.com/tasty/docs/build";
const LONG_LINK = "https://example.com/tasty/docs/remote-hosts/ssh-config?section=proxy-jump&platform=android&ref=readme-2026-11-30#through-two-hosts-with-different-users";
const FILE_LINK = "docs/remote-setup.md";
// A link the viewer does not open, for the refused band.
const OTHER_LINK = "ssh://dev@build.example.com";
// The images the README sample asks for, each with the kind it is blocked as. A blocked or emptied image is drawn as the
// desktop's failed image box with its address. The band lists the kinds of exactly these.
const BLOCKED = [
  ["https://img.example.com/badge/build-passing.svg", "doc_blocked_web"],
  ["../../shared/logo.png", "doc_blocked_outside"],
  ["shots/split-view.png", "doc_blocked_read"],
];
const ALL_KINDS = ["doc_blocked_web", "doc_blocked_scheme", "doc_blocked_outside", "doc_blocked_unverified", "doc_blocked_type", "doc_blocked_read"];
// What the emptied frames show: the images past the 64th file are left empty, drawn as failed boxes.
const EMPTIED = ["shots/step-65.png", "shots/step-66.png"];

const v = (name) => `var(--tasty-${name})`;
// D15. The heading ladder of the desktop's heading_sizes_px(): prose-h1 at h1, the body at h6, the four between at even
// steps. On Android the body is font-size-max (14), so the ladder is 20, 18.8, 17.6, 16.4, 15.2, 14.
const hSize = (n) => `calc(${v("font-size-prose-h1")} - (${v("font-size-prose-h1")} - ${v("font-size-max")}) * ${(n - 1) / 5})`;
// The document's body text: the system sans, at the body size, with the desktop document's 1.6 leading.
const LEADING = 1.6;
const body = { fontFamily: v("font-prose"), fontSize: v("font-size-max"), lineHeight: LEADING, color: v("md-doc-fg"), overflowWrap: "anywhere" };
const para = { margin: "0 0 1em" };
const mono = { fontFamily: v("font-mono") };

function H({ n, children, first }) {
  return <div style={{ fontSize: hSize(n), fontWeight: v("font-weight-semibold"), color: v("text-primary"), lineHeight: 1.3, margin: first ? "0 0 0.5em" : "1em 0 0.5em" }}>{children}</div>;
}
function Code({ children }) {
  return <code style={{ ...mono, fontSize: "1em", background: v("md-code-bg"), color: v("text-primary"), borderRadius: v("radius"), padding: "0.1em 0.35em" }}>{children}</code>;
}
function Link({ children }) {
  return <span style={{ color: v("accent-primary-raised"), textDecoration: "underline" }}>{children}</span>;
}
function Pre({ lines }) {
  return (
    <div style={{ ...mono, fontSize: "1em", margin: "0 0 1em", padding: v("space-sm"), background: v("md-code-bg"), border: `${v("border-width")} solid ${v("md-code-border")}`,
      borderRadius: v("radius"), color: v("text-secondary-raised"), whiteSpace: "pre", overflow: "hidden" }}>
      {lines.join("\n")}
    </div>
  );
}
function Quote({ children }) {
  return <div style={{ borderLeft: `${v("md-quote-bar-width")} solid ${v("md-quote-bar")}`, margin: "0.5em 0 1em", padding: `0.1em ${v("space-md")}`, color: v("md-quote-fg") }}>{children}</div>;
}
function Table({ head, rows, wide }) {
  const cell = { border: `${v("border-width")} solid ${v("md-table-border")}`, padding: `${v("md-table-cell-padding-y")} ${v("md-table-cell-padding-x")}`, textAlign: "left", whiteSpace: wide ? "nowrap" : undefined };
  return (
    <div style={{ margin: "0 0 1em", overflow: "hidden" }}>
      <table style={{ borderCollapse: "collapse", background: v("md-table-row-bg"), fontSize: "1em", lineHeight: LEADING }}>
        <thead><tr>{head.map((h) => <th key={h} style={{ ...cell, background: v("md-table-header-bg"), color: v("md-table-header-fg"), fontWeight: v("font-weight-semibold") }}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} style={{ background: i % 2 ? v("md-table-row-bg-zebra") : undefined }}>{r.map((c, j) => <td key={j} style={{ ...cell, color: v("md-table-cell-fg"), ...(j === 0 ? mono : {}) }}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
// The desktop's failed image box, drawn by the bundled script in place of an image that did not load: a dashed danger
// edge on the code ground, the image glyph, the words and the address.
function ImageFailed({ src, t = s }) {
  return (
    <div style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: v("space-xs"), maxWidth: "100%", boxSizing: "border-box", margin: `0 ${v("space-xs")} ${v("space-xs")} 0`,
      padding: `${v("space-xs")} ${v("space-sm")}`, border: `${v("border-width")} dashed ${v("accent-danger")}`, borderRadius: v("radius"), background: v("md-code-bg") }}>
      <span style={{ display: "inline-flex", color: v("accent-danger-raised") }}><Icon name="image" size={v("icon-size-md")} /></span>
      <span style={{ color: v("accent-danger-raised"), fontWeight: v("font-weight-semibold") }}>{t("doc_image_failed")}</span>
      <span style={{ ...mono, color: v("text-muted-raised"), wordBreak: "break-all" }}>{src}</span>
    </div>
  );
}
// Math and diagrams are drawn by the bundled KaTeX and mermaid, which the gallery does not run: a stand-in marks their box.
function Stand({ label, style }) {
  return (
    <div style={{ boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: v("space-sm"), background: v("bg-sidebar"),
      border: `${v("border-width")} dashed ${v("border-control")}`, fontFamily: v("font-ui"), fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), color: v("text-secondary"), ...style }}>{label}</div>
  );
}

// The document's bed: the desktop document's focused bed, under the column. The column is at most 640 wide, in the
// middle of a wider screen. Its inset is space-sm above and below and the page's 16 at the sides, so the text starts
// where the title row's text starts. Nothing in it scrolls sideways: a wide table or code block scrolls in its own box.
function Bed({ children, style }) {
  return (
    <div style={{ flex: 1, background: v("md-doc-bg") }}>
      <div style={{ ...body, boxSizing: "border-box", maxWidth: v("size-640"), margin: "0 auto", padding: `${v("space-sm")} ${v("android-popup-padding-x")}`, ...style }}>{children}</div>
    </div>
  );
}

// The README sample, rendered. images: what each image in it became, failed boxes or nothing; the first sample has none.
function Readme({ images = null, t = s }) {
  return (
    <Bed>
      <H n={1} first>Tasty</H>
      <p style={para}>A terminal for working on remote hosts. Build it with <Code>cargo build --release</Code>, then read the <Link>build notes</Link> for each platform.</p>
      {images && <div style={para}>{images}</div>}
      <H n={2}>Build</H>
      <ol style={{ ...para, paddingLeft: "1.5em" }}>
        <li>Install the Rust toolchain.</li>
        <li>Clone the repository and run the build from its folder.</li>
      </ol>
      <Pre lines={["cargo build --release", "./target/release/tasty"]} />
      <H n={3}>Settings</H>
      <Table head={["Key", "Default"]} rows={[["font.size", "13"], ["theme", "mocha"], ["shell", "auto"]]} />
      <Quote>Settings change when the file is saved.</Quote>
      <ul style={{ ...para, paddingLeft: "1.5em" }}>
        <li>Remote hosts are read from SSH config.</li>
        <li>See <Link>{FILE_LINK}</Link> for the steps.</li>
      </ul>
    </Bed>
  );
}

const failedImages = (list, t = s) => list.map((src) => <ImageFailed key={src} src={src} t={t} />);

// The document viewer page. name and path: the file. bands: over the document. children: what takes the document's
// place. The title row has no action: the request gives the viewer none.
export function DocPage({ name = README.name, path, bands = null, children, t = s }) {
  return (
    <PageFrame title={name} sub={path || `${FOLDER}/${name}`} path>
      {bands}
      {children || <Readme t={t} />}
    </PageFrame>
  );
}

// The bands. kinds: the kinds observed, in the fixed order of ALL_KINDS. The bands sit under the title row, over the
// document, in this order: blocked, emptied, a refused link. Each can be closed.
function BlockedBand({ kinds, t = s }) {
  const lines = ALL_KINDS.filter((k) => kinds.includes(k));
  return (
    <Band tone="warning" title={t("doc_blocked_title")} text={t("doc_blocked_body")} closable
      detail={<div style={{ display: "flex", flexDirection: "column", fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), color: v("text-secondary") }}>{lines.map((k) => <span key={k}>{t(k)}</span>)}</div>} />
  );
}
const emptiedBand = (t = s) => <Band tone="warning" title={t("doc_emptied_title")} text={t("doc_emptied_body", SUB_FILES, SUB_BYTES)} closable />;
const refusedBand = (t = s) => <Band tone="info" text={t("doc_link_refused", OTHER_LINK)} closable />;
const blockedKinds = BLOCKED.map(([, k]) => k);

// The external link confirmation, over the document. The whole address, in mono, breaks anywhere.
export function LinkConfirm({ address = WEB_LINK, lang, t = s }) {
  return (
    <OverPage lang={lang} title={t("doc_link_title")} page={<DocPage t={t} />} actions={<ConfirmActions cancel={t("btn_cancel")} ok={t("doc_link_ok")} />}>
      <div style={{ display: "flex", flexDirection: "column", gap: v("space-sm"), fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), color: v("text-primary") }}>
        <span>{t("doc_link_body")}</span>
        <span style={{ ...mono, color: v("text-secondary"), overflowWrap: "anywhere" }}>{address}</span>
      </div>
    </OverPage>
  );
}

const one = (label, props) => <FrameButton block primary label={label} {...props} />;
const remote = (lines = STDERR) => <RemoteText label={s("text_from_remote")} lines={lines} />;
const details = (line) => <RemoteText label={s("text_details")} lines={[line]} />;
const receiving = (value, amount, t = s) => <ProgressBlock title={t("recv_title")} value={value} body={amount} actions={<FrameButton block label={t("btn_cancel")} />} />;
const recvLarge = (t = s) => receiving(LARGE[3], t("recv_amount_known", LARGE[2], LARGE[1]), t);

// The states while the document is received, as the image viewer draws them. [frame, label, kind, props, name].
// kind: "progress" a ProgressBlock, "replace" a Replace, both in the document's place; "band" a band over the receiving
// block, which stays. name: the file, when not the large document.
const RECEIVING_STATES = [
  ["doc-conn-opening", "Reopening after Reconnect or Try again", "progress", { title: s("conn_opening", "build-box"), actions: <FrameButton block label={s("btn_cancel")} /> }],
  ["doc-conn-queued", "Reopening, in line behind another screen", "progress",
    { title: s("conn_queued_title"), body: s("conn_queued_body", s("conn_owner_git"), "build-box"), actions: <><FrameButton block label={s("btn_cancel")} /><FrameButton block label={s("btn_cancel_other")} /></> }],
  ["doc-conn-background", "Closed in the background while receiving: reopens once on return and receives again", "replace", { tone: "info", title: s("conn_reopenable_title"), body: s("conn_background_body") }],
  ["doc-receiving-no-network", "No network, waiting: a band over the receiving block, which keeps its last progress", "band", { tone: "warning", title: s("conn_no_network_title"), text: s("conn_no_network_wait") }],
  ["doc-receiving-maybe-lost", "May be lost: the hint band over the receiving block, no button", "band", { tone: "warning", text: s("conn_maybe_lost_band") }],
  ["doc-conn-no-network-closed", "No network, closed: Reconnect waits for a network", "replace", { tone: "warning", title: s("conn_no_network_title"), body: s("conn_no_network_closed"), actions: one(s("btn_reconnect"), { disabled: true }) }],
  ["doc-conn-network-back", "Network back: can reconnect", "replace", { tone: "info", title: s("conn_reopenable_title"), body: s("conn_network_back_body"), actions: one(s("btn_reconnect")) }],
  ["doc-conn-network-changed", "Network changed", "replace", { tone: "warning", title: s("conn_network_changed_title"), actions: one(s("btn_reconnect")) }],
  ["doc-conn-session-lost", "Session lost while receiving", "replace", { tone: "error", title: s("conn_session_lost_title"), actions: one(s("btn_reconnect")) }],
  ["doc-conn-channel-failed", "Channel refused", "replace", { tone: "error", title: s("conn_channel_failed_title"), body: s("conn_channel_failed_body"), actions: one(s("btn_try_again")) }],
  ["doc-conn-no-signal", "App state signal missing", "replace", { tone: "error", title: s("conn_no_signal_title"), body: s("conn_no_signal_body"), actions: one(s("btn_try_again")) }],
  ["doc-conn-host-gone", "Host deleted while reopening", "replace", { tone: "error", title: s("conn_profile_gone_title"), actions: one(s("btn_go_remote")) }],
  ["doc-conn-auth", "An SSH cause, here authentication: the others as Explorer's frames of the same names", "replace", { tone: "error", title: s("conn_auth_failed"), detail: remote(["dev@build.example.com: Permission denied (publickey)."]), actions: one(s("btn_try_again")) }],
  ["doc-conn-failed", "Could not connect", "replace", { tone: "error", title: s("conn_failed", "build-box"), detail: remote(), actions: one(s("btn_try_again")) }],
  ["doc-sftp-permission", "SFTP: permission denied", "replace", { tone: "error", title: s("file_permission_denied") }],
  ["doc-sftp-not-found", "SFTP: the file is gone since it was listed", "replace", { tone: "error", title: s("file_not_found") }],
  ["doc-sftp-lost", "SFTP connection lost while receiving: Reconnect receives again", "replace", { tone: "error", title: s("file_lost"), actions: one(s("btn_reconnect")) }],
  ["doc-sftp-timeout", "SFTP: no answer in time", "replace", { tone: "error", title: s("file_timeout", 10), actions: one(s("btn_try_again")) }],
  ["doc-sftp-other", "SFTP: other, with a code", "replace", { tone: "error", title: s("file_other", "4"), detail: remote(["Failure"]) }],
  ["doc-sftp-other-no-code", "SFTP: other, no code: not called a disconnect", "replace", { tone: "error", title: s("file_other_no_code"), detail: details("unexpected end of stream"), actions: one(s("btn_reconnect")) }],
];
const receivingFrame = ([name, label, kind, props]) => (
  <View key={name} name={name} label={label}>
    <Phone>
      <DocPage name={LARGE[0]} bands={kind === "band" ? <Band {...props} /> : null}>
        {kind === "band" ? recvLarge() : kind === "progress" ? <ProgressBlock {...props} /> : <Replace {...props} />}
      </DocPage>
    </Phone>
  </View>
);

// The length-sensitive spots of the viewer in one language: both bands with every kind, the refused link band, the
// failed image words inside a document, the link confirmation with a long address, receiving and the two failures.
const tr = (lang) => (key, ...args) => sIn(SAMPLES, lang, key, ...args);
function DocPages({ lang }) {
  const t = tr(lang);
  return (
    <>
      <Phone lang={lang}>
        <DocPage t={t} bands={<><BlockedBand kinds={ALL_KINDS} t={t} />{emptiedBand(t)}{refusedBand(t)}</>}>
          <Readme t={t} images={failedImages(BLOCKED.map(([src]) => src), t)} />
        </DocPage>
      </Phone>
      <LinkConfirm lang={lang} t={t} address={LONG_LINK} />
      <Phone lang={lang}><DocPage t={t} name={LARGE[0]}>{recvLarge(t)}</DocPage></Phone>
      <Phone lang={lang}><DocPage t={t} name={TRACE.name}>{receiving(null, t("recv_amount_unknown", "2.6 MiB"), t)}</DocPage></Phone>
      <Phone lang={lang}><DocPage t={t} name={TRACE.name}><Replace tone="error" title={t("recv_over_title")} body={t("recv_over_body_doc", DOC_LIMIT)} /></DocPage></Phone>
      <Phone lang={lang}><DocPage t={t} name="diagram.svg"><Replace tone="error" title={t("doc_failed_title")} body={t("doc_failed_body", "svg")} /></DocPage></Phone>
    </>
  );
}

// The heading ladder and the blocks the README does not hold, on one bed: the D15 values side by side.
function StyleSheet() {
  return (
    <Bed>
      {[1, 2, 3, 4, 5, 6].map((n) => <H key={n} n={n} first={n === 1}>Heading {n}</H>)}
      <p style={para}>Body text at the body size. <strong style={{ color: v("text-primary"), fontWeight: v("font-weight-semibold") }}>Strong</strong>, <em>emphasis</em>, <Link>a link</Link> and <Code>inline code</Code>.</p>
      <Quote>A quote, one step down in ink.<Quote>A quote inside it.</Quote></Quote>
      <Stand label="Math, drawn by KaTeX: inline at 1.21 em of the body, display math centred in its own line" style={{ margin: "0 0 1em", minHeight: v("size-48") }} />
      <Stand label="A diagram, drawn by mermaid: its dark theme on Mocha, its default theme on Latte, at most the column's width" style={{ margin: "0 0 1em", minHeight: v("size-96") }} />
      <div style={{ height: 0, borderTop: `${v("border-width")} solid ${v("md-rule")}`, margin: `${v("space-md")} 0` }} />
      <p style={para}>Text after a rule.</p>
    </Bed>
  );
}

// A table and a code block wider than the column: each is cut at the column's edge and scrolls sideways in its own box.
function WideBlocks() {
  return (
    <Bed>
      <Table wide head={["Key", "Default", "What it sets"]} rows={[["remote.sftp.timeout", "10", "Seconds Tasty waits for one SFTP answer"], ["remote.viewer.ask", "1.0 MiB", "Size over which a document is asked for first"]]} />
      <Pre lines={["ssh -o ProxyJump=gateway.example.com -o StrictHostKeyChecking=yes dev@build.example.com 'git -C /home/dev/work/tasty status'"]} />
    </Bed>
  );
}

export function RemoteDocsSection() {
  return (
    <Section id="remote-docs" title="Document viewer">
      <div>
        <Spec id="remote-doc" title="Document viewer" when={COPY.remoteDocWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: a Markdown document"><Phone><DocPage /></Phone></Cluster>
            <Cluster label="Tablet: the column stays at most 640 wide"><Phone width={TABLET} height={TABLET_HEIGHT}><DocPage /></Phone></Cluster>
          </Stage>
          <Views>
            <View name="doc-html" label="An HTML document: its own styles on the WebView's white ground">
              <Phone><DocPage name={SITE.name}><Stand label="The page as its own styles draw it, on the WebView's white ground with the WebView's 8 margin, unless the document sets them. Tasty adds no style" style={{ flex: 1 }} /></DocPage></Phone>
            </View>
            <View name="doc-svg" label="An SVG document: drawn without scripts on the same white ground">
              <Phone><DocPage name={LOGO.name}><Stand label="The drawing at its own size from the top left, on the WebView's white ground. Tasty adds no style" style={{ flex: 1 }} /></DocPage></Phone>
            </View>
            <View name="doc-link-confirm" label="A web link was tapped: the whole address, then the browser"><LinkConfirm /></View>
            <View name="doc-link-confirm-long" label="A long address: shown whole, broken anywhere"><LinkConfirm address={LONG_LINK} /></View>
            <View name="doc-link-file" label="A link to a Markdown file of the same remote: it opens in the viewer (decided 2026-12-04, C20). Back to the document is recommended before the C20 answer">
              <Phone><DocPage name="remote-setup.md" path={`${FOLDER}/${FILE_LINK}`}><Stand label={`${FILE_LINK}, drawn as any Markdown document`} style={{ flex: 1 }} /></DocPage></Phone>
            </View>
            <View name="doc-link-refused" label="A link of a kind the viewer does not open, such as ssh: not opened, an info band (recommended before the C20 answer)">
              <Phone><DocPage bands={refusedBand()} /></Phone>
            </View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Title row", "Back, the file's name cut at its end, and under it the file's whole path in mono cut at its start, as on the image viewer. No action: the request gives the viewer none, so there is no reload, find or share"],
              ["Document", "Everything under the title row and the bands, in a WebView that scrolls up and down. A Markdown document is drawn with Tasty's document style below; an HTML or SVG document with its own"],
              ["Bands", "Under the title row, over the document, in this order: what was blocked, what was left empty, a refused link (recommended before the C20 answer). They push the document down and do not cover it; the document keeps its scroll. Each can be closed. When a closed band shows again is a proposal, still asked (question 8): only when a new kind is added to it"],
              ["Blocked", `${s("doc_blocked_title")}. The kinds the app observed, one line each, in a fixed order: ${ALL_KINDS.map((k) => s(k)).join("; ")}. No count, even of what was observed: a request the WebView refused on its own never reaches the app, so a count would read as all of them. A request the app did not observe adds nothing: with none observed, there is no band (doc-maybe-blocked)`],
              ["Left empty", `${s("doc_emptied_title")}, with both limits, ${SUB_FILES} files and ${SUB_BYTES}, whichever was passed. The document stays; every file it asks for after that gets an empty answer`],
              ["An image that did not load", `Inside a Markdown document, the desktop's failed image box in the image's place: ${s("doc_image_failed")}, the image glyph and the address as the document gives it. A blocked image and an emptied one look the same; the bands say why. An HTML or SVG document shows what the WebView shows for a missing image`],
              ["Web link", `A tap on an http or https link opens a confirmation over the document: ${s("doc_link_title")}, ${s("doc_link_body")}, the whole address in mono, breaking anywhere, so a long one is read to its end. ${s("btn_cancel")} closes it; ${s("doc_link_ok")} hands the address to the device's browser and the viewer stays. The WebView itself never leaves the document`],
              ["Other links", "Each kind of link has its own rule, in the link table below. Its rows are read from the top, and the first that matches a link applies. Links in an HTML or SVG document follow the same rows as in Markdown. That a file of the same remote with a viewer opens in that viewer is decided (2026-12-04, C20); the rest of the table is recommended before the C20 answer"],
              ["Scripts", "HTML and SVG run none, and the page says nothing about it: there is no button to allow them. A Markdown document runs only Tasty's bundled scripts, for code, math and diagrams"],
              ["Zoom", "A proposal, still asked (question 2): no pinch zoom on a Markdown document, whose text follows the font size setting; an HTML or SVG document wider than the screen opens fitted to the width, and two fingers zoom it, as a phone browser does"],
            ]} />
          <SpecTable head={["Link", "A tap", "Status"]}
            rows={[
              ["http, https", "The existing rule: the whole address in a confirmation, then the device's browser; the viewer stays (doc-link-confirm)", "Drawn"],
              ["A heading of this document: #name, or the document's own path with #name", `Scrolls to the heading. A name with no heading: nothing moves, and an info band says ${s("file_not_found")} with the link`, "Recommended before the C20 answer"],
              ["This document with no #name: its own path, or a lone #", "Scrolls to the top", "Recommended before the C20 answer"],
              ["A file of the same remote with a viewer (Markdown, HTML, SVG, an image)", "Opens in its viewer (doc-link-file)", "Decided 2026-12-04 (C20)"],
              ["The same link, how it opens", "Paths are read from the document's folder, or from / when they start with it. The size confirmation and the over the limit band show over the document, then the viewer receives it. A #name after the path scrolls there once it is shown. Back returns to the document where it was", "Recommended before the C20 answer"],
              ["A special file of the same remote, such as a socket or a device, as Explorer marks it", `Not opened: the band for a file with no viewer, ${s("explorer_unsupported_band", "the file")}`, "Recommended before the C20 answer"],
              ["A file of the same remote with no viewer", `Not opened. The band Explorer shows for it: ${s("explorer_unsupported_band", "the file")}`, "Recommended before the C20 answer"],
              ["A folder of the same remote", "Opens Explorer at that folder; Back returns to the document", "Recommended before the C20 answer"],
              ["A path that is not there or cannot be read", "Not opened. An error band with the SFTP failure's words, as Explorer gives them, and the link as the document gives it", "Recommended before the C20 answer"],
              ["While Tasty finds out what a path is", "Nothing on the screen changes", "Recommended before the C20 answer"],
              ["When finding that out ends in a connection failure", "Not opened. An error band with the connection failure's words and the link as the document gives it", "Recommended before the C20 answer"],
              ["//host/path, a web address with no scheme", "As https: the confirmation with the whole address", "Recommended before the C20 answer"],
              ["mailto:, tel:, sms:", "A confirmation like the web link's, then the device's app for it; the viewer stays. Its words are set with the answer", "Recommended before the C20 answer"],
              ["javascript:, data:", `Nothing runs and nothing opens: ${s("doc_link_refused", "the link")}`, "Recommended before the C20 answer"],
              ["ssh:, sftp:, file:, content:, intent: and any other scheme", `Not opened: ${s("doc_link_refused", OTHER_LINK)} (doc-link-refused)`, "Recommended before the C20 answer"],
            ]} />
          <Prose k="remoteDocNote" />
        </Spec>

        <Spec id="remote-doc-style" title="Document viewer: Markdown style" when={COPY.remoteDocStyleWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: the heading ladder, quotes, math and a diagram"><Phone><DocPage name="style.md"><StyleSheet /></DocPage></Phone></Cluster>
            <Cluster label="Phone: a wide table and code block scroll in their own box"><Phone><DocPage name="settings.md"><WideBlocks /></DocPage></Phone></Cluster>
          </Stage>
          <SpecTable head={["Element", "Android value", "From"]} mono={[1]}
            rows={[
              ["Bed", "md-doc-bg: the focused document bed, Mocha black, Latte white. Tables take the focused row and zebra fills", "Desktop, focused: the viewer is the page in front, so its bed does not change"],
              ["Column", "Inset space-sm above and below, android-popup-padding-x (16) at the sides; at most size-640 wide, in the middle", "Android: the desktop inset is space-sm and space-md, with no width limit"],
              ["Body", "font-size-max (14), leading 1.6, ink md-doc-fg, the system sans. A long word or address breaks anywhere rather than widen the page", "Android size: the desktop body is font-size-body (13). Leading and ink as desktop"],
              ["Font size setting", "The WebView's text zoom follows the system font size, so every size here scales as an sp does", "Android"],
              ["Headings", "h1 to h6: 20, 18.8, 17.6, 16.4, 15.2 and 14, semibold, text-primary, margin 1 em above and 0.5 em below", "Desktop ladder, from prose-h1 to the Android body"],
              ["14 sp cap", "The cap is for app chrome. The body sits at it; headings, math and diagrams are document content and go above it, as on desktop", "Desktop rule: prose-h1 is content"],
              ["Links", "accent-primary-raised, underlined", "Desktop"],
              ["Strong", "text-primary, semibold", "Desktop"],
              ["Lists", "Indent 1.5 em; a task box 0.4 em before its text", "Desktop"],
              ["Inline code", "Mono at the body size, md-code-bg, radius, padding 0.1 em and 0.35 em", "Desktop"],
              ["Code block", "Mono at the body size, md-code-bg, a 1 border of md-code-border, radius, padding space-sm, ink text-secondary-raised. Colours of the desktop's highlight map: keyword mauve, string green, title blue, number peach, type yellow, tag teal, variable lavender, built-in red, comment text-muted-raised in italic. A long line scrolls inside the block. No copy button", "Desktop, less the copy button, which the request does not give; the raised inks for the code ground in Latte are Android's"],
              ["Quote", "A 2 bar of md-quote-bar, margin 0.5 em above and below, padding 0.1 em and space-md, ink md-quote-fg. A quote inside a quote takes its own bar", "Desktop"],
              ["Table", "Grid md-table-border, header md-table-header-bg and -fg, cells md-table-cell-fg, padding md-table-cell-padding-y and -x, every second row md-table-row-bg-zebra. Wider than the column: it scrolls sideways in its own box", "Desktop; the sideways scroll is Android's"],
              ["Rule", "A 1 line of md-rule, space-md above and below", "Desktop"],
              ["Image", "At most the column's width. One that did not load: the failed image box, its words in accent-danger-raised and its address in text-muted-raised", "Desktop; the raised inks for the code ground in Latte are Android's"],
              ["Math", "KaTeX's own style and fonts, bundled; inline math at 1.21 em of the body, display math in its own line, scrolling sideways when wider than the column", "Desktop, with the sideways scroll"],
              ["Diagram", "mermaid, dark theme on Mocha and default on Latte, at most the column's width", "Desktop"],
              ["HTML and SVG", "No Tasty style. Ground: the WebView's white, under the document's own; margins: the WebView's own (8 for an HTML body, none for an SVG). The WebView does not darken them", "Android: a page written for a white ground stays readable"],
            ]} />
          <Prose k="remoteDocStyleNote" />
        </Spec>

        <Spec id="remote-doc-states" title="Document viewer: receiving, limits and resources" when={COPY.remoteDocStatesWhen}>
          <Views>
            <View name="doc-receiving" label="Receiving, size known: asked for first, as it is over 1.0 MiB"><Phone><DocPage name={LARGE[0]}>{recvLarge()}</DocPage></Phone></View>
            <View name="doc-receiving-unknown" label="Receiving, size unknown: no confirmation, the amount alone"><Phone><DocPage name={TRACE.name}>{receiving(null, s("recv_amount_unknown", "2.6 MiB"))}</DocPage></Phone></View>
            <View name="doc-over-limit" label="Stopped while receiving: past the 8.0 MiB limit"><Phone><DocPage name={TRACE.name}><Replace tone="error" title={s("recv_over_title")} body={s("recv_over_body_doc", DOC_LIMIT)} /></DocPage></Phone></View>
            <View name="doc-failed" label="The content cannot be opened as its extension says"><Phone><DocPage name="diagram.svg"><Replace tone="error" title={s("doc_failed_title")} body={s("doc_failed_body", "svg")} /></DocPage></Phone></View>
            <View name="doc-blocked" label="Blocked: the kinds of the three images the document asked for">
              <Phone><DocPage bands={<BlockedBand kinds={blockedKinds} />}><Readme images={failedImages(BLOCKED.map(([src]) => src))} /></DocPage></Phone>
            </View>
            <View name="doc-maybe-blocked" label="Refused where the app could not see it: no band and no count">
              <Phone><DocPage /></Phone>
            </View>
            <View name="doc-emptied" label="Past 64 files: the rest left empty">
              <Phone><DocPage bands={emptiedBand()}><Readme images={failedImages(EMPTIED)} /></DocPage></Phone>
            </View>
            <View name="doc-blocked-emptied" label="Both bands: blocked first, then left empty">
              <Phone><DocPage bands={<><BlockedBand kinds={blockedKinds} />{emptiedBand()}</>}><Readme images={failedImages([...BLOCKED.map(([src]) => src), ...EMPTIED])} /></DocPage></Phone>
            </View>
            <View name="doc-shown-lost" label="The connection is lost after the document is shown: it stays; images still to load count as could not be read (a proposal until question 3 is answered)">
              <Phone><DocPage bands={<BlockedBand kinds={["doc_blocked_read"]} />}><Readme images={failedImages(["shots/split-view.png"])} /></DocPage></Phone>
            </View>
          </Views>
          <Views>
            {RECEIVING_STATES.map(receivingFrame)}
            <View name="doc-conn-cancelled" label="Reopening cancelled: closes the viewer and returns to the screen that opened it, with no band, here Explorer (decided 2026-12-04, C11)">
              <Phone><ExplorerPage /></Phone>
            </View>
          </Views>
          <SpecTable head={["State", "Frame", "Words", "Buttons"]} mono={[1, 2]}
            rows={[
              ["Receiving", "doc-receiving, doc-receiving-unknown", "recv_title, recv_amount_known, recv_amount_unknown", `${s("btn_cancel")}, which does what Back does: as the image viewer, still asked (L3a question 5)`],
              ["Size confirmation, over the limit, size unknown", `As S7: explorer-size-confirm-doc (over ${DOC_ASK}), explorer-over-limit-doc (over ${DOC_LIMIT}); no size: doc-receiving-unknown`, "size_confirm_title, size_confirm_body_doc, size_confirm_ok, size_over_title, size_over_body_doc", "Before receiving, in Explorer: Cancel and Open on the confirmation; Close on the over-the-limit band, as on every Explorer band. The viewer does not open"],
              ["Past the limit while receiving", "doc-over-limit: a Replace in the viewer, in the receiving block's place", "recv_over_title, recv_over_body_doc", "None on the Replace: Back closes the viewer and returns to the screen that opened it: Explorer, or the document when a link opened it"],
              ["Cannot be opened", "doc-failed", "doc_failed_title, doc_failed_body", "None"],
              ["Blocked (observed)", "doc-blocked, doc-blocked-emptied", "doc_blocked_title, doc_blocked_body, doc_blocked_web and the five other kinds, doc_image_failed", "Close on the band"],
              ["Blocked where the app could not see", "doc-maybe-blocked", "None", "None"],
              ["Subresources past the limit", "doc-emptied, doc-blocked-emptied", "doc_emptied_title, doc_emptied_body, doc_image_failed", "Close on the band"],
              ["External link", "doc-link-confirm, doc-link-confirm-long", "doc_link_title, doc_link_body, doc_link_ok", "Cancel and Open"],
              ["A link to a file of the same remote with a viewer", "doc-link-file: it opens in its viewer (decided 2026-12-04, C20). The confirmation and limits over the document, and Back to the document, are recommended before the C20 answer", "As opening from Explorer", "As opening from Explorer"],
              ["A link of a kind the viewer does not open (recommended before the C20 answer)", "doc-link-refused", "doc_link_refused", "Close on the band"],
              ["Opening, another connection in front", "doc-conn-opening, doc-conn-queued", "conn_opening, conn_queued_title, conn_queued_body", "Cancel; Cancel other when in line"],
              ["Cancelled", "doc-conn-cancelled: Cancel while reopening closes the viewer and returns to the screen that opened it: Explorer, or the document when a link opened it. No band (decided 2026-12-04, C11)", "None", "None: the viewer is closed"],
              ["Closed in the background", "doc-conn-background", "conn_reopenable_title, conn_background_body", "None: reopens once on return"],
              ["No network, waiting", "doc-receiving-no-network: a band over the receiving block", "conn_no_network_title, conn_no_network_wait", "None on the band; the block keeps Cancel"],
              ["May be lost (hint)", "doc-receiving-maybe-lost: the hint band over the receiving block", "conn_maybe_lost_band", "None on the band; the block keeps Cancel"],
              ["No network, closed", "doc-conn-no-network-closed", "conn_no_network_title, conn_no_network_closed", "Reconnect, not available until a network is back"],
              ["Network back, network changed", "doc-conn-network-back, doc-conn-network-changed", "conn_reopenable_title, conn_network_back_body, conn_network_changed_title", "Reconnect"],
              ["Session lost, SFTP connection lost", "doc-conn-session-lost, doc-sftp-lost", "conn_session_lost_title, file_lost", "Reconnect"],
              ["Channel refused, app state signal missing", "doc-conn-channel-failed, doc-conn-no-signal", "conn_channel_failed_title, conn_channel_failed_body, conn_no_signal_title, conn_no_signal_body", "Try again"],
              ["Host deleted", "doc-conn-host-gone", "conn_profile_gone_title", "Go to Remote"],
              ["SSH causes", "doc-conn-auth, doc-conn-failed; the others as the Explorer frames of the same names", "conn_auth_failed, conn_failed and the rest", "As Explorer: Try again, or the permission button of the local network causes"],
              ["SFTP: permission denied, not found, other with a code", "doc-sftp-permission, doc-sftp-not-found, doc-sftp-other", "file_permission_denied, file_not_found, file_other", "None"],
              ["SFTP: no answer in time", "doc-sftp-timeout", "file_timeout", "Try again"],
              ["SFTP: other, no code", "doc-sftp-other-no-code", "file_other_no_code", "Reconnect"],
              ["SFTP: refused, ended before SFTP, host not registered, SSH not set up", "As explorer-file-subsystem, -ended, -unknown-target, -no-setup, in the document's place", "file_subsystem, file_ended, file_unknown_target, file_no_setup", "None"],
              ["After the document is shown", "doc-shown-lost: the document stays; a connection state does not replace it (a proposal until question 3 is answered)", "doc_blocked_read for what could not be read", "Close on the band"],
            ]} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Form", "As the image viewer: a state that stops the transfer takes the receiving block's place, as a progress block or a Replace; waiting for a network and the hint that the connection may be lost are bands over the receiving block, which stays. Reconnect and Try again receive the document again"],
              ["Once shown", "A proposal until question 3 is answered: the document stays whatever happens to the connection. What it still loads, such as an image further down, goes through the same connection; a read that fails is a blocked kind, Files that could not be read"],
            ]} />
          <Prose k="remoteDocStatesNote" />
        </Spec>

        {LANGS.map(([lang, name]) => (
          <Spec key={lang} id={`remote-docs-${lang}`} title={`Document viewer words: ${name}`} when={lang === "en" ? COPY.remoteDocLanguagesWhen : undefined}>
            <Stage eager variant="column"><Cluster label={`${name}: bands, link confirmation, receiving, failures`}><div data-docs-lang={lang} style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><DocPages lang={lang} /></div></Cluster></Stage>
          </Spec>
        ))}
        <Spec id="remote-docs-languages-rules" title="Document viewer: long words">
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Title row", "The file name is one line cut at its end; the path under it is cut at its start"],
              ["Bands", "Words wrap; each kind is its own line and wraps too. The close button keeps its place"],
              ["Link confirmation", "The input popup's row, unchanged: Cancel and Open. The address is a value: it breaks anywhere and is never cut"],
              ["Failed image box", "The words and the address wrap inside the box, which is never wider than the column"],
              ["Replace and receiving block", "Title and body wrap, centred. Buttons are full width, words wrap inside"],
              ["Samples", "ja, ko and zh-Hans drafts written by Codex from the English with the desktop catalog's terms and the zh-Hans glossary; the failed image words are the desktop Markdown viewer's own. Not reviewed translations"],
            ]} />
          <Prose k="remoteDocLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
