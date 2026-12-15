import React from "react";
import { Button } from "../../../components/core/Button.jsx";
import { Icon as RcIcon } from "../../../components/core/Icon.jsx";
import { IconButton } from "../../../components/core/IconButton.jsx";
import { Spinner } from "../../../components/feedback/Spinner.jsx";
import { Tooltip } from "../../../components/feedback/Tooltip.jsx";
import { hn } from "./html_notice_copy.js";
import { HtmlNoticeArea, NoticeLoadingReason, noticeShell } from "./html_notice_area.jsx";
import { HtmlAddressBar, HtmlPageState, HtmlSizeBanner } from "./html_address_bar.jsx";
import { HsTab, HsPage, HtmlScriptBanner } from "./html_script_banner.jsx";

// HTML surface — REMOTE CONTENT blocked notice (banner over the page) + address-field marker.
// Designed 2026-11-01.
//
// Same life rules as the script notice (html_script_banner.jsx): fires only when the USER views the document,
// Allow reloads once, disabled while loading, no banner/marker on a failed (uncommitted) document, none while the
// global "Allow remote content" is on.
//
// Two document kinds, one shell (2026-11-10). `web` picks the copy; box, glyph, states, marker cell are shared.
//   file (local file:// document): allow binds to the committed document (URL + content fingerprint), survives a
//     reload of the same content, cleared by another document committing or by a restart. Remote allow and script
//     allow are independent; the script notice waits behind this one and shows when it goes.
//   web (top-level http(s) page typed into the address field): no fingerprint. Allow covers this showing only —
//     the reload Allow itself starts keeps it; the USER's reload, any navigation (same site too), Back and restart
//     clear it when that load commits, and the notice is back then, blocked (a new showing, even if it was dismissed
//     before). Until that commit the allow and its markers hold; a notice already up (before Allow) stays, loading.
//     Page area during any load of the page (2026-11-10; the user's reload measured on Linux, the reloads Allow
//     starts and the first load read from the code): the host hides the WebView from load start until the load
//     finishes and paints its Loading tile (HtmlPageState "loading"); band, notices and markers stay above it. On
//     the first load the notice shows at commit, so from commit until the load finishes notice and tile show together. So the web title names no load state: it is true over the tile and over the finished page.
//     Body key: picked every frame from the model's script sandbox value; changing the setting while the notice is
//     up swaps the body on the next frame (phase and dismissal unchanged).
//     Shown whenever the page is viewed, first at the load's commit (never before it): the static references are
//     unknown, so the notice does not wait for a blocked request.
//     Remote allow does not enable scripts. With the script sandbox on, the script notice (web copy) takes the SAME
//     slot right after the remote reload commits; the two never stack on a web page, and the script notice never
//     shows while remote is blocked (dismissing the remote notice leaves only its marker). The user's reload clears
//     both allows and starts again at the remote notice.
//
// Box boundaries: tab strip → address band [nav | field [kind glyph | address | skipped Tag | REMOTE MARKER]]
//   → WebView rect, with the one shown notice (size → REMOTE → script) floating over its top (html_notice_area.jsx).
// Banner = BannerShell > row [glyph globeOff | body (title + body, wrap, never clamp) | action] + dismiss slot (top-right,
//   hover). Narrow (surface < banner-narrow-below 440): action wraps under the body, body-aligned.
// Marker = 20 cell (html-remote-marker-hit) at the END of the address field. Shown when the banner is NOT:
//   blocked (dismissed, or blocked-observed with no static reference) = globeOff glyph-dim, click → banner shows
//   (never allows on its own); allowed = globe text-muted, tooltip only. Tooltip TOP.




const RC_KEYS = { title: "title", body: "body", action: "action", reloading: "reloading", actionLoading: "action_loading", markerBlocked: "marker_blocked", markerAllowed: "marker_allowed",
  // Top-level http(s) page (`web`). action, reloading, actionLoading and markerBlocked are shared.
  titleWeb: "title_web", bodyWeb: "body_web", markerAllowedWeb: "marker_allowed_web",
  // The web body while the script sandbox is off: no script notice follows and the page's own scripts already run, so
  // network scripts join the blocked list and the "requested separately" sentence goes.
  bodyWebSandboxOff: "body_web_sandbox_off" };
const rcCopy = (lang) => Object.fromEntries(Object.entries(RC_KEYS).map(([k, v]) => [k, hn("banner.html_remote." + v, lang)]));
const RC_COPY = rcCopy("en");

