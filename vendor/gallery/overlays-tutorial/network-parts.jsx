import React from "react";
import { Button, Icon, IconButton, Spinner, Tag, Tooltip } from "../../components/index.js";
import { formatElapsed } from "../../components/feedback/PendingIndicator.jsx";
import { NETWORK_COPY } from "./network-copy.js";

// Parts of the network lesson's cards. Every card sits on surface-raised, the callout's own fill, so each ink here is the
// raised cell of tokens/ground-ink-rules.json, or the cell of the ground the part paints (active row, base block, tint box).

// Existing app keys, four languages: tutorial.btn_*, tutorial.action_done and the attach profile row's inactive mark.
const APP = {
  en: { topics: "Topics", back: "Back", next: "Next", tryIt: "Try it", prepare: "Create workspace", retry: "Retry", cancel: "Cancel", done: "Done. Choose Next to continue.", finish: "Done", inactive: "inactive" },
  ko: { topics: "목록", back: "이전", next: "다음", tryIt: "직접 해보기", prepare: "연습 공간 만들기", retry: "다시 시도", cancel: "취소", done: "확인했어요. 다음으로 진행하세요.", finish: "완료", inactive: "비활성" },
  ja: { topics: "一覧", back: "戻る", next: "次へ", tryIt: "操作する", prepare: "練習を始める", retry: "再試行", cancel: "キャンセル", done: "確認できました。「次へ」で進んでください。", finish: "完了", inactive: "非アクティブ" },
  "zh-Hans": { topics: "主题", back: "上一步", next: "下一步", tryIt: "试一试", prepare: "创建工作区", retry: "重试", cancel: "取消", done: "已完成。选择“下一步”继续。", finish: "完成", inactive: "未激活" },
};
export const LANGS = ["en", "ko", "ja", "zh-Hans"];
export const app = (lang, key) => APP[lang][key];
export const nt = (lang, key, vars = {}) => (NETWORK_COPY[lang][key] || NETWORK_COPY.en[key]).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));

