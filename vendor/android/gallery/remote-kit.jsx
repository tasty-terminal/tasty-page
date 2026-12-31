// Pieces the remote sections share: the phone frame a page is drawn in, popups over a page, and sample data. The words
// come from ../strings/remote.js, the same entries the app copies, so a frame shows the app's words.
import React, { createContext, useContext, useLayoutEffect, useRef, useState } from "react";
import { Reason } from "../parts/feedback.jsx";
import { InputPopup, PopupButton } from "../parts/input-popup.jsx";
import { ListPopup } from "../parts/list-popup.jsx";
import { ListRow } from "../parts/list-row.jsx";
import { Mark } from "../parts/mark.jsx";
import { ProgressRow } from "../parts/progress.jsx";
import { PagePopup, SurfaceFrame, TitleRow } from "../parts/page-frame.jsx";
import { RemoteText } from "../parts/remote-text.jsx";
import { Bar } from "../parts/tab-bar.jsx";
import { s } from "../strings/remote.js";
import { KEYBOARD_PORTRAIT } from "./popup-menu.jsx";

// A phone in portrait, the narrow width of the widths section, and a tablet at the expanded lower bound.
export const PHONE = 360;
export const PHONE_HEIGHT = 640;
export const TABLET = 840;
export const TABLET_HEIGHT = 600;

export const column = { overflowX: "auto", flexWrap: "nowrap" };

// The user's font scale, as Android applies it: every sp size grows, every dp size stays. A frame setting, not a design
// value: the outer box reads each canon size and scales it, the inner box hands the scaled sizes back under the same
// names, so the parts inside draw as the app would at that scale. The page frame and rows draw with these five sizes.
const SP = ["font-size-caption", "font-size-body", "font-size-heading", "font-size-max", "android-popup-font-size"];
export function FontScale({ scale, children }) {
  const outer = Object.fromEntries(SP.map((n) => [`--scaled-${n}`, `calc(var(--tasty-${n}) * ${scale})`]));
  const inner = Object.fromEntries(SP.map((n) => [`--tasty-${n}`, `var(--scaled-${n})`]));
  return <div style={{ ...outer, display: "contents" }}><div style={{ ...inner, display: "contents" }}>{children}</div></div>;
}
const caption = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" };

// The width of the screen a frame draws, for the tab bar a surface stands under, or null where the bar is drawn once for
// several surfaces (a split). A surface in a frame draws the bar of its pane, so its free height is the app's.
export const ScreenWidth = createContext(null);
// Whether the surface has focus, for what is drawn inside it, such as a document's bed.
export const SurfaceFocus = createContext(true);

// An Explorer, document or image surface as a tab shows it: the pane's tab bar, then the surface. tab: the tab's name,
// the folder's or the file's. tabs: the pane's other tabs, before it.
export function Surface({ tab, tabs = ["Terminal 1"], focused = true, children, ...frame }) {
  const width = useContext(ScreenWidth);
  return (
    <SurfaceFocus.Provider value={focused}>
      {width && <Bar pane={width} tabs={[...tabs, tab]} selected={tabs.length} focused={focused} logo />}
      <SurfaceFrame focused={focused} {...frame}>{children}</SurfaceFrame>
    </SurfaceFocus.Provider>
  );
}

