// App strings of Easy controls: the button bar beside the logo, the menus its buttons open, and the Buttons page under
// Settings › Accessibility. The same form as remote.js and settings.js: a key per resource name, %1$s and %1$d the
// resource's own argument marks, a plural an object of quantities. Every entry has en, ja, ko and zh-Hans, written by
// Codex (zh-Hans with the glossary's terms).
//
// ACTIONS are the app's actions with the names the app already has. They are listed here for the specimens only: the
// app keeps its own resources for them, and the ja, ko and zh-Hans words beside them are drafts for the length frames.
// The keys are the defaults of the Tasty preset, values that are never translated. The four that collapse or open a bar take
// their names from screen-sizes.js and have no default key.
import { fill, pick } from "./remote.js";
import { SZ_STRINGS } from "./screen-sizes.js";

export const ACTIONS = [
  { id: "workspace.new", group: "workspace", en: "New workspace", ja: "新しいワークスペース", ko: "새 워크스페이스", "zh-Hans": "新建工作区", keys: ["Alt+N"] },
  { id: "workspace.close", group: "workspace", en: "Close workspace", ja: "ワークスペースを閉じる", ko: "워크스페이스 닫기", "zh-Hans": "关闭工作区", keys: ["Alt+Shift+W"] },
  { id: "pane.split_right", group: "pane", en: "Split pane right", ja: "ペインを右に分割", ko: "페인 오른쪽으로 분할", "zh-Hans": "向右拆分窗格", keys: ["Alt+E"] },
  { id: "pane.split_down", group: "pane", en: "Split pane down", ja: "ペインを下に分割", ko: "페인 아래로 분할", "zh-Hans": "向下拆分窗格", keys: ["Alt+Shift+E"] },
  { id: "pane.close", group: "pane", en: "Close pane", ja: "ペインを閉じる", ko: "페인 닫기", "zh-Hans": "关闭窗格", keys: ["Ctrl+Shift+W"] },
  { id: "tab.new", group: "tab", en: "New tab", ja: "新しいタブ", ko: "새 탭", "zh-Hans": "新建标签页", keys: ["Alt+T"] },
  { id: "tab.close", group: "tab", en: "Close tab", ja: "タブを閉じる", ko: "탭 닫기", "zh-Hans": "关闭标签页", keys: ["Ctrl+W"] },
  { id: "tab.rename", group: "tab", en: "Rename tab", ja: "タブ名を変更", ko: "탭 이름 바꾸기", "zh-Hans": "重命名标签页", keys: ["F2"] },
  { id: "surface.split_right", group: "surface", en: "Split surface right", ja: "サーフェスを右に分割", ko: "서피스 오른쪽으로 분할", "zh-Hans": "向右拆分 Surface", keys: ["Alt+D"] },
  { id: "surface.split_down", group: "surface", en: "Split surface down", ja: "サーフェスを下に分割", ko: "서피스 아래로 분할", "zh-Hans": "向下拆分 Surface", keys: ["Alt+Shift+D"] },
  { id: "surface.close", group: "surface", en: "Close surface", ja: "サーフェスを閉じる", ko: "서피스 닫기", "zh-Hans": "关闭 Surface", keys: ["Alt+W"] },
  ...["left", "right", "top", "bottom"].map((edge) => {
    const { en, ja, ko, "zh-Hans": zh } = SZ_STRINGS[`bay_toggle_${edge}`];
    return { id: `bar.${edge}`, group: "bars", en, ja, ko, "zh-Hans": zh, keys: [] };
  }),
];
export const action = (id) => ACTIONS.find((a) => a.id === id);
export const actionName = (id, lang = "en") => action(id)[lang] || action(id).en;

// The default icons, by name in vendor/icons. Each has a content description, qa_icon_<name>.
export const DEFAULT_ICONS = ["plus", "close", "split", "splitH", "layers", "terminal", "list", "star", "rocket", "command"];