const caption = { fontSize: "var(--tasty-font-size-caption)", lineHeight: "var(--tasty-line-height-ui)" };
const mono = { fontFamily: "var(--tasty-font-mono)" };
const oneLine = { minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" };

// One word of a command: it moves to the next line whole, and breaks inside only when it is wider than the line.
const word = { display: "inline-block", maxWidth: "100%", overflowWrap: "anywhere", verticalAlign: "top" };

// Copy with `backtick runs` drawn as code runs. A run is filled one step off the ground it sits on.
export function Rich({ children, ground = "raised" }) {
  const bg = ground === "raised" ? "var(--tasty-ui-code-bg-on-raised)" : "var(--tasty-ui-code-bg)";
  const parts = children.split(/`([^`]+)`/);
  // A Korean particle or a closing mark right after a run stays on the run's line.
  const tail = (i) => (parts[i + 1].match(/^[\uac00-\ud7a3.,、。…]+/) || [""])[0];
  return parts.map((part, i) => (i % 2
    ? <span key={i} style={word}><code style={{ fontFamily: "var(--tasty-ui-code-font)", fontSize: "1em", color: "var(--tasty-ui-code-fg)", padding: "0 var(--tasty-ui-code-padding-x)", borderRadius: "var(--tasty-ui-code-radius)", background: bg }}>{part}</code>{tail(i)}</span>
    : i ? part.slice(tail(i - 1).length) : part));
}

// ── Choice row ──
// One row of a single choice: a boxed row, 1px control edge, with a slot at the end that holds the check of the chosen row.
// The slot is always there, so choosing a row never rewraps its text; a mark (inactive) takes its place. state: "hover" and "focus" freeze a state.
export function ChoiceRow({ title, sub, subMono, extra, mark, selected, disabled, state, tip, onPick }) {
  const [over, setOver] = React.useState(false);
  const hover = !disabled && !selected && (state === "hover" || over);
  const strong = selected || hover ? "var(--tasty-text-on-active)" : disabled ? "var(--tasty-text-disabled)" : "var(--tasty-text-primary)";
  const quiet = selected || hover ? "var(--tasty-text-on-active)" : disabled ? "var(--tasty-text-disabled)" : "var(--tasty-text-muted-raised)";
  const edge = disabled ? "var(--tasty-border-strong)" : selected ? "var(--tasty-tutorial-topic-selected-border)" : hover ? "var(--tasty-text-muted-raised)" : "var(--tasty-border-control-raised)";
  const fill = selected ? { background: "var(--tasty-surface-active)" } : hover ? { background: "var(--tasty-overlay-hover)" } : null;
  const off = disabled ? { "data-ink-grade": "none", "data-ink-why": "disabled" } : null;
  return (
    <div role="radio" aria-checked={!!selected} aria-disabled={disabled || undefined} title={tip} onClick={disabled ? undefined : onPick}
      onMouseEnter={() => setOver(true)} onMouseLeave={() => setOver(false)}
      style={{ display: "flex", alignItems: "center", gap: "var(--tasty-space-sm)", flex: "none", boxSizing: "border-box", padding: "var(--tasty-space-sm)", cursor: disabled ? "default" : "pointer",
        border: "var(--tasty-border-width) solid " + edge, borderRadius: "var(--tasty-radius)", ...fill,
        ...(state === "focus" ? { outline: "var(--tasty-focus-ring-width) solid var(--tasty-border-focus)", outlineOffset: "var(--tasty-focus-ring-offset)" } : null) }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "var(--tasty-space-sm)", minWidth: 0, lineHeight: "var(--tasty-line-height-ui)" }}>
          <span {...off} style={{ fontSize: "var(--tasty-font-size-body)", fontWeight: "var(--tasty-font-weight-medium)", color: strong, ...(subMono ? oneLine : null) }}>{title}</span>
          {extra && <span {...off} style={{ ...caption, ...oneLine, flex: "0 2 auto", maxWidth: "40%", color: quiet }}>{extra}</span>}
        </div>
        <div {...off} style={{ ...caption, ...(subMono ? { ...mono, ...oneLine } : null), color: quiet }}>{sub}</div>
      </div>
      {mark}
      {!mark && <span aria-hidden="true" style={{ flex: "none", width: "var(--tasty-icon-size-sm)", height: "var(--tasty-icon-size-sm)", display: "inline-flex", color: "var(--tasty-accent-primary-on-active)" }}>
        {selected && <Icon name="check" size="var(--tasty-icon-size-sm)" />}
      </span>}
    </div>
  );
}

// An attach profile: name and label on one line, the target under it in mono. Each value takes one line and cuts at its
// end; the tooltip holds the whole values. An inactive profile cannot be chosen: disabled inks and the inactive Tag.
export function ProfileRow({ profile, selected, locked, state, lang, onPick }) {
  const { name, label, target, inactive } = profile;
  return (
    <ChoiceRow title={name} extra={label} sub={target} subMono selected={selected} state={state} disabled={inactive || (locked && !selected)} onPick={locked ? undefined : onPick}
      tip={[name, label, target].filter(Boolean).join(" · ")}
      mark={inactive ? <Tag disabled ground="raised" data-ink-grade="none" data-ink-why="disabled">{app(lang, "inactive")}</Tag> : null} />
  );
}

// The profile list is the card's only scroller. Its padding keeps a row's focus ring (2 + 1 off) inside the clip.
export function ProfileList({ children }) {
  return (
    <div role="radiogroup" style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-xs)", flex: "0 1 auto", minHeight: 0, maxHeight: "var(--tasty-tutorial-profile-list-max-height)", overflowY: "auto",
      margin: "calc(-1 * var(--tasty-space-xs))", padding: "var(--tasty-space-xs)" }}>{children}</div>
  );
}

// ── Status line ──
// What the lesson sees now: a 14px mark, one sentence, and under it an optional second line. Five kinds, told apart by the
// mark's shape as well as its hue. wait: Spinner, and the time waited once it passes 10 seconds. done: check. answer:
// info, a normal answer that needs another choice. error: alertTriangle.
const STATUS_MARK = {
  done: ["check", "var(--tasty-accent-success-raised)"],
  answer: ["info", "var(--tasty-accent-info-raised)"],
  error: ["alertTriangle", "var(--tasty-accent-danger)"],
};
export function StatusLine({ kind, children, detail, reason, elapsed, lang = "en" }) {
  const m = STATUS_MARK[kind];
  return (
    <div role="status" data-tutorial-status={kind} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", flex: "none", ...caption }}>
      <span style={{ flex: "none", height: "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))", display: "inline-flex", alignItems: "center", color: m && m[1] }}>
        {m ? <Icon name={m[0]} size="var(--tasty-icon-size-sm)" /> : <Spinner size="var(--tasty-icon-size-sm)" />}
      </span>
      <div style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>
        <div style={{ color: m ? "var(--tasty-text-primary)" : "var(--tasty-text-secondary-raised)" }}>{typeof children === "string" ? <Rich>{children}</Rich> : children}</div>
        {detail && <div style={{ color: "var(--tasty-text-secondary-raised)" }}>{detail}</div>}
        {reason && <div title={reason} style={{ ...mono, color: "var(--tasty-text-muted-raised)", display: "-webkit-box", WebkitBoxOrient: "vertical", WebkitLineClamp: 3, overflow: "hidden" }}>{reason}</div>}
      </div>
      {kind === "wait" && elapsed >= 10 && <span style={{ ...mono, flex: "none", color: "var(--tasty-text-muted-raised)" }}>{formatElapsed(elapsed)}</span>}
    </div>
  );
}

// A computer's name inside a sentence: mono and semibold, and it may break anywhere, so a long name is read whole.
export function WithName({ text, slot, name }) {
  const [a, b] = text.split(`{${slot}}`);
  return <>{a}<b style={{ ...mono, fontWeight: "var(--tasty-font-weight-semibold)" }}>{name}</b>{b}</>;
}

// ── Notice ── a tint box above the command it is about. info: stays in effect. warning: starts other work.
export function LessonNotice({ tone, children }) {
  return (
    <div data-tint-tone={tone} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", flex: "none", padding: "var(--tasty-space-xs) var(--tasty-space-sm)", borderRadius: "var(--tasty-radius)",
      background: `var(--tasty-tint-${tone}-bg)`, border: `var(--tasty-border-width) solid var(--tasty-tint-${tone}-border)`, ...caption }}>
      <span style={{ flex: "none", height: "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))", display: "inline-flex", alignItems: "center", color: `var(--tasty-accent-${tone}-raised)` }}>
        <Icon name={tone === "warning" ? "alertCircle" : "info"} size="var(--tasty-icon-size-sm)" />
      </span>
      <span style={{ flex: 1, minWidth: 0, color: "var(--tasty-text-primary)" }}>{children}</span>
    </div>
  );
}

// ── Copy block ──
// A recessed block (base on the raised card) that holds one text to copy. command: terminal glyph, mono, wraps and
// may break inside a word, never scrolls sideways. message: agent glyph, the UI face, its code runs as chips. The copy
// button copies the original single line, whatever the wrapping. `<slots>` in a command are for the reader to replace.
export function CopyBlock({ kind = "command", text, copied, copyState, lang = "en" }) {
  const [on, setOn] = React.useState(false);
  const timer = React.useRef(0);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const done = copied || on;
  const copy = () => {
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    setOn(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOn(false), 2000);
  };
  const line = "calc(var(--tasty-font-size-caption) * var(--tasty-line-height-ui))";
  const message = kind === "message";
  return (
    <div data-copy-block={kind} style={{ display: "flex", alignItems: "flex-start", gap: "var(--tasty-space-sm)", flex: "none", padding: "var(--tasty-space-xs) var(--tasty-space-xs) var(--tasty-space-xs) var(--tasty-space-sm)",
      background: "var(--tasty-ui-code-bg-on-raised)", borderRadius: "var(--tasty-radius)" }}>
      <span style={{ flex: "none", height: line, marginTop: "var(--tasty-space-xs)", display: "inline-flex", alignItems: "center", color: message ? "var(--tasty-accent-agent)" : "var(--tasty-text-secondary)" }}>
        <Icon name={message ? "agent" : "terminal"} size="var(--tasty-icon-size-sm)" />
      </span>
      <div style={{ flex: 1, minWidth: 0, padding: "var(--tasty-space-xs) 0", overflowWrap: "anywhere", color: "var(--tasty-text-primary)", ...caption, ...(message ? null : mono) }}>
        {message ? <Rich ground="base">{text}</Rich>
          : text.split(" ").map((part, i) => (
            <React.Fragment key={i}>{i > 0 && " "}{/^<.+>$/.test(part)
              ? <b style={{ ...word, fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-accent-warning-raised)" }}>{part}</b>
              : <span style={word}>{part}</span>}</React.Fragment>
          ))}
      </div>
      <Tooltip content={nt(lang, done ? "net_copied" : "net_copy")} placement="top" align="end" open={copied || copyState === "hover" || undefined}>
        <IconButton size="sm" aria-label={nt(lang, done ? "net_copied" : "net_copy")} onClick={copy}
          style={{ ...(done ? { color: "var(--tasty-accent-success-raised)" } : null), ...(copyState === "hover" ? { background: "var(--tasty-overlay-hover)" } : null) }}>
          <Icon name={done ? "check" : "copy"} />
        </IconButton>
      </Tooltip>
    </div>
  );
}

// ── Card ──
// The callout's frame at the lesson's two widths. Top to bottom: step number, what scrolls (title, body, blocks), the
// status line, the buttons. The status line and the buttons never scroll away. scroll={false}: the profile list
// inside is the scroller instead, so a card never has two.
export function LessonCard({ width = "var(--tasty-tutorial-callout-wide-width)", maxHeight, step, total, title, media, body, children, status, buttons, scroll = true, lang = "en", style }) {
  return (
    <div lang={lang} data-lesson-card="" style={{ position: "relative", zIndex: 3, boxSizing: "border-box", width, maxWidth: "100%", maxHeight, display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)",
      background: "var(--tasty-surface-raised)", border: "var(--tasty-border-width) solid var(--tasty-border-frame)", borderRadius: "var(--tasty-radius)", boxShadow: "var(--tasty-shadow-modal)",
      padding: "var(--tasty-space-md) var(--tasty-space-lg)", fontFamily: "var(--tasty-font-ui)", ...(lang === "ja" || lang === "zh-Hans" ? { wordBreak: "normal" } : null), ...style }}>
      {step && <div style={{ ...mono, flex: "none", fontSize: "var(--tasty-font-size-micro)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-accent-primary-raised)" }}>{step} / {total}</div>}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--tasty-space-sm)", flex: "0 1 auto", minHeight: 0, ...(scroll ? { overflowY: "auto" } : null) }}>
        <h4 style={{ margin: 0, flex: "none", fontSize: "var(--tasty-font-size-body)", lineHeight: "var(--tasty-line-height-ui)", fontWeight: "var(--tasty-font-weight-semibold)", color: "var(--tasty-text-primary)" }}>{title}</h4>
        {media}
        {body && <p style={{ margin: 0, flex: "none", ...caption, color: "var(--tasty-text-secondary-raised)" }}><Rich>{body}</Rich></p>}
        {children}
      </div>
      {status}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "flex-end", gap: "var(--tasty-space-sm)", flex: "none", marginTop: "var(--tasty-space-xs)" }}>{buttons}</div>
    </div>
  );
}

// Try it, Back and Cancel take the raised ground of their contract, Button.secondary (on raised), so their box shows.
// The button row, in the callout's order: Try it, Topics, Back, then the one primary. While a request runs, Cancel stands
// in Back's place, Topics leaves the row and the primary keeps its place disabled.
export function LessonButtons({ lang = "en", tryIt, first, busy, primary = "next", primaryLabel, ready = true, onNext }) {
  const label = primaryLabel || app(lang, primary);
  if (busy) return <><Button size="sm" ground="raised">{app(lang, "cancel")}</Button><Button size="sm" variant="primary" disabled>{label}</Button></>;
  return (
    <>
      {tryIt && <Button size="sm" ground="raised">{app(lang, "tryIt")}</Button>}
      <Button size="sm" variant="ghost" ground="raised">{app(lang, "topics")}</Button>
      {!first && <Button size="sm" ground="raised">{app(lang, "back")}</Button>}
      <Button size="sm" variant="primary" disabled={!ready} onClick={onNext}>{label}</Button>
    </>
  );
}
