// Tasty UI kit — the account screens of the Claude Code and Codex plugins (2026-12-10; page form 2026-12-27).
// One page and one popup the plugin declares and paints itself, with the same parts for both plugins:
//   AccountsPage   The plugin's page in the Accounts window (accounts_window.jsx), listed there by accounts.page_title.
//                  It took the place of the Window scope popup it was and of its Tools menu entry and command. The window
//                  gives the header, the close button and the page's size; the page paints everything inside. Lists
//                  System default and the added accounts, marks the default for new runs, adds an account through the
//                  product's official CLI sign-in, signs an expired account in again, and deletes an account.
//   ResumePopup    Surface scope, on the agent surface whose session moves. Resumes that conversation with another
//                  account, the user's explicit run. On a surface attached to a remote server the list is that
//                  server's accounts (the server runs the session and resolves its account), headed by
//                  accounts.resume_remote_list with the host name.
// The screens show a name, an account ID and a state. They show no token, secret or local folder path.
// Copy: agent_accounts_copy.js. Tokens: --tasty-account-* in tokens/components.css.
import React from "react";
import { Button, IconButton, Icon, Input, Tag, Spinner, ListCtrl, Tooltip } from "../../../components/index.js";
import { at } from "./agent_accounts_copy.js";

const SHELL = {
  width: "var(--tasty-account-popup-width)", background: "var(--tasty-bg-panel)",
  border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)",
  overflow: "hidden", boxShadow: "var(--tasty-shadow-modal)", textAlign: "left",
};
const PAD_X = "var(--tasty-account-pad-x)";
const RULE = "var(--tasty-border-width) solid var(--tasty-separator)";
const BODY = { fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)" };
const CAPTION = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" };
const MUTED = { ...CAPTION, color: "var(--tasty-text-muted)", margin: 0 };
const DANGER = { ...CAPTION, color: "var(--tasty-accent-danger-raised)", margin: 0 };
const ID = { fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" };

function Header({ title, lang }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-account-gap)",
      padding: "var(--tasty-account-header-pad-y) var(--tasty-account-pad-x)", borderBottom: RULE }}>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        fontSize: "var(--tasty-font-size-max)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{title}</span>
      <IconButton size="sm" aria-label={at("close", lang)} title={at("close", lang)}><Icon name="close" /></IconButton>
    </div>
  );
}

function Footer({ children }) {
  return (
    <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--tasty-account-gap)",
      padding: "var(--tasty-account-footer-pad-y) var(--tasty-account-pad-x)", borderTop: RULE }}>{children}</div>
  );
}

// A spinner line while an official CLI sign-in runs, with its own Cancel when it sits on a row.
function SigningLine({ lang, cancel }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-account-gap)" }}>
      <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}><Spinner size="var(--tasty-icon-size-sm)" /></span>
      <span style={{ ...BODY, flex: 1, minWidth: 0, color: "var(--tasty-text-secondary)" }}>{at("signing_in", lang)}</span>
      {cancel ? <Button variant="ghost" size="sm">{at("cancel", lang)}</Button> : null}
    </div>
  );
}

