// Tasty Gallery — Overlays · Windows › Ports: the three tabs, the favorites tab and the empty states of the table tabs
// (2026-12-30). Kit: ui_kits/terminal/overlays/port_scanner.jsx. Copy: port_scanner_copy.js. Every frame is the kit's own
// popup held in one state.
import React from "react";
import { Spec, Stage, Meta, Note, Do, Views, View } from "../parts/specimen.jsx";
import { PortsFrame } from "../parts/overlay-frames.jsx";
import { PortsWindow, FAVS_MANY, FAVS_STATES } from "../../ui_kits/terminal/overlays/port_scanner.jsx";
import { PORT_SCANNER_COPY } from "../../ui_kits/terminal/overlays/port_scanner_copy.js";

const LANGS = ["en", "ko", "ja", "zh-Hans"];
const cap = { fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };
const wrap = { display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start" };
const cell = { padding: "var(--tasty-space-xs) var(--tasty-space-sm)", textAlign: "left", verticalAlign: "top", borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)",
  fontSize: "var(--tasty-font-size-caption)", fontWeight: "var(--tasty-font-weight-normal)", color: "var(--tasty-text-secondary)" };

function Captioned({ label, children }) {
  return <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}><span className="g-cap" style={cap}>{label}</span>{children}</div>;
}
// the same frame in Mocha and Latte
function Pair(props) {
  return <div style={wrap}>{[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, theme]) => <Captioned key={theme} label={label}><PortsFrame theme={theme} {...props} /></Captioned>)}</div>;
}
// The kit's window on a narrow screen, whole, so every row shows. In a column narrower than the window the box keeps the
// window's right end, as ports-narrow-window does.
function NarrowFavorites({ theme }) {
  return (
    <div data-theme={theme} inert="" style={{ overflow: "hidden", display: "flex", justifyContent: "flex-end", width: "100%", maxWidth: "var(--tasty-narrow-window-specimen-width)", height: "var(--tasty-ports-window-height)", pointerEvents: "none" }}>
      <div style={{ position: "relative", flex: "none", width: "var(--tasty-narrow-window-specimen-width)", height: "var(--tasty-ports-window-height)" }}>
        <PortsWindow scanMs={0} favorites={FAVS_STATES} onClose={() => {}} />
      </div>
    </div>
  );
}
const views = (list) => list.map(([name, label, props]) => <View key={name} name={name} label={label} wide><Pair {...props} /></View>);

