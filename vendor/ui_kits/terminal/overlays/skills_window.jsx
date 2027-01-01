// Tasty UI kit — the Skills window (2027-01-01): skills on Tasty Hub, found by language.
// Opened from Tools, by the row after Network…. The row is absent when the settings file has no hub address, so the
// window never opens without one. Opening it contacts nothing: the list starts closed (hub_skills.jsx).
// The header is the Plugins window's band: glyph, title, then two segments (PluginsSeg) that choose the list's language,
// the app's own language by its own name and All languages. The app's language is chosen at first. Changing the segment
// with the list open asks for the list again; with the list closed it asks nothing.
// Ask agent opens a popup inside this window (AskAgentPopup in a WindowLayer, as the popups of Settings): the rest of the
// window is inert while it is open, Tab goes round the popup, Esc is Cancel and does nothing while the request is sent.
//
// lang: the app's language, which is also the first filter · initialFilter: "app" | "all" · agents: the sessions that
// can take a request · fail: what the simulated hub, browser and agent get wrong next, and onFailUsed(kind), told when
// one of them just did (useHubSkills)
// osClose: the OS title bar has a close button, so the header has none (the Plugins window's rule).
// hub: what a frame pins on the list, HubSkills' props ({ view, rows, page, pages, query, reason, allLanguages })
// initialAsk: the popup a frame opens with, { key, phase, agent } · showFocus: the frame draws the popup's first focus
// still: a picture. The popup is drawn over the window without taking the keys or the focus. A frame that pins hub or
// initialAsk is one unless it says otherwise.
// Copy: hub_skills_copy.js, and settings.share.close for the close button's name. No tokens of its own: the window's size and header are the Plugins window's.
import React from "react";
import { Icon, IconButton } from "../../../components/index.js";
import { AskAgentPopup, HUB_AGENTS, HUB_SKILL_LANG_NAMES, HubSkills, useHubSkills } from "./hub_skills.jsx";
import { hk } from "./hub_skills_copy.js";
import { PluginsSeg } from "./plugins_window.jsx";
import { ss } from "./settings_share_copy.js";
import { WindowLayer } from "./settings_share_parts.jsx";
import { Scrim } from "./shared.jsx";

const REACH = "1 * var(--tasty-focus-ring-width) + 1 * var(--tasty-focus-ring-offset)"; // a segment's ring outside its box
// A frame's popup layer: WindowLayer's look without its hold on the keys.
const STILL_LAYER = { position: "absolute", inset: 0, zIndex: 5, display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--tasty-space-lg)", background: "var(--tasty-scrim-bg)" };
const FILTERS = ["app", "all"];

export function SkillsWindow({ onClose, lang = "en", initialFilter = "app", agents = HUB_AGENTS, fail = null, onFailUsed = null, osClose = false, hub = null, initialAsk = null,
  showFocus = false, hoverFilter = null, still = !!hub || !!initialAsk, style }) {
  const state = useHubSkills({ appLang: lang, agents, fail, onFailUsed, initialFilter, initialAsk });
  const close = ss("close", lang); // the word the Settings popups close with, as the app has one Close
  const [pointer, setPointer] = React.useState(null);
  const list = { ...state.list, ...hub };
  const popup = state.ask && <AskAgentPopup {...state.ask} lang={lang} showFocus={showFocus} />;
  // What is under the popup's scrim is not read for contrast (vendor/RULES.md section 14).
  const under = popup ? { "data-audit-exempt": "under-scrim" } : null;
  const label = (value) => (value === "app" ? <span lang={lang}>{HUB_SKILL_LANG_NAMES[lang] || lang}</span> : hk("all_languages", lang));
  return (
    <Scrim onClose={onClose}>
      {/* data-settings-window: the mark WindowLayer looks for to put a popup over the whole window */}
      <div ref={state.boxRef} data-skills-window="" data-settings-window="" data-hub-skills-filter-on={state.filter} lang={lang} role="dialog" aria-label={hk("title", lang)}
        style={{ position: "relative", width: "var(--tasty-plugins-window-width)", height: "var(--tasty-plugins-window-height)", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)",
          border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)", textAlign: "left", ...style }}>
        {/* header: the Plugins window's band. Its left group scrolls sideways in a narrow window and brings the focused
            segment, with its ring, into view. */}
        <div data-skills-header="" {...under} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", height: "var(--tasty-plugins-header-height)", flex: "none", paddingLeft: "var(--tasty-plugins-header-pad-left)", paddingRight: "var(--tasty-plugins-header-pad-right)",
          borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
          <div className="tasty-scroll" data-skills-header-start="" style={{ flex: "1 1 auto", minWidth: 0, overflowX: "auto", overflowY: "hidden", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)",
            paddingBlock: `calc(${REACH})`, marginBlock: `calc(-1 * (${REACH}))`, paddingInline: `calc(${REACH} + 1 * var(--tasty-border-width))`, marginInline: `calc(-1 * (${REACH} + 1 * var(--tasty-border-width)))`,
            scrollPaddingInline: `calc(${REACH} + 1 * var(--tasty-border-width))` }} onFocus={(e) => e.target.scrollIntoView({ block: "nearest", inline: "nearest" })}>
            <span data-ink-grade="none" data-ink-why="ornament" style={{ display: "inline-flex", flex: "none", color: "var(--tasty-plugins-header-glyph)", marginRight: "var(--tasty-space-xs)" }}><Icon name="layers" size="var(--tasty-icon-size-md)" /></span>
            <span style={{ flex: "none", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-bold)", color: "var(--tasty-text-primary)", letterSpacing: "var(--tasty-letter-spacing-ui)" }}>{hk("title", lang)}</span>
            <span style={{ flex: "none", width: "var(--tasty-border-width)", height: "var(--tasty-plugins-header-divider-height)", background: "var(--tasty-separator)", margin: "0 var(--tasty-space-sm)" }} />
            <div role="group" style={{ flex: "none", display: "flex", gap: "var(--tasty-plugins-tab-gap)" }}>
              {FILTERS.map((value) => (
                <span key={value} data-hub-skills-filter={value} style={{ display: "inline-flex" }}>
                  <PluginsSeg value={value} label={label(value)} on={state.filter === value} hover={state.filter !== value && (hoverFilter || pointer) === value} onPick={state.setFilter} onPointer={setPointer} />
                </span>
              ))}
            </div>
          </div>
          {!osClose && <IconButton aria-label={close} title={close} onClick={onClose} style={{ flex: "none" }}><Icon name="close" /></IconButton>}
        </div>

        <div className="tasty-scroll" data-hub-skills-view={list.view} {...under} style={{ flex: 1, minWidth: 0, minHeight: 0, overflow: "auto", padding: "var(--tasty-plugins-add-pad-y) var(--tasty-space-xl) var(--tasty-plugins-add-pad-bottom)" }}>
          <div style={{ maxWidth: "var(--tasty-measure-xl)" }}>
            <HubSkills {...list} lang={lang} />
          </div>
        </div>

        {/* what the simulated hub, browser and agent were asked, for whoever checks that nothing else was */}
        <span hidden data-hub-skills-log={JSON.stringify(state.requests)} />
        {popup && (still ? <div style={STILL_LAYER}>{popup}</div> : <WindowLayer onClose={state.askBusy ? null : state.ask.onCancel}>{popup}</WindowLayer>)}
      </div>
    </Scrim>
  );
}
