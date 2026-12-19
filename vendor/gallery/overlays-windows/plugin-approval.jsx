// Tasty Gallery — Overlays · Windows › Plugins window: install approval (2026-12-10).
// Three Needs attention reasons for a plugin that is not started (no install approval, files changed, approval
// unreadable), the two recovery actions (reinstall, approve the current files), both through OS authentication,
// and the OS authentication on Uninstall. Shared OS authentication part: ui_kits/terminal/overlays/plugin_auth.jsx.
// Copy: plugin_approval_copy.js ([plugins]) and plugin_auth_copy.js ([plugin_auth]).
import React from "react";
import { Button, Icon, Tag } from "../../components/index.js";
import { Spec, Meta, Note, Dont, Views, View } from "../parts/specimen.jsx";
import { ThemePair } from "../parts/theme-frame.jsx";
import { ReservedAvatar, ATTN_REASONS } from "./plugin-trust.jsx";
import { AuthStatus, StatusLine, NeedsConfirm } from "../../ui_kits/terminal/overlays/plugin_auth.jsx";
import { pv, pvf } from "../../ui_kits/terminal/overlays/plugin_approval_copy.js";
import { pa } from "../../ui_kits/terminal/overlays/plugin_auth_copy.js";
import { st } from "../../ui_kits/terminal/overlays/setup_wizard_copy.js";

const LANGS = ["en", "ko", "ja", "zh-Hans"];
// Existing app keys shown unchanged, letter for letter from the app's lang files. Not new keys.
const EXISTING = {
  "button.cancel": { en: "Cancel", ko: "취소", ja: "キャンセル", "zh-Hans": "取消" },
  "plugins.uninstall": { en: "Uninstall", ko: "제거", ja: "削除", "zh-Hans": "卸载" },
  "plugins.uninstall_confirm_title": { en: "Uninstall {}?", ko: "{} 플러그인을 제거할까요?", ja: "{} を削除しますか？", "zh-Hans": "卸载 {}？" },
  "plugins.uninstall_note": { en: "Its files are removed. Settings stay until you delete them.", ko: "플러그인 파일이 삭제됩니다. 설정은 직접 지울 때까지 남습니다.", ja: "ファイルは削除されます。設定は自分で消すまで残ります。", "zh-Hans": "将删除插件文件。设置会保留，直到手动删除。" },
};
const ex = (key, lang, arg) => { const v = EXISTING[key][lang] ?? EXISTING[key].en; return arg === undefined ? v : v.replace("{}", arg); };
const RULE = "var(--tasty-border-width) solid var(--tasty-separator)";
const CAPTION = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" };
const dot = (bg) => <span style={{ flex: "none", width: "var(--tasty-status-dot-size)", height: "var(--tasty-status-dot-size)", borderRadius: "50%", background: bg }} />;
const Cap = ({ children }) => <div className="g-cap" style={{ ...CAPTION, color: "var(--tasty-text-muted)" }}>{children}</div>;
const Frame = ({ label, children }) => <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", minWidth: 0 }}><Cap>{label}</Cap>{children}</div>;
const Row = ({ children }) => (
  <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--tasty-space-lg)", alignItems: "flex-start", padding: "var(--tasty-space-lg)", background: "var(--tasty-bg-app)", borderRadius: "var(--tasty-radius)" }}>{children}</div>
);

// The three reasons, all danger: the plugin is installed but not started.
// source: where Reinstall takes the plugin from, the place it came in through —
//   bundled      an official plugin in the full package: the copy inside Tasty, button Reinstall
//   marketplace  an official plugin not in the package, or a certified plugin installed from the marketplace:
//                downloaded again through the marketplace, button Reinstall (nothing to pick)
//   elsewhere    added from a folder or package, or an uncertified plugin from outside the marketplace: the person
//                picks the original package, button Reinstall…
export const APPROVAL_REASONS = [
  { key: "no-approval", label: "attn_no_approval_label", blurb: "attn_no_approval_blurb", name: "logwatch", id: "dev.aurelia.logwatch", v: "0.3.1", source: "elsewhere" },
  { key: "files-changed", label: "attn_files_changed_label", blurb: "attn_files_changed_blurb", name: "Claude Code", id: "com.tasty.claude", v: "0.15.0", source: "bundled" },
  { key: "record-damaged", label: "attn_record_damaged_label", blurb: "attn_record_damaged_blurb", name: "Kube contexts", id: "dev.kubeline.contexts", v: "1.4.2", source: "marketplace" },
];
const SOURCE_LABEL = { bundled: "bundled: Reinstall from the copy inside Tasty", marketplace: "marketplace or official: Reinstall downloads it again", elsewhere: "from elsewhere: Reinstall… picks the package" };

