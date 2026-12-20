// App strings of the floating keys: the pad of key buttons over the workspace, and its pages under Settings › Accessibility.
// The same form as quick-actions.js: a key per resource name, %1$s and %1$d the resource's own argument marks, a plural an
// object of quantities. Every entry has en, ja, ko and zh-Hans, written by Codex (zh-Hans with the glossary's terms). Key names
// such as PageUp and Ctrl are values and are never translated.
//
// In English the name is not "remote", because Remote is the app's word for SSH hosts.
import { fill, pick } from "./remote.js";

export const FK_STRINGS = {
  pad_name: { en: "Floating keys", ja: "フローティングキー", ko: "키 리모컨", "zh-Hans": "悬浮按键", note: "The feature: the switch row of a screen size, the heading under Accessibility, the heading over its action, the pad's content description" },
  pad_detail: { en: "Key buttons over the workspace", ja: "ワークスペースにキーを重ねて表示", ko: "워크스페이스 위에 키 버튼 표시", "zh-Hans": "在工作区内悬浮显示按键", note: "Detail line of the switch row, caption size, one short line" },
  pad_layout: { en: "Size and keys", ja: "サイズとキー", ko: "크기 및 키", "zh-Hans": "大小和按键", note: "Settings row and page title" },
  count_keys: { en: { one: "%1$d key", other: "%1$d keys" }, ja: "キー%1$d個", ko: "키 %1$d개", "zh-Hans": "%1$d 个按键", note: "End value: how many keys the pad has", args: ["keys on the pad"] },
  pad_toggle: { en: "Show or hide floating keys", ja: "フローティングキーの表示切り替え", ko: "키 리모컨 표시 전환", "zh-Hans": "切换悬浮按键显示", note: "Action name a button can run. It changes the screen size in use only" },
  pad_rows: { en: "Rows", ja: "行数", ko: "행 수", "zh-Hans": "行数", note: "Number of rows (horizontal lines) of the grid. Must differ clearly from columns" },
  pad_columns: { en: "Columns", ja: "列数", ko: "열 수", "zh-Hans": "列数" },
  pad_keys_heading: { en: "Keys", ja: "キー", ko: "키", "zh-Hans": "按键", note: "Heading over the grid of keys" },
  pad_cell_hint: { en: "Tap a cell to change it.", ja: "マスをタップして変更できます。", ko: "칸을 탭하면 바꿀 수 있습니다.", "zh-Hans": "点按格子即可更改。" },
  pad_cell_empty: { en: "Empty cell", ja: "空のマス", ko: "빈 칸", "zh-Hans": "空格子", note: "Content description" },
  pad_reset: { en: "Reset to first setup", ja: "初期設定に戻す", ko: "초기 설정으로 되돌리기", "zh-Hans": "恢复初始设置" },
  pad_reset_same: { en: "Already the first setup", ja: "すでに初期設定です", ko: "이미 초기 설정과 같음", "zh-Hans": "已是初始设置", note: "Reason line while the reset row is not available" },
  pad_reset_title: { en: "Reset size and keys?", ja: "サイズとキーをリセットしますか？", ko: "크기와 키를 초기화할까요?", "zh-Hans": "要重置大小和按键吗？" },
  pad_reset_body: { en: "Your keys and icons are replaced with the first setup, 2 rows and 3 columns.", ja: "キーとアイコンが初期設定に戻り、2行3列になります。", ko: "키와 아이콘이 초기 설정으로 돌아가고, 크기는 2행 3열이 됩니다.", "zh-Hans": "按键和图标将恢复为初始设置，布局为 2 行 3 列。" },
  pad_reset_ok: { en: "Reset", ja: "リセット", ko: "초기화", "zh-Hans": "重置", note: "Button" },
  pad_shrink_title: { en: "Make it smaller?", ja: "サイズを小さくしますか？", ko: "크기를 줄일까요?", "zh-Hans": "要缩小尺寸吗？" },
  pad_shrink_body: { en: { one: "%1$d key outside the new size is removed.", other: "%1$d keys outside the new size are removed." }, ja: "縮小後の範囲から外れるキー%1$d個が削除されます。", ko: "크기를 줄이면 범위를 벗어나는 키 %1$d개가 삭제됩니다.", "zh-Hans": "缩小后，超出范围的 %1$d 个按键将被移除。", args: ["keys removed"] },
  pad_shrink_ok: { en: "Make smaller", ja: "縮小", ko: "줄이기", "zh-Hans": "缩小", note: "Button" },
  pad_cell_title: { en: "Row %1$d, column %2$d", ja: "%1$d行目、%2$d列目", ko: "%1$d행 %2$d열", "zh-Hans": "第 %1$d 行，第 %2$d 列", note: "Page title for one cell", args: ["row", "column"] },
  pad_key: { en: "Key", ja: "キー", ko: "키", "zh-Hans": "按键", note: "Row and page title: the key or combination this button sends" },
  pad_key_none: { en: "No key", ja: "キーなし", ko: "키 없음", "zh-Hans": "未设置按键", note: "Second title line while no key is picked" },
  pad_move: { en: "Move", ja: "移動", ko: "이동", "zh-Hans": "移动", note: "Row and list title: move this key to a neighbouring cell" },
  pad_move_sub: { en: "Swaps places with the cell next to it", ja: "隣のマスと入れ替え", ko: "옆 칸과 자리 바꾸기", "zh-Hans": "与相邻格子交换位置" },
  pad_move_left: { en: "Move left", ja: "左に移動", ko: "왼쪽으로 이동", "zh-Hans": "左移" },
  pad_move_right: { en: "Move right", ja: "右に移動", ko: "오른쪽으로 이동", "zh-Hans": "右移" },
  pad_clear: { en: "Clear cell", ja: "マスを空にする", ko: "칸 비우기", "zh-Hans": "清空格子", note: "Removes the key from this cell, which stays empty" },
  pad_group_special: { en: "Special keys", ja: "特殊キー", ko: "특수 키", "zh-Hans": "特殊键", note: "Heading over Esc, Tab, Enter, arrows, PageUp and so on" },
  pad_group_letters: { en: "Letters", ja: "英字", ko: "영문자", "zh-Hans": "字母" },
  pad_group_digits: { en: "Digits", ja: "数字", ko: "숫자", "zh-Hans": "数字" },
  pad_group_symbols: { en: "Symbols", ja: "記号", ko: "기호", "zh-Hans": "符号" },
  pad_group_function: { en: "Function keys", ja: "ファンクションキー", ko: "기능 키", "zh-Hans": "功能键", note: "Heading over F1 to F12" },
  pad_modifiers: { en: "Modifier keys", ja: "修飾キー", ko: "보조 키", "zh-Hans": "修饰键", note: "Content description of the Ctrl, Alt, Shift, Meta bar" },
  pad_icon_own: { en: "Key icon", ja: "キーのアイコン", ko: "키 아이콘", "zh-Hans": "按键图标", note: "Heading on the Icon page over the picture drawn from the key itself" },
};

// One string, with its arguments put in. The first argument picks the plural quantity.
export function fk(key, ...args) {
  return fkIn("en", key, ...args);
}

// The same string in another language. Falls back to en.
export function fkIn(lang, key, ...args) {
  const entry = FK_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  return fill(pick(entry[lang] || entry.en, args[0]), args);
}
