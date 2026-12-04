// Tasty UI kit — copy for the time zone the app shows times in: the run after the example in the Settings › General
// time format caption.
// New keys, four languages each. ko, ja and zh-Hans were written by Codex from the en value; zh-Hans follows
// i18n/zh-Hans/glossary.json.
//
//   settings.general.props_time_zone          the run after the example. {} is the zone, a mono run: the IANA name,
//                                            "UTC" when the zone wasn't read, or props_time_zone_unnamed filled
//   settings.general.props_time_zone_unnamed  a zone read with no IANA name. {} is its UTC offset at the example
//                                            instant, written UTC+09:00; the mono run ends with the offset
// The spacing around {} is part of each value.

export const TIME_ZONE_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const TIME_ZONE_COPY = {
  "settings.general.props_time_zone": { "en": "Time zone: {}", "ko": "시간대: {}", "ja": "タイムゾーン: {}", "zh-Hans": "时区：{}" },
  "settings.general.props_time_zone_unnamed": { "en": "{} (no name)", "ko": "{} (이름 없음)", "ja": "{}（名称なし）", "zh-Hans": "{}（无名称）" },
};

// tzc(key, lang): the value for key in lang.
export function tzc(key, lang = "en") {
  const e = TIME_ZONE_COPY[key];
  return (e && (e[lang] || e.en)) || key;
}

// fill(value, run): value split around its {}, as [before, run, after].
export function fill(value, run) {
  const i = value.indexOf("{}");
  return i < 0 ? [value, run, ""] : [value.slice(0, i), run, value.slice(i + 2)];
}
