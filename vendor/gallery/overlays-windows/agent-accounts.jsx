// Tasty Gallery — Overlays · Windows › Claude Code and Codex accounts (2026-12-10).
// Kit: ui_kits/terminal/overlays/agent_accounts.jsx. Copy: agent_accounts_copy.js. Tokens: --tasty-account-*.
import React from "react";
import { NotificationItem } from "../../components/index.js";
import { Section, Spec, Meta, Note, Do, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { AccountsPage, ResumePopup } from "../../ui_kits/terminal/overlays/agent_accounts.jsx";
import { ACCOUNT_LANGS, at, runFailedBody } from "../../ui_kits/terminal/overlays/agent_accounts_copy.js";

// sample accounts: names are what the user typed when adding, IDs stand for the plugin's stable account IDs
const WORK = { id: "a_7KQ2", name: "work" };
const PERSONAL = { id: "a_3MZ8", name: "personal" };
const CI = { id: "a_9TD4", name: "ci-bot" };
const OTHER_LANGS = ACCOUNT_LANGS.filter((l) => l !== "en");

const Cap = ({ children }) => (
  <div className="g-cap" style={{ fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)" }}>{children}</div>
);
const Frame = ({ label, children }) => (
  <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 }}><Cap>{label}</Cap>{children}</div>
);
const Row = ({ children }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
);

// The page in the area the Accounts window gives it at its default size: what the list, its rule and the header leave.
const PAGE_AREA = {
  width: "calc(var(--tasty-accounts-window-width) - var(--tasty-accounts-list-width) - var(--tasty-border-width))",
  height: "calc(var(--tasty-accounts-window-height) - var(--tasty-accounts-header-height))",
  maxWidth: "100%", background: "var(--tasty-bg-panel)",
};
const Page = (props) => <div style={PAGE_AREA}><AccountsPage {...props} /></div>;

