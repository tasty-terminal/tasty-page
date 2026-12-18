// App strings of the Android Settings pages: the Settings page, General and its language setting, Keybindings,
// Accessibility, Import and export, and About. The same form as remote.js: the
// one source the Android app copies into its string resources, English set here by the design, a key per resource
// name, %1$s the resource's own argument mark. The entries from settings_general on have ja, ko and zh-Hans beside en,
// written by Codex (zh-Hans with the glossary's terms); the Language entries before them have drafts in
// length-samples.js. The keybinding entries start with keybind_, apart from the SSH keys_ entries of remote.js.
//
// The names of the languages are values, not copy, and are never translated: each language shows under its own name
// on every screen language. They are in LANGUAGE_NAMES, in the order the list shows them, after System default. The
// tag is the stored value's name, the same as the desktop's general.language.
import { fill, pick } from "./remote.js";

export const LANGUAGE_NAMES = [
  ["en", "English"],
  ["ja", "日本語"],
  ["ko", "한국어"],
  ["zh-Hans", "简体中文"],
];

export const SETTINGS_STRINGS = {
  // The Tasty menu
  menu_settings: { en: "Settings" },

  // The Settings page
  settings_title: { en: "Settings" },
  settings_general_heading: { en: "General" },

  // The language setting
  settings_language: { en: "Language" },
  settings_language_popup_title: { en: "Language" },
  settings_language_system: { en: "System default", note: "The choice that follows the device language. Android's own app language screen uses the same words" },
  settings_language_using: { en: "Using %1$s", note: "Detail line of the Language row when the stored choice does not name the language on screen: System default, or a value not in the list", args: ["name of the language on screen, in its own words"] },
  settings_language_missing: { en: "%1$s (not found)", note: "A stored value that is not one of the choices, on the row and as the last row of the list", args: ["stored value"] },

  // The Settings page's rows, each opening a page under it (2026-12-17). Each page takes its row's words as its title.
  settings_general: { en: "General", ja: "一般", ko: "일반", "zh-Hans": "常规", note: "Row on the Settings page and title of the page it opens. Replaces settings_general_heading" },
  settings_keys: { en: "Keybindings", ja: "キーバインド", ko: "단축키", "zh-Hans": "按键绑定", note: "Row on the Settings page and title of the page it opens. The desktop's word for the same settings" },
  settings_accessibility: { en: "Accessibility", ja: "ユーザー補助", ko: "접근성", "zh-Hans": "无障碍", note: "Row on the Settings page and title of the page it opens" },
  settings_transfer: { en: "Import and export", ja: "インポートとエクスポート", ko: "가져오기 및 내보내기", "zh-Hans": "导入和导出", note: "Row on the Settings page and title of the page it opens: all settings to and from a file" },

  // Import and export of all settings
  transfer_export: { en: "Export settings", ja: "設定をエクスポート", ko: "설정 내보내기", "zh-Hans": "导出设置", note: "Row: opens the system file picker to save a file" },
  transfer_export_detail: { en: "Language, keybindings, Easy controls, floating keys", ja: "言語、キーバインド、かんたん操作、フローティングキー", ko: "언어, 단축키, 손쉬운 조작, 키 리모컨", "zh-Hans": "语言、按键绑定、简易操作和悬浮按键", note: "Detail line of Export settings and Import settings: what the file holds" },
  transfer_import: { en: "Import settings", ja: "設定をインポート", ko: "설정 가져오기", "zh-Hans": "导入设置", note: "Row: opens the system file picker to pick a file" },
  transfer_import_detail: { en: "Shows what changes before applying", ja: "適用前に変更内容を表示", ko: "적용 전에 변경 사항 표시", "zh-Hans": "应用前显示更改内容", note: "Detail line of Import settings" },
  transfer_file_name: { en: "tasty-settings.json", ja: "tasty-settings.json", ko: "tasty-settings.json", "zh-Hans": "tasty-settings.json", note: "The name the save picker suggests. A file name, the same in every language" },
  transfer_exported: { en: "Saved %1$s", ja: "%1$s を保存しました", ko: "%1$s 저장 완료", "zh-Hans": "已保存 %1$s", note: "Band after export. The name is the one the picker returned", args: ["file name"] },
  transfer_export_failed: { en: "Couldn't save %1$s", ja: "%1$s を保存できませんでした", ko: "%1$s 저장 실패", "zh-Hans": "无法保存 %1$s", note: "Band title when the export failed", args: ["file name"] },
  transfer_import_failed: { en: "Couldn't import %1$s", ja: "%1$s をインポートできませんでした", ko: "%1$s 가져오기 실패", "zh-Hans": "无法导入 %1$s", note: "Band title when the import failed", args: ["file name"] },
  transfer_not_settings: { en: "This file isn't a Tasty settings file.", ja: "Tasty の設定ファイルではありません。", ko: "Tasty 설정 파일이 아닙니다.", "zh-Hans": "这不是 Tasty 设置文件。", note: "Band text: the file is not one Tasty exported" },
  transfer_unreadable: { en: "The file couldn't be read.", ja: "ファイルを読み込めませんでした。", ko: "파일을 읽을 수 없습니다.", "zh-Hans": "无法读取文件。", note: "Band text: the file could not be opened or read" },
  transfer_imported: { en: "Settings imported", ja: "設定をインポートしました", ko: "설정을 가져왔습니다", "zh-Hans": "已导入设置", note: "Band after an import was applied" },
  transfer_preview_title: { en: "Import settings", ja: "設定をインポート", ko: "설정 가져오기", "zh-Hans": "导入设置", note: "Title of the page that shows what an import changes. The file name is its second line" },
  transfer_preview_summary: { en: { one: "%1$d setting changes. The rest stay as they are.", other: "%1$d settings change. The rest stay as they are." }, ja: "設定が%1$d件変わります。他は変わりません。", ko: "설정 %1$d개가 바뀝니다. 나머지는 그대로 유지됩니다.", "zh-Hans": "将更改 %1$d 项设置，其余保持不变。", note: "Text at the top of the preview page", args: ["settings that change"] },
  transfer_same_title: { en: "Nothing to change", ja: "変更なし", ko: "변경 사항 없음", "zh-Hans": "无需更改", note: "In place of the preview when the file holds the settings already in effect" },
  transfer_same_body: { en: "This file has the same settings as yours.", ja: "ファイルの設定は現在の設定と同じです。", ko: "파일의 설정이 현재 설정과 같습니다.", "zh-Hans": "文件中的设置与当前设置相同。", note: "Under transfer_same_title" },
  compare_now: { en: "Now: %1$s", ja: "現在: %1$s", ko: "현재: %1$s", "zh-Hans": "当前：%1$s", note: "Detail line of a changed row on a preview page: the value in effect before applying. The new value is at the row's end", args: ["value in effect"] },
  compare_none: { en: "None", ja: "なし", ko: "없음", "zh-Hans": "无", note: "A value that is empty: no key for an action, no description for a menu" },
  value_on: { en: "On", ja: "オン", ko: "켜짐", "zh-Hans": "开", note: "A switch's state as a value on a preview page" },
  value_off: { en: "Off", ja: "オフ", ko: "꺼짐", "zh-Hans": "关", note: "A switch's state as a value on a preview page" },
  btn_apply: { en: "Apply", ja: "適用", ko: "적용", "zh-Hans": "应用", note: "Confirms a preview page: applies the preset or the file" },

  // Keybindings
  keybind_actions_heading: { en: "Actions", ja: "アクション", ko: "동작", "zh-Hans": "操作", note: "Group heading on the Keybindings page over the action groups" },
  keybind_group_workspace: { en: "Workspace", ja: "ワークスペース", ko: "워크스페이스", "zh-Hans": "工作区", note: "A group of actions, as a row and as the page title" },
  keybind_group_pane: { en: "Pane", ja: "ペイン", ko: "페인", "zh-Hans": "窗格" },
  keybind_group_tab: { en: "Tab", ja: "タブ", ko: "탭", "zh-Hans": "标签页" },
  keybind_group_surface: { en: "Surface", ja: "サーフェス", ko: "서피스", "zh-Hans": "Surface" },
  keybind_all_heading: { en: "All keybindings", ja: "すべてのキーバインド", ko: "모든 단축키", "zh-Hans": "所有按键绑定", note: "Group heading over Preset: the row that sets every keybinding at once" },
  keybind_preset: { en: "Preset", ja: "プリセット", ko: "프리셋", "zh-Hans": "预设", note: "Row and the title of its list. The preset names Tasty, Mac and Windows/Linux are names, the same in every language" },
  keybind_preset_custom: { en: "Custom", ja: "カスタム", ko: "사용자 지정", "zh-Hans": "自定义", note: "Value of the Preset row when the keybindings match no preset" },
  keybind_no_keyboard: { en: "Connect a keyboard to add keys. Removing a key works without one.", ja: "キーの追加にはキーボードを接続してください。削除は接続せずにできます。", ko: "단축키를 추가하려면 키보드를 연결하세요. 삭제는 키보드 없이도 가능합니다.", "zh-Hans": "添加按键需连接键盘。移除按键无需连接键盘。", note: "Band over the Keybindings pages while no hardware keyboard is connected" },
  keybind_more: { en: "+%1$d", ja: "+%1$d", ko: "+%1$d", "zh-Hans": "+%1$d", note: "After the first key on a row: how many more keys the action has", args: ["more keys"] },
  keybind_add: { en: "Add key", ja: "キーを追加", ko: "단축키 추가", "zh-Hans": "添加按键", note: "Last row of an action's page: records a new key combination" },
  keybind_add_no_keyboard: { en: "Needs a hardware keyboard", ja: "物理キーボードが必要です", ko: "물리 키보드가 필요합니다", "zh-Hans": "需要实体键盘", note: "Reason line of Add key while no hardware keyboard is connected" },
  keybind_remove: { en: "Remove key", ja: "キーを削除", ko: "단축키 삭제", "zh-Hans": "移除按键", note: "Content description of the button at the end of a key row" },
  keybind_record_hint: { en: "Press a key combination", ja: "キーの組み合わせを押してください", ko: "키 조합을 누르세요", "zh-Hans": "按下组合键", note: "In the recording field until a key is pressed" },
  keybind_record_cancel_hint: { en: "Esc or Back cancels.", ja: "Esc または「戻る」でキャンセルできます。", ko: "Esc를 누르거나 뒤로 가면 취소됩니다.", "zh-Hans": "按 Esc 或返回即可取消。", note: "Under the recording field" },
  keybind_record_plain: { en: "Letters, digits, Space, - and = need Ctrl, Alt or Meta.", ja: "英字、数字、Space、-、= には Ctrl、Alt、Meta のいずれかが必要です。", ko: "영문자, 숫자, Space, -, = 키는 Ctrl, Alt 또는 Meta와 함께 누르세요.", "zh-Hans": "字母、数字、空格键、- 和 = 需配合 Ctrl、Alt 或 Meta 使用。", note: "Under the recording field while it keeps waiting after such a key pressed alone. Other keys (Enter, Tab, arrows, F1 to F12, Home, End) are taken alone" },
  keybind_record_lost: { en: "Keyboard disconnected. Connect it to go on.", ja: "キーボードが切断されました。続けるには再接続してください。", ko: "키보드 연결이 끊겼습니다. 계속하려면 다시 연결하세요.", "zh-Hans": "键盘已断开。请重新连接以继续。", note: "Under the recording field when the keyboard goes away while recording" },
  keybind_conflict_title: { en: "Key in use", ja: "使用中のキー", ko: "사용 중인 단축키", "zh-Hans": "按键已占用", note: "Title of the confirmation after recording a key another action has" },
  keybind_conflict_body: { en: "%1$s is set for %2$s. Use it for %3$s instead?", ja: "%1$s は「%2$s」に割り当てられています。「%3$s」に割り当て直しますか？", ko: "%1$s 키는 ‘%2$s’에 지정되어 있습니다. ‘%3$s’에 다시 지정할까요?", "zh-Hans": "%1$s 已分配给“%2$s”。要改为分配给“%3$s”吗？", note: "Body of the confirmation", args: ["key combination", "the action that has it", "the action being edited"] },
  keybind_conflict_ok: { en: "Reassign", ja: "再割り当て", ko: "다시 지정", "zh-Hans": "重新分配", note: "Confirms: the key moves to the action being edited and leaves the other" },
  keybind_preset_title: { en: "%1$s preset", ja: "%1$s プリセット", ko: "%1$s 프리셋", "zh-Hans": "%1$s 预设", note: "Title of the page that compares a preset with the keybindings in effect", args: ["preset name"] },
  keybind_preview_summary: { en: { one: "%1$d action changes. The rest stay as they are.", other: "%1$d actions change. The rest stay as they are." }, ja: "%1$d件のアクションのキーが変わります。他は変わりません。", ko: "동작 %1$d개의 단축키가 바뀝니다. 나머지는 그대로 유지됩니다.", "zh-Hans": "将更改 %1$d 个操作的按键绑定，其余保持不变。", note: "Text at the top of a preset or import preview", args: ["actions that change"] },
  keybind_preset_same_title: { en: "Same as your keybindings", ja: "現在のキーバインドと同じです", ko: "현재 단축키와 동일", "zh-Hans": "与当前按键绑定相同", note: "In place of the comparison when the preset changes nothing" },
  keybind_preset_drafted: { en: "%1$s preset applied. Save to keep it.", ja: "%1$s プリセットを適用しました。変更を残すには保存してください。", ko: "%1$s 프리셋을 적용했습니다. 변경 사항을 유지하려면 저장하세요.", "zh-Hans": "已应用 %1$s 预设。请保存以保留更改。", note: "Band on Keybindings after Apply on a preset comparison: the preset is in the unsaved changes", args: ["preset name"] },

  keybind_unsaved: { en: { one: "%1$d change not saved", other: "%1$d changes not saved" }, ja: { one: "未保存の変更 %1$d件", other: "未保存の変更 %1$d件" }, ko: { one: "변경 %1$d개 미저장", other: "변경 %1$d개 미저장" }, "zh-Hans": { one: "%1$d 项更改未保存", other: "%1$d 项更改未保存" }, note: "At the start of the bar at the bottom of the Keybindings pages while there are unsaved changes", args: ["actions whose keys changed"] },
  keybind_saved: { en: "Keybindings saved", ja: "キーバインドを保存しました", ko: "단축키를 저장했습니다", "zh-Hans": "已保存按键绑定", note: "Band after Save" },
  keybind_leave_title: { en: "Save keybindings?", ja: "キーバインドを保存しますか？", ko: "단축키를 저장할까요?", "zh-Hans": "要保存按键绑定吗？", note: "Title of the question when leaving Keybindings with unsaved changes" },
  keybind_discard_title: { en: "Discard changes?", ja: "変更を破棄しますか？", ko: "변경 사항을 버릴까요?", "zh-Hans": "要放弃更改吗？", note: "Title of the question after Discard on the bar" },
  keybind_unsaved_body: { en: { one: "%1$d change is not saved.", other: "%1$d changes are not saved." }, ja: { one: "%1$d件の変更が保存されていません。", other: "%1$d件の変更が保存されていません。" }, ko: { one: "변경 사항 %1$d개가 저장되지 않았습니다.", other: "변경 사항 %1$d개가 저장되지 않았습니다." }, "zh-Hans": { one: "有 %1$d 项更改尚未保存。", other: "有 %1$d 项更改尚未保存。" }, note: "Body of both questions", args: ["actions whose keys changed"] },
  btn_discard: { en: "Discard", ja: "破棄", ko: "버리기", "zh-Hans": "放弃", note: "Drops the unsaved keybinding changes" },

  // About
  about: { en: "About", ja: "このアプリについて", ko: "정보", "zh-Hans": "关于", note: "Row of the Tasty menu and the title of the page it opens" },
  about_version: { en: "Version %1$s", ja: "バージョン %1$s", ko: "버전 %1$s", "zh-Hans": "版本 %1$s", note: "Detail line under the app name on About", args: ["version name, such as 0.4.0"] },
  open_source_licenses: { en: "Open source licenses", ja: "オープンソースライセンス", ko: "오픈소스 라이선스", "zh-Hans": "开源许可证", note: "Row on About and the title of the page it opens" },

  // Accessibility
  a11y_easy: { en: "Easy controls", ja: "かんたん操作", ko: "손쉬운 조작", "zh-Hans": "简易操作", note: "Switch row. The mode that shows a bar of buttons beside the logo" },
  a11y_easy_detail: { en: "Buttons beside the logo", ja: "ロゴの横にボタンを表示", ko: "로고 옆에 버튼 표시", "zh-Hans": "在标志旁显示按钮", note: "Detail line of the Easy controls row" },
  a11y_buttons: { en: "Buttons", ja: "ボタン", ko: "버튼", "zh-Hans": "按钮", note: "Row under Easy controls and the title of the page it opens" },
  count_buttons: { en: { one: "%1$d button", other: "%1$d buttons" }, ja: "ボタン%1$d個", ko: "버튼 %1$d개", "zh-Hans": "%1$d 个按钮", note: "End value of the Buttons row", args: ["buttons"] },
};

// One string, with its arguments put in.
export function st(key, ...args) {
  const entry = SETTINGS_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  return fill(pick(entry.en, args[0]), args);
}

// The same string in another language: the words set here when the entry has them, else the draft in a table of the
// same shape, for the length frames. Falls back to en.
export function stIn(table, lang, key, ...args) {
  const row = table[key];
  const entry = SETTINGS_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  const value = entry[lang] || (row && row[lang]) || entry.en;
  return fill(pick(value, args[0]), args);
}
