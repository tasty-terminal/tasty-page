// Copy for the Settings window's Appearance › Bars and Appearance › Toolbars sections and the Display section's UI scale
// note. Values for tasty lang/*.toml under [settings.appearance], [settings.bars] and [settings.toolbars]. en is the
// source; ko, ja and zh-Hans were written by Codex (zh-Hans terms from i18n/zh-Hans/glossary.json).
// Names the app already has keep their keys and are not repeated here: Tools (sidebar.tools_button), Collapse
// (sidebar.collapse_button), Plugins, Settings, UI Scale (settings.appearance.ui_scale_label), and Runtime error
// (plugins.attn_health_label, the stopped plugin widget).
export const SETTINGS_BARS_COPY = {
  "settings.appearance.ui_scale_note": {"en": "Scales what is inside every bar (the sidebars, the top bar and the bottom bar): text, icons and spacing. A sidebar keeps its width step, set in Bars, at every scale; the top and bottom bars grow taller with it. The title bar, tabs, panes and dialogs are unaffected; terminal text size is set separately under Appearance › General › Font size. UI scale has no keyboard shortcut — change it here.", "ko": "사이드바, 상단바, 하단바 안의 텍스트, 아이콘, 간격을 확대하거나 축소합니다. 사이드바는 배율과 관계없이 ‘바’에서 선택한 너비 단계를 유지하고, 상단바와 하단바의 높이는 배율에 따라 달라집니다. 제목 표시줄, 탭, 페인, 대화 상자에는 적용되지 않습니다. 터미널 글꼴 크기는 외관 › 일반 › 글꼴 크기에서 따로 설정합니다. UI 배율에는 단축키가 없으며 여기에서 변경합니다.", "ja": "サイドバー、上部バー、下部バー内のテキスト、アイコン、間隔を拡大・縮小します。サイドバーは倍率にかかわらず「バー」で選んだ幅を維持し、上部バーと下部バーの高さは倍率に応じて変わります。タイトルバー、タブ、ペイン、ダイアログには影響しません。ターミナルの文字サイズは外観 › 一般 › フォントサイズで別途設定します。UIスケールにショートカットはありません。ここで変更します。", "zh-Hans": "缩放侧边栏、顶部栏和底部栏内的文字、图标和间距。侧边栏始终采用在「栏」中选定的宽度档位，顶部栏和底部栏的高度随缩放比例变化。标题栏、标签页、窗格和对话框不受影响。终端字体大小在外观 › 常规 › 字体大小中单独设置。界面缩放没有快捷键，在此处调整。"},
};

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function barsCopy(key, lang = "en", ...args) {
  const row = SETTINGS_BARS_COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
