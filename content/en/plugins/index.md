<!-- source-hash: 33d962dabf91 -->
# Plugins

Plugins provide Markdown, image, and HTML viewers, along with Claude Code and Codex integrations. Manage bundled plugins or install new ones.

## What a plugin is

Features such as the Markdown viewer, the image viewer and the Claude Code integration are provided by **plugins**. A plugin runs as a separate process and declares what it adds (Surface kinds · tool menu items · `tasty` subcommands · settings pages · file handlers).

- Plugins are installed in `~/.tasty/plugins/<id>/`, with logs in `~/.tasty/plugins-logs/<id>.log`.
- After initial setup, Tasty checks for updates and new bundled plugins at startup. Choose **Not now** to keep your current plugins until the next check. Choose **Update** and approve the request in your operating system. Running plugins that change version will restart. Removing a plugin also requires approval. Turning one off or back on requires no new approval.
- Choose bundled plugins during initial setup. You can skip this step without selecting any.
- If an installation has no approval record or its files have changed, check the source and contents in **Attention**, then choose **Approve current files**. The plugin stays stopped until approved.
- If Tasty cannot read the approval record or you do not trust the current files, choose **Reinstall**. If no bundled copy is available, select a separate folder containing the original files for the same plugin.
- When a plugin is disabled, the Surface kinds · commands · menu items it added disappear with it. This takes effect right away when you disable or remove it while Tasty is running: opening a new Surface of such a kind fails with the reason that the plugin providing it is turned off or has not reconnected yet. Surfaces you already opened stay as they are and pick up again when you enable the plugin, but their scroll position and any unsaved content are lost.

When you open a plugin screen as a tab from Tools, the command palette, or a plugin command shortcut, it opens in the pane containing the Surface targeted at the time of input. In the palette, pressing `Enter` determines the pane and the Surface that supplies the working directory. See [Resuming remote work](../remote/attach.md) for what happens while a mirror is creating a tab or split.

When you enable or disable a plugin, Tasty confirms the save before applying the runtime change. Installation and trust choices also report their result after saving. A failed or unconfirmed save is not reported as success. An enable saved during shutdown takes effect on the next launch; shutdown does not start a new plugin process. A change whose result remains unconfirmed at the shutdown deadline is not reported as successful or automatically replayed.

## Bundled plugins

| Plugin | id | What it does | Where you use it |
|---------|-----|---------|---------|
| **Markdown Viewer** | `com.tasty.markdown` | A Markdown Surface that renders `.md` files. Re-reads the file automatically when it changes | Right-click the tab strip > **New Markdown...**, open a `.md` in the explorer, `tasty markdown reload` · `recent` |
| **Image** | `com.tasty.image` | An image viewer and simple paint tool. Steps to the next · previous image in the same folder and saves as PNG | **New Image**, opening an image file, `tasty surface open-file --kind image` · `tasty surface list-files --kind image` · `tasty image save` · `export` · `next` · `prev` · `paste` |
| **HTML Viewer** | `com.tasty.html` | A Surface that shows HTML and SVG files and URLs in an embedded webview | **New HTML...**, opening an `.html` or `.svg`, `tasty html open` |
| **Clipboard Viewer** | `com.tasty.clipboard-viewer` | A popup that shows what is currently on the clipboard, classified as text · file · image · HTML. Keeps no history | **Tools** > **Clipboard Viewer**, `Ctrl+Shift+H` |
| **Git Viewer** | `com.tasty.git-viewer` | A read-only popup showing the status · log · diff of the repository in the current directory. With several worktrees, pick one on the left | **Tools** > **Git**, keybinding assigned by you |
| **Claude Code** | `com.tasty.claude` | Multi-agent commands that launch Claude Code inside Tasty, spawn child instances, send them messages and get notified on completion | `tasty claude launch` · `spawn` · `tell` … — [Working with Claude and Codex](../agents/claude-codex.md) |
| **Codex** | `com.tasty.codex` | Does the same as above for the Codex CLI | `tasty codex launch` · `spawn` · `tell` … — same page |