export const QA_STRINGS = {
  // The bar
  qa_more: { en: "More buttons", ja: "その他のボタン", ko: "버튼 더 보기", "zh-Hans": "更多按钮", note: "Content description of the … button that holds the buttons the bar has no room for" },
  qa_menu_default: { en: "Custom %1$d", ja: "カスタム %1$d", ko: "사용자 지정 %1$d", "zh-Hans": "自定义 %1$d", note: "Default name of a new menu button or menu item. The number is the lowest one no other menu uses", args: ["number"] },

  // The menus
  qa_menu_empty: { en: "No items", ja: "項目なし", ko: "항목 없음", "zh-Hans": "暂无菜单项", note: "The one row, not available, of a menu that has no items yet" },
  qa_confirm_close: { en: "Confirm close", ja: "閉じる前に確認", ko: "닫기 확인", "zh-Hans": "确认关闭", note: "Default description of the menus that confirm a close, in the first menu. Korean: 닫기 확인" },
  qa_confirm: { en: "Confirm", ja: "確認", ko: "확인", "zh-Hans": "确认", note: "Default item that confirms a close: runs the close action. Korean: 확인" },
  qa_cancel: { en: "Cancel", ja: "キャンセル", ko: "취소", "zh-Hans": "取消", note: "Default item that runs Close menu" },
  qa_action_close_menu: { en: "Close menu", ja: "メニューを閉じる", ko: "메뉴 닫기", "zh-Hans": "关闭菜单", note: "The action that runs nothing and closes the menu, in the action list" },
  qa_menu_group: { en: "Menu", ja: "メニュー", ko: "메뉴", "zh-Hans": "菜单", note: "Heading of the action list's group that holds Close menu" },

  // The Buttons page
  qa_buttons_sub: { en: "%1$d of 10", ja: "%1$d / 10", ko: "10개 중 %1$d개", "zh-Hans": "%1$d / 10", note: "Second line of the Buttons page title: buttons added, of the most there can be", args: ["buttons added"] },
  qa_add_button: { en: "Add button", ja: "ボタンを追加", ko: "버튼 추가", "zh-Hans": "添加按钮", note: "Content description of the title row's add button, and title of the list it opens" },
  qa_kind_run: { en: "Run an action", ja: "アクションを実行", ko: "동작 실행", "zh-Hans": "执行操作", note: "A kind of button or menu item" },
  qa_kind_menu: { en: "Open a menu", ja: "メニューを開く", ko: "메뉴 열기", "zh-Hans": "打开菜单", note: "A kind of button or menu item" },
  qa_detail_run: { en: "Runs %1$s", ja: "「%1$s」を実行", ko: "‘%1$s’ 실행", "zh-Hans": "执行“%1$s”", note: "Detail line of a button or item that runs an action", args: ["action name"] },
  qa_detail_menu: { en: { one: "Menu, %1$d item", other: "Menu, %1$d items" }, ja: "メニュー（%1$d項目）", ko: "메뉴, 항목 %1$d개", "zh-Hans": "菜单，%1$d 项", note: "Detail line of a button or item that opens a menu", args: ["items in the menu"] },
  qa_in_more: { en: "In More", ja: "「その他」内", ko: "더 보기에 표시", "zh-Hans": "在“更多”中", note: "Mark on a button row: at this window width the button sits under the More buttons (…) button" },
  qa_row_actions: { en: "More", ja: "その他", ko: "더 보기", "zh-Hans": "更多", note: "Content description of the button at the end of a button or item row" },
  qa_move_up: { en: "Move up", ja: "上に移動", ko: "위로 이동", "zh-Hans": "上移" },
  qa_move_down: { en: "Move down", ja: "下に移動", ko: "아래로 이동", "zh-Hans": "下移" },
  qa_remove: { en: "Remove", ja: "削除", ko: "삭제", "zh-Hans": "移除" },
  qa_buttons_empty: { en: "No buttons. Add one to show it beside the logo.", ja: "ボタンがありません。追加するとロゴの横に表示されます。", ko: "버튼이 없습니다. 추가하면 로고 옆에 표시됩니다.", "zh-Hans": "暂无按钮。添加后会显示在标志旁。", note: "Text on the Buttons page when there are none" },
  qa_items_count: { en: { one: "%1$d item", other: "%1$d items" }, ja: "%1$d項目", ko: "항목 %1$d개", "zh-Hans": "%1$d 项", note: "End value of the Menu row on a button page", args: ["items in the menu"] },
  qa_limit_buttons: { en: "There can be 10 buttons at most.", ja: "ボタンは最大10個までです。", ko: "버튼은 최대 10개까지 추가할 수 있습니다.", "zh-Hans": "最多可添加 10 个按钮。", note: "Band on the Buttons page when it has 10 buttons" },

  // A button or an item
  qa_kind: { en: "Kind", ja: "種類", ko: "종류", "zh-Hans": "种类", note: "Row of a button or item page: Run an action or Open a menu" },
  qa_name: { en: "Name", ja: "名前", ko: "이름", "zh-Hans": "名称", note: "Row of a button or item page, and the title of its input popup" },
  qa_name_default: { en: "Default name", ja: "デフォルトの名前", ko: "기본 이름", "zh-Hans": "默认名称", note: "Detail line of the Name row while the name is the default one" },
  qa_icon: { en: "Icon", ja: "アイコン", ko: "아이콘", "zh-Hans": "图标", note: "Row of a button page, and the title of the page it opens" },
  qa_action: { en: "Action", ja: "アクション", ko: "동작", "zh-Hans": "操作", note: "Row of a button or item page that runs an action, and the title of the list it opens" },
  qa_menu_items: { en: "Menu", ja: "メニュー", ko: "메뉴", "zh-Hans": "菜单", note: "Row of a button or item page that opens a menu: opens the menu's page" },
  qa_remove_button: { en: "Remove button", ja: "ボタンを削除", ko: "버튼 삭제", "zh-Hans": "移除按钮" },
  qa_remove_item: { en: "Remove item", ja: "項目を削除", ko: "항목 삭제", "zh-Hans": "移除菜单项" },
  qa_remove_title: { en: "Remove %1$s?", ja: "「%1$s」を削除しますか？", ko: "‘%1$s’을(를) 삭제할까요?", "zh-Hans": "要移除“%1$s”吗？", note: "Title of the confirmation", args: ["button or item name"] },
  qa_remove_menu_body: { en: { one: "Its menu and %1$d item go with it.", other: "Its menu and %1$d items go with it." }, ja: "メニューとその中の%1$d項目も削除されます。", ko: "메뉴와 그 안의 항목 %1$d개도 삭제됩니다.", "zh-Hans": "菜单及其中的 %1$d 项也会一并移除。", note: "Body of the confirmation for a button or item that opens a menu", args: ["items, nested ones included"] },
  qa_kind_title: { en: "Change to Run an action?", ja: "「アクションを実行」に変更しますか？", ko: "‘동작 실행’으로 변경할까요?", "zh-Hans": "要改为“执行操作”吗？", note: "Title of the confirmation when a button that opens a menu becomes one that runs an action" },
  qa_kind_body: { en: { one: "Its menu and %1$d item are removed.", other: "Its menu and %1$d items are removed." }, ja: "メニューとその中の%1$d項目が削除されます。", ko: "메뉴와 그 안의 항목 %1$d개가 삭제됩니다.", "zh-Hans": "将移除菜单及其中的 %1$d 项。", args: ["items, nested ones included"] },
  qa_kind_ok: { en: "Change", ja: "変更", ko: "변경", "zh-Hans": "更改" },
  btn_save: { en: "Save", ja: "保存", ko: "저장", "zh-Hans": "保存", note: "Confirms the name or description input popup; on the Keybindings pages, keeps the unsaved changes" },

  // A menu's page
  qa_level: { en: "Level %1$d of 5", ja: "第%1$d階層（最大5）", ko: "%1$d단계 (최대 5단계)", "zh-Hans": "第 %1$d 层（最多 5 层）", note: "Second line of a menu page's title: how deep the menu is", args: ["level"] },
  qa_description: { en: "Description", ja: "説明", ko: "설명", "zh-Hans": "说明", note: "Row of a menu page, and the title of its input popup. The words shown above the menu's items" },
  qa_description_detail: { en: "Shown above the items", ja: "項目の上に表示", ko: "항목 위에 표시", "zh-Hans": "显示在菜单项上方" },
  qa_items_heading: { en: "Items", ja: "項目", ko: "항목", "zh-Hans": "菜单项" },
  qa_add_item: { en: "Add item", ja: "項目を追加", ko: "항목 추가", "zh-Hans": "添加菜单项", note: "Last row of a menu page, and title of the list it opens" },
  qa_limit_depth: { en: "Menus go 5 levels deep at most", ja: "メニューは最大5階層までです", ko: "메뉴는 최대 5단계까지 만들 수 있습니다", "zh-Hans": "菜单最多可嵌套 5 层", note: "Reason line of Open a menu on a menu at level 5" },

  // The Icon page
  qa_icons_tasty: { en: "Tasty icons", ja: "Tasty のアイコン", ko: "Tasty 아이콘", "zh-Hans": "Tasty 图标", note: "Group heading over the default icons" },
  qa_icons_yours: { en: "Your icons", ja: "追加したアイコン", ko: "내 아이콘", "zh-Hans": "我的图标", note: "Group heading over the SVG files the user added" },
  qa_add_svg: { en: "Add SVG file", ja: "SVG ファイルを追加", ko: "SVG 파일 추가", "zh-Hans": "添加 SVG 文件", note: "Row: opens the system file picker for an SVG file" },
  qa_svg_color_sub: { en: "How should it be drawn?", ja: "どの色で表示しますか？", ko: "어떤 색으로 표시할까요?", "zh-Hans": "用什么颜色绘制？", note: "Second title line of the list that opens after an SVG file is picked; the title is the file name" },
  qa_svg_color_theme: { en: "In the theme's color", ja: "テーマの色で表示", ko: "테마 색상으로 표시", "zh-Hans": "使用主题色", note: "Draw only the shape, in the button's ink, which follows the theme" },
  qa_svg_color_file: { en: "In the file's colors", ja: "ファイルの色で表示", ko: "파일 색상으로 표시", "zh-Hans": "使用文件原色", note: "Draw the file as it is; its colors do not follow the theme" },
  qa_svg_failed: { en: "Couldn't add %1$s", ja: "%1$s を追加できませんでした", ko: "%1$s 추가 실패", "zh-Hans": "无法添加 %1$s", note: "Band title", args: ["file name"] },
  qa_svg_not_svg: { en: "This file isn't an SVG image.", ja: "このファイルは SVG 画像ではありません。", ko: "SVG 이미지 파일이 아닙니다.", "zh-Hans": "此文件不是 SVG 图像。" },
  qa_svg_unreadable: { en: "The file couldn't be read.", ja: "ファイルを読み込めませんでした。", ko: "파일을 읽을 수 없습니다.", "zh-Hans": "无法读取文件。" },
  qa_svg_cant_draw: { en: "Tasty can't draw this SVG.", ja: "Tasty ではこの SVG を描画できません。", ko: "Tasty에서 이 SVG를 표시할 수 없습니다.", "zh-Hans": "Tasty 无法绘制此 SVG。", note: "The file is an SVG, but it holds nothing Tasty can draw as a one-color icon" },
  qa_icon_plus: { en: "Plus", ja: "プラス", ko: "더하기", "zh-Hans": "加号", note: "Content description of a default icon" },
  qa_icon_close: { en: "Cross", ja: "バツ印", ko: "가위표", "zh-Hans": "叉号" },
  qa_icon_split: { en: "Split right", ja: "右に分割", ko: "오른쪽으로 분할", "zh-Hans": "向右拆分" },
  qa_icon_splitH: { en: "Split down", ja: "下に分割", ko: "아래로 분할", "zh-Hans": "向下拆分" },
  qa_icon_layers: { en: "Layers", ja: "レイヤー", ko: "레이어", "zh-Hans": "图层" },
  qa_icon_terminal: { en: "Terminal", ja: "ターミナル", ko: "터미널", "zh-Hans": "终端" },
  qa_icon_list: { en: "List", ja: "リスト", ko: "목록", "zh-Hans": "列表" },
  qa_icon_star: { en: "Star", ja: "星", ko: "별", "zh-Hans": "星形" },
  qa_icon_rocket: { en: "Rocket", ja: "ロケット", ko: "로켓", "zh-Hans": "火箭" },
  qa_icon_command: { en: "Command", ja: "コマンド", ko: "명령", "zh-Hans": "命令" },
};

// One string, with its arguments put in. n picks the plural quantity.
export function qa(key, ...args) {
  const entry = QA_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  return fill(pick(entry.en, args[0]), args);
}

// The same string in another language. Falls back to en.
export function qaIn(lang, key, ...args) {
  const entry = QA_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  return fill(pick(entry[lang] || entry.en, args[0]), args);
}
