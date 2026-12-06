// Tasty UI kit — copy for the toast shown when a connection started with Connect in the Add remote workspace popup fails.
// Both keys already exist in the app. Their values are copied as they are from tasty lang/*.toml (not new copy, not
// proposed), so a change to either starts in the app and is copied here again.
//
// The card's text is the base sentence, a space, then the reason in parentheses:
//   attach.toast.mirror_connect_failed + " (" + reason + ")"
// The reason is one of:
//   remote.row.reason.incompatible    filled with the profile name
//   remote.row.reason.target_changed  filled with the profile name
//   remote.row.reason.chain           filled with the remote workspace number
//   cli.attach.force_detached         a ready connection the remote Tasty force-detached before it was installed
//   any other error                   the error text as it came, not translated
// The remote.row.reason.* values are in remote_row_copy.js and are the ones the saved row's connection popup shows.
// A profile name the app does not know is filled as "?".
//
// Length: the whole text is at most 200 characters. Only the reason is shortened, in its middle, with one "…": about a
// third of what fits stays before it and the rest after it. The base sentence and the parentheses are never shortened.
// fitReason below is the app's rule (one character for the "…", a third of the rest rounded down before it, what is
// left after it), so for the values the gallery draws the cut points are the app's. The app also never gives the
// reason fewer than 12 characters; fitReason leaves that out, because the room here is 156 (en), 175 (ko), 174 (ja)
// and 186 (zh-Hans) characters and never comes near it.
import { rt } from "./remote_row_copy.js";

export const REMOTE_CONNECT_TOAST_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const REMOTE_CONNECT_TOAST_COPY = {
  "attach.toast.mirror_connect_failed": {"en": "Couldn't connect to the remote workspace.", "ko": "원격 워크스페이스에 연결하지 못했습니다.", "ja": "リモートワークスペースに接続できませんでした。", "zh-Hans": "无法连接到远程工作区。"},
  "cli.attach.force_detached": {"en": "force-detached by server", "ko": "서버가 강제로 연결을 끊었습니다", "ja": "サーバーが強制的に接続を切断しました", "zh-Hans": "已被服务器强制分离"},
};

export const REMOTE_CONNECT_TOAST_MAX_CHARS = 200;

// rct(key, lang): the value for key in lang.
export function rct(key, lang = "en") {
  const e = REMOTE_CONNECT_TOAST_COPY[key];
  return (e && (e[lang] || e.en)) || key;
}

// fitReason(reason, room): reason as it is when it fits in room characters, else its middle replaced by one "…".
export function fitReason(reason, room) {
  const chars = Array.from(reason);
  if (chars.length <= room) return reason;
  const keep = Math.max(room - 1, 0);
  const head = Math.floor(keep / 3);
  return chars.slice(0, head).join("") + "…" + chars.slice(chars.length - (keep - head)).join("");
}

// connectFailedToast(lang, reason): the card's text for a reason already in its final words.
export function connectFailedToast(lang, reason) {
  const base = rct("attach.toast.mirror_connect_failed", lang);
  const room = REMOTE_CONNECT_TOAST_MAX_CHARS - Array.from(base).length - 3;
  return base + " (" + fitReason(reason, room) + ")";
}

// connectFailedReason(kind, lang, arg): the reason for incompatible, target_changed, chain or force_detached.
export function connectFailedReason(kind, lang = "en", arg = "?") {
  if (kind === "force_detached") return rct("cli.attach.force_detached", lang);
  return rt("remote.row.reason." + kind, lang, arg);
}
