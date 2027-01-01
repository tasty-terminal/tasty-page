// Tasty UI kit — copy of the first-run setup wizard (2026-12-10). Values for lang/*.toml, section [setup], keys
// "setup.<name>". Codex wrote every value; send a change back to Codex rather than editing it here.
// {} is the one placeholder kind, filled in order as plain text: a shell name, a path, a file, a folder, a count, a
// plugin name or a reason, as each key's use in setup_wizard.jsx shows.
// The plugin step (2026-12-28) also draws hub.plugins.* keys where the words are the same (hub_plugins_copy.js), and
// the Plugins window uses plugin_uncertified in the approval detail and on uncertified rows in the Tasty Hub tab.
// The release keys (2026-12-31) cover GitHub downloads through Get all official plugins.
// REUSED holds existing app keys the wizard shows unchanged, letter for letter from the app's lang files, so the
// gallery can draw them in every language. They are not new keys. One exception: boot.shell_setup.git_bash_required
// holds the Shell recovery specimen's value, which ends with the found Git Bash path ({}); the app's lang files still
// have the value without the path. Codex wrote its ko, ja and zh-Hans values from that en value.

export const SETUP_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const SETUP_COPY = {
  "window_title": {"en": "Tasty setup wizard", "ko": "Tasty 설정 마법사", "ja": "Tasty セットアップウィザード", "zh-Hans": "Tasty 设置向导"},
  "step_language": {"en": "Language", "ko": "언어", "ja": "言語", "zh-Hans": "语言"},
  "step_appearance": {"en": "Appearance", "ko": "외관", "ja": "外観", "zh-Hans": "外观"},
  "step_keybindings": {"en": "Keybindings", "ko": "단축키", "ja": "キーバインド", "zh-Hans": "按键绑定"},
  "step_shell": {"en": "Shell", "ko": "셸", "ja": "シェル", "zh-Hans": "Shell"},
  "step_cli": {"en": "Command line", "ko": "명령줄", "ja": "コマンドライン", "zh-Hans": "命令行"},
  "step_plugins": {"en": "Plugins", "ko": "플러그인", "ja": "プラグイン", "zh-Hans": "插件"},
  "step_finish": {"en": "Finish", "ko": "완료", "ja": "完了", "zh-Hans": "完成"},
  "language_title": {"en": "Choose a language", "ko": "언어 선택", "ja": "言語を選択", "zh-Hans": "选择语言"},
  "language_sub": {"en": "Menus and messages switch languages immediately. Your choice is saved when you finish setup.", "ko": "메뉴와 메시지에 선택한 언어가 즉시 적용됩니다. 설정을 완료하면 언어 선택이 저장됩니다.", "ja": "メニューとメッセージの言語はすぐに切り替わります。選んだ言語はセットアップの完了時に保存されます。", "zh-Hans": "菜单和消息会立即切换为所选语言。完成设置时会保存所选语言。"},
  "appearance_title": {"en": "Choose a theme and font", "ko": "테마와 글꼴 선택", "ja": "テーマとフォントを選択", "zh-Hans": "选择主题和字体"},
  "appearance_sub": {"en": "You can change these later in Settings › Appearance.", "ko": "나중에 설정 › 외관에서 변경할 수 있습니다.", "ja": "後で設定 › 外観から変更できます。", "zh-Hans": "之后可在设置 › 外观中更改。"},
  "theme_label": {"en": "Theme", "ko": "테마", "ja": "テーマ", "zh-Hans": "主题"},
  "font_label": {"en": "Font", "ko": "글꼴", "ja": "フォント", "zh-Hans": "字体"},
  "size_label": {"en": "Size", "ko": "크기", "ja": "サイズ", "zh-Hans": "大小"},
  "preview_label": {"en": "Preview", "ko": "미리 보기", "ja": "プレビュー", "zh-Hans": "预览"},
  "keybindings_title": {"en": "Choose a keybinding preset", "ko": "단축키 프리셋 선택", "ja": "キーバインドのプリセットを選択", "zh-Hans": "选择按键绑定预设"},
  "keybindings_sub": {"en": "A preset sets all shortcuts at once. You can change individual shortcuts later in Settings › Keybindings.", "ko": "프리셋은 모든 단축키를 한 번에 설정합니다. 나중에 설정 › 단축키에서 개별 단축키를 변경할 수 있습니다.", "ja": "プリセットですべてのショートカットを一括設定できます。後で設定 › キーバインドから個別に変更できます。", "zh-Hans": "预设会一次性设置所有快捷键。之后可在设置 › 按键绑定中逐个更改快捷键。"},
  "shell_integration_on": {"en": "Shell integration is enabled for {}.", "ko": "{}의 셸 통합이 활성화되어 있습니다.", "ja": "{} のシェル統合は有効です。", "zh-Hans": "已为 {} 启用 Shell 集成。"},
  "shell_integration_pending": {"en": "Shell integration for {} turns on when your first terminal starts.", "ko": "첫 터미널이 시작되면 {}의 셸 통합이 활성화됩니다.", "ja": "最初のターミナルが起動すると、{} のシェル統合が有効になります。", "zh-Hans": "第一个终端启动时会为 {} 启用 Shell 集成。"},
  "shell_integration_none": {"en": "Tasty has no shell integration for {}. Hooks that wait for a command to finish won't run.", "ko": "Tasty는 {}의 셸 통합을 지원하지 않습니다. 명령이 끝날 때까지 기다리는 훅은 실행되지 않습니다.", "ja": "Tasty は {} のシェル統合に対応していません。コマンドの終了を待つフックは実行されません。", "zh-Hans": "Tasty 不支持 {} 的 Shell 集成。等待命令结束的钩子不会运行。"},
  "cli_title": {"en": "Use tasty from a terminal", "ko": "터미널에서 tasty 사용", "ja": "ターミナルで tasty を使う", "zh-Hans": "在终端中使用 tasty"},
  "cli_sub": {"en": "Scripts and agents run the tasty command. You can add it to your PATH here.", "ko": "스크립트와 에이전트는 tasty 명령을 실행합니다. 여기에서 이 명령을 PATH에 추가할 수 있습니다.", "ja": "スクリプトやエージェントは tasty コマンドを実行します。ここで PATH に追加できます。", "zh-Hans": "脚本和智能体会运行 tasty 命令。可在此将该命令添加到 PATH。"},
  "cli_ready": {"en": "The tasty command is ready.", "ko": "tasty 명령을 사용할 수 있습니다.", "ja": "tasty コマンドを使用できます。", "zh-Hans": "tasty 命令已可用。"},
  "cli_not_on_path": {"en": "The tasty command is not on your PATH.", "ko": "tasty 명령이 PATH에 없습니다.", "ja": "PATH に tasty コマンドがありません。", "zh-Hans": "PATH 中没有 tasty 命令。"},
  "cli_link_plan": {"en": "Setup will create the link below.", "ko": "설정 마법사가 아래 링크를 생성합니다.", "ja": "セットアップで以下のリンクを作成します。", "zh-Hans": "设置向导会创建下方的链接。"},
  "cli_create_link": {"en": "Create link", "ko": "링크 생성", "ja": "リンクを作成", "zh-Hans": "创建链接"},
  "cli_dir_not_on_path": {"en": "The link is in place. Your PATH is missing {}.", "ko": "링크가 있습니다. PATH에 {}가 없습니다.", "ja": "リンクは作成済みです。PATH に {} がありません。", "zh-Hans": "链接已就位。PATH 中缺少 {}。"},
  "cli_rc_plan": {"en": "Setup will add the line below to the end of {}.", "ko": "설정 마법사가 아래 줄을 {}의 끝에 추가합니다.", "ja": "セットアップで以下の行を {} の末尾に追加します。", "zh-Hans": "设置向导会将下方这行内容添加到 {} 的末尾。"},
  "cli_add_line": {"en": "Add line", "ko": "줄 추가", "ja": "行を追加", "zh-Hans": "添加该行"},
  "cli_rc_unobserved": {"en": "Added the line to {}. Shells you open from now on will find tasty.", "ko": "{}에 줄을 추가했습니다. 이제부터 새로 여는 셸에서 tasty를 찾을 수 있습니다.", "ja": "{} に行を追加しました。これ以降に開くシェルで tasty が見つかります。", "zh-Hans": "已将该行添加到 {}。之后打开的 Shell 都能找到 tasty。"},
  "cli_other_first": {"en": "Another copy of tasty comes first on your PATH.", "ko": "PATH에서 다른 tasty가 먼저 검색됩니다.", "ja": "PATH では別の tasty が先に見つかります。", "zh-Hans": "PATH 会优先找到另一个 tasty 副本。"},
  "cli_other_first_note": {"en": "Typing tasty runs that copy. Setup preserves your PATH order.", "ko": "tasty를 입력하면 해당 복사본이 실행됩니다. 설정 마법사는 PATH의 기존 순서를 유지합니다.", "ja": "tasty と入力すると、そちらが実行されます。セットアップでは PATH の順序を維持します。", "zh-Hans": "输入 tasty 会运行该副本。设置向导会保留 PATH 的现有顺序。"},
  "cli_conflict": {"en": "A file or link already exists at {}. Setup will keep it in place.", "ko": "{}에 이미 파일이나 링크가 있습니다. 설정 마법사는 기존 항목을 그대로 둡니다.", "ja": "{} にはすでにファイルまたはリンクがあります。セットアップでは既存の項目をそのまま残します。", "zh-Hans": "{} 处已有文件或链接。设置向导会保留该项。"},
  "cli_broken_link": {"en": "{} points to a file that no longer exists. Remove the link and check again.", "ko": "{} 링크의 대상 파일이 더 이상 존재하지 않습니다. 링크를 제거한 뒤 다시 확인하세요.", "ja": "{} のリンク先ファイルはすでに存在しません。リンクを削除してから再確認してください。", "zh-Hans": "{} 指向的文件已不存在。请删除该链接后重新检查。"},
  "cli_check_again": {"en": "Check again", "ko": "다시 확인", "ja": "再確認", "zh-Hans": "重新检查"},
  "cli_failed": {"en": "Could not set up the tasty command. {}", "ko": "tasty 명령을 설정하지 못했습니다. {}", "ja": "tasty コマンドを設定できませんでした。{}", "zh-Hans": "无法设置 tasty 命令。{}"},
  "cli_path_plan": {"en": "Setup will add the folder below to the end of your user Path.", "ko": "설정 마법사가 아래 폴더를 사용자 Path의 끝에 추가합니다.", "ja": "セットアップで以下のフォルダーをユーザーの Path の末尾に追加します。", "zh-Hans": "设置向导会将下方的文件夹添加到用户 Path 的末尾。"},
  "cli_add_to_path": {"en": "Add to Path", "ko": "Path에 추가", "ja": "Path に追加", "zh-Hans": "添加到 Path"},
  "cli_path_unobserved": {"en": "Added the folder to your user Path. Terminals you open from now on will find tasty.", "ko": "사용자 Path에 폴더를 추가했습니다. 이제부터 새로 여는 터미널에서 tasty를 찾을 수 있습니다.", "ja": "フォルダーをユーザーの Path に追加しました。これ以降に開くターミナルで tasty が見つかります。", "zh-Hans": "已将文件夹添加到用户 Path。之后打开的终端都能找到 tasty。"},
  "cli_msi": {"en": "The Windows installer manages this copy, so setup leaves PATH as is. Run the installer again with its PATH option, or add the folder below to PATH yourself.", "ko": "이 복사본은 Windows 설치 프로그램이 관리하므로 설정 마법사는 PATH를 그대로 둡니다. PATH 옵션을 켜고 설치 프로그램을 다시 실행하거나 아래 폴더를 직접 PATH에 추가하세요.", "ja": "このコピーは Windows インストーラーが管理しているため、セットアップでは PATH をそのままにします。PATH オプションを有効にしてインストーラーを再実行するか、以下のフォルダーを手動で PATH に追加してください。", "zh-Hans": "此副本由 Windows 安装程序管理，设置向导会保留现有的 PATH。启用 PATH 选项并重新运行安装程序，或手动将下方的文件夹添加到 PATH。"},
  "cli_unknown_source": {"en": "Setup can't determine how this copy was installed, so it leaves PATH as is. To use tasty from a terminal, add the folder below to PATH yourself.", "ko": "이 복사본이 어떻게 설치되었는지 확인할 수 없어 설정 마법사는 PATH를 그대로 둡니다. 터미널에서 tasty를 사용하려면 아래 폴더를 직접 PATH에 추가하세요.", "ja": "このコピーのインストール方法を特定できないため、セットアップでは PATH をそのままにします。ターミナルで tasty を使用するには、以下のフォルダーを手動で PATH に追加してください。", "zh-Hans": "设置向导无法确定此副本的安装方式，因此会保留现有的 PATH。要在终端中使用 tasty，请手动将下方的文件夹添加到 PATH。"},
  "effect_kept": {"en": "Done. This change is kept even if you cancel setup.", "ko": "완료했습니다. 설정을 취소해도 이 변경 사항은 유지됩니다.", "ja": "完了しました。セットアップをキャンセルしても、この変更は残ります。", "zh-Hans": "操作已完成。取消设置也会保留此更改。"},
  "plugins_title": {"en": "Install official plugins", "ko": "공식 플러그인 설치", "ja": "公式プラグインをインストール", "zh-Hans": "安装官方插件"},
  "plugins_sub": {"en": "Choose plugins to download from Tasty Hub, or continue without them.", "ko": "Tasty Hub에서 다운로드할 플러그인을 선택하거나 설치하지 않고 계속하세요.", "ja": "Tasty Hub からダウンロードするプラグインを選択するか、インストールせずに続行してください。", "zh-Hans": "选择要从 Tasty Hub 下载的插件，也可以跳过安装并继续。"},
  "plugins_intro": {"en": "Tasty connects to Tasty Hub only after you press a button.", "ko": "Tasty는 버튼을 누른 후에만 Tasty Hub에 연결합니다.", "ja": "Tasty はいずれかのボタンを押してから初めて Tasty Hub に接続します。", "zh-Hans": "只有按下其中一个按钮后，Tasty 才会连接到 Tasty Hub。"},
  "plugins_show": {"en": "Show plugins on Tasty Hub", "ko": "Tasty Hub 플러그인 보기", "ja": "Tasty Hub のプラグインを表示", "zh-Hans": "显示 Tasty Hub 上的插件"},
  "plugins_get_all": {"en": "Get all official plugins", "ko": "공식 플러그인 모두 설치", "ja": "公式プラグインをすべてインストール", "zh-Hans": "安装所有官方插件"},
  "plugins_get_all_note": {"en": "“Get all official plugins” bypasses Tasty Hub and downloads from the latest official plugin release on GitHub.", "ko": "‘공식 플러그인 모두 설치’를 누르면 Tasty Hub를 거치지 않고 GitHub의 최신 공식 플러그인 릴리스에서 다운로드합니다.", "ja": "「公式プラグインをすべてインストール」を押すと、Tasty Hub を経由せずに GitHub 上の公式プラグインの最新リリースからダウンロードします。", "zh-Hans": "按下“安装所有官方插件”后，会直接从 GitHub 上的官方插件最新发布版下载，不经过 Tasty Hub。"},
  "plugins_all_official": {"en": "All official plugins", "ko": "모든 공식 플러그인", "ja": "すべての公式プラグイン", "zh-Hans": "所有官方插件"},
  "plugins_selected": {"en": "{} selected", "ko": "{}개 선택됨", "ja": "{} 件選択済み", "zh-Hans": "已选 {} 个"},
  "plugins_install": {"en": "Install", "ko": "설치", "ja": "インストール", "zh-Hans": "安装"},
  "plugins_skip": {"en": "Skip", "ko": "건너뛰기", "ja": "スキップ", "zh-Hans": "跳过"},
  "plugins_downloading": {"en": "Downloading {} of {}…", "ko": "다운로드 중({}/{})…", "ja": "ダウンロード中（{} / {} 件）…", "zh-Hans": "正在下载第 {} 个，共 {} 个…"},
  "plugins_version_warn": {"en": "These plugins are made for a different Tasty version and may not work correctly: {}", "ko": "다음 플러그인은 다른 Tasty 버전용으로 만들어져 제대로 작동하지 않을 수 있습니다: {}", "ja": "次のプラグインは別のバージョンの Tasty 向けに作られているため、正しく動作しない可能性があります：{}", "zh-Hans": "以下插件适用于其他版本的 Tasty，可能无法正常工作：{}"},
  "plugins_partial": {"en": "{} installed, {} not installed.", "ko": "{}개를 설치했고 {}개는 설치하지 않았습니다.", "ja": "{} 件をインストールし、{} 件はインストールしませんでした。", "zh-Hans": "已安装 {} 个，未安装 {} 个。"},
  "plugin_certified": {"en": "Certified", "ko": "인증됨", "ja": "認証済み", "zh-Hans": "已认证"},
  "plugin_uncertified": {"en": "Uncertified", "ko": "미인증", "ja": "未認証", "zh-Hans": "未认证"},
  "plugin_excluded_mismatch": {"en": "Not installed because the downloaded file does not match the hash from Tasty Hub.", "ko": "다운로드한 파일의 해시가 Tasty Hub에서 제공한 해시와 일치하지 않아 설치하지 않았습니다.", "ja": "ダウンロードしたファイルのハッシュ値が Tasty Hub から取得したハッシュ値と一致しないため、インストールしませんでした。", "zh-Hans": "下载文件的哈希值与 Tasty Hub 提供的哈希值不一致，因此未安装。"},
  "plugin_download_failed": {"en": "Could not download the plugin. {}", "ko": "플러그인을 다운로드하지 못했습니다. {}", "ja": "プラグインをダウンロードできませんでした。{}", "zh-Hans": "无法下载插件。{}"},
  "plugins_release_unreachable": {"en": "Tasty cannot connect to GitHub.", "ko": "GitHub에 연결할 수 없습니다.", "ja": "GitHub に接続できません。", "zh-Hans": "无法连接到 GitHub。"},
  "plugins_release_timeout": {"en": "GitHub did not respond in time.", "ko": "GitHub가 제한 시간 내에 응답하지 않았습니다.", "ja": "GitHub からの応答がタイムアウトしました。", "zh-Hans": "GitHub 未在规定时间内响应。"},
  "plugins_release_server": {"en": "GitHub returned an error.", "ko": "GitHub에서 오류를 반환했습니다.", "ja": "GitHub がエラーを返しました。", "zh-Hans": "GitHub 返回了错误。"},
  "plugins_release_nothing": {"en": "No new official plugins to download from the latest release", "ko": "최신 릴리스에서 새로 다운로드할 공식 플러그인 없음", "ja": "最新リリースから新たにダウンロードできる公式プラグインなし", "zh-Hans": "最新发布版中没有可下载的新官方插件"},
  "plugin_installed": {"en": "Installed", "ko": "설치됨", "ja": "インストール済み", "zh-Hans": "已安装"},
  "plugins_installed_note": {"en": "Installed plugins start when you finish setup. They stay installed if you cancel.", "ko": "설정을 완료하면 설치된 플러그인이 시작됩니다. 설정을 취소해도 설치 상태는 유지됩니다.", "ja": "セットアップを完了すると、インストール済みのプラグインが起動します。キャンセルしてもインストール済みのままです。", "zh-Hans": "完成设置后，已安装的插件会启动。取消设置也会保留已安装的插件。"},
  "review_title": {"en": "{} settings", "ko": "{} 설정", "ja": "{} の設定", "zh-Hans": "{} 设置"},
  "review_sub": {"en": "Check these settings before the plugin first runs. You can change them later in Settings.", "ko": "플러그인이 처음 실행되기 전에 이 설정을 확인하세요. 나중에 설정에서 변경할 수 있습니다.", "ja": "プラグインの初回実行前に、この設定を確認してください。後で設定から変更できます。", "zh-Hans": "在插件首次运行前检查这些设置。之后可在设置中更改。"},
  "finish_title": {"en": "Review and finish", "ko": "확인 및 완료", "ja": "確認して完了", "zh-Hans": "检查并完成"},
  "finish_sub": {"en": "Your settings are saved when you finish.", "ko": "완료하면 설정이 저장됩니다.", "ja": "完了すると設定が保存されます。", "zh-Hans": "完成时会保存设置。"},
  "summary_cli_ready": {"en": "Ready", "ko": "사용 가능", "ja": "使用可能", "zh-Hans": "可用"},
  "summary_cli_not_set": {"en": "Not set up", "ko": "미설정", "ja": "未設定", "zh-Hans": "未设置"},
  "summary_installed": {"en": "{} installed", "ko": "{}개 설치됨", "ja": "{} 件インストール済み", "zh-Hans": "已安装 {} 个"},
  "summary_not_installed": {"en": "{} not installed", "ko": "{}개 미설치", "ja": "{} 件未インストール", "zh-Hans": "未安装 {} 个"},
  "install_later": {"en": "To install them later, open Plugins in the sidebar.", "ko": "나중에 설치하려면 사이드바에서 플러그인을 여세요.", "ja": "後でインストールするには、サイドバーのプラグインを開いてください。", "zh-Hans": "要稍后安装，请打开侧边栏中的插件。"},
  "saving": {"en": "Saving…", "ko": "저장 중…", "ja": "保存中…", "zh-Hans": "正在保存…"},
  "save_failed": {"en": "Could not save settings. {}", "ko": "설정을 저장하지 못했습니다. {}", "ja": "設定を保存できませんでした。{}", "zh-Hans": "无法保存设置。{}"},
  "back": {"en": "Back", "ko": "이전", "ja": "戻る", "zh-Hans": "上一步"},
  "next": {"en": "Next", "ko": "다음", "ja": "次へ", "zh-Hans": "下一步"},
  "quit": {"en": "Quit", "ko": "종료", "ja": "終了", "zh-Hans": "退出"},
  "cancel": {"en": "Cancel", "ko": "취소", "ja": "キャンセル", "zh-Hans": "取消"},
  "finish": {"en": "Finish", "ko": "완료", "ja": "完了", "zh-Hans": "完成"},
  "start": {"en": "Start Tasty", "ko": "Tasty 시작", "ja": "Tasty を開始", "zh-Hans": "启动 Tasty"},
  "try_again": {"en": "Try again", "ko": "다시 시도", "ja": "再試行", "zh-Hans": "重试"},
  "tools_menu_item": {"en": "Setup…", "ko": "설정 마법사…", "ja": "セットアップ…", "zh-Hans": "打开设置向导…"},
};

