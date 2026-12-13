// Copy for the reason line of an empty surface: why a surface that a plugin drew turned empty. Values for tasty
// lang/*.toml under [empty_surface]. All four languages were written by Codex (zh-Hans terms from
// i18n/zh-Hans/glossary.json). Each key takes one {}, the plugin's display name (manifest name), drawn as given.
const COPY = {
  "empty_surface.reason_plugin_disabled": {"en": "The '{}' plugin is disabled, so this surface can't be shown.", "ko": "'{}' 플러그인이 비활성화되어 이 서피스를 표시할 수 없습니다.", "ja": "プラグイン「{}」が無効になっているため、このサーフェスを表示できません。", "zh-Hans": "插件“{}”已禁用，无法显示此 Surface。"},
  "empty_surface.reason_plugin_removed": {"en": "The '{}' plugin was uninstalled, so this surface can't be shown.", "ko": "'{}' 플러그인이 제거되어 이 서피스를 표시할 수 없습니다.", "ja": "プラグイン「{}」がアンインストールされたため、このサーフェスを表示できません。", "zh-Hans": "插件“{}”已卸载，无法显示此 Surface。"},
  "empty_surface.reason_plugin_disconnected": {"en": "The '{}' plugin stopped responding, so this surface can't be shown.", "ko": "'{}' 플러그인이 응답하지 않아 이 서피스를 표시할 수 없습니다.", "ja": "プラグイン「{}」が応答しなくなったため、このサーフェスを表示できません。", "zh-Hans": "插件“{}”停止响应，无法显示此 Surface。"},
};
export { COPY as EMPTY_SURFACE_COPY };

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function emptyCopy(key, lang = "en", ...args) {
  const row = COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
