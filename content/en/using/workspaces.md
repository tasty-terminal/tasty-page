<!-- source-hash: 29b337ada737 -->
# Workspaces

Tasty’s workspaces group terminals and layouts by project or task, organized by name and category and switched from the sidebar.

Right-click a workspace or surface and choose **Pop out to display window** to view it in a separate window. On a tab, choose **Pop tab out to display window** or **Pop pane out to display window**. To move a workspace, right-click it in the sidebar and choose **Move workspace**, then right-click the destination and choose **Move workspace here**.

## Creating

| How | What it does |
|------|------|
| The **New Workspace** button at the bottom of the sidebar | Creates a Workspace with a single terminal |
| `Alt+N` (macOS `Cmd+N`) | Same |
| Right-click the **New Workspace** button > **Create workspace from preset...** | Creates one from a saved layout preset ([Saving layouts](panes-tabs-splits.md#saving-layouts--presets)) |
| Right-click an empty area of the sidebar > **Add remote workspace** | Mirrors tasty on another machine ([Working remotely](../remote/attach.md)) |

A new standard local workspace that starts with a terminal can inherit its working directory. This applies when **Settings** > **Terminal** > **Inherit working directory** is on (the default) and you leave the directory unspecified. If Tasty can read the local working directory of the Surface selected when you request the workspace, the new terminal uses that directory. Tasty reads the directory when it creates the workspace. If the selected Surface is in a mirror or has since closed, the new terminal starts in your home directory. A workspace created automatically when opening a local file uses the folder containing the file as its working directory.

To start with a non-terminal Surface or to set the name at creation, use the CLI.

```sh
tasty new workspace --name build --cwd ~/proj
tasty new workspace --type explorer --path ~/proj
tasty new workspace --type markdown --file README.md
```

## Name · subtitle

The default name is a sequence number such as `Workspace 1`. Right-click the sidebar card to change it.

- **Rename** — shortcut `F3`.
- **Change Subtitle** — the small text under the card. Shortcut `F4`.

Renaming a workspace or changing its subtitle while you are viewing another workspace opens an input popup immediately in the center of the current window without switching workspaces. The popup stays visible when you switch to another workspace.

```sh
tasty set workspace --id 3 --name api --subtitle "port 8080"
tasty list workspaces
```

## Switching

- Click a sidebar card.
- `Alt+1` to `Alt+9` (macOS `Cmd+1` and so on). Hold `Alt` and a number keycap appears next to each card showing which number it is.
- `Alt+J` / `Alt+K` — next / previous Workspace. Wraps around at either end.
- The **Jump** button in the notification panel — goes to the Surface or Workspace that sent the notification. The button is disabled if the source has closed.

The modifier and number keys are changed in the **Workspace switch modifier** item under **Settings** > **Keybindings**.

Each Workspace remembers its own focused Pane. Switch away and back and the cursor is where you left it. Switching scrolls the sidebar list automatically so the active card is visible.

## Reordering

- Drag a card.
- Right-click a card > **Move Up** / **Move Down**.
- `tasty move workspace --id 5 --to 0` — names the Workspace by **ID**, so it moves in whichever window owns it even when several are open. `tasty list workspaces` shows the IDs.
- `tasty move workspace --from 2 --to 0` (counting from 0) — a position **inside one window**, so with several windows open it moves in the one you are looking at.

## Marks on a card

| Mark | Meaning |
|------|----|
| Dot left of the name | A program is running inside that Workspace (the count is shown alongside, as in `● 3`) |
| Number badge right of the name | Number of Surfaces that need attention. Yellow means waiting for input, blue means a job finished. Click that Surface and it disappears |
| **Remote** pill | A Workspace mirroring a remote tasty |
| Lavender border around the dot left of the name | Occupied remotely by another user |

When the sidebar is collapsed (**Collapse**, `Ctrl+B`) the cards become square icons and the marks shrink with them. The dot at the top right shows only the most urgent one, without a count — yellow is waiting for input, blue is a finished job, green is running. The **Remote** pill turns into a sky-blue chip at the bottom right. When another user holds the Workspace remotely, the lavender border wraps **the whole square icon** instead of the dot.

## Closing and restoring

- Right-click a card > **Close Workspace**, or `Alt+Shift+W`.
- A remote mirror card also shows **Disconnect Workspace**. On a mirror, **Close Workspace** closes the Workspace on the remote computer, while Disconnect leaves the remote running and closes only your mirror ([Closing and disconnecting a mirror](../remote/attach.md#closing-and-disconnecting-a-mirror)).
- `Ctrl+W` is **Close active** — if only one Tab is left it closes the Pane, and if only one Pane is left it closes the Workspace.

A workspace holding a terminal someone is using over a remote attach will not close; you
get a notice instead. Someone is working in that terminal right now, and closing it would
end their session without warning. To take it back, press **Force detach** on the occupancy
badge, then close again. When you right-click a local Workspace card in the sidebar, **Force detach** is always visible. It is enabled only while another client occupies the Workspace. Selecting it opens a confirmation popup immediately in the center of the current window without switching to that Workspace. The popup stays visible when you switch to another workspace. Requesting force detach for another workspace while the popup is open closes the existing popup and reopens it for the new target.

Press `Ctrl+Shift+T` to restore workspaces, panes, tabs, and surfaces you closed, starting with the most recent item. Tasty keeps up to 10 records and retains them when the same layout slot is resumed normally. Terminal history is restored according to the content restoration setting. Shells start again, and saved session resume commands run when present. Items closed through the CLI are not added to this list.

Restoring with a shortcut, the command palette, or a modifier double-tap uses the pane selected when you enter the command. It uses that pane even if you move focus after pressing `Enter` in the palette or the selected Surface closes. If the pane closes before the command runs, nothing is restored.

Terminal history for items being closed is kept within a 64 MiB pending-request budget, minus the space used by other pending requests and the close record itself. Even scrollback smaller than 64 MiB can therefore be omitted if it does not fit the remaining budget. The terminal is still added to the restore list without its scrollback, and closing continues. A warning is left in the notification panel; for a workspace opened over remote attach, a warning notice appears once in the window that requested the close. Restoring a terminal whose history was omitted opens it in the same directory with empty scrollback. History retained for the other terminals is restored according to the content restoration setting. This warning does not mean that all ongoing saving of layouts and contents has stopped.

## Grouping into categories (folders)

When you have many Workspaces, turn on **Settings** > **General** > **Workspace categories (folders)**. The sidebar changes into collapsible sections.

- The default section **WORKSPACES** is always at the top and cannot be renamed or deleted.
- Click a section header — collapse / expand. The **Collapse/expand all categories** shortcut is empty by default, so assign it yourself.
- Right-click a header — **Add workspace** · **Create workspace from preset...** · **Add remote workspace** · **Rename category** · **Delete category** · **New category**.
- Right-click an empty area — **New category** · **Add remote workspace**.
- Right-click a Workspace card — **Move to category**. Dragging it to another section also works.
- Deleting a category does not delete the Workspaces in it; they return to the **WORKSPACES** section.

With categories on, the **New Workspace** button under the sidebar disappears and you create Workspaces from the header menu. `Alt+N` creates one in the category the current Workspace belongs to.

Switching shortcuts also gain a category level.

| Shortcut | What it does |
|--------|------|
| `Ctrl+Shift+1` to `Ctrl+Shift+0` | Go to the nth category. Expands it if collapsed and goes to the Workspace last used in that category. Hold `Ctrl+Shift` and numbers appear on the headers |
| `Ctrl+Shift+J` / `Ctrl+Shift+K` | Next / previous category |
| `Alt+1` to `Alt+9` | The nth Workspace **within** the current category |
| `Alt+J` / `Alt+K` | Next / previous within the current category. To cross the boundary into the next category, turn on **Settings** > **General** > **Next/prev workspace crosses categories** |

Turning categories off again merges all Workspaces into the single **WORKSPACES** section.

```sh
tasty workspace-category list
tasty workspace-category create --name work
tasty new workspace --name api --category work
tasty set workspace --id 3 --category work
```

Naming a category that does not exist is an error, and the Workspace is neither created nor renamed.

## Restoring after a restart

**Restore layout on startup** reopens the saved workspace, pane, tab, and surface layout. **Restore surface content on restart** controls whether terminal history is shown again. Running processes and environment variables are not restored as they were. Agent sessions reconnect when their integration is configured and a resume command has been saved.

Current layouts are stored in `~/.tasty/structure/journal.db`. Files such as `layouts/01.json` from older versions are read only during initial migration. If your layout does not return, follow the [restoration advice in Troubleshooting](../help/troubleshooting.md#my-settings-or-window-layout-look-like-they-were-reset).

Only one window appears on restart; the remaining slots are restored when you open a new window (`Alt+Shift+N`).

A [headless build](../getting-started/install.md#headless-build) of Tasty, which runs without a window, neither saves nor restores the arrangement, whatever this setting says — its workspaces last only for that run. If the setting is on, it logs a one-line warning about this at startup.

When you run the released GUI build again with the same data folder, it tries to forward the request to the running GUI instance. If the request gets through and a new window opens, it restores one of the window states kept by the running app, if available. Otherwise it takes the next empty slot. For example, Tasty keeps window state if you close the last window by closing its last workspace, or if you minimize Tasty to the background on macOS. For differences by OS and launch method, see [Running Tasty again](../help/troubleshooting.md#running-tasty-again).

To reuse a layout that is not a restore target, save it as a preset — [Saving layouts](panes-tabs-splits.md#saving-layouts--presets).