// A page at a screen size. The frame shows the whole page: when the page is longer than the screen, the frame grows and
// a line under it says that the app scrolls the page there. lang: the language the frame's words are in.
// For a page frame it also says what the app shows first: the title row and the bar stay, and the line counts the parts
// of the content (rows, group headings, bands, text blocks) that fit whole in the height between them, measured from the
// drawn frame; the rest scrolls with the scroll lane at the right. A surface has its tab bar and head over the content,
// and a page in a popup has the popup's margin around it; what is left between is measured the same way.
// popup: the window under a PagePopup, whose page the children are.
export function Phone({ width = PHONE, height = PHONE_HEIGHT, lang, popup = null, label, children }) {
  const inner = useRef(null);
  const [long, setLong] = useState(null);
  useLayoutEffect(() => {
    const el = inner.current;
    if (el.scrollHeight <= height + 1) { setLong(null); return; }
    // The frame's own content, not one that lies under a scrim.
    const content = [...el.querySelectorAll("[data-page-content]")].find((c) => !c.closest("[data-audit-exempt]"));
    if (!content) { setLong({ whole: -1 }); return; }
    const box = el.getBoundingClientRect();
    const at = content.getBoundingClientRect();
    const free = height - (at.top - box.top) - (box.bottom - at.bottom);
    const items = [...content.children];
    const parts = items.map((c) => c.getBoundingClientRect());
    const fit = parts.findIndex((part) => part.bottom - at.top > free + 0.5);
    const oversized = parts.some((part) => part.height > free + 0.5);
    setLong({ over: content.closest("[data-surface-focused]") ? "the tab bar and the surface's head" : "the title row", bar: Boolean(content.nextElementSibling), free: Math.round(free),
      whole: fit < 0 ? items.length : fit, count: items.length, oversized });
  }, [height]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "none", width: `${width}px` }}>
      <div ref={inner} lang={lang} style={{ width: `${width}px`, minHeight: `${height}px`, display: "flex", flexDirection: "column", boxSizing: "border-box",
        outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
        <ScreenWidth.Provider value={width}>{popup ? <PagePopup under={popup} label={label}>{children}</PagePopup> : children}</ScreenWidth.Provider>
      </div>
      {long && (
        <span style={caption}>
          Shown in full. In the app at {width} by {height}, the page scrolls
          {long.whole >= 0 && <>: {long.over}{long.bar ? " and the bar under it stay" : long.over === "the title row" ? " stays" : " stay"}, and the {long.free} dp between show {long.whole > 0 ? <>the first {long.whole} of the content's {long.count} parts whole (a part is a row, a group heading, a band or a text block)</> : "the top of the content's first part"}. The scroll lane stays on the right, as shown in Scrolling under Popup menus. {long.oversized
            ? "A part is taller than the available space, so the content rests where scrolling stops"
            : "The content comes to rest with the top edge of a part at the top"}</>}.
        </span>
      )}
    </div>
  );
}

