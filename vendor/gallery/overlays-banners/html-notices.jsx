import React from "react";
import { HtmlSizeBanner } from "../../ui_kits/terminal/overlays/html_address_bar.jsx";
import { HtmlRemoteSurfaceG, HtmlRemoteBanner } from "../../ui_kits/terminal/overlays/html_remote_banner.jsx";
import { HtmlScriptBanner } from "../../ui_kits/terminal/overlays/html_script_banner.jsx";
import { HTML_NOTICE_LANGS } from "../../ui_kits/terminal/overlays/html_notice_copy.js";
import { Section, Spec, Stage, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";

// Tasty Gallery: Overlays · Banners, the three HTML notices over the page (2026-12-15).
// One notice at a time from the shared banner queue, in the order size, remote content, scripts. The page under it
// keeps its rect, scroll, caret and key focus.

const WIDE = "var(--tasty-size-560)";
const NARROW = "var(--tasty-size-360)";
const LONG_PATH = "assets/media/marketing/2026/launch/hero-background-loop-4k.mp4";
const BIG = { name: LONG_PATH, size: "12.4 MB", more: 3 };
const cap = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };
const col = { display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" };
const row = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };

function Surface({ label, narrow, height = narrow ? 360 : 300, ...p }) {
  return (
    <div style={{ ...col, width: narrow ? NARROW : WIDE, maxWidth: "100%" }}>
      <span className="g-cap" style={cap}>{label}</span>
      <div style={{ border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
        <HtmlRemoteSurfaceG narrow={narrow} height={height} {...p} />
      </div>
    </div>
  );
}

// A page the user is typing in: a filled field with the caret, partway down a scrolled page. Page content, not chrome.
function FormPage() {
  const line = (w) => <span style={{ flex: "none", height: "var(--tasty-space-sm)", width: w, background: "var(--tasty-surface-raised)", borderRadius: "var(--tasty-radius-sm)" }} />;
  return (
    <div data-audit-exempt="html-page" style={{ position: "relative", flex: 1, minHeight: 0, overflow: "hidden", background: "var(--tasty-surface-terminal-focused-bg)", padding: "var(--tasty-space-md)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
      {line("88%")}{line("72%")}{line("91%")}{line("64%")}{line("80%")}{line("76%")}
      <span style={{ flex: "none", display: "flex", alignItems: "center", height: "var(--tasty-size-28)", padding: "0 var(--tasty-space-sm)", border: "var(--tasty-border-width) solid var(--tasty-border-focus)", borderRadius: "var(--tasty-radius)", fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-primary)" }}>
        quarterly rep<span style={{ width: "var(--tasty-border-width)", height: "var(--tasty-size-14)", background: "var(--tasty-text-primary)" }} />
      </span>
      {line("58%")}
      <span style={{ position: "absolute", right: "var(--tasty-space-xs)", top: "40%", width: "var(--tasty-space-xs)", height: "var(--tasty-size-40)", borderRadius: "var(--tasty-radius-pill)", background: "var(--tasty-border-strong)" }} />
    </div>
  );
}

const ALL = { mirror: true, size: "file", sizeProps: BIG, remote: "blocked", script: "blocked" };
const STEPS = [
  ["1 · all three raised at once: large file shows, remote content and scripts wait", ALL],
  ["2 · right after Allow or Decline: remote content takes the place, scripts wait", { mirror: true, remote: "blocked", script: "blocked" }],
  ["3 · after Allow remote content and its reload: scripts", { mirror: true, script: "blocked", remoteMarker: "allowed", page: "styled" }],
  ["3 · after × on remote content: scripts, with the sentence about network scripts", { mirror: true, script: "blocked", remoteMarker: "blocked" }],
  ["4 · nothing left: the page alone, same rect as before", { mirror: true, remoteMarker: "allowed", scriptMarker: "allowed", page: "styled" }],
];

export function HtmlNoticesSection() {
  return (
    <Section id="htmlnotices" title="HTML notices over the page">
      <Spec id="html-notices-one-at-a-time" title="One notice at a time, over a page that stays put"
        when={<>An HTML surface can raise three notices: a <b>large file</b> or the 2 MB <b>limit</b> from a mirror, <b>remote content</b> and <b>scripts</b>. They use the shared banner queue of the surface: <b>one shows, the rest wait</b>, in the order size, remote content, scripts. The card floats below the address band over the top of the page. The page keeps its place and size, so its scroll, caret and key focus stay where they were when a card comes or goes, and everything outside the card can still be clicked.</>}>
        <Stage variant="solo" style={{ padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", flexDirection: "column", gap: "var(--tasty-space-lg)", alignItems: "stretch" }}>
          {[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, theme]) => (
            <div key={theme} data-theme={theme} style={{ ...row, padding: "var(--tasty-space-md)", background: "var(--tasty-bg-app)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)" }}>
              {STEPS.slice(0, 2).map(([t, p]) => <Surface key={t} label={label + " · " + t} {...p} />)}
              {STEPS.slice(0, 2).map(([t, p]) => <Surface key={"n" + t} narrow label={label + " · 360 · " + t} {...p} />)}
            </div>
          ))}
        </Stage>
        <Views>
          <View wide name="html-notices-steps" label="The rest of the sequence, 560 and 360">
            <div style={row}>
              {STEPS.slice(2).map(([t, p]) => <Surface key={t} label={t} {...p} />)}
              {STEPS.slice(2, 4).map(([t, p]) => <Surface key={"n" + t} narrow height={400} label={"360 · " + t} {...p} />)}
            </div>
          </View>
          <View wide name="html-notices-page-stays" label="The page before, during and after a notice: the field, its caret and the scroll place do not move">
            <div style={row}>
              <Surface narrow height={320} label="before" page="styled"><FormPage /></Surface>
              <Surface narrow height={320} label="while a notice shows" script="blocked"><FormPage /></Surface>
              <Surface narrow height={320} label="after it goes" scriptMarker="allowed"><FormPage /></Surface>
            </div>
          </View>
          <View wide name="html-notices-path-tooltip" label="Pointer on the cut path: the whole path">
            <div style={{ ...row, paddingBottom: "var(--tasty-space-xl)" }}>
              {[WIDE, NARROW].map((w) => (
                <div key={w} style={{ width: w, maxWidth: "100%", paddingBottom: "var(--tasty-space-xl)" }}><HtmlSizeBanner {...BIG} narrow={w === NARROW} pathTipOpen /></div>
              ))}
            </div>
          </View>
          <View wide name="html-notices-limit" label="Limit, after 2 MB was received">
            <div style={row}><Surface mirror size="limit" label="560" page="loading" /><Surface narrow mirror size="limit" label="360" page="loading" /></div>
          </View>
          <View wide name="html-notices-loading" label="Loading: Allow cannot be pressed yet, and the card says why">
            <div style={row}>
              <Surface remote="loading" loading page="loading" label="local document · remote content" />
              <Surface web remote="loading" loading page="loading" label="web page · remote content" />
              <Surface script="loading" loading page="loading" label="local document · scripts" />
              <Surface web script="loading" remoteMarker="allowed" loading page="loading" label="web page · scripts" />
              <Surface narrow height={400} web remote="loading" loading page="loading" label="360 · web page · remote content" />
              <Surface narrow height={400} script="loading" remoteMarker="blocked" loading page="loading" label="360 · local document · scripts, remote content blocked" />
            </div>
          </View>
          <View wide name="html-notices-reloading" label="After Allow, until the reload commits">
            <div style={row}><Surface remote="reloading" loading page="loading" label="remote content" /><Surface script="reloading" loading page="loading" label="scripts" /></div>
          </View>
          <View wide name="html-notices-opaque" label="Where the host rect over the page cannot be transparent: square corners, no shadow">
            <div style={row}><Surface {...ALL} opaque label="opaque card" /></div>
          </View>
          {HTML_NOTICE_LANGS.map((lang) => (
            <View wide key={lang} name={"html-notices-" + lang} label={lang + " · long path with waiting files, limit, remote content loading, scripts with remote content blocked"}>
              <div lang={lang} style={row}>
                {[false, true].map((n) => (
                  <div key={String(n)} style={{ ...col, gap: "var(--tasty-space-sm)", width: n ? "calc(var(--tasty-size-360) - 2 * var(--tasty-banner-margin))" : WIDE, maxWidth: "100%" }}>
                    <HtmlSizeBanner {...BIG} narrow={n} lang={lang} />
                    <HtmlSizeBanner kind="limit" narrow={n} lang={lang} />
                    <HtmlRemoteBanner state="loading" narrow={n} lang={lang} />
                    <HtmlRemoteBanner web narrow={n} lang={lang} />
                    <HtmlScriptBanner remote narrow={n} lang={lang} />
                    <HtmlScriptBanner web state="loading" narrow={n} lang={lang} />
                  </div>
                ))}
              </div>
            </View>
          ))}
        </Views>
        <Meta
          specs={[["place", "over the page, 8 below the address band, 8 from each side (banner-margin)"], ["page rect", "never moved or resized by a notice"], ["shown", "1 · the rest in the surface's shared queue, up to 5"],
            ["order", "raised together: size or limit → remote content → scripts · the shown card is never replaced by a later one"], ["next", "takes the same place as soon as the shown one is answered or dismissed · 120ms fade, no move"],
            ["waiting", "remote content: globeOff at the end of the address · scripts: lock in the tab · no queue count on the card"], ["+N more waiting", "files waiting behind this large file, not notices"],
            ["large file, limit", "no × · Decline / Allow · Stop / Continue"], ["remote content, scripts", "× on hover · Allow"], ["long path", "cut at its front, the file name stays · tooltip holds the whole path"],
            ["loading", "Allow disabled · Spinner and the reason under the body, always shown · × kept"], ["reloading", "Spinner and label in place of Allow · no ×"],
            ["scripts body", "body_remote while remote content is still blocked, body once it is allowed"], ["narrow", "surface under 440: buttons on their own line under the body"], ["mouse · keys", "only the card's rectangle takes the mouse · key focus never moves"]]}
          tokens={[{ tok: "--tasty-banner-margin", use: "8 to the band and the sides" }, { tok: "--tasty-banner-bg", use: "card", color: "var(--tasty-banner-bg)" }, { tok: "--tasty-banner-border", use: "card edge", color: "var(--tasty-banner-border)" }, { tok: "--tasty-banner-shadow", use: "lift over the page" }, { tok: "--tasty-banner-body-fg", use: "body, path, loading reason", color: "var(--tasty-banner-body-fg)" }, { tok: "--tasty-webview-opaque-radius", use: "opaque card" }, { tok: "--tasty-webview-opaque-shadow", use: "opaque card" }, { tok: "--tasty-banner-narrow-below", use: "440" }]} />
        <Note>The card covers the top of the page while it shows. That is the price of a page that does not jump: the covered part is back as soon as the notice is answered or dismissed.</Note>
        <Dont><b>Don't</b> shrink or push the page for a notice, and don't stack two cards on one surface.</Dont>
      </Spec>
    </Section>
  );
}
