<!-- source-hash: f156b2d512a7 -->
# Settings

Tasty’s shell, fonts, language, and other preferences can be configured in the settings window or by editing `~/.tasty/config.toml` directly. Keybindings and themes have their own guides.

## Find settings by purpose

- [Shell and input](#terminal)
- [Appearance and fonts](#appearance)
- [Keybindings](keybindings.md)
- [Themes](themes.md)
- [Plugins](../plugins/index.md)
- [Automation](scripts.md)

## Opening the settings window

Press the **Settings** button at the very bottom of the sidebar, or press `Ctrl+,`.
Press the same shortcut again to close the settings window.

<!-- tasty-diagram: settings-window -->
```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [General] [Terminal] [Appearance] [Keybindings] [Handler] [Misc] [Plugins]  │  top tabs
├────────────────────┬────────────────────────────────────────────────────────┤
│ Filter sections…   │                                                        │
│ ▸ General          │   Settings entries of the selected section             │
│   Notifications    │                                                        │
│   Accessibility    │                                                        │
├────────────────────┴────────────────────────────────────────────────────────┤
│                                                      [ Cancel ]  [ Save ]   │
└─────────────────────────────────────────────────────────────────────────────┘
```

- Seven top tabs: **General** · **Terminal** · **Appearance** · **Keybindings** · **Handler** · **Misc** · **Plugins**.
- The list on the left holds that tab's sections. Typing into **Filter sections…** above it filters the list. Switching tabs clears the filter text.
- **Save** applies your changes and starts saving them to the file. You can keep working while the file is written. **Cancel** discards your edits. There is no close button in the header.
- Settings an agent changes by command while the settings window is open (input rules, remote transfer, accepting webhooks from other computers, and so on) stay as they are when you press **Save**. Saving only writes what you changed in this window. If both sides changed the same item, this window's value wins.
- If saved settings cannot be applied, an error notice appears and the settings stay as they were. If they were applied on screen but could not be written to `config.toml`, a warning notice appears instead; those changes are lost when Tasty restarts.
- If another program changes `config.toml` after Tasty reads it, Tasty reports a save failure and preserves that file. Restart Tasty to load the changes made outside the app.
- Startup corrections and the confirmed shell path are saved together. The loading screen keeps updating while the save completes. During normal use, new windows use the latest settings applied in this run even if a save is still pending.
- Changes to **Language:** take effect after you save and restart Tasty. The three settings in the **Performance** section of the **Terminal** tab apply to terminals you open after saving. Saving **Frame rate** settings applies them immediately to all open windows without restarting Tasty.
- Numeric entries are **typed**, never dragged. Values are not adjusted while you type; they are brought into the allowed range when you leave the field or press `Enter`. Type something outside the range and the field's border takes the warning colour, with one line under it naming the range and the value that will actually be saved.
- Whole-number fields widen to show the entire value, and grow with each character as you type. The unit sits after the field. Some entries show an oversized value from the settings file unchanged. However, when `[remote_attach] heartbeat_timeout_secs` is outside 10–600, Tasty resets it to the default of 30 when reading the file, saves the corrected value back to the settings file, and writes a warning only to the log.
- If the settings window is so narrow that an entry's control no longer fits beside its name, that entry moves the control onto the line below the name. Widen the window and it moves back beside it.

## Entries by tab

### General

| Section | Entries |
|------|------|
| **General** | **Restore layout on startup:** · **Restore surface content on restart:** (terminal scrollback) · **Workspace categories (folders):** · **Next/prev workspace crosses categories:** · **Explorer: refresh file details:** (off by default — when on, size and modified-time changes of files in the open folder show up within a few seconds too, but every check reads all items of that folder; see [Files](../using/files.md)) · **Close behavior:** (Ask / Minimize to background / Quit) · **Wheel scroll distance:** (10-200pt, default 50) - how far one wheel notch scrolls, applied the same everywhere in the window · **Language:** (English / 한국어 / 日本語 plus any [language pack](#adding-a-language-language-packs) you install) · **Time format in Properties** (Minutes / Seconds / Seconds and UTC offset, default Minutes — used for Modified, Created and Target modified in Explorer Properties, in this computer's time zone; an open Properties popup follows right away) · **Accept webhook calls from other computers:** (off by default, applies from the next start — [webhooks](../agents/hooks-notifications.md)) |
| **Notifications** | **Notifications enabled** · **Sound** · **Coalesce interval (ms):** |
| **Accessibility** | **Reduced motion** (turns off toast and overlay fades, the loading spinner's rotation, and the modal shake) · **Show modifier key hints** |
| **Overlay** | **Toast duration** (1~10 seconds) |
| **Remote transfer** | **Save folder** (default `~/.tasty/transfers/`) · **Maximum size** (MiB) — where files received from a remote Workspace are saved |
| **Remote attach** | **Disconnect after**, under **Attach connections** — seconds, default 30, range 10–600. How long an established remote attach connection waits without receiving anything from the other side before disconnecting · **Keep reconnecting for** — default 300 s, range 0–3600 s |
| **Display** (macOS only) | **Cmd key display** · **Option key display** · **Shift key display** — choose text or symbols for keybinding notation |
| **Permissions** (macOS only) | **Full Disk Access** · **Screen recording** status, **Request all permissions** (asks for the folders and screen recording in one go), and **Open System Settings** in the Full Disk Access row |

Turn off **Restore surface content on restart** and earlier terminal content no longer comes back from the next start. Content that was already saved is not restored either, while the tab layout and working directories still are. Reopening a closed tab (`Ctrl+Shift+T`) also leaves out terminal content while the setting is off.

A toast stays visible while the pointer is over it, and a fading toast becomes fully visible again. When the pointer leaves, the full **Toast duration** starts again. Clicks and drags over a toast go to whatever is underneath it.

**Browse…** beside the **Remote transfer** save folder opens the Tasty folder picker inside Settings. **Select folder** fills the field with the selected subfolder, or the current folder when nothing is selected. Press **Save** in Settings to apply it. Cancel or Esc leaves the folder value unchanged.

Change **Disconnect after** under **Settings** › **General** › **Remote attach**. When you commit an entry by pressing Enter or leaving the field, values below 10 seconds become 10 and values above 600 become 600. Saved values apply to new connections without restarting; open connections keep their existing value. Each Tasty uses its own value, so the other side may disconnect first. CLI attach that does not read the settings file uses 30 seconds.

**Keep reconnecting for** under **Settings** › **General** › **Remote attach** controls how long automatic retries continue after a saved remote row’s connection drops. The default is 300 seconds, with a range of 0–3600; 0 disables automatic reconnecting. It does not apply to connections you end yourself. The configuration key is `[remote_attach] reconnect_timeout_secs`.

### Clipboard and notification settings during attach

When you attach from the GUI and both versions of Tasty support this feature, OSC 52 read requests from remote programs follow `allow_clipboard_read` under `[general]` in your local `config.toml`. It is off by default. Only your local `notification.sound` setting controls whether a notification sound plays.

With a GUI server, the server's `notification.enabled` must be on for OSC notifications to make a sound. Bell notifications also require the server's `general.bell_notification`. With a headless server, your local Tasty creates OSC and bell notifications according to your local `notification.enabled` and `general.bell_notification` settings. For details, see [Notifications during attach](../agents/hooks-notifications.md#remote-attach-notifications).

### Terminal

| Section | Entries |
|------|------|
| **General** | **Shell:** · **Startup command:** · **Scrollback lines:** (default 10000) · **Confirm close running process:** · **Inherit working directory:** · **Reverse-screen flash (DECSCNM):** · **Show bell notification:** · **Link click modifier:** (Ctrl / Alt / Disable left-click opening) · macOS: **Use Option as Meta:** |
| **Input** | Per-app **Send a newline with Shift+Enter** rules — add an executable name (for example `claude`) and turn it on, and `Shift+Enter` sends a newline (LF) while that app takes the input. Turned off, or with no rule, it uses the platform's default encoding |
| **Mouse Capture** | **Show mouse-capture hint:** · **Let Tasty handle clicks in these programs** · **Don't show the capture notice for these programs** — process names or patterns such as `ht*` |
| **TUI** | **Allow clipboard read (OSC 52):** — off by default. When on, programs inside the terminal can read the clipboard |
| **Performance** | **Targeted PTY polling** · **Scrollback disk swap** (moves lines past the scrollback line count to disk) · **Lines kept on disk** (default 10000, -1 = unlimited — separate from the scrollback line count; the oldest lines past it are dropped). The unit **lines** follows the field, and at -1 **no limit** takes its place. Type a value outside the range and "Use -1 or a number from 0 to 100000000." appears under the field. As the note at the top of the tab says, all three apply to terminals you open after saving, and terminals that are already open don't change right away |
| **Frame rate** | **Output frame rate** (default 30 fps) · **Input frame rate** (default 60 fps) |

Both **Frame rate** lists offer **Match monitor** and any of 15, 30, 60, 120, 144, and 240 fps up to the rounded refresh rate of the fastest connected monitor. A monitor with no reported refresh rate counts as 60 Hz. A saved value above that limit stays selected and appears as **{n} fps (above monitor)**. The actual redraw rate never exceeds the refresh rate of the monitor the window is on, even with **Match monitor**.

Set **Link click modifier** to **Disable left-click opening** to prevent left-clicks from opening links. You can still hover a link without a modifier and use its right-click menu. Popups and banners can block link highlighting. The meaning of the mouse capture entries is in [Working in the terminal](../using/terminal.md).

### Appearance

| Section | Entries |
|------|------|
| **Theme** | The theme card list — [Themes](themes.md) |
| **Colors** | Override the current theme's colours entry by entry — [Themes](themes.md) |
| **General** | **Default Font Settings**: **Font family:** · **Custom font file:** · **Font size:** (default 14) · **Line height:** · **Font DPI scaling:** (Auto / Fixed). Plus **Ligatures:** · **Background opacity:** |
| **Display** | **UI Scale** — Small / Medium / Large |
| **Bars** | Turn bars on or off, set sidebar widths, and arrange widgets |
| **Toolbars** | Edit and preview toolbar items |
| **Tasty** | Button, sidebar, and tab colours — **Accent** · **Sidebar background** · **Active tab indicator** (Underline / Fill / Dot) |
| **Terminal** | The terminal Surface's **Focused background** · **Unfocused background** and font override |
| **Explorer** | Explorer-only font override |
| **Markdown** · **HTML** | Pages added by plugins — the Markdown font override and **Allow remote content**, and the HTML viewer's **Default zoom** · **Color scheme** · **Allow remote content** · **Sandbox scripts** |

A readable, usable font file specified in `custom_font_path` takes priority in the terminal, even when `font_family` is blank or names a different font. For glyphs missing from the file, the terminal tries the configured font, the bundled D2Coding, then the platform fallback fonts. If the file cannot be read or used, the terminal skips it and uses the configured or default font. The saved font file and line height apply in new windows and after restarting Tasty.

For fonts, the defaults under **General** apply to terminal · Markdown · explorer all at once, and turning off **Use default** in a section lets only that type use different values. With **Font DPI scaling** set to **Auto**, the physical size of the text stays the same across monitors; with **Fixed**, the pixel size stays the same, so text gets smaller on high-resolution monitors.

Open the **Font family** list and type part of a name in the search field at the top to filter it; the search text clears when the list closes. **monospace (default)** always stays at the top whatever you type, so you can return to the default font at any time.

If a **Font family** or **Custom font file** value cannot be used, an error appears below that input. Font names that are not installed on this computer also show an error. The error text and red indicator are hidden while the input has focus, while the font list is open, or while the entered value is being checked. You can **Save** values that cannot be used; the values are saved unchanged, and another font is used for display. Immediately after you press **Save**, one warning notification appears in the main window for each unusable value, with that value shown in the notification body. Saving the same value again does not create another notification, and no notifications appear while you are entering values in the settings window. If there are multiple main windows, notifications appear in the focused main window. Their duration follows the **Toast duration** setting under **Overlay** on the **General** tab.

In **Bars**, choose an edge in the **Main window** picture to edit its bar (**Left sidebar**, **Top bar**, **Right sidebar**, or **Bottom bar**). Click a corner button to extend the other adjoining bar into that corner. Turning off **Use this bar:** keeps its widgets in place. For a sidebar, set **Width:** to **Narrow**, **Medium**, or **Wide**.

In the **Widgets** list, you can reorder widgets, choose **Move to** to move a widget to another bar, or choose **Remove**. **Add widget** lists **Logo**, **Workspaces**, **Notifications**, and **Toolbar N**. Hover over a dimmed entry to see why it is unavailable (**Sidebars only**, **This bar is off**, or **Already placed**). Choose **Fixed** to set a length from 1 to 8192. Only the **Workspaces** widget on a sidebar also offers **Fill**.

In **Toolbars**, select a toolbar on a bar to see its items and preview. Use **Add item** to add **Tools**, **Plugins**, **Settings**, or **Collapse**. You can reorder or remove items in the list. **Collapse** collapses the bar that contains the toolbar. Removing a toolbar also deletes its item list. Each new toolbar starts empty. Press **Save** to apply your bar and toolbar changes.

### Keybindings

Covered in [Keybindings](keybindings.md).

### Handler

The tables that decide how to "identify what kind of file it is" when opening a file, and "what to open it with". Markdown · images · HTML open on their own with the defaults, so you rarely need to touch this.

- **File Extension Mapping** — Priority when several detectors claim the same extension.
- **File Detectors** — Rules that identify a file's type by extension · path pattern. The list shows detectors in the order they are tried. You can add your own rules; adding with an id that already exists adds your rules to that detector. Remove deletes only what you added, and built-in · plugin rules stay. Changes apply on Save, and until then Undo on each row cancels them.
- **File Handlers** — Which Surface opens an identified type, or whether to hand it to the OS default app. The list is in run order: lower priority first, and on a tie user handlers, then plugin handlers, then built-in ones.
- **Hook Handlers** — Shell commands and internal action lists to run when a hook · webhook event arrives. [Hooks, notifications, and webhooks](../agents/hooks-notifications.md).

These tables are stored not in `config.toml` but in `~/.tasty/file-handlers.toml` and `~/.tasty/hook-handlers.toml`.

### Misc

- **Scripts** — Register Lua scripts to run from a keybinding or an event ([Lua scripts](scripts.md)). Enter the file path (for example `~/.tasty/scripts/my-script.lua`) and a display name; attach the keybinding under **Keybindings** > **Run Scripts**. If the file changes after registration, a **changed** marker appears and you are asked to confirm on the next run.
- **Task pipeline** — Size limits for the notes in workflow run reports. A note longer than the **Note size limit** is cut, and notes past the **Attempt report limit** are not stored, only counted. The first value must always be smaller than the second ([Run reports](../agents/tasks.md#keeping-and-reading-a-run-report)).
- **Child graph** — Turn on `show_full_tree` under `[child_graph]` to show the full tree when you open a new child graph. It is off by default. Changing the checkbox in an open graph affects only that graph.
- **Anomaly detection** — Change notification switches and thresholds for memory growth, repeated calls and call bursts. These are heuristic signals that normal work can trigger. Repeated calls counts the same call, rather than response latency. Turning notifications off keeps detection, recording and numeric editing active. Saved values apply from the next check. Out-of-range numbers are clamped on Enter or when leaving the field; Cancel discards the draft.

#### Resource budget

The **Resource budget** page on the **Misc** tab sets the machine budget and the resource amounts per session.

- In **Machine budget**, set the CPU and **Memory** limits separately. Enter CPU cores (`2`, `0.5`) or millicores (`1500m`). For memory, enter an integer with `Ki`, `Mi`, `Gi`, or `Ti`, or a byte count. Leave a field blank for no limit. When saved, the budget rounds down to millicores and MiB. If a budget is saved as 0, a warning indicates that tasks requesting that resource cannot start.
- In **Per-session amounts**, set usage per **Claude session** and **Codex session**. The units are the same as for the machine budget, and a blank field counts as 0. Amounts round up to millicores and MiB. Saved values apply to sessions opened afterward.
- **This machine:** shows the logical core count and total memory. **Measured average:** shows an average for running sessions of the same type, measured when you open the Settings window. It shows the memory usage of the sessions and their child processes and the average CPU usage since the sessions started. Use these measurements as a reference. If no sessions were measured, **No measurements yet** appears.
- A warning appears if another Tasty instance running on the same machine for the same user has a resource budget set. Each instance calculates its budget independently, so the combined limits may exceed the machine's actual resources.

See [Controlling concurrency with the machine budget](../agents/tasks.md#controlling-concurrency-with-the-machine-budget) for per-task requirements and CLI reservations.

### Plugins

Settings pages appear here for the [plugins](../plugins/index.md) you install. For example, installing **Claude Code** and **Codex** adds a page for each plugin.

## Adding a language (language packs)

Tasty ships with three languages: English, 한국어 and 日本語. Any other language comes
from a **language pack** you place yourself; it then appears in the language list
alongside the built-in ones.

### Writing a pack

Create a folder named after the language code under `~/.tasty/lang/`, and put a
`pack.toml` inside it. For French that is `~/.tasty/lang/fr/pack.toml`.

```toml
[meta]
name = "Français"          # name shown in the language list (without it, the folder name is shown)

[font]                     # required — use exactly one of the four below
builtin = true             # the built-in font already covers the characters you use
# file = "fonts/x.ttf"     # a font file shipped inside the pack folder
# family = "Noto Sans"     # a font family installed on the machine
# candidates = ["fonts/x.ttf", "Noto Sans"]   # tried in order, first hit wins

[button]                   # from here on, the text you are translating
ok = "OK"
cancel = "Annuler"
```

- **`[font]` cannot be left out.** Text without a font choice can render as □, so
  the person writing the pack has to say which font it expects.
- **The declared font applies across the whole UI.** The font named by `file` ·
  `family` · `candidates` is added behind the built-in font, so the language's
  letters show up in the settings and popups and on plugin screens (the clipboard
  viewer, Markdown, and so on). `builtin = true` means "the built-in font is enough — add
  nothing."
- **You do not have to translate everything.** Anything you leave out shows in
  English. Leaving a value empty (`""`) also counts as "not translated" and shows
  in English — you never end up with a blank label.
- Entry names (`[button] ok` and so on) follow the same layout as the language
  files that ship with Tasty. Copying one of those is the quickest start.
- Text containing `{}` has a value filled in at runtime. **Keep the same number of
  them** — drop one and that value disappears, add one and a literal `{}` shows up
  on screen.

### Command-line help is translated too

`tasty --help` and the other terminal help screens come out in the language you
picked. In a language pack, that text lives under `[cli.help]`.

```toml
[cli.help._root]
about = "Émulateur de terminal accéléré par GPU"

[cli.help._root.new]
about = "Créer une ressource"
```

- Here too, **you do not have to translate everything.** Commands you leave out
  keep their English description and simply appear alongside the translated ones.
- Usage, command and option headings, default-value hints and argument errors also follow
  your selected language. This includes `tasty help help` and plugin `help help` pages.
  Default-value hints also appear for plugin arguments without descriptions.
  Command names, options and accepted values stay unchanged.
  Details from an underlying parser and the server's original error text may remain English.
- Plugin command descriptions and argument help can also be changed in the plugin translation
  files below. For example, put `[codex.cli]` and `desc = "My Codex commands"` in
  `~/.tasty/lang/plugins/com.tasty.codex/en.toml` to change the English Codex help title.
  Older plugins without translation keys retain their original descriptions.

### Selecting it

The pack appears in Settings › **General** › **Language:**. Select it, press
**Save**, then restart Tasty.

### Changing plugin text

You can override plugin text without editing its installation folder. For Korean,
create `~/.tasty/lang/plugins/com.tasty.clipboard-viewer/ko.toml` with, for example:

```toml
[clipboard_viewer.command]
open_viewer = "내 클립보드 열기"

[clipboard_viewer.popup]
title = "내 클립보드"
```

The plugin's tool entry and internal UI read the same file. The folder name is the
plugin ID; use the corresponding ID and translation entry names for another plugin.
For a new `fr` language pack, use
`~/.tasty/lang/fr/plugins/com.tasty.clipboard-viewer.toml` instead. Create
`fr/pack.toml` and select that language first.

Loading proceeds from installed English to the installed selected language, then
to your file. Blank or missing entries keep the preceding text. Invalid TOML and
files over 2 MiB are ignored with a warning. Restart Tasty after editing. Your file
survives plugin upgrades. Do not duplicate the same plugin entries in the host's
`ko.toml` or `pack.toml`.

When you launch Tasty with a relative `TASTY_HOME`, plugins read user translations relative to the directory where you launched Tasty.
Standard bundled plugins also start from this home, and entries missing from your translations use the installed translations.

### Changing only some text of a built-in language

Place a **single file** instead of a folder — `~/.tasty/lang/ko.toml`, for example.
It overrides just the entries you write, and needs no `[font]`. This works for
English, 한국어 and 日本語 only; a new language placed this way does not show up in
the list.

Leaving a value empty (`""`) counts as "not changed" here too, just as in a pack —
the text that language ships with stays on screen, and you never get a blank spot.

### When it does not work

- **It does not appear in the list** — check that the folder is named after the
  language code, that the file inside is called exactly `pack.toml`, and that
  `[font]` is present. Close and reopen the settings window (the list is read once
  when the window opens). A `pack.toml` may not exceed **2 MiB** — the built-in
  language files are under 400 KiB, so a normal translation never runs into this.
- **English shows up with a warning** — the pack for the selected language was not
  found, or the file is invalid. The warning names the path that was looked for.
  **Your setting is kept**, so fixing the pack and restarting brings that language
  back.
- **Text renders as □ with a font warning** — the pack and its text loaded, but the
  font named by `[font]` could not be found or opened. The text still shows; only
  the font is missing. Check the `file` path (relative to the pack folder) or the
  `family` name and restart.
- The full reason is written as one line to `~/.tasty/debug.log`.

## The settings file `~/.tasty/config.toml`

General settings are stored in this file. Handler tables, theme files, and other items described above use their separate paths. Missing keys are read as defaults, so you only need to write the ones you need.

In `[agent]`, `budget_cpu_millicores` sets the CPU budget in millicores and `budget_memory_mib` sets the memory budget in MiB. Use integers and omit a key to leave that resource unlimited. Set the usage for one session in `cpu_millicores` and `memory_mib` under `[agent.budget_sessions.claude]` or `[agent.budget_sessions.codex]`. Unspecified amounts count as 0. Changes made in the file take effect when Tasty restarts.

When sharing tasks across computers, set this computer’s role (`role`) and labels (`labels`) in `[network]`.

- `master` chooses a computer based on the labels each task requires.
- `hub` also sends network configuration requests to the computers connected below it.
- `leaf` (the default) only responds to requests it receives.

To change the role from the CLI, specify it as in `tasty tool network role master`. List labels after `tasty tool network labels set` to replace the existing list. Omit all labels to clear the list.

In `[performance]`, `output_redraw_fps` (**Output frame rate**) caps screen redraws caused by terminal output per second and defaults to 30. `input_redraw_fps` (**Input frame rate**) caps redraws caused by user input, such as keys and mouse actions, per second and defaults to 60. Echo output returned to the same terminal immediately after input also follows the input cap. The first input after the screen has been idle redraws immediately without waiting.

Both keys accept `15`, `30`, `60`, `120`, `144`, `240`, or `-1`. With `-1` (**Match monitor**), there is no separate redraw cap per second. If a saved value exceeds the refresh rate of the monitor the window is on, the value stays unchanged and the actual redraw rate is capped at that monitor’s refresh rate. Values outside this list fall back to each key’s default when the file is read.

You can change **Frame rate** settings in the **Terminal** tab of the settings window. If you edit `config.toml` directly, restart Tasty to apply the changes.

`heartbeat_timeout_secs` in `[remote_attach]` sets how long a remote attach connection waits without receiving anything from the other side. The unit is seconds, the default is 30, and the range is 10–600. If either file value is out of range, the entire `[remote_attach]` section is reset to its defaults (`heartbeat_timeout_secs = 30`, `reconnect_timeout_secs = 300`) and saved back to the settings file; a warning is written only to the log. Direct edits to the settings file are read the next time Tasty starts. To apply a change to new connections without restarting, change it in the settings window and save.

`reconnect_timeout_secs` in `[remote_attach]` is the automatic reconnect window for saved remote rows, in seconds: default 300, range 0–3600. At 0, automatic reconnecting is disabled. It does not retry connections you end yourself. If either file value is out of range, the entire `[remote_attach]` section is reset to its defaults (`heartbeat_timeout_secs = 30`, `reconnect_timeout_secs = 300`) and saved back to the settings file; a warning is written only to the log.

`[bars]` stores the bar layout for the main window. `next_toolbar` is the number to assign to the next new toolbar and defaults to `2`. Layout changes made in the file take effect the next time Tasty starts.

| Table | Values and order |
|------|------|
| `[bars.left]` · `[bars.right]` | Use `on` to turn the sidebar on or off. Set `width` to `"narrow"` (176 px), `"medium"` (212 px), or `"wide"` (256 px). These widths are independent of the UI scale. List `widgets` from top to bottom. |
| `[bars.top]` · `[bars.bottom]` | Use `on` to turn the bar on or off. List `widgets` from left to right. These bars have no `width` key or separate thickness setting. |
| `[bars.corners]` | For each of `top_left`, `top_right`, `bottom_left`, and `bottom_right`, specify one of the two edges that meet at that corner. For example, `top_left` accepts `"top"` or `"left"`. The chosen bar extends to the edge of the window, and the adjoining bar stops where the two meet. If the chosen bar is off, the adjoining bar extends into the corner. |
| `[bars.toolbars]` | Each key is a toolbar number in quotes. Its value is an array of item IDs in display order. Use `"tools"` for **Tools**, `"plugins"` for **Plugins**, `"settings"` for **Settings**, and `"collapse"` for **Collapse**. |

Each entry in `widgets` has a `kind` and a `length`. Set `kind` to `"logo"`, `"workspaces"`, `"notifications"`, or `"toolbar"`. For a toolbar, also specify its number (`n`). The toolbar displays the items listed under that number in `[bars.toolbars]`. Set `length` to an integer from 1 to 8192, measured in pixels at a UI scale of 1 (Medium). Only a Workspaces widget on a sidebar can use `"fill"`. Tasty discards Workspaces widgets on the top and bottom bars.

Across all four bars, you can place Logo, Workspaces, and Notifications once each, and each numbered toolbar once. Tasty checks the bars in order (left, top, right, bottom), including bars that are off, and keeps only the first occurrence of each widget. For example, to move the logo to the top bar, remove it from the left sidebar’s `widgets` list.

When Tasty reads the file, it makes the following corrections and saves them back to the file.

- If `length` is missing, less than 1, or an unsupported string, Tasty uses the default length for that widget. On sidebars, the defaults are 40 for Logo, `"fill"` for Workspaces, 60 for Notifications, and 92 for a toolbar. On the top and bottom bars, they are 100 for Logo, 232 for Notifications, and 272 for a toolbar. Tasty caps lengths above 8192 at 8192.
- Tasty discards widgets with an unknown `kind`. It resets an unknown `width` to `"medium"` and an unknown corner value to the default shown below for that corner.
- If a toolbar’s `n` is missing or invalid, Tasty assigns it a new number starting from `next_toolbar` and creates an empty item list. Tasty removes item lists from `[bars.toolbars]` if the corresponding toolbar is on none of the bars.

A value of the wrong type, such as `length = true` or `n = "1"`, causes an error when Tasty reads the settings file. Tasty no longer uses the old `sidebar` key in `[bars]` or `sidebar_width` in `[appearance]` and removes both the next time it saves the file.

If font values in the settings file (such as `font_family` in `[appearance.default_font]`) cannot be used, one warning notification appears in the main window for each value after Tasty starts. The notification body shows the value, and another font is used for display. The window where notifications appear and their duration follow the appearance description above. Unusable font values applied by an agent through commands are recorded only in the log, without warning notifications.

```toml
[general]
language = "ko"                  # "en" | "ko" | "ja"
close_behavior = "ask"           # "ask" | "minimize" | "quit"
wheel_line_scroll = 50.0         # how far one wheel notch scrolls (pt), 10-200
restore_layout = true
restore_surface_content = true
scrollback_lines = 10000
inherit_cwd = true
confirm_close_running = true
link_click_modifier = "ctrl"     # "ctrl" | "alt" | "none"
click_to_move_cursor = true      # clicking the shell input line moves the cursor there
allow_clipboard_read = false
bell_notification = true
workspace_categories_enabled = false
explorer_refresh_file_details = false  # Explorer also picks up size/modified-time changes in the open folder
explorer_props_time_format = "minutes"  # "minutes" | "seconds" | "seconds_offset" — time format in Explorer Properties
mouse_capture_blacklist = ["htop"]
shell = ""                       # empty = auto-detect
startup_command = ""

[appearance]
theme = "mocha"                  # ~/.tasty/themes/<id>.toml
ui_scale = "medium"              # "small" | "medium" | "large" — scales text, icons, and spacing in bars and the height of the top and bottom bars
                                 # Set sidebar widths with width in [bars.left] and [bars.right]
ligatures = true
background_opacity = 1.0
active_tab_indicator = "underline"   # "underline" | "fill" | "dot"

[appearance.default_font]
font_family = ""
font_size = 14.0
line_height = 1.0
font_scale_mode = "auto"         # "auto" | "fixed"

[appearance.terminal_font]       # leave empty to follow default_font
font_size = 15.0

[bars]
next_toolbar = 2

[bars.left]
on = true
width = "medium"
widgets = [
  { kind = "logo", length = 40 },
  { kind = "workspaces", length = "fill" },
  { kind = "notifications", length = 60 },
  { kind = "toolbar", length = 92, n = 1 },
]

[bars.right]
on = false
width = "medium"
widgets = []

[bars.top]
on = false
widgets = []

[bars.bottom]
on = false
widgets = []

[bars.corners]
top_left = "left"
top_right = "right"
bottom_left = "left"
bottom_right = "right"

[bars.toolbars]
"1" = ["tools", "plugins", "settings"]

[notification]
enabled = true
sound = false
coalesce_ms = 500

[accessibility]
reduced_motion = false

[modifier_hint]
enabled = true

[overlay]
toast_duration_ms = 2000

[performance]
output_redraw_fps = 30          # terminal output redraw cap per second (-1 = Match monitor)
input_redraw_fps = 60           # user input redraw cap per second (-1 = Match monitor)
targeted_pty_polling = true
scrollback_disk_swap = false
scrollback_disk_lines = 10000     # lines kept on disk, -1 = unlimited

[remote_transfer]
dir = ""                         # empty = ~/.tasty/transfers/
max_mb = 500

[remote_attach]
reconnect_timeout_secs = 300     # reconnect window in seconds, 0–3600; 0 disables automatic reconnecting
heartbeat_timeout_secs = 30      # seconds of peer silence before disconnecting, 10-600, applies to new connections

[network]
role = "leaf"                    # "master" | "hub" | "leaf" — this computer's role
labels = []                      # 1–64 characters per label, using only lowercase English letters, digits, _, - and .

[webhook]
allow_external = false           # true = also accept webhook calls from other computers (from the next start)

[task_pipeline]
report_append_bytes = 1024       # note size limit, 64-65536
report_block_bytes = 16384       # attempt report limit, 128-131072, larger than the note size limit

[anomaly_detection]
rss_surge_notify = true
rss_surge_samples = 5            # 3~20
rss_surge_min_mib = 256          # 0~65536 MiB
slow_loop_notify = false
slow_loop_window_secs = 300      # 30~3600
slow_loop_threshold = 20         # 2~10000
call_burst_notify = true
call_burst_window_secs = 60      # 1~600
call_burst_threshold = 1000      # 10~100000

[keybindings]
new_tab = ["alt+t"]              # the rest is in keybindings.md
```

Anomaly settings are edited in this file. A disabled notification still leaves a detection record. SlowLoop is recorded without notifications by default because normal polling can trigger it; it does not measure response time. RSS growth requires the latest sample to reach the minimum size. An ongoing RSS growth trend or SlowLoop episode is recorded once; re-enabling notifications does not replay earlier records. Live threshold changes keep observation state. Reducing a window or sample count discards history on the next check, and increasing it cannot recover that history. Invalid file values reset this whole section to its defaults; invalid live changes are rejected.

- `[terminal_input]` stores per-app Shift+Enter behavior. Configure it under **Terminal → Input**. For example, a `[[terminal_input.rules]]` entry with `app = "claude"` and `shift_enter_newline = true` sends a newline to Claude Code. `initialized_defaults` records which plugin defaults have been applied and does not need manual editing.
- `[appearance]` also stores the full set of theme colours (`theme_base`) and the values overridden in the Colors tab (`theme_overrides`). Using the settings window is safer than editing these by hand.
- Values from plugin settings pages go into a section keyed by the plugin id, such as `[plugin_settings."com.tasty.html"]`.
- Tasty does not watch this file while running. Hand-edited values are read on the next start. If a save detects an external change, it refuses to overwrite the file and preserves it. Quit Tasty before editing the file directly.

Only the remote transfer entries can also be read and written from the CLI.

```sh
tasty settings get-remote-transfer
tasty settings set-remote-transfer --dir ~/incoming --max-mb 1000
```

Commands that change settings (`set-remote-transfer`, `set-input-rule`, `tasty webhook allow-external`, and so on) print their result only after the setting is applied and saved to `config.toml`. If it could not be saved, the command ends with an error instead of success, and the value applies to this run only.

## What is in the `~/.tasty` folder

`~/.tasty/config.toml` stores settings. Layouts and plugin data are managed separately. Do not edit or delete the layout store to troubleshoot restoration.

If you set `TASTY_HOME`, the files below are in that folder instead. See [Crash and hang reports and logs](../help/error-reports.md) for when to save logs and how to report a problem.

| Path | Contents |
|------|------|
| `config.toml` | The settings above |
| `themes/` | Theme files — [Themes](themes.md) |
| `lang/` | Language packs and language overrides — [Adding a language](#adding-a-language-language-packs) |
| `plugins/` · `plugins-logs/` · `plugin-approvals/` | Installed plugins, logs and installation approval records — [Plugins](../plugins/index.md) |
| `file-handlers.toml` · `hook-handlers.toml` | User entries from the Handler tab |
| `remote-profiles.toml` | Remote connection profiles — [Working remotely](../remote/attach.md) |
| `scripts/` | The conventional place for Lua scripts — [Lua scripts](scripts.md) |
| `transfers/` | Default save folder for files received from a remote |
| `tasty.port` · `debug.log` | The running instance's port, and the warning-and-above log — [Troubleshooting](../help/troubleshooting.md) |
| `crash-reports/` | Crash and hang reports |
| `hook-failures.log` · `hook-failures.log.1` | Hook failure records |

<a id="what-to-read-next"></a>

## Keep exploring

- [Keybindings](keybindings.md) — The default table · presets · recording.
- [Themes](themes.md) — Switching themes · overriding colours · making your own.
- [Plugins](../plugins/index.md) — Plugin settings pages and the management window.