// The on-screen keyboard over a form page, at the portrait keyboard height the popup sections use. The keyboard stays
// open and is not pushed away: the title row stays at the top, the bar sits on the keyboard, and the fields scroll in
// the area between. The frame draws every field, growing past the screen when it has to, and the line under it says
// which fields the app shows at the real size, scrolled so the focused field is in view. form: a Form whose children
// are fields. focus: the index of the focused field, the last one when not given.
// The keyboard height is the popup sections' portrait one. The keyboard stand-in has the same look as the one inside the
// list and input popups; those draw it inline and do not export it, and the shared part files stay as they are, so its
// style is repeated here.
export const KEYBOARD = KEYBOARD_PORTRAIT;
export function KeyboardPage({ width = PHONE, height = PHONE_HEIGHT, keyboard = KEYBOARD, title, bar, form, focus }) {
  const area = useRef(null);
  const board = useRef(null);
  const [real, setReal] = useState(null);
  useLayoutEffect(() => {
    const top = area.current.offsetTop;
    const below = board.current.offsetTop - (top + area.current.offsetHeight);
    const total = board.current.offsetTop + keyboard;
    const free = height - top - below - keyboard;
    const fields = [...area.current.firstElementChild.children];
    const f = focus ?? fields.length - 1;
    const end = fields[f].offsetTop + fields[f].offsetHeight;
    const first = fields.findIndex((el) => end - el.offsetTop <= free);
    setReal(total > height + 1 ? { free, first: first < 0 ? f : first, focus: f, count: fields.length } : null);
  }, [height, keyboard, focus]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "none", width: `${width}px` }}>
      <div style={{ position: "relative", width: `${width}px`, minHeight: `${height}px`, display: "flex", flexDirection: "column", boxSizing: "border-box", background: "var(--tasty-bg-app)",
        outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
        <TitleRow title={title} />
        <div ref={area} style={{ position: "relative", flex: "1 0 auto" }}>{form}</div>
        {bar}
        <div ref={board} style={{ flex: "none", height: `${keyboard}px`, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box",
          background: "var(--tasty-bg-sidebar)", border: "var(--tasty-border-width) dashed var(--tasty-border-control)",
          fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>On-screen keyboard, stays open</div>
      </div>
      {real && (
        <span style={caption}>
          Shown in full. In the app at {width} by {height} with a {keyboard} keyboard, the title row stays at the top and the bar sits on the keyboard.
          The {Math.round(real.free)} dp between show {real.first === real.focus ? <>field {real.focus + 1}</> : <>fields {real.first + 1} to {real.focus + 1}</>} of {real.count} whole: the page scrolls so the focused field is in view, and the fields above it scroll up.
        </span>
      )}
    </div>
  );
}

// A popup over a page. page: the page under the scrim. kind: "input" for an InputPopup (a field or a confirmation),
// "list" for a ListPopup. For a list, children are its rows; for an input, children are the field or the body and
// actions the buttons. sub: a list's second title line. wide: a popup with a long text and a list may be wider.
// short: an input popup with a field as the app draws it in this height, for a scroll specimen; scrollTo as InputPopup's.
export function OverPage({ width = PHONE, height = PHONE_HEIGHT, page, kind = "input", title, label, sub, actions, keyboard = 0, lang, wide, short = false, scrollTo, children }) {
  const [real, setReal] = useState(null);
  const under = <div style={{ height: "100%", display: "flex", flexDirection: "column" }}><ScreenWidth.Provider value={width}>{page}</ScreenWidth.Provider></div>;
  const tall = real && ((kind === "list" && real.rows < real.count) || (kind === "input" && !real.fits));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "none", width: `${width}px` }}>
      <div lang={lang} style={{ width: `${width}px`, minHeight: `${height}px`, display: "flex", flexDirection: "column", outline: "var(--tasty-border-width) solid var(--tasty-border-frame)" }}>
        {kind === "list"
          ? <ListPopup title={title} label={label} sub={sub} under={under} keyboard={keyboard} expanded onFit={setReal}>{children}</ListPopup>
          : <InputPopup title={title} under={under} keyboard={keyboard} expanded={!short} short={short} scrollTo={scrollTo} wide={wide} onFit={setReal} actions={actions}>{children}</InputPopup>}
      </div>
      {tall && !short && <span style={caption}>Shown in full. In the app at {width} by {height}, the popup is taller than the space, as the Popup menus and Rename tab sections show.</span>}
    </div>
  );
}

// The body of a confirmation: the input popup's field place holds words instead, which may run to several lines.
// list: names under the words, such as the hosts that use a key. more: how many are not listed. t: the words function,
// for a frame in another language. ui: the names are the app's or the user's words, not values, so they are in the UI face.
export function ConfirmBody({ text, list, more, t = s, ui }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-text-primary)" }}>
      <span>{text}</span>
      {list && (
        <div style={{ display: "flex", flexDirection: "column", fontFamily: ui ? undefined : "var(--tasty-font-mono)", color: "var(--tasty-text-secondary)" }}>
          {list.map((n) => <span key={n} style={ui ? undefined : { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n}</span>)}
          {more > 0 && <span style={{ fontFamily: "var(--tasty-font-ui)" }}>{t("delete_key_more", more)}</span>}
        </div>
      )}
    </div>
  );
}

// The result of adding one alias on the SSH config page: its row with Added or Not added at the end, and for one not
// added, the reason under the row: the kind's words as a Reason (P3 c), then the failure's own text (ProfileFailure
// reason, such as which alias is taken) in a Details box (P4). Both wrap, and a long text folds with Show all, so each
// reads in full in every language. The row keeps its one-unit height; the reason starts where the row's name starts.
// reason: the kind's words. detail: the failure's own text. t: the words function.
export function AddResultRow({ alias, reason, detail, t = s }) {
  return (
    <>
      <ListRow icon="remote" name={alias} end={<Mark tone={reason ? "danger" : "success"}>{t(reason ? "config_add_failed" : "config_add_done")}</Mark>} />
      {reason && (
        <div style={{ padding: "0 var(--tasty-android-popup-padding-x) var(--tasty-space-sm) calc(var(--tasty-android-popup-padding-x) + var(--tasty-icon-size-md) + var(--tasty-space-md))" }}>
          <Reason tone="error">{reason}</Reason>
          {detail && (
            <div style={{ marginTop: "var(--tasty-space-xs)" }}>
              <RemoteText label={t("text_details")} lines={[detail]} showAll={(n) => t("text_show_all", n)} showLess={t("text_show_less")} />
            </div>
          )}
        </div>
      )}
    </>
  );
}