export function PortsTabsSpecs() {
  return (
    <>
      <Spec id="ports-three-tabs" title="Ports — three tabs"
        when={<>Tools › Ports…. One popup, three tabs: <b>Favorites</b>, <b>Ports in Tasty terminals</b> and <b>All ports</b>. It opens on Favorites every time. The tab bar sits right under the header and sets the scope, so there is no Show all checkbox. The window is <b>660 × 520 on every tab and in every state</b>: changing tab never moves or resizes it.</>}>
        <Stage variant="solo center" style={{ background: "var(--tasty-bg-app)" }}><PortsFrame /></Stage>
        <Views>
          {views([
            ["ports-tab-favorites", "Favorites: the tab the popup opens on", {}],
            ["ports-tab-tasty", "Ports in Tasty terminals: the table, only the ports Tasty's own terminals opened", { tab: "tasty" }],
            ["ports-tab-all", "All ports: the same table, every port on the computer", { tab: "all" }],
            ["ports-tab-hover", "the pointer on All ports: the name turns text-secondary, no fill", { hoverTab: "all" }],
          ])}
          <View name="ports-langs" label="the Favorites tab in en, ko, ja and zh-Hans, each in Mocha and Latte: the three names fit on one line" wide>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>{LANGS.map((lang) => <Captioned key={lang} label={lang}><Pair lang={lang} /></Captioned>)}</div>
          </View>
        </Views>
        <Meta
          specs={[
            ["order", "Favorites · Ports in Tasty terminals · All ports"],
            ["opens on", "Favorites, every time"],
            ["tab bar", "right under the header, bg-sidebar, 35 + 1px bottom edge · the remote connections popup's bar"],
            ["tab", "rest text-muted · hover text-secondary, no fill · selected text-primary, semibold, 2px accent underline · focus ring inside the tab (Window tabs — keyboard focus)"],
            ["header", "icon, title and count at the left · one Refresh and Close at the right end on every tab · the filter and Columns only on the two table tabs"],
            ["count", "favorites that are open, or ports that listen in the table · Checking… while the query runs · none when the query failed or the list is empty"],
            ["footer", "Favorites: how many favorites, Close · table tabs: rows shown of rows in scope, Copy address, Close"],
            ["keys", "Tab goes header, tabs, body, footer · Space or Enter opens a tab · Esc closes the popup"],
            ["changing tab", "closes the Columns chooser and drops the selected row · keeps the filter and the sort"],
          ]}
          tokens={[{ tok: "--tasty-bg-sidebar", use: "tab bar", color: "var(--tasty-bg-sidebar)" }, { tok: "--tasty-accent-primary", use: "underline", color: "var(--tasty-accent-primary)" }, { tok: "--tasty-tab-indicator-width", use: "underline, 2" }, { tok: "--tasty-ports-tab-height", use: "tab, 35" }, { tok: "--tasty-ports-tab-gap", use: "between tabs, 2" }, { tok: "--tasty-ports-window-height", use: "fixed height" }]} />
      </Spec>

      <Spec id="ports-favorites" title="Ports — the Favorites tab"
        when={<>Type a <b>port number</b> and add it, even before its server runs. A favorite saved <b>by number</b> is open when any local address, IPv4 or IPv6, listens on it. A favorite saved <b>with a star</b> in a table keeps its address and is judged on that address alone. Both kinds share one list and the same columns; the address column says which is which. A closed favorite stays. The tab reads the <b>whole system</b>, so a port opened outside Tasty reads open here too.</>}>
        <Views>
          {views([
            ["ports-favorites-empty", "no favorites: the field stays, the list says how to add one", { favorites: [] }],
            ["ports-favorites-mixed", "open, closed, checking and failed, each by number and by address · the last address and label end in an ellipsis", { favorites: FAVS_STATES }],
            ["ports-favorites-scroll", "more favorites than fit: only the list scrolls", { favorites: FAVS_MANY }],
            ["ports-favorites-loading", "while the query runs every row is checking", { scan: "loading" }],
            ["ports-favorites-failed", "the query failed: every row says so, none reads closed", { scan: "failed" }],
            ["ports-add-typing", "a right number: Add is on", { initialDraft: "8000" }],
          ])}
          <View name="ports-narrow-favorites" label="a narrow window: the address and the label shrink together, the port, the state and delete keep their widths" wide>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>{[["Mocha", "mocha"], ["Latte", "latte"]].map(([label, theme]) => <Captioned key={theme} label={label}><NarrowFavorites theme={theme} /></Captioned>)}</div>
          </View>
          <View name="ports-add-invalid" label="letters, 0 and 65536: a red edge, the reason under the field, Add is off, the value stays" wide>
            <div style={wrap}>{["mocha", "latte"].flatMap((theme) => ["80a", "0", "65536"].map((draft) => <Captioned key={theme + draft} label={`${theme} · ${draft}`}><PortsFrame theme={theme} initialDraft={draft} /></Captioned>))}</div>
          </View>
          {views([["ports-add-duplicate", "after Add on a number that is already there: nothing changed, and the line says so", { initialDraft: "3000", initialNote: "duplicate" }]])}
        </Views>
        <Meta
          specs={[
            ["number field", "whole numbers from 1 to 65535 · 160 wide, mono · Enter adds"],
            ["after adding", "the field empties and keeps the focus · the favorite goes to the end of the list, scrolled into view"],
            ["line under the field", "always reserved, so nothing below moves · hint text-muted · wrong value: alertCircle and accent-danger-raised · already there: text-secondary, role status"],
            ["row", "port · address, or the words Any address · label with what runs there now · state · delete"],
            ["state", "open: green dot with a pulse · closed: muted dot · checking: Spinner · failed: red dot · always with its word"],
            ["delete", "trash IconButton sm · immediate, no confirm step, like turning a star off · the focus goes to the next row, or to the field after the last one"],
            ["row height", "28, a table row's"],
            ["narrow window", "the address and the label share what is left, shrink together and end in an ellipsis · the port, the state and delete keep their widths · the list never scrolls sideways"],
          ]}
          tokens={[{ tok: "--tasty-status-dot-success", use: "open", color: "var(--tasty-status-dot-success)" }, { tok: "--tasty-status-dot-idle", use: "closed", color: "var(--tasty-status-dot-idle)" }, { tok: "--tasty-status-dot-danger", use: "failed", color: "var(--tasty-status-dot-danger)" }, { tok: "--tasty-accent-danger-raised", use: "wrong value line", color: "var(--tasty-accent-danger-raised)" }, { tok: "--tasty-port-number-field-width", use: "field, 160" }, { tok: "--tasty-port-favorites-note-height", use: "line, 22" }, { tok: "--tasty-port-favorites-list-row-height", use: "row, 28" }, { tok: "--tasty-port-port-col-width", use: "port, 84" }, { tok: "--tasty-port-addr-col-min-width", use: "address, 140" }, { tok: "--tasty-port-favorites-state-min-width", use: "state, 112" }]} />
        <Do><b>Do</b> keep failed apart from closed. A failed query says nothing about the port, so it never draws the muted dot or the word Closed.</Do>
        <Note>Open questions for the app, not settled here. A favorite with an address whose socket is in another state than LISTEN (CLOSE_WAIT) is drawn closed. A number and an address with the same port are drawn as two favorites. A failed query is drawn without the system's reason.</Note>
      </Spec>

      <Spec id="ports-table-empty-states" title="Ports — a table tab with no table"
        when={<>Three different answers, on both table tabs: nothing is open, the query is still running, the query failed. Each takes the table's place in the middle of the tab. A filter that matches nothing is not one of them: the table stays and its empty row says so.</>}>
        <Views>
          {views([
            ["ports-table-empty", "the query worked and no port is open", { tab: "tasty", scan: "empty" }],
            ["ports-table-empty-all", "the same on All ports", { tab: "all", scan: "empty" }],
            ["ports-table-loading", "the query is running", { tab: "tasty", scan: "loading" }],
            ["ports-table-failed", "the query failed: the error glyph and Retry", { tab: "tasty", scan: "failed" }],
          ])}
        </Views>
        <Meta
          specs={[["component", <span className="ic">CenterState</span>], ["empty", "glyph port"], ["checking", "Spinner"], ["failed", "alertTriangle, a reason line, Retry (Button secondary sm) · Refresh does the same"], ["footer", "a dash while the count is unknown"]]}
          tokens={[{ tok: "--tasty-center-state-glyph-fg", use: "glyph", color: "var(--tasty-center-state-glyph-fg)" }, { tok: "--tasty-center-state-error-fg", use: "error glyph", color: "var(--tasty-center-state-error-fg)" }]} />
      </Spec>

      <Spec id="ports-copy" title="Ports — words"
        when={<>The words of the popup and of its Tools row in the four languages, read from the kit's copy file.</>}>
        <Views>
          <View name="ports-copy" label="port_scanner_copy.js in en, ko, ja and zh-Hans" wide>
            <table style={{ borderCollapse: "collapse" }}>
              <thead><tr><th style={cell}>key</th>{LANGS.map((l) => <th key={l} style={cell}>{l}</th>)}</tr></thead>
              <tbody>{Object.entries(PORT_SCANNER_COPY).map(([k, v]) => (
                <tr key={k}><td style={{ ...cell, fontFamily: "var(--tasty-font-mono)" }}>{k}</td>{LANGS.map((l) => <td key={l} lang={l} style={cell}>{v[l]}</td>)}</tr>
              ))}</tbody>
            </table>
          </View>
        </Views>
      </Spec>
    </>
  );
}
