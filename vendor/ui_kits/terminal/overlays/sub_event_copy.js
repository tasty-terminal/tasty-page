// Copy for the one-key record (KeyRecorder) and the Settings › Keybindings › Sub events subtab. Values for tasty
// lang/*.toml, under [settings.keybindings] and its sub tables. ko, ja and zh-Hans were written by Codex (zh-Hans terms
// from i18n/zh-Hans/glossary.json).
// The empty slot reads the existing settings.keybindings.hint_none, and a saved key that does not parse reads the
// existing settings.keybindings.plugins.unrecognized_key under its row; neither is repeated here.
export const SUB_EVENT_COPY = {
  "settings.keybindings.hint_press_any_key": {"en": "Press a key...", "ko": "키를 누르세요...", "ja": "キーを押してください...", "zh-Hans": "按下任意键…"},
  "settings.keybindings.key_recorder_clear": {"en": "Clear", "ko": "지우기", "ja": "クリア", "zh-Hans": "清除"},
  "settings.keybindings.key_recorder_cancel": {"en": "Cancel", "ko": "취소", "ja": "キャンセル", "zh-Hans": "取消"},
  "settings.keybindings.key_recorder_tooltip": {"en": "Click, then press a key", "ko": "클릭한 뒤 키를 누르세요", "ja": "クリックしてからキーを押す", "zh-Hans": "点击后按下一个键"},
};

// The app's existing values these screens also read, in the four languages (lang/*.toml).
const EXISTING = {
  "settings.keybindings.hint_none": {"en": "None", "ko": "없음", "ja": "なし", "zh-Hans": "无"},
};

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function subEventCopy(key, lang = "en", ...args) {
  const row = SUB_EVENT_COPY[key] || EXISTING[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}

// The KeyRecorder labels in one language.
export function keyRecorderLabels(lang = "en") {
  return {
    empty: subEventCopy("settings.keybindings.hint_none", lang),
    recording: subEventCopy("settings.keybindings.hint_press_any_key", lang),
    clear: subEventCopy("settings.keybindings.key_recorder_clear", lang),
    cancel: subEventCopy("settings.keybindings.key_recorder_cancel", lang),
    record: subEventCopy("settings.keybindings.key_recorder_tooltip", lang),
  };
}
