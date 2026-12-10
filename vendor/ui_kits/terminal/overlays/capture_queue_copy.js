// Copy for sequential capture, the screenshot queue popup, its toasts, the history size setting and the three
// keybinding commands. Values for tasty lang/*.toml under the table each key names ([screenshot_queue], [toast],
// [transfer.error], [settings.general], [settings.keybindings]). Codex wrote every value in en, ko, ja and zh-Hans
// (zh-Hans terms from i18n/zh-Hans/glossary.json). Send a change back to Codex rather than editing a value by hand.
// {} is a number in queue_count, toast.screenshot_queue_added and the two viewer titles (position, then total); an
// English error reason in toast.screenshot_queue_paste_failed and toast.screenshot_queue_start_failed, as the app's
// toast.screenshot_start_failed. The ko value of toast.screenshot_queue_added is the user's own wording.
// settings.number.range_between and toast.screen_recording_permission_required are the app's existing keys, repeated
// here with their values so the frames can draw them; they are not new.
// The three settings.keybindings rows end with a colon as every Keybindings row; a button or palette row that names
// the command drops it.
export const CAPTURE_QUEUE_COPY = {
  "settings.keybindings.screenshot_queue_start_label": {"en": "Start sequential capture:", "ko": "연속 캡처 시작:", "ja": "連続キャプチャを開始:", "zh-Hans": "开始连续截图："},
  "settings.keybindings.screenshot_queue_paste_one_label": {"en": "Paste next queued screenshot:", "ko": "대기열의 다음 스크린샷 붙여넣기:", "ja": "キューの次のスクリーンショットを貼り付け:", "zh-Hans": "粘贴队列中的下一张截图："},
  "settings.keybindings.screenshot_queue_paste_all_label": {"en": "Paste all queued screenshots:", "ko": "대기열의 모든 스크린샷 붙여넣기:", "ja": "キューのすべてのスクリーンショットを貼り付け:", "zh-Hans": "粘贴队列中的所有截图："},
};

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function cq(key, lang = "en", ...args) {
  const row = CAPTURE_QUEUE_COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