// The list with seven reasons: the three not registered, the three not started, then runtime error.
function AttnList7({ lang = "en", selected = 3 }) {
  const old = ATTN_REASONS;
  const rows = [
    ...old.slice(0, 3).map((r) => ({ name: r.name, label: r.label[lang] || r.label.en, sev: "danger" })),
    ...APPROVAL_REASONS.map((r) => ({ name: r.name, label: pv(r.label, lang), sev: "danger" })),
    { name: old[3].name, label: old[3].label[lang] || old[3].label.en, sev: "warning" },
  ];
  const FILL = { danger: "var(--tasty-accent-danger)", warning: "var(--tasty-accent-warning)" };
  const INK = { danger: "var(--tasty-accent-danger-raised)", warning: "var(--tasty-accent-warning-raised)" };
  return (
    <div style={{ width: "var(--tasty-plugins-attention-list-width)", maxWidth: "100%", padding: "var(--tasty-space-sm)", background: "var(--tasty-bg-sidebar)", borderRadius: "var(--tasty-radius)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
      {rows.map((r, i) => {
        const on = i === selected;
        return (
          <div key={r.name} style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-sm)", borderRadius: "var(--tasty-radius)",
            background: on ? "var(--tasty-surface-active)" : "transparent", boxShadow: on ? "inset var(--tasty-selection-edge-width) 0 0 " + FILL[r.sev] : "none" }}>
            <ReservedAvatar name={r.name} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "var(--tasty-font-size-body)", color: on ? "var(--tasty-text-on-active)" : "var(--tasty-text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</div>
              <div lang={lang} style={{ fontFamily: "var(--tasty-font-label)", fontSize: "var(--tasty-font-size-micro)", color: on ? "var(--tasty-text-on-active)" : INK[r.sev], overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</div>
            </div>
            {dot(FILL[r.sev])}
          </div>
        );
      })}
    </div>
  );
}

// Detail of a not-started plugin.
// state: rest · confirm (Approve current files: the files were checked, the bar asks) · refused (the current files
//   don't match the certificate: no Approve, the reason in the detail) · waiting (the OS prompt is open) · working ·
//   canceled · failed · unavailable (back at rest with the result line)
//   downloading (Reinstall of a marketplace plugin fetching it again: the install progress line, every button
//   disabled, then the same verdict and system prompt as installing) · download-failed (back at rest, nothing installed)
// action: approve · reinstall — which one the OS prompt or its result belongs to
// authenticated: the system already approved once in this window, so the recover note and its lock are gone; the line
//   keeps its room, so the buttons keep their place, and they keep their locks
function ApprovalDetail({ r = APPROVAL_REASONS[0], lang = "en", state = "rest", action = "approve", verdict = "uncertified", authenticated = false, width = "var(--tasty-plugin-trust-specimen-width)" }) {
  const busy = state === "waiting" || state === "working" || state === "downloading";
  const result = state === "canceled" || state === "failed" || state === "unavailable";
  const confirm = state === "confirm" || (busy && action === "approve");
  const body = { margin: 0, fontSize: "var(--tasty-font-size-term-sm)", lineHeight: "var(--tasty-line-height-ui)", color: "var(--tasty-plugin-trust-body-fg)", overflowWrap: "anywhere", textWrap: "pretty" };
  const reinstallLabel = pv(r.source === "elsewhere" ? "attn_reinstall_pick" : "attn_reinstall", lang);
  const reasonText = state === "failed" ? "pkexec exited with status 127" : "no authentication agent is running";
  return (
    <div lang={lang} style={{ width, flex: "none", display: "flex", flexDirection: "column", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
      <div style={{ padding: "var(--tasty-space-lg)", display: "flex", flexDirection: "column", gap: "var(--tasty-space-lg)" }}>
        <div style={{ display: "flex", gap: "var(--tasty-space-md)", alignItems: "flex-start" }}>
          <ReservedAvatar name={r.name} lg />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
              <span style={{ fontSize: "var(--tasty-font-size-max)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{r.name}</span><Tag mono>{r.v}</Tag>
            </div>
            <div style={{ marginTop: "var(--tasty-space-xs)", fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-muted)", overflowWrap: "anywhere" }}>{r.id}</div>
          </div>
        </div>
        <div role="alert" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)", borderRadius: "var(--tasty-radius)",
          background: "var(--tasty-tint-danger-bg)", border: "var(--tasty-border-width) solid var(--tasty-tint-danger-border)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", color: "var(--tasty-plugin-trust-title-fg)", fontSize: "var(--tasty-font-size-heading)", fontWeight: "var(--tasty-font-weight-semibold)" }}>
            <span style={{ display: "inline-flex", flex: "none", color: "var(--tasty-plugin-trust-glyph-danger)" }}><Icon name="alertCircle" size="var(--tasty-icon-size-md)" /></span>
            <span>{pv(r.label, lang)}</span>
          </div>
          <p style={body}>{pv(r.blurb, lang)}</p>
        </div>
        {state === "refused" && <StatusLine tone="danger">{pv("attn_approve_refused", lang)}</StatusLine>}
        {result && <AuthStatus lang={lang} phase={state} result={action === "approve" ? "changed" : "installed"} reason={reasonText} />}
        {busy && action === "reinstall" && <AuthStatus lang={lang} phase={state === "downloading" ? "installing" : state} result="installed" />}
        {state === "download-failed" && <StatusLine tone="danger">{pvf("attn_download_failed", lang, "connection timed out")} {pa("nothing_installed", lang)}</StatusLine>}
      </div>
      <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)", borderTop: RULE }}>
        {!confirm && <>
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-size-2)", minWidth: 0 }}>
            <span style={{ fontSize: "var(--tasty-font-size-term-sm)", color: "var(--tasty-accent-danger-raised)", display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-sm)" }}>{dot("var(--tasty-accent-danger)")}{pv("attn_not_started", lang)}</span>
            <span style={{ ...CAPTION, display: "inline-flex", alignItems: "center", gap: "var(--tasty-space-xs)", color: "var(--tasty-text-muted)", visibility: authenticated ? "hidden" : undefined }}><Icon name="lock" size="var(--tasty-icon-size-sm)" />{pv("attn_recover_note", lang)}</span>
          </div>
          <div style={{ flex: 1 }} />
          <div style={{ display: "flex", gap: "var(--tasty-space-sm)", marginLeft: "auto" }}>
            {state !== "refused" && <Button variant="secondary" disabled={busy} leadingIcon={<Icon name="lock" />}>{pv("attn_approve_files", lang)}</Button>}
            <Button variant="secondary" disabled={busy} leadingIcon={<Icon name="lock" />}>{reinstallLabel}</Button>
          </div>
        </>}
        {confirm && <>
          <div style={{ flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
            <span style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-primary)", overflowWrap: "anywhere" }}>{pv("attn_approve_title", lang)}</span>
            <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flexWrap: "wrap" }}>
              <span style={{ fontFamily: "var(--tasty-font-mono)", fontSize: "var(--tasty-font-size-caption)", color: "var(--tasty-text-secondary)" }}>{r.id} {r.v}</span>
              <Tag variant={verdict === "certified" ? "success" : "warning"}>{st(verdict === "certified" ? "plugin_certified" : "plugin_uncertified", lang)}</Tag>
            </div>
            <span style={{ ...CAPTION, color: "var(--tasty-text-muted)" }}>{pv("attn_approve_note", lang)}</span>
            {busy && <AuthStatus lang={lang} phase={state} result="changed" small />}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", marginLeft: "auto" }}>
            <Button variant="ghost" disabled={busy} style={!busy ? { boxShadow: "0 0 0 var(--tasty-focus-ring-width) var(--tasty-border-focus)" } : undefined}>{ex("button.cancel", lang)}</Button>
            <Button variant="primary" disabled={busy} leadingIcon={<Icon name="lock" />}>{pv("attn_approve", lang)}</Button>
          </div>
        </>}
      </div>
    </div>
  );
}

// The Installed tab's uninstall confirm (plugins_window.jsx), with the OS authentication: a lock on Uninstall and
// plugin_auth.needs_confirm under the note. state: confirm · waiting · working · canceled · failed · unavailable
function UninstallBar({ lang = "en", state = "confirm", name = "logwatch" }) {
  const busy = state === "waiting" || state === "working";
  const result = state === "canceled" || state === "failed" || state === "unavailable";
  return (
    <div lang={lang} style={{ width: "var(--tasty-plugin-trust-specimen-width)", flex: "none", background: "var(--tasty-bg-panel)", border: "var(--tasty-border-width) solid var(--tasty-border-default)", borderRadius: "var(--tasty-radius)", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "flex-start", flexWrap: "wrap", gap: "var(--tasty-space-sm)", padding: "var(--tasty-space-md) var(--tasty-plugins-inset)" }}>
        <span style={{ display: "inline-flex", flex: "none", marginTop: "var(--tasty-size-2)", color: "var(--tasty-accent-attention-raised)" }}><Icon name="alertTriangle" size="var(--tasty-icon-size-md)" /></span>
        <div style={{ flex: "1 1 auto", minWidth: 0, display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)" }}>
          <span style={{ fontSize: "var(--tasty-font-size-body)", color: "var(--tasty-text-primary)" }}>{ex("plugins.uninstall_confirm_title", lang, name)}</span>
          <span style={{ ...CAPTION, color: "var(--tasty-text-muted)" }}>{ex("plugins.uninstall_note", lang)}</span>
          {!busy && !result && <NeedsConfirm lang={lang} />}
          {busy && <AuthStatus lang={lang} phase={state} result="removed" small />}
          {result && <AuthStatus lang={lang} phase={state} result="removed" reason={state === "failed" ? "pkexec exited with status 127" : "no authentication agent is running"} small />}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", marginLeft: "auto" }}>
          <Button variant="ghost" disabled={busy} style={!busy ? { boxShadow: "0 0 0 var(--tasty-focus-ring-width) var(--tasty-border-focus)" } : undefined}>{ex("button.cancel", lang)}</Button>
          <Button variant="danger" disabled={busy} leadingIcon={<Icon name="lock" />}>{ex("plugins.uninstall", lang)}</Button>
        </div>
      </div>
    </div>
  );
}

export function PluginApprovalSpecs() {
  return (
    <>
      <Spec id="plugin-attention-approval" title="Needs attention — not approved, files changed, approval unreadable"
        when={<>Tasty checks a plugin's files against its install approval each time it starts it. When there is <b>no approval</b> (a plugin installed before approvals existed shows up here too), the <b>files changed</b> since the approval, or the approval <b>can't be read</b>, the plugin is <b>not started</b> and sits in Needs attention under one of three new reasons, all danger, after the three not-registered reasons and before runtime error. No new hash is ever taken without a person: the detail offers two ways back, both through the system prompt — <b>Approve current files</b> (the files now in the folder are checked, shown with their verdict, then approved) and <b>Reinstall</b>, from where the plugin came in: the copy inside Tasty for a plugin of the full package; the marketplace, downloaded again with nothing to pick, for any other official plugin and a certified plugin installed from the marketplace; and for a plugin added from a folder or package or an uncertified one from outside the marketplace, <b>Reinstall…</b> asks for the original package. A download or a picked package goes through the same verdict and system prompt as installing. If the current files don't match the plugin's certificate they can't be approved: the detail says so before any prompt and only Reinstall stays. While the system prompt is open every button is disabled; canceled, failed or no way to confirm changes nothing and leaves the plugin where it is. Once the system has approved in this window, it is not asked again until the window closes: the note that both actions need confirmation and its lock are gone, and nothing else in the bar changes.</>}>
        <Views>
          <View name="attention-approval-list" label="The list — seven reasons, not approved selected" wide>
            <ThemePair render={() => <AttnList7 />} />
          </View>
          <View name="attention-approval-detail" label="Detail — each reason at rest, two recovery actions with the lock" wide>
            <ThemePair render={() => (
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
                {APPROVAL_REASONS.map((r) => <Frame key={r.key} label={r.key + " · " + SOURCE_LABEL[r.source]}><ApprovalDetail r={r} /></Frame>)}
              </div>
            )} />
          </View>
          <View name="attention-approval-authenticated" label="Authenticated window — the note and its lock are gone, the line keeps its height" wide>
            <ThemePair render={() => (
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
                <Frame label="before the system has approved in this window"><ApprovalDetail r={APPROVAL_REASONS[0]} /></Frame>
                <Frame label="after it has"><ApprovalDetail r={APPROVAL_REASONS[0]} authenticated /></Frame>
              </div>
            )} />
          </View>
          <View name="attention-approve-flow" label="Approve current files — checked and asked · waiting for the system · refused before any prompt" wide>
            <Row>
              <Frame label="confirm — the files' verdict, Cancel holds focus"><ApprovalDetail r={APPROVAL_REASONS[0]} state="confirm" /></Frame>
              <Frame label="certified files"><ApprovalDetail r={APPROVAL_REASONS[1]} state="confirm" verdict="certified" /></Frame>
              <Frame label="waiting for the system prompt"><ApprovalDetail r={APPROVAL_REASONS[0]} state="waiting" /></Frame>
              <Frame label="refused — the files don't match the certificate"><ApprovalDetail r={APPROVAL_REASONS[1]} state="refused" /></Frame>
            </Row>
          </View>
          <View name="attention-recover-results" label="Reinstall waiting · canceled · failed · no way to confirm · marketplace download and its failure — nothing changed" wide>
            <Row>
              <Frame label="reinstall · waiting"><ApprovalDetail r={APPROVAL_REASONS[1]} state="waiting" action="reinstall" /></Frame>
              <Frame label="approve · canceled"><ApprovalDetail r={APPROVAL_REASONS[0]} state="canceled" /></Frame>
              <Frame label="reinstall · failed"><ApprovalDetail r={APPROVAL_REASONS[1]} state="failed" action="reinstall" /></Frame>
              <Frame label="approve · no way to confirm"><ApprovalDetail r={APPROVAL_REASONS[2]} state="unavailable" /></Frame>
              <Frame label="reinstall from the marketplace · downloading"><ApprovalDetail r={APPROVAL_REASONS[2]} state="downloading" action="reinstall" /></Frame>
              <Frame label="reinstall from the marketplace · download failed"><ApprovalDetail r={APPROVAL_REASONS[2]} state="download-failed" action="reinstall" /></Frame>
            </Row>
          </View>
          <View name="attention-approval-languages" label="ko, ja, zh-Hans" wide>
            <Row>{LANGS.filter((l) => l !== "en").map((lang) => (
              <Frame key={lang} label={lang}><AttnList7 lang={lang} /><ApprovalDetail r={APPROVAL_REASONS[2]} lang={lang} width="var(--tasty-plugin-trust-specimen-width-sm)" /><ApprovalDetail r={APPROVAL_REASONS[0]} lang={lang} state="confirm" width="var(--tasty-plugin-trust-specimen-width-sm)" /><ApprovalDetail r={APPROVAL_REASONS[2]} lang={lang} state="download-failed" action="reinstall" width="var(--tasty-plugin-trust-specimen-width-sm)" /></Frame>
            ))}</Row>
          </View>
        </Views>
        <Meta
          specs={[
            ["reasons", "not approved · files changed · approval unreadable — danger, installed but not started · list order: not registered (3) · not started (3) · runtime error"],
            ["row", "the four-reason recipe: avatar sm · name · reason label micro in accent-danger-raised · danger dot · selected: surface-active + danger edge"],
            ["detail", "avatar lg · name 14 + version Tag mono · id mono caption muted · danger tint box: alertCircle + label, blurb · bar"],
            ["bar · rest", "danger dot + Not started · lock + attn_recover_note caption muted under it · Approve current files and Reinstall (bundled and marketplace) or Reinstall… (from elsewhere), Button secondary with the lock glyph · neither is focused by selecting the row"],
            ["authenticated window", "the system approved once since this window opened · attn_recover_note and its lock are not drawn · the line keeps its height, so the buttons do not move · Approve current files and Reinstall keep their locks · a new window starts with the note again"],
            ["approve", "Tasty hashes and judges the current files first · the bar becomes the question: title · id and version mono · Certified or Uncertified Tag · note · Cancel (ghost, focus) · Approve (primary, lock) · Esc or a new selection cancels"],
            ["refused", "files that don't match the certificate: StatusLine danger attn_approve_refused in the detail, no prompt, Approve current files gone, Reinstall stays, the plugin stays in the list"],
            ["reinstall source", "bundled: the copy inside Tasty · marketplace (an official plugin not in the package, a certified plugin from the marketplace): downloaded again through the marketplace, no picker · elsewhere: Reinstall… opens the package picker, then the add flow's verdict"],
            ["downloading", "AuthStatus installing (the install progress line) while the marketplace download runs · every button disabled · then verdict and the system prompt as on install · failure: StatusLine danger attn_download_failed with the reason + plugin_auth.nothing_installed, buttons back to rest"],
            ["system prompt", "AuthStatus: waiting, then approving or installing · every button disabled · canceled (info) · failed (danger, reason) · unavailable (warning, reason) + nothing_changed or nothing_installed · buttons back to rest"],
            ["after", "approved or reinstalled: the row leaves the list, badges drop by one · toast attn_approved / attn_reinstalled · the enabled setting is kept"],
          ]}
          tokens={[
            { tok: "--tasty-accent-danger-raised", use: "label · Not started · refused", color: "var(--tasty-accent-danger-raised)" },
            { tok: "--tasty-plugin-trust-glyph-danger", use: "box glyph", color: "var(--tasty-plugin-trust-glyph-danger)" },
            { tok: "--tasty-text-muted", use: "recover note · approve note", color: "var(--tasty-text-muted)" },
          ]} />
        <Note>Keys (new): <code>plugins.attn_no_approval_label</code> · <code>…_blurb</code> · <code>attn_files_changed_label</code> · <code>…_blurb</code> · <code>attn_record_damaged_label</code> · <code>…_blurb</code> · <code>attn_not_started</code> · <code>attn_reinstall</code> · <code>attn_reinstall_pick</code> · <code>attn_approve_files</code> · <code>attn_recover_note</code> · <code>attn_approve_title</code> · <code>attn_approve_note</code> · <code>attn_approve</code> · <code>attn_approve_refused</code> · <code>attn_approved</code> · <code>attn_reinstalled</code> · <code>attn_download_failed</code>, values in <code>plugin_approval_copy.js</code>; the OS prompt states are <code>plugin_auth.*</code>, the verdict tags <code>setup.plugin_certified</code> / <code>plugin_uncertified</code>.</Note>
        <Dont><b>Don't</b> offer a way to accept changed files without the system prompt, start the plugin before it is approved again, or draw a screen of its own for tampering — these reasons sit in Needs attention like the others.</Dont>
      </Spec>

      <Spec id="plugin-uninstall-os-auth" title="Uninstall — the system prompt"
        when={<>Uninstalling asks the system to confirm, so the Installed tab's confirm shows the lock on <b>Uninstall</b> and says the system will ask. Nothing changes until it approves: while the prompt is open both buttons are disabled; canceled, failed or no way to confirm leaves the plugin installed and running as it was, with the result under the question, and Uninstall asks again. Disabling and enabling a plugin ask nothing and show no lock.</>}>
        <Views>
          <View name="uninstall-os-auth" label="Confirm · waiting · canceled · failed · no way to confirm" wide>
            <ThemePair render={() => (
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-md)" }}>
                {["confirm", "waiting", "canceled", "failed", "unavailable"].map((s) => <Frame key={s} label={s}><UninstallBar state={s} /></Frame>)}
              </div>
            )} />
          </View>
          <View name="uninstall-os-auth-languages" label="ko, ja, zh-Hans — the added lines" wide>
            <Row>{LANGS.filter((l) => l !== "en").map((lang) => <Frame key={lang} label={lang}><UninstallBar lang={lang} /><UninstallBar lang={lang} state="unavailable" /></Frame>)}</Row>
          </View>
        </Views>
        <Meta specs={[["confirm", "unchanged layout · NeedsConfirm (lock + plugin_auth.needs_confirm, caption muted) under the note · Uninstall danger with the lock glyph · Cancel holds focus"], ["waiting · working", "AuthStatus small under the note · both buttons disabled"], ["result", "canceled · failed · unavailable + plugin_auth.nothing_removed under the note · buttons back to rest, Uninstall asks again"], ["enable · disable", "no lock, no prompt"], ["question and note", "the existing uninstall_confirm_title and uninstall_note, unchanged"]]} />
      </Spec>
    </>
  );
}
