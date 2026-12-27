// Tasty UI kit — labels of the bar and sidebar toggle commands (2026-12-10). Values for tasty lang/*.toml, section
// [settings.keybindings]. toggle_left_sidebar_label takes the place of the app's toggle_sidebar_label, as the action
// toggle_sidebar is renamed toggle_left_sidebar (user decision 2026-12-10). Written by Codex (en, ko, ja, zh-Hans; zh-Hans follows
// i18n/zh-Hans/glossary.json, terms top-bar, bottom-bar, left-sidebar and right-sidebar) and checked by script. Send changes back to Codex rather than
// editing a value by hand. Keys are the proposed app keys.
// The actions toggle_top_bar and toggle_bottom_bar have no default key. Keybindings › General reads the label; the
// command palette reads the en label less its trailing colon, as for every command (Toggle top bar, Toggle bottom bar).
// The command collapses an open bar as its Collapse button does (the reopen tab stays, and the command or the tab opens
// it again); it leaves the bar's on setting as it is and does nothing on a bar whose on is false. The words say show or
// hide only.
// toggle_left_sidebar and toggle_right_sidebar do the same to one sidebar each. toggle_left_sidebar keeps the default
// key of the former toggle_sidebar (ctrl+shift+b; alt+shift+b in the macOS preset); toggle_right_sidebar has none. No command
// works both sidebars at once.

export const BAR_COMMANDS_COPY = {
  "settings.keybindings.toggle_top_bar_label": {"en": "Toggle top bar:", "ko": "상단바 표시/숨기기:", "ja": "上部バー表示切替:", "zh-Hans": "显示/隐藏顶部栏："},
  "settings.keybindings.toggle_bottom_bar_label": {"en": "Toggle bottom bar:", "ko": "하단바 표시/숨기기:", "ja": "下部バー表示切替:", "zh-Hans": "显示/隐藏底部栏："},
  "settings.keybindings.toggle_left_sidebar_label": {"en": "Toggle left sidebar:", "ko": "왼쪽 사이드바 표시/숨기기:", "ja": "左サイドバー表示切替:", "zh-Hans": "显示/隐藏左侧边栏："},
  "settings.keybindings.toggle_right_sidebar_label": {"en": "Toggle right sidebar:", "ko": "오른쪽 사이드바 표시/숨기기:", "ja": "右サイドバー表示切替:", "zh-Hans": "显示/隐藏右侧边栏："},
};

// bct(key, lang) reads one value, en when the language has none. barCommandName drops the trailing colon (either
// width), the form the palette draws and the name the kit's Keybindings rows keep a binding under; the rows draw bct.
export function bct(key, lang = "en") {
  const row = BAR_COMMANDS_COPY[key];
  if (!row) return key;
  return row[lang] || row.en;
}
export const barCommandName = (key, lang = "en") => bct(key, lang).replace(/[:：]$/, "");
