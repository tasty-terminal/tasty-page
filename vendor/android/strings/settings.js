// App strings of the Android Settings pages: the Settings page, General and its language setting, Keybindings,
// Accessibility, Import and export, and About. The same form as remote.js: the
// one source the Android app copies into its string resources, English set here by the design, a key per resource
// name, %1$s the resource's own argument mark. The entries from settings_general on have ja, ko and zh-Hans beside en,
// written by Codex (zh-Hans with the glossary's terms); the Language entries before them have drafts in
// length-samples.js. The keybinding entries start with keybind_, apart from the SSH keys_ entries of remote.js.
//
// The names of the languages are values, not copy, and are never translated: each language shows under its own name
// on every screen language. They are in LANGUAGE_NAMES, in the order the list shows them, after System default. The
// tag is the stored value's name, the same as the desktop's general.language.
import { fill, pick } from "./remote.js";

export const LANGUAGE_NAMES = [
  ["en", "English"],
  ["ja", "日本語"],
  ["ko", "한국어"],
  ["zh-Hans", "简体中文"],
];

export const SETTINGS_STRINGS = {
  // The Tasty menu
  menu_settings: { en: "Settings" },

  // The Settings page
  settings_title: { en: "Settings" },
  settings_general_heading: { en: "General" },

  // The language setting
  settings_language: { en: "Language" },
  settings_language_popup_title: { en: "Language" },
  settings_language_system: { en: "System default", note: "The choice that follows the device language. Android's own app language screen uses the same words" },
  settings_language_using: { en: "Using %1$s", note: "Detail line of the Language row when the stored choice does not name the language on screen: System default, or a value not in the list", args: ["name of the language on screen, in its own words"] },
  settings_language_missing: { en: "%1$s (not found)", note: "A stored value that is not one of the choices, on the row and as the last row of the list", args: ["stored value"] },

  // The Settings page's rows, each opening a page under it (2026-12-17). Each page takes its row's words as its title.
  settings_general: { en: "General", ja: "一般", ko: "일반", "zh-Hans": "常规", note: "Row on the Settings page and title of the page it opens. Replaces settings_general_heading" },
  settings_keys: { en: "Keybindings", ja: "キーバインド", ko: "단축키", "zh-Hans": "按键绑定", note: "Row on the Settings page and title of the page it opens. The desktop's word for the same settings" },
  settings_accessibility: { en: "Accessibility", ja: "ユーザー補助", ko: "접근성", "zh-Hans": "无障碍", note: "Row on the Settings page and title of the page it opens" },
  settings_transfer: { en: "Import and export", ja: "インポートとエクスポート", ko: "가져오기 및 내보내기", "zh-Hans": "导入和导出", note: "Row on the Settings page and title of the page it opens: all settings to and from a file" },

  // Import and export of all settings
  transfer_export: { en: "Export settings", ja: "設定をエクスポート", ko: "설정 내보내기", "zh-Hans": "导出设置", note: "Row: opens the system file picker to save a file" },
  transfer_export_detail: { en: "Choose what goes in the file", ja: "ファイルに含める項目を選択", ko: "파일에 넣을 항목 선택", "zh-Hans": "选择要写入文件的项目", note: "Detail line of Export settings, which opens a page with a check row for each part" },
  transfer_import: { en: "Import settings", ja: "設定をインポート", ko: "설정 가져오기", "zh-Hans": "导入设置", note: "Row: opens the system file picker to pick a file" },
  transfer_import_detail: { en: "Shows what changes before applying", ja: "適用前に変更内容を表示", ko: "적용 전에 변경 사항 표시", "zh-Hans": "应用前显示更改内容", note: "Detail line of Import settings" },
  transfer_file_name: { en: "tasty-settings.toml", ja: "tasty-settings.toml", ko: "tasty-settings.toml", "zh-Hans": "tasty-settings.toml", note: "File name, the SAME in every language" },
  transfer_exported: { en: "Saved %1$s", ja: "%1$s を保存しました", ko: "%1$s 저장 완료", "zh-Hans": "已保存 %1$s", note: "Band after export. The name is the one the picker returned", args: ["file name"] },
  transfer_export_failed: { en: "Couldn't save %1$s", ja: "%1$s を保存できませんでした", ko: "%1$s 저장 실패", "zh-Hans": "无法保存 %1$s", note: "Band title when the export failed", args: ["file name"] },
  transfer_import_failed: { en: "Couldn't import %1$s", ja: "%1$s をインポートできませんでした", ko: "%1$s 가져오기 실패", "zh-Hans": "无法导入 %1$s", note: "Band title when the import failed", args: ["file name"] },
  transfer_not_settings: { en: "This file isn't a Tasty settings file.", ja: "Tasty の設定ファイルではありません。", ko: "Tasty 설정 파일이 아닙니다.", "zh-Hans": "这不是 Tasty 设置文件。", note: "Band text: the file is not one Tasty exported" },
  transfer_unreadable: { en: "The file couldn't be read.", ja: "ファイルを読み込めませんでした。", ko: "파일을 읽을 수 없습니다.", "zh-Hans": "无法读取文件。", note: "Band text: the file could not be opened or read" },
  transfer_imported: { en: "Settings imported", ja: "設定をインポートしました", ko: "설정을 가져왔습니다", "zh-Hans": "已导入设置", note: "Band after an import was applied" },
  transfer_preview_title: { en: "Import settings", ja: "設定をインポート", ko: "설정 가져오기", "zh-Hans": "导入设置", note: "Title of the page that shows what an import changes. The file name is its second line" },
  transfer_preview_summary: { en: "Parts you select replace yours. Layouts are added to the spare layouts instead. The rest stay as they are.", ja: "選択した項目は現在の設定を置き換えます。ただし、レイアウトは予備のレイアウトに追加されます。ほかの項目はそのままです。", ko: "선택한 항목은 현재 설정을 대체합니다. 단, 레이아웃은 예비 레이아웃에 추가됩니다. 나머지 항목은 그대로 유지됩니다.", "zh-Hans": "所选项目将替换你现有的对应项目。布局则会添加到备用布局中。其余项目保持不变。", note: "Text at the top of the import page" },
  transfer_same_title: { en: "Nothing to change", ja: "変更なし", ko: "변경 사항 없음", "zh-Hans": "无需更改", note: "In place of the preview when the file holds the settings already in effect" },
  transfer_same_body: { en: "Everything that can be imported is the same as what you have.", ja: "インポートできる項目はすべて現在の設定と同じです。", ko: "가져올 수 있는 모든 항목이 현재 설정과 같습니다.", "zh-Hans": "所有可导入的项目都与你现有的内容相同。", note: "Under the title Nothing to change. Rows with counts follow" },
  transfer_file_heading: { en: "File", ja: "ファイル", ko: "파일", "zh-Hans": "文件", note: "Group heading over Export settings and Import settings" },
  transfer_plain: { en: "The file is not encrypted. Anyone who has it can read it.", ja: "ファイルは暗号化されません。ファイルを持っている人は誰でも内容を読めます。", ko: "파일은 암호화되지 않습니다. 파일을 가진 사람은 누구나 내용을 볼 수 있습니다.", "zh-Hans": "文件未加密。拿到文件的任何人都能读取内容。", note: "Text at the top of the export page" },
  transfer_draft_export: { en: "Unsaved keybinding changes are not included.", ja: "未保存のキーバインドの変更は含まれません。", ko: "저장하지 않은 단축키 변경 사항은 포함되지 않습니다.", "zh-Hans": "不包含尚未保存的按键绑定更改。", note: "Band on a page that exports or saves settings" },
  transfer_draft_import: { en: "Your unsaved keybinding changes will be lost.", ja: "未保存のキーバインドの変更は失われます。", ko: "저장하지 않은 단축키 변경 사항은 사라집니다.", "zh-Hans": "尚未保存的按键绑定更改将丢失。", note: "Warning under the Keybindings row on the import page" },
  transfer_save_file: { en: "Save to file", ja: "ファイルに保存", ko: "파일로 저장", "zh-Hans": "保存到文件", note: "Button: opens the system picker to save" },
  transfer_over_title: { en: "Too large to save", ja: "サイズが大きすぎて保存できません", ko: "크기 초과로 저장 불가", "zh-Hans": "过大，无法保存", note: "Band title" },
  transfer_over_body: { en: "These settings take %1$s, and the limit is %2$s. Leave out a part or use smaller icons.", ja: "設定のサイズは %1$s で、上限は %2$s です。一部の項目を外すか、小さいアイコンを使ってください。", ko: "설정 크기는 %1$s, 한도는 %2$s입니다. 일부 항목을 빼거나 더 작은 아이콘을 사용하세요.", "zh-Hans": "设置大小为 %1$s，上限为 %2$s。请取消选择部分项目或使用更小的图标。", note: "Band text", args: ["size, such as 4.6 MiB", "limit, 4 MiB"] },
  transfer_newer: { en: "It was saved by a newer version of Tasty. Update the app, then import it again.", ja: "新しいバージョンの Tasty で保存されています。アプリを更新してから、もう一度インポートしてください。", ko: "더 최신 버전의 Tasty에서 저장했습니다. 앱을 업데이트한 후 다시 가져오세요.", "zh-Hans": "由更高版本的 Tasty 保存。请更新应用后重新导入。", note: "Band text: why a file could not be imported" },
  transfer_failed_title: { en: "Couldn't apply the settings", ja: "設定を適用できませんでした", ko: "설정 적용 실패", "zh-Hans": "无法应用设置", note: "Band title" },
  transfer_failed_body: { en: "The import was cancelled.", ja: "インポートをキャンセルしました。", ko: "가져오기가 취소되었습니다.", "zh-Hans": "导入已取消。", note: "Band text. It says no more than that: a language the user chose since stays" },
  transfer_can_heading: { en: "Can be imported", ja: "インポート可能", ko: "가져올 수 있는 항목", "zh-Hans": "可导入", note: "Group heading over check rows" },
  transfer_unused: { en: "Not used on Android", ja: "Android では未使用", ko: "Android에서 사용하지 않음", "zh-Hans": "Android 不使用的设置", note: "Row and page title: parts of the settings that only other platforms use" },
  transfer_unread_heading: { en: "Can't be read", ja: "読み込み不可", ko: "읽을 수 없는 항목", "zh-Hans": "无法读取", note: "Group heading over parts that cannot be imported, each with a reason" },
  transfer_unknown: { en: "This version doesn't know it", ja: "このバージョンでは認識できません", ko: "이 버전에서 인식할 수 없음", "zh-Hans": "当前版本无法识别", note: "Reason line of a part of the settings" },
  transfer_part_newer: { en: "Saved in a newer format", ja: "新しい形式で保存されています", ko: "최신 형식으로 저장됨", "zh-Hans": "以较新格式保存", note: "Reason line of a part" },
  transfer_invalid: { en: "Has a value that isn't valid", ja: "無効な値があります", ko: "잘못된 값 포함", "zh-Hans": "含无效值", note: "Reason line of a part" },
  transfer_icon_over: { en: "Has an icon over %1$s", ja: "%1$s を超えるアイコンがあります", ko: "%1$s 초과 아이콘 포함", "zh-Hans": "含超过 %1$s 的图标", note: "Reason line of a part: an SVG icon in it is too large", args: ["limit, 256 KiB"] },
  transfer_none_title: { en: "Nothing to import", ja: "インポートする項目なし", ko: "가져올 항목 없음", "zh-Hans": "无可导入项", note: "In place of the import page's content" },
  transfer_none_body: { en: "Android can't use any part of these settings.", ja: "Android で使える設定がありません。", ko: "Android에서 사용할 수 있는 설정이 없습니다.", "zh-Hans": "这些设置中没有可用于 Android 的项目。", note: "Under it" },
  transfer_changes: { en: { one: "%1$d change", other: "%1$d changes" }, ja: "変更%1$d件", ko: "변경 %1$d개", "zh-Hans": "%1$d 项更改", note: "Short value at a row's end", args: ["changes"] },
  transfer_no_change: { en: "No change", ja: "変更なし", ko: "변경 없음", "zh-Hans": "无更改", note: "Short value at a row's end" },
  transfer_show: { en: "Show changes: %1$s", ja: "%1$sの変更内容を表示", ko: "%1$s 변경 사항 보기", "zh-Hans": "查看更改：%1$s", note: "Content description of the button that shows a part's changes", args: ["part name, such as Keybindings"] },
  transfer_other_platform: { en: "Saved on %1$s.", ja: "%1$s で保存されました。", ko: "%1$s에서 저장했습니다.", "zh-Hans": "保存于 %1$s。", note: "First sentence of a note under a part that another platform saved. The next three strings follow it, and without any of them it is left out", args: ["Linux, macOS or Windows"] },
  transfer_reset_here: { en: { one: "%1$d setting isn't included, so it goes back to its default.", other: "%1$d settings aren't included, so they go back to their defaults." }, ja: "設定%1$d件が含まれていないため、初期設定に戻ります。", ko: "설정 %1$d개가 포함되어 있지 않아 기본값으로 돌아갑니다.", "zh-Hans": "%1$d 项设置未包含在内，因此将恢复为默认值。", note: "A sentence of the note under a part: settings what was saved does not have, as from another platform or an older version, that change to their default. Alone, or after transfer_other_platform", args: ["settings"] },
  transfer_default_taken: { en: { one: "%1$d action isn't included. Some or all of its default shortcuts aren't set because other actions use them.", other: "%1$d actions aren't included. Some or all of their default shortcuts aren't set because other actions use them." }, ja: "アクション%1$d件が含まれていません。初期設定のショートカットの一部またはすべては、他のアクションが使用しているため割り当てられません。", ko: "동작 %1$d개가 포함되어 있지 않습니다. 기본 단축키의 일부 또는 전부는 다른 동작에서 사용 중이어서 할당되지 않습니다.", "zh-Hans": "%1$d 个操作未包含在内。部分或全部默认快捷键已被其他操作使用，因此不会分配。", note: "A sentence of the note under Keybindings, after transfer_reset_here: actions what was saved does not have, whose default keys are used by other actions in it, so that some or none are left. Not counted in transfer_reset_here", args: ["actions"] },
  transfer_left_out: { en: { one: "%1$d value is dropped because it can't be used here.", other: "%1$d values are dropped because they can't be used here." }, ja: "ここでは使えない値が%1$d個除外されます。", ko: "여기에서 사용할 수 없는 값 %1$d개가 제외됩니다.", "zh-Hans": "将丢弃此处无法使用的 %1$d 个值。", note: "Last sentence. The values are those this app cannot use, also from an Android file", args: ["values"] },
  transfer_add: { en: "%1$d to add", ja: "%1$d件追加", ko: "%1$d개 추가", "zh-Hans": "将添加 %1$d 个", note: "Short value at the Layout row's end: layouts that will be added to the spare ones", args: ["layouts to add"] },
  transfer_add_none: { en: "Nothing to add", ja: "追加なし", ko: "추가할 항목 없음", "zh-Hans": "无可添加项", note: "The same value when there are none" },
  transfer_add_note: { en: "Added to Spare layouts. Active layouts stay as they are.", ja: "予備のレイアウトに追加します。有効なレイアウトは変わりません。", ko: "예비 레이아웃에 추가합니다. 활성 레이아웃은 그대로 유지됩니다.", "zh-Hans": "将添加到备用布局。活动布局保持不变。", note: "Note under the Layout row of an import" },
  transfer_add_same: { en: { one: "%1$d is left out because you have the same one.", other: "%1$d are left out because you have the same ones." }, ja: "同じレイアウトがすでにあるため、%1$d件は除外します。", ko: "이미 있는 레이아웃과 같은 %1$d개는 제외합니다.", "zh-Hans": "将跳过与现有布局相同的 %1$d 个布局。", note: "Next sentence of that note, about layouts", args: ["layouts left out"] },
  transfer_replace_buttons: { en: "The buttons, menus and icons you have now are replaced.", ja: "現在のボタン、メニュー、アイコンが置き換わります。", ko: "현재 버튼, 메뉴, 아이콘이 가져온 항목으로 바뀝니다.", "zh-Hans": "将替换当前的按钮、菜单和图标。", note: "Text on the page that shows what importing Easy controls changes" },
  transfer_replace_pad: { en: "The size, keys and icons you have now are replaced.", ja: "現在のサイズ、キー、アイコンが置き換わります。", ko: "현재 크기, 키, 아이콘이 가져온 항목으로 바뀝니다.", "zh-Hans": "将替换当前的大小、按键和图标。", note: "Text on the page that shows what importing the floating keys changes. The size is the rows and columns" },
  transfer_reading: { en: "Reading the file", ja: "ファイルを読み込み中", ko: "파일 읽는 중", "zh-Hans": "正在读取文件", note: "Progress row over the rows of Import and export, with Cancel, while a picked file is read" },
  transfer_saving: { en: "Saving the file", ja: "ファイルを保存中", ko: "파일 저장 중", "zh-Hans": "正在保存文件", note: "Progress row there, with no Cancel, while the picked file is written" },
  transfer_applying: { en: "Applying the settings", ja: "設定を適用中", ko: "설정 적용 중", "zh-Hans": "正在应用设置", note: "Progress title in place of the import page while an import is applied, from a file or a slot" },
  transfer_file_over: { en: "The file is over %1$s, the most a settings file can be.", ja: "ファイルのサイズが設定ファイルの上限である %1$s を超えています。", ko: "파일 크기가 설정 파일의 한도인 %1$s를 초과합니다.", "zh-Hans": "文件大小超过了设置文件的上限 %1$s。", note: "Band text: why a file could not be imported", args: ["limit, 4 MiB"] },
  transfer_file_damaged: { en: "The file is damaged, so its settings can't be read.", ja: "ファイルが破損しているため、設定を読み込めません。", ko: "파일이 손상되어 설정을 읽을 수 없습니다.", "zh-Hans": "文件已损坏，无法读取其中的设置。", note: "Band text: a Tasty settings file whose structure is broken" },
  transfer_not_made: { en: "Tasty couldn't prepare the settings for saving. Nothing was saved.", ja: "Tasty で保存する設定を準備できませんでした。何も保存されていません。", ko: "Tasty에서 저장할 설정을 준비하지 못했습니다. 아무것도 저장되지 않았습니다.", "zh-Hans": "Tasty 无法准备要保存的设置。未保存任何内容。", note: "Band text when the document could not be made, before the save picker opens. The system's own words follow it" },
  transfer_none_out: { en: "None of the parts you selected can be saved.", ja: "選択した項目の中に保存できる項目がありません。", ko: "선택한 항목 중 저장할 수 있는 항목이 없습니다.", "zh-Hans": "所选项目均无法保存。", note: "Band text when every selected part was left out. For a file and for a slot" },
  transfer_export_partial: { en: "The file may be missing or incomplete. Check it before you use it, or export again.", ja: "ファイルがないか、内容が不完全な可能性があります。使う前にファイルを確認するか、もう一度エクスポートしてください。", ko: "파일이 없거나 불완전할 수 있습니다. 사용하기 전에 파일을 확인하거나 다시 내보내세요.", "zh-Hans": "文件可能不存在或不完整。请在使用前检查文件，或重新导出。", note: "Band text when writing the picked file failed. The system's own words follow it" },
  transfer_out_parts: { en: "These parts have a value that can't be saved, so they were left out: %1$s.", ja: "次の項目は保存できない値を含むため、除外されました：%1$s。", ko: "다음 항목은 저장할 수 없는 값이 있어 제외되었습니다: %1$s.", "zh-Hans": "以下项目包含无法保存的值，因此已排除：%1$s。", note: "Warning band after a save that left parts out, under Saved %1$s or Saved to slot %1$d. For a file and for a slot", args: ["part names"] },
  transfer_out_icons: { en: { one: "%1$d icon couldn't be saved. What uses it was saved without an icon.", other: "%1$d icons couldn't be saved. What uses them was saved without an icon." }, ja: "アイコン%1$d個を保存できませんでした。それらを使う項目はアイコンなしで保存しました。", ko: "아이콘 %1$d개를 저장하지 못했습니다. 해당 아이콘을 사용하는 항목은 아이콘 없이 저장했습니다.", "zh-Hans": "有 %1$d 个图标无法保存。使用这些图标的项目已保存，但不含图标。", note: "Next sentence: icons whose file is missing, too large or not in UTF-8", args: ["icons"] },
  transfer_out_changed: { en: "In the saved copy, values that don't fit the settings format were set to a default or the nearest allowed value. The settings on this device didn't change. Parts: %1$s.", ja: "保存したコピーでは、設定の形式に合わない値は、既定値または許容される値のうち最も近い値に変更しました。このデバイスの設定は変更されていません。項目：%1$s。", ko: "저장한 사본에서 설정 형식에 맞지 않는 값은 기본값이나 허용되는 값 중 가장 가까운 값으로 변경했습니다. 이 기기의 설정은 변경되지 않았습니다. 항목: %1$s.", "zh-Hans": "在保存的副本中，不符合设置格式的值已改为默认值或最接近的允许值。此设备上的设置未更改。涉及的项目：%1$s。", note: "Next sentence: values that were changed so that they fit the settings format. Alone it takes the info tone", args: ["part names"] },
  transfer_language_unknown: { en: "This app doesn't have the language %1$s, so it will follow the device language.", ja: "このアプリは言語 %1$s に対応していないため、デバイスの言語に従います。", ko: "이 앱에서 %1$s 언어를 지원하지 않아 기기 언어를 따릅니다.", "zh-Hans": "此应用不支持语言 %1$s，将跟随设备语言。", note: "Warning under the Language row of an import whose language the app does not have", args: ["language code, such as fr"] },
  transfer_unfinished_title: { en: "The import isn't finished", ja: "インポートが完了していません", ko: "가져오기가 완료되지 않았습니다", "zh-Hans": "导入尚未完成", note: "Warning band title on Import and export while an import is pending on the disk" },
  transfer_unfinished_body: { en: "The import was neither completed nor undone, and some settings may have changed. Try again. Tasty also tries each time it starts.", ja: "インポートが完了せず、元の状態にも戻らなかったため、一部の設定が変更された可能性があります。もう一度お試しください。Tasty も起動するたびに再試行します。", ko: "가져오기가 완료되지 않았고 이전 상태로 되돌리지도 못해 일부 설정이 변경되었을 수 있습니다. 다시 시도하세요. Tasty도 시작할 때마다 다시 시도합니다.", "zh-Hans": "导入未完成，也未撤销，部分设置可能已更改。请重试。Tasty 每次启动时也会重试。", note: "Its text. Try again follows as a button" },
  transfer_earlier: { en: "An earlier import isn't finished yet. This import changed nothing. Tap Apply to try again.", ja: "前回のインポートがまだ完了していません。今回のインポートでは何も変更されていません。「適用」をタップして再試行してください。", ko: "이전 가져오기가 아직 완료되지 않았습니다. 이번 가져오기에서는 아무것도 변경되지 않았습니다. ‘적용’을 탭하여 다시 시도하세요.", "zh-Hans": "之前的导入尚未完成。此次导入未做任何更改。请点按“应用”重试。", note: "Error band text on the import page, under transfer_failed_title: the earlier import could not be ended, so this one did not start" },
  transfer_earlier_first: { en: "This import didn't start because an earlier import hadn't finished. This import changed nothing. Start this import again.", ja: "前回のインポートが完了していなかったため、今回のインポートは開始されませんでした。今回のインポートでは何も変更されていません。今回のインポートを最初からやり直してください。", ko: "이전 가져오기가 완료되지 않아 이번 가져오기가 시작되지 않았습니다. 이번 가져오기에서는 아무것도 변경되지 않았습니다. 이번 가져오기를 처음부터 다시 시작하세요.", "zh-Hans": "由于之前的导入当时尚未完成，此次导入未能开始。此次导入未做任何更改。请从头重新开始此次导入。", note: "Error band text on Import and export, under transfer_failed_title: the same as transfer_earlier, when the import page is no longer open. For a file and for a slot, and the earlier import may have ended by the time it is read" },
  transfer_earlier_cancelled: { en: "The earlier import was cancelled.", ja: "前回のインポートをキャンセルしました。", ko: "이전 가져오기가 취소되었습니다.", "zh-Hans": "之前的导入已取消。", note: "A sentence in the band of a later import: Tasty first ended an earlier import, by cancelling it" },
  transfer_updated_title: { en: "Check the updated list", ja: "更新された一覧を確認", ko: "갱신된 목록 확인", "zh-Hans": "检查更新后的列表", note: "Warning band title on the import page: Apply would do something else than the list showed" },
  transfer_updated_body: { en: "What the import changes is no longer what the list showed. Nothing was imported. Check these parts, then tap Apply again: %1$s", ja: "インポートによる変更内容が、先ほどの一覧に表示されていた内容と異なります。何もインポートされていません。次の項目を確認してから、もう一度「適用」をタップしてください：%1$s", ko: "가져오면 바뀔 내용이 이전 목록에 표시된 내용과 달라졌습니다. 아무것도 가져오지 않았습니다. 다음 항목을 확인한 후 ‘적용’을 다시 탭하세요: %1$s", "zh-Hans": "导入将产生的更改与列表之前显示的不同。未导入任何内容。请检查以下项目，然后再次点按“应用”：%1$s", note: "Its text. For a file and for a slot", args: ["part names"] },
  transfer_changed: { en: "The settings on this device changed after the list was made. This import changed nothing. Start again and check the new list.", ja: "一覧の作成後に、このデバイスの設定が変更されました。今回のインポートでは何も変更されていません。最初からやり直して、新しい一覧を確認してください。", ko: "목록을 만든 후 이 기기의 설정이 변경되었습니다. 이번 가져오기에서는 아무것도 변경되지 않았습니다. 처음부터 다시 시작하여 새 목록을 확인하세요.", "zh-Hans": "生成列表后，此设备上的设置发生了更改。此次导入未做任何更改。请重新开始并检查新列表。", note: "Error band text on Import and export, under transfer_failed_title: the same, when the import page is no longer open. For a file and for a slot" },
  transfer_check: { en: "Check result", ja: "結果を確認", ko: "결과 확인", "zh-Hans": "查看结果", note: "Short warning mark at the end of the Import and export row in Settings while a result waits there" },
  count_active: { en: { one: "%1$d active layout", other: "%1$d active layouts" }, ja: "有効なレイアウト%1$d件", ko: "활성 레이아웃 %1$d개", "zh-Hans": "%1$d 个活动布局", note: "Detail line of the Layout check row on the export page", args: ["layouts"] },
  part_appearance: { en: "Appearance", ja: "外観", ko: "모양", "zh-Hans": "外观", note: "Name of a part of the desktop app's settings" },
  part_theme: { en: "Theme", ja: "テーマ", ko: "테마", "zh-Hans": "主题", note: "Desktop settings part" },
  part_terminal_input: { en: "Terminal input", ja: "ターミナル入力", ko: "터미널 입력", "zh-Hans": "终端输入", note: "Desktop settings part" },
  part_notification: { en: "Notifications", ja: "通知", ko: "알림", "zh-Hans": "通知", note: "Desktop settings part" },
  part_overlay: { en: "Overlay", ja: "オーバーレイ", ko: "오버레이", "zh-Hans": "叠加层", note: "Desktop settings part" },
  part_modifier_hint: { en: "Modifier hints", ja: "修飾キーのヒント", ko: "보조 키 힌트", "zh-Hans": "修饰键提示", note: "Desktop settings part: hints shown while a modifier key is held" },
  part_remote_attach: { en: "Remote attach", ja: "リモート接続", ko: "원격 연결", "zh-Hans": "远程附加", note: "Desktop settings part: attaching to a remote workspace" },
  part_task_pipeline: { en: "Task pipeline", ja: "タスクパイプライン", ko: "작업 파이프라인", "zh-Hans": "任务流水线", note: "Desktop settings part" },
  part_anomaly_detection: { en: "Anomaly detection", ja: "異常検出", ko: "이상 감지", "zh-Hans": "异常检测", note: "Desktop settings part" },
  part_child_graph: { en: "Child graph", ja: "子エージェントのグラフ", ko: "자식 에이전트 그래프", "zh-Hans": "子智能体关系图", note: "Desktop settings part: graph of child agents" },
  part_performance: { en: "Performance", ja: "パフォーマンス", ko: "성능", "zh-Hans": "性能", note: "Desktop settings part" },
  part_plugin_settings: { en: "Plugin settings", ja: "プラグイン設定", ko: "플러그인 설정", "zh-Hans": "插件设置", note: "Desktop settings part" },
  compare_now: { en: "Now: %1$s", ja: "現在: %1$s", ko: "현재: %1$s", "zh-Hans": "当前：%1$s", note: "Detail line of a changed row on a preview page: the value in effect before applying. The new value is at the row's end", args: ["value in effect"] },
  compare_none: { en: "None", ja: "なし", ko: "없음", "zh-Hans": "无", note: "A value that is empty: no key for an action, no description for a menu" },
  value_on: { en: "On", ja: "オン", ko: "켜짐", "zh-Hans": "开", note: "A switch's state as a value on a preview page" },
  value_off: { en: "Off", ja: "オフ", ko: "꺼짐", "zh-Hans": "关", note: "A switch's state as a value on a preview page" },
  btn_apply: { en: "Apply", ja: "適用", ko: "적용", "zh-Hans": "应用", note: "Confirms a preview page: applies the preset or the file" },

  // Keybindings
  keybind_actions_heading: { en: "Actions", ja: "アクション", ko: "동작", "zh-Hans": "操作", note: "Group heading on the Keybindings page over the action groups" },
  keybind_group_workspace: { en: "Workspace", ja: "ワークスペース", ko: "워크스페이스", "zh-Hans": "工作区", note: "A group of actions, as a row and as the page title" },
  keybind_group_pane: { en: "Pane", ja: "ペイン", ko: "페인", "zh-Hans": "窗格" },
  keybind_group_tab: { en: "Tab", ja: "タブ", ko: "탭", "zh-Hans": "标签页" },
  keybind_group_surface: { en: "Surface", ja: "サーフェス", ko: "서피스", "zh-Hans": "Surface" },
  keybind_all_heading: { en: "All keybindings", ja: "すべてのキーバインド", ko: "모든 단축키", "zh-Hans": "所有按键绑定", note: "Group heading over Preset: the row that sets every keybinding at once" },
  keybind_preset: { en: "Preset", ja: "プリセット", ko: "프리셋", "zh-Hans": "预设", note: "Row and the title of its list. The preset names Tasty, Mac and Windows/Linux are names, the same in every language" },
  keybind_preset_custom: { en: "Custom", ja: "カスタム", ko: "사용자 지정", "zh-Hans": "自定义", note: "Value of the Preset row when the keybindings match no preset" },
  keybind_no_keyboard: { en: "Connect a keyboard to add keys. Removing a key works without one.", ja: "キーの追加にはキーボードを接続してください。削除は接続せずにできます。", ko: "단축키를 추가하려면 키보드를 연결하세요. 삭제는 키보드 없이도 가능합니다.", "zh-Hans": "添加按键需连接键盘。移除按键无需连接键盘。", note: "Band over the Keybindings pages while no hardware keyboard is connected" },
  keybind_more: { en: "+%1$d", ja: "+%1$d", ko: "+%1$d", "zh-Hans": "+%1$d", note: "After the first key on a row: how many more keys the action has", args: ["more keys"] },
  keybind_add: { en: "Add key", ja: "キーを追加", ko: "단축키 추가", "zh-Hans": "添加按键", note: "Last row of an action's page: records a new key combination" },
  keybind_add_no_keyboard: { en: "Needs a hardware keyboard", ja: "物理キーボードが必要です", ko: "물리 키보드가 필요합니다", "zh-Hans": "需要实体键盘", note: "Reason line of Add key while no hardware keyboard is connected" },
  keybind_remove: { en: "Remove key", ja: "キーを削除", ko: "단축키 삭제", "zh-Hans": "移除按键", note: "Content description of the button at the end of a key row" },
  keybind_record_hint: { en: "Press a key combination", ja: "キーの組み合わせを押してください", ko: "키 조합을 누르세요", "zh-Hans": "按下组合键", note: "In the recording field until a key is pressed" },
  keybind_record_cancel_hint: { en: "Esc or Back cancels.", ja: "Esc または「戻る」でキャンセルできます。", ko: "Esc를 누르거나 뒤로 가면 취소됩니다.", "zh-Hans": "按 Esc 或返回即可取消。", note: "Under the recording field" },
  keybind_record_plain: { en: "Letters, digits, Space, - and = need Ctrl, Alt or Meta.", ja: "英字、数字、Space、-、= には Ctrl、Alt、Meta のいずれかが必要です。", ko: "영문자, 숫자, Space, -, = 키는 Ctrl, Alt 또는 Meta와 함께 누르세요.", "zh-Hans": "字母、数字、空格键、- 和 = 需配合 Ctrl、Alt 或 Meta 使用。", note: "Under the recording field while it keeps waiting after such a key pressed alone. Other keys (Enter, Tab, arrows, F1 to F12, Home, End) are taken alone" },
  keybind_record_lost: { en: "Keyboard disconnected. Connect it to go on.", ja: "キーボードが切断されました。続けるには再接続してください。", ko: "키보드 연결이 끊겼습니다. 계속하려면 다시 연결하세요.", "zh-Hans": "键盘已断开。请重新连接以继续。", note: "Under the recording field when the keyboard goes away while recording" },
  keybind_conflict_title: { en: "Key in use", ja: "使用中のキー", ko: "사용 중인 단축키", "zh-Hans": "按键已占用", note: "Title of the confirmation after recording a key another action has" },
  keybind_conflict_body: { en: "%1$s is set for %2$s. Use it for %3$s instead?", ja: "%1$s は「%2$s」に割り当てられています。「%3$s」に割り当て直しますか？", ko: "%1$s 키는 ‘%2$s’에 지정되어 있습니다. ‘%3$s’에 다시 지정할까요?", "zh-Hans": "%1$s 已分配给“%2$s”。要改为分配给“%3$s”吗？", note: "Body of the confirmation", args: ["key combination", "the action that has it", "the action being edited"] },
  keybind_conflict_ok: { en: "Reassign", ja: "再割り当て", ko: "다시 지정", "zh-Hans": "重新分配", note: "Confirms: the key moves to the action being edited and leaves the other" },
  keybind_preset_title: { en: "%1$s preset", ja: "%1$s プリセット", ko: "%1$s 프리셋", "zh-Hans": "%1$s 预设", note: "Title of the page that compares a preset with the keybindings in effect", args: ["preset name"] },
  keybind_preview_summary: { en: { one: "%1$d action changes. The rest stay as they are.", other: "%1$d actions change. The rest stay as they are." }, ja: "%1$d件のアクションのキーが変わります。他は変わりません。", ko: "동작 %1$d개의 단축키가 바뀝니다. 나머지는 그대로 유지됩니다.", "zh-Hans": "将更改 %1$d 个操作的按键绑定，其余保持不变。", note: "Text at the top of a preset or import preview", args: ["actions that change"] },
  keybind_preset_same_title: { en: "Same as your keybindings", ja: "現在のキーバインドと同じです", ko: "현재 단축키와 동일", "zh-Hans": "与当前按键绑定相同", note: "In place of the comparison when the preset changes nothing" },
  keybind_preset_drafted: { en: "%1$s preset applied. Save to keep it.", ja: "%1$s プリセットを適用しました。変更を残すには保存してください。", ko: "%1$s 프리셋을 적용했습니다. 변경 사항을 유지하려면 저장하세요.", "zh-Hans": "已应用 %1$s 预设。请保存以保留更改。", note: "Band on Keybindings after Apply on a preset comparison: the preset is in the unsaved changes", args: ["preset name"] },

  keybind_unsaved: { en: { one: "%1$d change not saved", other: "%1$d changes not saved" }, ja: { one: "未保存の変更 %1$d件", other: "未保存の変更 %1$d件" }, ko: { one: "변경 %1$d개 미저장", other: "변경 %1$d개 미저장" }, "zh-Hans": { one: "%1$d 项更改未保存", other: "%1$d 项更改未保存" }, note: "At the start of the bar at the bottom of the Keybindings pages while there are unsaved changes", args: ["actions whose keys changed"] },
  keybind_saved: { en: "Keybindings saved", ja: "キーバインドを保存しました", ko: "단축키를 저장했습니다", "zh-Hans": "已保存按键绑定", note: "Band after Save" },
  keybind_leave_title: { en: "Save keybindings?", ja: "キーバインドを保存しますか？", ko: "단축키를 저장할까요?", "zh-Hans": "要保存按键绑定吗？", note: "Title of the question when leaving Keybindings with unsaved changes" },
  keybind_discard_title: { en: "Discard changes?", ja: "変更を破棄しますか？", ko: "변경 사항을 버릴까요?", "zh-Hans": "要放弃更改吗？", note: "Title of the question after Discard on the bar" },
  keybind_unsaved_body: { en: { one: "%1$d change is not saved.", other: "%1$d changes are not saved." }, ja: { one: "%1$d件の変更が保存されていません。", other: "%1$d件の変更が保存されていません。" }, ko: { one: "변경 사항 %1$d개가 저장되지 않았습니다.", other: "변경 사항 %1$d개가 저장되지 않았습니다." }, "zh-Hans": { one: "有 %1$d 项更改尚未保存。", other: "有 %1$d 项更改尚未保存。" }, note: "Body of both questions", args: ["actions whose keys changed"] },
  btn_discard: { en: "Discard", ja: "破棄", ko: "버리기", "zh-Hans": "放弃", note: "Drops the unsaved keybinding changes" },

  // About
  about: { en: "About", ja: "このアプリについて", ko: "정보", "zh-Hans": "关于", note: "Row of the Tasty menu and the title of the page it opens" },
  about_version: { en: "Version %1$s", ja: "バージョン %1$s", ko: "버전 %1$s", "zh-Hans": "版本 %1$s", note: "Detail line under the app name on About", args: ["version name, such as 0.4.0"] },
  open_source_licenses: { en: "Open source licenses", ja: "オープンソースライセンス", ko: "오픈소스 라이선스", "zh-Hans": "开源许可证", note: "Row on About and the title of the page it opens" },

  // Accessibility
  a11y_easy: { en: "Easy controls", ja: "かんたん操作", ko: "손쉬운 조작", "zh-Hans": "简易操作", note: "Heading under Accessibility, switch row of a screen size, and a widget of a bar. The buttons the user sets up, beside the logo or on a bar" },
  a11y_buttons: { en: "Buttons", ja: "ボタン", ko: "버튼", "zh-Hans": "按钮", note: "Row under the Easy controls heading and the title of the page it opens" },
  count_buttons: { en: { one: "%1$d button", other: "%1$d buttons" }, ja: "ボタン%1$d個", ko: "버튼 %1$d개", "zh-Hans": "%1$d 个按钮", note: "End value of the Buttons row", args: ["buttons"] },
};

// One string, with its arguments put in.
export function st(key, ...args) {
  const entry = SETTINGS_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  return fill(pick(entry.en, args[0]), args);
}

// The same string in another language: the words set here when the entry has them, else the draft in a table of the
// same shape, for the length frames. Falls back to en.
export function stIn(table, lang, key, ...args) {
  const row = table[key];
  const entry = SETTINGS_STRINGS[key];
  if (!entry) throw new Error(`No string ${key}`);
  const value = entry[lang] || (row && row[lang]) || entry.en;
  return fill(pick(value, args[0]), args);
}
