// Tasty UI kit — copy of the integration setup popup that a plugin offers after it is installed (2026-12-17).
// The first plugin to offer it is Codex: values for its lang/*.toml, keys "setup.<name>", and the close label from its
// "picker.close". A plugin that offers the popup brings its own values for the same parts. {} in partial is the reason
// the shell change failed, as the system reported it (not translated).

export const SETUP_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const SETUP_COPY = {
  "title": {"en": "Set up Codex", "ko": "Codex 연동 설정", "ja": "Codex 連携設定", "zh-Hans": "设置 Codex 集成"},
  "description": {"en": "Install hooks in the selected profile. Review them in Codex with /hooks.", "ko": "선택한 프로필에 훅을 설치합니다. Codex의 /hooks에서 검토하고 승인하세요.", "ja": "選択したプロファイルにフックを入れます。Codex の /hooks で確認し、承認してください。", "zh-Hans": "为选定配置安装钩子。请在 Codex 的 /hooks 中检查并批准。"},
  "file": {"en": "Codex configuration file", "ko": "Codex 설정 파일", "ja": "Codex 設定ファイル", "zh-Hans": "Codex 配置文件"},
  "shell": {"en": "Override the codex command", "ko": "codex 명령 덮어쓰기", "ja": "codex コマンドを上書き", "zh-Hans": "覆盖 codex 命令"},
  "help": {"en": "Required to restore sessions started by typing codex in a Tasty terminal. Turn it off to remove the wrapper for all profiles. Tasty launches still use the helper.", "ko": "Tasty 터미널에서 직접 실행한 codex 세션을 자동 복원하려면 필요합니다. 끄면 모든 프로필에서 래퍼를 제거합니다. Tasty가 직접 시작한 세션은 계속 도우미를 사용합니다.", "ja": "Tasty 端末で直接実行した codex のセッションを自動復元するには必要です。オフにすると全プロファイルのラッパーを削除します。Tasty からの起動は引き続きヘルパーを使います。", "zh-Hans": "自动恢复在 Tasty 终端直接运行的 codex 会话需要此选项。关闭会移除所有配置的包装函数。Tasty 启动的会话仍使用助手。"},
  "apply": {"en": "Apply", "ko": "적용", "ja": "適用", "zh-Hans": "应用"},
  "written": {"en": "Hooks saved. Review /hooks. Changes affect new shells. Existing functions and aliases take precedence. Session restoration is unverified.", "ko": "훅을 저장했습니다. /hooks에서 확인하세요. 새 셸부터 반영되며 기존 함수와 별칭이 우선합니다. 세션 복원은 아직 검증되지 않았습니다.", "ja": "フックを保存しました。/hooks で確認してください。新しいシェルから反映され、既存の関数や別名が優先されます。復元は未確認です。", "zh-Hans": "钩子已保存。请检查 /hooks。改动在新 shell 中生效，已有函数和别名优先。会话恢复尚未验证。"},
  "partial": {"en": "Hooks saved, but the shell change failed. {}", "ko": "훅은 저장했지만 셸 설정을 바꾸지 못했습니다. {}", "ja": "フックは保存されましたが、シェルの変更に失敗しました。{}", "zh-Hans": "钩子已保存，但 shell 更改失败。{}"},
  "close": {"en": "Close", "ko": "닫기", "ja": "閉じる", "zh-Hans": "关闭"},
};

export function st(key, lang = "en", arg) {
  const row = SETUP_COPY[key];
  const v = (row && (row[lang] ?? row.en)) ?? key;
  return arg === undefined ? v : v.replace("{}", arg);
}
