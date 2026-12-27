// Tasty UI kit: the label column of a settings subtab. The column is the subtab's longest label, its HelpHint and the
// gap before it included, clamped to [--tasty-settings-label-width 150, --tasty-settings-label-max-width 240]. The app
// measures it per subtab and language; the kit and the gallery pick the closest of these three.
//   LABEL_COL_MIN   everything fits 150
//   LABEL_COL_HINT  the longest label alone fits 150, so the column is wider by the glyph and its gap
//   LABEL_COL_MAX   anything longer
const LABEL_COL_MIN = "var(--tasty-settings-label-width)";
const LABEL_COL_HINT = "calc(var(--tasty-settings-label-width) + var(--tasty-help-hint-gap) + var(--tasty-help-hint-size))";
const LABEL_COL_MAX = "var(--tasty-settings-label-max-width)";

export { LABEL_COL_MIN, LABEL_COL_HINT, LABEL_COL_MAX };
