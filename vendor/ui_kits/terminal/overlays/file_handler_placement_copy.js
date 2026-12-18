// Tasty UI kit — Settings › Handler › File Handlers › Open in (2026-12-18).
// App keys live under settings.file_handler.handlers.*: field_placement, placement_default, placement_tab,
// placement_workspace, placement_surface_{up,down,left,right}, placement_pane_{up,down,left,right},
// placement_changed, placement_remote. Surface and pane follow the app's existing split_surface / split_pane
// terms (ko 서피스 · ja サーフェス · zh-Hans Surface). de only checks length in the gallery.

// value = the file-handlers.toml open_placement value; "" = no user override (the default, a new tab)
const PLACEMENTS = ["", "new_tab", "new_workspace", "surface_up", "surface_down", "surface_left", "surface_right",
  "pane_up", "pane_down", "pane_left", "pane_right"];

const PLACEMENT_KEYS = {
  "": "placement_default", new_tab: "placement_tab", new_workspace: "placement_workspace",
  surface_up: "placement_surface_up", surface_down: "placement_surface_down", surface_left: "placement_surface_left", surface_right: "placement_surface_right",
  pane_up: "placement_pane_up", pane_down: "placement_pane_down", pane_left: "placement_pane_left", pane_right: "placement_pane_right",
};

const PLACEMENT_LANGS = ["en", "ko", "ja", "zh-Hans"];

const PLACEMENT_COPY = {
  en: {
    field_placement: "Open in",
    placement_default: "Default (new tab)", placement_tab: "New tab", placement_workspace: "New workspace",
    placement_surface_up: "Split surface above", placement_surface_down: "Split surface below",
    placement_surface_left: "Split surface left", placement_surface_right: "Split surface right",
    placement_pane_up: "Split pane above", placement_pane_down: "Split pane below",
    placement_pane_left: "Split pane left", placement_pane_right: "Split pane right",
    placement_changed: "location changed on save",
    placement_remote: "Remote files open in a new tab in the current remote workspace.",
  },
  ko: {
    field_placement: "열기 위치",
    placement_default: "기본값 (새 탭)", placement_tab: "새 탭", placement_workspace: "새 워크스페이스",
    placement_surface_up: "서피스 분할 · 위", placement_surface_down: "서피스 분할 · 아래",
    placement_surface_left: "서피스 분할 · 왼쪽", placement_surface_right: "서피스 분할 · 오른쪽",
    placement_pane_up: "페인 분할 · 위", placement_pane_down: "페인 분할 · 아래",
    placement_pane_left: "페인 분할 · 왼쪽", placement_pane_right: "페인 분할 · 오른쪽",
    placement_changed: "저장 시 위치 변경",
    placement_remote: "원격 파일은 현재 원격 워크스페이스의 새 탭에서 열립니다.",
  },
  ja: {
    field_placement: "開く位置",
    placement_default: "既定 (新しいタブ)", placement_tab: "新しいタブ", placement_workspace: "新しいワークスペース",
    placement_surface_up: "サーフェスを上に分割", placement_surface_down: "サーフェスを下に分割",
    placement_surface_left: "サーフェスを左に分割", placement_surface_right: "サーフェスを右に分割",
    placement_pane_up: "ペインを上に分割", placement_pane_down: "ペインを下に分割",
    placement_pane_left: "ペインを左に分割", placement_pane_right: "ペインを右に分割",
    placement_changed: "保存時に位置変更",
    placement_remote: "リモートファイルは現在のリモートワークスペースの新しいタブで開きます。",
  },
  "zh-Hans": {
    field_placement: "打开位置",
    placement_default: "默认（新标签页）", placement_tab: "新标签页", placement_workspace: "新工作区",
    placement_surface_up: "向上拆分 Surface", placement_surface_down: "向下拆分 Surface",
    placement_surface_left: "向左拆分 Surface", placement_surface_right: "向右拆分 Surface",
    placement_pane_up: "向上拆分窗格", placement_pane_down: "向下拆分窗格",
    placement_pane_left: "向左拆分窗格", placement_pane_right: "向右拆分窗格",
    placement_changed: "保存时更改位置",
    placement_remote: "远程文件将在当前远程工作区的新标签页中打开。",
  },
  de: {
    field_placement: "Öffnen in",
    placement_default: "Standard (neuer Tab)", placement_tab: "Neuer Tab", placement_workspace: "Neuer Arbeitsbereich",
    placement_surface_up: "Oberfläche oben teilen", placement_surface_down: "Oberfläche unten teilen",
    placement_surface_left: "Oberfläche links teilen", placement_surface_right: "Oberfläche rechts teilen",
    placement_pane_up: "Bereich oben teilen", placement_pane_down: "Bereich unten teilen",
    placement_pane_left: "Bereich links teilen", placement_pane_right: "Bereich rechts teilen",
    placement_changed: "Ort beim Speichern geändert",
    placement_remote: "Entfernte Dateien öffnen sich in einem neuen Tab des aktuellen entfernten Arbeitsbereichs.",
  },
};

const pc = (lang) => PLACEMENT_COPY[lang] || PLACEMENT_COPY.en;
const placementOptions = (lang) => PLACEMENTS.map((v) => ({ value: v, label: pc(lang)[PLACEMENT_KEYS[v]] }));

export { PLACEMENTS, PLACEMENT_KEYS, PLACEMENT_LANGS, PLACEMENT_COPY, pc, placementOptions };
