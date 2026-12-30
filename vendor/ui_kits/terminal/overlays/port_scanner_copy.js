// Tasty UI kit — copy of the Ports popup (2026-12-30). Values for tasty lang/*.toml, section [port_scanner]. Written by
// Codex (en, ko, ja, zh-Hans; zh-Hans follows i18n/zh-Hans/glossary.json). Send changes back to Codex rather than editing a
// value by hand. Keys are the proposed app keys. The popup's other words (Filter…, the column names, Copy address) did not
// change and stay in port_scanner.jsx.
// {} is a port, an address with its port, or a count, as each value reads. A key ending in _one is the value for exactly 1.

export const PORT_SCANNER_COPY = {
  "port_scanner.tools_menu_item": {"en": "Ports…", "ko": "포트…", "ja": "ポート…", "zh-Hans": "端口…"},
  "port_scanner.title": {"en": "Ports", "ko": "포트", "ja": "ポート", "zh-Hans": "端口"},
  "port_scanner.tab_favorites": {"en": "Favorites", "ko": "즐겨찾기", "ja": "お気に入り", "zh-Hans": "收藏夹"},
  "port_scanner.tab_tasty": {"en": "Ports in Tasty terminals", "ko": "Tasty에서 동작 중인 포트", "ja": "Tastyで使用中のポート", "zh-Hans": "Tasty 终端中的端口"},
  "port_scanner.tab_all": {"en": "All ports", "ko": "전체 포트", "ja": "すべてのポート", "zh-Hans": "全部端口"},
  "port_scanner.tabs_label": {"en": "Port views", "ko": "포트 목록 선택", "ja": "ポート一覧の切り替え", "zh-Hans": "端口视图"},
  "port_scanner.add_placeholder": {"en": "Port number", "ko": "포트 번호", "ja": "ポート番号", "zh-Hans": "端口号"},
  "port_scanner.add_button": {"en": "Add", "ko": "추가", "ja": "追加", "zh-Hans": "添加"},
  "port_scanner.add_hint_range": {"en": "Enter a port number from 1 to 65535. The server doesn’t need to be running.", "ko": "서버를 시작하기 전에도 1~65535 범위의 포트 번호를 추가할 수 있습니다.", "ja": "サーバーの起動前でも、1～65535のポート番号を追加できます。", "zh-Hans": "输入 1 到 65535 之间的端口号。服务器未启动也可以添加。"},
  "port_scanner.add_invalid": {"en": "Enter a whole number from 1 to 65535.", "ko": "1 이상 65535 이하의 정수를 입력하세요.", "ja": "1以上65535以下の整数を入力してください。", "zh-Hans": "请输入 1 到 65535 之间的整数。"},
  "port_scanner.add_duplicate": {"en": "Port {} is already in favorites.", "ko": "{}번 포트는 이미 즐겨찾기에 있습니다.", "ja": "ポート{}はすでにお気に入りにあります。", "zh-Hans": "端口 {} 已在收藏夹中。"},
  "port_scanner.favorites_empty_title": {"en": "No favorites yet", "ko": "즐겨찾기한 포트 없음", "ja": "お気に入りはまだありません", "zh-Hans": "暂无收藏"},
  "port_scanner.favorites_empty_sub": {"en": "Enter a port number above or click the star next to a port in another tab.", "ko": "위에 포트 번호를 입력하거나 다른 탭에서 포트 옆의 별표를 클릭하세요.", "ja": "上にポート番号を入力するか、他のタブでポートの横にある星をクリックしてください。", "zh-Hans": "在上方输入端口号，或点击其他标签页中端口旁的星标。"},
  "port_scanner.any_address": {"en": "Any address", "ko": "모든 주소", "ja": "全アドレス", "zh-Hans": "所有本机地址"},
  "port_scanner.remove_favorite": {"en": "Remove {} from favorites", "ko": "즐겨찾기에서 {} 제거", "ja": "{}をお気に入りから削除", "zh-Hans": "从收藏夹中移除 {}"},
  "port_scanner.favorites_count": {"en": "{} favorites", "ko": "즐겨찾기 {}개", "ja": "お気に入り{}件", "zh-Hans": "{} 项收藏"},
  "port_scanner.favorites_count_one": {"en": "{} favorite", "ko": "즐겨찾기 {}개", "ja": "お気に入り{}件", "zh-Hans": "{} 项收藏"},
  "port_scanner.state_open": {"en": "Open", "ko": "열림", "ja": "待ち受け中", "zh-Hans": "监听中"},
  "port_scanner.state_closed": {"en": "Closed", "ko": "닫힘", "ja": "待ち受けなし", "zh-Hans": "未监听"},
  "port_scanner.state_checking": {"en": "Checking…", "ko": "확인 중…", "ja": "確認中…", "zh-Hans": "检查中…"},
  "port_scanner.state_failed": {"en": "Check failed", "ko": "확인 실패", "ja": "確認失敗", "zh-Hans": "检查失败"},
  "port_scanner.empty_tasty": {"en": "No open ports in Tasty terminals", "ko": "Tasty에서 열린 포트 없음", "ja": "Tastyで待ち受け中のポートはありません", "zh-Hans": "Tasty 终端中没有正在监听的端口"},
  "port_scanner.empty_all": {"en": "No open ports on this computer", "ko": "이 컴퓨터에 열린 포트 없음", "ja": "このコンピュータに待ち受け中のポートはありません", "zh-Hans": "本机没有正在监听的端口"},
  "port_scanner.loading": {"en": "Loading ports…", "ko": "포트 목록 불러오는 중…", "ja": "ポート一覧を読み込み中…", "zh-Hans": "正在加载端口列表…"},
  "port_scanner.scan_failed_title": {"en": "Couldn’t load ports", "ko": "포트 목록 불러오기 실패", "ja": "ポート一覧を読み込めませんでした", "zh-Hans": "端口列表加载失败"},
  "port_scanner.scan_failed_sub": {"en": "Couldn’t read the port list from the system. Try again.", "ko": "시스템에서 포트 목록을 읽을 수 없습니다. 다시 시도하세요.", "ja": "システムからポート一覧を取得できませんでした。もう一度お試しください。", "zh-Hans": "无法从系统读取端口列表。请重试。"},
  "port_scanner.retry": {"en": "Retry", "ko": "다시 시도", "ja": "再試行", "zh-Hans": "重试"},
  "port_scanner.open_count": {"en": "{} open", "ko": "{}개 열림", "ja": "{}件待ち受け中", "zh-Hans": "{} 个监听中"},
  "port_scanner.scanning": {"en": "Checking…", "ko": "확인 중…", "ja": "確認中…", "zh-Hans": "检查中…"},
};

// pst(key, lang, …args) reads port_scanner.<key>, en when the language has none, with each {} filled in order.
export function pst(key, lang = "en", ...args) {
  const row = PORT_SCANNER_COPY["port_scanner." + key];
  if (!row) return key;
  let i = 0;
  return (row[lang] || row.en).replace(/\{\}/g, (hole) => (i < args.length ? args[i++] : hole));
}
