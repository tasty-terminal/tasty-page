// Tasty UI kit — copy of the Claude Code and Codex account screens (2026-12-10): the Accounts popup, the run that was
// not started because of its account, and the Resume with another account popup. Values for each plugin's
// lang/*.toml, section [claude] for the Claude Code plugin and [codex] for the Codex plugin, keys "accounts.<name>".
// The two plugins use the same keys and the same values. Only accounts.title differs: it names the product, and it is
// also the plugin's Tools menu label. Codex wrote every value; send a change back to Codex rather than editing it here.
// {} is the one placeholder: an account name, for run_failed_missing the ID of an account that no longer exists, and for
// resume_remote_list and system_default_remote_desc the remote host name.

export const ACCOUNT_LANGS = ["en", "ko", "ja", "zh-Hans"];

// accounts.title, per plugin
export const ACCOUNT_TITLES = {
  claude: {"en": "Claude Code accounts", "ko": "Claude Code 계정", "ja": "Claude Code のアカウント", "zh-Hans": "Claude Code 账号"},
  codex: {"en": "Codex accounts", "ko": "Codex 계정", "ja": "Codex のアカウント", "zh-Hans": "Codex 账号"},
};

export const ACCOUNT_COPY = {
  "system_default": {"en": "System default", "ko": "시스템 기본값", "ja": "システムの既定", "zh-Hans": "系统默认"},
  "system_default_desc": {"en": "Uses the sign-in already on this computer", "ko": "이 컴퓨터에 이미 로그인된 계정 사용", "ja": "このコンピューターでログイン済みのアカウントを使用", "zh-Hans": "使用此电脑上的现有登录状态"},
  "system_default_remote_desc": {"en": "Uses the sign-in already on {}", "ko": "{}에 이미 로그인된 계정 사용", "ja": "{}でログイン済みのアカウントを使用", "zh-Hans": "使用 {} 上的现有登录状态"},
  "default_tag": {"en": "Default", "ko": "기본", "ja": "既定", "zh-Hans": "默认"},
  "make_default": {"en": "Make default", "ko": "기본으로 설정", "ja": "既定にする", "zh-Hans": "设为默认"},
  "default_note": {"en": "New runs use the default account. Running sessions keep their account.", "ko": "새로 실행할 때는 기본 계정을 사용합니다. 실행 중인 세션은 기존 계정을 계속 사용합니다.", "ja": "新規実行には既定のアカウントを使用します。実行中のセッションは現在のアカウントを使い続けます。", "zh-Hans": "发起新运行时使用默认账号。运行中的会话继续使用各自的账号。"},
  "empty_note": {"en": "No accounts added. New runs use the system default.", "ko": "추가된 계정이 없습니다. 새로 실행할 때는 시스템 기본값을 사용합니다.", "ja": "追加済みのアカウントはありません。新規実行にはシステムの既定を使用します。", "zh-Hans": "尚未添加账号。发起新运行时使用系统默认。"},
  "add": {"en": "Add account", "ko": "계정 추가", "ja": "アカウントを追加", "zh-Hans": "添加账号"},
  "name_label": {"en": "Name", "ko": "이름", "ja": "名前", "zh-Hans": "名称"},
  "sign_in": {"en": "Sign in", "ko": "로그인", "ja": "ログイン", "zh-Hans": "登录"},
  "cancel": {"en": "Cancel", "ko": "취소", "ja": "キャンセル", "zh-Hans": "取消"},
  "close": {"en": "Close", "ko": "닫기", "ja": "閉じる", "zh-Hans": "关闭"},
  "name_empty": {"en": "Enter a name.", "ko": "이름을 입력하세요.", "ja": "名前を入力してください。", "zh-Hans": "请输入名称。"},
  "signing_in": {"en": "Waiting for the official CLI sign-in to finish.", "ko": "공식 CLI 로그인이 완료되기를 기다리는 중입니다.", "ja": "公式 CLI でのログインが完了するまで待機しています。", "zh-Hans": "正在等待官方 CLI 登录完成。"},
  "sign_in_canceled": {"en": "Sign-in canceled. No account was added.", "ko": "로그인이 취소되었습니다. 계정이 추가되지 않았습니다.", "ja": "ログインがキャンセルされました。アカウントは追加されていません。", "zh-Hans": "登录已取消。未添加账号。"},
  "sign_in_failed": {"en": "Sign-in failed. No account was added.", "ko": "로그인에 실패했습니다. 계정이 추가되지 않았습니다.", "ja": "ログインに失敗しました。アカウントは追加されていません。", "zh-Hans": "登录失败。未添加账号。"},
  "reauth_canceled": {"en": "Sign-in canceled. The account is unchanged.", "ko": "로그인이 취소되었습니다. 계정은 변경되지 않았습니다.", "ja": "ログインがキャンセルされました。アカウントは変更されていません。", "zh-Hans": "登录已取消。账号未更改。"},
  "reauth_failed": {"en": "Sign-in failed. The account is unchanged.", "ko": "로그인에 실패했습니다. 계정은 변경되지 않았습니다.", "ja": "ログインに失敗しました。アカウントは変更されていません。", "zh-Hans": "登录失败。账号未更改。"},
  "try_again": {"en": "Try again", "ko": "다시 시도", "ja": "再試行", "zh-Hans": "重试"},
  "delete": {"en": "Delete account", "ko": "계정 삭제", "ja": "アカウントを削除", "zh-Hans": "删除账号"},
  "delete_default_blocked": {"en": "Make another account the default first.", "ko": "먼저 다른 계정을 기본으로 설정하세요.", "ja": "先に別のアカウントを既定にしてください。", "zh-Hans": "先将其他账号设为默认。"},
  "delete_confirm": {"en": "Delete {}? Sessions that use it won't restart or restore with another account.", "ko": "‘{}’ 계정을 삭제할까요? 이 계정을 사용하는 세션은 다른 계정으로 재시작되거나 복원되지 않습니다.", "ja": "アカウント「{}」を削除しますか？このアカウントを使用するセッションが別のアカウントで再起動または復元されることはありません。", "zh-Hans": "删除 {}？使用该账号的会话不会改用其他账号重启或恢复。"},
  "delete_confirm_button": {"en": "Delete", "ko": "삭제", "ja": "削除", "zh-Hans": "删除"},
  "status_expired": {"en": "Sign-in expired", "ko": "로그인 만료", "ja": "ログイン期限切れ", "zh-Hans": "登录已过期"},
  "status_unreadable": {"en": "Can't read account", "ko": "계정을 읽을 수 없음", "ja": "アカウントを読み取れない", "zh-Hans": "无法读取账号"},
  "sign_in_again": {"en": "Sign in again", "ko": "다시 로그인", "ja": "再ログイン", "zh-Hans": "重新登录"},
  "run_failed_title": {"en": "Not started", "ko": "시작되지 않음", "ja": "未開始", "zh-Hans": "未启动"},
  "run_failed_expired": {"en": "The sign-in for account {} has expired. Sign in again in the Accounts popup.", "ko": "‘{}’ 계정의 로그인이 만료되었습니다. 계정 팝업에서 다시 로그인하세요.", "ja": "アカウント「{}」のログインの有効期限が切れました。アカウントのポップアップで再ログインしてください。", "zh-Hans": "账号 {} 的登录已过期。请在账号弹窗中重新登录。"},
  "run_failed_unreadable": {"en": "Account {} can't be read. Delete and re-add this account (if it's the default, first select “Make default” on another account or on “System default”).", "ko": "‘{}’ 계정을 읽을 수 없습니다. 이 계정을 삭제한 뒤 다시 추가하세요(기본 계정이면 먼저 다른 계정이나 ‘시스템 기본값’에서 ‘기본으로 설정’을 선택하세요).", "ja": "アカウント「{}」を読み取れません。このアカウントを削除してから追加し直してください（既定のアカウントの場合は、先に別のアカウントか「システムの既定」で「既定にする」を選択してください）。", "zh-Hans": "无法读取账号 {}。请删除此账号后重新添加（如果此账号是默认账号，请先将其他账号或“系统默认”设为默认）。"},
  "run_failed_missing": {"en": "Account {} no longer exists. Resume with another account or add an account.", "ko": "‘{}’ 계정이 더 이상 존재하지 않습니다. 다른 계정으로 대화를 재개하거나 계정을 추가하세요.", "ja": "アカウント「{}」はすでに削除されています。別のアカウントで会話を再開するか、アカウントを追加してください。", "zh-Hans": "账号 {} 已不存在。请使用其他账号继续对话或添加账号。"},
  "run_failed_remote": {"en": "The remote server has no account {}. Add the account on that server.", "ko": "원격 서버에 ‘{}’ 계정이 없습니다. 해당 서버에서 계정을 추가하세요.", "ja": "リモートサーバーにアカウント「{}」がありません。そのサーバーでアカウントを追加してください。", "zh-Hans": "远程服务器上没有账号 {}。请在该服务器上添加账号。"},
  "run_failed_no_switch": {"en": "No other account was used.", "ko": "다른 계정은 사용하지 않았습니다.", "ja": "別のアカウントは使用していません。", "zh-Hans": "未使用其他账号。"},
  "resume_title": {"en": "Resume with another account", "ko": "다른 계정으로 대화 재개", "ja": "別のアカウントで会話を再開", "zh-Hans": "使用其他账号继续对话"},
  "resume_current": {"en": "Current account", "ko": "현재 계정", "ja": "現在のアカウント", "zh-Hans": "当前账号"},
  "resume_note": {"en": "The conversation continues with the chosen account. The default account and other sessions stay the same.", "ko": "선택한 계정으로 대화를 이어갑니다. 기본 계정과 다른 세션은 그대로 유지됩니다.", "ja": "会話は選択したアカウントで続行します。既定のアカウントと他のセッションはそのままです。", "zh-Hans": "对话将使用所选账号继续。默认账号和其他会话保持不变。"},
  "resume_button": {"en": "Resume", "ko": "재개", "ja": "再開", "zh-Hans": "继续"},
  "resume_none": {"en": "No other account to resume with.", "ko": "대화를 이어갈 다른 계정이 없습니다.", "ja": "会話を再開できる別のアカウントがありません。", "zh-Hans": "没有可用于继续对话的其他账号。"},
  "resume_remote_list": {"en": "Accounts on {}", "ko": "{}의 계정", "ja": "{}のアカウント", "zh-Hans": "{} 上的账号"},
};

// at(key, lang, arg): the value of accounts.<key> in lang, with {} filled by arg.
export function at(key, lang = "en", arg) {
  const e = ACCOUNT_COPY[key];
  const v = (e && (e[lang] || e.en)) || key;
  return arg === undefined ? v : v.replace("{}", () => arg); // a callback keeps $& and the like in a name as typed
}

// accountTitle(product, lang): accounts.title of the claude or codex plugin.
export function accountTitle(product, lang = "en") {
  const e = ACCOUNT_TITLES[product] || ACCOUNT_TITLES.claude;
  return e[lang] || e.en;
}

// runFailedBody(cause, lang, arg): a notification body, the cause sentence and run_failed_no_switch after one space.
// cause is expired, unreadable, missing or remote.
export function runFailedBody(cause, lang = "en", arg) {
  return at("run_failed_" + cause, lang, arg) + " " + at("run_failed_no_switch", lang);
}