export const REUSED = {
  "boot.shell_setup.title": {"en": "Choose a shell", "ko": "셸 선택", "ja": "シェルを選択", "zh-Hans": "选择 Shell"},
  "boot.shell_setup.subtitle": {"en": "New terminals start this shell. You can change it later in Settings.", "ko": "새 터미널은 이 셸로 시작합니다. 나중에 설정에서 바꿀 수 있습니다.", "ja": "新しいターミナルはこのシェルで起動します。あとで設定から変更できます。", "zh-Hans": "新终端将启动此 Shell。之后可在设置中更改。"},
  "boot.shell_setup.git_bash_missing": {"en": "Git Bash was not found in the default install locations. Install Git for Windows, or enter the path to bash.exe if it is elsewhere.", "ko": "기본 설치 위치에서 Git Bash를 찾지 못했습니다. Git for Windows를 설치하거나, 다른 위치에 있다면 bash.exe 경로를 입력하세요.", "ja": "既定のインストール先にGit Bashが見つかりませんでした。Git for Windowsをインストールするか、別の場所にある場合はbash.exeのパスを入力してください。", "zh-Hans": "在默认安装位置未找到 Git Bash。请安装 Git for Windows，或在 bash.exe 位于其他位置时输入其路径。"},
  "boot.shell_setup.git_bash_required": {"en": "On Windows, Tasty runs only Git Bash. Enter the path to its bash.exe. Git Bash found in default install locations: {}", "ko": "Windows에서 Tasty는 Git Bash만 실행합니다. Git Bash의 bash.exe 경로를 입력하세요. 기본 설치 위치에서 찾은 Git Bash: {}", "ja": "WindowsではTastyはGit Bashのみ実行します。Git Bashのbash.exeのパスを入力してください。既定のインストール先で見つかったGit Bash：{}", "zh-Hans": "在 Windows 上，Tasty 仅运行 Git Bash。输入其 bash.exe 的路径。在默认安装位置找到 Git Bash：{}"},
  "boot.shell_setup.check_missing": {"en": "No file at this path", "ko": "이 경로에 파일이 없습니다", "ja": "このパスにファイルがありません", "zh-Hans": "此路径下没有文件"},
  "boot.shell_setup.check_not_shell": {"en": "Not Git Bash. Use bash.exe from Git for Windows", "ko": "Git Bash가 아닙니다. Git for Windows의 bash.exe를 사용하세요", "ja": "Git Bashではありません。Git for Windowsのbash.exeを指定", "zh-Hans": "不是 Git Bash。请使用 Git for Windows 的 bash.exe"},
  "boot.shell_setup.check_directory": {"en": "This path is a folder, not a program", "ko": "이 경로는 폴더입니다. 실행 파일이 아닙니다", "ja": "このパスはフォルダーで、実行ファイルではありません", "zh-Hans": "此路径是文件夹，不是程序"},
  "boot.shell_setup.check_not_executable": {"en": "This file has no permission to run", "ko": "이 파일에 실행 권한이 없습니다", "ja": "このファイルには実行権限がありません", "zh-Hans": "此文件没有执行权限"},
  "boot.shell_setup.check_valid": {"en": "Shell found", "ko": "셸을 찾았습니다", "ja": "シェルが見つかりました", "zh-Hans": "已找到 Shell"},
  "boot.shell_setup.check_valid_git_bash": {"en": "Git Bash found", "ko": "Git Bash를 찾았습니다", "ja": "Git Bashが見つかりました", "zh-Hans": "已找到 Git Bash"},
  "settings.appearance.theme.dark": {"en": "Dark", "ko": "다크", "ja": "ダーク", "zh-Hans": "深色"},
  "settings.appearance.theme.light": {"en": "Light", "ko": "라이트", "ja": "ライト", "zh-Hans": "浅色"},
  "settings.keybindings.new_tab_label": {"en": "New tab:", "ko": "새 탭:", "ja": "新しいタブ:", "zh-Hans": "新建标签页："},
  "settings.keybindings.split_surface_vertical_label": {"en": "Surface split vertical:", "ko": "서피스 수직 분할:", "ja": "サーフェス垂直分割:", "zh-Hans": "垂直拆分 Surface："},
  "settings.keybindings.toggle_settings_label": {"en": "Toggle settings:", "ko": "설정 열기/닫기:", "ja": "設定の切替:", "zh-Hans": "打开/关闭设置："},
};

const fill = (s, args) => { let i = 0; return s.replace(/\{\}/g, () => (i < args.length ? args[i++] : "{}")); };

export const st = (key, lang = "en") => { const v = SETUP_COPY[key]; return v ? (v[lang] ?? v.en) : key; };
export const stf = (key, lang = "en", ...args) => fill(st(key, lang), args);
export const reused = (key, lang = "en") => { const v = REUSED[key]; return v ? (v[lang] ?? v.en) : key; };
