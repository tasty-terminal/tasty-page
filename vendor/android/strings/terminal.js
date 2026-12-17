// App strings of the notice at the bottom of a terminal view: the shell exited, or it could not start. The same form as
// remote.js, a key per resource name and %1$s the resource's own argument mark, with all four languages the app ships
// set here by the design and written by Codex (zh-Hans with the glossary's terms). terminal_exited and
// terminal_start_failed are the app's keys; terminal_start_failed_action is new, the line under the start failure.
//
// The reason in terminal_start_failed is the system's text, not translated. It comes last, after the colon, so the
// notice can cut it at its end and keep every word of Tasty's own (see ../parts/terminal-notice.jsx).
import { fill } from "./remote.js";

export const TERMINAL_STRINGS = {
  remote_term_connecting: { en: "Connecting…", ko: "연결 중…", ja: "接続中…", "zh-Hans": "正在连接…" },
  remote_term_ended: { en: "Disconnected. Tap to reconnect.", ko: "연결이 끊어졌습니다. 탭하여 다시 연결하세요.", ja: "切断されました。タップで再接続。", "zh-Hans": "连接已断开。点按以重新连接。" },
  terminal_exited: {
    en: "Shell exited. Tap to start a new one.",
    ja: "シェルが終了しました。タップで新規起動。",
    ko: "셸이 종료되었습니다. 탭하여 새 셸을 시작하세요.",
    "zh-Hans": "Shell 已退出。点按以启动新的 Shell。",
    note: "The shell in this terminal ended. A tap on the view starts a new one. Drawn whole, never cut",
  },
  terminal_start_failed: {
    en: "Could not start the shell: %1$s",
    ja: "シェルを起動できません: %1$s",
    ko: "셸을 시작할 수 없습니다: %1$s",
    "zh-Hans": "无法启动 Shell：%1$s",
    args: ["the system's reason, not translated"],
    note: "Keep %1$s last: only the reason is cut, at its end, when the notice is full",
  },
  terminal_start_failed_action: {
    en: "Tap to try again.",
    ja: "タップで再試行。",
    ko: "탭하여 다시 시도하세요.",
    "zh-Hans": "点按以重试。",
    note: "On its own line under terminal_start_failed. A tap on the view tries to start the shell again. Drawn whole, never cut",
  },
};

// One string in a language, with its arguments put in. Falls back to en.
export function tmIn(lang, key, ...args) {
  const entry = TERMINAL_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  return fill(entry[lang] || entry.en, args);
}

// The words before the reason of terminal_start_failed, in a language. The reason follows them.
export function tmLead(lang, key) {
  const value = TERMINAL_STRINGS[key][lang] || TERMINAL_STRINGS[key].en;
  const at = value.indexOf("%1$s");
  if (at < 0 || at + 4 !== value.length) throw new Error(`${key} (${lang}) must end with its reason`);
  return value.slice(0, at);
}
