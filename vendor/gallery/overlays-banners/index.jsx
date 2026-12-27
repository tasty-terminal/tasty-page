import React from "react";
import { PageStates, Views, View } from "../parts/specimen.jsx";
import { STATES } from "./states.jsx";
import { HtmlNoticesSection } from "./html-notices.jsx";
import { IconButton, Kbd, Tag, Button as BButton, Icon as BIcon, Spinner as BSpinner } from "../../components/index.js";
import { HtmlSizeBanner, HtmlAddressBar } from "../../ui_kits/terminal/overlays/html_address_bar.jsx";
import { HtmlRemoteSurfaceG, HtmlRemoteBanner, HtmlRemoteMarker, RC_WEB } from "../../ui_kits/terminal/overlays/html_remote_banner.jsx";
import { HtmlScriptBanner, HtmlSurfaceG, TermSurfaceG, HsTab } from "../../ui_kits/terminal/overlays/html_script_banner.jsx";
import { BannerScope, MouseCaptureBannerG, MouseCaptureHitZone, BlacklistEditorG, BannerShellG, TtlBannerG, StackDemoG, BannerMoreMenuG, BannerMoreDemoG, ic } from "../parts/overlay-frames.jsx";
import { Section, Spec, Stage, Meta, Note, Do, Dont } from "../parts/specimen.jsx";


// Tasty Gallery — Overlays · Banners (the 4th overlay family)
// One of the five Overlays sub-pages (dialogs · windows · popups · banners · tutorial). Frame components are shared from
// parts/overlay-frames.jsx (parts/overlay-frames.jsx); this file holds only the
// page's specimens + nav. See the other overlays-*.jsx for the rest.







// Narrow rule (2026-10-09 b10, banner-narrow-scope): under --tasty-banner-narrow-below (judged on the SCOPE content width) the
// action button wraps under the text, starting at the body's left edge; × stays in the top-right like the HTML banner.
function BannerActionsG({ narrow, action, children }) {
  const x = <IconButton size="sm" aria-label="Dismiss">{ic.x}</IconButton>;
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-banner-gap)", padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)" }}>
      {children[0]}
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-banner-gap)" }}>
        {children[1]}
        {narrow && <span style={{ display: "flex" }}>{action}</span>}
      </div>
      {narrow ? <span style={{ flex: "none", display: "flex" }}>{x}</span> : <span style={{ flex: "none", display: "flex", gap: "var(--tasty-space-xs)", alignItems: "center" }}>{action}{x}</span>}
    </div>
  );
}
// 2026-10-09 — attach mirror terminal-size sync failed (after the one automatic retry).
// Body = TWO lines (b10, attach-sync-banner-body-cut): names line (one line, names ellipsise) + fixed copy line (wraps, never cut).
// b11 (attach-sync-name-floor): the 40 floor applies only while shrinking — box = min(natural, max(floor, shrunk)).
// A name shorter than the floor keeps its own width, so " ×k" / " +n" follow right after it.
// lead: the ", " before a second name. It sits inside this name's ellipsis box, so the box cuts it like the name;
// the box's floor and maximum are the name's own plus the lead's width.
function SyncNameG({ n, lead = null }) {
  const ref = React.useRef(null);
  const leadRef = React.useRef(null);
  const [floor, setFloor] = React.useState("var(--tasty-attach-sync-name-min-width)");
  const [leadW, setLeadW] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const fl = parseFloat(getComputedStyle(el).getPropertyValue("--tasty-attach-sync-name-min-width")) || 40;
    const prev = el.style.minWidth; el.style.minWidth = "0px";
    const lw = leadRef.current ? leadRef.current.getBoundingClientRect().width : 0;
    const nat = el.scrollWidth - lw; el.style.minWidth = prev;
    setLeadW(lw);
    if (nat < fl) setFloor(nat + "px");
  }, [n, lead]);
  const withLead = (w) => (leadW ? `calc(${w} + ${leadW}px)` : w);
  return <span ref={ref} style={{ flex: "0 1 auto", minWidth: withLead(floor), maxWidth: withLead("var(--tasty-attach-sync-name-max-width)"), overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "var(--tasty-text-secondary-raised)" }}>{lead ? <span ref={leadRef} style={{ color: "var(--tasty-banner-body-fg)" }}>{lead}</span> : null}{n}</span>;
}
// The app's narrow rule for a banner whose scope is the box it sits in: narrow when that box's content width is under
// --tasty-banner-narrow-below. The ink table passes narrow="auto", so at 390 the action wraps under the text as in the
// app and the names line keeps its fixed pieces (" ×k", " +n") inside the line instead of past its clip.
// scope: a selector for an ancestor that stands for the app's surface. The judged width is then that box's outer width,
// as the app measures the surface before the banner margin.
function useScopeNarrow(on, scope) {
  const ref = React.useRef(null);
  const [narrow, setNarrow] = React.useState(false);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!on || !el) return undefined;
    const box = (scope && el.closest(scope)) || el;
    // The fractional box width, not clientWidth: clientWidth rounds, so 439.5 would read 440 and stay wide.
    const judge = () => setNarrow(box.getBoundingClientRect().width < parseFloat(getComputedStyle(el).getPropertyValue("--tasty-banner-narrow-below")));
    judge();
    const ro = new ResizeObserver(judge); ro.observe(box);
    return () => ro.disconnect();
  }, [on, scope]);
  return [ref, narrow];
}
// The same narrow rule for the other banners in the ink tables that have a narrow layout (HTML script, remote content,
// size): children is a function of the judged narrow value.
function ScopeNarrowG({ children, scope }) {
  const [ref, narrow] = useScopeNarrow(true, scope);
  return <div ref={ref} style={{ minWidth: 0 }}>{children(narrow)}</div>;
}
// b11 (attach-sync-duplicate-names): equal display names collapse into one entry + a muted “×k” that never shrinks.
// “N surfaces” still counts surfaces; +n counts the remaining entries.
function AttachSizeSyncBannerG({ names = ["build"], retrying = false, narrow: narrowProp }) {
  const auto = narrowProp === "auto";
  const [scopeRef, scopeNarrow] = useScopeNarrow(auto);
  const narrow = auto ? scopeNarrow : narrowProp;

  const many = names.length > 1;
  const groups = [];
  names.forEach((n) => { const g = groups.find((x) => x.n === n); g ? g.k++ : groups.push({ n, k: 1 }); });
  const shown = groups.slice(0, 2);
  const rest = groups.length - shown.length;
  const body = { fontSize: "var(--tasty-banner-body-font-size)", color: "var(--tasty-banner-body-fg)" };
  const banner = (
    <BannerShellG>
      <BannerActionsG narrow={narrow} action={<BButton variant="secondary" size="sm" disabled={retrying} leadingIcon={retrying ? <BSpinner size="var(--tasty-icon-size-sm)" /> : undefined}
          style={retrying ? undefined : { background: "var(--tasty-banner-button-bg)", borderColor: "var(--tasty-banner-button-border)" }}>{many ? "Retry all" : "Retry"}</BButton>}>
        <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-banner-glyph-offset)", color: "var(--tasty-attach-sync-glyph)" }}><BIcon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-banner-text-gap)" }}>
          <span style={{ fontSize: "var(--tasty-banner-title-font-size)", fontWeight: "var(--tasty-font-weight-semibold)" }}>Couldn't sync the terminal size with the remote</span>
          <span style={{ ...body, display: "flex", alignItems: "baseline", whiteSpace: "nowrap", minWidth: 0, overflow: "hidden" }}>
            {many ? <span style={{ flex: "none" }}>{names.length} surfaces —&nbsp;</span> : null}
            {shown.map(({ n, k }, i) => <React.Fragment key={n}><SyncNameG n={n} lead={i > 0 ? ",\u00a0" : null} />{k > 1 ? <span style={{ flex: "none", color: "var(--tasty-banner-body-fg)" }}>&nbsp;×{k}</span> : null}</React.Fragment>)}
            {rest > 0 ? <span style={{ flex: "none" }}>&nbsp;+{rest}</span> : null}
          </span>
          <span style={body}>The remote may still be using the old size.</span>
        </div>
      </BannerActionsG>
    </BannerShellG>
  );
  return auto ? <div ref={scopeRef} style={{ minWidth: 0 }}>{banner}</div> : banner;
}
const NAV = [
  { id: "banner", label: "Banner" },
  { id: "shellintegration", label: "Shell integration missing" },
  { id: "mousecapture", label: "Mouse capture" },
  { id: "more", label: "Banner more menu" },
  { id: "blacklist", label: "Capture blacklist" },
  { id: "htmlnotices", label: "HTML notices over the page" },
  { id: "htmlscript", label: "HTML script notice" },
  { id: "attachsizesync", label: "Attach size sync failed" },
  { id: "htmlremotesize", label: "HTML mirror size notices" },
  { id: "htmlremote", label: "HTML remote content notice" },
  { id: "bodyink", label: "Body ink · Mocha / Latte" },
];

