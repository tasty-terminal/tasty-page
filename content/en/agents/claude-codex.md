<!-- source-hash: 517f687f9e40 -->
# Working with Claude and Codex

Run Claude Code and Codex CLI in Tasty terminals and follow their status. Install each CLI separately. To delegate work across agents, configure both the hooks and the parent’s result delivery path.

A child ending its response is different from a successful task. Result delivery depends on whether the parent is Claude Code or Codex. Hooks report state, while the parent’s delivery path brings state or a result reference into the conversation. Read the result and compare it with the actual changes and execution output.

## Quick start

1. Install the hooks: `tasty claude install`, `tasty codex install` ([Install the hooks](#1-install-the-hooks-once)).
2. Launch an agent: `tasty claude launch --workspace myproj --directory ~/proj` ([Launching](#2-launching)).
3. From that Claude Code session, hand work to another agent: `tasty claude spawn --workspace workers --cwd ~/proj --prompt "Run cargo test and report why it fails"` ([Delegating work](#3-delegating-work-to-another-agent-spawn--tell)).
4. Check state and results: `tasty claude children` lists the children with their state, and completion arrives as described in [Receiving completion notifications](#4-receiving-completion-notifications).

The last "Internal integration" group in `tasty claude help` and `tasty codex help` lists commands that hooks call, so you do not type them yourself. Read the later sections on approval policy, permission modes, session restarts and session profiles when you need them.

## 1. Install the hooks (once)

For Tasty to know an agent's state (working / idle / needs input / exited), each CLI's hook configuration must contain a Tasty entry.

```sh
tasty claude install    # add the Tasty entry to hooks in ~/.claude/settings.json
tasty codex install     # add the Tasty entry to [hooks] in ~/.codex/config.toml
```

- Hooks you added yourself are preserved as they are. Running it several times does not create duplicates.
- Linking the Claude settings folder to another location is supported: install and uninstall use the same managed directory. Links inside Tasty's managed mod files or folders are refused.
- **Run it again after updating Tasty.** The hook command string is baked into the settings file, so a reinstall is needed to pick up the new format.
- The hook that reports a turn Claude Code ended on an API error (server overload, rate limit, authentication failure, and so on) as idle also arrives only with a reinstall. Until then such a child keeps looking "working".
- When a child ends its turn on an API error while background work (a background shell or a background subagent) is still running, Tasty keeps it "working" until the turn that follows that work finishes. This also arrives only with a reinstall.
- If Codex shows a `hook returned invalid ... JSON output` error, update and run `tasty codex install` again. It sets things up so Tasty's status reporting does not mix into Codex's hook response.
- These hooks do not run when you use Claude Code outside Tasty.
- Codex does not run new or changed hooks until you review them. After installing, review and approve the Tasty hooks with `/hooks` in Codex. Tasty does not skip this review.
- To remove: `tasty claude uninstall` / `tasty codex uninstall`.

Select the actual Codex home or profile when it differs from the default. Use one location
option. Other hooks and model settings are preserved.

```sh
tasty codex install --codex-home /absolute/codex-home
# To select a profile file directly:
tasty codex install --config-file /absolute/codex-home/work.config.toml
```

When the installed hooks run successfully in the current session, Tasty receives state and session information.

- When an agent finishes a response or asks a question, an **attention border** lights up on that Surface and a badge appears on the Workspace in the sidebar (waiting for a question takes priority, in yellow).
- When you close and restore a Tab, or restart Tasty, the same session resumes (`claude -r` / `codex resume`).
- Receiving a child’s state and results also requires [parent setup](#4-receiving-completion-notifications). Completion lands in the completion log as one line, and a supported Claude Code parent receives it through the notification mod.

In Tools → **Set up Codex**, choose the hooks file and **Override the codex command**. Closing before Apply leaves both unchanged. Omitting the CLI option preserves the current choice, initially off. Use `--shell-integration off` to remove the wrapper for every profile. This disables automatic restoration of directly typed commands. It leaves `tasty codex launch` unchanged. Existing functions and aliases take precedence. Start a new terminal and review hook permissions separately in Codex with `/hooks`.

After `tasty codex install --shell-integration on`, typing `codex` or `codex resume` in a Tasty Bash or zsh terminal
also records the conversation for restoration. The native resume picker stays available, and the selected
conversation is recorded before you send another message. Approval, sandbox, and model options are preserved.
Approval and sandbox options given at launch also apply to new conversations started in the same Codex (`/new`).
If you change permissions inside Codex with `/permissions`, later new conversations follow that choice, and restoration reopens with the launch options.
After upgrading, run the install command again and start in a new terminal. Your global shell startup files are unchanged.

Tasty starts a dedicated Codex server for each integrated terminal and ends it when Codex exits or the terminal closes.
It does not reconnect conversations or shared servers that are already running. This is based on Codex CLI 0.154.0.
Large plugin catalogs and conversation histories are passed through without truncation; response size alone does not disconnect the session.
Automatic restoration on the startup screen waits up to 30 seconds for Tasty to become ready. You do not need to wake the terminal manually after startup.

Automatic integration supports approval, sandbox, model, working directory (`-C`), and session selection options.
Unsupported options such as `-c`, profiles, and `fork` show a notice and run the original Codex command without automatic restoration.
`command codex`, explicit `--remote` connections, and noninteractive commands also run unchanged.
For shells other than Bash and zsh, use `tasty codex launch` below.

## 2. Launching

```sh
tasty claude launch --workspace myproj --directory ~/proj --task "Fix the tests"
tasty codex launch --workspace review --directory ~/proj
```

This creates a new Workspace and runs the CLI in its terminal. If you omit `--workspace`, the name is `claude` / `codex`.

For Codex you can attach approval and sandbox policies with `--approval untrusted|on-request|never`, `--sandbox read-only|workspace-write|danger-full-access`, and `--full-auto` (see "Codex approval policy" below).

For Claude Code you can set the permission mode with `--permission-mode` (see "Claude permission mode" below).

While the Claude Code plugin is enabled, starting Tasty from inside a Claude Code session does not pass the variables that identify that session (`CLAUDECODE`, `CLAUDE_CODE_CHILD_SESSION`, `CLAUDE_CODE_MESSAGING_TOKEN`, and so on) to the shells in Tasty terminals or to hook commands. Claude Code started in such a terminal runs as an independent session and saves its transcript. Claude Code variables you set yourself, such as `CLAUDE_CODE_GIT_BASH_PATH`, are passed through unchanged. Likewise, while the Codex plugin is enabled, starting Tasty from a Codex conversation does not pass on `CODEX_THREAD_ID`, which points at that conversation, so `tasty` commands run by the shell or by Claude in such a terminal are not treated as calls from the outer Codex. `CODEX_HOME` is passed through unchanged. If you turn a plugin off, its variables are no longer removed and pass through as they are.

<a id="3-driving-child-agents-spawn--tell"></a>

## 3. Delegating work to another agent (spawn / tell)

From a Claude Code session, use the following command to launch another agent. The agent that delegates the work is called the parent, and the new agent is called the child. The new agent opens in a tab within a pane of the chosen workspace, and Tasty records this relationship.

```sh
tasty claude spawn --workspace workers --cwd ~/proj --role tester --nickname t1 \
  --prompt "Run cargo test and report the cause of any failures"
tasty codex spawn --workspace workers --cwd ~/proj --sandbox read-only \
  --prompt "Review the diff that was just committed"
```

| Option | Meaning |
|---|---|
| `--workspace <ID or name>` | Required. The Workspace the child goes into |
| `--pane <ID>` | A specific Pane of the Workspace (default: the first Pane) |
| `--cwd <path>` | The child's working directory |
| `--role <label>` | Role label. Used to pick recipients with `broadcast --role` |
| `--nickname <name>` | Name shown on the Tab |
| `--prompt <text>` | First instruction sent right after launch |
| `--surface <ID>` | Parent Surface (default: yourself) |

`spawn` **returns immediately**. There is no separate wait command. With the child’s hooks and [receiving setup](#4-receiving-completion-notifications) in place, the child’s reported idle state is delivered to the parent. Idle does not establish task success. A Claude child is not idle when one of its subagents finishes or when it ends a response while background work is still running. It is reported once the background work finishes and the response that follows ends. If the only work left when the turn ends is work the hooks recognize as Monitor, the child becomes `idle`. With a [Stop gate](#8-claude-session-profiles-and-the-stop-gate), the child stays `active` while it waits for the decision, even if only Monitor remains. If the gate blocks, the response continues. The child is reported idle once the turn is confirmed to have ended. The turn end is confirmed when all gates pass, with any decision that does not arrive in time counting as a pass. If the next turn starts in the same session while a decision is pending, the previous turn is confirmed to have ended with its last response. If it leaves a command running in the background that never ends, such as a dev server, it never becomes idle. While a child waits on background work, the parent is notified once if there is no output. The default threshold is 10 minutes, and the rules depend on whether Tasty finds the output files. [No-output notifications in section 4](#4-receiving-completion-notifications) are suppressed when the child finishes its turn with only Monitor remaining or waits only on Monitor.

It is safer for the parent to put children in a **different Workspace** than its own. See “[Creating children in an attached remote workspace](#creating-children-in-an-attached-remote-workspace)” below for remote child execution and result delivery requirements. Children run with the tools and settings on the remote computer.

Afterwards, send further instructions to the child or inspect its state.

```sh
tasty claude tell "Run clippy this time too" --surface 57       # multi-line allowed, submits automatically
tasty claude children                                       # child table: id · parents · nickname · state · cwd · last_report_at · index · confidence · evidence
tasty claude state --surface 57                             # idle / needs_input / active / exited
tasty claude broadcast "Report your progress\r" --role tester   # send to all of a role at once (\r submits)
tasty claude kill --child 0                                 # terminate by index
tasty claude respawn --child 0 --prompt "Start over"          # restart in the same place
tasty claude parent --surface 57                            # the parent of this child
```

A Claude child started without a prompt is `idle` once its input screen appears. No completion notice is sent then; a completion notice comes only when a response ends. A child started with `--prompt` is `active` while it works on that prompt.

`tasty codex …` has the same subcommands (`tell` / `children` / `state` / `broadcast` / `kill` / `respawn` / `parent`). Run from a Codex conversation, results come back differently ([Automatic delivery to a Codex parent](#automatic-delivery-to-a-codex-parent)).

`tasty claude children` and `tasty codex children` print a parent ID table by default. Both accept `--format table|json`, with `table` as the default. Other values cause an error. To read JSON in scripts, add `--format json`. Scripts that parsed the default output as JSON in earlier versions also need this option.

When there are too many children, the spawn response includes a warning. Change the threshold under **Settings** › **Plugins** in **Claude Code** › **Child count warning threshold** or **Codex** › **Spawn child warning threshold**. Both settings default to 6.

### Model and effort for a Claude child

Set a model and effort for this child session only.

```sh
tasty claude spawn --workspace workers --cwd ~/proj --model opus --effort high \
  --prompt "Investigate the failing tests"
```

`--model` accepts aliases, full model IDs and provider identifiers such as ARNs. `--effort` accepts `low`, `medium`, `high`, `xhigh`, `max` and `ultracode`; availability depends on the Claude CLI and model. `ultracode` requests xhigh with Ultracode and requires Claude Code 2.1.203 or later.

Omitted options follow existing Claude settings. Parent, other child and global settings stay unchanged. With `--profile-file` or `--profile`, explicit model and effort options take precedence without editing the profile. When the hooks run successfully, they are kept when restoring or rebooting the same session. A fresh respawn does not inherit them.

A returned command does not mean the model has answered. If the provider rejects a model, Tasty does not retry with another model. Check Claude's screen for the actual model and effort.

### Idle checks for Claude children

Set an idle check from a parent Claude or a shell to watch for the end of a turn without sending the child a message. For a child in a connected remote workspace, the check clears when the turn for an instruction sent after the check was set ends. Pass the required `--surface` option to select the child. The optional `--caller-surface` option selects where the warning line goes. By default, it goes to the Surface running the command (`TASTY_SURFACE_ID`).

```sh
tasty claude idle-check --surface 57
```

Once the fixed 120-second interval has elapsed, Tasty writes one warning line to the receiving Surface and ends the check when it reads a state other than `active`. Whenever Tasty sees the child as `active`, including from screen output without a new hook report, the timer resets. If Tasty fails to read the child’s state, the timer keeps running, and Tasty holds the warning for that check and tries reading the state again next time. A state Tasty reads counts as inactivity if it indicates neither `active` nor a child that has exited. This includes `unknown`, which can appear for a disconnected remote child and triggers a warning after 120 seconds. The timer also keeps resetting while the child waits on background work or while a Surface-wide `quiet` declaration is in effect. A fresh 120 seconds starts when the wait or declaration ends. A `quiet --task` declaration for a single task leaves the idle-check timer unchanged.

When the turn being watched ends, the check clears without a warning. This includes a normal `Stop`, a `StopFailure` that ends the turn, and a confirmed turn end when a Stop gate is enabled. The check also clears without a warning if the child exits or its Surface disappears. For a child in a connected remote workspace, the check clears when a turn ends for an instruction sent after the check was set, or when the child exits. If a result arrives later for an instruction sent before the check was set, the check stays in place. A `Stop` while waiting on background work, a response that continues because of the gate, or a subagent finishing keeps the check in place. When a turn ends with only Monitor remaining, the check clears as it does for a normal `Stop`.

`tell` automatically sets the same check only if the message is sent successfully and a Surface other than the target child’s own Surface is available to receive the warning. If you message a working child or answer a child waiting on a question, the check clears when the turn that handles the message or answer ends. `spawn` and `respawn` set the check for a Surface parent only when it gives the child work with `--prompt`. They skip automatic registration for children started from a Codex parent conversation, children with no parent, and children started without a prompt.

After a warning, inspect the child’s state and output and set another check if needed. The warning sends no input to the child and triggers no restart.

When a silent child is marked `stale` without an error, Tasty decides whether to send the no-output warning for each parent separately. If the child is not waiting on background work, Tasty skips the separate no-output warning for a parent that has an idle check set for the child or already received an idle-check warning for the same stretch of silence. The usual no-output notification rules apply to other parents, and a `quiet` declaration may defer or drop the notification. If output stalls while the child is waiting on background work, while it is `active`, or after an error, the same usual rules also apply to parents with idle checks.

## 4. Receiving completion notifications

For a Claude Code or ordinary terminal parent, state notifications are written one line per event to the parent’s completion log, for both Claude and Codex children. A Codex parent conversation uses the separate result-return path below.
Sending tell to the same child several times still writes one line per state change. When another parent sends tell to the same child, its notifications go to that parent's log separately.
Input requests,
interruptions, errors, and process exits are state notifications too; they do not establish task success.

Child notification lines start with a fixed tag followed by a space, regardless of the app language.

| Child | `[info]` | `[warning]` | `[error]` |
|-------|----------|-------------|-----------|
| Claude | Normal end of a turn (`idle`), stored remote result | Waiting for input (`needs_input`), prolonged silence outside a background wait with no error text found on the terminal screen just before the notice, no screen or task-file output while waiting on background work, a summary of held no-output notices | Turn ended on an API error, API error with background work still running, prolonged silence outside a background wait with error text found on the terminal screen just before the notice, process exit (`exited`) |
| Codex | Ordinary state change, stored remote result | Waiting for tool approval (`needs_input`) | Process exit (`exited`), completion line with a sandbox initialization failure hint |

If a script looked for `surface <N>: ` at the start of the line, read past the tag and its trailing space first. To select just no-output warnings, start with `^\[warning\] `, then use the message text to exclude input and approval waits.

When a Claude child ended its turn on an API error, the end of the completion line says so and names the error kind (for example `overloaded`). If background work is still running and the child keeps waiting, a single line saying so is written instead of a completion line. For example, an English log can contain `[error] surface 12: the turn ended on an API error (overloaded), but background work (shell) is still running, so the child keeps waiting`.

The default threshold for a Claude child’s no-output notification is 10 minutes (600 seconds). It can be changed to 60–86400 seconds in [Settings > Plugins > Claude Code](../plugins/index.md#settings-added-by-plugins), without restarting Tasty. There is no value that disables the notification.

For a child waiting on a background shell or subagent, if all located task output files remain unchanged for the configured time, one line naming the work is written once per wait. In English, it reads `[warning] surface 12: background work <name> has written no output for <min> min`. If Tasty cannot find the work’s output, it writes one line per wait after screen output remains unchanged for the greater of 10 minutes and the configured time. In English, this reads `[warning] surface 12: waiting on background work (<kind>) for <min> min, with no output meanwhile`. Actual notifications follow the app language.

Monitor produces output only when an event occurs. When the child finishes its response with only work the hooks recognize as Monitor still running, it becomes `idle` once the turn ends. With a Stop gate, the child stays `active` while it waits for the decision. If the gate blocks, the response continues without a `claude-idle` event. Once the turn end is confirmed, Tasty emits `claude-idle` and sends the parent one completion notification. `tasty claude children` shows the child as `idle` even if it stays quiet, so the state does not change to `stale`. A Monitor event briefly makes the child `active` before it returns to `idle`. The parent Surface’s completion log normally requires a new `spawn` or `tell` for another completion line. A `tell` sent to a working child or one waiting for input can produce up to two completion lines. If the message is handled in the turn already in progress, the second line can appear when a later turn the child starts on its own ends, including a turn triggered by a Monitor event. A Codex parent conversation receives a result for each turn through its separate result channel.

When the child becomes `idle` after a confirmed turn end with only Monitor remaining, workflow graph nodes waiting for `spawn` or `tell` also finish. The next node can start while Monitor is still running.

Tasty suppresses no-output notifications when a child is `idle` after finishing its turn with only Monitor remaining, or when it is waiting only on Monitor. The usual no-output rules apply during a new turn triggered by a Monitor event. If a background Bash task or subagent is still running alongside Monitor, the child waits in `active`. Tasty skips Monitor when checking individual tasks. It uses the other tasks’ output files if it finds them and falls back to screen output if it finds none. When Bash finishes and the child ends its turn with only Monitor remaining, the child becomes `idle` and the parent receives a completion notification.

The no-output notification is recorded in the completion log and wakes a new turn in a parent Claude Code with the mod or Monitor receiving setup described below. This notification path does not apply to children created from a Codex parent conversation. Codex parents receive turn results through the separate return path below.

Outside a background wait, error text in recent output sets a fixed 30-second no-output threshold. To choose the tag, Tasty reads the terminal screen just before the notification. It uses `[error]` if it finds error text and `[warning]` otherwise. The 30-second threshold and the minimum 5-minute interval between notifications are fixed. Each stretch of silence is reported only once. This setting is separate from the 120-second threshold for `stale` in `tasty claude children`, so `stale` can appear before the notification. A notification does not establish that work has stopped.

If you expect a long task to produce no output, declare a quiet period with a command such as `tasty claude quiet --surface 12 --secs 900`. The target must be a Surface the Claude plugin is tracking. You can omit `--surface` if the calling environment has a valid `TASTY_SURFACE_ID`. Use `--task <id>` to limit the declaration to one background task. Find the ID in the Claude Code background tool result. Use `backgroundTaskId` for Bash and `agentId` for an asynchronous Agent (formerly `Task`).

Pass either `--secs` or `--clear`. `--secs` accepts a positive integer or `-1` and rejects `0` and other negative values. A positive duration has no separate time limit and holds no-output warnings during the declaration. `--secs -1` discards the warnings and has no automatic expiry. A task-specific declaration ends when the plugin detects that task has finished. Use `--clear` to end a declaration immediately. Without `--task`, `--clear` ends every declaration on the Surface.

`claude-quiet-released` fires when a declaration with held no-output warnings expires, its task ends, you clear it, or you change the same scope to `-1`. A parent Surface with the notification hook registered gets one line in its completion log for each released declaration. Clearing several declarations at once can produce several lines. A Codex parent conversation does not register this notification hook.

State and error notifications still arrive during a declaration. When the Claude plugin treats an error as a notification, it ends every declaration on that Surface. When the parent’s completion log records the error, any held warnings go at the end of that line and `claude-quiet-released` does not fire. If the plugin detects error text and emits only `claude-error` while output continues, that event alone leaves the declarations in place.

To get hooks that recognize Monitor, run `tasty claude install` again and start a new Claude Code process. If an older hook reports Monitor as shell work, the child keeps waiting and a no-output notification may be sent.

A supported Codex parent conversation receives a result reference when the child’s response ends. Use the event ID in that reference with `tasty codex result` to read the answer. See [Automatic delivery to a Codex parent](#automatic-delivery-to-a-codex-parent) below for connection requirements and supported paths.

The same completion log also receives [queue arrival notifications](cli-reference.md#passing-messages-between-surfaces-queue) as lines starting with `[queue] `. Claude Code with the completion notification mod enabled receives these lines as prompts and wakes up, so there is no need to keep Monitor or repeated polling running to wait for queued messages.

### Receive automatically in Claude Code

After updating Tasty, run `tasty claude install` again and start a new Claude Code session. It installs the notification mod and its duplicate-prevention plugin alongside the existing hooks, preserving other hooks and plugin paths. The mod uses the API bundled with Claude Code2.1.307. Real model-turn acceptance is a separate check; a usage limit or authentication error is not success.

The active mod watches its own completion log from session start. When Claude is busy, its plugin-origin notification is queued for a separate turn after the current turn. New sessions skip old log content; a mod reload resumes its saved cursor. A notification queued while the mod reloads is normally still delivered once, and a short notice may say a second copy was skipped. Rarely, if the duplicate-prevention plugin itself restarts mid-delivery, the same notification can arrive twice, but it is not lost. This applies to Claude sessions started after the install. Retention can discard unread lines. A status notification does not prove task success.

In that Claude's Bash, `TASTY_CLAUDE_NOTIFY_MOD` should match its surface number. Do not also arm Monitor: both consumers send notifications. Skip Monitor in personal instructions or skills only for a session with this matching marker; Tasty does not edit those files. Remove the integration with `tasty claude uninstall`.

### Receiving through Claude Code's Monitor

Use Monitor only when the parent Claude Code does not support or has not activated the mod. Subscribe before the first spawn/tell and check the child list immediately after subscribing.

When reading the log directly with Monitor to wait for completion, identify lines starting with `[queue] ` as queue arrival notifications and do not treat them as completion.

```text
Monitor({ command: "tail -n0 -F \"$TASTY_PARENT_HOME/notify/$TASTY_SURFACE_ID.log\"", timeout_ms: 1800000 })
```

Monitor expires after at most 30 minutes. When you get the expiry notice, subscribe again with the same command, then check child states once with `tasty claude children`. The list includes Codex children too (`tasty codex children` shows the same children). That way you do not miss a child that finished while the subscription was down.

Log messages follow the app language. Claude and Codex children record notifications one line at a time in the same file. See below for when Tasty clears logs at startup. Reading a log without Monitor does not provide automatic resumption or permanent storage.

Before writing a new line, if the file is already **256 KiB** or larger, Tasty empties the whole file and then writes. It does not keep the last part, so unread notifications are lost too. Adding a line or concurrent writes can take it beyond that size. When it empties the file, it normally raises the `retention_start` total below by the number of bytes discarded. If other children are writing at the same time and Tasty can't get its turn to clean up in time, it empties the file without raising the total, so notifications lost then can't be detected from the total either. There is no time or file-count limit. Closing a tab leaves its log in place, subject to the startup cleanup rules below.

If you read logs directly and resume later, also keep track of `retention_start` in the adjacent `<number>.log.meta` file. It counts bytes discarded when the file is emptied because of the size limit. Compare it with your saved read position to detect a gap. Errors when emptying the file or writing metadata can leave losses out of that total. Monitor subscriptions do not need to read this metadata file.

On a fresh start, just before writing the port file, Tasty deletes the completion logs and their metadata files from `notify/` in the data folder. Files can remain if cleanup fails.
Tasty skips cleanup if the file specified with `--port-file` is in a folder other than the data folder.
If a GUI relaunch with the same data folder exits before starting a new instance, it leaves the completion logs in place. This includes a released GUI build that exits after forwarding the request or showing a notice when forwarding fails, and a development GUI build that exits after showing the lock error screen.

If you start a headless build with the same data folder as a running Tasty, the second process retries the folder lock for up to two seconds at startup. If the lock is still held, it exits before opening the host log, cleaning up completion logs, writing the port file, starting webhooks or plugins, or saving settings. It writes these three lines to standard error (stderr) in the language configured for Tasty and returns exit code 1. The second line contains the actual data folder path.

```text
Data folder already in use
Another Tasty is already using this data folder: <data folder path>
Use the Tasty that is already running, or start this one with a different TASTY_HOME.
```

In this case, the second launch leaves the completion logs and `.log.meta` files in `notify/`, the port file, and the host log in place. The second launch leaves existing CLI connection targets and completion notification routes in place. This also applies when the first instance is a GUI build. The headless launch does not forward a request to the running Tasty.

Startup continues if Tasty cannot locate the data folder or cannot open or lock the lock file. Files in the data folder may change during startup, and the process may still end with an error.

To run two copies of Tasty at once, give each its own data folder with `TASTY_HOME`.

### Automatic delivery to a Codex parent

Even when Tasty starts from the desktop, it automatically uses the Codex executable and search path available to the calling conversation. You do not need to specify an executable path or a result destination for each `spawn` or `tell`.

When you run `tasty codex spawn` (or `tell` or `respawn`) inside a Codex conversation, the child's result returns to that
conversation each time the child finishes a response. There is no separate setup command.

```sh
tasty codex spawn --workspace workers --cwd ~/proj --sandbox read-only \
  --prompt "Review the diff that was just committed"
```

The parent conversation receives a short reference message like the one below. The child's answer itself is not included.

```text
[tasty] A child agent reported a turn boundary. provider=codex status=turn_ended event=<event ID>. ...
```

The parent reads the result with the command in the message.

```sh
tasty codex result <event ID>
```

- Only the conversation that received the result can read it. Reading it any number of times does not delete it.
- The result is recorded after the child Codex has actually finished the turn, with the last answer of that turn. If another Stop hook makes the response continue, you get the last answer, not an intermediate one.
- `status` tells how the response ended, not whether the work went well: `turn_ended` (the response ended), `interrupted` (the user stopped it), `exited` (the session ended; a child that only starts a new conversation with `/new` in the same terminal has not exited), or `turn_failed` (it ended with an error).
- An answer over 1 MiB is cut and marked with `body_truncated`.
- If the same response is reported twice, it is delivered once.
- A result that could not be sent because the shared Codex server was briefly unreachable is sent again at growing intervals (up to one minute). After twelve failures, it is sent again when that conversation's next result arrives or when Tasty restarts.
- Results are kept for 30 days after delivery finishes and then deleted.

A parent can receive results in two cases.

- The parent is a Codex started through Tasty's launch commands. If the parent Codex is closed for a while, the result is kept and sent when that conversation opens in Tasty again. If you start a new conversation with `/new` or switch back to another conversation in the same terminal, the conversation that is running receives results from then on.
- The parent is a Codex outside Tasty, and that conversation is open in your shared Codex server.

Otherwise, Tasty does not create the child and shows an error saying the parent cannot receive results. A Claude Code parent receives through the [completion log](#4-receiving-completion-notifications).

A Codex conversation manages only the children it created; a new conversation started with `/new` in the same terminal cannot list or close the children of the previous one either. A `tell` to another parent's child, or naming another parent with `--surface`, is refused. If Claude Code or a plain terminal sends a new instruction to the same child, later results no longer return to the original Codex conversation, including the result of a response that had not finished or been confirmed at that moment. Results that already returned can still be read.

If the children of a Codex conversation are spread over several workspaces, name one of them with `--workspace` for `children`, `broadcast`, `kill` and `respawn`. A request reaches only the children in the window that holds that workspace, so send one request per window when the children are in several windows. You do not need it when all children are in one workspace or when the command targets one child.

### Running Claude children from a Codex conversation

When you run `tasty claude spawn`, `tell`, `children`, `broadcast`, `kill`, or `respawn` inside a Codex conversation, the parent is found automatically. You don't need `--surface`, and a surface that belongs to another conversation is refused. The Codex plugin must be installed and enabled; without it the command ends with an error instead of falling back to another parent.

```sh
tasty claude spawn --workspace workers --cwd ~/proj --prompt "Run the tests"
tasty claude tell "Run clippy too this time" --surface 57   # you still name the target child
```

When the child Claude finishes its response, the answer goes back to the original Codex conversation. If a Stop gate made the response continue, or the child is waiting for background work, nothing is sent; the result is sent once, when the response really ends. Tells merged into one response come back as one result. A returned result means the response ended, not that the work is correct. A response that ended on an API error and a child that exited mid-response are reported with that status.

Responses after a `/clear` or `/resume` in the child still go back to the same Codex conversation. If Claude Code starts the new session without waiting for the end notice of the old one, the route continues when the new session starts its next response.

If the child ended and Claude was started again in the same surface, telling that child again from the Codex conversation brings the new run's responses back. If you `tell` or `respawn` the same child from somewhere other than Codex (a plain shell or a Claude parent), its results stop going to the Codex conversation. Results of responses that already ended are still sent.

If a result could not be handed to the Codex plugin, it is kept rather than dropped. It is sent again automatically at growing intervals (up to 5 minutes), and automatic retries stop after a day without success. Sending the same result again still lands in the Codex conversation only once.

```sh
tasty claude codex-returns           # show pending results and their text
tasty claude codex-returns --retry   # put every pending result back in line to be sent now
```

`--retry` also puts back results whose automatic retry stopped, and returns without waiting for the sending. The list it prints can therefore still show the results it just put back; run `codex-returns` again a moment later to check.

When the children of one Codex conversation are in more than one workspace, pass `--workspace` to `children`, `kill`, `broadcast`, or `respawn` to say which workspace's children you mean. Without it the command is refused and lists the candidates. The workspace a child is in now counts, so a child that was restored into another workspace is found where it is now.

### Creating children in an attached remote workspace

If you have not attached yet, use `tasty remote attach --into-gui --workspace <remote ID> --profile <name>` to add a mirror to the running Tasty. To create a remote workspace and attach it, replace `--workspace <remote ID>` with `--new-workspace`; optionally set its name and remote working directory with `--name` and `--cwd`. Tasty opens the SSH tunnel itself without moving focus. Attaching an existing workspace prints two JSON lines, an acknowledgement and a result, and waits up to 90 seconds for the result. It exits with code 1 on failure or if no result arrives in time. The new-workspace form prints the creation result as one JSON line.

In `tasty list workspaces`, find the local workspace ID in the row marked `[mirror]` and use it for `--workspace` in the spawn command below. Do not reuse the remote ID given to attach. Listing alone does not connect a saved row. Spawning in an unconnected saved row starts a connection and waits up to 35 seconds, then runs the request if connected or returns an error explaining why it could not connect. A row you disconnected yourself does not connect automatically; first use `tasty remote connect --workspace <local ID>`. With a session token, `tasty remote attach --into-gui`, `tasty remote connect`, `tasty remote disconnect`, and `tasty remote refusals` need no additional permission, but `tasty list workspaces` requires `surface.read`. Use `tasty remote disconnect --workspace <local ID>` to disconnect while keeping remote work running. Closing a mirror's last surface also closes the remote workspace. See [Working remotely](../remote/attach.md) for connection and close behavior.

If you have attached a Tasty workspace on another computer, pass that workspace's number to `--workspace` to run `tasty claude spawn` or `tasty codex spawn` there. The child runs on the remote computer with that computer's Claude Code or Codex installation, settings, and sign-in, and appears on your side as a child in the attached workspace. Use `tell`, `children`, and `kill` as you would for a local child.

```sh
tasty claude spawn --workspace 7 --prompt "Run the tests"    # 7 is the attached remote workspace
```

- Install the hooks on the remote computer as well (`tasty claude install`, `tasty codex install`), or completions will not come back. Without the Claude hooks, spawn shows a warning.
- Completion notifications arrive in your parent's completion log, and when a Codex conversation is the parent, the replies return to that conversation. A late result still goes to the conversation that gave that instruction.
- When a Claude session or a shell is the parent, the reply text is stored on your side and one line with a result id and the command to read it arrives in the completion log. It comes separately from the state-change line, so wait for the result line after the state line. You do not need to SSH into the remote computer.

  ```sh
  tasty claude remote-results --id 0123456789abcdef   # reply text of a Claude child (for a Codex child: tasty codex remote-results)
  tasty claude remote-results                         # list stored results (without their text)
  ```

  The wording of the result line is translated into Tasty's language setting. For example, in English it reads `[info] surface 12: turn result 0123456789abcdef (turn_ended) is stored. Read it with: tasty claude remote-results --id 0123456789abcdef`, and in Korean `[info] surface 12: 턴 결과 0123456789abcdef (turn_ended)을(를) 저장했습니다. 읽기: tasty claude remote-results --id 0123456789abcdef`. When a script looks for result lines, do not match words such as `turn result` or any hex number in the line; take claude/codex and the id (16 lowercase hex digits) together from the command at the end of the line, `tasty claude remote-results --id <ID>` or `tasty codex remote-results --id <ID>`. For example: `grep -E '(^| )tasty (claude|codex) remote-results --id ([0-9a-f]{16})$'`

  Results stay for 7 days, even after the child is closed. If the parent's session changed or the parent was closed after the instruction, the result is stored without a notice; find it in the list. During a connection failure the same result line can arrive twice; it carries the same id, so reading it again is harmless.
- Only the parent that created a remote child can `tell` it. A `tell` from another parent (including a new Claude conversation started in the same pane) is refused so that replies cannot go to the wrong parent. Spawn a new child for that parent instead. A remote child whose creating parent is unknown, such as one spawned before this rule existed, refuses every `tell`; spawn a new one.
- If the connection drops, Tasty may report that it cannot tell whether the instruction ran. Check with `children` before trying again. If you disconnect and attach again yourself, it is a new connection, and results of instructions sent over the earlier connection are not received.
- Give `--cwd` and `--profile-file` as absolute paths on the remote computer. A relative path, or a path that does not exist on the remote computer, is refused and no child is created.
  If you omit `--cwd`, the child inherits the remote working directory of the selected Surface in the target Pane’s selected Tab when local `general.inherit_cwd` is on, the remote Tasty supports this behavior, and the chosen source is available on the remote. If no source is selected or the remote version lacks this behavior, the remote Tasty uses its own inheritance defaults. Turning inheritance off locally disables it on versions that support this behavior. If the chosen source is no longer in the mirror, the request can fail before a child is created.
- While attached, the user on the remote side cannot `tell`, `kill`, `respawn`, or `reboot` that child. Only the attached side can drive it.
- `respawn` and `broadcast` are not available for remote children.

### Resuming Claude automatically after an API error

When a temporary API error such as a server overload ends Claude's turn, Tasty can send a "please continue" message for you after a short wait so the work carries on. **It is off by default.** Turn it on at **Settings** › **Plugins** › **Claude Code**.

- **Resume automatically after a temporary API error (server overload)** — on/off.
- **Seconds to wait before resuming** — 10 seconds by default. Any value from 1 second to one day (86400 seconds) works, and a value outside that range is moved to the nearest end.
- **Consecutive automatic resumes before giving up** — 5 by default. When failures in a row reach this number, Tasty stops sending and shows one notification.
- Errors that would fail the same way again — rate limits, authentication failures, billing problems — are not resumed.
- If you type something yourself while it waits, nothing is sent. If you pressed any key or pasted anything into that surface after the turn began (there may be a half-written message in the input box), it does not resume.
- The number of automatic resumes is in the surface meta `claude-auto-resume-count`.
- This needs the hooks installed by `tasty claude install`. Run it again after updating Tasty.

## 5. Codex approval policy

`tasty codex spawn/launch/respawn/reboot` accept Codex's approval and sandbox policies as flags.

`launch`/`spawn`/`respawn`/`reboot` do not go through shell `codex` aliases or functions and run Codex installed on `PATH`. Specify approval and sandbox options through the flags below or global settings. The launch command uses sh/bash/zsh and Windows Git Bash syntax.

- **Approval**: `--approval untrusted|on-request|never`. Without a per-call option, Tasty uses the plugin’s global default. If that is unset or **Inherit**, it uses **`never`** so automation does not wait for an approval response. Specify `untrusted` / `on-request` only when a person is beside it to approve.
- **Sandbox**: `--sandbox read-only|workspace-write|danger-full-access`. Without a per-call option, Tasty uses the plugin’s global default. If that is unset or Inherit, it leaves the choice to Codex. `read-only` suits children used for review and cross-checking.
- `--full-auto`: bypasses both approval and sandbox. Cannot be combined with `--approval`/`--sandbox`.
- The global defaults are **Default approval policy** / **Default sandbox mode** at **Settings** › **Plugins** › **Codex**. Per-call flags take precedence.
- `reboot` and Tab restore, which reopen an existing conversation, apply the same policy. If the policy cannot be applied, Codex does not start and the terminal shows the reason.

In environments where nested sandboxes are not possible, such as containers, if specifying `--sandbox` fails with something like `RTM_NEWADDR: Operation not permitted`, use `--full-auto`. This hint is also attached to the completion notification.

### Model and reasoning effort for each child

Use `tasty codex spawn --workspace workers --model gpt-6.1-sol --effort medium --prompt "Run the tests"` to select a model and reasoning effort for one child. Both options are optional; omitting them keeps the existing Codex settings. Global settings, the parent and other children are unchanged. Explicit values remain when restoring the same conversation's tab or using `reboot`.

`--effort` accepts `none|minimal|low|medium|high|xhigh|max|ultra`. Use a model identifier provided by Codex. Codex decides whether the model and effort are supported. Rejection is shown as an error, without automatically switching models.


## 6. Claude permission mode

`tasty claude launch/spawn/respawn/reboot/child-profile` accept the child's permission mode as a flag.

- `--permission-mode acceptEdits|auto|bypassPermissions|manual|dontAsk|plan` — passed straight through to Claude Code.
- **Without a per-call option, Tasty uses the plugin’s global default.** If that is unset or **Inherit**, no permission-mode flag is added and the existing Claude Code settings apply. Tasty does not automatically switch it to a mode that skips approval.
- If a child pausing for approval would break an unattended run, name the mode you want on that call. A paused child’s state is also delivered through the configured [receiving channel](#4-receiving-completion-notifications).
- The global default is **Default permission mode for child sessions** at **Settings** › **Plugins** › **Claude Code**. It defaults to **Inherit** (no flag), and per-call flags take precedence.
- If the settings JSON behind `--profile` / `--profile-file` sets `permissions.defaultMode`, it cannot be combined with `--permission-mode` — the two decide the same thing, so you get an error asking you to pick one.
- A mode given to `reboot` / `child-profile` applies **to that restart only**. It is not carried over when the tab is restored later.

<a id="6-restarting-a-session-reboot"></a>

## 7. Restarting a session (reboot)

After changing hooks or settings, relaunch the agent with the same session.

```sh
tasty claude reboot --surface 57 --delay 5
tasty codex reboot --surface 58
```

After the specified delay, Tasty stops the process and resumes the same session. When an agent calls this on **itself**, it should make this its last action of the turn, since stopping the process interrupts any remaining response. Restarting a child does not interrupt the parent's response.

A successful `tasty codex reboot` reply means the restart was scheduled. Check the plugin log (`tasty plugin logs com.tasty.codex`) to see whether it finished. If you start Codex again in the same terminal while it waits, the restart stops without typing into that Codex.

<a id="7-claude-session-profiles-and-the-stop-gate"></a>

## 8. Claude session profiles and the Stop gate

Claude Code reads hooks only once, at startup. To attach extra hooks and permissions to a specific session only, register a profile and pass `--profile` at launch.

```sh
tasty claude profile-register strict --file ./strict.json   # register a settings JSON under a name
tasty claude profile-list
tasty claude spawn --workspace w --profile strict           # applies to this child only
tasty claude reboot --profile strict                        # carried over to later restarts too
tasty claude child-profile --child 0 --profile strict       # attach persistently to a child
```

Use a **Stop gate** to have an agent review a checklist before finishing its response. Enable the built-in `continue-checklist` gate and connect it to the session.

```sh
tasty claude checklist-enable                               # turn the gate on (checklist-disable turns it off)
tasty claude checklist-status                               # check whether it is on now
tasty claude spawn --workspace w --profile continue-checklist
```

`checklist-enable`, `checklist-disable` and `checklist-status` take `--gate <name>` to target another registered gate (default `continue-checklist`). To see whether every gate is on at once, use `tasty claude gate-list`.

- If the agent puts `[[TASTY-CHECKLIST-DONE]]` at the end of its response it passes; otherwise it receives the checklist again. When the round limit (default 3) is reached it passes automatically.
- The limit is **Default gate round limit (used when a gate sets none)** at **Settings** › **Plugins** › **Claude Code**.
- To create your own gate: `tasty claude gate-register <name> --body-file <file> [--sentinel <string>] [--rounds N]`. The body must contain the sentinel string. Check with `gate-list` / `gate-show`.

## Troubleshooting

- **No completion notification arrives** — check the child CLI’s hook installation and execution, then [receiving setup](#4-receiving-completion-notifications). For a Claude Code parent, check the notification mod marker and delivery; check Monitor only when the mod is unavailable. Hook delivery failures are recorded in `~/.tasty/hook-failures.log`. Plugin logs: `tasty plugin logs com.tasty.claude --follow`.
- **`reboot` fails with "claude-session-id meta not set"** — the session-start hook failed to record the session ID. Set it directly with `tasty surface-meta set --key claude-session-id --value <session ID>`.
- **The child is not spawned and you get an "occupied" error** — the target Workspace is being attached from a remote, or is a mirror. Use another Workspace.
- **`kill` is refused with a "hard-occupied" error** — a remote user is attached to the Workspace that holds that child. The child relationship and its Tab stay as they are. Run `kill` again after the remote side disconnects or you release the hold with Force detach.
- **Codex does not start and says "app-server could not start"** — Tasty could not start the dedicated Codex server for that terminal. Check that `codex app-server --help` runs in the same terminal. This feature was checked against Codex CLI 0.154.0.
- **Results do not reach a Codex parent** — check that the Tasty hooks are approved in Codex's `/hooks` and that you spawned the child inside the Codex conversation. If you started the parent by typing `codex` yourself, that conversation must be open in your shared Codex server.

<a id="what-to-read-next"></a>

## Keep exploring

- [Task workflows](tasks.md) — Running spawn and tell as one dependency graph.
- [Hooks, notifications, and webhooks](hooks-notifications.md) — Completion notices and approval gates.

Reinstalling the Codex integration also registers SessionEnd. When the current execution ends, the completion wait for that task ends with it.
