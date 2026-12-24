<!-- source-hash: a9a83cb9281c -->
# CLI command reference

Find commands beyond the introduction, including `read since-mark`, surface state, message queues, and shared memory, organized by purpose. Use `tasty help` for the full list of arguments and options.

## Finding commands

```sh
tasty help                    # commands grouped by purpose, with a first-task walkthrough
tasty -a                      # every command path with a short description
tasty help read since-mark    # the long description of one command (= tasty read since-mark --help)
```

`-h` shows short descriptions; `--help` and `tasty help <command>` show the long ones. Options that pick a target are named after the kind of target, such as `--surface`, `--pane` and `--workspace`. Older forms (`--workspace-id`, `--target-surface` and so on) are still accepted as aliases and are listed in the help.

## When several agents read the same terminal: read from a position you hold

There is only one mark per Surface, so when several agents watch the same terminal, one agent's `set mark` moves the others' reading window. To stay out of each other's way, **each reader saves its own position**.

```sh
tasty read since-mark --surface 42 --strip-ansi --max-bytes 65536
# keep next_cursor and stream from the reply and pass them to the next call
tasty read since-mark --surface 42 --strip-ansi --cursor 81920 --stream 1a2b-7
```

- The reply (JSON) carries `next_cursor` (where to read next), `stream` (a token for the terminal that position belongs to) and `skipped` (how many bytes left the buffer before you could read them). **Always continue from `next_cursor`** — counting from the length of `text` drifts by however much colour code was stripped.
- Tasty does not store a read position per reader. Each request uses the position you send, without changing another reader’s position or the shared mark.
- Use `--cursor` only together with `--stream`. If the Surface was closed and another opened under the same number, or its terminal was restarted, the old position is refused with an error instead of being applied — read once without a position to start over.
- A non-zero `skipped` is what disappeared before you read it. The output buffer keeps only the most recent 1 MiB.
- `--max-bytes` lowers how much one read returns. Continue from `next_cursor` for the rest. `0` does not mean "no limit" — it is treated as 1 byte. To read without a limit, leave `--max-bytes` out.
- An older Tasty that does not know these arguments is **not sent the request**. The command then writes one line, `{"error":{"kind":"unsupported_capability",…,"sent":false}}`, to stderr and exits with code 1. Nothing was sent, so after updating Tasty you can simply call it again.

## Looking into a surface

```sh
tasty surface cursor-position --surface 42     # which row and column the cursor sits at
tasty surface foreground-process --surface 42  # what is running in front (is_shell true means the shell, so idle)
tasty surface mouse-tracking --surface 42      # whether the program grabbed the mouse, and whether tasty honours it
tasty surface locate --surface 42              # the pane it belongs to, and whether it still exists
tasty surface respawn-terminal --surface 42    # restart the shell, keeping the surface in place
tasty surface fire-hook --surface 42 --event process-exit    # fire a hook yourself
tasty surface fire-hook --surface 42 --event idle-timeout:300 # some events carry a number
```

`respawn-terminal` replies only after the previous shell is confirmed to have exited, even though the new shell already appears.
If that exit is not confirmed within 5 seconds, the new shell stays usable but the reply is a recovery-required error (`-32068`).
After that error, sending the request again with the same idempotency key (`idempotency_key` on the IPC request) returns the success result, because the shell replacement already finished.
When a command that creates a terminal, workspace, or tab fails while starting the shell and it is unknown what actually ran, it replies with a recovery-required error (`-32068`) instead of waiting. Sending it again with the same idempotency key (`idempotency_key` on the IPC request) does not run it again and returns the same error.
On macOS and Linux, when the shell fails before its process is created, for example because the configured shell file is not executable, or the path has no file and no other shell was found to use instead, the command replies with an ordinary error. On Windows, if the configured shell is not Git Bash, the path has no file, or the setting is empty and Git Bash was not found in the default install locations, a command that creates a terminal fails with an ordinary error before any shell process is created, without substituting another shell. Sending it again with the same idempotency key returns the same failure; after fixing the shell setting, a new idempotency key runs it again.

## Granting permissions to a child agent

```sh
tasty session issue --agent-id build-bot --permission surface.read --permission terminal.write
tasty session list
tasty session revoke --token <token>
```

When a child uses the issued token as `TASTY_SESSION_TOKEN`, Tasty checks its requests against the permissions on that token.
A session token tells Tasty which agent a request comes from and keeps agents from making mistakes; it is not a security boundary. A command run without a token is handled as the user's command.

