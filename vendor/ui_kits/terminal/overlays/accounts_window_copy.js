// Tasty UI kit — copy of the Accounts window (2026-12-27). Values for tasty lang/*.toml: section [accounts_window], and
// open_accounts_label in [settings.keybindings]. Written by Codex (en, ko, ja, zh-Hans; zh-Hans follows
// i18n/zh-Hans/glossary.json). Send changes back to Codex rather than editing a value by hand. Keys are the proposed app keys.
// title is the window title and the toolbar item's label. open_accounts_label names the command: the command palette
// reads the label less its trailing colon, as for every command. {} in stopped_body is the plugin's name.
// The page titles in the window's list are the plugins' own (agent_accounts_copy.js accountPageTitle).

export const ACCOUNTS_WINDOW_COPY = {
  "accounts_window.title": {"en": "Accounts", "ko": "계정", "ja": "アカウント", "zh-Hans": "账号"},
  "settings.keybindings.open_accounts_label": {"en": "Open accounts:", "ko": "계정 창 열기:", "ja": "アカウントウィンドウを開く:", "zh-Hans": "打开账号窗口："},
  "accounts_window.empty_title": {"en": "No accounts to manage", "ko": "관리할 계정 없음", "ja": "管理するアカウントがありません", "zh-Hans": "没有可管理的账号"},
  "accounts_window.empty_body": {"en": "Plugins that manage accounts show up here.", "ko": "계정을 관리하는 플러그인이 여기에 표시됩니다.", "ja": "アカウントを管理するプラグインがここに表示されます。", "zh-Hans": "管理账号的插件会显示在这里。"},
  "accounts_window.loading": {"en": "Loading accounts", "ko": "계정 불러오는 중", "ja": "アカウントを読み込み中", "zh-Hans": "正在加载账号"},
  "accounts_window.stopped_title": {"en": "Can't show this page", "ko": "이 페이지를 표시할 수 없음", "ja": "このページを表示できません", "zh-Hans": "无法显示此页面"},
  "accounts_window.stopped_body": {"en": "{} stopped or didn't open its page.", "ko": "{} 플러그인이 중지되었거나 페이지를 열지 못했습니다.", "ja": "{} が停止したか、ページを開けませんでした。", "zh-Hans": "插件 {} 已停止或未能打开其页面。"},
  "accounts_window.retry": {"en": "Try again", "ko": "다시 시도", "ja": "再試行", "zh-Hans": "重试"},
  "accounts_window.close": {"en": "Close", "ko": "닫기", "ja": "閉じる", "zh-Hans": "关闭"},
};

// awt(key, lang, arg) reads accounts_window.<key>, en when the language has none, with {} filled by arg.
export function awt(key, lang = "en", arg) {
  const row = ACCOUNTS_WINDOW_COPY["accounts_window." + key];
  if (!row) return key;
  const v = row[lang] || row.en;
  return arg === undefined ? v : v.replace("{}", () => arg);
}

// The command's name as the palette draws it: the label less its trailing colon, either width.
export const openAccountsCommand = (lang = "en") => {
  const row = ACCOUNTS_WINDOW_COPY["settings.keybindings.open_accounts_label"];
  return (row[lang] || row.en).replace(/[:：]$/, "");
};
