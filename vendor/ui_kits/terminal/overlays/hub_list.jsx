// Tasty UI kit — the frame of a list on Tasty Hub (2026-12-28), taken out of hub_themes.jsx so themes and plugins share it.
// Skills use it too (2027-01-01, hub_skills.jsx).
//   HubArea     heading, then closed · loading · list · noMatch · empty · failed. Nothing is fetched while it is closed.
//   HubRow      one item: lead, name line, summary, meta line, the buttons' place, and what opens under the row.
//               wrap: in a column too narrow for the text and the buttons side by side, the buttons go under the text
//   HubProgress the spinner and word that take the buttons' place
//   useHubSearch  the simulated search and paging behind a live specimen. keep(item): a filter the host sets beside the
//               search (a language). reload(page): the search that was asked last, again
// Callers bring the copy: copy(name) returns find, intro, search_placeholder, loading, no_match_title, no_match_hint,
// empty_title, load_failed, try_again, previous_page and next_page. No tokens of its own.
import React from "react";
import { Button, CenterState, Icon, IconButton, Input, Spinner } from "../../../components/index.js";

export const RULE = "var(--tasty-border-width) solid var(--tasty-separator)";
export const CAPTION = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" };
export const MUTED = { ...CAPTION, color: "var(--tasty-text-muted)", margin: 0 };
export const ONE_LINE = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };
export const SECTION_HEADING = { fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", textTransform: "uppercase", letterSpacing: "var(--tasty-letter-spacing-caps)", color: "var(--tasty-text-muted)" };

// ── One item ───────────────────────────────────────────────────────────────
// lead: a mark before the text, or none · tags: Tags after the name · meta: the parts of the third line ·
// actions: the buttons, or HubProgress · below: a failure line, a warning or a confirm, at the row's full width
// wrap: the text keeps measure-sm beside the buttons. In a column with less room the buttons take a line of their own
// under the text, from the left, and the text has the row's width. Off, the buttons never leave the text's side.
export function HubRow({ lead, name, tags, summary, meta, actions, below, wrap = false, ...rest }) {
  return (
    <div {...rest} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", padding: "var(--tasty-space-sm) 0", borderBottom: RULE }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-md)", ...(wrap ? { flexWrap: "wrap", rowGap: "var(--tasty-space-sm)" } : null) }}>
        {lead}
        <div style={{ flex: wrap ? "1 1 var(--tasty-measure-sm)" : 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-label-detail-gap)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", minWidth: 0 }}>
            <span title={name} style={{ ...ONE_LINE, fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{name}</span>
            {tags}
          </div>
          <span title={summary} style={{ ...MUTED, ...ONE_LINE }}>{summary}</span>
          <div style={{ ...MUTED, display: "flex", minWidth: 0 }}>{meta}</div>
        </div>
        <div style={{ flex: "none", display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)" }}>{actions}</div>
      </div>
      {below}
    </div>
  );
}
export const HubDot = () => <span style={{ flex: "none", whiteSpace: "pre" }}> · </span>;
export function HubProgress({ children }) {
  return (
    <span role="status" style={{ ...MUTED, display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", minHeight: "var(--tasty-button-height-sm)" }}>
      <Spinner size="var(--tasty-icon-size-sm)" label={children} />{children}</span>
  );
}

// ── The area ───────────────────────────────────────────────────────────────
// The search field and the page control share the line above the results, so neither moves while the list under them
// turns into a spinner, a message or a shorter page. The page control is drawn when there is more than one page.
// heading: the host's heading element · intro: the closed text, already in the host's look · failedNote: a line under
// the not loaded message
export function HubArea({ lang = "en", copy, heading, intro, emptyGlyph, view = "closed", query = "", page = 1, pages = 1, reason = "",
  failedNote = null, focusSearch = false, onOpen, onQuery, onSearch, onPage, onRetry, children }) {
  const col = { display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 };
  if (view === "closed")
    return (
      <div lang={lang} style={col}>
        {/* The button is on the heading line so it is in view when the wizard's step opens, before any scroll. */}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-md)" }}>
          <div style={{ flex: 1, minWidth: 0 }}>{heading}</div>
          <span style={{ flex: "none", display: "inline-flex" }}><Button data-hub-find="" variant="secondary" size="sm" leadingIcon={<Icon name="search" size="var(--tasty-icon-size-xs)" />} onClick={onOpen}>{copy("find")}</Button></span>
        </div>
        {intro}
      </div>
    );
  return (
    <div lang={lang} style={col}>
      {heading}
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>
        <Input data-hub-search="" block autoFocus={focusSearch} icon={<Icon name="search" size="var(--tasty-icon-size-sm)" />} placeholder={copy("search_placeholder")} aria-label={copy("find")}
          value={query} onChange={(e) => onQuery && onQuery(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && onSearch) { e.preventDefault(); onSearch(); } }} />
        {pages > 1 && (
          <div style={{ flex: "none", display: "flex", alignItems: "center", gap: "var(--tasty-space-xs)" }}>
            <IconButton aria-label={copy("previous_page")} title={copy("previous_page")} disabled={page <= 1} onClick={() => onPage && onPage(page - 1)}><Icon name="chevronLeft" /></IconButton>
            <span style={{ ...MUTED, fontFamily: "var(--tasty-font-mono)", whiteSpace: "nowrap" }}>{page} / {pages}</span>
            <IconButton aria-label={copy("next_page")} title={copy("next_page")} disabled={page >= pages} onClick={() => onPage && onPage(page + 1)}><Icon name="chevronRight" /></IconButton>
          </div>
        )}
      </div>
      {view === "loading" && <CenterState natural variant="loading" title={copy("loading")} />}
      {view === "noMatch" && <CenterState natural glyph="search" title={copy("no_match_title")} sub={copy("no_match_hint")} />}
      {view === "empty" && <CenterState natural glyph={emptyGlyph} title={copy("empty_title")} />}
      {view === "failed" && <CenterState natural variant="error" title={copy("load_failed")} sub={reason} action={<Button variant="secondary" size="sm" onClick={onRetry}>{copy("try_again")}</Button>} />}
      {view === "failed" && failedNote}
      {view === "list" && <div style={{ borderTop: RULE }}>{children}</div>}
    </div>
  );
}

// ── The simulated list ─────────────────────────────────────────────────────
// all: the sample items · words(item): the text a search looks in · keep(item): which items the host's own filter lets
// through, every item without it. Returns HubArea's props, the page's items (found) and reload(page), which asks for the
// last search again, on the page it stands on or on the one given: a host calls it for Try again and after its filter changed.
const PAGE_ROWS = 10;
export const HUB_WAIT_MS = 700;
export function useHubSearch(all, words, keep = null) {
  const [view, setView] = React.useState("closed");
  const [query, setQuery] = React.useState("");
  const [asked, setAsked] = React.useState("");
  const [page, setPage] = React.useState(1);
  const timer = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const load = (q, p) => {
    setAsked(q); setPage(p); setView("loading");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setView("list"), HUB_WAIT_MS);
  };
  const found = (keep ? all.filter(keep) : all).filter((t) => words(t).toLowerCase().includes(asked.trim().toLowerCase()));
  const area = { view: view === "list" && !found.length ? "noMatch" : view, query, page, pages: Math.ceil(found.length / PAGE_ROWS), focusSearch: true,
    onOpen: () => load("", 1), onQuery: setQuery, onSearch: () => load(query, 1), onPage: (p) => load(asked, p) };
  return { area, found: found.slice((page - 1) * PAGE_ROWS, page * PAGE_ROWS), reload: (p = page) => load(asked, p) };
}
