<!-- source-hash: 487f8dbf593c -->
# Installation

Tasty installation files for Windows, macOS, and Linux are available on GitHub Releases, organized by architecture. macOS support is for Apple Silicon.

Download the installer from the [GitHub releases page](https://github.com/tasty-terminal/tasty/releases). Install scripts and package-manager distribution (apt repositories, Homebrew, winget, and so on) are not currently available.

## Choosing an install file

`{ver}` stands for the version (e.g. `0.10.3`).

**All Linux builds of Tasty require glibc 2.39 or later.** The requirements listed for each file format also apply to ARM64. A `+` after a version means that version or later.

| OS | Architecture | File | Notes |
|----|---------|------|------|
| Linux | x86_64 | `tasty_{ver}-1_amd64.deb` | Ubuntu 24.04+ / Linux Mint 22+ / Debian 13+ |
| Linux | x86_64 | `tasty-{ver}-1.x86_64.rpm` | Fedora 40+ / openSUSE Leap 16.0+ / Tumbleweed |
| Linux | x86_64 | `Tasty-{ver}-x86_64.AppImage` | Single file. Requires glibc 2.39+ |
| Linux | x86_64 | `tasty-{ver}-linux-x64.tar.gz` | Archive for manual installation |
| Linux | aarch64 | `_arm64.deb` / `.aarch64.rpm` / `-aarch64.AppImage` / `-linux-arm64.tar.gz` | ARM64 |
| Linux | x86_64 | `tasty-headless-{ver}-linux-x64.tar.gz` | [Headless build](#headless-build) (runs on a server without a window) |
| Linux | aarch64 | `tasty-headless-{ver}-linux-arm64.tar.gz` | [Headless build](#headless-build) |
| macOS | Apple Silicon | `Tasty-{ver}-macos-arm64.dmg` | Drag-and-drop install. There is no build for Intel Macs |
| macOS | Apple Silicon | `tasty-headless-{ver}-macos-arm64.tar.gz` | [Headless build](#headless-build) |
| Windows | x86_64 | `tasty-{ver}-windows-x64.msi` | Setup wizard (recommended) |
| Windows | x86_64 | `tasty-{ver}-windows-x64.zip` | Portable build — just unzip and run |
| Windows | x86_64 | `tasty-headless-{ver}-windows-x64.zip` | [Headless build](#headless-build) |
| Windows | ARM64 | `tasty-{ver}-windows-arm64.msi` | Setup wizard. Not in releases up to 0.12.2. See [Windows](#windows) |
| Windows | ARM64 | `tasty-{ver}-windows-arm64.zip` | Portable build — just unzip and run |
| Windows | ARM64 | `tasty-headless-{ver}-windows-arm64.zip` | [Headless build](#headless-build) |

You can verify a downloaded file against the `SHA256SUMS-*.txt` for its OS.

The download button on the site's front page links straight to a file only when one matches both the OS and the architecture your browser reports. When the architecture is unknown it opens the releases page instead, so pick the file for your computer's architecture from the table above.

## Linux

The same glibc minimum applies to distributions outside the table. Installing the `.deb` or `.rpm` also requires package repositories that provide the necessary libraries.

RHEL 10 ships with glibc 2.39, which meets the minimum. Its official repositories lack WebKitGTK, so they cannot provide the library needed to install the `.rpm`.

Ubuntu 22.04, Debian 12, RHEL 9, and openSUSE Leap 15.6 ship with older versions of glibc. This can cause a glibc dependency error during package installation or `GLIBC_2.39 not found` at startup. Run `ldd --version` and check the first line for the glibc version. No separate build is provided for older distributions.

```sh
# .deb (Ubuntu 24.04+ / Linux Mint 22+ / Debian 13+)
sudo apt install ./tasty_{ver}-1_amd64.deb

# .rpm (Fedora 40+)
sudo dnf install ./tasty-{ver}-1.x86_64.rpm

# .rpm (openSUSE Leap 16.0+ / Tumbleweed)
sudo zypper install ./tasty-{ver}-1.x86_64.rpm

# .AppImage — run without installing
chmod +x Tasty-{ver}-x86_64.AppImage && ./Tasty-{ver}-x86_64.AppImage
# If FUSE is not available
./Tasty-{ver}-x86_64.AppImage --appimage-extract-and-run

# .tar.gz — extract and run directly
tar -xzf tasty-{ver}-linux-x64.tar.gz && ./tasty-linux-x64/tasty
```

- `.deb` / `.rpm` put the `tasty` command on PATH and add an icon to the app menu. The package manager installs the required libraries.
- GPU acceleration (Vulkan) is used when `libvulkan1` / `vulkan-loader` is present. Without it, Tasty still installs and runs, using OpenGL, or software rendering if that fails too.
- `zenity` is a recommended package. Tasty uses it to show a notice when a new launch cannot be handed to the Tasty that is already running. Without it, a desktop notification is shown instead.
- `.AppImage` bundles some of the libraries Tasty uses and relies on the system's glibc. You register it in the app menu yourself (use `appimaged`, or put a `.desktop` file in `~/.local/share/applications/`).
- `.tar.gz` requires you to set up PATH and the menu entry yourself. If a required system library is missing, `tasty` tells you what is missing and exits.
- The licence notices (Tasty's MIT text, the licence texts of the bundled font and markdown rendering engines, and the third-party notice document) travel inside the artifacts. `.deb` keeps them in `/usr/share/doc/tasty/`, `.rpm` and `.AppImage` in `usr/share/licenses/tasty/`, and `.tar.gz` at the top of the extracted directory.
- The HTML and Markdown viewers need WebKitGTK 2.40 or later. On Ubuntu 24.04, the `libwebkit2gtk-4.1-0` package provides this library.

## macOS

1. Open the `.dmg` and drag `Tasty.app` into the `Applications` folder.
2. If an "unidentified developer" warning appears on first launch, allow it in **System Settings > Privacy & Security**.

To clear the warning directly from the terminal:

```sh
xattr -dr com.apple.quarantine /Applications/Tasty.app
```

After the first launch, macOS may show permission prompts for the Downloads, Documents, and Desktop folders, followed by Screen Recording. Which prompts appear depends on prior permission choices and macOS policy. Why they appear and how to answer them is in [Troubleshooting](../help/troubleshooting.md#macos-permission-prompts).

## Windows

On a Windows ARM device, download the files with `windows-arm64` in the name. ARM64 files ship in releases newer than 0.12.2.

Windows ARM is supported.

- **`.msi` (recommended)** — Double-click and follow the setup wizard. A Start menu shortcut and an "Apps & features" uninstall entry are registered.
- **`.zip`** — Extract to any folder and run `tasty.exe`.

```powershell
Expand-Archive tasty-{ver}-windows-x64.zip -DestinationPath tasty
.\tasty\tasty.exe
```

On first launch a "Windows protected your PC" warning appears (the binary is not code-signed). Click **More info → Run anyway**.

On Windows, Tasty runs only **Git Bash** (`bash.exe` from Git for Windows) as its shell. Install Git for Windows. When the shell setting is empty, Tasty finds and uses Git Bash in the default install locations. If it is installed elsewhere, enter its `bash.exe` path under **Settings** > **Terminal** > **Shell**. If the setting is empty and Git Bash is not found in the default install locations, the saved value is not Git Bash, or there is no file at the saved path, the **Choose a shell** screen appears at start instead of a terminal. Enter the path to Git Bash's `bash.exe` and press **Use this shell** to save the path and start Tasty. This button is enabled only when the check line reports that Git Bash was found. Pressing **Quit** closes Tasty without changing the saved value. If you change the shell setting to a value that is not Git Bash or a path with no file while Tasty is running, new terminals cannot open; the cause appears in the **Terminal** tab of the settings window.

## First launch

- When the window opens, one Workspace and one terminal are ready. The screen layout is explained in [A first look](first-look.md).
- The UI language defaults to English. To switch to Korean, pick Korean under **Settings** > **General** > **Language**, save, and restart Tasty. You can also write it directly into `~/.tasty/config.toml`:

```toml
[general]
language = "ko"
```

Check from the terminal that the install worked. The second command only responds while Tasty is running.

```sh
tasty --version      # e.g. tasty 0.10.3
tasty list info      # version · Workspace count of the running Tasty
```

Shells opened inside Tasty get the `tasty` command on PATH automatically. On macOS, to use it from other terminal apps or scripts as well, add `/Applications/Tasty.app/Contents/MacOS/tasty` to PATH or create a symbolic link. The Windows `.zip` build likewise needs the extracted folder added to PATH.

## GPU requirements

Tasty draws its screen with the GPU (Vulkan / DirectX 12 / Metal). If there is no GPU it tries once more with a software renderer, and if that fails too it exits without opening a window. No error is shown on screen; "No GPU adapter found" is written to the log (`~/.tasty/debug.log`, and the terminal output when launched from a terminal). Installing or updating the GPU driver resolves this in most cases. Every install file without `headless` in its name is a GUI build. To run on a server without a graphical desktop, use the headless build below.

## Headless build

A **headless build**, which runs Tasty on a server without a window, is published on the releases page as an archive for each OS (named `tasty-headless-…`). You just extract it; it is not distributed as an install file such as `.deb`, `.rpm`, `.AppImage`, `.dmg`, or `.msi`. The executable is named `tasty` in both the GUI and headless builds, so extract it into a different folder from the GUI build. The bundled plugins are included in the archive's `plugins/` folder.

```sh
# Linux (for aarch64, replace x64 with arm64)
tar -xzf tasty-headless-{ver}-linux-x64.tar.gz && ./tasty-headless-linux-x64/tasty

# macOS (Apple Silicon)
tar -xzf tasty-headless-{ver}-macos-arm64.tar.gz && ./tasty-headless-macos-arm64/tasty
```

```powershell
# Windows (for ARM64, replace x64 with arm64)
Expand-Archive tasty-headless-{ver}-windows-x64.zip -DestinationPath tasty-headless
.\tasty-headless\tasty.exe
```

On macOS, a file downloaded with a browser may show an "unidentified developer" warning when you run it. In that case, clear the quarantine flag with `xattr -dr com.apple.quarantine tasty-headless-macos-arm64`.

The headless build's `tasty` starts without a window even with no options, and you create and drive its terminals only through the `tasty` CLI. From another computer you can bring its workspaces in with [remote attach](../remote/attach.md). Running a GUI build with `--headless` does not start it without a window; it starts the GUI as usual.

To run two Tasty instances at once, give each its own data folder with `TASTY_HOME`. If a running Tasty still holds the lock on the same data folder, the headless build writes a message to standard error and exits with code 1. See [Running Tasty again](../help/troubleshooting.md#running-tasty-again) for details.

Where no archive is published (for example, an Intel Mac), build it yourself from source on a machine with Rust installed.

```sh
git clone https://github.com/tasty-terminal/tasty.git
cd tasty
cargo build --release --no-default-features
./target/release/tasty
```

## Updating

There is no auto-update and no new-version notification. Download the new version from the releases page and install it again the same way.

- Linux `.deb` / `.rpm`: run the same command with the new file and it installs over the old one.
- macOS: overwrite `Tasty.app` in `Applications` with the new one.
- Windows `.msi`: running the new `.msi` upgrades it. User data (`~/.tasty/`) is left as is.

Settings · sessions · themes all live in `~/.tasty/`, so they survive updates.

### Upgrading to 0.15.0

If you use remote attach, update Tasty on both the local and remote hosts. Version 0.15.0 cannot connect to older versions. If your SSH profile sets `port_file` explicitly, point it to the remote connection record (`tasty.port.record-v2`) instead of the file containing just the port number.

On macOS, the app identifier has changed. You may need to grant Accessibility or Screen Recording permission again.

## Uninstalling

| OS | Remove the program | User data |
|----|--------------|--------------|
| Linux `.deb` | `sudo apt remove tasty` | `~/.tasty/` remains. Delete it yourself |
| Linux `.rpm` | `sudo dnf remove tasty` | Same as above |
| Linux AppImage / tar.gz | Delete the file · folder | Same as above |
| macOS | Move `Tasty.app` to the Trash | Same as above |
| Windows `.msi` | Uninstall Tasty from **Settings > Apps** | `~/.tasty` is kept by default |
| Windows `.zip` | Delete the extracted folder | `~/.tasty/` remains. Delete it yourself |
| Headless archive (any OS) | Delete the extracted folder | `~/.tasty/` remains. Delete it yourself |

To delete user data as well, choose **Modify** → **Remove** for Tasty in the Windows Settings app list, or run the `.msi` again and choose **Remove**. Select **Permanently delete settings, history, saved logins and profiles in .tasty** on the removal screen. After a successful uninstall with this box checked, the installer tries to delete `~/.tasty`. If any files could not be deleted and data remains, the installer shows a **Tasty data deletion incomplete** dialog.

Choosing **Uninstall** directly from the app list or removing Tasty with `msiexec /qn` or `msiexec /qb` keeps your data. Upgrades and repairs also keep it.

On Windows, `~` is `%USERPROFILE%` (usually `C:\Users\<name>`).

## Install locations

| OS | Executable | User data |
|----|----------|--------------|
| Linux | `/usr/bin/tasty` (`.deb` / `.rpm`) or wherever you extracted it | `~/.tasty/` |
| macOS | `/Applications/Tasty.app/Contents/MacOS/tasty` | `~/.tasty/` |
| Windows | `C:\Program Files\tasty\bin\tasty.exe` (`.msi`) | `%USERPROFILE%\.tasty\` |

`~/.tasty/` holds the settings (`config.toml`), the IPC port of the running Tasty (`tasty.port`), layouts, themes, and logs. The main files are covered in [Settings](../customize/settings.md) and [Troubleshooting](../help/troubleshooting.md).