To prepare a remote connection, an agent with a session token can run `tasty remote attach --into-gui`, `tasty remote connect`, `tasty remote disconnect`, and `tasty remote refusals` without an additional permission. Checking the workspace list with `tasty list workspaces` requires `surface.read`. See [Working remotely](../remote/attach.md) for command forms and JSON output.

Agents using a session token also need permission to call commands that a plugin adds (`tasty markdown recent`, `tasty codex spawn` and so on).
For `tasty <command> …`, add `--permission ipc.invoke:<command>` — `tasty markdown …` needs
`ipc.invoke:markdown`, and a `-` in the command name becomes `_`. Without it the call is refused and a permission approval request goes to a person.
A Claude started with `tasty claude spawn` already holds the permissions for `tasty claude …` and `tasty codex …`.

## Idle checks for Claude children

Use `tasty claude idle-check --surface 57` from a parent Claude or a shell to set an idle check without sending a message to the child. The required `--surface` option selects the child to watch. The optional `--caller-surface` option selects where the warning line goes. By default, it goes to the Surface running the command (`TASTY_SURFACE_ID`).

See [Working with Claude and Codex](claude-codex.md#idle-checks-for-claude-children) for timing, automatic registration, and when a check ends.

## Sending notifications

Tell a person when a long task has finished. The notification collects in the notification panel and shows as a Surface border and a sidebar badge. It is not sent to the OS notification center.

```sh
tasty notify "Build finished" --title "cargo"
tasty list notifications
```

For notification behaviour in detail and automatic execution (hooks), see [Hooks, notifications and webhooks](hooks-notifications.md).

## Leaving notes on a Surface (metadata)

You can attach key-value pairs to each Surface. Use them when several agents label their roles or exchange state.

```sh
tasty surface-meta set --key role --value builder --surface 42
tasty surface-meta get --key role --surface 42
tasty surface-meta list --surface 42
tasty surface-meta unset --key role --surface 42
```

Notes can only be attached to an open Surface. A closed Surface ID is rejected with an error, and closing a Surface removes its notes as well.

## Passing messages between Surfaces (queue)

A queue that passes messages between Surfaces without touching terminal input.

```sh
tasty send queue --to 42 "Tests done, please check the results"
tasty list queue --surface 42            # pending count and preview
tasty read queue --surface 42            # pop all queued messages
tasty read queue --surface 42 --peek     # look without popping
tasty read queue --surface 42 --clear    # empty everything
```

Sending with `tasty send queue --to <surface>` writes one arrival line starting with `[queue] ` to the receiving surface’s completion log, regardless of what is running there. The line follows the app language and includes the pending count, the latest sender’s surface, and the read command. It contains no message body; run `tasty read queue --surface <surface>` without `--peek` to receive the contents and empty the queue. See [Receiving completion notifications](claude-codex.md#4-receiving-completion-notifications) for automatic delivery in Claude Code.

A message entering an empty queue triggers an immediate notification. While unread messages remain, another notification is written only when a message arrives at least 60 seconds after the last notification. Emptying the queue by reading without `--peek`, using `--clear`, or cleaning up the surface resets this interval record. `--peek` does not reset it.

Sending to a nonexistent surface number stores the message but writes no notification line. For a surface in a remote workspace connected through remote attach (mirror), both the queue and notification log are on this computer. The remote Claude does not receive this notification.

<a id="running-child-terminals-like-agents"></a>

## Running tasks in several terminals

Open additional terminals in a workspace to run commands, send input, and track the work. You can use this with **any program**, including Claude and Codex. Their [dedicated commands](claude-codex.md) also provide session management.

```sh
tasty terminal spawn --workspace build --command "cargo watch -x test" --cwd ~/proj --role worker
tasty terminal children                        # children under me
tasty terminal tell "y" --surface 57           # send input to a child (line breaks kept, submitted automatically)
tasty terminal broadcast $'git pull\r' --role worker # to every child with the same role (submits only with a real trailing CR)
tasty terminal set-nickname --child 1 --nickname "test runner"
tasty terminal kill --child 1                   # kill a child by index
```

`tasty terminal children` prints a parent ID table by default. It accepts `--format table|json`, with `table` as the default. Other values cause an error. To read JSON in scripts, add `--format json`. Scripts that parsed the default output as JSON in earlier versions also need this option.

The table uses Markdown-style pipe (`|`) rows. Its columns, in order, are `id`, `parents`, `nickname`, `state`, `cwd`, `last_report_at`, `index`, `confidence`, `evidence`. `id` is the child surface ID; `index` is the number passed to `kill --child` and `respawn --child`. Multiple parents are joined with commas in `parents`. An external parent set with `--parent-external`, as in the example below, appears in `parents` as its key. `last_report_at` uses a format such as `2026-11-09T12:19:12Z`. With no children, only the two header lines are printed and the exit code is 0. `tasty claude children` and `tasty codex children` print the same columns.

To rename a running child terminal, pass a 1–256 byte string with no control characters to `--nickname`. To remove the nickname, use `--clear` on its own. Give `--child` the `index` from the `children` table. Use `--surface` to specify a parent Surface ID or `--parent-external` for an external parent. If you omit the parent, the command uses the calling Surface. Without a caller Surface ID, it uses the sole live Surface parent and refuses the request if there are none or more than one. The new nickname appears in the `nickname` column of `tasty terminal children`, `tasty claude children`, and `tasty codex children`. For a child in a remote mirror, the change applies to the Tasty instance where you run the command.

`spawn` replies when terminal preparation completes; it does not wait for the agent to finish its work. Agent state delivery and parent setup follow [Claude & Codex integration](claude-codex.md). Starting an ordinary program does not guarantee delivery of agent results.
There is no separate command to wait on. Tag children with `--role` to address them together with `broadcast`.

The child index reservation is saved before the new terminal is prepared. If that save fails, Tasty reports an error without creating the terminal or sending the command. Damaged or unreadable relationship data is not overwritten.

`adopt` saves index allocation and relationship registration together. `adopt`, `release` and `set-state` reply after checking the save result. An unconfirmed result is not reported as success, and the same reservation is not automatically replayed. If the target closes or changes during the save, Tasty reports that the live change could not be applied. Input from `spawn --command` is also sent only after the child relationship is saved.

If `terminal spawn` fails during setup, it sends no command and removes the terminal created by that call. Existing terminals remain open.

With `--command`, `spawn` types the command after the new terminal appears, sends Enter, and then replies. If the terminal is replaced by another shell or held by a remote attach in between, Enter is not sent and the reply is a recovery-required error (`-32068`); the created terminal stays. Keys typed into that terminal between the command and Enter can join the end of the command and run with it, as with `terminal tell`.

A child's parent is usually the terminal that ran the command. The dedicated Claude and Codex commands choose the parent for you, so you do not need to set it. If your script uses something outside Tasty as the parent (for example, an agent conversation running in another process), pass `--parent-external <key>` instead of `--surface`. The key is a string you choose (no whitespace, at most 256 bytes), and the same key groups children under the same parent. `spawn`, `children`, `kill`, `respawn`, `broadcast`, `release`, and `set-nickname` accept this option. When several windows are open, also pass `--workspace`.

```sh
tasty terminal spawn --workspace build --parent-external review-bot --command "make lint"
tasty terminal children --parent-external review-bot --workspace build
tasty terminal set-nickname --parent-external review-bot --workspace build --child 0 --clear
tasty terminal release --parent-external review-bot --workspace build --child 0
```

## Managing tasks and workflows

Use `workflow-submit` to store multiple jobs as a single run. Find the ID for later queries with `workflow-list`. Use `workflow-get` to see job and task status and `workflow-report` to see run reports. Use `workflow-delete` to delete finished runs. Add `--dry-run` to preview what will be deleted.

Add `--dry-run` to `workflow-submit` or `workflow-run` to check the definition and inputs without creating a run or executing commands.

To run a workflow on the computer you submit it from, set `"local": true` at the top level of the workflow definition. This setting is required for `human_input` tasks that wait for a person’s answer.

If you omit it, the network master chooses a computer for each task. When you submit from another computer, the response shows `handed_over` in place of `run_id`. Use `tasty tool network pending` to list submissions waiting for handover to the master. Tasks cannot start if the computer is outside the network. If you use only one computer, you can make it the master with `tasty tool network role master`.

```sh
tasty agent workflow-submit jobs.json --input target=api
tasty agent workflow-list
tasty agent workflow-get --id "$RUN" --format json
tasty agent workflow-report "$RUN"
tasty agent workflow-delete "$RUN" --dry-run
```

Set `RUN` to the ID starting with `w-` from `run_id` in the submission response or from the list. See [Connecting jobs](tasks.md#submitting-multiple-jobs-as-a-workflow-run) for the `jobs.json` file used here.

Find the task waiting for an answer with `task-list --state running`. Set `TASK` to its task run ID and check the question with `task-get`. When you reply with `task-answer`, replace `1.1` and `pass` with the wait ID you found and the key of your chosen option. Use `task-await-input` to ask a question from a running task.

```sh
tasty agent task-get --id "$TASK"
tasty agent task-answer --id "$TASK" --wait-id 1.1 --choice pass
tasty agent task-await-input --prompt 'Select the review outcome.' --choice pass --choice revise --wait
```

Use `--wait` to wait for an answer in a `run` task. See [Waiting for a person's answer](tasks.md#waiting-for-a-persons-answer) for response options and time limits.

## Managing the machine budget

Set the CPU and memory budgets with `budget-set` and check usage and waiting or granted entries with `budget-list`. For work outside Tasty, use `budget-reserve` to reserve resources and `budget-get` to see the reservation's status and why it is waiting. Set `RESERVATION` to the ID from the reservation response. Release it with `budget-release` when the work finishes.

```sh
tasty agent budget-set --cpu 8 --memory 32Gi
tasty agent budget-list
tasty agent budget-reserve --cpu 2 --memory 4Gi --holder local-build --wait
tasty agent budget-get --id "$RESERVATION"
# Release after the external work finishes
tasty agent budget-release --id "$RESERVATION"
```

See [Machine budget](tasks.md#controlling-concurrency-with-the-machine-budget) for how to specify resource requirements and how requests wait for resources.

## Headless PTY

Run a program on a real PTY (pseudo-terminal) with no tab and no screen. Use it when a command needs a TTY but you drive it from a script without taking up screen space. Feed input and read the screen by the id that `spawn` returns.

```sh
tasty pty spawn --cwd ~/proj -- python3         # start a command on a PTY and get its id
tasty pty write --id 2147483648 $'print(1+1)\n' # send to stdin (a newline submits)
tasty pty read --id 2147483648 --lines 20      # the last 20 lines on the screen right now
tasty pty state --id 2147483648                 # whether it has exited, right away (does not wait)
tasty pty list                                  # PTYs that are up
tasty pty kill --id 2147483648                   # stop it
```

Checking the run state and moving a running task into a tab are covered in [Bringing background tasks into a tab](background-tasks.md).

## Memory shared between agents

A key-value store where several agents in the same Tasty exchange values. Pick a scope (global · surface · workspace · window · account) to store under, and optionally let entries expire (TTL) or guard against overwrites (CAS).

```sh
tasty memory put --workspace 7 --key build.status --value running --ttl 600
tasty memory get --workspace 7 --key build.status
tasty memory list --workspace 7 --prefix build.
tasty memory delete --workspace 7 --key build.status
```

Switch scope with `--global` · `--surface 3` · `--window 42` · `--account me`. A value that parses as JSON is stored as JSON, otherwise as a string.

A key whose `--ttl` has passed is the same as a missing key. Any agent may store a new value under it, and its version starts again at 1. Expired values do not count toward the size limits, and Tasty removes them from disk every 10 minutes.

Storing in a `--surface` scope works only for an open Surface. A closed Surface ID is rejected with an error. `tasty memory import` follows the same rule: if the file has even one entry in the scope of a closed Surface, nothing is imported and the command fails with an error. Closing a Surface removes the values in its scope as well. Values left in the scope of a Surface closed earlier can be found with `tasty memory list --surface <ID>` and removed with `tasty memory delete`.

If Tasty cannot open its memory file (`~/.tasty/memory.db`) when it starts — the file is damaged or not accessible — Tasty does not stop; it keeps running on **temporary memory**. Values stored in that state are gone after Tasty restarts. This also applies to everything else kept in the same file: agent tasks and coordination tools such as barriers, pools and limits, approvals, surface metadata, telemetry, and sessions. While it lasts, every such store result also carries `"durable": false`, and `db_pragmas.memory_db` in `tasty list pressure` shows `degraded: true` with the cause (`init_failure`). A warning notification with the cause and this effect is also left in the notification list.

## Pulling signals out of the output (observers)

Observers find and record paths, URLs, exit codes, and prompt boundaries in terminal output. Scripts can use these records without a person watching the screen.

```sh
tasty output observe start --surface 42 --parsers exit_code,url --sink file
tasty output observe list                        # observers running now
tasty output observe info --observer 1           # one observer's state and collected count
tasty output observe stop --observer 1
```

`--sink memory` collects into an in-memory ring buffer, `--sink file` into a file. Leave `--parsers` empty and the default parsers (paths · URLs · prompt boundaries · exit codes) are all on.

## Measuring agent activity

Several agents record their own activity as numbers (token counts · call counts and so on), and you look at it as sums · time series · top rankings. Use it to review activity and usage across your agents.

```sh
tasty telemetry record --metric tokens --value 1200 --tags '{"model":"opus"}'
tasty telemetry summary --metric tokens           # sum and count
tasty telemetry top --by agent --metric tokens    # top by agent
tasty telemetry timeseries --metric tokens --window 1h
```

Without `--agent`, `record` uses the caller ID identified by Tasty. An agent using a session token uses that session’s ID. A local call without a token is recorded under the shell’s `TASTY_AGENT_ID`, or as `_host` when it is unset or not up to 64 letters, digits, `_` and `-`. The value is only a name the caller gives itself and does not change any permission. To insert several values at once with their order preserved, use `tasty telemetry record-batch`.

## Other queries and settings

Things an agent reaches for occasionally. `tasty <command> --help` lists them all.

```sh
tasty list pressure                    # where the time went while answering requests (how to read it: response delays and connections)
tasty list theme                       # the theme snapshot in effect (colors, font sizes, UI scale)
tasty list recent --kind markdown      # files recently opened as that kind
tasty set cwd --surface 42 --path /tmp # change the working directory a remote surface reports
tasty set url --surface 42 --url URL   # change the address of a webview surface (--label NAME: the name shown while the page is hidden)
tasty surface script-gate --surface 42 # script and remote content detection, allowance and notice state of an HTML surface (read only)

# For a local file, use the URL and fingerprint returned by script-gate.
tasty surface script-gate-allow --surface 42 --url <url> --fingerprint <hex>  # allow the scripts of the queried document and reload it; refused if the document changed; focus stays
tasty surface html-remote-allow --surface 42 --url <url> --fingerprint <hex>  # allow remote content (network stylesheets, images, fonts, frames and scripts) for the queried document only and reload it; separate from the script allowance; focus stays

# For an HTTP(S) page, use only the returned URL. Adding --fingerprint causes a document_changed error.
tasty surface html-remote-allow --surface 42 --url https://example.com/
tasty surface script-gate-allow --surface 42 --url https://example.com/

tasty surface html-nav --surface 42    # the address of the document an HTML surface shows and whether it can go back or forward (read only)
tasty surface html-back --surface 42   # go back in an HTML surface (html-forward: forward, html-reload: reload); focus stays; check the result with html-nav
tasty hook-handler dispatch --id user/my-handler  # run a hook handler directly and wait for a result
tasty hook-handler result --run 7       # look up a result again by the run number dispatch printed
tasty file-handler dispatch PATH       # open a file the same way a double-click in the explorer does (waits for the result)
tasty file-handler result --run 7       # look up a result again by the run number dispatch printed
tasty file-handler reload              # read the file handler settings file again
tasty file-handler detectors           # see how the file format detectors are merged right now
```

`set cwd` and `set url` only apply to a remote surface and a webview surface respectively. Using them on a regular terminal surface returns an unsupported-target error.

When `hook-handler dispatch` accepts a request, it prints the `run` number on the first line. By default, it waits for the result and prints it on the second line if it arrives. For an action list, `result` summarizes the run and `steps` shows each step's status and any error. For a shell command, `dispatch` reports `succeeded` when it confirms that the process started. The command exits with status 0 if the result's `state` is `succeeded` and status 1 if it is `partial`, `failed`, `unknown`, or still `running`. If Tasty does not answer the result query in time, the second line carries `"timed_out": true`.

Manual shell commands share a queue with surface hooks and global hooks. If a request is refused before acceptance, for example because the queue is full or the handler is missing or disabled, the command prints an error without the first line and exits with status 1. With `--no-wait` it prints only the acceptance reply and exits with status 0. Use `hook-handler result --run <number>` to look up the result.

If the run record is evicted, the lookup fails even if the command is still queued. A `dispatch` that was waiting for the result leaves only the acceptance line on standard output, writes a message to standard error, and exits with status 1. A queued shell command can still run later if its start could not be confirmed in time or its record was evicted.

While waiting for the result the command sends several requests, so it does not take the root option `--response-timeout-ms`. With that option it sends nothing and exits with a usage error (status 2). With `--no-wait` there is only one request, and the option applies to it. The session token (`TASTY_SESSION_TOKEN`) and agent ID (`TASTY_AGENT_ID`) set in the shell are also carried by the requests that ask for the result.

`file-handler dispatch` accepts file paths only. Passing a web address such as `https://…` returns an error. A handler that opens a Tasty tab normally appends it to the pane selected when the request is processed. With `--origin-surface <ID>`, it opens in that Surface’s pane. Tasty keeps the user’s workspace and tab selected when it creates a tab or workspace.

Without `--origin-surface`, the command opens a local file. Once file format detection finishes, Tasty uses the window it remembers as the target. This is usually the last Tasty window you used, and switching to another app leaves the target unchanged. If you close the target window, the file can open in one of the remaining Tasty windows. If there’s no target window, such as after closing the last window or using **Minimize to background** on macOS, the result is `failed`. With `--no-wait`, you can see this failure with `file-handler result`. If that window has no workspace or its active workspace is a mirror, a handler that opens a Tasty tab opens the file as the first surface of a new local workspace. The same applies if you’ve selected a pane or surface split that’s waiting for creation to finish on the remote computer. The workspace gets an automatic name and uses the folder containing the file as its working directory. Handlers that pass the file to an external app or plugin let that app or plugin handle it.

If no handler can open the file's format, the **Open file with…** chooser does not appear on the user's screen and the file is not opened. If the command receives a result, it prints two lines. The first is the reply accepting the request (with a `run` number), and the second is the final result. On success, `state` is `succeeded` and the command exits with status 0. For a new local tab or workspace, `surface_id` gives the ID of the newly created Surface. If no handler can open it or the handler fails, `state` is `failed`, `result` says why, and the command exits with status 1.

If `--origin-surface` specifies a Surface in a mirror, the path refers to a file on the remote computer. If Tasty on this computer finds no handler that matches the file name and can open a tab in that mirror, the result is `failed` before Tasty sends a tab request. When Tasty asks the remote to open a new tab, the command waits for the remote result by default. If the mirror has a corresponding Surface, `surface_id` gives its local ID. If the remote computer rejects the tab creation request, the result is `failed`. If it supplies a reason, the original text appears in `remote_reason` in the final result. If the connection drops after Tasty sends the request and before the remote returns a result, `state` is `unknown` and the command exits with status 1.

It also exits with status 1 when no result arrives within 30 seconds. With `--no-wait`, the command prints only the acceptance reply. You can look up the result later with `file-handler result --run <number>`. While waiting for the result it does not take the root option `--response-timeout-ms` (status 2). A headless build, which runs Tasty on a server without a GUI, cannot open files, so instead of reporting the request as accepted it returns an error saying this build does not support it.

The `file-handler reload` response has a `rejected` list. It holds the `id` and the reason (`reason`) of each entry from the settings file that is not applied right now, and it is empty when everything applied. There are three reasons.

- `missing_owner_prefix` — the `id` has no owner part such as `user/` in front of it (write it as `user/name`). The entry is dropped.
- `missing_detector_or_action` — an entry you made yourself (`user/…`) is missing either which files it handles (`detector`) or what to do (`action`). The entry is dropped.
- `target_not_contributed` — the entry changes a built-in or plugin handler, but that handler is not there right now. Either the plugin is off or the `id` is wrong. The entry is kept, and it applies as soon as the plugin is on. If it is still listed after you turn the plugin on, check the `id`.

`file-handler detectors` shows, for each file format detector, the values in effect now (display name, icon, whether it is on, rules) together with what each source contributed (`contributions`). A source is `host` (built in), `plugin:<id>` or `user` (the settings file). Use it to check whether a value from your settings file took effect — `contributions` are listed in the order they were installed, so look at the values in effect above them to see which one applied.

The workspace count and active index in `list info` describe the queried window. The returned workspace IDs identify its scope. Use `list workspaces` for the global inventory and `list windows` for each window’s state.

## Keep exploring

- [Driving terminals with the tasty CLI](cli.md) — The first-time order and the basic pattern.
- [CLI response delays and connection diagnostics](../help/cli-diagnostics.md) — Reading `tasty list pressure` and what to do for each error code.
- [Bringing background tasks into a tab](background-tasks.md) · [Claude · Codex](claude-codex.md) · [Task workflows](tasks.md) · [Hooks, notifications, and webhooks](hooks-notifications.md)

## OMP · OpenCode

After installing the OMP or OpenCode plugin and its CLI, run one of these commands to start a task in the current directory.

```sh
tasty omp launch --directory "$PWD" --task "Summarize this project"
tasty opencode launch --directory "$PWD" --task "Summarize this project"
```