function PageSpec() {
  return (
    // The id keeps the specimen's former name: ids are stable (gallery/README.md, "One specimen").
    <Spec id="agent-accounts-popup" title="Accounts page"
      when={<>The Claude Code plugin and the Codex plugin each give the <b>Accounts window</b> one page and paint it themselves, with the same parts and the same words. The window's list names the page after the product (<b>Claude Code</b>, <b>Codex</b>). The window has the header and the close button, so the page has neither, and it fills the area the window gives it. It was a popup with its own Tools menu entry and command; those are gone. The first row is always <b>System default</b>: runs use the sign-in already on this computer, which is what every run uses while no account is added. Each added account is one row: the name typed when it was added, its account ID in mono, and its state. One row carries the <b>Default</b> tag: new runs use it. Choosing another default changes new runs only; a session already running keeps the account it started with, and its restart and restore keep it too. <b>Add account</b> opens a name field under the list, and <b>Sign in</b> starts the product's official CLI sign-in for that name. While it runs the page waits with Cancel; canceling or failing adds nothing. An expired account signs in again on its row. Delete asks on the row first; the default account cannot be deleted until another row is the default, so the default never points at nothing. Nothing here shows a token, a secret or a local folder path.</>}>
      <Views>
        <View name="accounts-system-default-only" label="No account added — System default is the default" wide>
          <Row><Page /></Row>
        </View>
        <View name="accounts-list" label="Accounts and the default — personal is the default, its delete is disabled" wide>
          <Row><Page accounts={[WORK, PERSONAL]} defaultId={PERSONAL.id} /></Row>
        </View>
        <View name="accounts-add-form" label="Add — the name field, then Sign in with no name" wide>
          <Row>
            <Frame label="name typed, focused"><Page accounts={[WORK]} defaultId="system" add={{ phase: "form", name: "review", focused: true }} /></Frame>
            <Frame label="Sign in with no name"><Page accounts={[WORK]} defaultId="system" add={{ phase: "form", name: "", error: "empty", focused: true }} /></Frame>
          </Row>
        </View>
        <View name="accounts-add-signing-in" label="Add — the official CLI sign-in is running" wide>
          <Row><Page accounts={[WORK]} defaultId="system" add={{ phase: "signing", name: "review" }} /></Row>
        </View>
        <View name="accounts-add-canceled" label="Add — canceled, nothing added" wide>
          <Row><Page accounts={[WORK]} defaultId="system" add={{ phase: "canceled" }} /></Row>
        </View>
        <View name="accounts-add-failed" label="Add — the sign-in failed, nothing added" wide>
          <Row><Page accounts={[WORK]} defaultId="system" add={{ phase: "failed", name: "review" }} /></Row>
        </View>
        <View name="accounts-delete-blocked" label="Delete on the default row — disabled, the reason in a tooltip on the pointer" wide>
          <Row><Page accounts={[WORK, PERSONAL]} defaultId={PERSONAL.id} blockedTip /></Row>
        </View>
        <View name="accounts-delete-confirm" label="Delete — the row asks first" wide>
          <Row><Page accounts={[{ ...WORK, state: "confirm" }, PERSONAL]} defaultId={PERSONAL.id} /></Row>
        </View>
        <View name="accounts-row-problems" label="Expired and unreadable accounts, and signing an expired account in again" wide>
          <ThemePair render={() => (
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
              <Frame label="expired · unreadable"><Page accounts={[{ ...WORK, status: "expired" }, { ...CI, status: "unreadable" }, PERSONAL]} defaultId={PERSONAL.id} /></Frame>
              <Frame label="Sign in again running · then canceled · then failed (Sign in again is back after both)"><Page accounts={[{ ...WORK, status: "expired", state: "signing" }, { ...CI, status: "expired", state: "reauth_canceled" }, { ...PERSONAL, status: "expired", state: "reauth_failed" }]} defaultId={PERSONAL.id} /></Frame>
            </div>
          )} />
        </View>
        <View name="accounts-codex" label="The Codex plugin — the same page, named Codex in the window's list" wide>
          <Row><Page product="codex" accounts={[WORK, PERSONAL]} defaultId={WORK.id} /></Row>
        </View>
        <View name="accounts-languages" label="ko, ja, zh-Hans — expired row and the delete question" wide>
          <Row>{OTHER_LANGS.map((lang) => (
            <Frame key={lang} label={lang}><Page lang={lang} accounts={[{ ...WORK, status: "expired" }, { ...CI, state: "confirm" }, PERSONAL]} defaultId={PERSONAL.id} /></Frame>
          ))}</Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["page", "declared by each plugin for the Accounts window · fills the page area, bg-panel · no border, radius, shadow, scrim, header or close button of its own"],
          ["opened by", "the Accounts window's list, named accounts.page_title (Claude Code, Codex: product names, the same in every language) · no Tools menu entry and no command of its own"],
          ["layout", "rows, note, add form from the top, the footer at the page's bottom · when they don't fit, the rows scroll and the note, the form and the footer stay"],
          ["row", "name (body, text-primary, ellipsis) over the account ID (mono caption, muted) · System default: its name over accounts.system_default_desc, no ID, no delete · then state Tag, Sign in again, Default Tag or Make default, delete · 1px rule under each row"],
          ["default", "exactly one row · Tag accent accounts.default_tag · every other row: Button ghost sm accounts.make_default, except an unreadable row, which has none · the choice applies to new runs only"],
          ["delete", "IconButton sm trash, accounts.delete as its name and tooltip · disabled on the default row: a disabled IconButton takes no pointer, so a wrapper around it carries the shared Tooltip accounts.delete_default_blocked, shown when the pointer rests on it (view accounts-delete-blocked draws it open) · pressing it opens the question on the row: accounts.delete_confirm with the name, Cancel (ghost sm) and Delete (danger sm)"],
          ["states", "expired: Tag warning accounts.status_expired and Button secondary sm accounts.sign_in_again · unreadable (its stored data is missing or not where it was): Tag danger accounts.status_unreadable, delete only, no Make default · neither changes which row is the default"],
          ["note", "under the list, caption muted: accounts.default_note, or accounts.empty_note while only System default is listed"],
          ["add", "Add account (secondary, plus) in the footer opens the form under the list: accounts.name_label and an Input, footer Cancel and Sign in (primary) · Sign in with no name: accounts.name_empty under the field in danger ink, the field invalid · names need not be unique: accounts are told apart by their ID"],
          ["signing in", "spinner and accounts.signing_in · the name field is read-only · footer Cancel only · the same line sits on a row during Sign in again, with its own Cancel"],
          ["after", "canceled: accounts.sign_in_canceled (muted) and Add account again · failed: accounts.sign_in_failed (danger) with Cancel and Try again · on a row: accounts.reauth_canceled or accounts.reauth_failed, the account unchanged, Sign in again shown again (hidden only while that sign-in runs) · a successful sign-in adds the row (or clears the expired state) and closes the form"],
          ["never shown", "a token, a secret, a credential file or a local folder path, in any state"],
        ]}
        tokens={[
          { tok: "--tasty-accounts-window-width", use: "the page's width: less the list and its rule" },
          { tok: "--tasty-accounts-window-height", use: "the page's height: less the header" },
          { tok: "--tasty-account-pad-x", use: "rows, form, footer" },
          { tok: "--tasty-account-row-pad-y", use: "row, note, form" },
          { tok: "--tasty-account-footer-pad-y", use: "footer" },
          { tok: "--tasty-account-gap", use: "between parts" },
          { tok: "--tasty-accent-danger-raised", use: "name errors, failed lines", color: "var(--tasty-accent-danger-raised)" },
        ]} />
      <Note>The Claude Code and Codex plugins differ in how an account signs in and where its sign-in lives, and in nothing on this screen. The two read the same keys from their own lang files, <code>[claude]</code> and <code>[codex]</code>, and only <code>accounts.page_title</code> has a different value.</Note>
      <Dont><b>Don't</b> show the sign-in's own output, a token or the account's folder to explain a state. The state Tag and the row's name say which account it is.</Dont>
    </Spec>
  );
}

