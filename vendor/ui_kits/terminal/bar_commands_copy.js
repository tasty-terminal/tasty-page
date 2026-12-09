// Tasty UI kit — labels of the bar toggle commands (2026-12-10). Values for tasty lang/*.toml, section
// [settings.keybindings], beside toggle_sidebar_label. Written by Codex (en, ko, ja, zh-Hans; zh-Hans follows
// i18n/zh-Hans/glossary.json, terms top-bar and bottom-bar) and checked by script. Send changes back to Codex rather than
// editing a value by hand. Keys are the proposed app keys.
// The actions toggle_top_bar and toggle_bottom_bar have no default key. Keybindings › General reads the label; the
// command palette reads the en label less its trailing colon, as for every command (Toggle top bar, Toggle bottom bar).
// The command collapses an open bar as its Collapse button does (the reopen tab stays, and the command or the tab opens
// it again); it leaves the bar's on setting as it is and does nothing on a bar whose on is false. The words say show or
// hide only.

export const BAR_COMMANDS_COPY = {
  "settings.keybindings.toggle_top_bar_label": {"en": "Toggle top bar:", "ko": "상단바 표시/숨기기:", "ja": "上部バー表示切替:", "zh-Hans": "显示/隐藏顶部栏："},
  "settings.keybindings.toggle_bottom_bar_label": {"en": "Toggle bottom bar:", "ko": "하단바 표시/숨기기:", "ja": "下部バー表示切替:", "zh-Hans": "显示/隐藏底部栏："},
};

// bct(key, lang) reads one value, en when the language has none. barCommandName drops the trailing colon (either
// width), the form the palette and the kit's Keybindings rows draw.
export function bct(key, lang = "en") {
  const row = BAR_COMMANDS_COPY[key];
  if (!row) return key;
  return row[lang] || row.en;
}
export const barCommandName = (key, lang = "en") => bct(key, lang).replace(/[:：]$/, "");
