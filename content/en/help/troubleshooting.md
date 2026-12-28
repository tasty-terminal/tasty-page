<!-- source-hash: cad6c800f8c8 -->
# Troubleshooting

Causes and remedies for Tasty installation, input, display, restoration, and notification issues are organized by symptom. For CLI connection failures or slow responses, also see connection diagnostics. If the problem remains, report it with your environment details and logs.

## Install · first launch

- **Windows: a "Windows protected your PC" warning appears** — the binary is not code-signed. Click **More info → Run anyway**.
- **macOS: it will not open, saying "unidentified developer"** — that is Gatekeeper. Allow it in **System Settings > Privacy & Security**, or run `xattr -dr com.apple.quarantine /Applications/Tasty.app` in a terminal.
- **Linux: the AppImage shows an execute permission or FUSE error** — for a permission error, run `chmod +x Tasty-*.AppImage`. For a FUSE error, run `./Tasty-*.AppImage --appimage-extract-and-run`. If you see a `GLIBC_2.39` error, see the next item.
- **Linux: the package manager reports an unmet glibc 2.39 requirement, or Tasty fails to start with `GLIBC_2.39 not found`** — your distribution uses a glibc version earlier than 2.39. Examples include Ubuntu 22.04, Debian 12, RHEL 9, and openSUSE Leap 15.6. Run `ldd --version` and check the first line for the glibc version. There is no build for older distributions.
- **Linux `.tar.gz`: it exits saying a library is missing** — `tasty` lists the file names of the missing shared libraries and exits. Use the search command it prints for your distribution (`apt-file search` · `dnf provides` · `zypper what-provides` · `pacman -F`) to find the package that provides each library, then install it. To have the required libraries installed automatically, use the `.deb` / `.rpm` instead.
- **It exits right away and the log says "No GPU adapter found"** — Tasty could not find a usable GPU adapter (Vulkan / DirectX 12 / Metal). This error is not shown on screen; it is written only to `~/.tasty/debug.log` and to the terminal output (when launched from a terminal). Install or update the driver. On Linux, Tasty uses Vulkan when `libvulkan1` / `vulkan-loader` is present, OpenGL when it is not, and software rendering if that fails too. To run on a server or VM without a graphical desktop, use a [headless build](../getting-started/install.md#headless-build).
- **Windows: the Choose a shell screen appears at start, or new terminals cannot open** — Tasty runs only Git Bash on Windows. The shell setting is not Git Bash (including a folder path), there is no file at the configured path, or the setting is empty and Git Bash was not found in the default install locations. At start, the **Choose a shell** screen appears; while Tasty is running, the **Terminal** tab in **Settings** shows the cause and new terminals cannot open. Install Git for Windows, or enter its `bash.exe` path if it is elsewhere. On the **Choose a shell** screen, enter the path and press **Use this shell**. While Tasty is running, correct the path under **Settings** > **Terminal** > **Shell**. Git for Windows's `usr\bin\bash.exe` is also accepted, but if Git is not on the Windows `PATH`, that shell cannot find the `git` command; enter `bin\bash.exe` instead.
- **A different shell opens instead of the one I configured** — On macOS and Linux, if there is no file at the configured shell path, Tasty opens terminals with another shell it finds (your login shell or `$SHELL`). Tasty does not change the shell value in your settings file, so once you fix the path or reinstall that shell, new terminals use it again. The substitute shell is recorded in `~/.tasty/debug.log`, and the **Terminal** tab in **Settings** shows a notice. On Windows, Tasty does not substitute another shell; see the Windows bullet above.
- **macOS and Linux: the Choose a shell screen appears at start, or Settings shows a shell error** — The configured shell path is a folder or a file without permission to run. Tasty does not switch to another shell in this case; it shows the cause instead. At startup, the check line of the **Choose a shell** screen says "This path is a folder, not a program" or "This file has no permission to run". While Tasty is running, the **Terminal** tab in **Settings** shows the same cause and new terminals cannot open. Set the path to a shell program, or make the file executable with `chmod +x`.
- **A "Could not start the terminal" screen appears right after starting** — Tasty could not open the first terminal. The "Details" part of the message gives the cause. Fix the cause and start Tasty again. If a new window fails for the same reason while Tasty is running, the **Could not open a new window** notice shows the cause, and the windows already open keep working.
- **Notifications show "Recent files and tutorial progress are not being saved"** — Tasty could not open `~/.tasty/state.db`, which holds the recent-files list and tutorial progress. You can keep using Tasty, and terminals and layout restore are not affected, but the previously saved recent list and tutorial progress cannot be loaded, and changes made in this session are not saved. Folders you visit in Explorer during this session can still show up in that window's recent list while Tasty runs, but they are not kept for the next run. The notification body gives the cause. "The database is locked" means another Tasty is already running. "corrupted" / "schema version mismatch" means you can quit Tasty, back up `~/.tasty/state.db`, and delete it to start fresh from the next run. Saving resumes only after you fix the cause and start Tasty again.
- **A "Tasty could not start" screen appears and no terminal opens** — an internal step failed while Tasty was preparing its first window. The "Details" part gives the cause. Press **Quit**, Esc or Enter to close it and Tasty exits. Start it again, and if it keeps happening, check that the data folder (`TASTY_HOME`, or `~/.tasty` by default) is usable and look at `~/.tasty/debug.log`.
- **You typed `tasty` inside a Tasty terminal but no new window appeared** — run with no arguments inside Tasty, it shows the help instead of opening a new window. For a new window use `tasty new window` (it leaves the focus on the window you were looking at).

The install procedure itself is in [Install](../getting-started/install.md).

<a id="linux-native-wayland"></a>

<a id="document-views-and-clipboard-exchange-with-other-apps-do-not-work-on-linux"></a>

## Document viewing and clipboard limits on Linux native Wayland

When Tasty runs on native Wayland, HTML and Markdown views, remote HTML files, and web addresses are unavailable. Explorer file copy, cut, and paste cannot use the OS file clipboard and use only the list kept in this Tasty. In vi copy mode, copying with `"*` does not reach other apps. Copy with `"+` or without specifying a target instead. Native right-click menus do not appear yet.

If the compositor supports the clipboard, the terminal and text fields in settings, workspace renaming, and the address bar, for example, support copying and pasting text to and from other apps. If another app copied only an image without text, pasting into the terminal saves it as a PNG file and inserts its path.

If the compositor supports the clipboard, plugins that have agreed to report editing results to Tasty wait while reading clipboard text from another app before pasting into a text field on native Wayland. This applies to text fields in local plugin views and popups, and to pasting into that local view from the command palette. Plugin views mirrored from a remote workspace are excluded. Built-in plugins do not report editing results yet, so this waiting behavior does not apply to them.

The read can end in the following ways.

- **No text or a failed read — views with format support**: Tasty requests a format paste from a local plugin view that both reports editing results and supports formats other than text, such as images. If the plugin reports that there is no format it can paste, the original key input is passed on.
- **No text or a failed read — other views and popups**: The original key input is passed on.
- **The read takes too long**: If the read does not finish within a time limit, the original key input is passed on regardless of support for formats other than text.
- **The plugin does not respond**: After the read finishes and a paste is requested, if the plugin does not report an editing result within a time limit, processing ends without passing on the original key.

The command palette also attempts a format paste under the same conditions. Since there is no key to pass on, a paste from the palette ends wherever the list above calls for passing on the original key.

Format pasting is also supported on other platforms. Plugin views that do not report editing results receive paste actions if they support the format; the plugin reads the required format itself and attempts to paste it.

While waiting for the read, closing the target view or popup, or changing which target receives keyboard input, cancels the paste. Clicking anywhere in the same window, the window losing focus, another clipboard read replacing the pending read, or the plugin stopping or restarting also cancels it. Text that arrives after cancellation is not pasted.

Follow the steps for your cause below.

- When `DISPLAY` is unset, there is no XWayland, so Tasty runs on native Wayland. Turn on XWayland outside Tasty, then restart Tasty.
- When `DISPLAY` is set but Tasty cannot reach that X server and `WAYLAND_DISPLAY` is set, Tasty logs a warning and runs on native Wayland. Check the X server in `DISPLAY` or the XWayland connection outside Tasty, then restart Tasty.

The page area of HTML, Markdown, and remote HTML file surfaces shows the cause as a heading and the remedy on the line below it. A remote HTML file shows the receiving status during transfer and this notice after transfer finishes. Explorer file copy, cut, and paste and copying with `"*` in vi copy mode show warning toasts with the cause and remedy. The `"*` notice also offers copying with `"+` as an alternative. If the compositor does not support the clipboard, neither the terminal nor text fields can exchange content with other apps through copy and paste. In this case, copying and pasting in the terminal and copying and cutting in text fields show warning toasts with the cause and a remedy using XWayland. Toast duration follows the global setting.

<a id="linux-gdk-backend"></a>

## Document views and the tray icon are unavailable on Linux

Even when `DISPLAY` is set and Tasty's window runs on X11, GTK initialization fails if `GDK_BACKEND` in Tasty's launch environment does not allow x11. The tray icon, HTML and Markdown views, and remote HTML files and web addresses are then unavailable. Right-click menus do not appear yet. The window runs on X11, so the clipboard works normally.

Remove `GDK_BACKEND` from Tasty's launch environment outside Tasty, then restart Tasty. Tasty does not remove or overwrite this value, and the shell inside the terminal receives the value you set unchanged.

The page area shows the cause and remedy, with a heading that also says the tray icon is unavailable. There is no separate notice from the tray itself.

### GTK initialization fails without `GDK_BACKEND` being the cause

GTK initialization can fail even when `GDK_BACKEND` is unset or allows x11. The tray icon, HTML and Markdown views, and remote HTML files and web addresses are unavailable in this case too, and right-click menus do not appear yet. The window runs on X11, so the clipboard works normally.

The app shows only a GTK initialization failure notice, without a remedy line. Tasty cannot identify the cause in this case. Check the warning log under [Log and settings file locations](#log-and-settings-file-locations) and include the information listed in [Reporting a problem](#reporting-a-problem).

<a id="linux-xwayland-scale"></a>

## Tasty looks blurry on Linux

On Linux, Tasty runs on X11 when `DISPLAY` is set and Tasty can connect to that X server. In a Wayland session, it runs through XWayland.

If you enable the experimental GNOME feature `scale-monitor-framebuffer` and choose fractional scaling (for example, 125% or 150%) or logical scaling, the compositor scales up the Tasty window and it can look blurry. With the feature enabled, the window can look blurry even at 200%. The window looks sharp at integer scales (100% and 200%) in the default GNOME configuration, with the experimental feature off. If you need a sharp display, turn off the experimental `scale-monitor-framebuffer` feature and use an integer scale.

This blurriness is a known limitation. Tasty prefers X11 by default because of the feature limitations described in the [Linux native Wayland section](#linux-native-wayland). On native Wayland, you can copy and paste text between Tasty and other apps if the compositor supports the clipboard. You can also drag files into Tasty on native Wayland.

This behavior has not been tested on KDE, Sway, or Hyprland.

<a id="linux-tray-icon-missing"></a>

## The tray icon is missing on Linux

On Linux, the tray icon requires an AppIndicator library (`libayatana-appindicator3` or `libappindicator3`). Tasty loads it at runtime. If the library is missing, Tasty keeps running without a tray or an error window. If GTK initializes successfully and Tasty cannot load the library, the log contains one warning starting with `Failed to create tray icon: dlopen failed for every AppIndicator library name`. If Tasty is running on X11 (including XWayland) and the log says `GTK init failed`, see [Linux document view and tray troubleshooting](#linux-gdk-backend).

If the AppIndicator library loads but lacks a function the tray needs, Tasty keeps running without a tray. The warning in the log takes the form `Failed to create tray icon: AppIndicator library <library name> has missing or null required symbols (...)`. Check the library name in the log and reinstall or update the package that provides it for your distribution. Then quit Tasty completely and start it again.

On Linux, Windows, and macOS, if the **Choose a shell** screen opens when you start Tasty, pick a shell and click **Use this shell**. Tasty then tries to create the tray. For details on when the screen appears, see the shell troubleshooting items under [Install · first launch](#install--first-launch).

With **Close behavior** set to **Ask**, choose **Minimize** in the confirmation dialog for closing the last main window. With **Close behavior** set to **Minimize to background**, click the close button on the last main window or press the **Quit** shortcut. You can also run **Minimize to background** from the command palette or press the shortcut assigned to that action.

Minimizing to the background applies to all open windows. The **Minimize window** command in the command palette requests minimization of the current window only.

On Linux, if Tasty could not create the tray, background minimization asks the system to minimize all open windows. This includes cases where AppIndicator lacks a required function. On X11, including XWayland, the window manager determines whether the windows minimize and whether you can restore them from the taskbar or dock.

On native Wayland, Tasty asks the compositor to minimize the windows even when the tray icon is available. If the compositor does not act on the request, the windows stay as they are. You can restore minimized windows from the taskbar or dock if your compositor provides that option. **Show Window** in the tray menu cannot restore them. For how to reopen Tasty from a launcher, see [Running Tasty again](#running-tasty-again).

### Install AppIndicator

Install the package for your distribution. After installation, quit Tasty completely and start it again.

- Ubuntu 24.04 and Debian 13 — `libayatana-appindicator3-1`
- Fedora — `libayatana-appindicator-gtk3`
- openSUSE Tumbleweed and Leap 16.0 — `libayatana-appindicator3-1`

How AppIndicator is installed depends on the Tasty package format.

- The `.rpm` recommends the 64-bit Ayatana AppIndicator library (`libayatana-appindicator3.so.1`). It is installed with Tasty if dnf or zypper is set to install recommended packages and an enabled repository has a package that provides this library.
- The `.deb` does not install AppIndicator automatically. If the library is missing from your system, install the package listed above separately.
- The `.tar.gz` uses the AppIndicator library installed on your system. AppIndicator is optional, so it does not appear in the startup message about missing required shared libraries.
- If the tray icon is missing when you run the AppImage and AppIndicator is missing from your system, install the package listed above.

### The icon is missing even with the library installed

The tray can be created even when the desktop has nowhere to display its icon. An icon registered as a StatusNotifierItem (SNI) needs an SNI host to display it. If no desktop service accepts SNI registrations or registration fails, Ayatana AppIndicator falls back to XEmbed and needs an XEmbed tray to display the icon. On GNOME, install and enable an AppIndicator extension.

On X11, including XWayland, if Tasty creates the tray, minimizing to the background hides the window even when the icon is missing from the desktop. To bring back the hidden window, see the app menu or launcher item under [Running Tasty again](#running-tasty-again).

## macOS permission prompts

**Symptom** — a permission prompt appears mid-task and stalls what you were doing. It happens the first time a command inside the terminal (or an agent inside it) touches a new folder.

**Cause** — when a command run inside the terminal reads a file, macOS attributes that access to Tasty (Terminal.app · iTerm2 behave the same). macOS only asks at the moment of actual access, so unless you grant the permissions up front, the prompt lands in the middle of your work.

**Fix — grant them up front, in one go.** In **Settings** > **General** > **Permissions**, click **Request all permissions**: it asks one at a time, in the order Downloads · Documents · Desktop folders → (if connected) external · network volumes → screen recording. The next prompt only appears once you answer the previous one, and the window works normally while they are up. Items you have already allowed or denied are not asked again, so pressing the button more than once is harmless. Press it again after mounting a new volume and only that volume is asked about.

Tasty does **not** raise these prompts automatically at startup. That keeps a first launch from throwing a stack of unexplained prompts at you. Instead, if any permission is still missing, a notice at startup leads you to this screen.

**How to answer**

| Permission | If you do not allow it | To change it later |
|---|---|---|
| Folder access (Downloads · Documents · Desktop · volumes) | Commands that read or write that folder may fail | System Settings > Privacy & Security > Files and Folders |
| Screen recording | The `Ctrl+Alt+S` screenshot-to-clipboard feature only shows a "Screen recording permission is required" notice. Once denied, it is not asked again | System Settings > Privacy & Security > Screen & System Audio Recording |

You can see the current state in the same tab (only shown on macOS). Full Disk Access is not part of that button because no app can request it. Use **Open System Settings** in the Full Disk Access row to open System Settings and add Tasty yourself. Folder permissions cannot be checked automatically, so they read "Cannot check automatically".

- **A "Some permissions are not granted" notice appeared** — it appears at every start while Tasty does not seem to have Full Disk Access or screen recording. The **Settings** > **General** > **Permissions** tab shows which ones and what state they are in. **Open permission settings** opens Tasty's own Permissions screen. Tasty cannot request Full Disk Access itself, so from there use **Open System Settings** in the Full Disk Access row to open System Settings and add Tasty to the list yourself. Granting it makes the file access prompts (other apps' data · Downloads · Documents · Desktop · volumes) go away, and the notice stops appearing from the next start. Controlling other apps (Automation) · screen recording are separate permissions, though, and remain. There is no setting to disable this notice. Tasty checks the current state at each startup.
- **I granted everything, but folder prompts still appear** — the startup notice only looks at permissions it can check. Folder permissions (Downloads · Documents · Desktop · volumes) are left out because accessing a folder to check can open a permission prompt. Granting Full Disk Access covers those folders too.
- **The notice keeps coming back even though I granted it** — downloaded releases and builds you make yourself are both ad-hoc signed, so after an update or a rebuild macOS sees a different app. Tasty can then stay switched on in the Full Disk Access list in System Settings while that entry no longer applies. If you have started Tasty with the permission granted before, the notice recognises this case and tells you to remove Tasty from the list and add it again. If the app is unchanged and the permission was turned off, it tells you to turn it back on, or to add Tasty again if it has disappeared from the list (for example after `tccutil reset`). The Full Disk Access row in **Settings** > **General** > **Permissions** keeps the "Not granted" status and adds one line under it with the same fix (remove and add it again, since the entry may look on but no longer applies, or turn it back on, and add it again with + if it is no longer in the list). If you build Tasty yourself, create the "Tasty Dev" certificate once with `./scripts/macos-codesign-identity.sh --create` and use it to sign later builds. This does not guarantee that permissions will persist; check their state in System Settings too. Right after switching, also remove the old Tasty entry from the list and add the new one.
- **The Full Disk Access status shows "Unknown"** — macOS offers no API to ask whether an app has this permission, so the status is an estimate. When the file used for the estimate does not exist on your macOS version, there is nothing to judge from, so it reads Unknown and this permission alone does not raise the startup notice (a missing screen recording permission still does). No feature is blocked by this value.
- **"Tasty would like to access data from other apps" keeps appearing for every app folder** — paths like `~/Library/Application Support/<app>` are asked per app, so **Request all permissions** cannot cover them up front. Granting Full Disk Access as above makes them go away.
- **"wants to control another app" appears when you use `osascript`** — the Automation permission must be approved per target app, and Full Disk Access does not cover it. There is nothing Tasty can do in advance.

## Korean input stops after restarting the input method on Linux X11

When Tasty detects that the XIM input method server has exited or been replaced, it stops sending
requests to the old server and reconnects to the new one. Local input may be used until the connection
recovers, so Korean composition may be temporarily unavailable. Check that ibus is running again and
that its Korean engine is selected.

This does not prevent every freeze: the server may exit during connection negotiation or just after
a liveness check, or remain alive without answering. If the whole window stays frozen, preserve the
hang report described below when reporting the problem. This applies to X11, not the input paths on
Wayland, macOS or Windows.

## The `tasty` command cannot connect

- **`No running tasty instance found (port file not found at …)`** — there is no port file at the path checked by the CLI. If the path in the message is not `~/.tasty/tasty.port`, the command is looking at a different home directory (`TASTY_HOME`). The message follows your configured language (`general.language`, English by default), so it is worded differently if you set another one. A wrong argument (broken JSON, a `--cwd` folder that does not exist, and so on) is reported before this message, so if you see this message the argument checks performed before connecting passed.
- **The port file exists but it cannot connect** — it may be left over from an earlier run, or the CLI may be looking at another instance’s path. Check the path in the error and `TASTY_HOME`, then confirm that the Tasty instance using that file has stopped. Only delete the file if it belongs to that stopped instance. Do not delete it solely because a process-name search found nothing. Tasty may leave this file on exit if it was replaced after startup or another process is saving it.
  Use `tasty port` to check the port file. Exit code 3 means an instance record matches the port, but the start time for the PID in that record cannot be checked or differs from the recorded time. The diagnostic on standard error includes the port and PID.
- **Startup reports a port-file save error** — check that your account can read and write the file and its parent folder. Tasty keeps an original it cannot read. Replacing the complete file also requires write access to the parent folder.
- **It connects, but replies are slow or end with a line such as `Error (-32061)` or `Error (-32065)`** — If there is no reply, do not stop `tasty` with a shell `timeout` and repeat the same request. Closing the connection does not cancel a request already sent. Requests that build up while Tasty is busy may run together later; if the commands send input, that input is repeated.

  For commands that finish with a single request, `--response-timeout-ms` sets a limit on waiting for a reply. Place the flag before the command. A request that does not start processing within the limit ends with `Error (-32067)` and will not run later. If the limit expires after processing starts, the command ends with `Error (-32061)`: the outcome is unknown and the work may continue. Commands that repeatedly ask for updates or keep a connection open reject this flag with exit code 2 without sending a request. [Bounding how long to wait for a reply](cli-diagnostics.md#bounding-how-long-to-wait-for-a-reply) explains when a request can be sent again and when to check the state first. [CLI response delays and connection diagnostics](cli-diagnostics.md) covers what to do for other error codes and how to read `tasty list pressure`.


- **`tasty: command not found`** — inside a terminal that Tasty opened it is on the PATH automatically, and a `.deb` · `.rpm` · `.msi` install puts it on the PATH for other terminal apps too. With any other install method you have to add it yourself. The path for each install method is in [Install location](../getting-started/install.md#install-locations).

## A button or shortcut says the action could not be completed

When a user action fails, such as changing the layout, moving a divider, resetting categories, or starting a remote connection, one failure notice appears. If the divider position could not be committed, it returns to its previous position. A category reset failure means the settings were not changed. Check the current state before trying again. If it keeps failing, report the problem with the records from the same time in `~/.tasty/debug.log`. Agent command failures are returned through command responses or logs instead of on-screen toasts.

## A notice says a link or folder couldn't be opened

Terminal links, files opened with the system default app, and the homepage and install folder in the plugin window are handed to the operating system's default program. If that program can't be started, a notice appears.

- **Linux** — Check that `xdg-open` is installed, or that the `BROWSER` environment variable points to a browser that can run. Tasty looks for them in the `PATH` of the environment it was started from.
- **macOS · Windows** — Check in the system settings that a default app is associated with that address or file type.

If nothing happens and no notice appears, the default program did start but could not open it. Check that program.

## A command cannot open the file picker

- **A script or an agent that tries to open the file picker over IPC gets a `-32016` error** — this is expected. The file picker is opened by you from **Tools** > **Open File…** in the sidebar, or by a plugin (for example when you press **Browse…** in the Markdown open-file popup). A command that opened it would take the input focus away from where you were typing, and the picked path would not come back to that command anyway. Scripts and agents should pass the file path directly.

<a id="i-do-not-know-which-port-my-dev-server-came-up-on"></a>

## Finding the port of a development server

Open **Listening ports…** from the **Tools** menu in the sidebar. It shows the TCP ports opened by processes started from Tasty terminals, together with the port · process · Workspace · Tab.

- By default only the LISTEN state is shown. If the list is empty and "No ports match the state filter" is displayed, ports in other states may still exist — use the **State** button on the right of the filter row to turn on other states and click **Apply**.
- To include processes outside Tasty, turn on **Show all (system-wide)**.
- Click a row to select it and use **Copy address** to put `host:port` on the clipboard.
- Add a port to favorites with the star icon and it always stays at the top, surviving restarts (`~/.tasty/port-favorites.toml`). Favorites changed in another window show up right away.

## The window freezes or crashes

- **The window does not respond to clicks, key input or the CLI** — In Tasty with a graphical interface (GUI), a record is written when progress is detected to have stopped for more than roughly 5 seconds. Not every hang produces a record. Tasty does not recover on its own while frozen. Follow [Crash and hang reports and logs](error-reports.md) to copy the logs and collect any stack sample you need, then force-quit Tasty and start it again. If you suspect a GPU-related hang, also check for GPU driver updates.
- **It exited suddenly** — look for `crash-reports/crash-*.log` in the data folder and keep it with the logs. **Copy `debug.log` before starting Tasty again.**
- **On Linux, the window and all its tabs disappeared during a build or test without an error message** — see [Tasty exits under heavy load on Linux](#tasty-exits-under-heavy-load-on-linux).

### A notice says saving stopped while Tasty was running

If the **Tasty stopped and needs a restart** notice appears in the top right of the window and one error is left in Notifications, saving the workspace · pane · tab layout to `~/.tasty/structure/journal.db` failed. To protect the saved layout, Tasty stops applying further changes.

- In this state, key input and clicks do not reach the terminal or any other part of the window, and `tasty` commands are rejected. **Continue** or × on the notice only closes the notice.
- Quit Tasty with the window's close button and start it again. In this state it quits right away without asking again.
- The cause is written at the bottom of the notice and also in `~/.tasty/debug.log`. If the same notice comes back after a restart, check the free space and permissions of the disk that holds the store, and attach the log when you report the problem.

## Tasty exits under heavy load on Linux

**Symptom** — while a memory-intensive command such as a build or test is running, the Tasty window and all its tabs disappear at once. All running commands end, and Tasty shows no error message. This can happen even before memory runs out. In one confirmed case, 48GiB of the system's 60GiB of RAM was still available.

**Cause** — in this case, `systemd-oomd`, which the distribution enables by default, terminated Tasty. The service monitors memory pressure (PSI), the proportion of time processes spend stalled waiting for memory, rather than the amount of memory available. When memory pressure stays above the threshold for a set time, the service terminates entire process groups (cgroups) under the monitored target, starting with those with the most memory reclaim activity. Commands started in Tasty belong to the same group as Tasty and terminate with it. We observed this during tasks that write many large files, such as compiling or linking.

- Ubuntu 26.04 monitors all processes belonging to the logged-in user (`user@<UID>.service`) with a memory pressure threshold of 50% for 20 seconds.
- Fedora 45 monitors user slices such as `app.slice` with a memory pressure threshold of 80% for 20 seconds.
- On one Ubuntu 24.04 server installation, `systemd-oomd` was inactive.

Defaults vary by distribution and release. We have not checked other distributions or releases. Use the commands below to check the settings on your machine.

### Check whether systemd-oomd terminated Tasty

Check the log immediately after Tasty exits.

```sh
journalctl -b | grep -i "systemd-oomd"
```

A `Killed` line like the one below indicates that `systemd-oomd` terminated Tasty if its timestamp matches the time Tasty exited and its path points to the scope containing Tasty. The command searches the entire log for the current boot, so earlier lines and lines for other scopes are not evidence for this exit. The numbers are examples, and `<scope>` stands for the scope containing Tasty.

```text
Killed /user.slice/.../<scope> due to memory pressure for ... being 76.37% > 50.00% for > 20s with reclaim activity
```

If your account lacks permission to read the system log, this line stays hidden even when it is in the log. If you do not see a matching `Killed` line, even if other lines appear, add `sudo` before `journalctl` in the same command and check again with administrator privileges.

Use these commands to check the current monitoring targets and memory pressure thresholds and see whether the `systemd-oomd` service is running.

```sh
oomctl
systemctl is-active systemd-oomd
```

Under `Memory Pressure Monitored CGroups` in the `oomctl` output, `Path` gives the path of each monitored target and `Memory Pressure Limit` gives its memory pressure threshold. `systemctl is-active systemd-oomd` shows whether the service is running.

### Remove a target from memory pressure monitoring

Changing a monitoring target requires administrator privileges. This changes system settings.

systemd reads `.conf` files for the same target in filename order across all directories. If multiple files specify the same setting, the value in the last file read takes effect. Your distribution already includes a file that enables monitoring, so choose a name for the new file that sorts after it. If `oomctl` still shows the corresponding `Path` after you apply the settings, rename the new file so it sorts later and rerun the `daemon-reload` command you used to apply the settings.

**Ubuntu** — if the service monitors the logged-in user's entire service, create a file with a name ending in `.conf` under `/etc/systemd/system/user@.service.d/` and add the following contents.

```text
[Service]
ManagedOOMMemoryPressure=auto
```

Apply the settings with this command.

```sh
sudo systemctl daemon-reload
```

**Fedora** — if the service monitors user slices, create a file with a name ending in `.conf` under `/etc/systemd/user/slice.d/` and add the following contents.

```text
[Slice]
ManagedOOMMemoryPressure=auto
```

Apply the user settings with this command.

```sh
systemctl --user daemon-reload
```

In both cases, the settings took effect without restarting Tasty or the login session. Run `oomctl` and check that the corresponding `Path` has disappeared from the monitored targets.

To undo the change, delete the file you created and rerun the `daemon-reload` command you used to apply the settings.

If memory runs out after you remove the target from monitoring, the kernel's OOM killer selects a process to terminate, usually the one using the most memory. In the case we observed, only the memory-intensive command failed, and Tasty kept running. Depending on system settings, a different process may be selected or several processes may be terminated together. The system may slow down while memory is tight because monitoring no longer ends jobs early.

On a shared machine or one where desktop responsiveness matters, you can raise the threshold with `ManagedOOMMemoryPressureLimit=` instead of turning off monitoring.

With monitoring enabled, reducing the number of parallel build jobs reduces the amount of memory used at once. When we built tests for the same Rust project on a 16-core machine, `CARGO_BUILD_JOBS=4` reduced peak memory use from about 28–32GiB to 12–17GiB.

## My settings or window layout look like they were reset

If your layout does not return, first check **Restore layout on startup** and the notifications. If Tasty says it could not open the store, check the location and cause shown in the notice. A temporary layout started while the original store is unreadable is not retained for the next launch. This restriction does not apply to project files you edit in the terminal.

- **The settings went back to their defaults** — if `~/.tasty/config.toml` cannot be parsed as TOML, Tasty starts from the defaults. Your original file is not deleted. It is left where it is, and moved next to it as `config.toml.bak` the moment settings are saved over it. Fix that file and rename it back to `config.toml` and your settings come back as they were. Which line failed is written to `~/.tasty/debug.log`.
- **A notice says the saved workspace could not be recovered** — Accumulated journal size alone does not block terminal startup. If restore cannot continue, Tasty preserves the original and opens an empty workspace for this run. Terminal input and new tabs remain available, but this temporary layout is not kept for the next run. Check free disk space and data folder permissions, then restart. Actual disk write failures are reported as failures; the notification gives the cause.
- **A saved window layout was not restored** — first check that **Restore layout on startup** under **Settings** > **General** is turned on. The Workspace · Pane · Tab arrangement is stored in `~/.tasty/structure/journal.db`. Files such as `01.json` under `~/.tasty/layouts/`, written by earlier versions, are read only once, when they are first carried over into the new store; after that, editing or deleting them does not change the restored layout. If Tasty cannot open the store, it starts with a new default workspace and shows an error notification together with a **Couldn't restore your last session** notice in the notice column at the top right of the window. Notices stack one card at a time and appear over HTML and Markdown views without hiding them. The notice leaves keyboard focus where it is when it appears. The notice gives the cause and the location of the store, the notification holds the full error, and the same text is written to `~/.tasty/debug.log`. The store file is not changed, moved or deleted. This run's layout records (workspaces, tabs and what Tasty needs to restore them) are lost when Tasty quits (files changed in your terminals are not affected), and the next start reads the store again; once read permission is back, your original layout is restored. Close the notice with **Continue** or ×. It receives keystrokes only while a control inside the card has focus. You can also press `Esc` to close it while a control has focus. Include the log when you report the problem. <!-- TODO verify: whether there is a user procedure to recover the layout from a damaged journal.db -->
- **"An old layout file could not be imported"** — a file written by an earlier version, such as `~/.tasty/layouts/01.json`, could not be read as a layout. That window starts with a new default workspace and the file is kept. If Tasty has no permission to read the file, an error notification and a notice in the top-right corner of the window appear. Once the window has started with a new layout, the file is not imported again even if you fix it.
- **"Some terminal contents were not restored"** — while importing a file from an earlier version, the saved contents file of some terminals was missing or unreadable. The layout is restored, and only those terminals start without their earlier output.
- **"Selected tabs could not be restored"** — the workspace and tab arrangement was restored, but the record of the last selected workspace and tabs could not be read. Tasty starts with the first workspace and tab selected. The unreadable record is kept at the location named in the notification (usually `~/.tasty/structure/damaged/`) and is never deleted automatically.
- **"Part of the saved layout could not be restored"** — Tasty could not read the saved records of one window. Only that window is not restored and starts with a new layout; other windows are restored as usual. The unreadable records are kept, not deleted. The notification gives the layout number and the cause.
- **"Restored from an earlier save point"** — the latest save point could not be read, so Tasty rebuilt the layout from an earlier save point and the records after it. Every later record is applied again, so the layout is unchanged.
- **A tab opened as an empty terminal with "A tab could not be restored"** — Tasty could not read what was saved for that tab (working folder, earlier output, restore command). Other tabs and workspaces are restored as usual, and that tab starts fresh with your current shell settings. The unreadable original stays in the store; it is not deleted. The notification names the workspace and tab and gives the cause.
- **"Layout is no longer being saved"** — a surface capture request collecting the current layout and terminal contents exceeded the 64 MiB limit. The limit applies to one request saving all surfaces in the same running engine; it is not a disk space limit for the entire store or an individual workspace. Tasty skips the whole request rather than saving part of it. The last saved state is kept, but later changes will not be restored at the next start. Clear the scrollback of terminals with a lot of output. Tasty tries again when the layout changes or the history gets smaller, and resumes saving once the request fits within the limit. For the same cause, the notification appears only once until a save succeeds again.
- **"Saving keeps failing"** — saving the layout or the selected tabs failed 3 times in a row without a success. One or two passing failures are retried at the next save and are not reported. Tasty keeps retrying, but until a save succeeds, changes since the last save will not be restored at the next start. Fix the cause shown in the notification (low disk space, permissions and so on) and the next save returns to normal. The full cause is also written to `~/.tasty/debug.log`.
- **A notification said saving is blocked until you move or delete the `.bak` files** — Tasty tried to move your original settings file (`config.toml`) aside but all nine slots (`.bak` through `.bak.9`) are already taken, so there is nowhere to put it. It stops saving rather than delete your file, and it stays that way for the whole session. Move or delete the backups you no longer need, then start Tasty again.
- **A notification said the settings file could not be read** — the file is there but Tasty could **not read** it (a permission problem or a disk error). In that case Tasty leaves the file alone and does not save over it, so the defaults on screen never replace your real settings. Fix the permissions or move the file aside, then start Tasty again.

  ```sh
  ls -l ~/.tasty/config.toml
  ```

## Running Tasty again

- **Launching from the app menu or a launcher brings back an existing window or opens a new one** — If reopening the released GUI build with the same data folder (`~/.tasty/` or the folder set with `TASTY_HOME`) starts a second process, it tries to forward the request to the running GUI instance. On Linux and Windows, if the request gets through and only dialogs remain, Tasty opens a new window.

  On Linux with X11 or XWayland, Tasty shows all hidden or minimized windows again if you relaunch with the same data folder, the launcher passes window activation information, and there is an existing main window (such as a Tasty window with a terminal). Tasty requests activation of the last focused window. It requests activation of the first main window if no focus was recorded or that window has closed. A new window opens if there is no activation information or no existing main window. The window manager or compositor decides whether a window comes to the front.

  On native Wayland, if the launcher passes Wayland activation information and there is an existing main window, Tasty asks the compositor to activate the target window. The compositor decides whether to show the window and whether to bring it to the front. A new window opens if there is no activation information or no existing main window, or if the compositor does not support activation requests.

  On Windows, when you relaunch from the Start menu, taskbar, or File Explorer, the new process can give the running app permission to bring windows to the front. If it passes that permission and there is an existing main window, Tasty shows hidden or minimized windows again and asks to bring the last focused window forward (or the first main window if no focus was recorded or that window has closed). The OS can refuse the request and just flash the taskbar icon. A new window opens if permission was not passed or there is no existing main window.

  When you reopen Tasty from Finder or the Dock, for example, macOS sends a reopen request to the running app. Tasty opens one new window only if none are visible. Minimizing Tasty to the background closes its windows and keeps their layouts and terminal state in the running app. If any window states were kept, Tasty restores one in the new window.

- **Running `tasty` in a terminal opens a new window or brings back an existing one** — running the released GUI build without arguments from a terminal, script, or agent outside Tasty behaves differently depending on the OS. Inside a terminal that Tasty opened, it shows the help instead of a new window.

  On Linux, running without window activation information opens one new window and leaves hidden windows as they are.

  On Windows, launching from the terminal in front can bring back an existing window, just as launching from the Start menu can, if the new process passes permission to the running app and a main window already exists. If the process cannot pass permission or there is no existing main window, one new window opens. Hidden windows stay hidden if permission cannot be passed, as may happen when launching from a background terminal or script.

  On macOS, running the executable directly opens one new window. The new window restores one of the window states kept by the running app, if available.

- **A "Tasty is already running." screen appears** — The released GUI build shows this screen and exits if it cannot forward the request to the running Tasty or acquire the data folder lock. This can happen if the running Tasty does not finish starting in time, or if the Linux session bus cannot be reached. If the second process sent the request but could not confirm delivery, it skips the notice if the first instance is still running.

  When a second process of the released GUI build begins trying to forward the request, it records its progress and result in `launch.log` in the same data folder. The default is `~/.tasty/launch.log`. If you set `TASTY_HOME`, look in that folder. The log records any wait before sending the request. If the process acquires the lock, it records that startup will proceed normally.

- **The development GUI build shows a “Data folder already in use” error screen** — if the lock on the same data folder is still held, the screen gives the path to that folder. Closing the error screen ends the process with exit code 1. If Tasty cannot create a window or initialize the GPU, it tries to show the same message through an OS message box or desktop notification.
- **The headless build prints “Data folder already in use” and exits** — it retried the data folder lock for up to two seconds, but another Tasty still holds it. The second launch writes the message to standard error (stderr) and exits with code 1 without forwarding a request. Keep using the running Tasty. See [Completion logs and standard error output](../agents/claude-codex.md#4-receiving-completion-notifications) for the full message and when files are preserved.
- **Starting Tasty right after force-quitting it takes a moment** — On the first lock check at startup, Tasty retries the data folder lock for up to two seconds. Startup continues if it acquires the lock in that time. If the lock is still held and the existing instance is not ready to receive a request, the released GUI build can wait longer. It starts a new instance if it acquires the lock during that wait.
- **You need two separate Tastys** — start one with a different `TASTY_HOME`.

  ```sh
  TASTY_HOME=~/tasty-second tasty
  ```

## Notifications do not arrive · there are too many

- **Notifications do not appear in the OS notification center** — Tasty currently does not send notifications to the OS notification center. Even when the window is in the background, notifications are shown inside the app: the **Notifications** panel, the Surface border, and the sidebar badge. The panel opens with `Ctrl+Shift+I`. If notifications do not appear inside the app either, check that **Notifications enabled** under **Settings** > **General** > **Notifications** is turned on.
- **A notification for every bell (`\a`) is noisy** — turn off **Settings** > **Terminal** > **Show bell notification**. In `config.toml`, that is `bell_notification = false` under `[general]`. Bell hooks still fire.
- **There is no sound** — **Settings** > **General** > **Notifications** > **Sound** is off by default. Even when it is on, consecutive notifications from the same source within the merge interval are combined into one, so the sound plays only once.

The full list of settings is in [Hooks, notifications, and webhooks](../agents/hooks-notifications.md#settings).

## Claude · Codex hooks do not work

**Symptom** — completion notifications from child agents do not arrive. The Surface border · sidebar badge does not light up even after the agent finishes its response. Restoring a Tab or restarting Tasty does not resume the same session. `tasty claude reboot` fails with `claude-session-id meta not set` (with the Korean UI, "claude-session-id 메타데이터 미설정"). The state shown by `tasty claude children` differs from reality.

**Cause** — the hooks are not installed, or an old hook command is still sitting in the settings file after you updated Tasty.

**Fix** — reinstall the hooks. Running it several times does not create duplicates.

```sh
tasty claude install    # ~/.claude/settings.json
tasty codex install     # ~/.codex/config.toml
```

If that still does not help, look at `~/.tasty/hook-failures.log` and `tasty plugin logs com.tasty.claude --follow`. Details are in [Working with Claude and Codex](../agents/claude-codex.md#troubleshooting).

### The parent agent does not receive a child result

Child attention indicators and parent delivery are separate. For a Claude Code parent, re-run install and check the notification mod marker and delivery in a new session. Check Monitor only when the mod is unavailable; do not enable both. See [connection and recovery](../agents/claude-codex.md).

<a id="creating-a-semaphore-or-barrier-fails-with-invalid-char"></a>

### Creating a barrier fails with `invalid char`

Barrier names allow only lowercase English letters, digits, `.`, `_` and `-`. Replace the character at the position shown in the error message. The first character is at position 0.

[Pool and limit](../agents/tasks.md#concurrency-limits-and-signals) names must be 1–64 characters long and may contain only lowercase English letters, digits, `_` and `-`.

## A plugin has stopped

- **An error says a plugin requires a newer Tasty version** — Update Tasty to at least the version shown in the error, or install a release of the plugin compatible with your current version. See [Add plugin](../plugins/index.md#add-plugin) for when the version check applies.
- **`tasty plugin list` shows enabled but not running** — the plugin may be waiting for an automatic retry. If a plugin cannot start or connect when the app launches, Tasty retries after 10 seconds, then after another 20 seconds if it fails again. The same applies if an automatic restart fails after a running plugin stops responding or exits. After three consecutive failures, Tasty turns that plugin off automatically. A separate rule also stops a plugin if the process itself fails to launch three times within 10 seconds.

  A successful connection resets the consecutive failure count. Turning a plugin off or on yourself clears its retry history, and disabled or removed plugins are not retried. The reason for an automatic disable appears in a notification, and the plugin appears as **Runtime error** under **Plugins › Attention**. Notifications for failures during app startup are left after the first workspace is created. Check notifications and **Attention**, review the cause with `tasty plugin logs <id>`, then turn the plugin on again with `tasty plugin enable <id>`.
- **A plugin does not start when I turn it on myself** — if `tasty plugin enable <id>` or the switch in **Plugins** fails to turn a plugin on, the error is shown immediately without an automatic retry. By default, `enable` waits for the connection result. If you used `--no-wait` to return immediately, check the result with `tasty plugin show <id>`.

  A plugin enabled with `--no-wait` or at an agent’s request shows as running even before it connects. Requests sent in the meantime are delivered once it connects. If it does not connect within 10 seconds, that counts as a failed run and it is no longer running.
- **A bundled plugin is broken** — copy it again from the bundle with `tasty plugin upgrade-builtins --force`. Plugin data (bookmarks · profiles and so on) is kept.
- **macOS: built-in plugins do not run** — the Gatekeeper quarantine flag left on the app may have been carried over to the plugin copies and blocked them. Tasty does not remove this flag by itself. Check the cause with `tasty plugin logs <id>`; to remove it yourself, run `xattr -dr com.apple.quarantine /Applications/Tasty.app ~/.tasty/plugins` in a terminal and restart Tasty.

<a id="files-to-check-first"></a>

## Log and settings file locations

The default folder is `~/.tasty/` (on Windows, `%USERPROFILE%\.tasty\`). If you set `TASTY_HOME`, the files are in that folder instead.

| File | Contents |
|---|---|
| `config.toml` | Settings. Values saved from the settings window end up here |
| `tasty.port` | The IPC port number of the running Tasty. Created when Tasty starts |
| `debug.log` | Warnings and above from the running Tasty instance. Copy before restarting |
| `crash-reports/crash-*.log` | Crash reports — version · OS · location · message · backtrace |
| `crash-reports/hang-*.log` | In Tasty with a graphical interface (GUI), a record is written when progress is detected to have stopped for more than roughly 5 seconds. Not every hang produces a record. System load, CPU and scheduling information is collected on Linux. |
| `launch.log` | Progress and results of a second released GUI process trying to forward a request, including waits before sending and the transition to normal startup if the process acquires the lock. |
| `hook-failures.log` | Records of Claude / Codex hooks that failed to reach Tasty |
| `plugins-logs/<plugin id>.log` | Per-plugin logs. Copy before restarting the plugin. Also viewable with `tasty plugin logs <id>` |
| `state.db` | Data the app manages on its own, such as recent files |

See [Crash and hang reports and logs](error-reports.md) for when to copy logs, how to collect more detailed output, and how to keep `tasty.pdb` with Tasty on Windows.

## Reporting a problem

Include reproduction steps, Tasty version, OS and architecture, and relevant error messages in a [GitHub issue](https://github.com/tasty-terminal/tasty/issues). Follow [Crash and hang reports and logs](error-reports.md) to choose attachments and redact tokens and personal information.