Plugin popups such as Clipboard Viewer and Git appear only in the window where you open them from the **Tools** menu, the command palette, or a keyboard shortcut. If you try to reopen a popup from another window, it stays in the window where it first opened. Closing that window closes the popup immediately. When Tasty hides the last window or minimizes it to the background, the popup stays open. See [**Close behavior**](../customize/settings.md#general) for details. When a plugin opens a popup in response to an event on a Surface, the popup appears in the window containing that Surface. Events unrelated to a Surface cannot open these popups. Plugin popups also collapse on narrow Surfaces as described in [Popups](../using/panes-tabs-splits.md#popups).

How to use each Surface kind is in [Managing and viewing files](../using/files.md). There are also demo · experimental plugins that ship only in development builds; they are not included in the distribution.

To use the pi coding agent, install the `com.tasty.pi` plugin separately. Run `tasty pi --help` to see how to start a child session and check its status.

### Settings added by plugins

In the **Settings** window, plugin pages appear in two places.

- **Appearance** > **Markdown** — Font settings applied only to Markdown Surfaces · **Allow remote content** (off by default — blocks external http/https resources the document loads).
- **Appearance** > **HTML** — **Default zoom** (%) · **Color scheme** (follow theme / light / dark) · **Allow remote content** (off by default — blocks external http/https resources) · **Sandbox scripts** (on by default).
- **Plugins** > **Claude Code** — **Child count warning threshold** · **Seconds without child output before notifying the parent** (`no_output_notice_secs`, default 600 seconds, range 60–86400 seconds). See [section 4 of Working with Claude and Codex](../agents/claude-codex.md#4-receiving-completion-notifications) for details.
- **Plugins** > **Codex** — **Spawn child warning threshold** · **Default approval policy** · **Default sandbox mode**.

A plugin that adds a Surface drawn as a web page, even one you installed yourself, applies the zoom, color scheme, allow remote content, and sandbox scripts values from its own settings page to that Surface, the same way HTML does. Values you have not changed follow the defaults the plugin sets, and on a Surface that supports the zoom shortcuts, the shortcuts change that plugin's zoom value.

The **Configure** button in the plugin window goes to these pages too.

In the light theme, the trusted verdict uses dark green text and a shield. It describes the signature verdict; it does not certify code review or runtime safety.

## The plugin window

Press the **Plugins** button at the very bottom of the sidebar. It has three tabs.

### Installed

The **Installed** tab. Pick one from the list on the left and the details appear on the right. **Filter installed…** above the list filters by name.

- The line under the name at the top of the details shows the authors and the plugin id. If the plugin has a homepage, it appears at the end of the same line. An `http://` or `https://` address is an underlined link that opens in your browser (if the browser can't be started, a notice says it couldn't be opened); any other value is shown as plain text.
- Rows in the list are marked **Disabled** or **Running**. If a plugin is enabled but fails to run, a red marker appears with the notice **Failed to connect. Check the plugin's configuration in Settings.**
- **Commands** — Keybinding commands added by the plugin, one command and its shortcut per line. On macOS the shortcut shows the keys you actually press, in the order Ctrl · Option · Shift · Command, and Option, Shift and Command follow the modifier display style (word or symbol) under **Settings** > **General**. Change the keys under **Settings** > **Keybindings** > **Plugins**.
- **Install path** · **Log** — The last section of the details. A long path wraps so it is shown in full, and you can drag to select and copy it. **Open folder** on the right of the heading row opens the install folder in your file manager. If the file manager can't be started, the plugin window shows a notice that the folder couldn't be opened.
- The bar under the details stays visible while you scroll the details.
  - The switch on the left — The label next to it shows **Enabled** / **Disabled**. Clicking the label also toggles it. Turning it off cleans up the process; turning it on starts it again.
  - **Configure** — Goes to the plugin's page in the settings window.
  - **Uninstall** — The bar turns into a confirmation in place, with **Cancel** and **Uninstall** buttons. Press **Uninstall** to request approval from your operating system. Once you approve and removal succeeds, Tasty deletes the installation folder and approval record. The plugin's settings stay until you delete them. For a **built-in** plugin, the note says it won't be installed again on the next launch. When the confirmation appears, keyboard focus is on **Cancel**, so Enter cancels right away; Esc also cancels, even after you switch to another tab. Selecting another plugin cancels the confirmation and brings back the normal bar.

### Attention

The **Attention** tab. Plugins whose registration was rejected or that failed to run are collected here with the reason. Except for **Not an official plugin** entries below, the details follow the installed-plugin layout: the top shows the name, authors and id, plus the homepage link when it is an `http://` or `https://` address, with the description below. For a plugin whose signature is invalid, the manifest can't be trusted, so its description and homepage are not shown; **Description hidden — the signature is invalid.** appears in place of the description.

| Shown | Meaning | What to do |
|------|----|------|
| **Signature not trusted** | Signed with a key not in the trust list | The details show an **Unverified plugin** warning. Confirm the source, then copy the fingerprint with the **Copy fingerprint** button in the Signature section and compare. If you trust it, press **Register anyway** |
| **Signature invalid** | No signature, or verification failed. The detail shows the cause (such as a missing signature file) on one line | If the signature is absent, check the source before choosing **Register anyway**. If a signature or package proof fails verification, Tasty blocks installation and registration. Ask the publisher for a corrected package. |
| **Runtime error** | Failed to start or run, or turned off automatically after consecutive failures | Check the **Log** |
| **Not an official plugin** | Registration was rejected because its id uses the `com.tasty.` prefix, which is reserved for official Tasty plugins, and this is not one of them. You can only remove it. | Select the folder in **Plugins › Attention** and press **Remove** |

If a plugin cannot start or connect during app startup or an automatic restart, Tasty retries after 10 seconds, then after another 20 seconds if it fails again, and turns the plugin off after three consecutive failures. Turning a plugin on yourself shows an error immediately on failure without an automatic retry. Time when Tasty itself is stalled does not count toward deciding that a plugin is unresponsive, so a Tasty stall and recovery alone do not trigger a plugin restart.

A **Not an official plugin** entry is a folder directly under the plugins folder (`~/.tasty/plugins/`) whose manifest can be read and whose id starts with `com.tasty.` but is absent from the official list. Folders whose manifests cannot be read do not appear as these entries. They are not registered, do not run, and do not appear in `tasty plugin list`; Tasty does not delete them automatically. The folder name can differ from the id. Several folders with the same id appear as separate rows that you can select individually. Each row counts toward both the tab badge and the sidebar badge.

The details for these entries show only the folder name and id, hiding the manifest's display name, authors, description, homepage, and version, because an unofficial manifest could present itself as Tasty. **Description hidden — it is not an official plugin.** appears in place of the description. The **Folder** section shows the path, and the bottom bar reads **Not registered**. **Remove** is the only action; **Register anyway**, **Configure**, and **Open folder** are not available.

- In **Plugins › Attention**, select the row for the folder you want to delete and press **Remove**. Selecting a row alone does not move keyboard focus to the Remove button. The bottom bar turns into a confirmation in place, titled **Remove {folder name}?**, with the note **Its folder is deleted from your plugins folder.** Focus is on **Cancel**, so Enter cancels. Esc, **Cancel**, or selecting another row also cancels the confirmation.
- Press **Remove** in the confirmation to delete only the selected folder; other folders with the same id remain. While **Removing…** is shown, both buttons are disabled, and Esc and row clicks are ignored. Tasty checks again just before deletion. If the manifest's id has changed to an allowed id or the manifest can no longer be read, removal fails without deleting the folder.
- On success, the row disappears, both badge counts decrease, and a **Removed '{folder}'.** toast appears. A folder already deleted outside Tasty also counts as success. On failure, a **Remove failed: {reason}** toast appears, the bar returns to normal, and the row remains so you can retry. The reason is the original file-operation error and can appear in English even with the Korean interface.
- A linked folder fails removal without changing the target or the link. Delete the link yourself to clear that row. If deletion fails partway through and the manifest has already been deleted, you can retry while the row remains. After the next scan, leftover files may remain without a row; delete the remaining folder yourself in that case.

When one of these folders is newly found, one warning per folder is left in the notification list. The body explains that the `com.tasty.` prefix is reserved for official Tasty plugins and directs you to remove it from **Plugins › Attention**. If the same folder remains, the warning is left again when you restart Tasty.

### Add plugin

The **Add plugin** tab.

Plugin ids starting with `com.tasty.` are reserved for official Tasty plugins. A `com.tasty.*` id absent from Tasty’s official list is rejected in every build before signature verification and cannot be installed with **Add anyway** or `--allow-unverified`. This check examines only the id; ids on the official list still undergo signature verification. A folder with a `com.tasty.*` id absent from the official list is not registered even if placed directly under the plugins folder; if its manifest can be read, it appears in **Attention**, where you can remove it.

A plugin can specify the minimum Tasty version with the optional `min_tasty_version` manifest key. The value is a string with three numbers separated by dots, such as `"0.14.1"`. An invalid value, including one with a prerelease or build suffix, produces a manifest error.

If a plugin requires a newer version of Tasty, the **Add plugin** tab shows the required and current versions and blocks the addition. `tasty plugin install` and `tasty plugin doctor` also report a version error. `tasty plugin upgrade-builtins` applies the same rule to bundled items it would copy or replace. Update Tasty to at least the required version or choose a compatible release of the same plugin. **Add anyway** and `--allow-unverified` apply only to signature verification.

1. In the **Plugin folder** field, enter a folder containing `tasty-plugin.toml`, or pick one with **Find folder…**. The Tasty folder picker confirms the selected subfolder, or the current folder when no row is selected. Double-click enters a folder; Enter confirms it. Cancelling keeps the field unchanged.
2. Choosing a folder validates it immediately. If you typed a path, press **Verify**. The manifest card appears right under the field: name · version · id · authors · description · surface kinds · source path, plus the homepage when the plugin has one. An `http://` or `https://` address is an underlined link that opens in your browser (if the browser can't be started, a notice says it couldn't be opened); any other value is shown as plain text. With several authors, the first one is followed by `+N`; hover to see them all. Editing the path clears the card, so press **Verify** again. If the folder has no `tasty-plugin.toml` or the file can't be parsed, a **Can't read tasty-plugin.toml** box takes the card's place with the reader's error on the line below. If the file reads but breaks a manifest rule (for example, the listed binary is not in the folder), a **tasty-plugin.toml is not valid** box appears in the same place with what is wrong on the line below. A `com.tasty.*` id absent from the official list is also rejected with this box. The line below shows the original English reason, `plugin id '<id>' uses the reserved com.tasty. prefix but is not an official Tasty plugin`, and no preview or add button appears. Fix the path and press **Verify** again.
3. The box under the card tells you how the signature was judged: **Signed by a trusted publisher** or **Unverified plugin**. For an unverified plugin the box gives the cause (a key not in the trust list, a missing public key file, no signature) and warns that the plugin runs with your account's access. When the judgment involves a key, the box shows the fingerprint, which you can copy with its button. A long fingerprint shows only its first and last 8 bytes with `…` in between; hovering or copying gives the full value.
4. Press **Add plugin**. For an unverified plugin the button reads **Add anyway** (**Trust key & add anyway** for a key not in the trust list), and **Cancel** has focus at first, so Enter or Esc goes back without installing. Press it only if you trust where the plugin came from. The choice is remembered until the manifest changes or the plugin is removed; once installed, the plugin has no other restriction beyond its mark in the list. While adding, the button reads **Adding…**.
5. If the plugin is already installed, the button stays disabled and **Already installed** is shown on its left.

<a id="permissions"></a>

## Features plugins can use

Plugins can use Tasty features available to plugins without separate approval and call commands provided by other plugins. Local-only and debug features are unavailable to plugins.

Plugins run with your account’s access and are not isolated from your files, network or other programs. Check the source and description of a plugin before installing it.

When building a plugin, declare the events it subscribes to in `event_subscribe` and the events it publishes in `event_publish` in `tasty-plugin.toml`. These are contract declarations for the events the plugin exchanges, rather than permission requests. Tasty rejects subscriptions and publications of undeclared events and writes the cause and how to fix the declaration to the host log.

## The `tasty plugin` command

Use it from a terminal while Tasty is running. The output is JSON.

A `com.tasty.*` id absent from the official list cannot be installed even with `--allow-unverified`. This rejection happens before signature verification and leaves nothing behind in the plugins folder or the trust list.

| Command | What it does |
|------|---------|
| `tasty plugin list` | The id · version · enabled · running state of installed plugins, whether one was turned off automatically, and its last start failure |
| `tasty plugin show <id>` | The full manifest · commands · running state |
| `tasty plugin install <folder> [--allow-unverified]` | Installs from a folder containing `tasty-plugin.toml`. An unverified plugin is installed only with `--allow-unverified` |
| `tasty plugin remove <id>` | Removes an installed plugin. For a **Not an official plugin** folder, fails with an error directing you to **Attention** without deleting the folder |
| `tasty plugin enable <id> [--no-wait]` · `disable <id>` | Enables · disables it. `enable` waits until the plugin connects (up to 15 seconds) and fails with the cause if it does not start. If it is still starting after 3 seconds, it shows a progress line once |
| `tasty plugin logs <id> [--follow]` | Prints the log. `--follow` keeps showing new lines (stop with `Ctrl+C`) |
| `tasty plugin doctor <id>` | Diagnoses the manifest — whether it has rules this version of Tasty does not understand |
| `tasty plugin upgrade-builtins [--force] [--restore-removed <id>] [--restore-removed-all] [--restart-running]` | Realigns the bundled plugins with the bundled version. `--restore-removed` brings back a bundled plugin you removed (can be repeated), and `--restore-removed-all` brings back every bundled plugin you removed. `--restart-running` restarts plugins whose binary was replaced (that plugin's Surfaces close briefly) |
| `tasty plugin extension list` | Extensions that plugins add to other plugins, and their state |
| `tasty plugin grant-agent-permission --agent <id> --permission <permission> [--ttl <secs>]` · `revoke-agent-permission` | Grants a temporary permission to a running agent session, or revokes it. Without `--ttl` it lasts until revoked |
| `tasty plugin list-agent-permissions [--agent <id>]` | Base and temporary permissions of agent sessions |
| `tasty plugin request-permission --agent <id> --permission <permission> [--reason <reason>]` | Shows the approval popup that asks whether to give an agent a permission, ahead of time. When an agent runs it, the agent can only name itself, and only the user can approve or deny this popup |
| `tasty plugin audit-query` · `audit-summary` · `audit-follow` · `audit-clear` | Queries · summarizes · follows live · deletes the allow/deny records of requests Tasty received (CLI, plugins, agents) |

For a plugin that passes the id check, `install` checks the signature before copying the folder. For an unverified plugin it warns about the cause and the risk, installs nothing, and shows the `tasty plugin install --allow-unverified <folder>` command to use if you trust the source. When the signature check refuses the install, it tells you the actual reason (no signature, a key you have not trusted, a public key file that is missing or does not match, and so on) and leaves nothing behind in the plugins folder or the trust list. Fix the problem and run the same command again to install. If the plugin is registered but then fails to start, the installed folder stays; check `tasty plugin logs <id>` for the cause.

When a plugin does not start, a warning is left in the notification list. Failures of the same plugin are grouped into one warning only when they occur within 10 seconds of each other. A successful connection or turning the plugin on yourself ends the group. Failures on retries after 10 or 20 seconds can therefore leave separate warnings. If three consecutive startup failures turn the plugin off automatically, one separate error notification is left, and the plugin is not started until you turn it on again. A separate rule also stops a plugin if the process itself fails to launch three times within 10 seconds. Each time you turn it on yourself, that result gets its own notification. The notification body and `tasty plugin logs <id>` show the cause.

Running `tasty plugin remove <id>` with the id of a **Not an official plugin** folder fails with the following error without deleting the folder. `enable` and `disable` fail with the same guidance.

`plugin '<id>' was not registered because its id uses the reserved com.tasty. prefix; remove its folder from Plugins > Attention`

Several folders can share the same id, so the id alone cannot identify which folder to delete. Select and remove the folder in **Plugins › Attention**.

`enable` and `disable` require an installed plugin ID. An id that is not installed and has no such folder returns an error with `plugin '<id>' not installed` as the reason and leaves settings unchanged. Use `tasty plugin list` to find installed IDs.

`disable` starts shutdown, normally in the background. If the plugin has not exited after a 2-second grace period, Tasty attempts to force-stop it. Those 2 seconds are not a limit on the entire operation; waiting for the OS to finish the process can take longer. An `enable` during shutdown waits for the previous process to finish before starting a new one. `tasty plugin enable` then waits (up to 15 seconds) for the new plugin to connect and reports the result. Pass `--no-wait` to return right away. In that case, and when an agent requests directly, the reply only says the start was accepted, so check the result with `tasty plugin show <id>`. If startup or connection fails, check the notification and the logs.

While closing a Surface of a stuck plugin takes time, other commands and input are still handled as usual. If you `disable` that plugin while the close is waiting, the close succeeds as soon as the process exits. If you quit Tasty in the meantime, quitting waits for that close to finish (up to 5 seconds).

```sh
tasty plugin list
tasty plugin show com.tasty.git-viewer
tasty plugin disable com.tasty.clipboard-viewer
tasty plugin logs com.tasty.markdown --follow
```

## Troubleshooting

| Symptom | What to check |
|------|-----------|
| Markdown · image · HTML files do not open inside the terminal | Whether that plugin is **Enabled** in the plugin window. When it is off, the Surface kind itself does not exist |
| **Clipboard Viewer** · **Git** are missing from the Tools menu | The two plugins are disabled or have landed in **Attention** |
| A plugin's status is red | The **Log** button or `tasty plugin logs <id>` |
| I want to bring back a bundled plugin I removed | `tasty plugin upgrade-builtins --restore-removed <id>` |
| A **Plugin '&lt;id&gt;' was not registered** notification appears, or the **Attention** tab shows a **Not an official plugin** entry | The folder uses the prefix reserved for official plugins but is absent from the official list. It is not registered and does not run. Select the folder in **Plugins › Attention** and press **Remove** |

<a id="what-to-read-next"></a>

## Keep exploring

- [Managing and viewing files](../using/files.md) — How to use the Markdown · image · HTML Surfaces.
- [Working with Claude and Codex](../agents/claude-codex.md) — The Claude Code · Codex plugins.
- [Settings](../customize/settings.md) — Where the plugin settings pages are.
