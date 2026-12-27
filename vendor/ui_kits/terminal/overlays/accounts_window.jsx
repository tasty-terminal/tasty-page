import React from "react";
import { Button, CenterState, Icon, IconButton, ListCtrl } from "../../../components/index.js";
import { Scrim } from "./shared.jsx";
import { accountPageTitle } from "./agent_accounts_copy.js";
import { awt } from "./accounts_window_copy.js";

// Tasty UI kit — the Accounts window (2026-12-27).
// The OS window that shows the account pages plugins provide, opened from the toolbar's Accounts item and the Open
// accounts command, as the Settings and Plugins windows are. One at a time. The host draws the header, the page list and
// the states around a page; the page itself is the plugin's, which paints the whole area and scrolls it on its own
// (agent_accounts.jsx AccountsPage for Claude Code and Codex).
//
// providers: [{ id, title, plugin }] in list order (page title, then plugin id). title is the page title the plugin
// declares, plugin its name. Empty: no list, one empty state over the whole body.
// selectedId: the page shown. onSelect(id): a press on a row, or Up, Down, Home and End in the list, which choose as they
// move and do not wrap. pageState: "ready" draws children · "loading" until the page's first frame · "stopped" when the
// plugin stopped or its page did not open, with Try again (onRetry).
// osClose: the OS title bar has a close button, so the header has none (the Plugins window's rule).
// listFocused: a fixed frame draws the list as it looks with key focus.

export const ACCOUNT_PROVIDERS = [
  { id: "claude", title: accountPageTitle("claude"), plugin: "Claude Code" },
  { id: "codex", title: accountPageTitle("codex"), plugin: "Codex" },
];

// The ring is inside the row: rows abut and the column clips. Its ink is the focus-ring cell of the selected row's ground.
const CSS = `
.tasty-accounts-list[data-list-focused] .tasty-listctrl__row.is-selected, .tasty-accounts-list .tasty-listctrl__row:focus-visible {
  outline: var(--tasty-focus-ring-width) solid var(--tasty-accounts-list-focus-ring); outline-offset: calc(-1 * var(--tasty-focus-ring-width)); }
.tasty-accounts-list .tasty-listctrl__row.is-selected:focus-visible:hover { outline-color: var(--tasty-accounts-list-focus-ring-hover); }
`;

export function AccountsWindow({ providers = [], selectedId = null, onSelect, pageState = "ready", osClose = false, listFocused = false, lang = "en", onRetry, onClose, style, children }) {
  const list = React.useRef(null);
  const rows = () => Array.from(list.current ? list.current.querySelectorAll('[role="option"]') : []);
  const at = Math.max(0, providers.findIndex((p) => p.id === selectedId));
  const shown = providers[at];
  // The list is one Tab stop: the selected row takes Tab, the arrows move inside.
  React.useEffect(() => { rows().forEach((r, i) => { r.tabIndex = i === at ? 0 : -1; }); });
  const onKeyDown = (e) => {
    const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: providers.length - 1 }[e.key];
    if (to === undefined || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (!providers[to]) return;
    if (onSelect) onSelect(providers[to].id);
    rows()[to]?.focus();
  };
  const page = pageState === "loading"
    ? <CenterState variant="loading" title={awt("loading", lang)} />
    : pageState === "stopped"
      ? <CenterState variant="error" title={awt("stopped_title", lang)} sub={shown && awt("stopped_body", lang, shown.plugin)}
          action={<Button variant="secondary" size="sm" onClick={onRetry}>{awt("retry", lang)}</Button>} />
      : children;
  return (
    <Scrim onClose={onClose}>
      <style>{CSS}</style>
      <div data-accounts-window="" lang={lang} role="dialog" aria-label={awt("title", lang)} style={{ boxSizing: "content-box", width: "var(--tasty-accounts-window-width)", height: "var(--tasty-accounts-window-height)", display: "flex", flexDirection: "column",
        background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)", textAlign: "left", ...style }}>
        {/* Tab goes list, page, close: the header's button comes last in the document and is drawn first (order). */}
        <div style={{ order: 1, display: "flex", flex: 1, minHeight: 0 }}>
          {shown ? (
            <>
              <div ref={list} onKeyDown={onKeyDown} className="tasty-scroll" style={{ boxSizing: "content-box", width: "var(--tasty-accounts-list-width)", flex: "none", overflowY: "auto",
                background: "var(--tasty-bg-sidebar)", borderRight: "var(--tasty-border-width) solid var(--tasty-separator)" }}>
                <ListCtrl className="tasty-accounts-list" data-list-focused={listFocused ? "" : undefined} aria-label={awt("title", lang)} chevron={false}
                  items={providers.map((p) => ({ id: p.id, label: p.title }))} selectedId={shown.id} onSelect={onSelect} />
              </div>
              <div data-accounts-page-area="" style={{ flex: 1, minWidth: 0, minHeight: 0, display: "flex", overflow: "hidden", background: "var(--tasty-bg-panel)" }}>{page}</div>
            </>
          ) : <CenterState glyph="user" title={awt("empty_title", lang)} sub={awt("empty_body", lang)} />}
        </div>
        <div style={{ order: 0, boxSizing: "border-box", display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", height: "var(--tasty-accounts-header-height)", flex: "none",
          paddingLeft: "var(--tasty-accounts-header-pad-left)", paddingRight: "var(--tasty-accounts-header-pad-right)",
          borderBottom: "var(--tasty-border-width) solid var(--tasty-separator)", background: "var(--tasty-bg-sidebar)" }}>
          <span data-ink-grade="none" data-ink-why="ornament" style={{ display: "inline-flex", flex: "none", color: "var(--tasty-accounts-header-glyph)", marginRight: "var(--tasty-space-xs)" }}>
            <Icon name="user" size="var(--tasty-icon-size-md)" />
          </span>
          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-bold)", color: "var(--tasty-text-primary)", letterSpacing: "var(--tasty-letter-spacing-ui)" }}>{awt("title", lang)}</span>
          {!osClose && <IconButton aria-label={awt("close", lang)} title={awt("close", lang)} onClick={onClose}><Icon name="close" /></IconButton>}
        </div>
      </div>
    </Scrim>
  );
}
