// Tasty UI kit — copy of plugins on Tasty Hub: the Tasty Hub tab and the update check of the Plugins window (2026-12-28).
// Values for tasty lang/*.toml, section [hub.plugins]. Written by Codex (en, ko, ja, zh-Hans; zh-Hans follows
// i18n/zh-Hans/glossary.json) and checked by script (placeholder count, final periods on sentences, none on fragments).
// Send changes back to Codex rather than editing a value by hand.
// "{}" is the one placeholder kind, filled in order: install_failed, update_failed, external_read_failed and check_failed take a whole
// hub.plugins.reason_* sentence, the toasts a plugin name, target a Tasty version (major.minor), updates_found a count,
// version_warn_body the plugin's Tasty version and then the running one. load_failed is a title with the reason on its own
// line, so it has none. The setup wizard's plugin step draws the same keys where the words are the same.

export const HUB_PLUGINS_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const HUB_PLUGINS_COPY = {
  "hub.plugins.title": {"en": "Plugins on Tasty Hub", "ko": "Tasty Hub 플러그인", "ja": "Tasty Hubのプラグイン", "zh-Hans": "Tasty Hub 上的插件"},
  "hub.plugins.intro": {"en": "Find and install plugins. Tasty connects to Tasty Hub only after you press the button.", "ko": "플러그인을 찾아 설치할 수 있습니다. 버튼을 누른 후에만 Tasty Hub에 연결합니다.", "ja": "プラグインを探してインストールできます。ボタンを押してから初めてTasty Hubに接続します。", "zh-Hans": "可以查找并安装插件。只有按下按钮后，Tasty 才会连接到 Tasty Hub。"},
  "hub.plugins.find": {"en": "Find plugins on Tasty Hub", "ko": "Tasty Hub에서 플러그인 찾기", "ja": "Tasty Hubでプラグインを検索", "zh-Hans": "在 Tasty Hub 上查找插件"},
  "hub.plugins.search_placeholder": {"en": "Press Enter to search", "ko": "Enter 키로 검색", "ja": "Enterキーで検索", "zh-Hans": "按 Enter 键搜索"},
  "hub.plugins.loading": {"en": "Loading plugins…", "ko": "플러그인 불러오는 중…", "ja": "プラグインを読み込み中…", "zh-Hans": "正在加载插件…"},
  "hub.plugins.no_match_title": {"en": "No matching plugins", "ko": "검색 결과 없음", "ja": "該当するプラグインなし", "zh-Hans": "没有匹配的插件"},
  "hub.plugins.no_match_hint": {"en": "Try a different search term.", "ko": "다른 검색어를 입력하세요.", "ja": "別のキーワードで検索してください。", "zh-Hans": "请换个关键词搜索。"},
  "hub.plugins.empty_title": {"en": "No plugins on Tasty Hub yet", "ko": "아직 Tasty Hub에 등록된 플러그인 없음", "ja": "Tasty Hubにまだプラグインなし", "zh-Hans": "Tasty Hub 上暂无插件"},
  "hub.plugins.load_failed": {"en": "Could not load plugins", "ko": "플러그인 목록 불러오기 실패", "ja": "プラグイン一覧の読み込みに失敗", "zh-Hans": "无法加载插件列表"},
  "hub.plugins.offline_note": {"en": "Installed plugins keep working, and you can still add plugins from a folder.", "ko": "설치된 플러그인은 계속 작동하며 폴더에서 플러그인을 추가할 수도 있습니다.", "ja": "インストール済みのプラグインは引き続き動作し、フォルダーからプラグインを追加することもできます。", "zh-Hans": "已安装的插件会继续运行，仍可从文件夹添加插件。"},
  "hub.plugins.try_again": {"en": "Try again", "ko": "다시 시도", "ja": "再試行", "zh-Hans": "重试"},
  "hub.plugins.previous_page": {"en": "Previous page", "ko": "이전 페이지", "ja": "前のページ", "zh-Hans": "上一页"},
  "hub.plugins.next_page": {"en": "Next page", "ko": "다음 페이지", "ja": "次のページ", "zh-Hans": "下一页"},
  "hub.plugins.external_install": {"en": "Install from link", "ko": "외부 링크로 설치", "ja": "外部からインストール", "zh-Hans": "从外部安装"},
  "hub.plugins.external_reading": {"en": "Loading details…", "ko": "상세 정보 불러오는 중…", "ja": "詳細を読み込み中…", "zh-Hans": "正在加载详情…"},
  "hub.plugins.external_read_failed": {"en": "Couldn't load plugin details. {}", "ko": "플러그인 상세 정보를 불러오지 못했습니다. {}", "ja": "プラグインの詳細を読み込めませんでした。{}", "zh-Hans": "无法加载插件详情。{}"},
  "hub.plugins.external_title": {"en": "Uncertified plugin", "ko": "미인증 플러그인", "ja": "未認証のプラグイン", "zh-Hans": "未认证插件"},
  "hub.plugins.external_risk": {"en": "This plugin may be malicious and could steal or delete your files.", "ko": "이 플러그인에는 파일을 훔치거나 삭제하는 악성 코드가 포함되어 있을 수 있습니다.", "ja": "このプラグインには、ファイルを盗んだり削除したりする悪意のあるコードが含まれている可能性があります。", "zh-Hans": "此插件可能含有恶意代码，可能会窃取或删除文件。"},
  "hub.plugins.external_verification": {"en": "Tasty Hub does not host or verify this file.", "ko": "Tasty Hub는 이 파일을 호스팅하거나 검증하지 않습니다.", "ja": "Tasty Hub はこのファイルのホスティングも検証も行いません。", "zh-Hans": "Tasty Hub 不托管此文件，也不对其进行验证。"},
  "hub.plugins.external_approval": {"en": "Continuing here does not replace approval from your operating system.", "ko": "여기서 계속 진행해도 운영 체제의 승인은 별도로 받아야 합니다.", "ja": "ここで続行しても、OS の承認は別途必要です。", "zh-Hans": "在此继续操作不能代替操作系统的批准。"},
  "hub.plugins.external_publisher": {"en": "Publisher", "ko": "게시자", "ja": "発行元", "zh-Hans": "发布者"},
  "hub.plugins.external_id": {"en": "Plugin ID", "ko": "플러그인 ID", "ja": "プラグイン ID", "zh-Hans": "插件 ID"},
  "hub.plugins.external_version": {"en": "Version", "ko": "버전", "ja": "バージョン", "zh-Hans": "版本"},
  "hub.plugins.external_host": {"en": "Source host", "ko": "출처 호스트", "ja": "配布元ホスト", "zh-Hans": "来源主机"},
  "hub.plugins.external_url": {"en": "Full URL", "ko": "전체 URL", "ja": "完全な URL", "zh-Hans": "完整 URL"},
  "hub.plugins.external_continue": {"en": "Continue", "ko": "계속", "ja": "続行", "zh-Hans": "继续"},
  "hub.plugins.external_missing": {"en": "The publisher did not provide an external link.", "ko": "게시자가 외부 링크를 제공하지 않았습니다.", "ja": "発行元が外部リンクを提供していません。", "zh-Hans": "发布者未提供外部链接。"},
  "hub.plugins.external_invalid": {"en": "This external link cannot be used. A valid HTTPS URL is required.", "ko": "이 외부 링크를 사용할 수 없습니다. 유효한 HTTPS URL이 필요합니다.", "ja": "この外部リンクは使用できません。有効な HTTPS URL が必要です。", "zh-Hans": "无法使用此外部链接。必须提供有效的 HTTPS URL。"},
  "hub.plugins.install": {"en": "Install", "ko": "설치", "ja": "インストール", "zh-Hans": "安装"},
  "hub.plugins.update": {"en": "Update", "ko": "업데이트", "ja": "更新", "zh-Hans": "更新"},
  "hub.plugins.downloading": {"en": "Downloading…", "ko": "다운로드 중…", "ja": "ダウンロード中…", "zh-Hans": "正在下载…"},
  "hub.plugins.installed": {"en": "Installed", "ko": "설치됨", "ja": "インストール済み", "zh-Hans": "已安装"},
  "hub.plugins.update_available": {"en": "Update available", "ko": "업데이트 있음", "ja": "更新あり", "zh-Hans": "有可用更新"},
  "hub.plugins.target": {"en": "For Tasty {}", "ko": "Tasty {}용", "ja": "Tasty {}向け", "zh-Hans": "适用于 Tasty {}"},
  "hub.plugins.install_failed": {"en": "Could not install the plugin. {}", "ko": "플러그인을 설치하지 못했습니다. {}", "ja": "プラグインをインストールできませんでした。{}", "zh-Hans": "无法安装插件。{}"},
  "hub.plugins.update_failed": {"en": "Could not update the plugin. {}", "ko": "플러그인을 업데이트하지 못했습니다. {}", "ja": "プラグインを更新できませんでした。{}", "zh-Hans": "无法更新插件。{}"},
  "hub.plugins.reason_unreachable": {"en": "Tasty Hub is unreachable.", "ko": "Tasty Hub에 연결할 수 없습니다.", "ja": "Tasty Hubに接続できません。", "zh-Hans": "无法连接到 Tasty Hub。"},
  "hub.plugins.reason_server": {"en": "Tasty Hub returned a server error.", "ko": "Tasty Hub에서 서버 오류가 발생했습니다.", "ja": "Tasty Hubでサーバーエラーが発生しました。", "zh-Hans": "Tasty Hub 返回了服务器错误。"},
  "hub.plugins.reason_mismatch": {"en": "The downloaded file does not match the hash from Tasty Hub, so it was not installed.", "ko": "다운로드한 파일의 해시가 Tasty Hub에서 제공한 해시와 일치하지 않아 설치하지 않았습니다.", "ja": "ダウンロードしたファイルのハッシュ値がTasty Hubから取得したハッシュ値と一致しないため、インストールしませんでした。", "zh-Hans": "下载文件的哈希值与 Tasty Hub 提供的哈希值不一致，因此未安装。"},
  "hub.plugins.reason_write": {"en": "The plugin file cannot be saved on this computer.", "ko": "이 컴퓨터에 플러그인 파일을 저장할 수 없습니다.", "ja": "このコンピューターにプラグインファイルを保存できません。", "zh-Hans": "无法将插件文件保存到本机。"},
  "hub.plugins.installed_toast": {"en": "Installed {}", "ko": "{} 설치 완료", "ja": "{}をインストール済み", "zh-Hans": "已安装 {}"},
  "hub.plugins.updated_toast": {"en": "Updated {}", "ko": "{} 업데이트 완료", "ja": "{}を更新済み", "zh-Hans": "已更新 {}"},
  "hub.plugins.version_warn_title": {"en": "Made for a different Tasty version", "ko": "다른 Tasty 버전용 플러그인", "ja": "別のバージョンのTasty向けのプラグイン", "zh-Hans": "适用于其他版本的 Tasty"},
  "hub.plugins.version_warn_body": {"en": "This plugin is made for Tasty {}. You are running Tasty {}, so it may not work correctly.", "ko": "이 플러그인은 Tasty {}용입니다. 현재 사용 중인 Tasty {}에서는 제대로 작동하지 않을 수 있습니다.", "ja": "このプラグインはTasty {}向けに作られています。現在使用しているTasty {}では正しく動作しない可能性があります。", "zh-Hans": "此插件适用于 Tasty {}。当前运行的是 Tasty {}，插件可能无法正常工作。"},
  "hub.plugins.install_anyway": {"en": "Install anyway", "ko": "그래도 설치", "ja": "そのままインストール", "zh-Hans": "仍然安装"},
  "hub.plugins.update_anyway": {"en": "Update anyway", "ko": "그래도 업데이트", "ja": "そのまま更新", "zh-Hans": "仍然更新"},
  "hub.plugins.check_updates": {"en": "Check for updates", "ko": "업데이트 확인", "ja": "更新を確認", "zh-Hans": "检查更新"},
  "hub.plugins.checking": {"en": "Checking…", "ko": "확인 중…", "ja": "確認中…", "zh-Hans": "正在检查…"},
  "hub.plugins.up_to_date": {"en": "No new versions on Tasty Hub.", "ko": "Tasty Hub에 새 버전이 없습니다.", "ja": "Tasty Hubに新しいバージョンはありません。", "zh-Hans": "Tasty Hub 上没有新版本。"},
  "hub.plugins.updates_found": {"en": "Updates available: {}", "ko": "사용 가능한 업데이트: {}개", "ja": "利用可能な更新：{}件", "zh-Hans": "可用更新：{} 个"},
  "hub.plugins.check_failed": {"en": "Could not check for updates. {}", "ko": "업데이트를 확인하지 못했습니다. {}", "ja": "更新を確認できませんでした。{}", "zh-Hans": "无法检查更新。{}"},
  "hub.plugins.update_tag": {"en": "update", "ko": "업데이트", "ja": "更新", "zh-Hans": "更新"},
};

