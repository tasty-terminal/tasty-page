<!-- source-hash: 308d323a91c6 -->
# Working with the terminal

You can copy the output you need, search terminal history, and open file paths as you work. You can also select text without a mouse and receive notifications when work finishes.

The shortcuts below use the default **Tasty** preset. On macOS, read `Alt` as `Cmd`.

## Shell

Set under **Settings** > **Terminal**.

- **Shell** — the shell to run. On Windows, Tasty runs only Git Bash (`bash.exe` from Git for Windows). An empty value uses Git Bash found in the default install locations. If it is installed elsewhere, enter its `bash.exe` path.
- **Startup command** — one line entered at the start of every new terminal.
- **Inherit working directory** — With this setting on (the default), a new terminal can inherit its working directory. This applies when you create a standard terminal tab or split, or a standard local workspace that starts with a terminal, and leave the directory unspecified. If Tasty can read the local working directory of the Surface selected when you entered the command, the new terminal uses that directory. Tasty reads the directory when it creates the item. If the source is a terminal and you run `cd` there in the meantime, Tasty uses the updated directory. For local commands, if the source Surface closes before Tasty reads its directory, there is no directory to inherit. See [Working remotely](../remote/attach.md) for remote tabs and splits. Markdown, image, and HTML files use their containing folder, and Explorer uses its root folder.
- **Confirm close running process** — asks for confirmation when closing a terminal in which a program is running.

For a name such as `zsh` in `general.shell`, Tasty searches the `PATH` passed to the terminal shell. It looks in the folder containing the Tasty executable first, then searches the `PATH` from Tasty’s startup environment. Relative paths such as `./bin/zsh` and relative entries in `PATH` are resolved from the folder where Tasty started. An empty `PATH` entry refers to that folder. A path starting with `~/`, such as `~/bin/zsh`, is resolved from your home folder.

On Windows, Tasty checks each `PATH` folder for the name as typed, then tries extensions in `PATHEXT` order. If the name already has an extension, each candidate replaces it. If `PATHEXT` is absent, it uses `.EXE`. A shell path in MSYS drive format, such as `/c/…`, resolves to `C:\…`. Absolute UNC paths such as `\\server\share\…` are also accepted. Tasty rejects shell paths rooted on the current drive, such as `\tools` or `/usr/bin/bash`, and drive-relative paths such as `C:tools`. It skips such entries in `PATH`.

On macOS and Linux, the terminal shell receives `SHELL` from Tasty’s startup environment when set. Otherwise it receives the account’s login shell. If the account cannot be found or the login shell path cannot be read as UTF-8 or executed, the value of `SHELL` is `/bin/sh`. On Windows, Git Bash starts with `bashrc.default` from the Tasty data folder. That file sets up shell integration and reads your `~/.bashrc` when present.

bash (4.4 or later) and zsh get shell integration with no extra setup. The Tab name follows the current directory, the git branch appears in the status bar, and you can attach hooks to command completion ([Hooks · notifications](../agents/hooks-notifications.md)). Other shells such as fish need to be set up by hand, and until then the **Shell integration not detected** banner may appear on local terminals you open yourself. It does not appear on terminals you view by attaching to a remote Tasty. It closes on its own after 10 seconds, and waits while the pointer is over it.

When the program exits and the shell ends, that Surface closes automatically.

## Arrow keys with modifiers

Terminal programs can distinguish arrow keys pressed with `Shift`, `Ctrl`, or `Alt` from plain arrow keys. **For these combinations on macOS, use the physical `Option` key, not `Cmd`.** For example, press `Option+↑` when a program displays `⌥ + ↑`. The program inside the terminal determines the action.

Modified arrow keys are forwarded with **Use Option as Meta:** either on or off. That setting only controls whether Option+character input on macOS produces a composed character or a Meta key sequence. Keys consumed by a Tasty shortcut, copy mode, or an overlay that captures keyboard input are not also sent to the program.

## Shift+Enter per application

In **Settings → Terminal → Input**, add an executable name (such as `claude`) and toggle **Send a newline with Shift+Enter**. When enabled, Shift+Enter sends a newline character (LF). Turning it off or removing the rule restores the platform's default key encoding. Save settings to apply your changes.