// state: "blocked" | "loading" | "reloading" — identical visual rules to HtmlScriptBanner.
// web: top-level http(s) page copy (titleWeb/bodyWeb). loading: the disabled Allow has its reason on the card.
// sandboxOff (web only): the script sandbox is off → bodyWebSandboxOff. Title, action and states are unchanged.
function HtmlRemoteBanner({ state = "blocked", hover = false, narrow = false, web = false, sandboxOff = false, opaque = false, lang = "en" }) {
  const RC_COPY = rcCopy(lang);
  const [h, setH] = React.useState(false);
  const showX = (hover || h) && state !== "reloading";
  const reloading = state === "reloading";
  const action = reloading ? (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)", height: "var(--tasty-button-height-sm)", fontSize: "var(--tasty-banner-body-font-size)", color: "var(--tasty-banner-body-fg)", whiteSpace: "nowrap" }}>
      <Spinner size="var(--tasty-icon-size-sm)" />{RC_COPY.reloading}
    </span>
  ) : state === "loading" ? (
    <Button size="sm" variant="secondary" disabled style={{ whiteSpace: "nowrap" }}>{RC_COPY.action}</Button>
  ) : (
    <Button size="sm" variant="secondary" style={{ whiteSpace: "nowrap" }}>{RC_COPY.action}</Button>
  );
  return (
    <div data-surface="banner" onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)} style={{ position: "relative", ...noticeShell(opaque) }}>
      <div style={{ display: "flex", flexWrap: narrow ? "wrap" : "nowrap", alignItems: narrow ? "flex-start" : "center", gap: "var(--tasty-banner-gap)",
        padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)",
        paddingRight: "calc(var(--tasty-icon-button-size-sm) + var(--tasty-space-sm) + var(--tasty-space-xs))" }}>
        <span style={{ display: "inline-flex", flex: "none", alignSelf: "flex-start", marginTop: "var(--tasty-banner-glyph-offset)", color: "var(--tasty-html-remote-banner-glyph)" }}>
          <RcIcon name="globeOff" size="var(--tasty-icon-size-md)" />
        </span>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-banner-text-gap)" }}>
          <div style={{ fontSize: "var(--tasty-banner-title-font-size)", fontWeight: "var(--tasty-font-weight-semibold)", lineHeight: "var(--tasty-line-height-ui)", textWrap: "pretty" }}>{web ? RC_COPY.titleWeb : RC_COPY.title}</div>
          <div style={{ fontSize: "var(--tasty-banner-body-font-size)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-banner-body-fg)", textWrap: "pretty" }}>{web ? (sandboxOff ? RC_COPY.bodyWebSandboxOff : RC_COPY.bodyWeb) : RC_COPY.body}</div>
          {state === "loading" && <NoticeLoadingReason>{RC_COPY.actionLoading}</NoticeLoadingReason>}
        </div>
        {/* Narrow: the action takes its own line at the body's left edge, as the app's ActionRow places it. The line
            box spans the content width and the indent is its left padding, so it ends at the content edge. */}
        <span style={{ flex: "none", display: "flex", width: narrow ? "100%" : "auto",
          paddingLeft: narrow ? "calc(1 * var(--tasty-icon-size-md) + 1 * var(--tasty-banner-gap))" : 0 }}>{action}</span>
      </div>
      <span style={{ position: "absolute", top: "var(--tasty-banner-padding-y)", right: "var(--tasty-space-sm)", display: "flex",
        opacity: showX ? 1 : 0, transition: "opacity var(--tasty-banner-fade) var(--tasty-ease-ui)" }}>
        <IconButton size="sm" aria-label="Dismiss"><RcIcon name="close" /></IconButton>
      </span>
    </div>
  );
}

// kind: "blocked" | "allowed" · web: allowed tooltip says "this showing" (markerAllowedWeb); glyphs and inks are shared.
function HtmlRemoteMarker({ kind = "blocked", hover = false, web = false, open = false, lang = "en" }) {
  const RC_COPY = rcCopy(lang);
  const allowed = kind === "allowed";
  const [h, setH] = React.useState(false);
  const label = allowed ? (web ? RC_COPY.markerAllowedWeb : RC_COPY.markerAllowed) : RC_COPY.markerBlocked;
  return (
    <Tooltip placement="top" open={open} content={label}>
      <span role={allowed ? "img" : "button"} aria-label={label} onMouseEnter={() => setH(true)} onMouseLeave={() => setH(false)}
        style={{ display: "inline-flex", flex: "none", alignItems: "center", justifyContent: "center", marginRight: "calc(-1 * var(--tasty-space-xs))",
          width: "var(--tasty-html-remote-marker-hit)", height: "var(--tasty-html-remote-marker-hit)", borderRadius: "var(--tasty-radius-sm)",
          cursor: allowed ? "default" : "pointer", background: !allowed && (hover || h) ? "var(--tasty-html-remote-marker-hover-bg)" : "transparent",
          color: allowed ? "var(--tasty-html-remote-marker-allowed-fg)" : hover || h ? "var(--tasty-html-remote-marker-fg-hover)" : "var(--tasty-html-remote-marker-fg)" }}>
        <RcIcon name={allowed ? "globe" : "globeOff"} size="var(--tasty-html-remote-marker-size)" />
      </span>
    </Tooltip>
  );
}

