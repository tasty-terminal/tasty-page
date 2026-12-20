// App strings of the bars around the workspace and of Settings › Layout. The same form as quick-actions.js: a key per
// resource name, %1$s and %1$d the resource's own argument marks, a plural an object of quantities. Every entry has en, ja,
// ko and zh-Hans, written by Codex (zh-Hans with the glossary's terms). The numbers of a size, such as 800 × 360, are a value
// and are never translated.
import { fill, pick } from "./remote.js";

export const SZ_STRINGS = {
  size_title: { en: "Layout", ja: "レイアウト", ko: "레이아웃", "zh-Hans": "布局", note: "Row on the Settings page and the page's title. The page lists screen sizes, each with its own bars. A size is the width and height the app's window has, e.g. portrait, landscape, split screen" },
  size_note: { en: "Each size has its own bars, Easy controls and floating keys.", ja: "バー、かんたん操作、フローティングキーは画面サイズごとに設定できます。", ko: "화면 크기마다 바, 손쉬운 조작, 키 리모컨을 따로 설정할 수 있습니다.", "zh-Hans": "可按屏幕尺寸分别设置栏、简易操作和悬浮按键。", note: "Text at the top of the Layout page. Easy controls and floating keys are the app's feature names, see terms" },
  size_portrait: { en: "Portrait", ja: "縦向き", ko: "세로", "zh-Hans": "竖屏", note: "Name of a size that is taller than wide" },
  size_landscape: { en: "Landscape", ja: "横向き", ko: "가로", "zh-Hans": "横屏", note: "Name of a size that is wider than tall" },
  size_portrait_split: { en: "Portrait, split screen", ja: "縦向き、分割画面", ko: "세로, 화면 분할", "zh-Hans": "竖屏，分屏", note: "Name: the window is taller than wide, and the system shows two apps at once" },
  size_landscape_split: { en: "Landscape, split screen", ja: "横向き、分割画面", ko: "가로, 화면 분할", "zh-Hans": "横屏，分屏", note: "Name: the window is wider than tall, and the system shows two apps at once" },
  size_named: { en: "%1$s (%2$s)", ja: "%1$s (%2$s)", ko: "%1$s (%2$s)", "zh-Hans": "%1$s (%2$s)", note: "A size in a sentence: its name, then its numbers such as 800 × 360", args: ["size name", "width × height"] },
  size_now: { en: "Now", ja: "現在", ko: "현재", "zh-Hans": "当前", note: "Short mark on the size the window has now" },
  size_also: { en: { one: "%2$s, and %1$d more size", other: "%2$s, and %1$d more sizes" }, ja: "%2$s、ほか%1$d件", ko: "%2$s 외 %1$d개", "zh-Hans": "%2$s，另有 %1$d 种尺寸", note: "Detail line: the numbers of the size (%2$s, e.g. 800 × 360), then how many other sizes use the same settings", args: ["more sizes", "width × height"] },
  size_add: { en: "Set up this screen size", ja: "この画面サイズを個別に設定", ko: "이 화면 크기 따로 설정", "zh-Hans": "单独设置此屏幕尺寸", note: "Row: gives the size the window has now its own settings" },
  size_add_done: { en: "It already has its own settings", ja: "個別設定済み", ko: "이미 개별 설정됨", "zh-Hans": "已有独立设置", note: "Reason line of the row above when there is nothing to do" },
  size_show_heading: { en: "On the workspace", ja: "ワークスペースでの表示", ko: "워크스페이스 표시 항목", "zh-Hans": "工作区显示项", note: "Group heading over two switches: Easy controls, Floating keys" },
  size_bars_heading: { en: "Bars", ja: "バー", ko: "바", "zh-Hans": "栏", note: "Group heading over the four bars on the screen's edges" },
  size_shared_heading: { en: "Also used on", ja: "設定を共有する画面サイズ", ko: "설정을 공유하는 화면 크기", "zh-Hans": "共用此设置的屏幕尺寸", note: "Group heading over other sizes that use this size's settings" },
  size_remove: { en: "Remove this size", ja: "このサイズを削除", ko: "이 크기 삭제", "zh-Hans": "移除此尺寸", note: "Last row of a size's page" },
  size_remove_now: { en: "In use now", ja: "現在使用中", ko: "현재 사용 중", "zh-Hans": "当前使用中", note: "Reason line: the size cannot be removed while its settings are on screen" },
  size_remove_title: { en: "Remove %1$s?", ja: "「%1$s」を削除しますか？", ko: "‘%1$s’을(를) 삭제할까요?", "zh-Hans": "要移除“%1$s”吗？", note: "Title of the confirmation, %1$s is the size's name", args: ["size name and numbers"] },
  size_remove_body: { en: "Its settings are deleted. Tasty asks again when the screen next has this size, or a size that used its settings.", ja: "このサイズの設定が削除されます。次にこのサイズや同じ設定を使っていたサイズになると、Tastyが設定方法を再度確認します。", ko: "이 크기의 설정이 삭제됩니다. 다음에 화면이 이 크기나 같은 설정을 쓰던 크기로 바뀌면 Tasty가 설정 방법을 다시 묻습니다.", "zh-Hans": "此尺寸的设置将被删除。下次窗口变为此尺寸或曾共用其设置的尺寸时，Tasty 会再次询问如何设置。", note: "Body of the confirmation" },
  size_reset: { en: "Reset to defaults", ja: "初期設定にリセット", ko: "기본값으로 초기화", "zh-Hans": "重置为默认设置", note: "Row of a size's page" },
  size_reset_done: { en: "Already the defaults", ja: "すでに初期設定です", ko: "이미 기본값입니다", "zh-Hans": "已是默认设置", note: "Reason line while that row is not available" },
  size_reset_title: { en: "Reset %1$s?", ja: "%1$sをリセットしますか？", ko: "%1$s 설정을 초기화할까요?", "zh-Hans": "要重置 %1$s 吗？", note: "Title of the confirmation, %1$s is the size's name", args: ["size name and numbers"] },
  size_reset_body: { en: "Its bars, workspace list button, Easy controls and floating keys go back to the defaults for its orientation.", ja: "バー、ワークスペース一覧ボタン、かんたん操作、フローティングキーが、画面の向きに応じた初期設定に戻ります。", ko: "바, 워크스페이스 목록 버튼, 손쉬운 조작, 키 리모컨 설정이 해당 화면 방향의 기본값으로 돌아갑니다.", "zh-Hans": "栏、工作区列表按钮、简易操作和悬浮按键将恢复为该屏幕方向的默认设置。", note: "Body of the confirmation. The button is pad_reset_ok" },
  size_reset_shared: { en: "Sizes that share these settings change too.", ja: "設定を共有している他の画面サイズにも反映されます。", ko: "이 설정을 공유하는 다른 화면 크기에도 적용됩니다.", "zh-Hans": "共用这套设置的其他屏幕尺寸也会同步更改。", note: "Second sentence of that body, only when other sizes share the settings" },
  size_own: { en: "Set up separately", ja: "個別に設定", ko: "따로 설정", "zh-Hans": "单独设置", note: "List row: the size stops sharing and gets its own settings, starting as a copy" },
  size_forget: { en: "Forget this size", ja: "このサイズでの選択をクリア", ko: "이 크기에서 저장한 선택 지우기", "zh-Hans": "清除此尺寸下保存的选择", note: "List row: the app asks about this size again next time" },
  size_action_turns: { en: "A button also turns it on and off", ja: "ボタンでも表示切り替え可", ko: "버튼으로도 표시 전환 가능", "zh-Hans": "也可用按钮切换显示", note: "Detail line of the Floating keys switch when the user has a button that shows or hides them. Short" },
  size_action_detail: { en: "For the screen size in use", ja: "現在の画面サイズのみ", ko: "현재 화면 크기에만 적용", "zh-Hans": "仅用于当前屏幕尺寸", note: "Detail line under the action Show or hide floating keys: it changes only the current size" },
  size_where: { en: "Show or hide", ja: "表示設定", ko: "표시 설정", "zh-Hans": "显示设置", note: "Row on the Accessibility page that leads to Layout, where Easy controls and floating keys are turned on and off" },
  size_where_detail: { en: "Set for each screen size", ja: "画面サイズごとに設定", ko: "화면 크기별 설정", "zh-Hans": "按屏幕尺寸设置", note: "Detail line of that row" },
  size_in_tab_bar: { en: "In the tab bar", ja: "タブバー内", ko: "탭 바에 표시", "zh-Hans": "位于标签栏", note: "Detail line: where the Easy controls buttons stand" },
  size_list: { en: "Workspace list button", ja: "ワークスペース一覧ボタン", ko: "워크스페이스 목록 버튼", "zh-Hans": "工作区列表按钮", note: "Switch row: a button in the tab bar that drops down the list of workspaces" },
  size_new_title: { en: "New screen size", ja: "新しい画面サイズ", ko: "새 화면 크기", "zh-Hans": "新屏幕尺寸", note: "Title of the popup shown when the window gets a size it never had" },
  size_new_body: { en: "%1$s can start with the defaults for its orientation, get its own copy of what is on screen now, or share the settings of %2$s.", ja: "%1$sでは、画面の向きに応じた初期設定を使う、現在の設定をコピーして個別に設定する、%2$sと設定を共有する、のいずれかを選べます。", ko: "%1$s에 화면 방향의 기본값을 쓰거나, 현재 설정을 복사해 따로 설정하거나, %2$s와(과) 설정을 공유할 수 있습니다.", "zh-Hans": "%1$s 可使用该方向的默认设置、复制当前设置后单独设置，或与 %2$s 共用设置。", note: "Popup body. Its three parts match the three buttons. %1$s the new size, e.g. Landscape (800 × 360). %2$s the size used before, e.g. Portrait (360 × 640)", args: ["the new size", "the size used before"] },
  size_new_later: { en: "You can change this later in Settings › Layout.", ja: "設定 › レイアウトで後から変更できます。", ko: "나중에 설정 › 레이아웃에서 변경할 수 있습니다.", "zh-Hans": "之后可在设置 › 布局中更改。", note: "Second paragraph of the popup. Keep the › and use the app's words for Settings and Layout" },
  size_new_same: { en: "Same settings", ja: "設定を共有", ko: "설정 공유", "zh-Hans": "共用设置", note: "Popup button, must be short: use the other size's settings" },
  size_new_own: { en: "Set up separately", ja: "個別に設定", ko: "따로 설정", "zh-Hans": "单独设置", note: "Popup button, must be short: give the new size its own settings" },
  size_new_default: { en: "Use defaults", ja: "初期設定を使う", ko: "기본값으로 사용", "zh-Hans": "使用默认设置", note: "Popup button, must be short: the new size starts with the default layout of its orientation" },
  bay_left: { en: "Left sidebar", ja: "左サイドバー", ko: "왼쪽 사이드바", "zh-Hans": "左侧边栏" },
  bay_right: { en: "Right sidebar", ja: "右サイドバー", ko: "오른쪽 사이드바", "zh-Hans": "右侧边栏" },
  bay_top: { en: "Top bar", ja: "上部バー", ko: "상단바", "zh-Hans": "顶部栏" },
  bay_bottom: { en: "Bottom bar", ja: "下部バー", ko: "하단바", "zh-Hans": "底部栏" },
  bay_use: { en: "Use this bar", ja: "このバーを使う", ko: "이 바 사용", "zh-Hans": "启用此栏", note: "Switch row" },
  bay_width: { en: "Width", ja: "幅", ko: "너비", "zh-Hans": "宽度", note: "Row and list title: width of a sidebar" },
  bay_narrow: { en: "Narrow", ja: "狭い", ko: "좁게", "zh-Hans": "窄" },
  bay_medium: { en: "Medium", ja: "標準", ko: "보통", "zh-Hans": "中等" },
  bay_wide: { en: "Wide", ja: "広い", ko: "넓게", "zh-Hans": "宽" },
  bay_width_limit: { en: "The workspace keeps 160 at least", ja: "ワークスペースの最小幅：160", ko: "워크스페이스 최소 너비 160", "zh-Hans": "工作区最小宽度 160", note: "Second title line of the Width list, when a wider choice is not available because it would leave the workspace too narrow. 160 is a width in the same units as 800 × 360" },
  bay_widgets: { en: "Widgets", ja: "ウィジェット", ko: "위젯", "zh-Hans": "小组件", note: "Group heading: what the bar holds" },
  bay_add: { en: "Add widget", ja: "ウィジェットを追加", ko: "위젯 추가", "zh-Hans": "添加小组件", note: "Row and list title" },
  bay_none: { en: "No widgets", ja: "ウィジェットなし", ko: "위젯 없음", "zh-Hans": "无小组件", note: "A bar with nothing on it" },
  bay_off_reason: { en: "This bar is off", ja: "このバーはオフです", ko: "이 바는 꺼짐 상태입니다", "zh-Hans": "此栏当前为“关”", note: "Reason line" },
  bay_side_only: { en: "Workspaces goes on a sidebar", ja: "ワークスペースはサイドバー専用", ko: "워크스페이스는 사이드바에만 추가 가능", "zh-Hans": "工作区仅可添加到侧边栏", note: "Second title line of the Add widget list on the top or bottom bar, where Workspaces is not available" },
  bay_hidden: { en: "Hidden on this screen size", ja: "この画面サイズでは非表示", ko: "이 화면 크기에서 숨김", "zh-Hans": "在此屏幕尺寸下隐藏", note: "Reason line of the Easy controls widget while it is switched off for the size" },
  bay_logo: { en: "Logo", ja: "ロゴ", ko: "로고", "zh-Hans": "标志", note: "Widget: the Tasty logo, opens the Tasty menu" },
  bay_workspaces: { en: "Workspaces", ja: "ワークスペース", ko: "워크스페이스", "zh-Hans": "工作区", note: "Widget: the list of workspaces" },
  bay_collapse: { en: "Collapse", ja: "折りたたむ", ko: "접기", "zh-Hans": "收起", note: "Button at a bar's end: puts the bar away" },
  bay_open: { en: "Open %1$s", ja: "%1$sを開く", ko: "%1$s 열기", "zh-Hans": "展开 %1$s", note: "Content description of the button that brings a collapsed bar back. %1$s is bay_left, bay_right, bay_top or bay_bottom", args: ["bar name"] },
  bay_open_many: { en: "Open a bar", ja: "バーを開く", ko: "바 열기", "zh-Hans": "展开栏", note: "The same button when several bars are collapsed, and the title of the list it opens" },
  bay_rename_workspace: { en: "Rename workspace", ja: "ワークスペース名を変更", ko: "워크스페이스 이름 바꾸기", "zh-Hans": "重命名工作区", note: "Row of a workspace's menu and title of the popup" },
  bay_toggle_left: { en: "Show or hide left sidebar", ja: "左サイドバーの表示切り替え", ko: "왼쪽 사이드바 표시 전환", "zh-Hans": "切换左侧边栏显示", note: "Action name" },
  bay_toggle_right: { en: "Show or hide right sidebar", ja: "右サイドバーの表示切り替え", ko: "오른쪽 사이드바 표시 전환", "zh-Hans": "切换右侧边栏显示", note: "Action name" },
  bay_toggle_top: { en: "Show or hide top bar", ja: "上部バーの表示切り替え", ko: "상단바 표시 전환", "zh-Hans": "切换顶部栏显示", note: "Action name" },
  bay_toggle_bottom: { en: "Show or hide bottom bar", ja: "下部バーの表示切り替え", ko: "하단바 표시 전환", "zh-Hans": "切换底部栏显示", note: "Action name" },
};

// One string, with its arguments put in. The first argument picks the plural quantity.
export function sz(key, ...args) {
  return szIn("en", key, ...args);
}

// The same string in another language. Falls back to en.
export function szIn(lang, key, ...args) {
  const entry = SZ_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  return fill(pick(entry[lang] || entry.en, args[0]), args);
}
