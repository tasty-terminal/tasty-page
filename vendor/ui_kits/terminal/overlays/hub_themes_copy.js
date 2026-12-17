// Tasty UI kit — copy of the Tasty Hub themes area in Settings › Appearance › Theme and the setup wizard's Appearance step
// (2026-12-17). Values for tasty lang/*.toml, section [hub.themes]. Written by Codex (en, ko, ja, zh-Hans; zh-Hans follows
// i18n/zh-Hans/glossary.json) and checked by script (placeholder count, final periods on sentences, none on fragments).
// Send changes back to Codex rather than editing a value by hand.
// "{}" is the one placeholder: install_failed and update_failed take a whole hub.themes.reason_* sentence, remove_failed
// takes the error text of the operating system. load_failed is a title with the reason on its own line, so it has none.

export const HUB_THEMES_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const HUB_THEMES_COPY = {
  "hub.themes.title": {"en": "Themes on Tasty Hub", "ko": "Tasty Hub 테마", "ja": "Tasty Hubのテーマ", "zh-Hans": "Tasty Hub 上的主题"},
  "hub.themes.intro": {"en": "Find and install themes shared by others. Tasty connects to Tasty Hub only after you press the button.", "ko": "다른 사용자가 공유한 테마를 찾아 설치할 수 있습니다. 버튼을 누른 후에만 Tasty Hub에 연결합니다.", "ja": "他のユーザーが共有したテーマを探してインストールできます。ボタンを押してから初めてTasty Hubに接続します。", "zh-Hans": "可以查找并安装其他用户分享的主题。只有按下按钮后，Tasty 才会连接到 Tasty Hub。"},
  "hub.themes.find": {"en": "Find themes on Tasty Hub", "ko": "Tasty Hub에서 테마 찾기", "ja": "Tasty Hubでテーマを検索", "zh-Hans": "在 Tasty Hub 上查找主题"},
  "hub.themes.search_placeholder": {"en": "Press Enter to search", "ko": "Enter 키로 검색", "ja": "Enterキーで検索", "zh-Hans": "按 Enter 键搜索"},
  "hub.themes.loading": {"en": "Loading themes…", "ko": "테마 불러오는 중…", "ja": "テーマを読み込み中…", "zh-Hans": "正在加载主题…"},
  "hub.themes.no_match_title": {"en": "No matching themes", "ko": "검색 결과 없음", "ja": "該当するテーマなし", "zh-Hans": "没有匹配的主题"},
  "hub.themes.no_match_hint": {"en": "Try a different search term.", "ko": "다른 검색어를 입력하세요.", "ja": "別のキーワードで検索してください。", "zh-Hans": "请换个关键词搜索。"},
  "hub.themes.empty_title": {"en": "No themes on Tasty Hub yet", "ko": "아직 Tasty Hub에 등록된 테마 없음", "ja": "Tasty Hubにまだテーマなし", "zh-Hans": "Tasty Hub 上暂无主题"},
  "hub.themes.load_failed": {"en": "Could not load themes", "ko": "테마 목록 불러오기 실패", "ja": "テーマ一覧の読み込みに失敗", "zh-Hans": "无法加载主题列表"},
  "hub.themes.try_again": {"en": "Try again", "ko": "다시 시도", "ja": "再試行", "zh-Hans": "重试"},
  "hub.themes.previous_page": {"en": "Previous page", "ko": "이전 페이지", "ja": "前のページ", "zh-Hans": "上一页"},
  "hub.themes.next_page": {"en": "Next page", "ko": "다음 페이지", "ja": "次のページ", "zh-Hans": "下一页"},
  "hub.themes.install": {"en": "Install", "ko": "설치", "ja": "インストール", "zh-Hans": "安装"},
  "hub.themes.installing": {"en": "Installing…", "ko": "설치 중…", "ja": "インストール中…", "zh-Hans": "正在安装…"},
  "hub.themes.update": {"en": "Update", "ko": "업데이트", "ja": "更新", "zh-Hans": "更新"},
  "hub.themes.updating": {"en": "Updating…", "ko": "업데이트 중…", "ja": "更新中…", "zh-Hans": "正在更新…"},
  "hub.themes.remove": {"en": "Remove", "ko": "제거", "ja": "削除", "zh-Hans": "移除"},
  "hub.themes.installed": {"en": "Installed", "ko": "설치됨", "ja": "インストール済み", "zh-Hans": "已安装"},
  "hub.themes.in_use": {"en": "In use", "ko": "사용 중", "ja": "使用中", "zh-Hans": "使用中"},
  "hub.themes.in_use_hint": {"en": "You cannot remove the theme in use. Select another theme first.", "ko": "사용 중인 테마는 제거할 수 없습니다. 먼저 다른 테마를 선택하세요.", "ja": "使用中のテーマは削除できません。先に別のテーマを選択してください。", "zh-Hans": "无法移除正在使用的主题。请先选择其他主题。"},
  "hub.themes.install_failed": {"en": "Could not install the theme. {}", "ko": "테마를 설치하지 못했습니다. {}", "ja": "テーマをインストールできませんでした。{}", "zh-Hans": "无法安装主题。{}"},
  "hub.themes.update_failed": {"en": "Could not update the theme. {}", "ko": "테마를 업데이트하지 못했습니다. {}", "ja": "テーマを更新できませんでした。{}", "zh-Hans": "无法更新主题。{}"},
  "hub.themes.remove_failed": {"en": "Could not remove the theme. {}", "ko": "테마를 제거하지 못했습니다. {}", "ja": "テーマを削除できませんでした。{}", "zh-Hans": "无法移除主题。{}"},
  "hub.themes.reason_unreachable": {"en": "Tasty Hub is unreachable.", "ko": "Tasty Hub에 연결할 수 없습니다.", "ja": "Tasty Hubに接続できません。", "zh-Hans": "无法连接到 Tasty Hub。"},
  "hub.themes.reason_server": {"en": "Tasty Hub returned a server error.", "ko": "Tasty Hub에서 서버 오류가 발생했습니다.", "ja": "Tasty Hubでサーバーエラーが発生しました。", "zh-Hans": "Tasty Hub 返回了服务器错误。"},
  "hub.themes.reason_mismatch": {"en": "The downloaded file does not match the file recorded on Tasty Hub.", "ko": "다운로드한 파일이 Tasty Hub에 등록된 파일과 다릅니다.", "ja": "ダウンロードしたファイルがTasty Hubに登録されたファイルと一致しません。", "zh-Hans": "下载的文件与 Tasty Hub 记录的文件不一致。"},
  "hub.themes.reason_unreadable": {"en": "This version of Tasty cannot read this theme.", "ko": "현재 Tasty 버전에서는 이 테마를 읽을 수 없습니다.", "ja": "このバージョンのTastyでは、このテーマを読み込めません。", "zh-Hans": "当前版本的 Tasty 无法读取此主题。"},
  "hub.themes.reason_write": {"en": "The theme file cannot be saved on this computer.", "ko": "이 컴퓨터에 테마 파일을 저장할 수 없습니다.", "ja": "このコンピューターにテーマファイルを保存できません。", "zh-Hans": "无法将主题文件保存到本机。"},
};

// The value of hub.themes.<name> in lang (en when the language has none), its "{}" taking arg.
export function ht(name, lang = "en", arg) {
  const row = HUB_THEMES_COPY["hub.themes." + name];
  if (!row) return name;
  const text = row[lang] ?? row.en;
  return arg === undefined ? text : text.replace("{}", () => String(arg));
}
