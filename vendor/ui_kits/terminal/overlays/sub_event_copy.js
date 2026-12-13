// Copy for the one-key record (KeyRecorder) and the Settings › Keybindings › Sub events subtab. Values for tasty
// lang/*.toml, under [settings.keybindings] and its sub tables. ko, ja and zh-Hans were written by Codex (zh-Hans terms
// from i18n/zh-Hans/glossary.json).
// The empty slot reads the existing settings.keybindings.hint_none, and a saved key that does not parse reads the
// existing settings.keybindings.plugins.unrecognized_key under its row; neither is repeated here.
// settings.keybindings.ie_export_desc is an existing key whose value changes to name sub events (2026-12-10).
export const SUB_EVENT_COPY = {
  "settings.keybindings.hint_press_any_key": {"en": "Press a key...", "ko": "키를 누르세요...", "ja": "キーを押してください...", "zh-Hans": "按下任意键…"},
  "settings.keybindings.key_recorder_clear": {"en": "Clear", "ko": "지우기", "ja": "クリア", "zh-Hans": "清除"},
  "settings.keybindings.key_recorder_cancel": {"en": "Cancel", "ko": "취소", "ja": "キャンセル", "zh-Hans": "取消"},
  "settings.keybindings.key_recorder_tooltip": {"en": "Click, then press a key", "ko": "클릭한 뒤 키를 누르세요", "ja": "クリックしてからキーを押す", "zh-Hans": "点击后按下一个键"},
  "settings.keybindings.subtab.sub_events": {"en": "Sub events", "ko": "서브 이벤트", "ja": "サブイベント", "zh-Hans": "子事件"},
  "settings.keybindings.sub_event.intro": {"en": "Press a sub event's shortcut in a main window and its action runs in every display window attached to that window, not in the main window.", "ko": "메인 윈도우에서 서브 이벤트 단축키를 누르면 그 윈도우에 붙어 있는 모든 디스플레이 윈도우에서만 동작이 실행됩니다.", "ja": "メインウィンドウでサブイベントのショートカットを押すと、そこに連結されたすべての表示ウィンドウでのみアクションが実行されます。", "zh-Hans": "在主窗口中按下子事件的快捷键后，操作仅在与该主窗口关联的所有显示窗口中执行。"},
  "settings.keybindings.sub_event.slot_label": {"en": "Sub event {}:", "ko": "{}번 서브 이벤트:", "ja": "サブイベント {}:", "zh-Hans": "子事件 {}："},
  "settings.keybindings.sub_event.action_send_key": {"en": "Send a key", "ko": "키 보내기", "ja": "キーを送信", "zh-Hans": "发送按键"},
  "settings.keybindings.sub_event.action_next_tab": {"en": "Next tab", "ko": "다음 탭", "ja": "次のタブ", "zh-Hans": "下一个标签页"},
  "settings.keybindings.sub_event.action_prev_tab": {"en": "Previous tab", "ko": "이전 탭", "ja": "前のタブ", "zh-Hans": "上一个标签页"},
  "settings.keybindings.ie_group_sub_events": {"en": "Sub events", "ko": "서브 이벤트", "ja": "サブイベント", "zh-Hans": "子事件"},
  "settings.keybindings.ie_export_desc": {"en": "Writes every binding — general, quick switch, script bindings, plugin overrides and sub events — to one file.", "ko": "일반 단축키, 빠른 전환, 스크립트 단축키, 플러그인별 단축키 설정, 서브 이벤트를 파일 하나에 저장합니다.", "ja": "一般、クイック切り替え、スクリプト、プラグインごとのショートカット設定、サブイベントを 1 つのファイルに保存します。", "zh-Hans": "将所有按键绑定写入一个文件，包括通用绑定、快速切换、脚本绑定、插件覆盖设置和子事件。"},
};

// The app's existing values these screens also read, in the four languages (lang/*.toml).
const EXISTING = {
  "settings.keybindings.hint_none": {"en": "None", "ko": "없음", "ja": "なし", "zh-Hans": "无"},
  "settings.keybindings.hint_press_key": {"en": "Press key combination...", "ko": "키 조합을 누르세요...", "ja": "キーの組み合わせを押してください...", "zh-Hans": "按下组合键…"},
  "settings.keybindings.plugins.unrecognized_key": {"en": "Unrecognized key:", "ko": "인식할 수 없는 키:", "ja": "認識できないキー:", "zh-Hans": "无法识别的按键："},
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
