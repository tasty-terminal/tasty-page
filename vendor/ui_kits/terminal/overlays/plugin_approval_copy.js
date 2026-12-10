// Tasty UI kit — copy of the Plugins window's install approval states (2026-12-10): the three Needs attention reasons
// for a plugin that is not started, their two recovery actions and a failed marketplace download on Reinstall.
// Values for lang/*.toml, section [plugins], keys "plugins.<name>". Codex wrote every value; send a change back to
// Codex rather than editing it here.
// {} is the plugin name, shown as plain text; in attn_download_failed it is the network reason, shown as plain text.

export const PLUGIN_APPROVAL_COPY = {
  "attn_no_approval_label": {"en": "Not approved", "ko": "미승인", "ja": "未承認", "zh-Hans": "未批准"},
  "attn_no_approval_blurb": {"en": "This plugin has no install approval, so it doesn't run. Plugins installed before install approvals were introduced also appear here.", "ko": "이 플러그인은 설치 승인이 없어 실행되지 않습니다. 설치 승인 기능이 도입되기 전에 설치한 플러그인도 여기에 표시됩니다.", "ja": "このプラグインはインストール承認がないため実行されません。インストール承認の導入前にインストールされたプラグインもここに表示されます。", "zh-Hans": "此插件缺少安装批准，因此不会运行。引入安装批准机制之前安装的插件也会显示在此处。"},
  "attn_files_changed_label": {"en": "Files changed", "ko": "파일 변경됨", "ja": "ファイル変更あり", "zh-Hans": "文件已更改"},
  "attn_files_changed_blurb": {"en": "This plugin's files differ from those approved at installation, so it doesn't run.", "ko": "현재 파일이 설치할 때 승인된 파일과 달라 이 플러그인은 실행되지 않습니다.", "ja": "現在のファイルがインストール時に承認されたファイルと異なるため、このプラグインは実行されません。", "zh-Hans": "当前文件与安装时批准的文件不同，因此此插件不会运行。"},
  "attn_record_damaged_label": {"en": "Approval unreadable", "ko": "승인 기록 읽기 실패", "ja": "承認記録の読み取り不可", "zh-Hans": "无法读取批准记录"},
  "attn_record_damaged_blurb": {"en": "Tasty can't read this plugin's install approval, so the plugin doesn't run.", "ko": "Tasty가 이 플러그인의 설치 승인 기록을 읽을 수 없어 플러그인이 실행되지 않습니다.", "ja": "Tasty はこのプラグインのインストール承認記録を読み取れないため、プラグインは実行されません。", "zh-Hans": "Tasty 无法读取此插件的安装批准记录，因此此插件不会运行。"},
  "attn_not_started": {"en": "Not started", "ko": "시작 안 됨", "ja": "未起動", "zh-Hans": "未启动"},
  "attn_reinstall": {"en": "Reinstall", "ko": "재설치", "ja": "再インストール", "zh-Hans": "重新安装"},
  "attn_reinstall_pick": {"en": "Reinstall…", "ko": "재설치…", "ja": "再インストール…", "zh-Hans": "重新安装…"},
  "attn_approve_files": {"en": "Approve current files", "ko": "현재 파일 승인", "ja": "現在のファイルを承認", "zh-Hans": "批准当前文件"},
  "attn_recover_note": {"en": "Both actions require system confirmation.", "ko": "두 작업 모두 시스템 확인이 필요합니다.", "ja": "どちらの操作にもシステムによる確認が必要です。", "zh-Hans": "两项操作都需要系统确认。"},
  "attn_approve_title": {"en": "Approve the current files in this folder?", "ko": "이 폴더의 현재 파일을 승인하시겠습니까?", "ja": "このフォルダー内の現在のファイルを承認しますか？", "zh-Hans": "批准此文件夹中的当前文件？"},
  "attn_approve_note": {"en": "The plugin runs with these files after approval.", "ko": "승인하면 플러그인이 이 파일로 실행됩니다.", "ja": "承認後、プラグインはこれらのファイルで実行されます。", "zh-Hans": "批准后，插件会使用这些文件运行。"},
  "attn_approve": {"en": "Approve", "ko": "승인", "ja": "承認", "zh-Hans": "批准"},
  "attn_approve_refused": {"en": "These files can't be approved because they don't match the plugin's build certificate. Reinstall the plugin.", "ko": "이 파일이 플러그인의 빌드 인증서와 일치하지 않아 승인할 수 없습니다. 플러그인을 재설치하세요.", "ja": "ファイルがプラグインのビルド証明書と一致しないため、承認できません。プラグインを再インストールしてください。", "zh-Hans": "这些文件与插件的构建证书不匹配，无法批准。请重新安装插件。"},
  "attn_approved": {"en": "Approved '{}'.", "ko": "'{}' 플러그인을 승인했습니다.", "ja": "「{}」を承認しました。", "zh-Hans": "已批准“{}”。"},
  "attn_reinstalled": {"en": "Reinstalled '{}'.", "ko": "'{}' 플러그인을 재설치했습니다.", "ja": "「{}」を再インストールしました。", "zh-Hans": "已重新安装“{}”。"},
  "attn_download_failed": {"en": "Couldn't download the plugin from the marketplace. {}", "ko": "마켓플레이스에서 플러그인을 다운로드하지 못했습니다. {}", "ja": "マーケットプレイスからプラグインをダウンロードできませんでした。{}", "zh-Hans": "无法从插件市场下载此插件。{}"},
};

const fill = (s, args) => { let i = 0; return s.replace(/\{\}/g, () => (i < args.length ? args[i++] : "{}")); };

export const pv = (key, lang = "en") => { const v = PLUGIN_APPROVAL_COPY[key]; return v ? (v[lang] ?? v.en) : key; };
export const pvf = (key, lang = "en", ...args) => fill(pv(key, lang), args);