// One row. account: { id, name, status?: "expired" | "unreadable", state?: "confirm" | "signing" | "reauth_canceled" | "reauth_failed" }
// The System default row has id "system" and no ID line, no status and no delete. An unreadable row offers delete only.
// blockedTip: draw the default row's delete reason open, as a pointer resting on it shows it.
function AccountRow({ account, isDefault, lang, blockedTip = false }) {
  const system = account.id === "system";
  const name = system ? at("system_default", lang) : account.name;
  return (
    <div data-account-row={account.id} style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-account-gap)",
      padding: "var(--tasty-account-row-pad-y) var(--tasty-account-pad-x)", borderBottom: RULE }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-account-gap)", minWidth: 0 }}>
        <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <span style={{ ...BODY, color: "var(--tasty-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
          {system
            ? <span style={{ ...CAPTION, color: "var(--tasty-text-muted)" }}>{at("system_default_desc", lang)}</span>
            : <span style={ID}>{account.id}</span>}
        </div>
        {account.status === "expired" ? <Tag variant="warning">{at("status_expired", lang)}</Tag> : null}
        {account.status === "unreadable" ? <Tag variant="danger">{at("status_unreadable", lang)}</Tag> : null}
        {account.status === "expired" && account.state !== "signing" ? <Button variant="secondary" size="sm">{at("sign_in_again", lang)}</Button> : null}
        {isDefault ? <Tag variant="accent">{at("default_tag", lang)}</Tag>
          : account.status === "unreadable" ? null : <Button variant="ghost" size="sm">{at("make_default", lang)}</Button>}
        {system ? null : isDefault ? (
          // A disabled IconButton takes no pointer, so the reason sits on a wrapper the pointer reaches.
          <Tooltip open={blockedTip} placement="top" align="end" content={at("delete_default_blocked", lang)}>
            <span data-delete-blocked style={{ display: "inline-flex" }}>
              <IconButton size="sm" disabled aria-label={at("delete", lang)}><Icon name="trash" /></IconButton>
            </span>
          </Tooltip>
        ) : (
          <IconButton size="sm" aria-label={at("delete", lang)} title={at("delete", lang)}><Icon name="trash" /></IconButton>
        )}
      </div>
      {account.state === "confirm" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-account-gap)" }}>
          <p style={{ ...BODY, margin: 0, color: "var(--tasty-text-secondary)" }}>{at("delete_confirm", lang, account.name)}</p>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--tasty-account-gap)" }}>
            <Button variant="ghost" size="sm">{at("cancel", lang)}</Button>
            <Button variant="danger" size="sm">{at("delete_confirm_button", lang)}</Button>
          </div>
        </div>
      ) : null}
      {account.state === "signing" ? <SigningLine lang={lang} cancel /> : null}
      {account.state === "reauth_canceled" ? <p style={MUTED}>{at("reauth_canceled", lang)}</p> : null}
      {account.state === "reauth_failed" ? <p style={DANGER}>{at("reauth_failed", lang)}</p> : null}
    </div>
  );
}

// The add form. add: { phase: "form" | "signing" | "canceled" | "failed", name?, error?: "empty", focused? }
function AddArea({ add, lang }) {
  if (add.phase === "canceled") return <div style={{ padding: "0 var(--tasty-account-pad-x) var(--tasty-account-row-pad-y)" }}><p style={MUTED}>{at("sign_in_canceled", lang)}</p></div>;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-account-gap)", padding: "var(--tasty-account-row-pad-y) var(--tasty-account-pad-x)", borderTop: RULE }}>
      <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-account-gap)" }}>
        <span style={{ ...BODY, flex: "none", color: "var(--tasty-text-secondary)" }}>{at("name_label", lang)}</span>
        <Input block value={add.name || ""} readOnly={add.phase !== "form"} invalid={!!add.error} focused={!!add.focused} onChange={() => {}} />
      </div>
      {add.error ? <p style={DANGER}>{at("name_empty", lang)}</p> : null}
      {add.phase === "signing" ? <SigningLine lang={lang} /> : null}
      {add.phase === "failed" ? <p style={DANGER}>{at("sign_in_failed", lang)}</p> : null}
    </div>
  );
}

