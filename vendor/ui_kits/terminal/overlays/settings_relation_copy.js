// Copy for plugin settings that break a rule the plugin declares between its settings ("when these hold, these must
// hold too"), the Settings window's Save notice for them, and the two warnings Tasty posts to the notification list
// when it starts a plugin. Values for tasty lang/*.toml, under [settings.relation] and [plugin_notice].
// ko, ja and zh-Hans were written by Codex (zh-Hans terms from i18n/zh-Hans/glossary.json).
// settings.relation.save_blocked_one is the English singular form ({} = 1). As in the app's other _one keys, the other
// languages have no _one key in lang/*.toml and use settings.relation.save_blocked for every count; its values here only
// repeat theirs.
// plugin_notice.settings_changed_body takes the lines built from plugin_notice.settings_changed_item, joined by line
// breaks. plugin_notice.settings_mismatch_body takes the plugin's own rule sentences, one per line.
// The rule sentence under a row is the plugin's own text, not a key here.
export const SETTINGS_RELATION_COPY = {
  "settings.relation.save_blocked": {"en": "Not saved: {} settings don't match their rules.", "ko": "저장하지 못했습니다. 설정 {}개가 규칙을 충족하지 않습니다.", "ja": "保存できませんでした。{} 件の設定がルールを満たしていません。", "zh-Hans": "未保存。{} 项设置不符合各自的规则。"},
  "settings.relation.save_blocked_one": {"en": "Not saved: {} setting doesn't match its rule.", "ko": "저장하지 못했습니다. 설정 {}개가 규칙을 충족하지 않습니다.", "ja": "保存できませんでした。{} 件の設定がルールを満たしていません。", "zh-Hans": "未保存。{} 项设置不符合各自的规则。"},
  "settings.relation.save_blocked_outside": {"en": "A value changed outside this window can't be fixed here: change the setting it depends on, or reopen Settings.", "ko": "이 윈도우 밖에서 변경된 값은 여기서 수정할 수 없습니다. 이 값이 의존하는 설정을 바꾸거나 설정 윈도우를 다시 여세요.", "ja": "このウィンドウの外で変更された値は、ここでは修正できません。その値が依存する設定を変更するか、設定を開き直してください。", "zh-Hans": "在此窗口之外更改的值无法在此处修正。请更改该值所依赖的设置，或重新打开设置。"},
  "settings.relation.show": {"en": "Show", "ko": "보기", "ja": "表示", "zh-Hans": "查看"},
  "settings.relation.changed_outside": {"en": "Changed outside this window. Change the setting it depends on, or reopen Settings.", "ko": "이 윈도우 밖에서 변경된 값입니다. 이 값이 의존하는 설정을 바꾸거나 설정 윈도우를 다시 여세요.", "ja": "このウィンドウの外で変更された値です。その値が依存する設定を変更するか、設定を開き直してください。", "zh-Hans": "此值已在此窗口之外更改。请更改该值所依赖的设置，或重新打开设置。"},
  "settings.relation.tab_mark": {"en": "Settings here don't match their rules", "ko": "이곳에 규칙을 충족하지 않는 설정이 있습니다", "ja": "ここにはルールを満たしていない設定があります", "zh-Hans": "此处有设置不符合规则"},
  "plugin_notice.settings_changed_title": {"en": "Plugin '{}' settings were changed", "ko": "'{}' 플러그인의 설정이 변경되었습니다", "ja": "プラグイン '{}' の設定が変更されました", "zh-Hans": "插件 '{}' 的设置已更改"},
  "plugin_notice.settings_changed_body": {"en": "Tasty replaced values the plugin can't use:\n{}", "ko": "Tasty가 플러그인에서 사용할 수 없는 값을 다음과 같이 바꿨습니다:\n{}", "ja": "Tasty がプラグインで使用できない値を以下のように置き換えました：\n{}", "zh-Hans": "Tasty 已替换插件无法使用的值：\n{}"},
  "plugin_notice.settings_changed_item": {"en": "{}: {} → {}", "ko": "{}: {} → {}", "ja": "{}: {} → {}", "zh-Hans": "{}：{} → {}"},
  "plugin_notice.settings_mismatch_title": {"en": "Plugin '{}' settings don't match", "ko": "'{}' 플러그인의 설정이 규칙을 충족하지 않습니다", "ja": "プラグイン '{}' の設定がルールを満たしていません", "zh-Hans": "插件 '{}' 的设置不符合规则"},
  "plugin_notice.settings_mismatch_body": {"en": "{}\nThe plugin runs with these values. Change them in Settings.", "ko": "{}\n플러그인은 이 값으로 실행됩니다. 설정에서 값을 변경하세요.", "ja": "{}\nプラグインはこれらの値で動作します。設定で値を変更してください。", "zh-Hans": "{}\n插件使用这些值运行。请在设置中更改这些值。"},
};

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function relationCopy(key, lang = "en", ...args) {
  const row = SETTINGS_RELATION_COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
