// Tasty UI kit: the time formats of Settings › General › Time format in Properties, with the example line each one shows.
// The line under the row follows the chosen format, so it is read in place, not in the HelpHint (RULES.md section 10).
// The kit's settings window and the gallery's rows share this table.
//   [saved value, pattern, the fixed sample instant in that format]
const TIME_FORMATS = [
  ["minutes", "%Y-%m-%d %H:%M", "2026-10-21 12:12"],
  ["seconds", "%Y-%m-%d %H:%M:%S", "2026-10-21 12:12:05"],
  ["seconds_offset", "%Y-%m-%d %H:%M:%S %:z", "2026-10-21 12:12:05 +09:00"],
];
// An unknown value shows the default, minutes.
const timeFormatExample = (value) => (TIME_FORMATS.find(([v]) => v === value) || TIME_FORMATS[0])[2];

export { TIME_FORMATS, timeFormatExample };