// The confirmation buttons: Cancel, then the confirming one, as the input popup orders them.
export function ConfirmActions({ ok, cancel = s("btn_cancel"), okProps = {} }) {
  return <><PopupButton label={cancel} /><PopupButton label={ok} primary {...okProps} /></>;
}

// The steps of a job that runs in order, such as adding a host or deleting a key. steps: string keys. at: the step
// running, or the one that failed when failed is set; steps before it are done, steps after it wait. at past the end:
// all done. A running step is a progress row; the others are rows with a mark that says done, waiting or failed.
export function StepList({ steps, at, failed }) {
  return steps.map((k, i) => {
    if (i === at && !failed) return <ProgressRow key={k} label={s(k)} />;
    const state = i < at ? "done" : i === at ? "failed" : "waiting";
    const mark = state === "done" ? <Mark tone="success">{s("step_done")}</Mark> : state === "failed" ? <Mark tone="danger">{s("step_failed")}</Mark> : <Mark>{s("step_waiting")}</Mark>;
    return <ListRow key={k} name={s(k)} end={mark} />;
  });
}

// Sample data. Names and paths are examples, not product values.
export const HOSTS = [
  { alias: "build-box", shell: "posix", open: 1, closed: 1, keys: ["id_ed25519"] },
  { alias: "nas", shell: "auto", open: 0, closed: 0, keys: ["id_ed25519", "work"] },
  { alias: "win-dev", shell: "powershell", open: 0, closed: 2, keys: ["retired"], problems: ["missing_key"] },
  { alias: "lab-gateway.internal.example.com", shell: "auto", open: 0, closed: 0, keys: [], problems: ["alias", "keys"] },
];
export const KEYS = [
  { name: "id_ed25519", used: ["build-box", "nas"] },
  { name: "work", used: ["nas"], noPublic: true },
  { name: "yubi-backup", used: [], locked: true },
  { name: "old-laptop", used: [], deleting: true },
];
export const CONFIG = [
  "# Copied from the desktop",
  "Host build-box",
  "    HostName build.example.com",
  "    User dev",
  "    IdentityFile ~/.ssh/id_ed25519",
  "",
  "Host nas",
  "    HostName 10.0.0.20",
  "    User admin",
  "",
  "Host win-dev",
  "    HostName win-dev.example.com",
  "    User dev",
  "    ProxyJump build-box",
  "",
  "Host *.lab",
  "    StrictHostKeyChecking yes",
  "    ServerAliveInterval 30",
];
export const STDERR = [
  "kex_exchange_identification: read: Connection reset by peer",
  "Connection reset by 203.0.113.7 port 22",
];
export const LONG_STDERR = [
  "debug1: Reading configuration data /data/user/0/dev.tasty.android/files/ssh/config",
  "debug1: /data/user/0/dev.tasty.android/files/ssh/config line 7: Applying options for nas",
  "debug1: Connecting to 10.0.0.20 [10.0.0.20] port 22.",
  "debug1: Connection established.",
  "debug1: Remote protocol version 2.0, remote software version OpenSSH_9.6",
  "debug1: Authenticating to 10.0.0.20:22 as 'admin'",
  "debug1: Server host key: ssh-ed25519 SHA256:3q2+7w1Jm0eXJ6Wj1mF0b8yQe1C4m9lS2nT7uV0wX4Y",
  "debug1: Authentications that can continue: publickey",
  "debug1: Offering public key: id_ed25519 ED25519 SHA256:hY5jw2R8mVq0bJt7Lk3sFq1nZ0aX9cWp4eUy6iO2dTg",
  "debug1: Authentications that can continue: publickey",
  "debug1: No more authentication methods to try.",
  "admin@10.0.0.20: Permission denied (publickey).",
];

export { s };
