// Copy for sequential capture, the screenshot queue popup, its toasts, the history size setting and the three
// keybinding commands. Values for tasty lang/*.toml under the table each key names ([screenshot_queue], [toast],
// [transfer.error], [settings.general], [settings.keybindings]). Codex wrote every value in en, ko, ja and zh-Hans
// (zh-Hans terms from i18n/zh-Hans/glossary.json). Send a change back to Codex rather than editing a value by hand.
// {} is a number in queue_count, toast.screenshot_queue_added and the two viewer titles (position, then total); an
// English error reason in toast.screenshot_queue_paste_failed and toast.screenshot_queue_start_failed, as the app's
// toast.screenshot_start_failed. The ko value of toast.screenshot_queue_added is the user's own wording.
// settings.number.range_between, toast.screen_recording_permission_required and titlebar.close are the app's existing
// keys, repeated here with their values so the frames can draw them; they are not new.
// The three settings.keybindings rows end with a colon as every Keybindings row; a button or palette row that names
// the command drops it.
export const CAPTURE_QUEUE_COPY = {
  "screenshot_queue.capture_title": {"en": "Sequential capture", "ko": "연속 캡처", "ja": "連続キャプチャ", "zh-Hans": "连续截图"},
  "screenshot_queue.capture_hint": {"en": "Drag outside this popup to select an area to capture.", "ko": "팝업 바깥에서 드래그하면 캡처할 영역을 선택할 수 있습니다.", "ja": "ポップアップの外側をドラッグすると、キャプチャする範囲を選択できます。", "zh-Hans": "在弹窗外拖动以选择截图区域。"},
  "screenshot_queue.capture_empty": {"en": "The queue has no screenshots yet.", "ko": "대기열에 아직 스크린샷이 없습니다.", "ja": "キューにはまだスクリーンショットがありません。", "zh-Hans": "队列中暂无截图。"},
  "screenshot_queue.queue_count": {"en": "Queued: {}", "ko": "대기열: {}개", "ja": "キュー: {} 枚", "zh-Hans": "队列中：{} 张"},
  "screenshot_queue.end_capture": {"en": "End capture", "ko": "연속 캡처 끝내기", "ja": "連続キャプチャを終了", "zh-Hans": "结束连续截图"},
  "titlebar.close": {"en": "Close", "ko": "닫기", "ja": "閉じる", "zh-Hans": "关闭"},
  "screenshot_queue.delete": {"en": "Delete", "ko": "삭제", "ja": "削除", "zh-Hans": "删除"},
  "screenshot_queue.in_flight": {"en": "This screenshot is being pasted. You can delete or move it after the paste finishes.", "ko": "이 스크린샷을 붙여넣는 중입니다. 붙여넣기가 끝나면 삭제하거나 이동할 수 있습니다.", "ja": "このスクリーンショットを貼り付けています。貼り付けが終わると、削除や移動ができます。", "zh-Hans": "正在粘贴此截图。粘贴结束后才能删除或移动。"},
  "screenshot_queue.result_unknown": {"en": "The connection ended before the remote terminal confirmed the paste. This screenshot stays in the queue and may already be in the terminal. “Paste all queued screenshots” stops here. To paste this screenshot again, use “Paste next queued screenshot”.", "ko": "원격 터미널에서 붙여넣기를 확인하기 전에 연결이 끊겼습니다. 이 스크린샷은 대기열에 남아 있으며, 터미널에 이미 붙여넣어졌을 수도 있습니다. ‘대기열의 모든 스크린샷 붙여넣기’는 이 스크린샷에서 멈춥니다. 다시 붙여넣으려면 ‘대기열의 다음 스크린샷 붙여넣기’를 사용합니다.", "ja": "リモートターミナルでの貼り付けを確認する前に接続が切れました。このスクリーンショットはキューに残っていますが、ターミナルにはすでに貼り付けられている可能性があります。「キューのすべてのスクリーンショットを貼り付け」はここで停止します。再度貼り付けるには「キューの次のスクリーンショットを貼り付け」を使います。", "zh-Hans": "远程终端确认粘贴前，连接已断开。此截图仍在队列中，可能已粘贴到终端。“粘贴队列中的所有截图”会在此处停止。要再次粘贴此截图，请使用“粘贴队列中的下一张截图”。"},
  "screenshot_queue.viewer_title_queue": {"en": "Queue: {} of {}", "ko": "대기열: {} / {}", "ja": "キュー: {} / {}", "zh-Hans": "队列：{} / {}"},
  "screenshot_queue.viewer_title_history": {"en": "History: {} of {}", "ko": "히스토리: {} / {}", "ja": "履歴: {} / {}", "zh-Hans": "历史记录：{} / {}"},
  "screenshot_queue.queue_heading": {"en": "Queue", "ko": "대기열", "ja": "キュー", "zh-Hans": "队列"},
  "toast.screenshot_queue_added": {"en": "Screenshot added to the queue. Total: {}", "ko": "스크린샷 {}개가 복사되었습니다.", "ja": "スクリーンショットをキューに追加しました。キューには {} 枚あります。", "zh-Hans": "截图已加入队列，现有 {} 张。"},
  "toast.screenshot_queue_start_failed": {"en": "Couldn't start sequential capture: {}", "ko": "연속 캡처를 시작하지 못했습니다: {}", "ja": "連続キャプチャを開始できませんでした: {}", "zh-Hans": "无法开始连续截图：{}"},
  "toast.screenshot_queue_start_unsupported": {"en": "Sequential capture is unavailable on this operating system or in this display session.", "ko": "현재 운영 체제 또는 디스플레이 세션에서는 연속 캡처를 지원하지 않습니다.", "ja": "現在の OS またはディスプレイセッションでは連続キャプチャを利用できません。", "zh-Hans": "当前操作系统或显示会话不支持连续截图。"},
  "settings.keybindings.screenshot_queue_start_label": {"en": "Start sequential capture:", "ko": "연속 캡처 시작:", "ja": "連続キャプチャを開始:", "zh-Hans": "开始连续截图："},
  "settings.keybindings.screenshot_queue_paste_one_label": {"en": "Paste next queued screenshot:", "ko": "대기열의 다음 스크린샷 붙여넣기:", "ja": "キューの次のスクリーンショットを貼り付け:", "zh-Hans": "粘贴队列中的下一张截图："},
  "settings.keybindings.screenshot_queue_paste_all_label": {"en": "Paste all queued screenshots:", "ko": "대기열의 모든 스크린샷 붙여넣기:", "ja": "キューのすべてのスクリーンショットを貼り付け:", "zh-Hans": "粘贴队列中的所有截图："},
  "toast.screen_recording_permission_required": {"en": "Screen recording permission is required. Turn Tasty on in System Settings > Privacy & Security > Screen & System Audio Recording.", "ko": "화면 기록 권한이 필요합니다. 시스템 설정 > 개인정보 보호 및 보안 > 화면 및 시스템 오디오 기록에서 Tasty 를 켜 주세요.", "ja": "画面収録の権限が必要です。システム設定 > プライバシーとセキュリティ > 画面とシステムオーディオの収録で Tasty をオンにしてください。", "zh-Hans": "需要屏幕录制权限。请在系统设置 > 隐私与安全性 > 屏幕与系统音频录制中启用 Tasty。"},
};

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function cq(key, lang = "en", ...args) {
  const row = CAPTURE_QUEUE_COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