The Claude Code plugin adds the newline rule for `claude` when first activated after installation. Existing installations also receive it on their first activation after updating. Existing choices and any later edits or deletions are preserved.

Executable names must match exactly, ignoring case and `.exe`. Detecting an application change can take up to one second. If only a launcher such as `node` is detected, add a rule for that executable name. These rules do not affect pasted text or plain Enter.

With the default key encoding, Codex CLI for Windows uses `Shift+Enter` or `Ctrl+J` to insert a newline and `Enter` to send.

## Copy · paste

| Action | Shortcut |
|---------|--------|
| Copy | `Ctrl+C` · `Alt+C` · `Ctrl+Shift+C` |
| Paste | `Ctrl+V` · `Alt+V` · `Ctrl+Shift+V` |
| Enter copy mode | `Ctrl+Shift+Space` |

- `Ctrl+C` copies when there is a selection; otherwise it interrupts the program as usual.
- A `Ctrl+C` within 0.5 seconds after a paste is ignored — this prevents losing input by hitting the key next to `Ctrl+V` by mistake. A toast tells you when it is ignored.
- If the clipboard has no text but has an image, it is saved as a PNG file and the path is pasted. Use this to hand a screenshot to an agent. Saving happens in the background without freezing the window, and the path goes into the terminal you pasted into once the file is saved. Anything you type in the meantime may arrive before the path. If you close that terminal before then, the path is not pasted and the file is deleted.
- Lines wrapped because of the window width are joined into one line when copied.
- When you copy from a right-click menu, the "Copied" notice also shows the copy shortcut on its right. Copying a path from the Explorer right-click menu shows the copy-path shortcut. It does not appear when you copied with the shortcut or left the shortcut empty.

When you copy or cut from a text field, copy text selected in a label, or use a copy button in the main window, **Settings**, **Layout Presets**, or **Plugins**, the result appears in that window. A successful clipboard write shows a **Copied** toast. A failed write shows a failure toast.

### Screenshot to clipboard

Press `Ctrl+Alt+S` and select an area of your screen. Tasty saves a PNG under `~/.tasty/screenshots/` on your computer and copies the image and path to your local clipboard, even in a mirror workspace. Paste into Paint to insert the image or into a local terminal to enter the path.

- **macOS**: picks the area with `screencapture`. Screen recording permission is required.
- **Linux** — On X11, drag directly on the display you want. If the built-in picker is unavailable, Tasty tries `gnome-screenshot`, `scrot`, then ImageMagick `import`. Wayland requires `grim` with `slurp`, `gnome-screenshot`, or a screenshot portal that supports area selection.
- **Windows** — Drag to select an area across your displays.
- If Tasty can copy only the file path, a warning tells you the image is missing.
- If you cancel the area selection with Esc, no other tool opens and the clipboard is left as is. The same applies when the tool ends without leaving a file.
- The window where you pressed the shortcut shows a confirmation when both the image and the path are copied. If saving or copying fails, the notification explains why. Tasty shows a cancellation message when the tool reports a cancellation. If the tool provides neither a file nor a cancellation signal, Tasty says “No screenshot was taken.” Closing the original window dismisses the notification even if you moved to another window.

### Screenshot queue

Sequential captures stay in the local queue and leave your clipboard unchanged. Tasty sends queued images to a remote terminal only when you paste them there.

Assign keys to the capture and queue paste commands under **Settings → Keybindings → Clipboard**. They have no default keys.

- Choose **Start sequential capture** and drag on any display. After each screenshot is saved, select another area. Press Esc to finish. The screenshots you took stay in the queue.
- Choose **Capture from frozen preview** to select multiple areas of the screen as it looked when you started. Drag outside the movable panel. The panel stays out of the screenshots. On macOS, only this mode is limited to the main display.

Open **Tools → Screenshot queue** and drag thumbnails to reorder them. Click the terminal and paste one or all. Once the terminal accepts a PNG path, the screenshot moves to History. Drag it back to the queue to use it again. Lowering the history size under **Settings → General** removes the oldest items first. The default is 10. Quitting Tasty clears both lists.

