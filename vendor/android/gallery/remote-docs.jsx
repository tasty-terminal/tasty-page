// The document viewer (S9): one Markdown, HTML or SVG file from Explorer, drawn in a WebView under the surface's head.
// What a document may load, the limits and what each state lets the user do are the product's; this section draws them
// with the parts the other remote pages use, and adds no part of its own. The Markdown style values (D15) are the desktop
// Markdown viewer's, from its document CSS, with the Android changes the tables name.
import React, { useContext } from "react";
import { Cluster, Section, Spec, Stage, View, Views } from "../../gallery/parts/specimen.jsx";
import { Icon } from "../../components/index.js";
import { Band, FrameButton, Reason, Replace } from "../parts/feedback.jsx";
import { ListPopupRow } from "../parts/list-popup.jsx";
import { ProgressBar, ProgressBlock } from "../parts/progress.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { COPY } from "./copy.js";
import { Prose, SpecTable } from "./kit.jsx";
import { LONG_STDERR, OverPage, Phone, STDERR, Surface, SurfaceFocus, TABLET, TABLET_HEIGHT, column, s } from "./remote-kit.jsx";
import { LANGS } from "./remote-languages.jsx";
import { ENTRIES, FOLDER } from "./remote-files.jsx";
import { Bar } from "../parts/tab-bar.jsx";
import { Terminal } from "./tab-bar.jsx";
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
// The links the samples tap, one of each kind in the link table. The README sample holds the web address and the file.
const WEB_LINK = "https://example.com/tasty/docs/build";
const LONG_LINK = "https://example.com/tasty/docs/remote-hosts/ssh-config?section=proxy-jump&platform=android&ref=readme-2026-11-30#through-two-hosts-with-different-users";
export const FILE_LINK = "docs/remote-setup.md";
const HEADING_LINK = "#settings";
const MISSING_LINK = "#install";
const TOP_LINK = "#";
const SELF_LINK = "./README.md#settings";
const NO_VIEWER_LINK = "dist/tasty-linux.tar.gz";
const FOLDER_LINK = "docs/";
const APP_LINK = "mailto:dev@example.com";
const OTHER_LINK = "ssh://dev@build.example.com";
const GONE_LINK = "docs/old-setup.md";
// The rows of the list a tapped link opens, by kind, in order. Decided 2026-12-04 (C20): every link opens this list.
const LINK_ROWS = {
  target: ["doc_link_go_target", "doc_link_copy"],
  targetPath: ["doc_link_go_target", "doc_link_show_explorer", "doc_link_copy", "doc_link_copy_path"],
  top: ["doc_link_go_top", "doc_link_copy"],
  topPath: ["doc_link_go_top", "doc_link_show_explorer", "doc_link_copy", "doc_link_copy_path"],
  web: ["doc_link_open_browser", "doc_link_copy"],
  app: ["doc_link_open_app", "doc_link_copy"],
  other: ["doc_link_copy"],
  file: ["doc_link_open", "doc_link_show_explorer", "doc_link_copy", "doc_link_copy_path"],
  folder: ["doc_link_open_explorer", "doc_link_copy", "doc_link_copy_path"],
  failed: ["doc_link_copy", "doc_link_copy_path"],
};
// The images the README sample asks for, each with the kind it is blocked as. The band lists the kinds of exactly these.
// An image blocked as a kind known when the document is drawn shows the failed image box with its address; one that
// fails while it loads shows the failed image cell (RENDER_KINDS).
const BLOCKED = [
  ["https://img.example.com/badge/build-passing.svg", "doc_blocked_web"],
  ["../../shared/logo.png", "doc_blocked_outside"],
  ["shots/split-view.png", "doc_blocked_read"],
];
const ALL_KINDS = ["doc_blocked_web", "doc_blocked_scheme", "doc_blocked_outside", "doc_blocked_unverified", "doc_blocked_type", "doc_blocked_read"];
// The kinds known from the address alone, when the document is drawn. The others, and an image left empty or lost with
// the connection, are known only once the image is asked for.
const RENDER_KINDS = ["doc_blocked_web", "doc_blocked_scheme", "doc_blocked_outside", "doc_blocked_type"];
// What the emptied frames show: the images past the 64th file are left empty, drawn as failed image cells.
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
// The row fills are the focused ones in both focus states. The document runs no script and is not loaded again on a
// change of focus, so only the bed behind it changes; the desktop swaps the fills, the document here cannot.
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
// The desktop's failed image box: a dashed danger edge on the code ground, the image glyph, the words and the address.
// The desktop's bundled script draws it; the Android Markdown runs no script, so it is written into the document as it
// is drawn, and only for an image whose failure is known then (RENDER_KINDS). Its words and address wrap inside it.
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
// Tasty's placeholder image for an HTML or SVG document: the image a visual request lost with the connection gets in
// answer. It has no size and no ratio of its own, so it takes the size the document gives the place: an img box, an SVG
// image, or a background area whatever its size, cover, contain or repeat. It is the code ground with a dashed danger
// edge, and the image glyph in an android-doc-placeholder-cell cell repeated from its top left, so any part of it at
// least one cell wide and high shows a whole glyph, even when the document crops, repeats or moves it. It has no words,
// as the document sets the box and words may not fit it. It fills the place the document drew. A Markdown document
// gets the same drawing as the failed image cell (ImageCell), which is one cell when the document gives no size.
const PLACEHOLDER_CELLS = 24;
function ImagePlaceholder() {
  return (
    <div style={{ position: "absolute", inset: 0, boxSizing: "border-box", overflow: "hidden", display: "grid", gridTemplateColumns: `repeat(auto-fill, ${v("android-doc-placeholder-cell")})`,
      gridAutoRows: v("android-doc-placeholder-cell"), background: v("md-code-bg"), border: `${v("border-width")} dashed ${v("accent-danger")}`, borderRadius: v("radius"), color: v("accent-danger-raised") }}>
      {Array.from({ length: PLACEHOLDER_CELLS }, (_, i) => (
        <span key={i} style={{ display: "flex", alignItems: "center", justifyContent: "center" }}><Icon name="image" size={v("icon-size-lg")} /></span>
      ))}
    </div>
  );
}
// The failed image cell: Tasty's placeholder image answered for an image of a Markdown document that fails while it
// loads. The answer is an image, whose words could not wrap or follow the font size setting, so it has none: one
// android-doc-placeholder-cell square when the document gives the image no size. Given a size, it fills it as in HTML.
function ImageCell() {
  return <span style={{ position: "relative", display: "inline-block", width: v("android-doc-placeholder-cell"), height: v("android-doc-placeholder-cell"), verticalAlign: "bottom", margin: `0 ${v("space-xs")} ${v("space-xs")} 0` }}><ImagePlaceholder /></span>;
}
// A place in the sample HTML document, sized by the document's own style: the placeholder fills it. children: what the
// document draws over the place, such as a card's title over its lost background.
function DocPlace({ style, children }) {
  return <div style={{ position: "relative", flex: "none", ...style }}><ImagePlaceholder />{children}</div>;
}
// Math and diagrams are drawn by the bundled KaTeX and mermaid, which the gallery does not run: a stand-in marks their box.
export function DocStand({ label, style }) {
  return (
    <div style={{ boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", textAlign: "center", padding: v("space-sm"), background: v("bg-sidebar"),
      border: `${v("border-width")} dashed ${v("border-control")}`, fontFamily: v("font-ui"), fontSize: v("font-size-caption"), lineHeight: v("line-height-ui"), color: v("text-secondary"), ...style }}>{label}</div>
  );
}

