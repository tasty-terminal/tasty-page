// Copy for the display window: opening one, the list of display window layouts, attaching and detaching, pins, and the
// pop out and workspace move rows. Values for tasty lang/*.toml, under [display_window] and the context menu tables
// named by each key. ko, ja and zh-Hans were written by Codex (zh-Hans terms from i18n/zh-Hans/glossary.json).
// display_window.attach_window takes the window's number (the number the child graph picker gives it) and the name of
// that window's current workspace. display_window.delete_body takes the workspace name.
// The two settings.keybindings rows end with a colon as every Keybindings row; settings_window.jsx draws them without it.
export const DISPLAY_WINDOW_COPY = {
  "display_window.new": {"en": "New display window", "ko": "새 디스플레이 윈도우", "ja": "新規表示ウィンドウ", "zh-Hans": "新建显示窗口"},
  "display_window.list_menu_item": {"en": "Display windows…", "ko": "디스플레이 윈도우…", "ja": "表示ウィンドウ…", "zh-Hans": "显示窗口…"},
  "display_window.list_title": {"en": "Display windows", "ko": "디스플레이 윈도우", "ja": "表示ウィンドウ", "zh-Hans": "显示窗口"},
  "display_window.list_empty_title": {"en": "No display window layouts", "ko": "디스플레이 윈도우 레이아웃 없음", "ja": "表示ウィンドウのレイアウトなし", "zh-Hans": "暂无显示窗口布局"},
  "display_window.list_empty_body": {"en": "When you close a display window, its layout stays here so you can open it again.", "ko": "디스플레이 윈도우를 닫아도 레이아웃은 여기에 남아 다시 열 수 있습니다.", "ja": "表示ウィンドウを閉じてもレイアウトはここに残るので、再度開けます。", "zh-Hans": "关闭显示窗口后，布局会保留在此处，可再次打开。"},
  "display_window.list_state_open": {"en": "Open", "ko": "열림", "ja": "開いている", "zh-Hans": "已打开"},
  "display_window.list_open": {"en": "Open", "ko": "열기", "ja": "開く", "zh-Hans": "打开"},
  "display_window.list_show": {"en": "Show", "ko": "앞으로 가져오기", "ja": "前面に表示", "zh-Hans": "置于前台"},
  "display_window.list_delete": {"en": "Delete", "ko": "삭제", "ja": "削除", "zh-Hans": "删除"},
  "display_window.list_delete_disabled": {"en": "Close its window first to delete it.", "ko": "윈도우를 먼저 닫아야 레이아웃을 삭제할 수 있습니다.", "ja": "レイアウトを削除するには、先にウィンドウを閉じてください。", "zh-Hans": "先关闭对应窗口，再删除布局。"},
  "display_window.delete_title": {"en": "Delete layout?", "ko": "레이아웃을 삭제할까요?", "ja": "レイアウトを削除しますか？", "zh-Hans": "删除布局？"},
  "display_window.delete_body": {"en": "The layout of '{}' will be deleted. You can't undo this.", "ko": "'{}'의 레이아웃을 삭제합니다. 되돌릴 수 없습니다.", "ja": "「{}」のレイアウトを削除します。この操作は取り消せません。", "zh-Hans": "将删除“{}”的布局。此操作无法撤销。"},
  "display_window.delete_confirm": {"en": "Delete", "ko": "삭제", "ja": "削除", "zh-Hans": "删除"},
  "display_window.attach_to_main": {"en": "Attach to main window", "ko": "메인 윈도우에 붙이기", "ja": "メインウィンドウに連結", "zh-Hans": "关联到主窗口"},
  "display_window.attach_to": {"en": "Attach to", "ko": "붙일 윈도우", "ja": "連結先", "zh-Hans": "关联目标"},
  "display_window.attach_window": {"en": "Window {} · {}", "ko": "윈도우 {} · {}", "ja": "ウィンドウ {} · {}", "zh-Hans": "窗口 {} · {}"},
  "display_window.attach_no_main": {"en": "No main window is open.", "ko": "열려 있는 메인 윈도우가 없습니다.", "ja": "開いているメインウィンドウがありません。", "zh-Hans": "没有打开的主窗口。"},
  "display_window.detach": {"en": "Detach from main window", "ko": "메인 윈도우에서 떼기", "ja": "メインウィンドウとの連結を解除", "zh-Hans": "解除与主窗口的关联"},
  "display_window.pin_workspace": {"en": "Pin to main window's current workspace", "ko": "메인 윈도우의 현재 워크스페이스에 고정", "ja": "メインウィンドウの現在のワークスペースにピン留め", "zh-Hans": "固定到主窗口的当前工作区"},
  "display_window.pin_pane": {"en": "Pin to main window's current pane", "ko": "메인 윈도우의 현재 페인에 고정", "ja": "メインウィンドウの現在のペインにピン留め", "zh-Hans": "固定到主窗口的当前窗格"},
  "display_window.pin_tab": {"en": "Pin to main window's current tab", "ko": "메인 윈도우의 현재 탭에 고정", "ja": "メインウィンドウの現在のタブにピン留め", "zh-Hans": "固定到主窗口的当前标签页"},
  "display_window.pin_surface": {"en": "Pin to main window's current surface", "ko": "메인 윈도우의 현재 서피스에 고정", "ja": "メインウィンドウの現在のサーフェスにピン留め", "zh-Hans": "固定到主窗口的当前 Surface"},
  "display_window.unpin": {"en": "Unpin", "ko": "고정 해제", "ja": "ピン留めを解除", "zh-Hans": "取消固定"},
  "display_window.unpin_disabled": {"en": "This tab isn't pinned.", "ko": "이 탭은 고정되어 있지 않습니다.", "ja": "このタブはピン留めされていません。", "zh-Hans": "此标签页未固定。"},
  "tab_context_menu.pop_out_tab": {"en": "Pop tab out to display window", "ko": "탭을 디스플레이 윈도우로 꺼내기", "ja": "タブを表示ウィンドウに切り出す", "zh-Hans": "将标签页移出到显示窗口"},
  "tab_context_menu.pop_out_pane": {"en": "Pop pane out to display window", "ko": "페인을 디스플레이 윈도우로 꺼내기", "ja": "ペインを表示ウィンドウに切り出す", "zh-Hans": "将窗格移出到显示窗口"},
  "surface_context_menu.pop_out": {"en": "Pop out to display window", "ko": "디스플레이 윈도우로 꺼내기", "ja": "表示ウィンドウに切り出す", "zh-Hans": "移出到显示窗口"},
  "context_menu.move_workspace": {"en": "Move workspace", "ko": "워크스페이스 이동", "ja": "ワークスペースを移動", "zh-Hans": "移动工作区"},
  "context_menu.move_workspace_here": {"en": "Move workspace here", "ko": "워크스페이스를 이곳으로 이동", "ja": "ワークスペースをここへ移動", "zh-Hans": "将工作区移到此处"},
  "context_menu.pop_out_workspace": {"en": "Pop out to display window", "ko": "디스플레이 윈도우로 꺼내기", "ja": "表示ウィンドウに切り出す", "zh-Hans": "移出到显示窗口"},
  "settings.keybindings.move_workspace_label": {"en": "Move workspace:", "ko": "워크스페이스 이동:", "ja": "ワークスペースを移動:", "zh-Hans": "移动工作区："},
  "settings.keybindings.move_workspace_here_label": {"en": "Move workspace here:", "ko": "워크스페이스를 이곳으로 이동:", "ja": "ワークスペースをここへ移動:", "zh-Hans": "将工作区移到此处："},
  "settings.keybindings.pop_out_workspace_label": {"en": "Pop out workspace to display window:", "ko": "워크스페이스를 디스플레이 윈도우로 꺼내기:", "ja": "ワークスペースを表示ウィンドウに切り出す:", "zh-Hans": "将工作区移出到显示窗口："},
  "toast.workspace_cut": {"en": "Workspace cut. Right-click the destination workspace, or a tab in a display window, and choose 'Move workspace here'.", "ko": "워크스페이스를 잘라냈습니다. 옮길 곳의 워크스페이스나 디스플레이 윈도우의 탭에서 '워크스페이스를 이곳으로 이동'을 고르세요.", "ja": "ワークスペースを切り取りました。移動先のワークスペースか表示ウィンドウのタブで「ワークスペースをここへ移動」を選んでください。", "zh-Hans": "已剪切工作区。右键点击目标工作区或显示窗口中的标签页，选择“将工作区移到此处”。"},
};

// The value of one key in one language (en when the language has none), with each {} filled in order.
export function dwCopy(key, lang = "en", ...args) {
  const row = DISPLAY_WINDOW_COPY[key];
  const s = (row && (row[lang] || row.en)) || key;
  let i = 0;
  return s.replace(/\{\}/g, () => String(args[i++]));
}