Remote terminals must support paste receipts. If the connection drops before confirmation, check the terminal. Retry with the single screenshot command only if the path is missing.

### Selecting

Drag (characters) · double-click (word) · triple-click (line). Selection extends into the scrollback. The right-click menu starts with **Copy** and **Copy Without Line Breaks**. Both items are disabled when no text is selected. The menu also includes **Copy Terminal ID**. If the selected text is an actual file · folder path, **Open File** / **Open Folder** also appear.

While typing a command in a shell, click once on the input line to move the cursor there. The cursor does not move in programs other than a shell, while you are scrolled back, or in programs that capture the mouse. To turn this off, put `click_to_move_cursor = false` under `[general]` in `config.toml` ([Settings](../customize/settings.md)).

### Copy mode (vi)

Move around the screen and the scrollback and copy without the mouse. Click the terminal, then press `Ctrl+Shift+Space`. On macOS this is the `Control` key, not `Cmd`. If you changed the shortcut, press your own key.

On entry, a notice in the lower-right corner of the terminal lists the keys to move, select, copy, and leave, and a copy cursor appears on the first cell of the top line on screen. Keys you press in copy mode are not sent to the shell or program.

If Tasty cannot enter copy mode, a notice tells you why.

- You cannot enter it while a program that uses the terminal's **alternate screen**, such as vim or less, is running. Maximizing the window or switching to OS full screen does not matter. Leave the program and try again.
- You cannot enter it on a surface that is not a terminal, such as the explorer. You also cannot enter it while a markdown or HTML surface takes keyboard input, but then the notice may be hidden behind that surface's page.
- If you are already in copy mode, Tasty tells you so instead of entering again.

