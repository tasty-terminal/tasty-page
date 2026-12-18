// The surface kinds the Preset editor specimens use, and the one rule for a kind icon's ink (2026-12-15).
// source: "builtin" (Tasty's own), "plugin" (a plugin declares it, official or added by the user, one rule for both),
// "missing" (a saved preset names it and no running plugin declares it).
// label: the declared name in en, ko, ja, zh-Hans. The built-in and official names are the app's current values.
// "plugin:…" kinds are made-up plugins; their names stand for what such a plugin would declare.
export const PRESET_KINDS = {
  terminal: { source: "builtin", icon: "terminal", label: { en: "Terminal", ko: "터미널", ja: "ターミナル", "zh-Hans": "终端" } },
  explorer: { source: "builtin", icon: "folder", label: { en: "Explorer", ko: "탐색기", ja: "エクスプローラー", "zh-Hans": "文件浏览器" } },
  markdown: { source: "plugin", icon: "markdown", label: { en: "Markdown", ko: "마크다운", ja: "マークダウン", "zh-Hans": "Markdown" } },
  image: { source: "plugin", icon: "image", label: { en: "Image", ko: "이미지", ja: "画像", "zh-Hans": "图像" } },
  html: { source: "plugin", icon: "html", label: { en: "HTML", ko: "HTML", ja: "HTML", "zh-Hans": "HTML" } },
  "plugin:logview": { source: "plugin", icon: "list", label: { en: "Structured log viewer", ko: "구조화된 로그 파일 뷰어", ja: "構造化ログファイルビューアー", "zh-Hans": "结构化日志文件查看器" } },
  "plugin:portscan": { source: "plugin", icon: "port", label: { en: "Port scanner", ko: "포트 스캐너", ja: "ポートスキャナー", "zh-Hans": "端口扫描器" } },
  "plugin:csv": { source: "plugin", label: { en: "CSV table", ko: "CSV 표", ja: "CSV テーブル", "zh-Hans": "CSV 表格" } }, // declares no icon
};
// plugins.attn_not_registered, the app's current value in each language.
export const NOT_REGISTERED = { en: "Not registered", ko: "등록 안 됨", ja: "未登録", "zh-Hans": "未注册" };

const BUILTIN_INK = { terminal: "var(--tasty-accent-success-raised)", explorer: "var(--tasty-accent-agent-raised)" };

// presetKind(kind, lang): { icon, label, accent, missing }. The icon tells kinds apart, not the color: a plugin kind
// always takes text-secondary and its name is never compared. A kind that declares no icon takes "file". A kind nobody
// declares keeps its saved id as the name, with a capital first letter, and takes "unknownItem" in text-muted.
export function presetKind(kind, lang = "en") {
  const k = PRESET_KINDS[kind];
  if (!k) return { icon: "unknownItem", label: kind.charAt(0).toUpperCase() + kind.slice(1), accent: "var(--tasty-text-muted)", missing: NOT_REGISTERED[lang] || NOT_REGISTERED.en };
  return { icon: k.icon || "file", label: k.label[lang] || k.label.en, accent: BUILTIN_INK[kind] || "var(--tasty-text-secondary)", missing: null };
}