// The page fills the area the Accounts window gives it. The rows take what they need and scroll once they would push the
// note, the add form and the footer off the page; the footer stays at the page's bottom.
export function AccountsPage({ product = "claude", lang = "en", accounts = [], defaultId = "system", add = null, blockedTip = false }) {
  const rows = [{ id: "system" }, ...accounts];
  const phase = add ? add.phase : null;
  return (
    <div lang={lang} data-accounts-page={product} style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", minWidth: 0, minHeight: 0, background: "var(--tasty-bg-panel)", textAlign: "left" }}>
      <div className="tasty-scroll" style={{ flex: "0 1 auto", minHeight: 0, overflowY: "auto" }}>
        {rows.map((a) => <AccountRow key={a.id} account={a} isDefault={a.id === defaultId} lang={lang} blockedTip={blockedTip} />)}
      </div>
      <div style={{ flex: "none", padding: "var(--tasty-account-row-pad-y) var(--tasty-account-pad-x)" }}>
        <p style={MUTED}>{at(accounts.length ? "default_note" : "empty_note", lang)}</p>
      </div>
      {add ? <div style={{ flex: "none" }}><AddArea add={add} lang={lang} /></div> : null}
      <div style={{ flex: "none", marginTop: "auto" }}>
        <Footer>
          {phase === "form" ? <><Button variant="ghost">{at("cancel", lang)}</Button><Button variant="primary">{at("sign_in", lang)}</Button></> : null}
          {phase === "signing" ? <Button variant="ghost">{at("cancel", lang)}</Button> : null}
          {phase === "failed" ? <><Button variant="ghost">{at("cancel", lang)}</Button><Button variant="primary">{at("try_again", lang)}</Button></> : null}
          {!phase || phase === "canceled" ? <Button variant="secondary" leadingIcon={<Icon name="plus" />}>{at("add", lang)}</Button> : null}
        </Footer>
      </div>
    </div>
  );
}

// current: { id, name } the session's account now ("system" for System default). options: the other accounts, System
// default included when it is not the current one. selectedId: the picked row. Empty options: resume_none, Resume disabled.
// remoteHost: set on a surface attached to a remote server; current and options are then that server's accounts.
export function ResumePopup({ product = "claude", lang = "en", current, options = [], selectedId = null, remoteHost = null }) {
  const label = (a) => (a.id === "system" ? at("system_default", lang) : a.name);
  const items = options.map((a) => ({
    id: a.id, label: label(a),
    description: a.id === "system" ? (remoteHost ? at("system_default_remote_desc", lang, remoteHost) : at("system_default_desc", lang)) : <span style={{ fontFamily: "var(--tasty-font-mono)" }}>{a.id}</span>,
    trailing: a.status === "expired" ? <Tag variant="warning">{at("status_expired", lang)}</Tag>
      : a.status === "unreadable" ? <Tag variant="danger">{at("status_unreadable", lang)}</Tag> : null,
  }));
  return (
    <div lang={lang} data-resume-popup={product} style={SHELL}>
      <Header title={at("resume_title", lang)} lang={lang} />
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-account-gap)", padding: "var(--tasty-account-row-pad-y) var(--tasty-account-pad-x)" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "var(--tasty-account-gap)", minWidth: 0 }}>
          <span style={{ ...CAPTION, flex: "none", color: "var(--tasty-text-muted)" }}>{at("resume_current", lang)}</span>
          <span style={{ ...BODY, color: "var(--tasty-text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label(current)}</span>
          {current.id !== "system" ? <span style={ID}>{current.id}</span> : null}
        </div>
      </div>
      {remoteHost ? (
        <div data-resume-remote={remoteHost} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-account-gap)", minWidth: 0,
          padding: "var(--tasty-account-row-pad-y) var(--tasty-account-pad-x)", borderTop: RULE }}>
          <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-text-muted)" }}><Icon name="remote" size="var(--tasty-icon-size-sm)" /></span>
          <span style={{ ...CAPTION, color: "var(--tasty-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{at("resume_remote_list", lang, remoteHost)}</span>
        </div>
      ) : null}
      <div style={{ borderTop: RULE, borderBottom: RULE }}>
        {items.length
          ? <ListCtrl items={items} selectedId={selectedId} chevron={false} />
          : <div style={{ padding: "var(--tasty-account-row-pad-y) var(--tasty-account-pad-x)" }}><p style={MUTED}>{at("resume_none", lang)}</p></div>}
      </div>
      <div style={{ padding: "var(--tasty-account-row-pad-y) var(--tasty-account-pad-x)" }}>
        <p style={MUTED}>{at("resume_note", lang)}</p>
      </div>
      <Footer>
        <Button variant="ghost">{at("cancel", lang)}</Button>
        <Button variant="primary" disabled={!items.length || selectedId === null}>{at("resume_button", lang)}</Button>
      </Footer>
    </div>
  );
}
