// Tasty UI kit: copy for the notifications list (2026-12-15). Values for tasty lang/*.toml.
// Every value is the app's current one, unchanged, except notification_panel.source_host. That key was "Host" and is
// now the product name in all four languages: the source is Tasty itself, and "host" also names the other computer of
// a remote connection. A product name is not translated, so no language needs a new translation.
// source_plugin holds the plugin ID at {}. When the line is too long the ID is cut at its front and the words around
// it stay whole, so the template is split at {} instead of being filled first.

export const NOTIFICATION_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const NOTIFICATION_COPY = {
  "button.mark_all_read": {"en": "Mark all read", "ko": "모두 읽음", "ja": "すべて既読", "zh-Hans": "全部标为已读"},
  "button.jump_to_workspace": {"en": "Jump", "ko": "이동", "ja": "移動", "zh-Hans": "跳转"},
  "notification_panel.window_title": {"en": "Notifications", "ko": "알림", "ja": "通知", "zh-Hans": "通知"},
  "notification_panel.no_unread": {"en": "No unread", "ko": "미확인 알림 없음", "ja": "未読なし", "zh-Hans": "无未读通知"},
  "notification_panel.empty_message": {"en": "No notifications", "ko": "알림이 없습니다", "ja": "通知はありません", "zh-Hans": "无通知"},
  "notification_panel.mark_read": {"en": "Mark as read", "ko": "읽음 처리", "ja": "既読にする", "zh-Hans": "标为已读"},
  "notification_panel.more": {"en": "More", "ko": "더 보기", "ja": "もっと見る", "zh-Hans": "展开"},
  "notification_panel.less": {"en": "Less", "ko": "접기", "ja": "折りたたむ", "zh-Hans": "收起"},
  "notification_panel.source_plugin": {"en": "Plugin {}", "ko": "플러그인 {}", "ja": "プラグイン {}", "zh-Hans": "插件 {}"},
  "notification_panel.source_host": {"en": "Tasty", "ko": "Tasty", "ja": "Tasty", "zh-Hans": "Tasty"},
  "notification_panel.source_none": {"en": "No source", "ko": "출처 없음", "ja": "発信元なし", "zh-Hans": "无来源"},
  "notification_panel.closed": {"en": "· closed", "ko": "· 닫힘", "ja": "· 閉じた項目", "zh-Hans": "· 已关闭"},
  "notification_panel.source_closed": {"en": "Source closed", "ko": "출처가 닫혔습니다", "ja": "発信元は閉じています", "zh-Hans": "来源已关闭"},
  "notification_panel.unknown_workspace": {"en": "Unknown", "ko": "알 수 없음", "ja": "不明", "zh-Hans": "未知"},
  "notification_panel.elapsed_minutes": {"en": "{}m", "ko": "{}분", "ja": "{}分", "zh-Hans": "{} 分钟"},
  "notification_panel.elapsed_hours": {"en": "{}h", "ko": "{}시간", "ja": "{}時間", "zh-Hans": "{} 小时"},
};

// nc(key, lang, arg): the value for key in lang, with {} replaced by arg when given.
export function nc(key, lang = "en", arg) {
  const e = NOTIFICATION_COPY[key];
  const v = (e && (e[lang] || e.en)) || key;
  return arg === undefined ? v : v.replace("{}", String(arg));
}

// The labels prop of NotificationItem in one language.
export function notificationItemLabels(lang = "en") {
  const p = (k) => nc("notification_panel." + k, lang);
  return { jump: nc("button.jump_to_workspace", lang), markRead: p("mark_read"), more: p("more"), less: p("less"), closed: p("closed"),
    sourceClosed: p("source_closed"), sourcePlugin: p("source_plugin"), sourceHost: p("source_host"), sourceNone: p("source_none") };
}
