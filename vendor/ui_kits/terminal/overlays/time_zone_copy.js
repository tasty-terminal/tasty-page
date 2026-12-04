// Tasty UI kit — copy for the time zone the app shows times in: the run after the example in the Settings › General
// time format caption, and the toast raised when the computer's time zone can't be read.
// New keys, four languages each. ko, ja and zh-Hans were written by Codex from the en value; zh-Hans follows
// i18n/zh-Hans/glossary.json.
//
//   settings.general.props_time_zone          the run after the example. {} is the zone, a mono run: the IANA name,
//                                            "UTC" when the zone wasn't read, or props_time_zone_unnamed filled
//   settings.general.props_time_zone_unnamed  a zone read with no IANA name. {} is its UTC offset at the example
//                                            instant, written UTC+09:00; the mono run ends with the offset
//   settings.general.props_time_zone_unread   the callout under the row while the zone wasn't read
//   toast.time_zone_unread                    the toast raised once when the zone wasn't read
// The last two read the same in every language. The spacing around {} is part of each value.

export const TIME_ZONE_LANGS = ["en", "ko", "ja", "zh-Hans"];

export const TIME_ZONE_COPY = {
  "settings.general.props_time_zone": { "en": "Time zone: {}", "ko": "시간대: {}", "ja": "タイムゾーン: {}", "zh-Hans": "时区：{}" },
  "settings.general.props_time_zone_unnamed": { "en": "{} (no name)", "ko": "{} (이름 없음)", "ja": "{}（名称なし）", "zh-Hans": "{}（无名称）" },
  "settings.general.props_time_zone_unread": { "en": "Could not read this computer's time zone. Showing times in UTC.", "ko": "이 컴퓨터의 시간대를 읽지 못했습니다. 시각을 UTC로 표시합니다.", "ja": "このコンピューターのタイムゾーンを読み取れませんでした。UTCで表示します。", "zh-Hans": "无法读取此计算机的时区。按 UTC 显示时间。" },
  "toast.time_zone_unread": { "en": "Could not read this computer's time zone. Showing times in UTC.", "ko": "이 컴퓨터의 시간대를 읽지 못했습니다. 시각을 UTC로 표시합니다.", "ja": "このコンピューターのタイムゾーンを読み取れませんでした。UTCで表示します。", "zh-Hans": "无法读取此计算机的时区。按 UTC 显示时间。" },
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