// stand-in for a page whose remote stylesheet/images did not load (not tasty chrome)
// The dashed boxes are the page's own broken-image placeholders: page content the specimen depicts, not an
// annotation mark (RULES.md section 14), so they keep a page edge (border-default) and not specimen-annotation-border.
function RcUnstyledPage({ label = "report.html" }) {
  const line = (w) => <span style={{ height: "var(--tasty-space-sm)", width: w, background: "var(--tasty-surface-raised)", borderRadius: "var(--tasty-radius-sm)" }} />;
  const broken = (w) => (
    <span style={{ width: w, height: "var(--tasty-size-40)", flex: "none", border: "var(--tasty-border-width) dashed var(--tasty-border-default)", borderRadius: "var(--tasty-radius-sm)",
      display: "inline-flex", alignItems: "center", justifyContent: "center", color: "var(--tasty-text-disabled)" }}><RcIcon name="image" size="var(--tasty-icon-size-sm)" /></span>
  );
  return (
    <div style={{ flex: 1, minHeight: 0, background: "var(--tasty-surface-terminal-focused-bg)", padding: "var(--tasty-space-md)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)" }}>
      <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-micro)", color: "var(--tasty-text-placeholder)" }}>WebView — {label} · remote CSS + images not loaded</span>
      {line("40%")}{line("92%")}
      <span style={{ display: "flex", gap: "var(--tasty-space-sm)" }}>{broken("var(--tasty-size-64)")}{broken("var(--tasty-size-64)")}</span>
      {line("75%")}
    </div>
  );
}

// Whole surface for the comparison grid.
// remote / script: banner state or null · remoteMarker: "blocked" | "allowed" | null · scriptMarker: tab marker kind or null
// size: mirror size banner, first in the queue ("file" | "limit" | null) · sizeProps: its name, size and waiting files
// One notice shows. A waiting remote or script notice already has its blocked marker, as after ×.
// A local script notice takes bodyRemote while remote content is still blocked.
// · page: "unstyled" | "styled" | "loading" (host Loading tile)
// web (2026-11-10): top-level http(s) page — `web` address field (link glyph), web copy on both notices and both
//   allowed tooltips. A web page never passes remote and script together (they take the same slot in turn).
// loading: the band's Reload shows busy (a load is in flight, not yet committed).
const RC_WEB = { label: "Getting started", address: "https://docs.example.com/guide/getting-started", page: "docs.example.com" };
// sandboxOff: the remote notice takes its sandbox-off web body.
function HtmlRemoteSurfaceG({ width, height = 300, narrow = false, remote = null, script = null, remoteMarker = null, scriptMarker = null, size = null, page = "unstyled", mirror = false, web = false, loading = false, sandboxOff = false, sizeProps, opaque = false, lang = "en", children }) {
  const shared = { narrow, opaque, lang };
  const notices = [
    size && <HtmlSizeBanner key="size" kind={size} {...shared} {...sizeProps} />,
    remote && <HtmlRemoteBanner key="remote" state={remote} {...shared} web={web} sandboxOff={sandboxOff} />,
    script && <HtmlScriptBanner key="script" state={script} remote={remoteMarker === "blocked"} {...shared} web={web} />,
  ].filter(Boolean);
  const waits = (key) => notices.slice(1).some((n) => n.key === key);
  const rMark = remoteMarker || (waits("remote") ? "blocked" : null);
  const sMark = scriptMarker || (waits("script") ? "blocked" : null);
  const kind = web ? "web" : mirror ? "remote" : "local";
  const address = web ? RC_WEB.address : mirror ? "/home/me/reports/q3/report.html" : "~/reports/q3/report.html";
  return (
    <div style={{ width, height, flex: width ? "none" : 1, minWidth: 0, display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)", overflow: "hidden" }}>
      <div style={{ display: "flex", flex: "none", background: "var(--tasty-bg-sidebar)" }}>
        <HsTab label={web ? RC_WEB.label : "report.html"} icon="html" active marker={sMark} markerWeb={web} />
      </div>
      <HtmlAddressBar kind={kind} address={address} narrow={narrow} state={loading ? "loading" : "idle"}
        trailing={rMark ? <HtmlRemoteMarker kind={rMark} web={web} lang={lang} /> : null} />
      <HtmlNoticeArea notices={notices}>
      {children ? children : page === "loading" ? <HtmlPageState kind="loading" /> : page === "styled" ? <HsPage label={web ? RC_WEB.page : undefined} /> : <RcUnstyledPage label={web ? RC_WEB.page : undefined} />}
      </HtmlNoticeArea>
    </div>
  );
}

export { HtmlRemoteBanner, HtmlRemoteMarker, HtmlRemoteSurfaceG, RC_COPY, RC_WEB };