While a popup receives keyboard input, the copy-mode shortcut goes there too. See [Popups](panes-tabs-splits.md#popups) for how to close or collapse it.

For example, run `printf '\033[2J\033[HABCDE\n'` in a shell to leave `ABCDE` at the top of the screen. Enter copy mode and check that the cursor sits on `A`. Release `Ctrl` and `Shift`, then press `v` `l` `l` `y` in turn: `ABC` is copied to the clipboard and copy mode ends.

| Key | Action |
|----|------|
| `h` `j` `k` `l` | Move. Prefix a number to repeat |
| `w` `b` `e` / `W` `B` `E` | Move by word |
| `0` `^` `$` | Start of line / first character / end of line |
| `gg` `G` / `H` `M` `L` | Top / bottom / top · middle · bottom of the screen |
| `v` / `V` | Start character / line selection |
| `y` | Copy and leave on success; keep the selection on failure. Without a selection, leave without copying |
| `/` `?` `n` `N` | Search down · up, next · previous match |
| `"+` `"*` | Choose the target clipboard for the next copy |
| `q<char>` … `q` / `@<char>` | Record / replay a macro |
| `Esc` | Clear the selection. Leaves if there is no selection. With a selection, the first `Esc` clears it and the second leaves |

Copy notices appear only after the clipboard accepts the write. If copying fails, Tasty keeps the selection and shows a notice. Ctrl+C then reaches the terminal and may interrupt the program. Ctrl+V also reaches the terminal if the clipboard is empty or cannot be read. Tasty discards a pending key if the window or target terminal changes.

On Linux, terminal copy and paste use X11 when Tasty runs on X11. In a Wayland session with `DISPLAY` set and the X server reachable, they exchange content with other apps through XWayland. When Tasty runs on native Wayland because `DISPLAY` is unset or the X server cannot be reached, the terminal also supports copying and pasting text to and from other apps. If another app copied only an image without text, pasting saves it as a PNG file and inserts its path.

On native Wayland, copying with `"*` in vi copy mode does not reach other apps. Copy with `"+` or without specifying a target instead. Explorer file copy, cut, and paste cannot use the OS file clipboard and use only the list kept in this Tasty.

If the compositor does not support the clipboard, neither the terminal nor text fields can exchange content with other apps through copy and paste. In this case, copying and pasting in the terminal and copying and cutting in text fields show warning toasts with the cause and a remedy using XWayland. Copying with `"*` and Explorer file copy, cut, and paste also show warning toasts. See [Linux native Wayland troubleshooting](../help/troubleshooting.md#linux-native-wayland).

### Clipboard access by programs (OSC 52)

A program inside the terminal (tmux, remote vim, and so on) can request a **write** to the clipboard. Tasty reports success only when the write succeeds and reports unavailable access or failure otherwise. To allow programs to **read** the clipboard, go to **Settings** › **Terminal** › **TUI** and turn on **Allow clipboard read (OSC 52):**. It is off by default. Turning it on also lets programs on the far side of SSH read the clipboard.

When you attach from the GUI and both versions of Tasty support this feature, [OSC 52 writes and reads from the remote terminal](../remote/attach.md#osc-52-during-attach) use your computer's clipboard, and reads follow your local setting.

### Writing to the clipboard from a script

A script or agent can put text on the clipboard directly.

```sh
tasty clipboard set-text "text to copy"
```

## Search

Press `Ctrl+F` or `Alt+F` to open the search bar at the top center of the Surface.

In a normal terminal, search covers the scrollback and the screen. Inside a program that uses an alternate screen, such as vim or less, it searches only the current screen. You can search earlier shell output after leaving the program.

- `Enter` / `Shift+Enter` / `↑` `↓` — next / previous match. The match count is shown as `3/42` and the screen follows.
- Matches are painted light yellow and the current match deeper yellow. Text inside the current match is drawn in the theme's match ink whatever colour the program chose. Other matches keep their own text colour.
- Toggles on the right — **Match case** · **Regular expression** · **Match whole word**.
- `Esc` or `×` while the cursor is in the search bar — close. Even with the search bar open, if the cursor is in the terminal, keystrokes go to the terminal as usual. Press `Ctrl+F` again to move between the search bar and the terminal.
- The search bar opens on the Surface where the cursor is. If it is open in another tab or on a neighboring split Surface, that search is cleared and the bar moves to the current Surface.

The query field keeps its own background and border when unfocused. An invalid regular expression turns its border red; the error remains visible when you return focus to the terminal.

## Opening links and paths

Hold `Ctrl` and hover a URL or path and a blue underline appears; click to open it in the browser or the associated program. If the browser or program can't be started, a notice that it couldn't be opened appears at the bottom right of that terminal. Relative paths such as `src/main.rs` also work, but only those that actually exist relative to the current directory become links.

Right-click an underlined link to open a link menu.

- **Select** — selects the whole link text.
- **Copy** — copies the link text as shown on screen. If you assign a key to **Copy link:** in the keybinding settings, the "Copied" notice shows that key on its right, and pressing it over a link copies without the menu. It has no default key.
- **Open with system default** — Opens the link in the default app for your operating system.
- **Copy link address** — Copies the destination, even when the terminal displays different text.
- **Open With…** — instead of opening right away, shows a list to choose which program opens it. `http(s)://` addresses can be chosen too; picking the HTML viewer, for example, opens the page in a Tasty tab instead of the browser. This list appears within the terminal surface where you opened the link. It opens separately on other surfaces. For a path in a remotely attached terminal, it lists only handlers that can open the file remotely. If none are available, a **Download and run** dialog opens.

Even while a program that uses the mouse (vim · tmux and so on) is running, right-clicking a link shows this menu instead of going to that program. Right-clicking anywhere else works as before.

Under **Settings** > **Terminal** > **Link click modifier**, choose `Ctrl`, `Alt`, or **Disable left-click opening**. The last option prevents left-clicks from opening links. You can still hover a link without a modifier and use its right-click menu. Popups and banners can block link highlighting.

When you open a local file link in a Tasty tab by clicking it or choosing a handler from **Open With…**, the tab opens in the pane containing the terminal where you used the link. Moving focus while it opens does not change the destination. If that pane closes first, the file does not open.

How files are opened (Markdown · image · Explorer) is in [Managing and viewing files](files.md). Dropping a local file onto the terminal (**Drop to open**) targets that terminal’s pane. If the pane belongs to a mirror workspace and a handler opens the file in a Tasty tab, the file opens in a new local workspace.

## Scrolling

- Use the mouse wheel, or `PageUp` / `PageDown` (one screen at a time), to view the scrollback. Typing returns to the bottom.
- Inside a program that uses the whole screen, such as vim · less · htop, the wheel and `PageUp` / `PageDown` are passed to the program.
- The number of lines kept is **Settings** > **Terminal** > **Scrollback lines** (default 10,000, maximum 100,000). `clear` also empties the scrollback.
- The scrollback continues after a restart — [Workspaces](workspaces.md#restoring-after-a-restart).

Increase and decrease the font size with `Ctrl+=` / `Ctrl+-` and reset it with `Ctrl+0`. It applies to the focused Surface — a terminal, Explorer or Markdown.

## Programs that capture the mouse

When a program that uses the mouse directly, such as vim (`:set mouse=a`) · htop · Claude Code, is running, clicks and drags go to that program. A banner appears on the first click.

> **Mouse input captured** — This app is capturing the mouse. Use Shift+drag to select text, Shift+Right-click for the tasty menu.

- `Shift+drag` — select text. `Shift+double-click` selects a word.
- `Shift+right-click` — Tasty's copy menu.
- The banner closes by itself when the program ends. You can also close it right away with `×`.
- In **More options**, which appears when you hover the banner, choose **Don't show again for {program}** or **Let Tasty handle clicks in {program}**. When Tasty handles the clicks, clicks over that program act as selection as usual and only the wheel goes to the program. When Tasty can't tell which program is running, such as in a terminal you view by attaching to a remote Tasty, both items are dimmed and can't be chosen. A note at the top of the menu says why. This menu opens within the surface containing the banner. This menu opens separately for each surface.

The same items are under **Settings** > **Terminal** > **Mouse Capture** — the **Show mouse-capture hint** toggle, the **Let Tasty handle clicks in these programs** list, and the **Don't show the capture notice for these programs** list. Names match partially and take wildcards such as `ht*`.

## Running · attention marks

- The **green dot** on a Tab and the dot on a sidebar card — a program other than the shell is producing output. It disappears when the program stops and waits for input. Output that only changes the terminal title does not count as output.
- A **yellow border** on a Surface — the program is waiting for a response (an agent asked a question). A **blue border** — a command finished or a notification arrived. Click that Surface and it disappears. Tab names and sidebar badges use the same colors.

## Notifications

Terminal bells (`\a`) and notification sequences sent by programs (OSC 9 · 99 · 777) are collected and shown together.

- `Ctrl+Shift+I` — the **Notifications** panel. A newest-first list with a **Jump** button and **Mark all read**. Opening it marks everything as read. The fullscreen button on the title bar shows it at a large size ([Fullscreen](panes-tabs-splits.md#fullscreen)).
- Notifications are not sent to the OS notification center. Even when the window is in the background, check them in this panel, on the Surface border, and with the sidebar badge.
- **Settings** > **General** > **Notifications** — **Notifications enabled** · **Sound** · **Coalesce interval (ms)** (the interval within which consecutive notifications from the same place are merged into one, default 500).
- To turn off only the bell, **Settings** > **Terminal** > **Show bell notification**.

To send a notification directly from a script, `tasty notify "build done" --title build`.

## Platform notes

- **macOS** — turn on **Settings** > **Terminal** > **Use Option as Meta:** and combinations such as `Option+F` are sent as the readline · Emacs Meta key instead of special characters (off by default).
- **Windows** — the terminal may stop responding after waking from sleep. Tasty tries to wake it and, if it still appears stuck, tells you with a notification. In that case open a new terminal.
- If programs that flash the whole screen (readline's visible bell and so on) bother you, turn off **Settings** > **Terminal** > **Reverse-screen flash (DECSCNM)**.

## Other

- Colors and fonts are in [Themes](../customize/themes.md) and **Settings** > **Appearance**. The D2Coding font is bundled, so you do not need to install one separately.
- The Sixel · Kitty image protocols are not supported. View images with the [image Surface](files.md#image).
- How a script or agent sends commands to this terminal and reads its output is in [tasty CLI](../agents/cli.md). The number in the status bar is that terminal's ID.
