// Copy for sequential capture, the screenshot queue popup, its toasts, the history size setting and the four
// keybinding commands. Values for tasty lang/*.toml under the table each key names ([screenshot_queue], [toast],
// [transfer.error], [settings.general], [settings.keybindings]). Codex wrote every value in en, ko, ja and zh-Hans
// (zh-Hans terms from i18n/zh-Hans/glossary.json). Send a change back to Codex rather than editing a value by hand.
// {} is a number in queue_count, toast.screenshot_queue_added and the two viewer titles (position, then total); an
// English error reason in toast.screenshot_queue_paste_failed and toast.screenshot_queue_start_failed, as the app's
// toast.screenshot_start_failed. The ko value of toast.screenshot_queue_added is the user's own wording.
// settings.number.range_between, toast.screen_recording_permission_required and titlebar.close are the app's existing
// keys, repeated here with their values so the frames can draw them; they are not new.
// The four settings.keybindings rows end with a colon as every Keybindings row; a button or palette row that names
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
  "screenshot_queue.menu_item": {"en": "Screenshot queue…", "ko": "스크린샷 대기열…", "ja": "スクリーンショットキュー…", "zh-Hans": "截图队列…"},
  "screenshot_queue.title": {"en": "Screenshot queue", "ko": "스크린샷 대기열", "ja": "スクリーンショットキュー", "zh-Hans": "截图队列"},
  "screenshot_queue.queue_heading": {"en": "Queue", "ko": "대기열", "ja": "キュー", "zh-Hans": "队列"},
  "screenshot_queue.history_heading": {"en": "History", "ko": "히스토리", "ja": "履歴", "zh-Hans": "历史记录"},
  "screenshot_queue.queue_empty": {"en": "Captured screenshots appear here in paste order.", "ko": "캡처한 스크린샷은 붙여넣을 순서대로 여기에 표시됩니다.", "ja": "キャプチャしたスクリーンショットが貼り付け順にここに表示されます。", "zh-Hans": "截图会按粘贴顺序显示在此处。"},
  "screenshot_queue.history_empty": {"en": "Pasted screenshots appear here.", "ko": "붙여넣은 스크린샷은 여기에 표시됩니다.", "ja": "貼り付けたスクリーンショットがここに表示されます。", "zh-Hans": "已粘贴的截图会显示在此处。"},
  "screenshot_queue.history_off": {"en": "Screenshot history is off. Tasty deletes each screenshot as soon as it is pasted. To enable history, set its size above 0 in Settings > General.", "ko": "스크린샷 히스토리가 꺼져 있습니다. 스크린샷은 붙여넣는 즉시 삭제됩니다. 설정 > 일반에서 히스토리 보관 개수를 0보다 크게 설정하면 히스토리를 켤 수 있습니다.", "ja": "スクリーンショットの履歴は無効です。スクリーンショットは貼り付け直後に削除されます。履歴を有効にするには、設定 > 一般で保存件数を 1 以上に設定します。", "zh-Hans": "截图历史记录已关闭。截图粘贴后立即删除。在设置 > 常规中将保留数量设为大于 0 的值即可启用。"},
  "toast.screenshot_queue_added": {"en": "Screenshot added to the queue. Total: {}", "ko": "스크린샷 {}개가 복사되었습니다.", "ja": "スクリーンショットをキューに追加しました。キューには {} 枚あります。", "zh-Hans": "截图已加入队列，现有 {} 张。"},
  "toast.screenshot_queue_empty": {"en": "The screenshot queue is empty.", "ko": "스크린샷 대기열이 비어 있습니다.", "ja": "スクリーンショットキューは空です。", "zh-Hans": "截图队列为空。"},
  "toast.screenshot_queue_busy": {"en": "A paste from the screenshot queue is already in progress.", "ko": "대기열에 있는 스크린샷을 이미 붙여넣는 중입니다.", "ja": "キュー内のスクリーンショットを貼り付け中です。", "zh-Hans": "正在粘贴队列中的截图。"},
  "toast.screenshot_queue_paste_failed": {"en": "Couldn't paste the screenshot (it and any that follow stay in the queue): {}", "ko": "스크린샷을 붙여넣지 못했습니다(이 스크린샷부터 대기열에 남습니다): {}", "ja": "スクリーンショットを貼り付けられませんでした（このスクリーンショット以降はキューに残ります）: {}", "zh-Hans": "无法粘贴截图（该截图及其后的截图仍在队列中）：{}"},
  "toast.screenshot_queue_unsupported": {"en": "This remote terminal cannot confirm screenshot pastes, so Tasty skipped the paste. The screenshots stay in the queue.", "ko": "이 원격 터미널에서는 스크린샷 붙여넣기를 확인할 수 없어 붙여넣기를 건너뛰었습니다. 스크린샷은 대기열에 남아 있습니다.", "ja": "このリモートターミナルではスクリーンショットの貼り付けを確認できないため、貼り付けをスキップしました。スクリーンショットはキューに残っています。", "zh-Hans": "此远程终端无法确认截图粘贴，已跳过本次粘贴。截图仍在队列中。"},
  "toast.screenshot_queue_stopped_unknown": {"en": "Pasting stopped at a screenshot whose earlier paste was unconfirmed. Use “Paste next queued screenshot” only if it is missing from the terminal.", "ko": "이전 붙여넣기 결과를 확인하지 못한 스크린샷에서 붙여넣기를 멈췄습니다. 해당 스크린샷이 터미널에 없을 때만 ‘대기열의 다음 스크린샷 붙여넣기’를 사용합니다.", "ja": "前回の貼り付けを確認できなかったスクリーンショットで停止しました。ターミナルにそのスクリーンショットがない場合に限り、「キューの次のスクリーンショットを貼り付け」を使ってください。", "zh-Hans": "遇到上次粘贴未确认的截图，已停止粘贴。仅当终端中没有该截图时，请使用“粘贴队列中的下一张截图”。"},
  "toast.screenshot_queue_start_failed": {"en": "Couldn't start sequential capture: {}", "ko": "연속 캡처를 시작하지 못했습니다: {}", "ja": "連続キャプチャを開始できませんでした: {}", "zh-Hans": "无法开始连续截图：{}"},
  "toast.screenshot_queue_start_unsupported": {"en": "Sequential capture is unavailable on this operating system or in this display session.", "ko": "현재 운영 체제 또는 디스플레이 세션에서는 연속 캡처를 지원하지 않습니다.", "ja": "現在の OS またはディスプレイセッションでは連続キャプチャを利用できません。", "zh-Hans": "当前操作系统或显示会话不支持连续截图。"},
  "transfer.error.queue_kept": {"en": "The screenshot is still in the queue and can be pasted again from there.", "ko": "스크린샷은 대기열에 남아 있으며, 대기열에서 다시 붙여넣을 수 있습니다.", "ja": "スクリーンショットはキューに残っており、キューから再度貼り付けられます。", "zh-Hans": "截图仍在队列中，可以从队列再次粘贴。"},
  "settings.general.screenshot_history_label": {"en": "Screenshot history size:", "ko": "스크린샷 히스토리 보관 개수:", "ja": "スクリーンショット履歴の保存件数:", "zh-Hans": "截图历史记录保留数量："},
  "settings.general.screenshot_history_desc": {"en": "Set how many pasted screenshots to keep in history (0 to 100). Tasty keeps history only in memory, so it disappears when Tasty quits. Tasty deletes the screenshot’s image file when its entry is deleted from history or evicted because the limit is exceeded. Tasty keeps the image file when an entry is returned from history to the queue. Set to 0 to turn off history.", "ko": "붙여넣은 스크린샷의 히스토리 보관 개수를 설정합니다(0개에서 100개까지). 히스토리는 메모리에만 보관하므로 Tasty를 종료하면 사라집니다. 히스토리에서 항목을 삭제하거나 보관 한도를 넘어 항목이 밀려나면 해당 스크린샷의 이미지 파일을 삭제합니다. 히스토리 항목을 대기열로 되돌리면 이미지 파일은 남습니다. 0으로 설정하면 히스토리를 끕니다.", "ja": "貼り付けたスクリーンショットを履歴に残す枚数を 0〜100 枚で設定します。履歴はメモリにのみ保持されるため、Tasty を終了すると消えます。履歴から項目を削除した場合や、保存件数の上限を超えて項目が履歴から外れた場合は、該当するスクリーンショットの画像ファイルを削除します。履歴の項目をキューに戻すと、画像ファイルは残ります。0 にすると履歴は無効になります。", "zh-Hans": "设置历史记录中保留的已粘贴截图数量，范围为 0 到 100。历史记录仅保存在内存中，退出 Tasty 时消失。条目从历史记录中删除或因超出保留上限被移出时，删除对应截图的图像文件。将历史记录条目移回队列时，保留图像文件。设为 0 可关闭历史记录。"},
  "settings.keybindings.screenshot_queue_start_label": {"en": "Start sequential capture:", "ko": "연속 캡처 시작:", "ja": "連続キャプチャを開始:", "zh-Hans": "开始连续截图："},
  "settings.keybindings.screenshot_queue_frozen_label": {"en": "Capture from frozen preview:", "ko": "고정 화면에서 연속 캡처 시작:", "ja": "静止画から連続キャプチャ:", "zh-Hans": "从静态预览开始连续截图："},
  "settings.keybindings.screenshot_queue_paste_one_label": {"en": "Paste next queued screenshot:", "ko": "대기열의 다음 스크린샷 붙여넣기:", "ja": "キューの次のスクリーンショットを貼り付け:", "zh-Hans": "粘贴队列中的下一张截图："},
  "settings.keybindings.screenshot_queue_paste_all_label": {"en": "Paste all queued screenshots:", "ko": "대기열의 모든 스크린샷 붙여넣기:", "ja": "キューのすべてのスクリーンショットを貼り付け:", "zh-Hans": "粘贴队列中的所有截图："},
  "settings.number.range_between": {"en": "Between {} and {}. Value to save: {}.", "ko": "{} 이상 {} 이하입니다. 저장할 값: {}.", "ja": "{} 以上 {} 以下です。保存する値: {}。", "zh-Hans": "介于 {} 和 {} 之间。将保存的值：{}。"},
  "toast.screen_recording_permission_required": {"en": "Screen recording permission is required. Turn Tasty on in System Settings > Privacy & Security > Screen & System Audio Recording.", "ko": "화면 기록 권한이 필요합니다. 시스템 설정 > 개인정보 보호 및 보안 > 화면 및 시스템 오디오 기록에서 Tasty 를 켜 주세요.", "ja": "画面収録の権限が必要です。システム設定 > プライバシーとセキュリティ > 画面とシステムオーディオの収録で Tasty をオンにしてください。", "zh-Hans": "需要屏幕录制权限。请在系统设置 > 隐私与安全性 > 屏幕与系统音频录制中启用 Tasty。"},
};

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function cq(key, lang = "en", ...args) {
  const row = CAPTURE_QUEUE_COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
