// Copy for the Settings window's Appearance › Bars and Appearance › Toolbars sections and the Display section's UI scale
// note. Values for tasty lang/*.toml under [settings.appearance], [settings.bars] and [settings.toolbars]. en is the
// source; ko, ja and zh-Hans were written by Codex (zh-Hans terms from i18n/zh-Hans/glossary.json).
// Names the app already has keep their keys and are not repeated here: Tools (sidebar.tools_button), Collapse
// (sidebar.collapse_button), Plugins, Settings, UI Scale (settings.appearance.ui_scale_label), and Runtime error
// (plugins.attn_health_label, the stopped plugin widget).
export const SETTINGS_BARS_COPY = {
  "settings.appearance.subtab.bars": {"en": "Bars", "ko": "바", "ja": "バー", "zh-Hans": "栏"},
  "settings.appearance.subtab.toolbars": {"en": "Toolbars", "ko": "도구 모음", "ja": "ツールバー", "zh-Hans": "工具栏"},
  "settings.appearance.ui_scale_note": {"en": "Scales what is inside every bar (the sidebars, the top bar and the bottom bar), including text, icons and spacing. A sidebar keeps its width step, set in Bars, at every scale, and the top and bottom bars grow taller with it. The title bar, tabs and panes are unaffected. When the UI scale changes, the settings window and the quit confirmation window stay the same size, and their contents scale accordingly. In-app popups and dialogs scale in size and content. Popups with a set size, like the file chooser, keep it. Terminal text size is set separately under Appearance › General › Font size. UI scale has no keyboard shortcut — change it here.", "ko": "사이드바, 상단바, 하단바 안의 텍스트, 아이콘, 간격을 확대하거나 축소합니다. 사이드바는 배율과 관계없이 ‘바’에서 선택한 너비 단계를 유지하고, 상단바와 하단바의 높이는 배율에 따라 달라집니다. 제목 표시줄, 탭, 페인에는 적용되지 않습니다. UI 배율을 바꿔도 설정 윈도우와 종료 확인 윈도우의 크기는 그대로이며, 내부 UI는 배율에 따라 확대되거나 축소됩니다. 앱 내 팝업과 대화 상자는 크기와 내부 UI가 배율에 따라 바뀝니다. 파일 선택처럼 크기가 따로 정해진 팝업은 크기를 유지합니다. 터미널 글꼴 크기는 외관 › 일반 › 글꼴 크기에서 따로 설정합니다. UI 배율에는 단축키가 없으며 여기에서 변경합니다.", "ja": "サイドバー、上部バー、下部バー内のテキスト、アイコン、間隔を拡大・縮小します。サイドバーは倍率にかかわらず「バー」で選んだ幅を維持し、上部バーと下部バーの高さは倍率に応じて変わります。タイトルバー、タブ、ペインには影響しません。UIスケールを変えても、設定ウィンドウと終了確認ウィンドウのサイズは変わらず、内部のUIは倍率に応じて拡大・縮小します。アプリ内のポップアップとダイアログは、サイズも内部のUIも倍率に応じて拡大・縮小します。ファイル選択など、サイズが個別に決まっているポップアップはそのサイズを維持します。ターミナルの文字サイズは外観 › 一般 › フォントサイズで別途設定します。UIスケールにショートカットはありません。ここで変更します。", "zh-Hans": "缩放侧边栏、顶部栏和底部栏内的文字、图标和间距。侧边栏始终采用在「栏」中选定的宽度档位，顶部栏和底部栏的高度随缩放比例变化。标题栏、标签页和窗格不受影响。调整界面缩放时，设置窗口和退出确认窗口的大小不变，内部界面随之缩放。应用内弹窗和对话框的大小与内部界面均随缩放比例变化。文件选择等单独设定大小的弹窗保持原有大小。终端字体大小在外观 › 常规 › 字体大小中单独设置。界面缩放没有快捷键，在此处调整。"},
  "settings.bars.picture": {"en": "Main window", "ko": "메인 윈도우", "ja": "メインウィンドウ", "zh-Hans": "主窗口"},
  "settings.bars.hint": {"en": "Choose an edge in the picture to edit its bar. A corner button gives that corner to the other bar.", "ko": "그림에서 가장자리를 선택해 해당 바를 편집합니다. 모서리 버튼을 누르면 해당 모서리가 맞닿은 다른 바에 할당됩니다.", "ja": "図の辺を選ぶと、その辺のバーを編集できます。角のボタンを押すと、その角が隣のバーに割り当てられます。", "zh-Hans": "选择示意图中的一条边，编辑对应的栏。点击角落的按钮，将该角分配给相邻的另一栏。"},
  "settings.bars.edge_left": {"en": "Left sidebar", "ko": "왼쪽 사이드바", "ja": "左サイドバー", "zh-Hans": "左侧边栏"},
  "settings.bars.edge_right": {"en": "Right sidebar", "ko": "오른쪽 사이드바", "ja": "右サイドバー", "zh-Hans": "右侧边栏"},
  "settings.bars.edge_top": {"en": "Top bar", "ko": "상단바", "ja": "上部バー", "zh-Hans": "顶部栏"},
  "settings.bars.edge_bottom": {"en": "Bottom bar", "ko": "하단바", "ja": "下部バー", "zh-Hans": "底部栏"},
  "settings.bars.edge_off": {"en": "Off", "ko": "꺼짐", "ja": "オフ", "zh-Hans": "关闭"},
  "settings.bars.use_bar": {"en": "Use this bar:", "ko": "이 바 사용:", "ja": "このバーを使用：", "zh-Hans": "启用此栏："},
  "settings.bars.width": {"en": "Width:", "ko": "너비:", "ja": "幅：", "zh-Hans": "宽度："},
  "settings.bars.width_narrow": {"en": "Narrow", "ko": "좁게", "ja": "狭い", "zh-Hans": "窄"},
  "settings.bars.width_medium": {"en": "Medium", "ko": "보통", "ja": "標準", "zh-Hans": "中等"},
  "settings.bars.width_wide": {"en": "Wide", "ko": "넓게", "ja": "広い", "zh-Hans": "宽"},
  "settings.bars.widgets": {"en": "Widgets", "ko": "위젯", "ja": "ウィジェット", "zh-Hans": "小组件"},
  "settings.bars.widget_logo": {"en": "Logo", "ko": "로고", "ja": "ロゴ", "zh-Hans": "标志"},
  "settings.bars.widget_workspaces": {"en": "Workspaces", "ko": "워크스페이스", "ja": "ワークスペース", "zh-Hans": "工作区"},
  "settings.bars.widget_notifications": {"en": "Notifications", "ko": "알림", "ja": "通知", "zh-Hans": "通知"},
  "settings.bars.widget_toolbar": {"en": "Toolbar {}", "ko": "도구 모음 {}", "ja": "ツールバー {}", "zh-Hans": "工具栏 {}"},
  "settings.bars.length": {"en": "Length", "ko": "길이", "ja": "長さ", "zh-Hans": "长度"},
  "settings.bars.length_fill": {"en": "Fill", "ko": "채우기", "ja": "空きを埋める", "zh-Hans": "填充"},
  "settings.bars.length_fixed": {"en": "Fixed", "ko": "고정", "ja": "固定", "zh-Hans": "固定"},
  "settings.bars.move_up": {"en": "Move up", "ko": "위로 이동", "ja": "上へ移動", "zh-Hans": "上移"},
  "settings.bars.move_down": {"en": "Move down", "ko": "아래로 이동", "ja": "下へ移動", "zh-Hans": "下移"},
  "settings.bars.move_to": {"en": "Move to", "ko": "다른 바로 이동", "ja": "別のバーへ移動", "zh-Hans": "移至其他栏"},
  "settings.bars.remove": {"en": "Remove", "ko": "제거", "ja": "削除", "zh-Hans": "移除"},
  "settings.bars.add_widget": {"en": "Add widget", "ko": "위젯 추가", "ja": "ウィジェットを追加", "zh-Hans": "添加小组件"},
  "settings.bars.no_widgets": {"en": "No widgets on this bar.", "ko": "이 바에 위젯이 없습니다.", "ja": "このバーにウィジェットはありません。", "zh-Hans": "此栏没有小组件。"},
  "settings.bars.bar_off": {"en": "This bar is off. Turn it on to place widgets on it.", "ko": "이 바가 꺼져 있습니다. 위젯을 배치하려면 바를 켜세요.", "ja": "このバーはオフです。ウィジェットを配置するには、バーをオンにしてください。", "zh-Hans": "此栏已关闭。启用后可在此栏放置小组件。"},
  "settings.bars.reason_sidebars_only": {"en": "Sidebars only", "ko": "사이드바에만 배치 가능", "ja": "サイドバーにのみ配置可能", "zh-Hans": "仅可放置在侧边栏"},
  "settings.bars.reason_bar_off": {"en": "This bar is off", "ko": "이 바가 꺼져 있음", "ja": "このバーはオフ", "zh-Hans": "此栏已关闭"},
  "settings.bars.reason_placed": {"en": "Already placed", "ko": "이미 배치됨", "ja": "配置済み", "zh-Hans": "已放置"},
  "settings.bars.corner_tl": {"en": "Top-left corner", "ko": "왼쪽 위 모서리", "ja": "左上の角", "zh-Hans": "左上角"},
  "settings.bars.corner_tr": {"en": "Top-right corner", "ko": "오른쪽 위 모서리", "ja": "右上の角", "zh-Hans": "右上角"},
  "settings.bars.corner_bl": {"en": "Bottom-left corner", "ko": "왼쪽 아래 모서리", "ja": "左下の角", "zh-Hans": "左下角"},
  "settings.bars.corner_br": {"en": "Bottom-right corner", "ko": "오른쪽 아래 모서리", "ja": "右下の角", "zh-Hans": "右下角"},
  "settings.bars.corner_taken_by": {"en": "Taken by {}", "ko": "{}에 할당됨", "ja": "{}に割り当て済み", "zh-Hans": "已分配给 {}"},
  "settings.bars.corner_give": {"en": "Give to {}", "ko": "{}에 할당", "ja": "{}に割り当てる", "zh-Hans": "分配给 {}"},
  "settings.toolbars.toolbar": {"en": "Toolbar:", "ko": "도구 모음:", "ja": "ツールバー：", "zh-Hans": "工具栏："},
  "settings.toolbars.preview": {"en": "Preview", "ko": "미리보기", "ja": "プレビュー", "zh-Hans": "预览"},
  "settings.toolbars.items": {"en": "Items", "ko": "항목", "ja": "項目", "zh-Hans": "项目"},
  "settings.toolbars.add_item": {"en": "Add item", "ko": "항목 추가", "ja": "項目を追加", "zh-Hans": "添加项目"},
  "settings.toolbars.kind_menu": {"en": "Menu", "ko": "메뉴", "ja": "メニュー", "zh-Hans": "菜单"},
  "settings.toolbars.reason_in_toolbar": {"en": "Already in this toolbar", "ko": "이 도구 모음에 이미 있음", "ja": "このツールバーに追加済み", "zh-Hans": "已在此工具栏中"},
  "settings.toolbars.no_items": {"en": "No items in this toolbar.", "ko": "이 도구 모음에 항목이 없습니다.", "ja": "このツールバーに項目はありません。", "zh-Hans": "此工具栏没有项目。"},
  "settings.toolbars.no_toolbars": {"en": "No toolbar is placed. Add one to a bar in Bars.", "ko": "배치된 도구 모음이 없습니다. ‘바’에서 원하는 바에 도구 모음을 추가하세요.", "ja": "配置されたツールバーはありません。「バー」で任意のバーにツールバーを追加してください。", "zh-Hans": "尚未放置工具栏。在「栏」中将工具栏添加到所选的栏。"},
};

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function barsCopy(key, lang = "en", ...args) {
  const row = SETTINGS_BARS_COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