// 2026-11-01 — remote content blocked. §3 variants 1–10 of the request.
const RC_VARIANTS = [
  ["1 · remote CSS + images, no scripts — blocked", { remote: "blocked" }],
  ["2 · loading a new document — Allow disabled, with the reason on the card", { remote: "loading" }],
  ["3 · after Allow — reloading", { remote: "reloading" }],
  ["4 · allowed — no banner, globe marker in the address field", { remoteMarker: "allowed", page: "styled" }],
  ["5 · × dismissed — still blocked, globeOff marker (click → banner)", { remoteMarker: "blocked" }],
  ["6a · scripts + remote — remote shows, scripts wait (tab lock)", { remote: "blocked", script: "blocked" }],
  ["6b · scripts allowed only — remote notice stays", { remote: "blocked", scriptMarker: "allowed" }],
  ["6c · remote allowed only — script notice stays", { script: "blocked", remoteMarker: "allowed", page: "styled" }],
  ["7 · only network-src scripts — remote notice only (nothing runnable yet)", { remote: "blocked" }],
  ["7′ · …after remote Allow — scripts now runnable, script notice (plain body)", { script: "blocked", remoteMarker: "allowed", page: "styled" }],
  ["8a · missed by the scan, block OBSERVED (Windows) — marker only", { remoteMarker: "blocked" }],
  ["8b · missed by the scan, no OS signal (macOS) — nothing to show", {}],
  ["10 · global “Allow remote content” on — no notice, no marker", { page: "styled" }],
];
function RcThemeGrid({ label, attr }) {

  return (
    <div {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
      <span style={{ fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{label}</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-md)", alignItems: "flex-start" }}>
        {RC_VARIANTS.map(([cap, p]) => (
          <div key={cap} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", width: "var(--tasty-size-480)" }}>
            <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{cap}</span>
            <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlRemoteSurfaceG {...p} height={300} /></div>
          </div>
        ))}
        {[["9a · narrow (360) — variant 1", { remote: "blocked" }, 340], ["9b · narrow (360) — variant 6a, scripts wait", { remote: "blocked", script: "blocked" }, 340]].map(([cap, p, h]) => (
          <div key={cap} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
            <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{cap}</span>
            <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlRemoteSurfaceG {...p} narrow width="var(--tasty-size-360)" height={h} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

// 2026-11-10 — top-level http(s) page (decisions 20 · 25). States of both notices with the web copy, wide and narrow.
function RcWebStateGrid({ label, attr }) {

  const cap = (t) => <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · {t}</span>;
  const rows = [
    ["remote · blocked", (n) => <HtmlRemoteBanner web narrow={n} />],
    ["remote · hover — × revealed", (n) => <HtmlRemoteBanner web hover narrow={n} />],
    ["remote · loading — Allow disabled until commit", (n) => <HtmlRemoteBanner web state="loading" narrow={n} />],
    ["remote · reloading", (n) => <HtmlRemoteBanner web state="reloading" narrow={n} />],
    ["remote · blocked · script sandbox off — network scripts listed, no script sentence", (n) => <HtmlRemoteBanner web sandboxOff narrow={n} />],
    ["script · blocked (after the remote reload)", (n) => <HtmlScriptBanner web narrow={n} />],
    ["script · loading — Allow disabled until commit", (n) => <HtmlScriptBanner web state="loading" narrow={n} />],
    ["script · reloading", (n) => <HtmlScriptBanner web state="reloading" narrow={n} />],
  ];
  return (
    <div {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
      {[["wide (≥ 440)", false, "var(--tasty-size-560)"], ["narrow (< 440)", true, "var(--tasty-size-360)"]].map(([w, n, width]) => (
        <div key={w} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", width, maxWidth: "100%" }}>
          {rows.map(([t, draw]) => (
            <React.Fragment key={t}>
              {cap(`${w} · ${t}`)}
              {draw(n)}
            </React.Fragment>
          ))}
        </div>
      ))}
    </div>
  );
}

// The two markers on a web page: remote = end of the `web` address field, scripts = tab cell right cluster.
function RcWebMarkerGrid({ label, attr }) {

  const cap = (t) => <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · {t}</span>;
  const frame = (child) => <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>{child}</div>;
  const tab = (marker) => frame(<div style={{ display: "flex", background: "var(--tasty-bg-sidebar)" }}><HsTab label={RC_WEB.label} icon="html" active marker={marker} markerWeb /></div>);
  const bar = (marker) => frame(<HtmlAddressBar kind="web" address={RC_WEB.address} trailing={<HtmlRemoteMarker kind={marker} web />} />);
  return (
    <div {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", width: "var(--tasty-size-460)", maxWidth: "100%", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
      {cap("remote marker · blocked (notice dismissed)")}{bar("blocked")}
      {cap("remote marker · allowed (this showing)")}{bar("allowed")}
      {cap("script marker · blocked (notice dismissed)")}{tab("blocked")}
      {cap("script marker · allowed (this showing)")}{tab("allowed")}
    </div>
  );
}

// §4a flow, one frame per step (hidden states: they only follow each other in time). Follows the page theme.
const RC_WEB_FLOW = [
  ["web-flow-1-blocked", "1 · page viewed — the remote notice first shows when the load commits, already blocked · no marker · no script notice", { remote: "blocked" }],
  ["web-flow-1-loading", "1 · first load, committed but not finished — the notice, blocked, over the host's Loading tile until the load finishes · Reload busy", { remote: "blocked", loading: true, page: "loading" }],
  ["web-flow-2-reloading", "2 · Allow remote content — reloading · page area: the host's Loading tile until the load finishes · remote marker allowed at once (the allow is recorded before the reload)", { remote: "reloading", remoteMarker: "allowed", loading: true, page: "loading" }],
  ["web-flow-2-script", "2 · reload committed — remote marker allowed, script notice takes the same slot", { script: "blocked", remoteMarker: "allowed", page: "styled" }],
  ["web-flow-3-reloading", "3 · Allow scripts on this page — reloading, remote stays allowed · page area: the host's Loading tile until the load finishes · tab marker allowed at once (the allow is recorded before the reload)", { script: "reloading", remoteMarker: "allowed", scriptMarker: "allowed", page: "loading", loading: true }],
  ["web-flow-3-allowed", "3 · reload committed — no notice · remote marker allowed · tab marker allowed", { remoteMarker: "allowed", scriptMarker: "allowed", page: "styled" }],
  ["web-flow-4a-loading", "4a · user reload before Allow — page area: the host's Loading tile until the load finishes · the notice stays above it, loading: Allow disabled, Reload busy, until the reload commits", { remote: "loading", loading: true, page: "loading" }],
  ["web-flow-4b-loading", "4b · user reload after Allow (from step 3) — page area: the host's Loading tile · no notice · remote and tab markers stay allowed until commit (that load's scripts do not run) · Reload busy", { remoteMarker: "allowed", scriptMarker: "allowed", page: "loading", loading: true }],
  ["web-flow-4-reloaded", "4 · reload committed (4a or 4b; also another page, Back, restart) — both allows cleared, remote notice blocked as at step 1, shown even if dismissed before", { remote: "blocked" }],
  ["web-flow-x-remote", "× at step 1 — globeOff marker only · no script notice while remote is blocked", { remoteMarker: "blocked" }],
  ["web-flow-x-script", "× at step 2 — remote marker allowed · tab lock · marker click shows the notice again", { remoteMarker: "allowed", scriptMarker: "blocked", page: "styled" }],
  ["web-flow-global-remote", "global Allow remote content on · sandbox on — script notice at once, no remote notice or marker", { script: "blocked", page: "styled" }],
  ["web-flow-sandbox-off-1", "script sandbox off · step 1 — remote notice with the sandbox-off body (network scripts listed, no script sentence)", { remote: "blocked", sandboxOff: true }],
  ["web-flow-sandbox-off-2", "script sandbox off · remote reload committed — remote marker allowed · no script notice · no tab marker", { remoteMarker: "allowed", page: "styled" }],
];
const RC_WEB_TIPS = [
  ["web-tip-remote-allowed", "remote marker · allowed tooltip", () => <HtmlAddressBar kind="web" address={RC_WEB.address} trailing={<HtmlRemoteMarker kind="allowed" web open />} />],
  ["web-tip-remote-blocked", "remote marker · blocked tooltip", () => <HtmlAddressBar kind="web" address={RC_WEB.address} trailing={<HtmlRemoteMarker kind="blocked" web open />} />],
  ["web-tip-script-allowed", "script marker · allowed tooltip", () => <div style={{ display: "flex", background: "var(--tasty-bg-sidebar)" }}><HsTab label={RC_WEB.label} icon="html" active marker="allowed" markerWeb markerOpen /></div>],
  ["web-tip-script-blocked", "script marker · blocked tooltip", () => <div style={{ display: "flex", background: "var(--tasty-bg-sidebar)" }}><HsTab label={RC_WEB.label} icon="html" active marker="blocked" markerWeb markerOpen /></div>],
];

// 2026-11-05 — body ink on the banner shell, every banner kind in both themes.
function BodyInkGrid({ label, theme }) {

  const rows = [
    ["mouse capture", <MouseCaptureBannerG />],
    ["HTML script", <ScopeNarrowG>{(n) => <HtmlScriptBanner narrow={n} />}</ScopeNarrowG>],
    ["HTML script · reloading", <ScopeNarrowG>{(n) => <HtmlScriptBanner state="reloading" narrow={n} />}</ScopeNarrowG>],
    ["HTML remote content", <ScopeNarrowG>{(n) => <HtmlRemoteBanner narrow={n} />}</ScopeNarrowG>],
    ["HTML remote content · web page", <ScopeNarrowG>{(n) => <HtmlRemoteBanner web narrow={n} />}</ScopeNarrowG>],
    ["HTML script · web page", <ScopeNarrowG>{(n) => <HtmlScriptBanner web narrow={n} />}</ScopeNarrowG>],
    ["HTML mirror · large file, more waiting", <ScopeNarrowG>{(n) => <HtmlSizeBanner more={2} narrow={n} />}</ScopeNarrowG>],
    ["HTML mirror · cumulative limit", <ScopeNarrowG>{(n) => <HtmlSizeBanner kind="limit" narrow={n} />}</ScopeNarrowG>],
    ["attach size sync · names line", <AttachSizeSyncBannerG names={["build", "build", "logs"]} narrow="auto" />],
    ["shell integration missing · TTL", <TtlBannerG ttl={10} glyph={<BIcon name="alertTriangle" size="var(--tasty-icon-size-md)" />} glyphColor="var(--tasty-accent-warning-raised)" title="Shell integration not detected" body="Command-completion hooks (docker build, just run, etc.) need OSC 133 shell integration. See docs/features/hooks for setup." />],
  ];
  return (
    <div data-theme={theme} style={{ flex: "1 1 var(--tasty-size-440)", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
      <span style={{ fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{label}</span>
      {rows.map(([cap, el]) => (
        <div key={cap} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{cap}</span>
          {el}
        </div>
      ))}
    </div>
  );
}

function RemainingInkGrid({ label, theme }) {

  const rows = [
    ["TTL countdown", <TtlBannerG ttl={10} glyph={<BIcon name="alertTriangle" size="var(--tasty-icon-size-md)" />} glyphColor="var(--tasty-accent-warning-raised)" title="Shell integration not detected" />],
    ["⋯ menu · program name unknown · reason line", <BannerMoreMenuG app={null} />],
    ["large file · ghost Decline", <ScopeNarrowG>{(n) => <HtmlSizeBanner narrow={n} />}</ScopeNarrowG>],
    ["cumulative limit · ghost Stop", <ScopeNarrowG>{(n) => <HtmlSizeBanner kind="limit" narrow={n} />}</ScopeNarrowG>],
    ["long title · wraps, no clamp", <ScopeNarrowG>{(n) => <HtmlSizeBanner title="Long title sample: a longer translation or a future string wraps to as many lines as it needs and is never cut off, whether it runs to two lines, to three, or to more than that at this card width" narrow={n} />}</ScopeNarrowG>],
    ["sample title ink", <TtlBannerG />],
  ];
  return (
    <div data-theme={theme} style={{ flex: "1 1 var(--tasty-size-440)", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)" }}>
      <span style={{ fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{label}</span>
      {rows.map(([cap, el]) => (
        <div key={cap} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{cap}</span>
          {el}
        </div>
      ))}
    </div>
  );
}

// Ink over its composited ground, token by token. Tag and Kbd rows are swatches because their live specimens come from
// components/bundle.js; the size notice beside them is live and reads the banner button token directly.
const CLOSED_INK = [
  ["Banner Secondary", "banner-button-bg", null, "text-primary", "Allow", "6.31", "7.06"],
  ["Kbd", "kbd-bg", null, "kbd-fg", "Ctrl", "7.10", "5.17"],
  ["Kbd +", "surface-raised", null, "kbd-plus-fg", "+", "5.65", "5.17"],
  ["Tag default", "tag-bg", null, "tag-fg", "terminal", "7.10", "5.17"],
  ["Tag success", "tag-bg", null, "tag-success-fg", "running", "8.46", "4.91"],
  ["Tag warning", "tag-bg", null, "tag-warning-fg", "3.2 MB", "9.89", "5.25"],
  ["Tag attention", "tag-bg", null, "tag-attention-fg", "attention", "7.10", "5.12"],
  ["Tag danger", "tag-bg", null, "tag-danger-fg", "danger", "5.43", "4.79"],
  ["Tag info", "tag-bg", null, "tag-info-fg", "built-in", "8.08", "4.87"],
  ["Menu row, hover", "surface-raised", "overlay-hover", "menu-item-fg-hover", "Don't ask for this app", "6.78", "6.36"],
  ["Ghost on raised, hover", "surface-raised", "overlay-hover", "button-ghost-raised-fg-hover", "Decline", "6.78", "6.36"],
  ["Selected row", "surface-active", null, "text-on-active", "report.html", "4.62", "5.39"],
  ["Selected row, hover", "surface-active", "overlay-hover", "text-on-active", "report.html", "3.79", "4.57"],
  ["Accent glyph on selected row", "surface-active", null, "accent-primary-on-active", "✓", "3.17", "3.83"],
  ["Secondary on raised, pressed (3:1 floor)", "surface-raised", "overlay-active", "text-primary", "Add", "5.97", "3.98"],
];
function ClosedInkTable({ label, theme }) {
  const col = theme === "latte" ? 6 : 5;
  return (
    <div data-theme={theme} style={{ flex: "1 1 var(--tasty-size-440)", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
      <span style={{ fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{label}</span>
      {CLOSED_INK.map((r) => (
        <div key={r[0]} data-ink-row={r[0]} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
          <span style={{ flex: 1, minWidth: 0, fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-primary)" }}>{r[0]}</span>
          <span data-ink-sample="" style={{ flex: "none", padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderRadius: "var(--tasty-radius-sm)", fontSize: "var(--tasty-font-size-caption)", whiteSpace: "nowrap",
            color: "var(--tasty-" + r[3] + ")", backgroundColor: "var(--tasty-" + r[1] + ")",
            backgroundImage: r[2] ? "linear-gradient(var(--tasty-" + r[2] + "), var(--tasty-" + r[2] + "))" : "none" }}>{inkSample(r[4])}</span>
          <span style={{ flex: "none", width: "var(--tasty-size-32)", textAlign: "right", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-primary)" }}>{r[col]}</span>
        </div>
      ))}
    </div>
  );
}

function Page() {
  return (
    <>
<Section id="banner" title="Banner — the floating top notice">
        <Spec id="banner-shell-the-4th-overlay-family" title="Banner shell — the 4th overlay family"
          when={<>After Modal / Popup / Toast, <b>Banner</b> is the fourth overlay concept. It floats at the <b>top of a scope's content area</b> (View / Workspace / Pane / Tab / Surface) and <b>never covers the tab bar</b> — full width minus <b>8px</b> side margins, <b>8px</b> top margin, <b>no bottom margin</b>, <b>8px</b> radius, variable height. Unlike a Toast it <b>consumes its own mouse</b> and can carry <b>actions</b>; unlike a Popup it takes <b>no keyboard focus</b> and has no titlebar/drag. Fired only by <b>direct user action</b> — never from agent/IPC. The example below is the first use: a TUI mouse-capture notice.</>}>
          <Stage variant="solo center" style={{ padding: 20, background: "var(--tasty-bg-app)" }}>
            <BannerScope height={250}><MouseCaptureBannerG /></BannerScope>
          </Stage>
          <Meta
            specs={[["family", "Modal · Popup · Toast · Banner"], ["position", "top of content, below the tab bar"], ["width", "100% − 16px (8px each side)"], ["margin", "8 top / 8 sides · 0 bottom"], ["radius", <>8px (<span className="tok">--tasty-banner-radius</span>)</>], ["height", "variable — per banner"], ["lifetime", "no action → TTL (auto-dismiss) · has action → until the action or ×"], ["fires on", "user action only (never IPC/agent)"]]}
            tokens={[{ tok: "--tasty-banner-bg", use: "surface0 fill", color: "var(--tasty-banner-bg)" }, { tok: "--tasty-banner-border", use: "1px edge", color: "var(--tasty-banner-border)" }, { tok: "--tasty-banner-shadow", use: "floating lift" }, { tok: "--tasty-banner-margin", use: "8px top/sides" }]} />
          <Do><b>Do</b> reach for a Banner when there's an <b>action</b> to attach (Popup = independent feature, Banner = info + action, Toast = info only). If the message is short and action-less, use a <b>Toast</b> instead.</Do>
          <Note>There is <b>no</b> Info/Warning/Error kind — each banner's <b>id is its kind</b>, and it styles its own leading glyph/severity. These tokens are only the shared shell.</Note>
        </Spec>
        <Spec id="lifetime-ttl-follows-whether-the-banner-has-an-action" title="Lifetime — TTL follows whether the banner has an action"
          when={<>A banner exists only while it is valid. While valid: a banner that offers <b>no user action</b> has a <b>TTL</b> and closes on its own; a banner that offers <b>an action</b> (an inline button or a ⋯ menu row) has <b>no TTL</b> and stays until the user picks the action or closes it. The <b>× is not an action</b> — every banner has one, so it never makes a banner persistent. A developer may make an exception for a specific banner id; the exception and its reason are written as a code comment at the banner's definition.</>}>
          <Meta
            specs={[["no action", "TTL — countdown, auto-dismiss at 0"], ["has action", "no TTL — until the action or ×"], ["×", "not an action"], ["exception", "developer-directed, code comment at the definition (none in use for mouse capture since 2026-11-03)"], ["plugin banners", "same rule as authoring guidance (host can't see plugin content)"]]}
            tokens={[{ tok: "--tasty-banner-countdown-fg", use: "TTL seconds", color: "var(--tasty-banner-countdown-fg)" }]} />
          <Note>Host banners today: <b>TTL</b> — preset applied (6 s), shell integration missing (10 s). <b>No TTL</b> — mouse capture (⋯ rows), attach size sync (Retry), HTML script notice (Allow), HTML remote content (Allow), HTML mirror size / aggregate (Allow · Continue).</Note>
        </Spec>
        <Spec id="dismiss-ttl-countdown-top-right-one-slot" title="Dismiss & TTL countdown — top-right, one slot"
          when={<>The top-right corner is an <b>affordance column</b> holding <b>one</b> dismiss slot (a banner that carries a ⋯ overflow trigger adds it to the left of that slot — see <i>Banner more menu</i>). A banner <b>with an action</b> (no TTL) keeps its <b>×</b> <b>hidden until you hover</b> the banner. An <b>action-less</b> banner (TTL) shows a <b>seconds countdown</b> there instead, flipping to the × on hover; at <b>0</b> it auto-dismisses. The countdown <b>pauses</b> while the banner is hovered or its scope is backgrounded, then resumes. Appear/dismiss is a <b>120ms alpha fade</b> — the banner never moves.</>}>
          <Stage variant="solo center" style={{ flexDirection: "column", gap: 16, padding: 20, background: "var(--tasty-bg-app)" }}>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>has an action → no TTL · hover the banner to reveal ×</div>
              <BannerShellG><div style={{ display: "flex", alignItems: "center", gap: 12, padding: "var(--tasty-banner-padding-y) var(--tasty-banner-padding-x)" }}>
                <span style={{ flex: 1, fontSize: 13, color: "var(--tasty-banner-fg)" }}>Stays until the action or × (× on hover, top-right)</span>
                <BButton variant="secondary" size="sm" style={{ background: "var(--tasty-banner-button-bg)", borderColor: "var(--tasty-banner-button-border)" }}>Retry</BButton>
                <IconButton size="sm" aria-label="Dismiss">{ic.x}</IconButton></div></BannerShellG>
            </div>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>no action → TTL 6s · live countdown · hover to pause + show ×</div>
              <TtlBannerG />
            </div>
          </Stage>
          <Meta
            specs={[["slot", "top-right · one affordance"], ["has action", "no TTL · × hidden → reveal on hover"], ["no action", "TTL · seconds count → × on hover"], ["expiry", "0 → auto-dismiss"], ["pause", "hover · backgrounded scope"], ["motion", "120ms alpha fade, no move"]]}
            tokens={[{ tok: "--tasty-banner-countdown-fg", use: "seconds", color: "var(--tasty-banner-countdown-fg)" }, { tok: "--tasty-banner-countdown-font", use: "mono digits" }, { tok: "--tasty-banner-fade", use: "120ms appear/dismiss" }]} />
        </Spec>
        <Spec id="queue-stacking-one-per-scope-rest-wait" title="Queue & stacking — one per scope, rest wait"
          when={<>A scope shows <b>one</b> banner at a time; others <b>queue</b> (max <b>5</b>). Re-firing the <b>shown</b> id resets its countdown; a <b>queued</b> duplicate id is ignored; a full queue drops new banners. When banners from <b>different scopes</b> coexist, the higher scope (<b>View &gt; Workspace &gt; Pane &gt; Tab &gt; Surface</b>) sits in front at a higher z-index, and the lower one is <b>dimmed to ~40% opacity</b> behind it — only its overhang shows.</>}>
          <Stage variant="solo center" style={{ padding: 24, background: "var(--tasty-bg-app)" }}>
            <StackDemoG />
          </Stage>
          <Meta
            specs={[["per scope", "1 shown + up to 5 queued"], ["dup (shown)", "resets the countdown"], ["dup (queued)", "ignored"], ["queue full", "new banner dropped"], ["z-order", "View > Workspace > Pane > Tab > Surface"], ["recessed", "lower scope → 40% opacity"]]}
            tokens={[{ tok: "--tasty-banner-recessed-opacity", use: "dimmed lower banner", color: "var(--tasty-banner-bg)" }, { tok: "--tasty-banner-bg", use: "both shells", color: "var(--tasty-banner-bg)" }]} />
          <Note>The interactive manager (spawn / queue / background-pause / dismiss-pops-next) lives in the kit specimen <span className="ic">ui_kits/terminal/overlays/banner.html</span>.</Note>
        </Spec>
      </Section>

      <Section id="shellintegration" title="Shell integration missing — action-less, TTL 10 s">
        <Spec id="shell-integration-missing-surface-scope-countdown-in-the-dismiss" title="shell-integration-missing — surface scope, countdown in the dismiss slot"
          when={<>Raised on a terminal surface when command-completion hooks need OSC 133 and no prompt marks were seen. Title + body, <b>no buttons</b>, so under the lifetime rule it is a <b>TTL</b> banner: the top-right slot shows the seconds, flips to × on hover, and the card closes at 0. The countdown starts when the card is shown, pauses while it is hovered or its scope is backgrounded, resumes where it stopped; re-raising the same id while shown resets it to 10. Card, glyph, title and body are unchanged — only the top-right slot changes.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", flexDirection: "column", gap: "var(--tasty-space-md)", alignItems: "stretch" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, attr]) => (
              <div key={label} {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)" }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · live countdown · hover to pause + show ×</span>
                <div style={{ width: "100%", maxWidth: "var(--tasty-size-480)" }}>
                  <TtlBannerG ttl={10} glyph={<BIcon name="alertTriangle" size="var(--tasty-icon-size-md)" />} glyphColor="var(--tasty-accent-warning-raised)"
                    title="Shell integration not detected" body="Command-completion hooks (docker build, just run, etc.) need OSC 133 shell integration. See docs/features/hooks for setup." />
                </div>
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["scope", "surface"], ["actions", "none → TTL"], ["TTL", "10 s — fixed design constant, not a setting"], ["pause", "hover · scope backgrounded"], ["re-raise (shown)", "countdown resets to 10"], ["copy", "unchanged — banner.shell_integration_missing.* (en/ko/ja)"]]}
            tokens={[{ tok: "--tasty-banner-countdown-fg", use: "seconds", color: "var(--tasty-banner-countdown-fg)" }, { tok: "--tasty-banner-countdown-font", use: "mono digits" }]} />
          <Note>Why 10 s: the body is two sentences plus a docs path (~25 words in en, longer in ja) — about 7–8 s of reading at a normal pace, plus time to notice a card that appears over live output. The 2 s toast default is for one-line confirmations and does not apply. Hover pauses the count, so a user who needs longer already has it. No setting: a per-banner TTL setting would be the only one of its kind; if users ask, a single global banner TTL setting is the place for it.</Note>
          <Note>The glyph shown here is the specimen's; keep whatever the implemented card uses — this request changes only the top-right slot.</Note>
        </Spec>
      </Section>

      <Section id="mousecapture" title="Mouse capture — the first banner instance">
        <Spec id="anatomy-states" title="Anatomy & states"
          when={<>The canonical use: a TUI app turns on mouse tracking (DECSET 1000/1002/1003), so drag-to-select and right-click stop working. The banner explains <b>why</b> and the <b>bypass</b>. It is <b>persistent</b> (no TTL — it doesn't time out), fires <b>once per tracking session</b> and only on a <b>real user click</b> (never from agent/IPC). The top-right × is hidden until you hover; dismissing it suppresses the banner for that session. Leading glyph = a mouse (open decision resolved: keep it, in <span className="tok">--tasty-banner-icon-fg</span> tone). Card height is <b>variable</b> — body wraps to 1–3 lines depending on locale.</>}>
          <Stage variant="solo center" style={{ flexDirection: "column", gap: 16, padding: 20, background: "var(--tasty-bg-app)" }}>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>default · hover the card to reveal ×</div>
              <MouseCaptureBannerG />
            </div>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>one-line body (short locale)</div>
              <MouseCaptureBannerG body="Mouse captured — hold Shift to select." />
            </div>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>recessed — dimmed behind a higher-scope banner</div>
              <div data-audit-exempt="dimmed" style={{ opacity: "var(--tasty-banner-recessed-opacity)" }}><MouseCaptureBannerG /></div>
            </div>
          </Stage>
          <Meta
            specs={[["title", <>"Mouse input captured" · 13/600 <span className="tok">--tasty-banner-fg</span></>], ["body", <>caption · <span className="tok">--tasty-banner-body-fg</span> · 1–3 lines</>], ["glyph", <>mouse · <span className="tok">--tasty-banner-icon-fg</span></>], ["affordance", "⋯ + × on hover (no TTL / countdown)"], ["fires", "once per tracking session · user click only"], ["dismiss", "suppresses for the session"]]}
            tokens={[{ tok: "--tasty-banner-bg", use: "card fill", color: "var(--tasty-banner-bg)" }, { tok: "--tasty-banner-icon-fg", use: "mouse glyph", color: "var(--tasty-banner-icon-fg)" }, { tok: "--tasty-banner-recessed-opacity", use: "dimmed variant" }]} />
          <Note>The bypass keys (<span className="ic">Shift+drag</span> / <span className="ic">Shift+Right-click</span>) are the message — keep them in the body. <b>No inline action buttons</b>: the body stays text-only, and the two per-app opt-outs live behind the <b>⋯</b> trigger next to the × (see <i>Banner more menu</i> below).</Note>
        </Spec>
        <Spec id="position-hit-zone-card-consumes-body-passes-through" title="Position & hit-zone — card consumes, body passes through"
          when={<>The banner floats at the <b>top of the surface content area, below the tab bar</b> (never over it), full width minus <b>8px</b> side margins. Crucially, the <b>card rect</b> — not the whole scope — is the mouse-consume + hover zone. Clicks on the <b>surface body below the card pass through to the capturing app</b>, so mouse reporting keeps working everywhere except the card itself.</>}>
          <Stage variant="solo center" style={{ padding: 20, background: "var(--tasty-bg-app)" }}>
            <MouseCaptureHitZone />
          </Stage>
          <Meta
            specs={[["anchor", "surface content top, under tab bar"], ["margins", "8 top / 8 sides · 0 bottom"], ["consume zone", "the drawn card rect only"], ["below card", "pass-through to the app"], ["focus", "never steals keyboard focus"], ["inactive surface", "first click only focuses the surface"]]}
            tokens={[{ tok: "--tasty-banner-margin", use: "8px gap", color: "var(--tasty-banner-bg)" }, { tok: "--tasty-accent-info", use: "consume-zone label", color: "var(--tasty-accent-info-raised)" }]} />
        </Spec>
      </Section>

      <Section id="more" title="Banner more menu — per-app opt-outs behind ⋯">
        <Spec id="trigger-second-slot-in-the-affordance-column" title="⋯ trigger — second slot in the affordance column"
          when={<>The mouse-capture banner's two per-app opt-outs are <b>not</b> inline buttons — they sit behind a <b>⋯ trigger</b> in the banner's top-right affordance column, <b>left of the ×</b> with a <b>4px</b> gap. Both share the <b>same reveal rule</b>: hidden until the banner is hovered (this banner has no TTL, so no countdown competes for the slot). While its menu is open the ⋯ <b>stays drawn and lit</b> even with the pointer off the card; the × still shows <b>only while the pointer is on the card</b>, and its slot keeps its width, so the ⋯ does not move. The card's width and height are unchanged — only the body's right reserve grows from 28 to <b>56px</b>, so a 1-line body still fits on one line.</>}>
          <Stage variant="solo center" style={{ flexDirection: "column", gap: 16, padding: 20, background: "var(--tasty-bg-app)" }}>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>idle — no affordance drawn</div>
              <MouseCaptureBannerG />
            </div>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>banner hovered — ⋯ then ×</div>
              <MouseCaptureBannerG forceHover />
            </div>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>menu open, pointer off the card — trigger stays lit (active), × hidden</div>
              <MouseCaptureBannerG open />
            </div>
          </Stage>
          <Meta
            specs={[["trigger", <>IconButton <b>ghost / sm</b> · 24px · <span className="ic">more</span> glyph</>], ["placement", "affordance column, left of ×"], ["gap", "4px between ⋯ and ×"], ["reveal", "banner hover — same rule as ×"], ["open state", "drawn and active (accent) while menu is open · × only with the pointer on the card · the × slot keeps its width, so ⋯ stays put · current app moves ⋯ into the × slot when the × hides"], ["body reserve", "28 → 56px right padding"], ["card size", "unchanged"]]}
            tokens={[{ tok: "--tasty-banner-more-column-gap", use: "4px ⋯ ↔ ×" }, { tok: "--tasty-banner-more-reserve", use: "56px body right padding" }, { tok: "--tasty-overlay-active", use: "open-trigger wash", color: "var(--tasty-overlay-active)" }, { tok: "--tasty-accent-primary", use: "open-trigger glyph", color: "var(--tasty-accent-primary-raised)" }]} />
          <Note>New glyph <span className="ic">more</span> (<code>icons/more.svg</code> — three dots, horizontal, same 2px round-cap language as <code>M12 17h.01</code> style glyphs). A unicode <b>⋯</b> was rejected: the system renders every affordance through the <span className="ic">Icon</span> component so it inherits <code>currentColor</code> and the 16px sm size.</Note>
          <Dont><b>Don't</b> keep the trigger permanently visible. A persistent banner with a permanently drawn ⋯ reads as a second dismiss control and adds chrome to a notice that is already at the top of live output — hover is where every other banner affordance lives.</Dont>
        </Spec>
        <Spec id="the-menu-2-rows-anchored-under-the-trigger" title="The menu — 2 rows, anchored under the trigger"
          when={<>With the menu closed, a primary-button click on ⋯ opens a headless menu with key focus <b>4px below the trigger</b>, <b>right-aligned</b> to it (the trigger sits at the card's right edge, so left-aligning would overflow), at a higher z-order than the banner. It <b>flips above</b> the trigger when the viewport can't fit it below. For each press, use the key-focus path just before the press. It is the scope path of the current key owner, taken from the logical scope of the popup holding key focus or from the focused terminal surface when no popup holds key focus. The path includes surface A when surface A itself, its banner menu, or another popup scoped to surface A, such as its search bar, holds key focus. Like the Tools menu, this anchored popup has <b>no scrim</b>. An outside press hits surface A outside the menu, clear of other popup boxes and any area covered by a higher popup. It closes the menu only when the key-focus path just before the press includes surface A. A press that hits another popup box, such as the search bar, goes to that popup and leaves the banner menu open · <Kbd keys="Esc" /> dismisses while the menu has key focus · ↑↓ move · <Kbd keys="↵" /> selects. Selecting a row <b>acts immediately and closes</b> the menu. To run the other row, reopen the menu with ⋯. Opening the menu with key focus keeps ⋯ lit with no focus ring and makes the terminal underneath paint unfocused. Tab and Shift+Tab move widget focus as usual, including to ⋯ or ×. The menu stays open and keeps key focus and its focused border, while the control with widget focus draws its own ring. A primary-button press on another terminal surface's body moves key focus there and leaves the menu open, even within the same pane. A press on the tab bar leaves the menu open. When the key-focus path already includes surface A, a press on ⋯ closes the open menu, and completing a primary-button click by releasing over ⋯ reopens it with key focus. When the key-focus path does not include surface A, a press in surface A outside the menu or on ⋯ is a first click in and leaves the menu open. A primary-button click on ⋯ in that case refreshes the open menu in place without giving it key focus. When another terminal surface has key focus, the arrow keys, Enter, and <Kbd keys="Esc" /> go to that surface, and the menu stays open. A press inside the menu restores key focus. The design uses <span className="tok">--tasty-popup-border-unfocused</span> without key focus and <span className="tok">--tasty-popup-border-focused</span> with key focus. The current app draws the surrounding border with <span className="tok">--tasty-banner-more-menu-border</span> in both states. While the menu has key focus, the app draws a separate top band inside that border with <span className="tok">--tasty-popup-focus-edge-focused</span>. Without key focus, the app draws no top band.</>}>
          <Stage variant="solo center" style={{ padding: 20, background: "var(--tasty-bg-app)" }}>
            <BannerMoreDemoG />
          </Stage>
          <Views>
            <View name="more-menu" label="more menu" wide>
              {/* a frame is a picture: inert, so its trigger and rows take neither the pointer, focus nor keys. The view
                  takes a whole row, so the pane is wide enough for the menu right-aligned under ⋯ with its left edge
                  inside the pane, as the unfocused-pane view beside it. */}
              <div inert="" style={{ pointerEvents: "none" }}><BannerScope height={230} bed="unfocused"><MouseCaptureBannerG open /></BannerScope></div>
            </View>
            <View name="more-menu-unfocused" label="more menu open in an unfocused pane" wide>
              <div className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", marginBottom: "var(--tasty-space-sm)" }}>Pressing pane B’s terminal moves key focus there and leaves pane A’s banner menu open.</div>
              {/* two panes of one split: the banner's pane keeps the open menu, the other pane holds key focus. The view
                  takes a whole row, so pane A stays wide enough for the menu right-aligned under ⋯ with its left edge
                  inside the pane; the panes wrap to a column when the page is narrow. Frames are pictures: inert, no
                  pointer, focus or keys. */}
              <div inert="" style={{ pointerEvents: "none", display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-sm)" }}>
                <div style={{ flex: "2 1 300px", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
                  <div className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Pane A is unfocused. The menu stays open and ⋯ stays lit with no focus ring.</div>
                  <BannerScope height={230} bed="unfocused"><MouseCaptureBannerG open menuFocused={false} /></BannerScope>
                </div>
                <div style={{ flex: "1 1 200px", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
                  <div className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>Pane B paints focused and its terminal receives keys.</div>
                  <BannerScope height={230} tab="zsh" others={["logs"]} bed="focused" lines={["$ cargo test", "test result: ok. 42 passed"]} />
                </div>
              </div>
            </View>
          </Views>
          <Meta
            specs={[["rows", "2 × 28px MenuItem, leading icon"], ["anchor", "4px below ⋯, right-aligned"], ["overflow", "flip above the trigger"], ["width", "min 200 · max 288 (elastic)"], ["scrim", "none"], ["dismiss", "An outside press hits surface A outside the menu, clear of other popup boxes and any area covered by a higher popup. It closes the menu only when the key-focus path just before the press includes surface A. A press that hits another popup box, such as the search bar, goes to that popup and leaves the banner menu open · primary-button press on another terminal surface's body, including one in the same pane → that surface takes key focus and the menu stays open · press the tab bar → menu stays open · press in surface A outside the menu or on ⋯ when the key-focus path does not include surface A → first click in, menu stays open · first primary-button press back on surface A's terminal body when the key-focus path does not include surface A → surface A takes key focus and the menu stays open · press inside the menu frame outside its rows → menu takes key focus · press on ⋯ with the menu open when the key-focus path already includes surface A → close on press and reopen with key focus on completion of a primary-button click with release over ⋯ · primary-button click on ⋯ with the menu open when the key-focus path does not include surface A → refresh the menu in place without giving it key focus · primary-button click on ⋯ with the menu closed → open it with key focus · Esc with menu key focus → close the menu · Esc with key focus on another terminal surface → that surface receives Esc and the menu stays open · select an enabled row → run the row and close the menu (Don't show again also closes the banner) · press a disabled row when the program name is unknown → nothing runs and the menu stays open"], ["keyboard", "↑↓ · ↵ · Esc"], ["open in unfocused pane", "Design uses popup-border-unfocused · current app draws the surrounding border with banner-more-menu-border and no top band · ⋯ active, no focus ring · surface A unfocused · surface B focused"], ["presses and keys", "↑ ↓, Enter, Esc → surface B receives the keys and the menu stays open · primary-button press on the body of a terminal surface other than surface A → the pressed surface takes key focus and the menu stays open · press the tab bar → menu stays open · select an enabled row → run the row and close the menu (Don't show again also closes the banner) · press a disabled row when the program name is unknown → nothing runs and the menu stays open · press inside the menu frame outside its rows → menu takes key focus and surface B paints unfocused. The design uses popup-border-focused. The current app draws the surrounding border with banner-more-menu-border and draws a separate top band inside it with popup-focus-edge-focused · first primary-button press back on surface A's terminal body when the key-focus path does not include surface A → surface A takes key focus and the menu stays open. The design keeps popup-border-unfocused. The current app draws the surrounding border with banner-more-menu-border and no top band · An outside press hits surface A outside the menu, clear of other popup boxes and any area covered by a higher popup. It closes the menu only when the key-focus path just before the press includes surface A. A press that hits another popup box, such as the search bar, goes to that popup and leaves the banner menu open · primary-button click on ⋯ with the menu open when the key-focus path does not include surface A → refresh the menu in place without giving it key focus"]]}
            tokens={[{ tok: "--tasty-banner-more-menu-bg", use: "menu fill", color: "var(--tasty-banner-more-menu-bg)" }, { tok: "--tasty-popup-border-focused", use: "Open menu border with key focus", color: "var(--tasty-popup-border-focused)" }, { tok: "--tasty-popup-border-unfocused", use: "Open menu border without key focus", color: "var(--tasty-popup-border-unfocused)" }, { tok: "--tasty-banner-more-menu-shadow", use: "popover lift" }, { tok: "--tasty-banner-more-menu-offset", use: "4px below trigger" }, { tok: "--tasty-banner-more-menu-min-width", use: "200px floor" }, { tok: "--tasty-banner-more-menu-max-width", use: "288px ceiling" }]} />
          <Note>Both rows write a <b>permanent</b>, per-program Settings entry (copy: see <i>Row copy</i> below): <code>Don't show again for {"{app}"}</code> → <code>mouse_capture_banner_blacklist</code> (capture stays delegated, only the notice is suppressed) · <code>Let Tasty handle clicks in {"{app}"}</code> → <code>mouse_capture_blacklist</code> (tasty takes clicks and drags back; the wheel still goes to the program). “Don't show again” also <b>closes the banner it was opened from</b> — suppressing the notice and leaving it on screen would contradict itself. “Let Tasty handle clicks” leaves the banner up (capture is already released; the user dismisses when done reading). Icons: <span className="ic">bell</span> for the notice row, <span className="ic">mouse</span> for the capture row.</Note>
          <Note>An open menu is <b>not</b> hover. While it is open the ⋯ stays drawn and lit even if the pointer has left the card, but the × shows only while the pointer is on the card itself, as on any banner. The part of the menu that hangs below the card is not the card. A countdown pauses on that same hover, not on an open menu.</Note>
        </Spec>
        <Spec id="elastic-width-the-interpolated-program-name" title="Elastic width — the interpolated program name"
          when={<>Every row interpolates a program name of arbitrary length, and word order differs by locale (en: name last; ko/ja: name first; zh-Hans: name in the middle). So a row's label is <b>two parts</b>: the <b>fixed text</b> (never truncates) and the <b>program name</b> in <b>mono</b> (same row ink as the fixed text: text-secondary at rest, text-primary on hover — 2026-10-08), which is the part that <b>shrinks and ellipsises</b>. The menu grows with the content between <b>200px</b> and <b>288px</b> (a wider band than the Tools menu's 160–240, since every row carries a program name) and the full name is available as the row's tooltip.</>}>
          <Stage variant="solo center" style={{ padding: 20, background: "var(--tasty-bg-app)", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>short name — content-sized (the vim row already passes the 200 floor)</div>
              <BannerMoreMenuG app="vim" />
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>medium — grows to fit</div>
              <BannerMoreMenuG app="python" hovered={0} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>long — capped at 288px, name ellipsises</div>
              <BannerMoreMenuG app="some-very-long-tool-name" />
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>ja — fixed copy alone exceeds 288: that row wraps, menu stays 288 (2026-10-08)</div>
              <BannerMoreMenuG app="vim" hovered={1} wrapRows={[1]} texts={[["", " の通知をオフにする"], ["", " について、このプログラムのマウスキャプチャを常に無効にする"]]} />
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>rejected — danger tone on the capture row</div>
              <BannerMoreMenuG app="vim" danger />
            </div>
          </Stage>
          <Meta
            specs={[["label", "fixed text + app name (2 spans)"], ["truncates", "the app name only"], ["app name", <>mono · row ink (<span className="tok">--tasty-banner-more-app-fg</span> → menu-item-fg / -fg-hover)</>], ["width", "content-sized, 200 ≤ w ≤ 288 — never widens past 288"], ["wrap", <>only when the FIXED copy + 1 name glyph does not fit: whole label wraps, row grows (min 28, pad-y <span className="tok">--tasty-menu-item-wrap-padding-y</span>); the fixed copy never ellipsises</>], ["tooltip", "full program name on the row"], ["tone", "both rows neutral (no danger)"]]}
            tokens={[{ tok: "--tasty-banner-more-app-font", use: "mono program name" }, { tok: "--tasty-banner-more-app-fg", use: "program name = row ink", color: "var(--tasty-banner-more-app-fg)" }, { tok: "--tasty-banner-more-app-fg-hover", use: "hover", color: "var(--tasty-banner-more-app-fg-hover)" }, { tok: "--tasty-menu-item-height", use: "28px rows" }, { tok: "--tasty-accent-danger", use: "rejected variant only", color: "var(--tasty-accent-danger-raised)" }]} />
          <Do><b>Do</b> keep the program name as the mono part of the row — it is the one thing the user must verify before writing a permanent per-app setting, and mono marks it as a process name rather than prose.</Do>
          <Dont><b>Don't</b> paint the “Let Tasty handle clicks” row in <b>danger</b> tone (last card above, shown for the record). Nothing is destroyed and nothing is lost: the setting is reversible from Settings › Terminal, and it <i>returns</i> the mouse to tasty. Danger in this system means delete — spending it here would make the two rows look like different classes of action when they are the same class at two strengths.</Dont>
        </Spec>
        <Spec id="row-copy-en-ko-ja" title="Row copy — en / ko / ja / zh-Hans"
          when={<>Each row names <b>the program</b> and <b>what changes for it</b>, in words a user already has: “show again” for the notice, “clicks” for capture. “Again” / “다시” / “今後” marks the first row as lasting; the second row reads as a standing rule (“in vim, Tasty handles clicks”). The old “~에 대해” and “disable mouse capture” (which read as turning off a feature of the app) are gone. Each row = prefix + <span className="ic">{"{app}"}</span> (mono) + suffix; en uses the prefix only, ko/ja the suffix only (leading space in ja before the particle), zh-Hans <b>both</b>: Chinese puts the name inside the verb frame, so splitting it to one side would turn the row into a label, not an action (2026-11-10). Rule per locale: copy on <b>one side or both</b>, never empty on both; zh-Hans keeps one space between the name and the copy on each side. The known-name zh-Hans rows equal the unknown-name rows with the name in place of “this program”. Width band 200–288 is unchanged; with this copy no row wraps for a short name in any locale (the old ja wrap is retired, the wrap rule stays for long names and future copy). With a long name in zh-Hans both fixed parts stay whole and only the name between them ellipsises.</>}>
          <Stage variant="solo center" style={{ padding: 20, background: "var(--tasty-bg-app)", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
            {[["en", "vim"], ["ko", "vim"], ["ja", "vim"], ["zh-Hans", "vim"], ["en · long name", "some-very-long-tool-name", "en"], ["ja · long name", "some-very-long-tool-name", "ja"], ["zh-Hans · long name", "some-very-long-tool-name", "zh-Hans"]].map(([cap, app, l]) => (
              <div key={cap} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>{cap}</div>
                <BannerMoreMenuG app={app} lang={l || cap} />
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["row 1 en", <>prefix <code>Don't show again for </code> · suffix —</>], ["row 1 ko", <>prefix — · suffix <code>에서 다시 보지 않기</code></>], ["row 1 ja", <>prefix — · suffix <code> では今後表示しない</code></>], ["row 1 zh-Hans", <>prefix <code>不再为 </code> · suffix <code> 显示横幅</code></>], ["row 2 en", <>prefix <code>Let Tasty handle clicks in </code> · suffix —</>], ["row 2 ko", <>prefix — · suffix <code>에서 클릭은 Tasty가 처리</code></>], ["row 2 ja", <>prefix — · suffix <code> ではクリックを Tasty で処理</code></>], ["row 2 zh-Hans", <>prefix <code>让 Tasty 处理 </code> · suffix <code> 中的点击</code></>], ["keys", "[popup.mouse_capture_banner_menu] prefix / suffix"], ["order", "en prefix only · ko / ja suffix only · zh-Hans prefix + suffix"]]}
            tokens={[{ tok: "--tasty-banner-more-menu-max-width", use: "288 — unchanged" }]} />
          <Note>Settings › Terminal › Mouse Capture and the user guide take the same verbs: list 1 <code>Don't show the capture notice for these programs</code> / <code>캡처 안내를 다시 보지 않을 프로그램</code> / <code>キャプチャ通知を表示しないプログラム</code> · list 2 <code>Let Tasty handle clicks in these programs</code> / <code>클릭을 Tasty가 처리할 프로그램</code> / <code>クリックを Tasty で処理するプログラム</code>, with the existing description (clicks and drags go to selection and the menu; the wheel is still sent).</Note>
        </Spec>
        <Spec id="program-name-unknown-rows-shown-disabled" title="Program name unknown — rows shown disabled"
          when={<>When the program name is unknown (remote attach mirror — no local PTY; before the first 1 Hz poll; OS lookup failed) the actions still exist but can't run, so they are <b>shown disabled, not hidden</b>. The ⋯ trigger is drawn exactly as with a known name (same hover reveal, lit while open, same 56 body reserve). The menu opens with a non-interactive <b>reason line</b> on top, a separator, then the <b>same two rows disabled</b> — worded with “this program” in place of the name. No “(unknown)” placeholder: a mono “(unknown)” would read as a process called that. Clicking a disabled row does nothing: nothing is saved, the menu stays open, the banner stays. Esc / outside click close as usual. Keyboard arrow navigation skips disabled rows (with both disabled, focus stays on the menu). If the name arrives while the menu is open the menu does not change; the next open shows the normal rows. On a remote mirror the name is always unknown, so this is the menu there — a note, no separate example.</>}>
          <Stage variant="solo center" style={{ flexDirection: "column", gap: 16, padding: 20, paddingBottom: 150, background: "var(--tasty-bg-app)" }}>
            <div style={{ width: "100%", maxWidth: 480 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)", marginBottom: 8 }}>name unknown — menu open (en)</div>
              <MouseCaptureBannerG app={null} open />
            </div>
          </Stage>
          <Stage variant="solo center" style={{ padding: 20, background: "var(--tasty-bg-app)", gap: 18, alignItems: "flex-start", flexWrap: "wrap" }}>
            {["en", "ko", "ja", "zh-Hans"].map((l) => (
              <div key={l} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>{l} · unknown</div>
                <BannerMoreMenuG app={null} lang={l} />
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["unknown when", "remote mirror · before first poll · lookup failed"], ["⋯ trigger", "always drawn — same as known name"], ["body reserve", "56 (unchanged)"], ["reason line", <>info glyph 14 (top <span className="tok">--tasty-banner-more-reason-glyph-offset</span> 1) · caption · <span className="tok">--tasty-banner-more-reason-fg</span> · wraps · not focusable, no hover</>], ["rows", <>MenuItem <b>disabled</b> as is (pointer-events none, text + icon <span className="tok">--tasty-state-disabled-fg</span>, no overlay) · <b>wrap</b> on</>], ["tooltip", "none — the reason is in the menu, so pointer-events none costs nothing"], ["click", "no-op · menu stays open · nothing saved"], ["keyboard", "arrows skip disabled rows"], ["live update", "no — next open"], ["lifetime", "has ⋯ → no TTL (normal rule, no exception)"], ["keys", <>[popup.mouse_capture_banner_menu] <code>unknown_reason</code> · <code>notice_unknown</code> · <code>capture_unknown</code> (whole strings, no prefix/suffix)</>]]}
            tokens={[{ tok: "--tasty-banner-more-reserve", use: "56 — always" }, { tok: "--tasty-state-disabled-fg", use: "disabled rows", color: "var(--tasty-state-disabled-fg)" }, { tok: "--tasty-banner-more-reason-fg", use: "reason line", color: "var(--tasty-banner-more-reason-fg)" }, { tok: "--tasty-font-size-caption", use: "reason line 11" }, { tok: "--tasty-banner-more-reason-glyph-offset", use: "reason glyph top 1" }, { tok: "--tasty-menu-separator", use: "reason ↔ rows" }]} />
          <Do><b>Do</b> keep the rows the user would see with a known name, disabled, so the menu teaches what exists; the reason line says why it can't run now, without a hover.</Do>
          <Dont><b>Don't</b> hide the ⋯ or the rows when the name is unknown (2026-11-02 option a, withdrawn). <b>Don't</b> carry the reason in a tooltip on a disabled row — pointer-events none on the row blocks it, and a tooltip is invisible to anyone who doesn't hover.</Dont>
        </Spec>
      </Section>

      <Section id="blacklist" title="Mouse-capture blacklist (Settings › Terminal)">
        <Spec id="per-program-capture-opt-out-list-editor" title="Per-program capture opt-out — list editor"
          when={<>The companion settings (labels aligned with the ⋯ rows 2026-11-02): <b>Don't show the capture notice for these programs</b> (<code>mouse_capture_banner_blacklist</code>) and <b>Let Tasty handle clicks in these programs</b> (<code>mouse_capture_blacklist</code>) — process-name patterns where mouse capture is <b>disabled</b>, so clicks/drags are handled locally (select / tasty menu) instead of being sent to the app. Promoted from the old newline textarea to a <b>list editor</b> (rows + Add) — resolved open decision. Grouped with the <b>Show mouse-capture hint</b> switch since both govern the same feature. Default is an <b>empty list</b>. Remove uses <span className="ic">×</span> (it un-lists a program, it doesn't delete anything).</>}>
          <Stage variant="solo center" style={{ padding: 20, background: "var(--tasty-bg-app)", gap: 18, flexWrap: "wrap" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>filled · one row hovered</div>
              <BlacklistEditorG />
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div className="g-cap" style={{ fontSize: 11, color: "var(--tasty-text-muted)" }}>empty (default) · Add disabled</div>
              <BlacklistEditorG empty />
            </div>
          </Stage>
          <Meta
            specs={[["lives in", "Settings › Terminal"], ["group", "hint switch + blacklist (1 section)"], ["row", "28px · pattern (mono) + × remove"], ["add", "Input + Add button (disabled when empty)"], ["match rule", "info note under the second list's heading (settings-apply-note-*), before its rows · it covers the whole list"], ["match", "case-insensitive substring or * wildcard"], ["default", "empty list"]]}
            tokens={[{ tok: "--tasty-overlay-hover", use: "row hover (8%)" }, { tok: "--tasty-accent-warning", use: "match-rule notice", color: "var(--tasty-accent-warning-raised)" }, { tok: "--tasty-input-bg", use: "add field", color: "var(--tasty-input-bg)" }]} />
          <Note>The wheel is always forwarded to the program even for blacklisted apps — only clicks/drags are intercepted. A blacklisted foreground app also suppresses the capture banner on that surface.</Note>
        </Spec>
      </Section>

      <HtmlNoticesSection />
      <Section id="htmlscript" title="HTML script notice">
        <Spec id="placement-inset-scoped-to-one-surface" title="Placement — over the page, scoped to one surface"
          when={<>The notice floats over the top of the HTML page, below the address band, with the usual banner margin of <b>8</b>. The page keeps its place and size: it is not pushed down and it is not resized when the notice comes or goes. The page is a native WebView layered over tasty's own frame, so the app draws the card in a host rect above it, as it does menus and dialogs over a web page (Popups › Over a web page). Scope is the <b>surface</b>: the terminal beside it is untouched. The shared rules of the three HTML notices are in <a href="#htmlnotices">HTML notices over the page</a>.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", flexDirection: "column", gap: "var(--tasty-space-lg)", alignItems: "stretch" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, attr]) => (
              <div key={label} {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", background: "var(--tasty-bg-app)" }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · two surfaces side by side, banner on the HTML one only</span>
                {/* The row keeps each surface at least html-surface-specimen-min-width, so at a narrow column the stage scrolls instead of
                    clipping the narrow banner's Allow button. Narrow is still judged on the HTML surface's own width, as the app does. */}
                <div style={{ display: "flex", gap: "var(--tasty-border-width)", minWidth: "calc(2 * var(--tasty-html-surface-specimen-min-width) + 3 * var(--tasty-border-width))", background: "var(--tasty-border-frame)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
                  {/* The app judges narrow on the surface's width before the banner margin: the slot is the HTML surface's box. */}
                  <div style={{ flex: 1, minWidth: "var(--tasty-html-surface-specimen-min-width)" }}>
                    <ScopeNarrowG>{(n) => <HtmlSurfaceG narrow={n} />}</ScopeNarrowG>
                  </div>
                  <TermSurfaceG />
                </div>
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["placement", "floating over the page, as every other banner"], ["page rect", "unchanged by the notice"], ["margin", "8 top / sides"], ["scope", "the HTML surface only"], ["focus", "never takes it · clicks on the card don't reach the page, clicks outside it do"], ["TTL", "none — stays until allow or ×"]]}
            tokens={[{ tok: "--tasty-banner-margin", use: "8 top / sides" }, { tok: "--tasty-banner-bg", use: "shell", color: "var(--tasty-banner-bg)" }, { tok: "--tasty-banner-border", use: "edge", color: "var(--tasty-banner-border)" }]} />
          <Dont><b>Don't</b> inject the notice into the document DOM: the page could hide or forge it, and its button can't run with scripts off.</Dont>
        </Spec>
        <Spec id="banner-states" title="Banner states"
          when={<>Informational, not a warning: blocking is the default working as intended. Leading glyph <b>lock</b> in <span className="tok">--tasty-html-script-banner-glyph</span> (→ accent-info). One action, <b>[Allow for this document]</b>, Secondary / Sm — a relaxation should not be the loudest thing on screen, and there is no second action (the global switch lives in Settings › Appearance › HTML). Title and body <b>wrap and never clamp</b> — the card grows (Tasty-owned copy, same rule as size sync / mouse capture, 2026-10-10 b12); the button never wraps. The scope ("this document", "until Tasty restarts") is in the body copy. After Allow the document reloads once: the action is replaced by a spinner + <i>Reloading with scripts allowed</i>, × is withheld, and the banner fades out (120ms) when the new load commits.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", flexDirection: "column", gap: "var(--tasty-space-md)", alignItems: "stretch" }}>
            {[["1 · blocked (default)", {}], ["2 · hover — × revealed", { hover: true }], ["3 · after Allow — reloading", { state: "reloading" }], ["4 · surface loading a new document — Allow disabled until commit, with the reason on the card", { state: "loading" }], ["remote content also blocked — body branch", { remote: true }]].map(([cap, p]) => (
              <div key={cap} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", maxWidth: "var(--tasty-size-600)" }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{cap}</span>
                <HtmlScriptBanner {...p} />
              </div>
            ))}
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>6 · narrow surface (360) — action wraps under the body</span>
              <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", alignSelf: "flex-start" }}><HtmlSurfaceG width="var(--tasty-size-360)" narrow height={300} /></div>
            </div>
          </Stage>
          <Meta
            specs={[["title", "\"Scripts in this document are blocked\" · 13/600"], ["body", "caption · banner-body-fg · wraps, never clamps (b12 — was ≤ 2 lines)"], ["remote branch", "network scripts stay blocked — says so"], ["action", "Secondary / Sm · no wrap"], ["reloading", "spinner + label · no × · fade out on commit"], ["loading (still blocked)", "Allow disabled from load start to commit · no delay · Spinner + \"Available when loading finishes\" under the body · × kept"], ["narrow", "surface width < 440 (--tasty-banner-narrow-below) → action on its own line, body-aligned"], ["glyph nudge", "1 · --tasty-banner-glyph-offset"], ["title ↔ body", "2 · --tasty-banner-text-gap (every banner)"]]}
            tokens={[{ tok: "--tasty-html-script-banner-glyph", use: "lock → accent-info", color: "var(--tasty-html-script-banner-glyph)" }, { tok: "--tasty-banner-title-font-size", use: "13" }, { tok: "--tasty-banner-body-font-size", use: "11" }]} />
        </Spec>
        <Spec id="a-button-on-the-banner-shell" title="A button on the banner shell"
          when={<>The shell is <span className="tok">--tasty-banner-bg</span> = surface-raised, which is also the Secondary button's fill, and its edge (border-default) is the same ramp step. On a banner the button would be text only. Rule for <b>every banner</b>: a Secondary inside a banner shell (<code>data-surface="banner"</code>) goes <b>one ramp step up</b>, fill <span className="tok">--tasty-banner-button-bg</span> (→ surface-hover) with edge <span className="tok">--tasty-banner-button-border</span> (→ border-frame). Hover is the normal Button overlay (8%) on top; the edge does not change on hover here. No new variant: the context decides. Disabled on a banner follows the disabled rule (neutral box, disabled ink). <b>Plugin banners too (2026-10-06):</b> the rule belongs to the banner, not to who paints it. The platform opens the banner context for the whole frame of a plugin banner's content, so a plugin author draws a plain Secondary and gets the banner box; the context never leaks to the same plugin's surfaces or popups.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, attr]) => (
              <div key={label} {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", width: "var(--tasty-size-560)", maxWidth: "100%", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · blocked, hover the button</span>
                <HtmlScriptBanner />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · loading — disabled on the shell</span>
                <HtmlScriptBanner state="loading" />
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["where", "Secondary inside any banner shell"], ["fill", "surface-on-raised: Mocha one step above banner-bg (n400), Latte n200 (2026-11-05)"], ["edge", "border-frame (one step above banner-border)"], ["hover", "overlay-hover · edge unchanged"], ["variant", "none new — context rule in Button"]]}
            tokens={[{ tok: "--tasty-banner-button-bg", use: "→ surface-on-raised", color: "var(--tasty-banner-button-bg)" }, { tok: "--tasty-banner-button-border", use: "→ border-frame", color: "var(--tasty-banner-button-border)" }, { tok: "--tasty-banner-bg", use: "shell", color: "var(--tasty-banner-bg)" }]} />
        </Spec>
        <Spec id="load-failed-no-banner-no-marker" title="Load failed — no banner, no marker"
          when={<>When the document never commits (the web process dies first, or the load errors), the host chrome's <b>Failed to load</b> state takes the body. The script banner and the tab's lock / script marker are <b>both removed</b> in that state: they describe the previous document, and Allow would allow nothing. Only the failure state shows. A reload that commits decides banner and marker again from the new document. Same on every OS; only Linux is measured today.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, attr]) => (
              <div key={label} {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", gap: "var(--tasty-space-md)", flexWrap: "wrap", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                {[["current — stale banner over the failure (wrong)", { banner: "blocked", marker: "blocked" }], ["decided — failure state only", { banner: null, marker: null }]].map(([cap, p]) => (
                  <div key={cap} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
                    <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · {cap}</span>
                    <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlSurfaceG {...p} failed width="var(--tasty-size-360)" height={220} /></div>
                  </div>
                ))}
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["banner", "removed while failed"], ["tab marker", "lock / script glyph removed while failed"], ["failure state", "the webview page tile, failed: alertCircle md (glyph-danger) + Failed to load (text-danger) · URL mono caption text-muted · sub line reserved"], ["reload commits", "banner + marker re-derived from the new document"]]}
            tokens={[{ tok: "--tasty-accent-danger", use: "glyph", color: "var(--tasty-accent-danger)" }, { tok: "--tasty-accent-danger-raised", use: "title", color: "var(--tasty-accent-danger-raised)" }, { tok: "--tasty-text-muted", use: "URL", color: "var(--tasty-text-muted)" }]} />
        </Spec>
        <Spec id="after-and-after-allow-the-tab-strip-marker" title="After × and after Allow — the tab-strip marker"
          when={<>× hides the notice for this load; scripts stay blocked. A <b>lock</b> marker then sits in the surface's tab, first in the tab's right-hand status cluster (Layouts › Pane tab strip; <span className="tok">--tasty-html-script-marker-fg</span> → glyph-dim, 12px). Clicking it <b>shows the banner again</b> — it re-explains before offering Allow, and never allows on its own. Mouse only, no focus change. After Allow, the tab carries a <b>script</b> glyph in text-muted with a tooltip; it is not clickable. Navigating to another document clears both, and the new document starts over. <code>#fragment</code> moves keep them.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, attr]) => (
              <div key={label} {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", gap: "var(--tasty-space-md)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                {[["4a · dismissed — lock, click to re-show", "blocked"], ["4b · allowed this session", "allowed"]].map(([cap, m]) => (
                  <div key={m} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
                    <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · {cap}</span>
                    <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlSurfaceG banner={null} marker={m} width="var(--tasty-size-240)" height={120} /></div>
                  </div>
                ))}
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["dismissed", "lock · glyph-dim · click → banner again"], ["allowed", "scriptFile · text-muted · tooltip only"], ["size", "12 (icon-size-xs) in the 24 strip"], ["cleared by", "navigation to another document · app restart"], ["kept on", "#fragment moves"], ["no banner when", "no runnable script · already allowed · sandbox off"]]}
            tokens={[{ tok: "--tasty-html-script-marker-fg", use: "→ glyph-dim", color: "var(--tasty-html-script-marker-fg)" }, { tok: "--tasty-html-script-marker-allowed-fg", use: "→ text-muted", color: "var(--tasty-html-script-marker-allowed-fg)" }, { tok: "--tasty-html-script-marker-size", use: "→ icon-size-xs" }]} />
          <Note><b>Firing:</b> only when the user views the document (opened it, or selected the surface). Agent/IPC opens, session restore and background loads keep a "has scripts" flag and show the banner the first time the user looks at that surface.</Note>
        </Spec>
      </Section>
      <Section id="attachsizesync" title="Attach mirror — terminal size sync failed">
        <Spec id="workspace-banner-default-retrying-several-surfaces" title="Workspace banner · default · retrying · several surfaces"
          when={<>An attached mirror asks the remote to resize each terminal to the local pane. When the remote does not answer within 5 s (or refuses) Tasty retries <b>once</b> on its own; if that also fails this banner appears in the <b>mirror workspace</b> that owns the surface. The banner uses <b>alertTriangle</b> in accent-warning, a semibold title, one muted body line, one banner-button action and the <b>×</b> dismiss. <b>Retry</b> re-sends only the failed surfaces' size requests (the connection and other surfaces are untouched). While waiting the button is <b>disabled with a leading Spinner</b> and keeps its label, so the width does not jump between languages; success removes the banner, failure returns it to the default state. <b>Several surfaces</b> failing together share <b>one card</b>: “N surfaces — a, b +n”, and the action reads <b>Retry all</b>. The banner also clears by itself when a later resize succeeds. A reconnecting mirror shows the reconnect notice instead (it wins the slot). Queue rules are the normal Workspace-scope ones: one card per scope.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, th]) => (
              <div key={label} {...(th ? { "data-theme": th } : {})} style={{ width: "var(--tasty-size-460)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} — default</span>
                <AttachSizeSyncBannerG names={["build"]} />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>retrying (≤ 5 s)</span>
                <AttachSizeSyncBannerG names={["build"]} retrying />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>3 surfaces · long tab title truncated</span>
                <AttachSizeSyncBannerG names={["release-pipeline-watch-logs-eu-west", "build", "tests"]} />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>split tab · same name twice (b11)</span>
                <AttachSizeSyncBannerG names={["Shell", "Shell"]} />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>duplicates + others (b11)</span>
                <AttachSizeSyncBannerG names={["Shell", "Shell", "build", "tests"]} />
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["boxes", "glyph 16 · text column (flex 1) · action group (Retry + ×, gap 4)"], ["glyph", "alertTriangle 16 · attach-sync-glyph → accent-warning"], ["title", "banner-title 13 · semibold · never truncated"], ["body", "banner-body 11 · banner-body-fg · TWO lines (b10): ① names — one line ② “The remote may still be using the old size.” — wraps, never cut"], ["name", "text-secondary-raised · each name ≤ attach-sync-name-max-width 160, shrinks to fit the line down to attach-sync-name-min-width 40, then ellipsis · the floor applies only while shrinking: box = min(natural, max(40, shrunk)) — a short name keeps its own width (b11) · first two entries, then +n; ×k and +n never shrink · the “, ” before the second name is inside that name’s ellipsis box, outside its 40 and 160"], ["same name (b11)", "equal display names collapse into one entry + “ ×k” (text-muted, never shrinks) · “N surfaces” counts surfaces · +n counts remaining entries · Retry all retries every surface"], ["body lines (b11 · b12)", "Tasty-owned banner copy (size sync · mouse capture · HTML script) never clamps — the card grows · plugin-supplied body clamps at 3 lines, then ellipsis + full text in the tooltip"], ["plugin body rows (b12)", "rows = min(3, floor(content height ÷ body line height)) — a fixed size_hint that holds fewer lines clamps at what fits; the ellipsis sits on the last row that fits"], ["plugin tooltip (b12)", "drawn by the HOST, not inside the plugin mesh: the widget reports “truncated + full text” for the frame and the host shows the standard Tooltip BELOW the banner card (left = body x, offset tooltip-offset 4, max tooltip-max-width 240, delay tooltip-delay) — never over the pointer, never clipped by the content rect · interim (no channel yet): the widget opens its tooltip below the body inside the content rect, never above"], ["retrying", "Retry disabled + leading Spinner 14, label unchanged"], ["many", "one card · “N surfaces — a, b +n” · Retry all"], ["×", "IconButton sm · hides this card; a new failure shows it again"], ["clears", "Retry success · later resize success · surface closed"], ["priority", "reconnect notice wins the slot"]]}
            tokens={[{ tok: "--tasty-attach-sync-glyph", use: "→ accent-warning", color: "var(--tasty-attach-sync-glyph)" }, { tok: "--tasty-attach-sync-name-max-width", use: "→ size-160" }, { tok: "--tasty-attach-sync-name-min-width", use: "→ size-40 (new, b11)" }, { tok: "--tasty-banner-button-bg", use: "Retry", color: "var(--tasty-banner-button-bg)" }, { tok: "--tasty-spinner-indicator", use: "retrying", color: "var(--tasty-spinner-indicator)" }]} />
          <Note>Strings (en): <code>remote.size_sync.title</code> “Couldn't sync the terminal size with the remote” · <code>remote.size_sync.names</code> “{"{names}"}” (line 1) · <code>remote.size_sync.hint</code> “The remote may still be using the old size.” (line 2; replaces <code>remote.size_sync.body</code>) · <code>remote.size_sync.many</code> “{"{n}"} surfaces — {"{names}"}” · <code>remote.size_sync.retry</code> “Retry” · <code>remote.size_sync.retry_all</code> “Retry all”.</Note>
        </Spec>
        <Spec id="narrow-action-under-the-text-stays-top-right" title="Narrow — action under the text, × stays top-right"
          when={<>Every banner judges narrow on the <b>content width of its scope</b>, before the banner margins: a surface banner on that surface, a Pane / Tab banner on that pane / tab content, a <b>Workspace</b> banner on the union of panes under the tab bar (what the app does today). Under <span className="tok">--tasty-banner-narrow-below</span> (440) the <b>action button</b> moves to its own line under the text, starting at the body's left edge (glyph 16 + banner-gap), banner-gap above it. The <b>×</b> is a dismiss affordance, not an action: it <b>stays in the top-right</b> of the card, as on the HTML script banner. Retry all and the retrying state (disabled + Spinner, label kept) look the same on the wrapped line. Samples at 360.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, th]) => (
              <div key={label} {...(th ? { "data-theme": th } : {})} style={{ width: "var(--tasty-size-360)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} — size sync · one surface · 360</span>
                <AttachSizeSyncBannerG names={["build"]} narrow />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>size sync · 3 surfaces · Retry all</span>
                <AttachSizeSyncBannerG names={["release-pipeline-watch-logs-eu-west", "build", "tests"]} narrow />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>size sync · retrying</span>
                <AttachSizeSyncBannerG names={["release-pipeline-watch-logs-eu-west", "build", "tests"]} narrow retrying />
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["judged on", "scope content width before margins · workspace = pane union under the tab bar"], ["threshold", "banner-narrow-below 440"], ["action", "own line · left = body edge (glyph 16 + banner-gap) · banner-gap above"], ["×", "stays top-right of the card (not part of the wrapped group)"], ["retrying / Retry all", "same on the wrapped line"], ["sample width", "360"]]}
            tokens={[{ tok: "--tasty-banner-narrow-below", use: "→ size-440" }, { tok: "--tasty-banner-gap", use: "glyph ↔ text · text ↔ action line" }]} />
        </Spec>
      </Section>
      <Section id="htmlremotesize" title="HTML mirror — large-file and limit notices">
        <Spec id="two-inset-banners-mocha-latte-wide-narrow" title="Two size banners · Mocha / Latte · wide / narrow"
          when={<>The two remote-size questions of a mirrored HTML surface, as banners. Same shell and button boxes as the script notice; <b>no ×</b> (each is a decision) and no keyboard focus. When a size notice and another notice are raised together, the size notice shows <b>first</b> and the other waits. Full surface placement (address bar band, receiving state) lives in <a href={"../plugins/#html"}>Plugins › HTML viewer</a>.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([th, dt]) => (
              <div key={th} data-theme={dt || undefined} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius)", width: "var(--tasty-size-560)" }}>
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{th} · large file · one file</span>
                <HtmlSizeBanner kind="file" />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{th} · large file · more waiting, long path</span>
                <HtmlSizeBanner kind="file" name="assets/media/marketing/2026/launch/hero-background-loop-4k.mp4" size="12.4 MB" more={2} />
                <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{th} · cumulative limit</span>
                <HtmlSizeBanner kind="limit" />
              </div>
            ))}
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-panel)", borderRadius: "var(--tasty-radius)", width: "var(--tasty-size-360)" }}>
              <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>narrow (&lt; 440) — actions wrap under the body</span>
              <HtmlSizeBanner kind="file" narrow />
              <HtmlSizeBanner kind="limit" narrow />
            </div>
          </Stage>
          <Note>The order is <b>size → remote content → script</b>, one at a time. See <a href="#htmlnotices">HTML notices over the page</a>.</Note>
          <Meta
            specs={[["shell", "script-notice shell · no ×"], ["title", "13/600 · wraps, never clamps"], ["large file", "download (info) · title · path left-ellipsis + size Tag warning [+N more waiting] · Decline / Allow"], ["limit", "alertTriangle (warning) · total received · limit sentence · Stop / Continue"], ["order", "size notice before the script notice, one at a time"], ["narrow", "banner-narrow-below 440 → actions wrap"]]}
            tokens={[{ tok: "--tasty-html-size-banner-glyph", use: "→ accent-info", color: "var(--tasty-html-size-banner-glyph)" }, { tok: "--tasty-html-limit-banner-glyph", use: "→ accent-warning", color: "var(--tasty-html-limit-banner-glyph)" }]} />
        </Spec>
      </Section>
      <Section id="htmlremote" title="HTML remote content notice">
        <Spec id="banner-states-2" title="Banner — states"
          when={<>When the global <b>Allow remote content</b> is off and the document references <code>http(s)</code> stylesheets, images, fonts, frames, media or scripts, the HTML surface shows a second notice. Same shell, life rules and state names as the script notice; it is told apart by its glyph, <b>globeOff</b> (new), in the same informational tone (<span className="tok">--tasty-html-remote-banner-glyph</span> → accent-info). The title states the policy (“…is blocked”), which is true whether the reference was found by the static scan or seen blocked by the OS, so the copy never has to tell those apart. The body names the <b>kinds</b>, not counts: a static count can differ from what the page actually loads. Title and body wrap and never clamp (Tasty-owned copy, b12). One action <b>[Allow remote content]</b>, Secondary / Sm — distinct from the script notice's “Allow for this document” so two notices in a row never show the same button label.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, attr]) => (
              <div key={label} data-banner-scope {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", width: "var(--tasty-size-560)", maxWidth: "100%", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                {[["blocked", {}], ["hover — × revealed", { hover: true }], ["loading — Allow disabled until commit", { state: "loading" }], ["reloading — spinner, no ×", { state: "reloading" }]].map(([cap, p]) => (
                  <React.Fragment key={cap}>
                    <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · {cap}</span>
                    <ScopeNarrowG scope="[data-banner-scope]">{(n) => <HtmlRemoteBanner {...p} narrow={n} />}</ScopeNarrowG>
                  </React.Fragment>
                ))}
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["glyph", "globeOff 16 · html-remote-banner-glyph → accent-info"], ["title", "“Remote content in this document is blocked” · 13/600 · wraps"], ["body", "kinds, no counts · scope and lifetime last · 11 · banner-body-fg · wraps"], ["action", "Allow remote content · Secondary / Sm · no wrap"], ["loading", "disabled from load start to commit · Spinner + “Available when loading finishes” under the body · × kept"], ["reloading", "Spinner 14 + “Reloading with remote content allowed” · body opacity-dimmed · no × · fades out on commit"], ["×", "hover only · hides the notice for this document, block stays"], ["focus", "never taken · click only"]]}
            tokens={[{ tok: "--tasty-html-remote-banner-glyph", use: "→ accent-info", color: "var(--tasty-html-remote-banner-glyph)" }, { tok: "--tasty-banner-bg", use: "shell", color: "var(--tasty-banner-bg)" }, { tok: "--tasty-banner-button-bg", use: "Allow", color: "var(--tasty-banner-button-bg)" }]} />
          <Note>Strings (en): <code>banner.html_remote.title</code> “Remote content in this document is blocked” · <code>banner.html_remote.body</code> “Stylesheets, images, fonts, frames and scripts from the network don't load, so the page may look incomplete. Allowing applies to this document only, until Tasty restarts.” · <code>banner.html_remote.action</code> “Allow remote content” · <code>banner.html_remote.reloading</code> “Reloading with remote content allowed” · <code>banner.html_remote.action_loading</code> “Available when loading finishes” (same text as the script key; shared with web pages, so it names neither a document nor a page) · <code>banner.html_remote.marker_blocked</code> “Remote content blocked. Click for details.” · <code>banner.html_remote.marker_allowed</code> “Remote content allowed for this document until Tasty restarts”.</Note>
        </Spec>
        <Spec id="the-address-field-marker-always-findable" title="The address-field marker — always findable"
          when={<>The persistent signal lives at the <b>end of the address field</b>, after the mirror's “n skipped” Tag: the band is where the document's address and its loading state already are, and the tab cell's right cluster is kept for the script marker. Shown whenever the notice is <b>not</b> on screen. <b>Blocked</b> (× dismissed, or a block the OS observed without a static reference) = <b>globeOff</b> in glyph-dim inside a 20 hit cell with the hover fill; a click <b>shows the notice</b>, it never allows on its own. <b>Allowed</b> = <b>globe</b> in text-muted, tooltip only. Tooltips open <b>top</b>. Agent IPC/CLI queries and allows never change focus, the active tab or the marker drawing beyond the reload result. Failed (uncommitted) documents: no notice, no marker.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, attr]) => (
              <div key={label} {...(attr ? { "data-theme": attr } : {})} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", width: "var(--tasty-size-460)", maxWidth: "100%", padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
                {[["blocked", { trailing: <HtmlRemoteMarker kind="blocked" /> }], ["blocked · hover", { trailing: <HtmlRemoteMarker kind="blocked" hover /> }], ["allowed", { trailing: <HtmlRemoteMarker kind="allowed" /> }], ["mirror · after a declined large file — Tag, then marker", { kind: "remote", address: "/home/me/reports/q3/report.html", skipped: 2, trailing: <HtmlRemoteMarker kind="blocked" /> }]].map(([cap, p]) => (
                  <React.Fragment key={cap}>
                    <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{label} · {cap}</span>
                    <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlAddressBar kind="local" address="~/reports/q3/report.html" {...p} /></div>
                  </React.Fragment>
                ))}
              </div>
            ))}
          </Stage>
          <Meta
            specs={[["slot", "address field end · after skipped Tag · field ellipsises the address first"], ["cell", "20 (html-remote-marker-hit) · glyph 14 · radius-sm"], ["blocked", "globeOff · glyph-dim · hover fill · click → notice"], ["allowed", "globe · text-muted · tooltip only"], ["shown when", "notice not on screen · never with the notice"], ["with script marker", "independent places: script = tab cluster, remote = address field · never merged"], ["cleared by", "another document committing · failed load · app restart"]]}
            tokens={[{ tok: "--tasty-html-remote-marker-fg", use: "→ glyph-dim", color: "var(--tasty-html-remote-marker-fg)" }, { tok: "--tasty-html-remote-marker-allowed-fg", use: "→ text-muted", color: "var(--tasty-html-remote-marker-allowed-fg)" }, { tok: "--tasty-html-remote-marker-size", use: "→ icon-size-sm 14" }, { tok: "--tasty-html-remote-marker-hit", use: "→ size-20" }, { tok: "--tasty-html-remote-marker-hover-bg", use: "→ overlay-hover", color: "var(--tasty-html-remote-marker-hover-bg)" }]} />
          <Dont><b>Don't</b> make the blocked marker allow directly. It re-shows the notice, which explains scope before offering Allow — the same rule as the script lock.</Dont>
        </Spec>
        <Spec id="surface-variants-1-10-stacking-with-the-script-and-size-notices" title="Surface variants 1–10 · with the script and size notices"
          when={<>The notices show one at a time, in the order <b>mirror size notice → remote content → script</b>. Size blocks rendering entirely, remote content decides how the page looks, scripts decide how it behaves, and allowing remote content can change what the script notice says. They stay <b>separate notices</b>: the allows are independent and either one can be left standing. A waiting notice already has its marker, globeOff in the address field or the lock in the tab. <b>Remote-src scripts</b> need both allows, so the script notice is judged on <i>runnable</i> scripts: a document whose only scripts come from the network shows the remote notice alone (7); after remote Allow reloads, those scripts become runnable and the script notice appears with its plain body (7′). With inline and network scripts both present, the script notice uses the revised <code>bodyRemote</code>. <b>Detection:</b> a static reference fires the notice. A block the OS reports without a static reference (Windows; Linux pending) shows the marker only, no late notice (8a). With no OS signal and no reference (macOS) nothing is shown (8b); the global switch in Settings stays the path.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", flexDirection: "column", gap: "var(--tasty-space-lg)", alignItems: "stretch" }}>
            <RcThemeGrid label="Mocha" />
            <RcThemeGrid label="Latte" attr="latte" />
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
              <span className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>mirror · all three notices raised — size shows, remote and script wait</span>
              <div style={{ alignSelf: "flex-start", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlRemoteSurfaceG mirror size="file" remote="blocked" script="blocked" width="var(--tasty-size-560)" height={300} /></div>
            </div>
          </Stage>
          <Meta
            specs={[["order", "size (mirror) → remote → script · one shows, the rest wait"], ["place", "over the page · banner-margin 8 top/sides"], ["merge", "never — two notices, two independent allows"], ["script notice", "judged on runnable scripts (network scripts need remote allowed)"], ["bodyRemote", "while remote content is still blocked"], ["static ref", "notice (when the user views)"], ["observed block, no ref", "marker only (Windows · Linux TBD)"], ["no signal, no ref", "nothing (macOS)"], ["narrow", "< 440 → the card wraps its action, order unchanged"], ["global on", "no notice · no marker"]]}
            tokens={[{ tok: "--tasty-banner-margin", use: "8 top / sides" }, { tok: "--tasty-banner-narrow-below", use: "→ size-440" }]} />
          <Note>Script notice <code>banner.html_script.body_remote</code> (en, revised): “Buttons and menus that need JavaScript may not respond. Allowing applies to this document only, until Tasty restarts. Scripts inside it run; scripts from the network also need remote content allowed.”</Note>
        </Spec>
        <Spec id="http-s-page-opened-in-the-address-field-remote-then-scripts" title="http(s) page opened in the address field — remote, then scripts"
          when={<>A page the user opens by typing an <code>http(s)</code> address, while the global <b>Allow remote content</b> is off. The page itself loads; what it loads from the network does not. Tasty never reads the page, so the remote notice shows whenever the page is <b>viewed</b>, without waiting for a blocked request, on every OS. There is <b>no content fingerprint</b>: an allow covers <b>this showing</b> of the page only. The reload that Allow starts keeps it; the user's reload, any other page (same site too), Back and restart clear it. Remote allow does <b>not</b> enable scripts: with the script sandbox on, the <b>script notice takes the same slot</b> right after the remote reload commits. The script notice never waits behind the remote one on a web page. With the script sandbox <b>off</b> there is no script notice and the page's own scripts run from the start, so the remote notice takes its sandbox-off body: network scripts join the blocked list and the sentence about asking for scripts separately goes. Same shell, glyphs, states, markers, tokens and order as the local document notices; only the copy changes (<code>_web</code> keys).</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", flexDirection: "column", gap: "var(--tasty-space-lg)", alignItems: "stretch" }}>
            <RcWebStateGrid label="Mocha" />
            <RcWebStateGrid label="Latte" attr="latte" />
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" }}>
              <RcWebMarkerGrid label="Mocha" />
              <RcWebMarkerGrid label="Latte" attr="latte" />
            </div>
          </Stage>
          <Meta
            specs={[["address field", "kind web · link glyph · remote marker at the field end (unchanged slot)"], ["remote notice", "globeOff · titleWeb / bodyWeb · Allow remote content · blocked / loading / reloading"], ["sandbox off", "remote notice body → bodyWebSandboxOff · no script notice, no tab marker"], ["body key", "picked every frame from the model's script sandbox value · setting changed while the notice is up → body swaps on the next frame · phase and dismissal unchanged"], ["script notice", "lock · titleWeb / bodyWeb · Allow scripts on this page · blocked / loading / reloading"], ["bodyRemote", "never on a web page (scripts are asked only after remote content is allowed)"], ["markers", "same glyphs and inks · allowed tooltips read the _web copy"], ["narrow", "< 440 → action wraps under the body, same as local"], ["lifetime", "this showing · cleared by the user's reload, navigation, Back, restart"], ["new tokens", "none"]]}
            tokens={[{ tok: "--tasty-html-remote-banner-glyph", use: "globeOff", color: "var(--tasty-html-remote-banner-glyph)" }, { tok: "--tasty-html-script-banner-glyph", use: "lock", color: "var(--tasty-html-script-banner-glyph)" }, { tok: "--tasty-html-remote-marker-allowed-fg", use: "globe", color: "var(--tasty-html-remote-marker-allowed-fg)" }, { tok: "--tasty-html-script-marker-allowed-fg", use: "scriptFile", color: "var(--tasty-html-script-marker-allowed-fg)" }]} />
          <Note>Strings (en, new): <code>banner.html_remote.title_web</code> “Remote content on this page is blocked” (2026-11-10, was “Page loaded; remote content blocked”: the page area shows the Loading tile while the notice is up during a load) · <code>banner.html_remote.body_web</code> “Stylesheets, images, fonts, frames and media from the network are blocked, so the page may look incomplete. Allowing applies only to this showing of the page; reloading blocks remote content again. Permission to run scripts is requested separately.” (script sandbox on) · <code>banner.html_remote.body_web_sandbox_off</code> “Stylesheets, images, fonts, frames, media and scripts from the network are blocked, so the page may look incomplete. Allowing applies only to this showing of the page; reloading blocks remote content again.” (script sandbox off) · <code>banner.html_remote.marker_allowed_web</code> “Remote content allowed for this showing of the page; reloading blocks it again” · <code>banner.html_script.title_web</code> “Scripts on this page are blocked” · <code>banner.html_script.body_web</code> “This page may use scripts; buttons and menus that need JavaScript may not respond. Allowing applies only to this showing of the page; reloading asks again.” · <code>banner.html_script.action_web</code> “Allow scripts on this page” · <code>banner.html_script.marker_allowed_web</code> “Scripts allowed for this showing of the page; reloading blocks them again”. Shared with local documents: remote notice <code>banner.html_remote.action</code>, <code>reloading</code>, <code>action_loading</code>, <code>marker_blocked</code> · script notice <code>banner.html_script.reloading</code>, <code>action_loading</code>, <code>marker_blocked</code> only. Both <code>action_loading</code> keys read “Available when loading finishes”, true for a local document and a web page alike. The script notice's button on a web page is <code>action_web</code>, not <code>action</code> (“Allow for this document” would claim a lifetime it does not have).</Note>
          <Note>Local documents keep their copy. “Applies to this document only, until Tasty restarts” stays true there: the allow survives a reload of the same content, and another document is not “this document”. The web copy says “this showing of the page” because a reload is exactly what ends it.</Note>
          <Dont><b>Don't</b> show the script notice under the remote notice on a web page, and don't let one Allow open both. Remote allow is a choice about how the page looks; scripts are a second, separate choice, asked only once the page can load them.</Dont>
        </Spec>
        <Spec id="http-s-page-the-flow-step-by-step" title="http(s) page — the flow, step by step"
          when={<>Each step only follows the previous one in time, so each is a fixed frame (remote blocked, script sandbox on unless marked). The remote notice first shows when the page's load <b>commits</b>, already blocked; no loading frame comes before step 1. After a reload commits, the next notice takes the slot the last one left, with no move. The WebView rect does not change. From load start until the load finishes the host hides the WebView and paints its <b>Loading tile</b> (Spinner + Loading…) in the page area; the address band, the notices and both markers stay above it. A user reload of the same address has <b>two branches</b>: before Allow, the notice that is up stays over the tile and turns loading until the reload commits (4a); after Allow, no notice shows during the load and both markers stay allowed until commit (4b). Either way the commit clears both allows and the remote notice is back, blocked (4). The frames marked “script sandbox off” draw that setting: one notice only, then nothing to ask.</>}>
          <Views>
            {RC_WEB_FLOW.map(([name, label, p]) => (
              <View key={name} name={name} label={label}>
                <div style={{ width: "var(--tasty-size-480)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlRemoteSurfaceG web {...p} width="var(--tasty-size-480)" height={320} /></div>
              </View>
            ))}
            <View name="web-flow-1-narrow" label="1 · narrow (360) — remote notice, action under the body">
              <div style={{ width: "var(--tasty-size-360)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlRemoteSurfaceG web narrow remote="blocked" width="var(--tasty-size-360)" height={400} /></div>
            </View>
            <View name="web-flow-2-narrow" label="2 · narrow (360) — script notice after the remote reload">
              <div style={{ width: "var(--tasty-size-360)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}><HtmlRemoteSurfaceG web narrow script="blocked" remoteMarker="allowed" page="styled" width="var(--tasty-size-360)" height={360} /></div>
            </View>
            {RC_WEB_TIPS.map(([name, label, draw]) => (
              <View key={name} name={name} label={label}>
                <div style={{ width: "var(--tasty-size-480)", paddingTop: "var(--tasty-size-64)" }}>{draw()}</div>
              </View>
            ))}
          </Views>
          <Meta
            specs={[["1", "remote notice blocked · no markers"], ["2", "remote reloading, remote marker allowed from the press → commit → script notice blocked"], ["3", "script reloading, tab marker allowed from the press → commit → no notice · both markers allowed"], ["markers on Allow", "read the allow record of the current document, so they turn allowed when Allow is pressed, not at the reload's commit · script marker: from the code, the same rule as in a local document · remote marker: read from the code, not measured"], ["4a", "user reload before Allow → notice stays over the Loading tile · loading until commit"], ["4b", "user reload after Allow → no notice · remote and tab markers allowed until commit · that load's scripts do not run"], ["4", "commit → both allows cleared · remote notice blocked, even after ×"], ["×", "marker blocked remains · click → that notice again"], ["loading", "Allow disabled until commit · Reload busy"], ["page area", "host Loading tile (Spinner + Loading…) from load start until the load finishes, for any load: the first load (from its commit the notice and the tile show together, 1), the reloads Allow starts (2, 3) and a user reload (4a, 4b) · band, notices, markers stay above it · 4a and 4b measured on Linux, the rest read from the code"]]} />
          <Note>First load: the remote notice first shows when the page's load commits, already blocked, so step 1 has no loading frame before it. From that commit until the load finishes the notice and the Loading tile show together (frame “1 · first load”); how long depends on the page's subrequests, and it is short while they are blocked. A reload that Allow starts (2, 3) is a load too: the tile holds the page area until it finishes. Reload before Allow (4a): the notice stays, loading, and keeps one title for every phase: “Remote content on this page is blocked” (<code>title_web</code>, value changed; was “Page loaded; remote content blocked”). The page area shows the Loading tile, not the earlier showing, so a title that says the page has loaded would contradict the screen, here and at the first load's commit. The new title names no load state: it is true over the tile, over the finished page, and for the new load, which is blocked too. The disabled Allow and the busy Reload already say a load is in flight. Reload after Allow (4b): the allows and both markers hold until the reload commits, then clear, and the notice comes back.</Note>
        </Spec>
      </Section>
      <Section id="bodyink" title="Body ink — every banner, both themes">
        <Spec id="banner-body-fg-the-supporting-line-on-the-banner-shell" title="banner-body-fg — the supporting line on the banner shell"
          when={<>The banner shell is <span className="tok">--tasty-banner-bg</span> = surface-raised. In Latte <code>text-muted</code> reaches only 3.65:1 on it, at 11px. The shell stays put, because it is what separates the banner from the page; the ink moves. Every banner body takes <span className="tok">--tasty-banner-body-fg</span>.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            <BodyInkGrid label="Mocha" theme="mocha" />
            <BodyInkGrid label="Latte" theme="latte" />
          </Stage>
          <Meta
            specs={[["body", "banner-body-fg → text-muted-raised · Mocha n900 5.65 (unchanged) · Latte n1100 5.17 (was 3.65)"], ["reloading status", "same token · Spinner + label in the action slot"], ["reloading", "no dim · title and body keep their ink · Spinner + label carry the state"], ["sync name", "text-secondary-raised · Mocha n1000 7.10 · Latte n1100 5.17 (was 4.05)"], ["hierarchy", "title 13/600 · body 11/400 — in Latte both use n1100, so size and weight carry the order"], ["countdown, reason line", "same role, next spec"]]}
            tokens={[{ tok: "--tasty-banner-body-fg", use: "new · → text-muted-raised", color: "var(--tasty-banner-body-fg)" }, { tok: "--tasty-text-muted-raised", use: "new · Mocha n900 · Latte n1100", color: "var(--tasty-text-muted-raised)" }, { tok: "--tasty-text-secondary-raised", use: "sync name", color: "var(--tasty-text-secondary-raised)" }, { tok: "--tasty-banner-bg", use: "ground · unchanged", color: "var(--tasty-banner-bg)" }]} />
          <Dont><b>Don't</b> darken <code>banner-bg</code> or swap it for bg-panel to gain contrast. Banners float over panels; the fill and the banner buttons are tuned for surface-raised.</Dont>
        </Spec>
        <Spec id="countdown-reason-line-ghost-buttons-sample-titles" title="Countdown, reason line, ghost buttons, sample titles"
          when={<>The rest of the ink that sits on surface-raised. Every item moves to an existing <code>-raised</code> role; the only new token is the one component part the reason line never had. The size notice title now wraps like every other banner.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            <RemainingInkGrid label="Mocha" theme="mocha" />
            <RemainingInkGrid label="Latte" theme="latte" />
          </Stage>
          <Meta
            specs={[["countdown", "banner-countdown-fg → text-muted-raised · Mocha n900 5.65 (unchanged) · Latte n1100 5.17 (was 3.65)"], ["reason line + glyph", "banner-more-reason-fg (new) → text-muted-raised · Mocha 5.65 (unchanged) · Latte 5.17 (was 3.65)"], ["Decline · Stop · other ghost on a banner", "Button ground=raised → button-ghost-raised-fg → text-secondary-raised · Mocha n1000 7.10 (unchanged) · Latte n1100 5.17 (was 4.05)"], ["sample titles", "banner-fg → text-primary · Mocha 8.69 · Latte 5.17 (was text-secondary 4.05)"], ["size notice title", "13/600 · wraps, never clamps (was ≤ 2 lines in the sample)"], ["hierarchy", "in Latte title, body and countdown all use n1100, so size, weight and the mono face carry the order"], ["closed in the next spec", "Allow / Continue on banner-button-bg (Latte 7.06) · Kbd on a banner (Latte 5.17) · size Tag warning (Latte 5.25) · ghost hover overlay (Latte 6.36)"]]}
            tokens={[{ tok: "--tasty-banner-countdown-fg", use: "→ text-muted-raised", color: "var(--tasty-banner-countdown-fg)" }, { tok: "--tasty-banner-more-reason-fg", use: "new · → text-muted-raised", color: "var(--tasty-banner-more-reason-fg)" }, { tok: "--tasty-button-ghost-raised-fg", use: "existing · Decline, Stop", color: "var(--tasty-button-ghost-raised-fg)" }, { tok: "--tasty-banner-fg", use: "sample titles", color: "var(--tasty-banner-fg)" }]} />
        </Spec>
        <Spec id="secondary-kbd-tag-and-state-ink" title="Secondary, Kbd, Tag and state ink"
          when={<>The last pairs below 4.5:1, and the rule for states. A selected or keyboard-active row draws every ink in <code>text-on-active</code>. Hover and pressed stay transient with a 3:1 floor, except rows people read while hovering. <code>README.md</code> holds the rule.</>}>
          <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", gap: "var(--tasty-space-lg)", flexWrap: "wrap", alignItems: "flex-start" }}>
            <ClosedInkTable label="Mocha" theme="mocha" />
            <ClosedInkTable label="Latte" theme="latte" />
          </Stage>
          <Meta
            specs={[["banner Secondary", "banner-button-bg → surface-on-raised · Latte n200, lighter than the shell"], ["Kbd", "kbd-fg → text-secondary-raised · switch-overlay-fg follows"], ["Tag", "tag-<variant>-fg · the accent stays on the edge"], ["selected row", "every ink → text-on-active"], ["accent glyph on it", "accent-primary-on-active"], ["hover, pressed", "3:1 floor · menu row and ghost on raised hold 4.5"]]}
            tokens={[{ tok: "--tasty-surface-on-raised", use: "new · Mocha n400 · Latte n200", color: "var(--tasty-surface-on-raised)" }, { tok: "--tasty-text-on-active", use: "new · Mocha n1100 · Latte #35374a", color: "var(--tasty-text-on-active)" }, { tok: "--tasty-accent-primary-on-active", use: "new · Mocha blue · Latte #1547ac", color: "var(--tasty-accent-primary-on-active)" }, { tok: "--tasty-tag-warning-fg", use: "new · → accent-warning-raised", color: "var(--tasty-tag-warning-fg)" }, { tok: "--tasty-kbd-fg", use: "→ text-secondary-raised", color: "var(--tasty-kbd-fg)" }]} />
        </Spec>
      </Section>
    </>
  );
}

export const page = {
  active: "overlays-banners",
  nav: NAV,
  head: {
    title: "Banners",
    intro: "See how banners bring messages and actions into the work area. Compare their scopes and queues, and try mouse actions that leave keyboard focus with your work.",
    
  },
  content: <Page />,
};

export default function GalleryRoute() {
  return <PageStates value={STATES}>{page.content}</PageStates>;
}

// The tokens these rows sample are glyph ink, grade 3. A glyph sample is a shape, not a text character.
function inkSample(s) {
  const dot = { display: "inline-block", width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "var(--tasty-radius-pill)" };
  if (s === "●") return <span style={{ ...dot, background: "currentColor" }} />;
  if (s === "○") return <span style={{ ...dot, boxSizing: "border-box", border: "var(--tasty-border-width) solid currentColor" }} />;
  if (s === "★") return <BIcon name="starFill" size="var(--tasty-icon-size-sm)" />;
  if (s === "✓") return <BIcon name="check" size="var(--tasty-icon-size-sm)" />;
  return s;
}