const SOURCE = "api-server › claude";
function Notice({ cause, arg, lang = "en" }) {
  return (
    <div lang={lang} style={{ width: "var(--tasty-notifications-popup-width)", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
      <NotificationItem level="error" unread title={at("run_failed_title", lang)} body={runFailedBody(cause, lang, arg)} source={SOURCE} time="now" expanded />
    </div>
  );
}

function RunFailedSpec() {
  return (
    <Spec id="agent-accounts-run-failed" title="A run not started because of its account"
      when={<>A start, restart, restore or resume that names an account the plugin cannot use is not started, and no other account takes its place. The plugin says so in one error notification with the reason and the account: the sign-in expired, the account can't be read, the account no longer exists (it was deleted, so its ID stands in for the name), or the remote server the run goes to has no account by that name. Each cause is followed by what the user can do: sign in again, delete and add the account again (after making another account or System default the default, if it is the default), resume with another account or add one, or add the account on that server. A new run that names no account uses the default account at that time, which is System default when System default is the default. An old restore command with no account ID runs with System default. A restore or run whose account ID cannot be resolved fails with this notification, with no other account in its place. The CLI caller gets the same sentences as its error.</>}>
      <Views>
        <View name="accounts-run-failed" label="Every cause, en" wide>
          <Row>
            <Frame label="expired"><Notice cause="expired" arg={WORK.name} /></Frame>
            <Frame label="unreadable"><Notice cause="unreadable" arg={CI.name} /></Frame>
            <Frame label="no longer exists — the account ID"><Notice cause="missing" arg={WORK.id} /></Frame>
            <Frame label="remote server has no such account"><Notice cause="remote" arg={PERSONAL.name} /></Frame>
          </Row>
        </View>
        <View name="accounts-run-failed-languages" label="ko, ja, zh-Hans — expired and remote" wide>
          <Row>{OTHER_LANGS.flatMap((lang) => [
            <Frame key={lang + "e"} label={lang + " · expired"}><Notice lang={lang} cause="expired" arg={WORK.name} /></Frame>,
            <Frame key={lang + "r"} label={lang + " · remote"}><Notice lang={lang} cause="remote" arg={PERSONAL.name} /></Frame>,
          ])}</Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["item", "NotificationItem level error · title accounts.run_failed_title · source: the surface the run was for"],
          ["body", "accounts.run_failed_expired, run_failed_unreadable, run_failed_missing or run_failed_remote (each the cause, then the step the user can take), then one space and accounts.run_failed_no_switch"],
          ["{}", "the account name · the account ID for run_failed_missing · for run_failed_remote, the name or ID the run asked the server for"],
          ["CLI", "the same three sentences as the command's error: the cause, the step the user can take, and accounts.run_failed_no_switch"],
          ["not used", "a toast of its own, a prompt to pick another account, or any fallback run"],
        ]}
        tokens={[{ tok: "--tasty-notifications-popup-width", use: "frame width here" }]} />
      <Do><b>Do</b> name the account in every failure, so the user knows which one to sign in again or add. The Accounts page shows the same account with its state Tag.</Do>
    </Spec>
  );
}

function ResumeSpec() {
  return (
    <Spec id="agent-accounts-resume" title="Resume with another account"
      when={<>The one way to move a conversation to another account: the user runs <b>Resume with another account</b> on the agent surface, and the plugin opens this popup in that surface. It names the account the session uses now and lists the others, System default included when it is not the current one. Resume restarts that conversation in the same surface with the chosen account. The default account and every other session stay as they are. An account with a state Tag can be chosen; its run then fails as any run would, without falling back to another account. On a surface attached to a remote server the session runs on that server, so the current account and the list are the server's accounts, and the line above the list names the host; this computer's accounts are not offered there. If the chosen account is gone from the server by the time Resume runs, the run is refused with the remote server notification.</>}>
      <Views>
        <View name="accounts-resume" label="From work — personal chosen" wide>
          <Row><ResumePopup current={WORK} options={[{ id: "system" }, PERSONAL, { ...CI, status: "expired" }]} selectedId={PERSONAL.id} /></Row>
        </View>
        <View name="accounts-resume-from-system" label="From System default — nothing chosen yet, Resume disabled" wide>
          <Row><ResumePopup current={{ id: "system" }} options={[WORK, PERSONAL]} /></Row>
        </View>
        <View name="accounts-resume-remote" label="On a surface attached to build-01 — the remote server's accounts" wide>
          <Row><ResumePopup remoteHost="build-01" current={{ id: "a_5RW1", name: "server-main" }} options={[{ id: "system" }, { id: "a_8HC6", name: "server-ci" }]} selectedId="a_8HC6" /></Row>
        </View>
        <View name="accounts-resume-none" label="No other account — Resume disabled" wide>
          <Row><ResumePopup current={{ id: "system" }} options={[]} /></Row>
        </View>
        <View name="accounts-resume-languages" label="ko, ja, zh-Hans" wide>
          <Row>{OTHER_LANGS.map((lang) => (
            <Frame key={lang} label={lang}><ResumePopup lang={lang} current={WORK} options={[{ id: "system" }, PERSONAL]} selectedId={PERSONAL.id} /></Frame>
          ))}{OTHER_LANGS.map((lang) => (
            <Frame key={lang + "r"} label={lang + " · remote"}><ResumePopup lang={lang} remoteHost="build-01" current={{ id: "a_5RW1", name: "server-main" }} options={[{ id: "system" }]} selectedId="system" /></Frame>
          ))}</Row>
        </View>
      </Views>
      <Meta
        specs={[
          ["popup", "declared by each plugin · Surface scope, on the agent surface whose session moves · centered in it · width account-popup-width"],
          ["opened by", "the plugin's command accounts.resume_title on that surface"],
          ["current", "accounts.resume_current (caption muted), then the account's name and its ID in mono · System default has no ID"],
          ["list", "ListCtrl without chevrons: the other accounts, System default first when it is not the current one · name over the ID, or System default over accounts.system_default_desc · state Tag trailing · one row selected"],
          ["remote", "on a surface attached to a remote server: current and list are the server's accounts, System default being the server's own sign-in, its second line accounts.system_default_remote_desc with the host name · a line above the list, remote glyph and accounts.resume_remote_list with the host name, caption text-secondary, ellipsis · an account gone from the server when Resume runs: run_failed_remote"],
          ["empty", "accounts.resume_none in place of the list"],
          ["note", "accounts.resume_note, caption muted"],
          ["footer", "Cancel (ghost) · Resume (primary) accounts.resume_button, disabled until a row is chosen and when the list is empty"],
        ]}
        tokens={[{ tok: "--tasty-account-popup-width", use: "popup width" }, { tok: "--tasty-account-pad-x", use: "insets" }, { tok: "--tasty-account-gap", use: "between parts" }]} />
      <Dont><b>Don't</b> offer this from the Accounts page or from Make default. Changing the default never moves a running session; only this popup does, one surface at a time.</Dont>
    </Spec>
  );
}

export function AgentAccountsSection() {
  return (
    <Section id="agentaccounts" title="Claude Code and Codex accounts">
      <PageSpec />
      <RunFailedSpec />
      <ResumeSpec />
    </Section>
  );
}