// Existing app keys the hub list shows unchanged, letter for letter from the app's lang files. Not new keys.
const REUSED = {
  "about.close": {"en": "Close", "ko": "닫기", "ja": "閉じる", "zh-Hans": "关闭"},
  "button.cancel": {"en": "Cancel", "ko": "취소", "ja": "キャンセル", "zh-Hans": "取消"},
  "plugins.uninstall": {"en": "Uninstall", "ko": "제거", "ja": "削除", "zh-Hans": "卸载"},
  "plugins.uninstall_confirm_title": {"en": "Uninstall {}?", "ko": "{} 플러그인을 제거할까요?", "ja": "{} を削除しますか？", "zh-Hans": "卸载 {}？"},
  "plugins.uninstall_note": {"en": "Its files are removed. Settings stay until you delete them.", "ko": "플러그인 파일이 삭제됩니다. 설정은 직접 지울 때까지 남습니다.", "ja": "ファイルは削除されます。設定は自分で消すまで残ります。", "zh-Hans": "将删除插件文件。设置会保留，直到手动删除。"},
};

const fill = (row, lang, args) => { let i = 0; return (row[lang] ?? row.en).replace(/\{\}/g, () => (i < args.length ? String(args[i++]) : "{}")); };

// The value of hub.plugins.<name> in lang (en when the language has none), each "{}" taking the next argument.
export function hp(name, lang = "en", ...args) {
  const row = HUB_PLUGINS_COPY["hub.plugins." + name];
  return row ? fill(row, lang, args) : name;
}
export const hpReused = (key, lang = "en", ...args) => (REUSED[key] ? fill(REUSED[key], lang, args) : key);