// The document's bed: the desktop document's, focused or not as the surface is, under the column. The column is at most 640 wide, in the
// middle of a wider screen. Its inset is space-sm above and below and the page's 16 at the sides, so the text starts
// where the head's text starts. Nothing in it scrolls sideways: a wide table or code block scrolls in its own box.
function Bed({ children, style }) {
  const focused = useContext(SurfaceFocus);
  return (
    <div style={{ flex: 1, background: v(focused ? "md-doc-bg" : "surface-markdown-unfocused-bg") }}>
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

// What each blocked image of the sample became: [src, kind] pairs. cells: images that failed while they loaded.
const failedImages = (list, t = s) => list.map(([src, kind]) => (RENDER_KINDS.includes(kind) ? <ImageFailed key={src} src={src} t={t} /> : <ImageCell key={src} />));
const failedCells = (list) => list.map((src) => <ImageCell key={src} />);

// A document viewer surface. name and path: the file. tabs: the pane's other tabs. bands: over the document. children:
// what takes the document's place. The head has no action: the request gives the viewer none. An HTML or SVG document
// paints its own ground, so its surface shows focus on the edge over the head.
export function DocPage({ name = README.name, path, tabs, focused, bands = null, children, t = s }) {
  return (
    <Surface tab={name} tabs={tabs} alias="build-box" path={path || `${FOLDER}/${name}`} focused={focused} edge={/\.(html|svg)$/.test(name)}>
      {bands}
      {children || <Readme t={t} />}
    </Surface>
  );
}

// The bands. kinds: the kinds observed, in the fixed order of ALL_KINDS. The bands sit under the head, over the
// document, in this order: blocked, emptied, the connection, the result of a link. Each can be closed, except a
// connection band while the connection opens.
function BlockedBand({ kinds, t = s }) {
  const lines = ALL_KINDS.filter((k) => kinds.includes(k));
  return (
    <Band tone="warning" title={t("doc_blocked_title")} text={t("doc_blocked_body")} closable
      detail={<div style={{ display: "flex", flexDirection: "column", fontSize: v("font-size-body"), lineHeight: v("line-height-ui"), color: v("text-secondary") }}>{lines.map((k) => <span key={k}>{t(k)}</span>)}</div>} />
  );
}
const emptiedBand = (t = s) => <Band tone="warning" title={t("doc_emptied_title")} text={t("doc_emptied_body", SUB_FILES, SUB_BYTES)} closable />;
const blockedKinds = BLOCKED.map(([, k]) => k);
// The result of a link: copied, a success band; a path that could not be followed, an error band whose title is the
// failure's words and whose text is the link as the document gives it, in mono, breaking anywhere.
const copiedBand = (key, t = s) => <Band tone="success" text={t(key)} closable />;
const LinkText = ({ link }) => <span style={{ ...mono, overflowWrap: "anywhere" }}>{link}</span>;
const linkFailedBand = (title, link) => <Band tone="error" title={title} text={<LinkText link={link} />} closable />;
// The connection band: the document's connection is gone, and a tapped link needed it. Reconnect opens the connection
// again and the document stays, so every later state is this same band, in the same place, with other words. network:
// there is one. Without one Reconnect stays in place, not available, and a reason says why.
export const linkLostBand = (link, t = s, network = true) => (
  <Band tone="error" title={t("file_lost")} text={<LinkText link={link} />} closable
    detail={!network && <Reason tone="warning">{t("conn_no_network_title")}</Reason>}
    actions={<FrameButton label={t("btn_reconnect")} disabled={!network} />} />
);
const bandButton = (t, key, props) => <FrameButton label={t(key)} {...props} />;
const bandText = (t, key, lines, open) => <RemoteText label={t(key)} lines={lines} fold={2} open={open} showAll={(n) => t("text_show_all", n)} showLess={t("text_show_less")} />;
// The states after Reconnect. Under way: the bar on the band's edge and Cancel last, no close. Ended: a close, and the
// button the same failure has on a Replace.
const RECONNECT = {
  opening: (t) => ({ tone: "info", title: t("conn_opening", "build-box"), busy: true, actions: bandButton(t, "btn_cancel") }),
  queued: (t) => ({ tone: "info", title: t("conn_queued_title"), text: t("conn_queued_body", t("conn_owner_git"), "nas"), busy: true, actions: <>{bandButton(t, "btn_cancel_other")}{bandButton(t, "btn_cancel")}</> }),
  wait: (t) => ({ tone: "warning", title: t("conn_no_network_title"), text: t("conn_no_network_wait"), busy: true, actions: bandButton(t, "btn_cancel") }),
  done: (t) => ({ tone: "success", text: t("doc_link_reconnected"), closable: true }),
  noNetwork: (t) => ({ tone: "warning", title: t("conn_no_network_title"), text: t("conn_no_network_closed"), closable: true, actions: bandButton(t, "btn_reconnect", { disabled: true }) }),
  networkBack: (t) => ({ tone: "info", title: t("conn_reopenable_title"), text: t("conn_network_back_body"), closable: true, actions: bandButton(t, "btn_reconnect") }),
  networkChanged: (t) => ({ tone: "warning", title: t("conn_network_changed_title"), closable: true, actions: bandButton(t, "btn_reconnect") }),
  failed: (t) => ({ tone: "error", title: t("conn_auth_failed"), detail: bandText(t, "text_from_remote", LONG_STDERR), closable: true, actions: bandButton(t, "btn_try_again") }),
  failedOpen: (t) => ({ tone: "error", title: t("conn_auth_failed"), detail: bandText(t, "text_from_remote", LONG_STDERR, true), closable: true, actions: bandButton(t, "btn_try_again") }),
  hostKey: (t) => ({ tone: "error", title: t("conn_host_key_unknown"), text: t("conn_host_key_unknown_body"), closable: true, actions: bandButton(t, "btn_try_again") }),
  refused: (t) => ({ tone: "error", title: t("file_subsystem"), text: t("file_subsystem_body"), closable: true }),
};
export function ReconnectBand({ state, t = s }) {
  const { busy, ...props } = RECONNECT[state](t);
  return <Band {...props} busy={busy && <ProgressBar />} />;
}
// [frame, label, state]. The document under each is the one shown before Reconnect, at the same scroll.
const RECONNECT_FRAMES = [
  ["doc-reconnect-opening", "After Reconnect: opening. The document stays, scrolls and takes taps", "opening"],
  ["doc-reconnect-queued", "In line behind another screen: its name and host, and both cancels", "queued"],
  ["doc-reconnect-no-network-wait", "No network while opening: waiting for one", "wait"],
  ["doc-reconnect-done", "Connected: the band says so until it is closed or a link's list opens. The link is not opened by itself", "done"],
  ["doc-reconnect-failed", "Authentication failed: two lines of what the remote sent, the rest behind Show all", "failed"],
  ["doc-reconnect-failed-open", "Show all opened. In the app the bands take at most half of the height under the head and scroll there", "failedOpen"],
  ["doc-reconnect-host-key", "A failure with a body and no text from others, here a host key that was not accepted", "hostKey"],
  ["doc-reconnect-no-button", "A failure another try does not mend, here an SFTP request refused: no button, only the close", "refused"],
  ["doc-reconnect-no-network", "Ended with no network: Reconnect waits for one", "noNetwork"],
  ["doc-reconnect-network-back", "A network is back, the band still there", "networkBack"],
  ["doc-reconnect-network-changed", "Ended by a change of network", "networkChanged"],
];

// The list a tapped link opens over the document (P2 list popup, unchanged): its title is the link as the document gives
// it, one line cut at its end; its rows are the kind's, in order. off: rows that cannot run for this link, disabled in place.
// bands: over the document under the list, such as the failure band of a path that could not be followed. sub: a second
// title line, for a link that needs the connection while it opens.
export function LinkList({ link, kind, off = [], bands = null, sub, lang, t = s }) {
  return (
    <OverPage kind="list" lang={lang} title={link} sub={sub} page={<DocPage t={t} bands={bands} />}>
      {LINK_ROWS[kind].map((k) => <ListPopupRow key={k} label={t(k)} disabled={off.includes(k)} />)}
    </OverPage>
  );
}

const one = (label, props) => <FrameButton block primary label={label} {...props} />;
const remote = (lines = STDERR) => <RemoteText label={s("text_from_remote")} lines={lines} />;
const details = (line) => <RemoteText label={s("text_details")} lines={[line]} />;
const receiving = (value, amount, t = s) => <ProgressBlock title={t("recv_title")} value={value} body={amount} actions={<FrameButton block label={t("btn_cancel")} />} />;
// The process that draws the document ended: a Replace in the document's place, as the other failures, with Try again.
const rendererGone = (t = s) => <Replace tone="error" title={t("doc_failed_title")} body={t("doc_renderer_gone_body")} actions={<FrameButton block primary label={t("btn_try_again")} />} />;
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

// The length-sensitive spots of the viewer in one language: both bands with every kind, the link result bands, the
// failed image words inside a document, the link lists with every row (a long address as a title), receiving and the
// three failures.
const tr = (lang) => (key, ...args) => sIn(SAMPLES, lang, key, ...args);
function DocPages({ lang }) {
  const t = tr(lang);
  return (
    <>
      <Phone lang={lang}>
        <DocPage t={t} bands={<><BlockedBand kinds={ALL_KINDS} t={t} />{emptiedBand(t)}{copiedBand("doc_link_copied", t)}{copiedBand("doc_path_copied", t)}{linkFailedBand(t("file_not_found"), GONE_LINK)}{linkLostBand(FILE_LINK, t, false)}</>}>
          <Readme t={t} images={failedImages(BLOCKED, t)} />
        </DocPage>
      </Phone>
      {["opening", "queued", "wait", "done", "failed"].map((state) => <Phone key={state} lang={lang}><DocPage t={t} bands={<ReconnectBand state={state} t={t} />}><DocStand label={README.name} /></DocPage></Phone>)}
      <LinkList lang={lang} t={t} link={GONE_LINK} sub={t("conn_queued_title")} kind="failed" bands={<ReconnectBand state="queued" t={t} />} />
      <LinkList lang={lang} t={t} link={LONG_LINK} kind="web" />
      <LinkList lang={lang} t={t} link={HEADING_LINK} kind="target" />
      <LinkList lang={lang} t={t} link={TOP_LINK} kind="top" />
      <LinkList lang={lang} t={t} link={APP_LINK} kind="app" />
      <LinkList lang={lang} t={t} link={FILE_LINK} kind="file" />
      <LinkList lang={lang} t={t} link={FOLDER_LINK} kind="folder" />
      <Phone lang={lang}><DocPage t={t} name={LARGE[0]}>{recvLarge(t)}</DocPage></Phone>
      <Phone lang={lang}><DocPage t={t} name={TRACE.name}>{receiving(null, t("recv_amount_unknown", "2.6 MiB"), t)}</DocPage></Phone>
      <Phone lang={lang}><DocPage t={t} name={TRACE.name}><Replace tone="error" title={t("recv_over_title")} body={t("recv_over_body_doc", DOC_LIMIT)} /></DocPage></Phone>
      <Phone lang={lang}><DocPage t={t} name="diagram.svg"><Replace tone="error" title={t("doc_failed_title")} body={t("doc_failed_body", "svg")} /></DocPage></Phone>
      <Phone lang={lang}><DocPage t={t}>{rendererGone(t)}</DocPage></Phone>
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
      <DocStand label="Math, drawn by KaTeX: inline at 1.21 em of the body, display math centred in its own line" style={{ margin: "0 0 1em", minHeight: v("size-48") }} />
      <DocStand label="A diagram, drawn by mermaid: its dark theme on Mocha, its default theme on Latte, at most the column's width" style={{ margin: "0 0 1em", minHeight: v("size-96") }} />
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

// A diagram that is not drawn: its place shows the fence's source as any code block, unhighlighted, as the desktop's
// suppressErrors leaves it. source: the fence's lines.
const DIAGRAM_OK = ["flowchart LR", "  phone[Tasty on Android] -->|SSH| host[build-box]", "  host -->|SFTP| docs[README.md]"];
const DIAGRAM_BROKEN = ["flowchart LR", "  phone[Tasty on Android] -->|SSH| host[build-box", "  host -->|SFTP| docs[README.md]"];
function DiagramSource({ source }) {
  return (
    <Bed>
      <H n={2} first>Connection</H>
      <p style={para}>The phone reaches the host over SSH and reads the files over SFTP.</p>
      <Pre lines={source} />
      <p style={para}>Text after the diagram.</p>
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
              <Phone><DocPage name={SITE.name}><DocStand label="The page as its own styles draw it, on the WebView's white ground with the WebView's 8 margin, unless the document sets them. Tasty adds no style" style={{ flex: 1 }} /></DocPage></Phone>
            </View>
            <View name="doc-svg" label="An SVG document: drawn without scripts on the same white ground">
              <Phone><DocPage name={LOGO.name}><DocStand label="The drawing at its own size from the top left, on the WebView's white ground. Tasty adds no style" style={{ flex: 1 }} /></DocPage></Phone>
            </View>
            <View name="doc-link-web" label="Any link opens a list of what can be done with its kind (decided 2026-12-04, C20). A web link: Open in browser hands it to the device's browser">
              <LinkList link={WEB_LINK} kind="web" />
            </View>
            <View name="doc-link-web-long" label="A long address: the title shows its start, the scheme and the host, and is cut at its end"><LinkList link={LONG_LINK} kind="web" /></View>
            <View name="doc-link-target" label="A place in this document: a heading in Markdown, any element with that id in HTML or SVG"><LinkList link={HEADING_LINK} kind="target" /></View>
            <View name="doc-link-target-missing" label="A #name with no such place: Go to target stays in place, disabled">
              <LinkList link={MISSING_LINK} kind="target" off={["doc_link_go_target"]} />
            </View>
            <View name="doc-link-top" label="A lone #: this document's top"><LinkList link={TOP_LINK} kind="top" /></View>
            <View name="doc-link-self-path" label="A path to this document, here with #name: the move, then the file rows Show in Explorer and Copy path, as for any file of the remote">
              <LinkList link={SELF_LINK} kind="targetPath" />
            </View>
            <View name="doc-link-app" label="mailto:, tel: or sms:: Open in app hands it to the device"><LinkList link={APP_LINK} kind="app" /></View>
            <View name="doc-link-other" label="Any other kind, such as ssh: or javascript:: only Copy link; nothing opens or runs"><LinkList link={OTHER_LINK} kind="other" /></View>
            <View name="doc-link-file-list" label="A file of the same remote with a viewer, found by one SFTP stat; nothing changes on the screen until it answers">
              <LinkList link={FILE_LINK} kind="file" />
            </View>
            <View name="doc-link-file" label="Open on that file: its viewer opens in a new tab, as from Explorer. The document stays in its own tab">
              <Phone><DocPage name="remote-setup.md" tabs={["Terminal 1", README.name]} path={`${FOLDER}/${FILE_LINK}`}><DocStand label={`${FILE_LINK}, drawn as any Markdown document`} style={{ flex: 1 }} /></DocPage></Phone>
            </View>
            <View name="doc-link-file-no-viewer" label="A file with no viewer, or a special file such as a socket: Open stays in place, disabled">
              <LinkList link={NO_VIEWER_LINK} kind="file" off={["doc_link_open"]} />
            </View>
            <View name="doc-link-folder" label="A folder of the same remote: Open in Explorer opens Explorer there"><LinkList link={FOLDER_LINK} kind="folder" /></View>
            <View name="doc-link-copied" label="After Copy link: a band over the document. Copy path gives Path copied">
              <Phone><DocPage bands={copiedBand("doc_link_copied")} /></Phone>
            </View>
            <View name="doc-link-not-found" label="A path that is not there: the list with Copy link and Copy path, and over the document an error band with the SFTP failure's words and the link. A path that cannot be read is the same, with Permission denied">
              <LinkList link={GONE_LINK} kind="failed" bands={linkFailedBand(s("file_not_found"), GONE_LINK)} />
            </View>
            <View name="doc-link-conn-failed" label="The document's connection is gone: the same list, and a band that also has Reconnect; the document stays. The same band when the connection was lost and when Tasty had closed it, such as in the background">
              <LinkList link={FILE_LINK} kind="failed" bands={linkLostBand(FILE_LINK)} />
            </View>
            <View name="doc-link-conn-failed-band" label="The list closed: the band stays over the document until it is closed or Reconnect is tapped. Reconnect opens the connection alone: the document and its scroll stay">
              <Phone><DocPage bands={linkLostBand(FILE_LINK)} /></Phone>
            </View>
            <View name="doc-link-conn-failed-no-network" label="The same with no network: Reconnect is not available until one is back, and the reason stands over it">
              <Phone><DocPage bands={linkLostBand(FILE_LINK, s, false)} /></Phone>
            </View>
          </Views>
          <SpecTable head={["Part", "Shows"]}
            rows={[
              ["Head", "The surface head, as on the image viewer: the host's alias, and under it the file's whole path in mono cut at its start, so the name stays. The tab has the name. No back button and no action: the request gives the viewer none, so there is no reload, find or share"],
              ["Document", "Everything under the head and the bands, in a WebView that scrolls up and down. A Markdown document is drawn with Tasty's document style below; an HTML or SVG document with its own"],
              ["Bands", "Under the head, over the document, in this order: what was blocked, what was left empty, the connection (gone when a link needed it, opening again, and how that ended: the Reconnect section below), the result of a link (copied, or a path that could not be followed, which shows under that link's list and stays when the list closes). They push the document down and do not cover it; the document keeps its scroll. Together they take at most half of the height under the head; past that they scroll there, so half of the document is always in view. Each can be closed, except the connection's while it opens. A closed band shows again only when a new kind is added to it (decided 2026-12-04, C23). A link's result is one band: the next result takes its place. The connection is one band of its own, so Link copied does not take Reconnect away"],
              ["Blocked", `${s("doc_blocked_title")}. The kinds the app observed, one line each, in a fixed order: ${ALL_KINDS.map((k) => s(k)).join("; ")}. No count, even of what was observed: a request the WebView refused on its own never reaches the app, so a count would read as all of them. A request the app did not observe adds nothing: with none observed, there is no band (doc-maybe-blocked)`],
              ["Left empty", `${s("doc_emptied_title")}, with both limits, ${SUB_FILES} files and ${SUB_BYTES}, whichever was passed. The document stays; every file it asks for after that gets an empty answer`],
              ["An image that did not load", `Inside a Markdown document, by when its failure is known. Known when the document is drawn, from the address alone (an address on the web, another kind of address, a file outside the folder, a file other than images, styles and fonts): the desktop's failed image box in the image's place, ${s("doc_image_failed")}, the image glyph and the address as the document gives it, written into the document as it is drawn. Known only once the image is asked for (a file Tasty could not confirm is in the folder, one that could not be read, one left empty, one lost with the connection): the failed image cell, which is Tasty's placeholder image below at one android-doc-placeholder-cell square when the document gives the image no size, and filling the size it gives otherwise; no words and no address, as it is an image and its words could neither wrap nor follow the font size setting. The bands say why, and a lost one has none. In an HTML or SVG document, an image lost with the connection (an img, an SVG image, a CSS background image) gets Tasty's placeholder image in the place the document gives it: the code ground, a dashed danger edge and the image glyph every android-doc-placeholder-cell cell, no words (doc-shown-lost-html). Any other missing image there shows what the WebView shows`],
              ["Links", "Decided 2026-12-04 (C20): a tap on any link finds out its kind, then opens a list popup over the document with every action for that kind, as the link table below gives them. The popup is the menu list popup (P2) unchanged: its title is the link as the document gives it, one line cut at its end, so an address shows its scheme and host; a tap on a row runs it; the scrim or Back closes it and the document stays. Opening the link in the device's browser or app closes only the list. A row that cannot run for this link stays in place, disabled. Links in an HTML or SVG document follow the same table. The WebView itself never leaves the document"],
              ["Scripts", "HTML and SVG run none, and the page says nothing about it: there is no button to allow them. A Markdown document runs none either: its code colors, math and diagrams are in it when it is loaded, and the scripts that draw diagrams run apart from it"],
              ["Zoom", "Decided 2026-12-04 (C21): no pinch zoom on a Markdown document, whose text follows the font size setting; an HTML or SVG document wider than the screen opens fitted to the width, and two fingers zoom it, as a phone browser does"],
            ]} />
          <SpecTable head={["Link kind, read from the top: the first that matches applies", "Rows of the list, in order", "When a row cannot run, or the kind cannot be found"]}
            rows={[
              ["A place in this document: #name with no path", `${s("doc_link_go_target")}, ${s("doc_link_copy")}`, `The place is a heading with that name in a Markdown document, and any element with that id in an HTML or SVG document. With none: ${s("doc_link_go_target")} is disabled (doc-link-target-missing)`],
              ["A path to this document with #name, such as ./README.md#settings", `${s("doc_link_go_target")}, ${s("doc_link_show_explorer")}, ${s("doc_link_copy")}, ${s("doc_link_copy_path")}`, `The place as in the row above; with none, ${s("doc_link_go_target")} is disabled. ${s("doc_link_show_explorer")} runs while the connection holds and is disabled once it is lost. ${s("doc_link_copy")} and ${s("doc_link_copy_path")} always run (doc-link-self-path)`],
              ["A lone #", `${s("doc_link_go_top")}, ${s("doc_link_copy")}`, "Both always run"],
              ["A path to this document with no #name, such as ./README.md", `${s("doc_link_go_top")}, ${s("doc_link_show_explorer")}, ${s("doc_link_copy")}, ${s("doc_link_copy_path")}`, `${s("doc_link_show_explorer")} runs while the connection holds and is disabled once it is lost; the other three always run`],
              ["http, https, and //host/path read as https", `${s("doc_link_open_browser")}, ${s("doc_link_copy")}`, `The device has no browser: ${s("doc_link_open_browser")} is disabled`],
              ["mailto:, tel:, sms:", `${s("doc_link_open_app")}, ${s("doc_link_copy")}`, `The device has no app for it: ${s("doc_link_open_app")} is disabled`],
              ["Any other scheme: javascript:, data:, ssh:, sftp:, file:, content:, intent: and the rest", s("doc_link_copy"), "Nothing else: Tasty does not open or run these kinds (doc-link-other)"],
              ["A path of the same remote that is a file with a viewer: Markdown, HTML, SVG, an image", `${s("doc_link_open")}, ${s("doc_link_show_explorer")}, ${s("doc_link_copy")}, ${s("doc_link_copy_path")}`, "All four run"],
              ["A path that is a file with no viewer, or a special file such as a socket or a device", `${s("doc_link_open")}, ${s("doc_link_show_explorer")}, ${s("doc_link_copy")}, ${s("doc_link_copy_path")}`, `${s("doc_link_open")} is disabled (doc-link-file-no-viewer)`],
              ["A path that is a folder", `${s("doc_link_open_explorer")}, ${s("doc_link_copy")}, ${s("doc_link_copy_path")}`, "All three run"],
              ["A path that is not there or cannot be read", `${s("doc_link_copy")}, ${s("doc_link_copy_path")}`, "The kind is not known, so the list holds the two copies, which need no kind. Over the document, an error band: the SFTP failure's words, as Explorer gives them, such as Not found or Permission denied, over the link as the document gives it (doc-link-not-found)"],
              ["A path whose stat ends in a connection failure", `${s("doc_link_copy")}, ${s("doc_link_copy_path")}`, `The same list, and the same band with that failure's words; the document stays. When the failure leaves the document with no connection, or Tasty had closed it, the band is the connection's: ${s("file_lost")} over the link, with ${s("btn_reconnect")} (doc-link-conn-failed, doc-link-conn-failed-band). When the connection still holds, such as no answer in time, it has no button: tapping the link asks again`],
            ]} />
          <SpecTable head={["Link rule", "Value"]}
            rows={[
              ["Finding out the kind", `The scheme, the #name and the path tell every kind but a path's. A path is first read from the document's folder: when it is this document's own path, it takes this document's rows with no stat, so ${s("doc_link_go_target")} and ${s("doc_link_go_top")} still run in a document kept after the connection is lost. Any other path is one SFTP stat on the connection the document holds; nothing on the screen changes until it answers, and then the list opens, with the failure band under it when the stat failed`],
              ["Paths", "Read from the document's folder, or from / when they start with it"],
              [s("doc_link_open"), "As opening from Explorer: the size confirmation and the over the limit band show over the document, then the viewer receives the file. A #name after the path goes to that place once it is shown, by the rule of the first row, in the Markdown, HTML and SVG viewers; the image viewer ignores it. The viewer opens in a new tab and the document stays in its own; nothing leads back to it but its tab (doc-link-file)"],
              [`${s("doc_link_show_explorer")}, ${s("doc_link_open_explorer")}`, "Explorer at the folder that holds the file, or at the folder, in a new tab"],
              [`${s("doc_link_open_browser")}, ${s("doc_link_open_app")}`, "The link goes to the device, which opens the browser or the app for it; the viewer stays"],
              [`${s("doc_link_copy")}, ${s("doc_link_copy_path")}`, `The link as the document gives it, with its relative path and #name, or the file's or folder's whole path on the remote. Then a band over the document: ${s("doc_link_copied")} or ${s("doc_path_copied")} (doc-link-copied)`],
              [`${s("btn_reconnect")} on the band`, "Decided 2026-12-16: opens the document's connection again and nothing else. The document, its scroll and the other bands stay, nothing is received again, and the link is not opened by itself. The Reconnect section below gives the band for each state. Closing the band keeps the document, and the next link that needs the connection shows it again. Not available while there is no network (doc-link-conn-failed-no-network)"],
            ]} />
          <Prose k="remoteDocNote" />
        </Spec>

        <Spec id="remote-doc-reconnect" title="Document viewer: Reconnect" when={COPY.remoteDocReconnectWhen}>
          <Views>
            {RECONNECT_FRAMES.map(([name, label, state]) => <View key={name} name={name} label={label}><Phone><DocPage bands={<ReconnectBand state={state} />} /></Phone></View>)}
            <View name="doc-reconnect-link" label="A link that needs the connection, tapped while it opens: its list with the two copies, and the title's second line says what is under way">
              <LinkList link={GONE_LINK} sub={s("conn_opening", "build-box")} kind="failed" bands={<ReconnectBand state="opening" />} />
            </View>
            <View name="doc-reconnect-copied" label="Copy link from that list: its band comes under the connection's, which stays with Cancel">
              <Phone><DocPage bands={<><ReconnectBand state="opening" />{copiedBand("doc_link_copied")}</>} /></Phone>
            </View>
          </Views>
          <SpecTable head={["State", "Frame", "Band", "Words", "Buttons", "Close"]} mono={[1, 3]}
            rows={[
              ["Connection gone, found by a tapped link", "doc-link-conn-failed-band", "Error, with the link", "file_lost", "Reconnect", "Yes"],
              ["The same, no network", "doc-link-conn-failed-no-network", "Error, with the link and a reason", "file_lost, conn_no_network_title", "Reconnect, not available until a network is back", "Yes"],
              ["Opening", "doc-reconnect-opening", "Info, the bar on its bottom edge", "conn_opening", "Cancel", "No"],
              ["In line behind another connection", "doc-reconnect-queued", "Info, the bar", "conn_queued_title, conn_queued_body, conn_owner_*", "Cancel other, Cancel", "No"],
              ["No network, waiting", "doc-reconnect-no-network-wait", "Warning, the bar", "conn_no_network_title, conn_no_network_wait", "Cancel", "No"],
              ["Connected", "doc-reconnect-done", "Success, one line", "doc_link_reconnected", "None", "Yes; it also goes when a link's list opens, and when the connection is lost again"],
              ["Cancelled", "As before Reconnect: doc-link-conn-failed-band", "The first row's band comes back, with its link", "file_lost", "Reconnect", "Yes"],
              ["Authentication failed, could not connect, and every other SSH or SFTP cause", "doc-reconnect-failed, doc-reconnect-host-key, doc-reconnect-no-button", "Error", "The cause's title and body, as Explorer's frames of the same causes", "The one the cause has there: Try again, Reconnect, Ask for permission, Open settings, Go to Remote, or none", "Yes"],
              ["No network, closed", "doc-reconnect-no-network", "Warning", "conn_no_network_title, conn_no_network_closed", "Reconnect, not available until a network is back", "Yes"],
              ["A network is back", "doc-reconnect-network-back", "Info, in place of the band above", "conn_reopenable_title, conn_network_back_body", "Reconnect", "Yes"],
              ["The network changed", "doc-reconnect-network-changed", "Warning", "conn_network_changed_title", "Reconnect", "Yes"],
            ]} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["One band", "Every state is the connection's one band, in one place under the head. The next state takes the place of the last; nothing is stacked and no popup opens for it. The questions a connection asks, a password or a host key, are their own popups over the workspace"],
              ["Progress", "The bar without a value: opening has no amount to count. It runs on the band's bottom edge, as on a title row"],
              ["No close while opening", "A closed band would hide a connection that is still opening, and its Cancel. Cancel comes last, so it keeps its place when the line ends and opening starts"],
              ["The link", "Only the band that says the connection is gone has it, as that tap's result. Opening and its failures are about the host, and the link there would read as about to open"],
              ["A failure's words", "Title and body in full. Text from the remote, SSH config or Details shows two lines, and the rest folds behind Show all, not eight lines as on a Replace: the document is to stay in view"],
              ["After a failure is closed", "The document stays with no band. The next link that needs the connection shows the band with Reconnect, also after a cause that has no button"],
              ["Another link while opening", "A place in this document, the web and the copies work as ever. A link that needs the connection opens the list of a link that could not be followed, Copy link and Copy path, with a second line in the title: the words of the band's first line. The band does not change and no failure is added. When the connection opens, an open list stays as it is, and the next tap gives the whole list"],
              ["The document", "It is not dimmed, and nothing on it says that it has no connection. A band that comes, grows or goes moves the document's top edge, not its scroll. Images that failed stay failed"],
            ]} />
          <Prose k="remoteDocReconnectNote" />
        </Spec>

        <Spec id="remote-doc-style" title="Document viewer: Markdown style" when={COPY.remoteDocStyleWhen}>
          <Stage eager variant="column" style={column}>
            <Cluster label="Phone: the heading ladder, quotes, math and a diagram"><Phone><DocPage name="style.md"><StyleSheet /></DocPage></Phone></Cluster>
            <Cluster label="Phone: a wide table and code block scroll in their own box"><Phone><DocPage name="settings.md"><WideBlocks /></DocPage></Phone></Cluster>
          </Stage>
          <Views>
            <View name="doc-diagram-error" label="A diagram mermaid cannot read, here a bracket left open: its place shows the fence's source as a code block, with no band and no words">
              <Phone><DocPage name="connect.md"><DiagramSource source={DIAGRAM_BROKEN} /></DocPage></Phone>
            </View>
            <View name="doc-diagram-no-mermaid" label="A WebView that cannot run mermaid, such as WebView 74 on API 29: every diagram shows its source the same way">
              <Phone><DocPage name="connect.md"><DiagramSource source={DIAGRAM_OK} /></DocPage></Phone>
            </View>
          </Views>
          <SpecTable head={["Element", "Android value", "From"]} mono={[1]}
            rows={[
              ["Bed", "md-doc-bg with focus: Mocha black, Latte white. surface-markdown-unfocused-bg without: Mocha base, Latte crust. Only the bed changes: it is behind the document, which draws no ground of its own. Table fills, the code fill and inks stay", "Desktop: the bed follows the surface's focus, here focused. There the table's row fills change too"],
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
              ["Table", "Grid md-table-border, header md-table-header-bg and -fg, cells md-table-cell-fg, padding md-table-cell-padding-y and -x, rows md-table-row-bg, every second row md-table-row-bg-zebra, all opaque and the same with focus and without. Without focus in Mocha the first of the two is the bed's color, and the second, the header and the grid hold the table. Wider than the column: it scrolls sideways in its own box", "Desktop's with focus; the fills that stay without it, and the sideways scroll, are Android's"],
              ["Rule", "A 1 line of md-rule, space-md above and below", "Desktop"],
              ["Image", "At most the column's width. One that did not load, known when the document is drawn: the failed image box, its words in accent-danger-raised and its address in text-muted-raised. Known only once it is asked for: the failed image cell, one android-doc-placeholder-cell square of the placeholder image, with no words", "Desktop box; the raised inks for the code ground in Latte and the cell are Android's: the Markdown runs no script to write a box once the document is drawn"],
              ["Math", "KaTeX's own style and fonts, bundled; inline math at 1.21 em of the body, display math in its own line, scrolling sideways when wider than the column", "Desktop, with the sideways scroll"],
              ["Diagram", "mermaid, dark theme on Mocha and default on Latte, at most the column's width", "Desktop"],
              ["Diagram not drawn", "Whatever stops it: mermaid cannot read the source, the WebView cannot run mermaid, or the WebView that draws the diagram stops. Its place shows the fence's source as a code block, with the code block's values above and no highlight; no band, no words, no failed box (doc-diagram-error, doc-diagram-no-mermaid). The rest of the document is drawn as usual", "Desktop: mermaid's suppressErrors leaves the source block, and the highlighter skips mermaid fences"],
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
            <View name="doc-renderer-gone" label="The viewer stopped: Android ended the process that draws the document, shown or still drawing. A Replace takes its place and the bands go with it; Try again receives the document again">
              <Phone><DocPage>{rendererGone()}</DocPage></Phone>
            </View>
            <View name="doc-blocked" label="Blocked: the kinds of the three images the document asked for. The web address and the file outside the folder are known when the document is drawn: failed image boxes. The file that could not be read fails while it loads: a failed image cell">
              <Phone><DocPage bands={<BlockedBand kinds={blockedKinds} />}><Readme images={failedImages(BLOCKED)} /></DocPage></Phone>
            </View>
            <View name="doc-maybe-blocked" label="Refused where the app could not see it: no band and no count">
              <Phone><DocPage /></Phone>
            </View>
            <View name="doc-emptied" label="Past 64 files: the rest left empty, each a failed image cell">
              <Phone><DocPage bands={emptiedBand()}><Readme images={failedCells(EMPTIED)} /></DocPage></Phone>
            </View>
            <View name="doc-blocked-emptied" label="Both bands: blocked first, then left empty">
              <Phone><DocPage bands={<><BlockedBand kinds={blockedKinds} />{emptiedBand()}</>}><Readme images={<>{failedImages(BLOCKED)}{failedCells(EMPTIED)}</>} /></DocPage></Phone>
            </View>
            <View name="doc-shown-lost" label="The connection is lost after the document is shown: it stays, with no band; each image it had still to load shows the failed image cell in its place (decided 2026-12-04, C22)">
              <Phone><DocPage><Readme images={failedCells(["shots/split-view.png", "shots/tab-menu.png"])} /></DocPage></Phone>
            </View>
            <View name="doc-shown-lost-html" label="The same in an HTML document: each image lost, a banner img and a card's CSS background with cover, shows Tasty's placeholder image in the place the document gives it, the card's title still over it; no band (decided 2026-12-04, C22)">
              <Phone>
                <DocPage name={SITE.name}>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: v("space-sm"), padding: v("space-sm") }}>
                    <DocStand label="The page as its own styles draw it, on the WebView's white ground. Its banner image and a card's CSS background did not arrive before the connection was lost" />
                    <DocPlace style={{ height: v("size-96") }} />
                    <DocPlace style={{ height: v("size-96"), width: "50%" }}>
                      <span style={{ position: "absolute", left: v("space-sm"), bottom: v("space-sm"), padding: `0 ${v("space-xs")}`, background: v("md-code-bg"),
                        fontFamily: v("font-prose"), fontSize: v("font-size-max"), fontWeight: v("font-weight-semibold"), color: v("text-primary") }}>Release notes</span>
                    </DocPlace>
                  </div>
                </DocPage>
              </Phone>
            </View>
          </Views>
          <Views>
            {RECEIVING_STATES.map(receivingFrame)}
            <View name="doc-conn-cancelled" label="Reopening cancelled: the viewer's tab closes and the workspace shows, here its terminal, with no band">
              <Phone><Bar pane={360} tabs={["Terminal 1"]} logo /><Terminal focused lines={6} style={{ flex: 1 }} /></Phone>
            </View>
          </Views>
          <SpecTable head={["State", "Frame", "Words", "Buttons"]} mono={[1, 2]}
            rows={[
              ["Receiving", "doc-receiving, doc-receiving-unknown", "recv_title, recv_amount_known, recv_amount_unknown", `${s("btn_cancel")}, which closes the surface, as the image viewer's does`],
              ["Size confirmation, over the limit, size unknown", `As S7: explorer-size-confirm-doc (over ${DOC_ASK}), explorer-over-limit-doc (over ${DOC_LIMIT}); no size: doc-receiving-unknown`, "size_confirm_title, size_confirm_body_doc, size_confirm_ok, size_over_title, size_over_body_doc", "Before receiving, in Explorer: Cancel and Open on the confirmation; Close on the over-the-limit band, as on every Explorer band. The viewer does not open"],
              ["Past the limit while receiving", "doc-over-limit: a Replace in the viewer, in the receiving block's place", "recv_over_title, recv_over_body_doc", "None on the Replace: the surface stays until the user closes it"],
              ["Cannot be opened", "doc-failed", "doc_failed_title, doc_failed_body", "None"],
              ["The viewer stopped (the WebView's renderer is gone)", "doc-renderer-gone: a Replace in the document's place, as doc-failed, whether the document was shown or still being drawn. The bands over it leave with the document, as what they said was about it. The WebView that draws diagrams stopping is not this state: those diagrams show their source (doc-diagram-error)", "doc_failed_title, doc_renderer_gone_body", "Try again, which receives the document again, as in the other states"],
              ["Blocked (observed)", "doc-blocked, doc-blocked-emptied", "doc_blocked_title, doc_blocked_body, doc_blocked_web and the five other kinds, doc_image_failed", "Close on the band"],
              ["Blocked where the app could not see", "doc-maybe-blocked", "None", "None"],
              ["Subresources past the limit", "doc-emptied, doc-blocked-emptied", "doc_emptied_title, doc_emptied_body; the cells have no words", "Close on the band"],
              ["A tapped link (decided 2026-12-04, C20)", "doc-link-web, doc-link-web-long, doc-link-target, doc-link-target-missing, doc-link-top, doc-link-self-path, doc-link-app, doc-link-other, doc-link-file-list, doc-link-file-no-viewer, doc-link-folder", "doc_link_open_browser, doc_link_open_app, doc_link_go_target, doc_link_go_top, doc_link_open, doc_link_show_explorer, doc_link_open_explorer, doc_link_copy, doc_link_copy_path", "The list's rows; the scrim and Back close it"],
              ["Open on a file of the same remote", "doc-link-file: it opens in its viewer, in a new tab", "As opening from Explorer", "As opening from Explorer"],
              ["A link's result", "doc-link-copied, doc-link-not-found", "doc_link_copied, doc_path_copied; the SFTP failure words", "Close on the band"],
              ["The connection, when a link needs it", "doc-link-conn-failed, doc-link-conn-failed-band, doc-link-conn-failed-no-network, and the frames of the Reconnect section", "file_lost, the connection words, doc_link_reconnected", "As the Reconnect section's table"],
              ["Opening, another connection in front", "doc-conn-opening, doc-conn-queued", "conn_opening, conn_queued_title, conn_queued_body", "Cancel; Cancel other when in line"],
              ["Cancelled", "doc-conn-cancelled: Cancel closes the surface, and its tab when nothing else is in it. No band", "None", "None: the surface is closed"],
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
              ["After the document is shown", "doc-shown-lost, doc-shown-lost-html: the document stays and no connection state replaces it or adds a band, until a link to a file is tapped (doc-link-conn-failed); each image it had still to load shows a loading error in its place: the failed image cell in Markdown, Tasty's placeholder image in HTML and SVG (decided 2026-12-04, C22)", "None: the cell and the placeholder image have no words", "None"],
            ]} />
          <SpecTable head={["Rule", "Value"]}
            rows={[
              ["Form", "As the image viewer: a state that stops the transfer takes the receiving block's place, as a progress block or a Replace; waiting for a network and the hint that the connection may be lost are bands over the receiving block, which stays. In these frames no document is shown yet, so Reconnect and Try again receive it; on a band over a shown document they open the connection alone"],
              ["Once shown", "Decided 2026-12-04 (C22): the document stays whatever happens to the connection, and also while Reconnect opens it again and when that fails (decided 2026-12-16). What it still loads, such as an image further down, goes through the same connection. When that connection is lost, each of them that has a place on the page shows a loading error there: in a Markdown document the failed image cell; in an HTML or SVG document, an img, an SVG image or a CSS background image gets Tasty's placeholder image in answer, so the WebView draws it in the place the document gives it and never leaves the place empty. The placeholder has no size or ratio of its own, so an img or SVG image, and a background with any size, cover or contain, stretch it to the place; its glyph repeats every android-doc-placeholder-cell cell from its top left, so a background that the document repeats, crops or moves still shows a whole glyph in any part at least one cell wide and high, and a smaller part shows the code ground and the dashed edge. A style sheet or a font has no place of its own: its loss shows nothing, and the document stays as the WebView draws it without it. The blocked band does not grow for any of them, as it names what Tasty refused; a read that fails while the connection holds is still a blocked kind, Files that could not be read, for an image, a style sheet or a font alike"],
            ]} />
          <Prose k="remoteDocStatesNote" />
        </Spec>

        {LANGS.map(([lang, name]) => (
          <Spec key={lang} id={`remote-docs-${lang}`} title={`Document viewer words: ${name}`} when={lang === "en" ? COPY.remoteDocLanguagesWhen : undefined}>
            <Stage eager variant="column"><Cluster label={`${name}: bands, link lists, receiving, failures`}><div data-docs-lang={lang} style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}><DocPages lang={lang} /></div></Cluster></Stage>
          </Spec>
        ))}
        <Spec id="remote-docs-languages-rules" title="Document viewer: long words">
          <SpecTable head={["Spot", "Rule"]}
            rows={[
              ["Head", "The alias is one line cut at its end; the path under it is cut at its start. Both are values"],
              ["Bands", "Words wrap; each kind is its own line and wraps too. The close button keeps its place. The second title line of a link's list is one line, cut at its end"],
              ["Link list", "The list popup's rules, unchanged: the title is the link, a value, on one line cut at its end; each row is one line. No row is cut in any language here. The link in a failure band breaks anywhere and is never cut; the words of the connection band wrap, and its buttons keep their whole words and take a second line when they do not fit"],
              ["Failed image box", "Known when the document is drawn (an address on the web, another kind of address, a file outside the folder, a file of another type): written into the document, so the words and the address wrap inside the box, which is never wider than the column"],
              ["Failed image cell", "Known only once the image is asked for (not confirmed in the folder, not read, left empty, lost with the connection): an image with no words, so nothing to wrap or cut in any language"],
              ["Replace and receiving block", "Title and body wrap, centred. Buttons are full width, words wrap inside"],
              ["Samples", "ja, ko and zh-Hans drafts written by Codex from the English with the desktop catalog's terms and the zh-Hans glossary; the failed image words are the desktop Markdown viewer's own. Not reviewed translations"],
            ]} />
          <Prose k="remoteDocLanguagesNote" />
        </Spec>
      </div>
    </Section>
  );
}
