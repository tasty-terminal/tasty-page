// Copy for the surface state screens: local rendering paused, connection lost, turned off, turning on and off, and a
// surface that could not be created, plus the two power toasts. Values for tasty lang/*.toml under [surface_state] and
// [toast]. All four languages were written by Codex (zh-Hans terms from i18n/zh-Hans/glossary.json).
// surface_state.minimize_display and surface_state.turn_off are command names (palette, keybinding list, menu row).
// The two toasts take one {}, the error message, untranslated.
const COPY = {
  "surface_state.minimized_title": {"en": "Local rendering paused", "ko": "로컬 렌더링 일시 중지됨", "ja": "ローカル描画の一時停止", "zh-Hans": "本地渲染暂停"},
  "surface_state.minimized_body": {"en": "The surface keeps running and the remote connection stays active.", "ko": "서피스는 계속 실행되고 원격 연결도 유지됩니다.", "ja": "サーフェスは動作を続け、リモート接続も維持されます。", "zh-Hans": "Surface 继续运行，远程连接保持畅通。"},
  "surface_state.show_screen": {"en": "Show read-only view", "ko": "읽기 전용으로 보기", "ja": "読み取り専用で表示", "zh-Hans": "以只读方式显示"},
  "surface_state.stop_remote_display": {"en": "Stop remote display", "ko": "원격 표시 중지", "ja": "リモート表示を停止", "zh-Hans": "停止远程显示"},
  "surface_state.minimize_display": {"en": "Pause local rendering", "ko": "로컬 렌더링 일시 중지", "ja": "ローカル描画を一時停止", "zh-Hans": "暂停本地渲染"},
  "surface_state.disconnected_title": {"en": "Connection lost", "ko": "연결 끊김", "ja": "接続が切れました", "zh-Hans": "连接中断"},
  "surface_state.disconnected_body": {"en": "The surface on the other computer keeps running.", "ko": "다른 컴퓨터의 서피스는 계속 실행됩니다.", "ja": "別のコンピューター上のサーフェスは動作を続けます。", "zh-Hans": "另一台电脑上的 Surface 仍在运行。"},
  "surface_state.off_title": {"en": "Turned off", "ko": "꺼짐", "ja": "オフ", "zh-Hans": "已关闭"},
  "surface_state.off_body": {"en": "Turn on to start the surface again using saved information.", "ko": "켜면 저장된 정보를 사용해 서피스를 다시 시작합니다.", "ja": "オンにすると、保存した情報を使ってサーフェスを起動します。", "zh-Hans": "开启后将使用已保存的信息启动 Surface。"},
  "surface_state.turn_on": {"en": "Turn on", "ko": "켜기", "ja": "オンにする", "zh-Hans": "开启"},
  "surface_state.turn_off": {"en": "Turn off", "ko": "끄기", "ja": "オフにする", "zh-Hans": "关闭"},
  "surface_state.turning_on": {"en": "Turning on…", "ko": "켜는 중…", "ja": "オンにしています…", "zh-Hans": "正在开启…"},
  "surface_state.turning_off": {"en": "Turning off…", "ko": "끄는 중…", "ja": "オフにしています…", "zh-Hans": "正在关闭…"},
  "surface_state.create_failed_title": {"en": "Couldn't initialize this surface", "ko": "이 서피스를 초기화할 수 없습니다", "ja": "このサーフェスを初期化できませんでした", "zh-Hans": "Surface 初始化失败"},
  "toast.surface_turn_off_failed": {"en": "Couldn't turn off the surface. It's still running. Error: {}", "ko": "서피스를 끄지 못했습니다. 계속 실행 중입니다. 오류: {}", "ja": "サーフェスをオフにできませんでした。引き続き動作しています。エラー：{}", "zh-Hans": "Surface 关闭失败，仍在运行。错误：{}"},
  "toast.surface_turn_on_failed": {"en": "Couldn't turn on the surface. It's still off. Error: {}", "ko": "서피스를 켜지 못했습니다. 여전히 꺼져 있습니다. 오류: {}", "ja": "サーフェスをオンにできませんでした。オフのままです。エラー：{}", "zh-Hans": "Surface 开启失败，仍处于关闭状态。错误：{}"},
};
export { COPY as SURFACE_STATE_COPY };

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function stateCopy(key, lang = "en", ...args) {
  const row = COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
