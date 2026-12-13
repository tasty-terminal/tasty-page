// Tasty UI kit — copy of the OS authentication states for plugin install, uninstall and re-approval (2026-12-10).
// Values for lang/*.toml, section [plugin_auth], keys "plugin_auth.<name>". The setup wizard and the Plugins window
// share them. Codex wrote every value; send a change back to Codex rather than editing it here.
// {} is the reason the OS or the authentication call gave, shown as plain text.

export const PLUGIN_AUTH_COPY = {
  "needs_confirm": {"en": "Your system will ask you to confirm.", "ko": "시스템에서 확인을 요청합니다.", "ja": "システムが確認を求めます。", "zh-Hans": "系统会要求确认。"},
  "waiting": {"en": "Waiting for system confirmation…", "ko": "시스템 확인 대기 중…", "ja": "システムの確認を待機中…", "zh-Hans": "正在等待系统确认…"},
  "waiting_note": {"en": "Respond to the system authentication prompt to continue.", "ko": "계속하려면 시스템 인증 프롬프트에 응답하세요.", "ja": "続行するには、システム認証プロンプトに応答してください。", "zh-Hans": "按系统认证提示操作以继续。"},
  "installing": {"en": "Installing…", "ko": "설치 중…", "ja": "インストール中…", "zh-Hans": "正在安装…"},
  "uninstalling": {"en": "Uninstalling…", "ko": "제거 중…", "ja": "アンインストール中…", "zh-Hans": "正在卸载…"},
  "approving": {"en": "Approving…", "ko": "승인 중…", "ja": "承認中…", "zh-Hans": "正在批准…"},
  "canceled": {"en": "Confirmation canceled.", "ko": "확인이 취소되었습니다.", "ja": "確認がキャンセルされました。", "zh-Hans": "已取消确认。"},
  "failed": {"en": "System confirmation failed. {}", "ko": "시스템 확인에 실패했습니다. {}", "ja": "システムによる確認に失敗しました。{}", "zh-Hans": "系统确认失败。{}"},
  "unavailable": {"en": "Your system has no authentication method available. {}", "ko": "시스템에서 사용할 수 있는 인증 방법이 없습니다. {}", "ja": "システムで利用できる認証方法がありません。{}", "zh-Hans": "系统没有可用的认证方式。{}"},
  "nothing_installed": {"en": "Nothing was installed.", "ko": "설치된 항목이 없습니다.", "ja": "インストールされた項目はありません。", "zh-Hans": "未安装任何内容。"},
  "nothing_removed": {"en": "Nothing was removed.", "ko": "제거된 항목이 없습니다.", "ja": "削除された項目はありません。", "zh-Hans": "未移除任何内容。"},
  "nothing_changed": {"en": "Nothing was changed.", "ko": "변경된 항목이 없습니다.", "ja": "変更された項目はありません。", "zh-Hans": "未更改任何内容。"},
};

const fill = (s, args) => { let i = 0; return s.replace(/\{\}/g, () => (i < args.length ? args[i++] : "{}")); };

export const pa = (key, lang = "en") => { const v = PLUGIN_AUTH_COPY[key]; return v ? (v[lang] ?? v.en) : key; };
export const paf = (key, lang = "en", ...args) => fill(pa(key, lang), args);
