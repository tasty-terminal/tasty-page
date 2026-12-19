<!-- source-hash: 99067a864910 -->
<a id="task-dag"></a>

<a id="task-workflows-dag"></a>

# Task workflows

Register tasks and connect their dependencies to run steps in the required order. Start with one task using `task-run`, `task-create`, and `task-await`, then add ordering and failure handling.

Create and manage tasks with the `tasty` CLI. If you are new to it, follow [Starting the runner](#starting-the-runner), [Creating a task](#creating-a-task) and [Checking the result](#checking-the-result) to run one task end to end with `task-run`, `task-create` and `task-await`. Read the later sections on ordering, passing results, branching and synchronisation when you need them. To follow them in the app, see [Watching progress](#watching-progress).

Pass the task's workspace as `--workspace` in each command (the older `--workspace-id` is still accepted). The command uses that workspace even while you are viewing another one.

## Starting the runner

You can create tasks, but nothing runs while the runner is off. Start it once per Workspace.

```sh
tasty agent task-run --workspace 2 --action start
tasty agent task-run --workspace 2 --action status
tasty agent task-run --workspace 2 --action stop
```

The runner wakes when work arrives or a command finishes. If you stop and restart only the runner while Tasty stays open, it can collect the saved result of a `run` command that finishes after the runner resumes. If the result is unavailable, the task shows `unknown`.

`stop` returns as soon as it accepts the stop request. The runner stops dispatching new tasks and finishes any dispatch, status check, or postprocess cleanup already in progress. There is no fixed upper bound on how long stopping takes. During cleanup, `status` returns `state: stopping`, and `start` does not launch another runner. To start the runner again, wait until `status` returns `state: stopped` before running `start`.

Restarting Tasty does not start the runner again automatically. The tasks themselves are still there, so `start` again and it picks up where it left off. A task that was waiting for an external completion signal before the restart is not finished by that signal afterwards; once its wait time runs out, a running runner ends it as a timeout failure. When the runner is stopped, the runner pill on the workflow screen says so, and hovering it shows the command that starts it again. In a workflow tab that command is also spelled out on the header line.

## Creating a task

```sh
BUILD=$(tasty agent task-create --workspace 2 --name build \
  --command '{"kind":"run","command":["cargo","build"]}' | jq -r .id)
```

Creating one returns a task ID. Use that ID to define dependencies and to query state.

| Command kind | What it does |
|---|---|
| `run` | Runs the specified command. It is a background process that does not occupy a terminal, and it carries up to the last 64KiB each of standard output and standard error in the result. Interactive programs do not fit here. It gets the environment Tasty was started from, with the exceptions below the table |
| `custom` | Turns one of Tasty's own actions into a task. Things that create a terminal, such as spawning a child agent, belong here. When the action is waited on separately until it finishes, a task sent in a graph keeps the first acceptance reply in the result's `raw.accepted`, apart from the final reply |
| `reduce` | Merges the results of several tasks into one |
| `wait_barrier` | Waits until all the signals have gathered at a barrier |
| `agent` | Sends one instruction to an agent session such as Claude or Codex and takes its answer as the result. See [Asking an agent and taking its answer as the result](#asking-an-agent-and-taking-its-answer-as-the-result) below |

You can also pull the command JSON out into a file and pass it as `--command @build.json`.

For a `custom` task that checks completion periodically, set `poll.interval_ms` to choose the interval (500ms by default). The first check is immediate; later checks wait that long after the previous request finishes. Tasks waiting on the same target check separately. A busy runner may check later, but does not issue missed checks in a burst. If you set `poll.timeout_ms`, the runner checks the deadline even before the next request is due. Starting the runner again after a restart resumes checking with the saved interval and deadline, without sending the original execution request again. An interval of 0ms allows one check each time the runner advances.

A single task definition (command, metadata, result types and so on) can be up to 768 KiB as JSON (less if the memory entry size limit is set below 1 MiB). A larger one is refused with an error and no task is created. Keep large data in a file and pass its path. If the outputs of earlier tasks filled in just before a run would push a task past this size, that task fails without running.

A `run` command, the postprocess command below and a reducer that merges results with a shell command get the environment Tasty was started from. If you started Tasty inside Claude Code, the variables that point at that session are not passed on (the same as in the terminal). If you started Tasty from another Tasty's terminal, `TASTY_SESSION_TOKEN`, `TASTY_SURFACE_ID`, `TASTY_PARENT_HOME` and `TASTY_AGENT_ID`, which point at that Tasty, are not passed on either, so a `tasty` call inside the command reaches this Tasty.

## Checking the result

```sh
tasty agent task-await --workspace 2 --id "$BUILD"   # wait until it finishes (up to 10 minutes by default)
tasty agent task-get --workspace 2 --id "$BUILD"     # look at the state and result again
```

When `outcome` in the `task-await` reply is `terminal`, the task has finished; whether it succeeded is in `state`, `succeeded` or `failed`. `timed_out` (the wait ran out) and `not_found` (no such task) also exit with status 0, so do not judge by the exit status alone. The exit code and output of a `run` task are in the reply's `result`. Wait-time options are in [Waiting and fixing up](#waiting-and-fixing-up).

That is the basic flow for running one task and checking its result. The sections below are the advanced steps: chaining several tasks in order, passing results, and branching.

## Order and failure handling

```sh
TEST=$(tasty agent task-create --workspace 2 --name test \
  --command '{"kind":"run","command":["cargo","test"]}' \
  --depends-on "$BUILD" --on-failure abort | jq -r .id)
```

Every task listed in `--depends-on` has to finish before this task becomes ready. A graph that would form a cycle is rejected at creation time.

| Failure policy | Meaning | Where you attach it |
|---|---|---|
| `abort` (default) | If a task it depends on fails, this task is skipped. Everything below it is skipped too | The depending side |
| `continue_downstream` | This task runs even if a task it depends on failed | The depending side |
| `fallback:<task ID>` | If this task fails, that task is woken up instead | The side that can fail |

It is easy to get the placement wrong. `abort` and `continue_downstream` have to be attached to the **following** task for them to count toward that task's readiness decision, while `fallback` has to go the other way, on the task that **can fail** itself. Using a policy on the wrong task will not give you the intended failure handling.

If Tasty is too busy to answer a `custom` task's request in time, the task does not fail right away. A late status check is asked again on the next check, and a request that expired before it ran is sent again. A request that had already started running (such as starting a child agent) is not sent again, so it does not run twice; Tasty waits for its late answer instead. If that answer never arrives (for example, the app restarted in the meantime), the task becomes `unknown` rather than failed. Check whether the request took effect (did the child start?) and then retry or cancel it.

A task used as a fallback has to be created before the main task. To stop the runner from running it first in the meantime, create the fallback with `--reserved-for-fallback`. The reservation prevents it from running before the main task is created. Once linked, it continues waiting until the main task fails and activates the fallback.

## Passing results from earlier tasks

`--depends-on` only ties order together. To pass an earlier task's result as a later task's **input**, use a placeholder.

```
${task.<task ID>.output}          the whole result
${task.<task ID>.output/stdout/text}   one value inside the result
```

The real value goes in that spot when the task is dispatched. Use it for values you cannot know at creation time and that are only settled by running — a flow that spawns a child agent and then talks to that child, for instance. The task you reference must be listed in `--depends-on`, otherwise creation is rejected. The shape of the value is preserved. A string that is nothing but a single placeholder turns into a number if the value is a number.

## Sending a typed group of tasks at once

To fix the types of results too, bundle tasks into one graph and send it. The whole graph is checked first, so if anything is wrong no task is created and the error says which spot in which task is wrong. No task runs before every task exists. One graph holds up to 1000 tasks; split larger sets into several graphs.

```sh
tasty agent task-graph-submit --workspace 2 --graph @graph.json --dry-run   # check only
tasty agent task-graph-submit --workspace 2 --graph @graph.json
```

```json
{"contract_version": 2,
 "tasks": [
   {"id": "build", "command": {"kind": "run", "command": ["cargo", "build"]}},
   {"id": "report", "command": {"kind": "run", "command": ["notify"]},
    "input_schema": {"type": "object", "fields": {"code": {"type": "int64"}}},
    "bindings": {"code": {"from_task": "build"}},
    "input_mapping": {"args": ["/code"]}}]}
```

You choose each task's `id`. `bindings` say where inputs come from: a fixed value (`literal`), one value from an earlier task's result (`from_task` with `pointer`), or whichever of a task and its fallback ran (`one_of`). Types that do not fit are rejected when you send the graph. Values go only where `input_mapping` says. `args` appends them to the command one argument each, and `stdin: true` writes the whole input as JSON to standard input. A `wait_barrier` task can take the name of the barrier to wait on from its input with `"barrier": "/<field>"`; leave `name` out of the command then. `$(...)` or spaces inside a value are never interpreted again. The values actually passed are in the task's `input_snapshot`. Tasks in such a graph do not use the placeholders above.

To hand an existing file to a `run` task, put `{"file": "/<field>"}` in `args`. The string in that field is the file's path, and the path is appended to the command as an argument. Just before the task runs, Tasty checks that it can read the file; if the file is missing or unreadable, the command does not run and the task fails at the input stage. A relative path is accepted only when the command has a `cwd`, and is taken from there. Tasty never creates or deletes the file, so preparing and removing it is up to the tasks around it or your script. The script below writes a diff to a file, passes it to a checker, and removes it at the end even if the check fails.

```sh
#!/bin/sh
# lint-diff.sh <workspace id>
set -eu
diff_file=$(mktemp)
git diff > "$diff_file"
tasty agent task-graph-submit --workspace "$1" --graph "$(cat <<JSON
{"contract_version": 2, "tasks": [
  {"id": "lint", "command": {"kind": "run", "command": ["my-lint", "--diff"]},
   "input_schema": {"type": "object", "fields": {"diff": {"type": "string"}}},
   "bindings": {"diff": {"literal": "$diff_file"}},
   "input_mapping": {"args": [{"file": "/diff"}]},
   "on_failure": {"kind": "continue_downstream"}},
  {"id": "cleanup", "command": {"kind": "run", "command": ["rm", "-f", "$diff_file"]},
   "depends_on": ["lint"]}]}
JSON
)"
```

To run a task's result through another command (a judge or summary tool, say) and use that as the result, add `postprocess`. When the main work succeeds, the command runs and its standard output becomes the task's result.

```json
{"id": "judge",
 "command": {"kind": "run", "command": ["make-draft"]},
 "output_schema": {"type": "enum", "values": ["pass", "revise"]},
 "postprocess": {"command": ["judge-cli", "--json"],
                 "stdin": {"draft": {"from": "raw", "pointer": "/execution/stdout/text"}},
                 "stdout": {"pointer": "/verdict"},
                 "timeout_ms": 120000,
                 "retry": {"max_retries": 1}}}
```

- The command runs as is, without a shell. If you need one, write it out, as in `["sh", "-c", "..."]`. Sign-in uses the environment Tasty was started from. If you started Tasty inside Claude Code, the variables that point at that session are not passed on (the same as in the terminal). If you started Tasty from another Tasty's terminal, variables such as `TASTY_SURFACE_ID` that point at that Tasty's terminal are not passed on either.
- `stdin` sets the fields of the JSON written to standard input. `from` is `input` (the task's input) or `raw` (the main work's result), and `pointer` picks a value inside it.
- By default standard output must be exactly one JSON value. With `"stdout": {"format": "text"}` the text is taken as is. Progress logs sent to standard error stay out of the result.
- `cwd` sets the postprocess command's working folder. If omitted, it is the main work's `cwd`, or failing that, the folder Tasty was started from.
- `timeout_ms` is required. When it runs out or the task is cancelled, the command and the processes it started are stopped.
- With `retry`, a failure reruns only the postprocess that many times; the main work does not run again. `max_retries` is 1 to 10, and `delay_ms` sets how long to wait before running it again (default 0, at most 3600000). Once the retries are used up, the task fails and the tasks after it follow their failure policies as for any failure. There is no way to rerun only the postprocess. To try again, rerun the task from the main work with `task-retry`.
- While a task with declared types runs, its step appears at the end of its `task-list` line and on the `phase:` line of `task-get`. During the main work it is `executing`.
- A postprocess goes on `run` and `custom` tasks. It can't be added to `reduce` or `wait_barrier` tasks.
- A step change sends no event. If you need a signal at some point, add a `run` task after that task, such as `["tasty", "notify", "build finished"]` or a `curl` call to a webhook.
- Until the postprocess finishes, the task shows as running and the next tasks wait. `task-get` shows `phase: postprocessing (run 1)` on the line after `state: running` (`phase: retry_wait (run 2)` while it waits to retry).
- If the postprocess fails, the `state` line in `task-get` gives the reason. The lines under it give the last run's cause and exit code, such as `postprocess: run 2 failed (nonzero_exit), exit_code 3`, and the causes of the runs that were retried (`postprocess retried after: ...`). If the postprocess result is too large to store, a successful postprocess is kept as a success without the main work's response in the raw result of `task-get`. If it is still too large, or the run failed, the cause is `result_too_large` and the postprocess is not run again, even if retries are left.
- Quitting Tasty normally while a postprocess is running stops the postprocess. After the restart the postprocess is not run again and the task fails. Stopping the runner (`task-run --action stop`) ends a postprocess the same way, and the task shows as running until you start the runner again. On macOS, if the postprocess command has already exited when Tasty cleans up, processes it started may stay running. To try again, rerun the task with `task-retry`.
- On Linux and macOS, if Tasty exits unexpectedly, the entire process group of the postprocess command typically receives `SIGTERM`. Usually, any processes still in the group after 5 seconds are forcibly stopped. Processes that leave the group are outside the scope of this cleanup. If group cleanup is unavailable, the signal does not reach the group as a whole, so processes in the same group may stay running. This `SIGTERM` is not sent when Tasty handles cleanup after normal completion, cancellation or a timeout. On Windows, if Tasty exits unexpectedly, the processes in the postprocess's job object exit with it.
- On restart, Tasty uses the saved postprocess result if there is one. On Linux and macOS, the command may still be running if you restart during the 5-second grace period. If no result was saved and Tasty can confirm the same postprocess command is still running, the task stays running and keeps any resources it already holds (semaphores or leases). After you start the runner again, it waits for that command to end, then marks the task as failed and releases its resources. If no result was saved and Tasty cannot confirm on restart that the same command is still running, it marks the task as failed and releases its resources without waiting for any remaining child processes. In both cases, `task-get` shows `outcome_unknown` as the postprocess failure cause, and the postprocess is not retried automatically. A task still waiting to start or retry its postprocess keeps its resources. Its postprocess runs as scheduled once you start the runner again.

While Tasty runs on [temporary memory](cli-reference.md#memory-shared-between-agents) because it could not open its memory file, a graph would not survive a restart, so sending it as is gets refused. For a graph that may be lost on restart, add `"durability": "best_effort"`.

### Choosing the next task from a result

Give a task `transitions` and it picks which tasks run next from its result. In the example below, `review` runs only `ship` when its verdict is `pass`, only `fix` when it is `revise`, and only `human` otherwise.

```json
{"id": "review", "command": {"kind": "run", "command": ["review-tool"]},
 "output_schema": {"type": "object", "fields": {
   "verdict": {"type": "enum", "values": ["pass", "revise", "review"]}}},
 "transitions": {
   "cases": [
     {"when": {"compare": {"path": "/verdict", "op": "eq", "value": "pass"}}, "to": ["ship"]},
     {"when": {"in": {"path": "/verdict", "values": ["revise"]}}, "to": ["fix"]}],
   "otherwise": ["human"]}}
```

- A condition compares one spot in the result (`path`) with a value (`compare`: `eq`, `ne`, `lt`, `le`, `gt`, `ge`) or checks that it is one of a list (`in`). Combine them with `all`, `any` and `not`. Conditions that do not fit the result's type are rejected when you send the graph. Decimals are compared only as ranges.
- In a `reduce` task that gathers results (strategy `all`), add `"input": "<input task id>"` to a condition to read that input task's result, in that task's result type, instead of the gathered result.
- By default exactly one condition may hold. If two hold, the task ends as failed. To run every match, add `"mode": "all_matches"`.
- Always say what happens when nothing holds: tasks to run (`otherwise`) or run nothing (`"no_match": "finish"`).
- Tasks that were not chosen, and tasks reached only through them, end as "not selected", not as failures. A task where branches meet waits only for the branches that ran. If a branch that ran fails, that failure still passes on.
- Taking a required input from a branch that may not run is rejected when you send the graph. If each branch produces the value in a different task, take it with `one_of`. If the value may be missing, make the input field optional or give it a default.
- A task's `route` shows the tasks it chose, and a task that was not chosen shows why in `skip`. When every task succeeded or was not selected, the workflow shows as succeeded. A failed task whose fallback succeeded in its place does not make the workflow fail.
- When one branch fails, the workflow still shows an in-progress state (running, ready or waiting) while another branch can go on. A task whose result became unknown (`unknown`) only moves on after you retry or cancel it, so it does not count as in progress. When everything has finished, a workflow where some branch succeeded all the way to its last task is `partially_failed`, and one with no such branch is `failed`. A single line of tasks where only the early tasks succeeded and the last one failed or was skipped is `failed`. A last task that failed but whose fallback succeeded in its place counts as a success. This appears as `rollup_state` in `agent workflow-list`, and the workflow list and the workflow tab show it with the `◒` mark and the label **Partially failed**.

### Asking an agent and taking its answer as the result

An `agent` task sends one instruction to an agent session such as Claude or Codex and takes the answer as the task's result. The result can feed the next task's input or the branch conditions above.

```json
{"id": "review",
 "command": {"kind": "agent", "provider": "claude", "workspace_id": 2,
             "session": {"kind": "existing", "surface_id": 12},
             "instruction": "Review the changes on this branch",
             "timeout_ms": 1800000},
 "output_schema": {"type": "enum", "values": ["approve", "revise"]}}
```

- `provider` names the plugin that runs the session: `claude` for the Claude plugin and `codex` for the Codex plugin. Other plugins that support agent tasks use their own name. If that plugin is not installed or is turned off, creating the task is refused with the reason. If you turn the plugin off after creating the task, the task fails when it runs.
- The `workspace_id` in `command` is the workspace a new session opens in. `task-submit` hands the value to the workspace the task lives in, and the guidance appended to the instruction carries that number.
- With `session` set to `{"kind": "new", "parent_surface": <surface>}`, a new session starts under that surface and gets the instruction. Add `"cwd": "<path>"` to set the new session's working folder. With `{"kind": "existing", "surface_id": <surface>}`, the instruction goes to a session that is already open.
- An open session gets the instruction only when it is idle. If you are talking to it, the task waits until you finish, so the conversations do not mix. A one-line marker for that run is added to the end of the instruction, and only a turn started with that marker counts as the task's turn. Tasks that use the same session run one after another.
- Without a result type, the last answer of the turn becomes a string result.
- If the Claude session has a Stop gate, the turn does not end while the gate keeps the response going. The task finishes with the last answer after the gate lets the response end. If you need the first answer to the instruction, set a result type and have the agent hand it in with `task-submit`.
- With a result type, as in the example, the agent has to hand in a value with `tasty agent task-submit`. How to do that, the type and a token used only for that run are added to the end of the instruction. A value with another token is refused, so a value handed in by mistake for another task or an earlier run does not get mixed in. The value is checked right away and becomes the result when the turn ends. A verdict such as `revise` is a successful result.
- A task that takes input adds `"input_mapping": {"input_block": true}`. The input is appended to the instruction as JSON.
- The task fails when the turn ends without an answer, the turn ends with an error, the session ends, or `timeout_ms` passes. `task-get` shows which one happened. When the turn ends without the value being handed in, the first 2000 characters of the turn's last answer stay in the failure record.
- While the agent waits for input such as a permission prompt, the task stays running and `task-get` shows a `phase: awaiting_input` line and a line like `agent session: claude surface 12, awaiting input since …`.
- When Tasty is busy and the reply to an instruction sent to an open session comes late, the instruction is not sent again. The task waits for the late reply so the same instruction does not arrive twice, and sends it again only when it certainly was not sent yet. If it can no longer tell whether the instruction was sent, the task becomes `unknown` rather than failed. Check whether the session got the instruction, then retry or cancel the task.
- Finishing or cancelling the task does not close the session. If Tasty restarts, running agent tasks fail. A task that was waiting for the reply to its instruction becomes `unknown`.
- Other tasks keep going while a new session is starting. If a new session does not come up within 30 seconds, the task fails. A session that comes up later is closed by the task. Cancelling the task while it waits also closes a session that comes up later. A session that was already open is never closed. If Tasty restarts while the task waits, the task becomes `unknown`.
- When Codex runs in a sandbox that blocks the network, `task-submit` cannot reach Tasty, so a task with a result type fails. Tasks without a result type (the last answer is the result) are not affected.
- To deliver the result of an existing task to a Codex parent automatically, see [Automatic delivery to a Codex parent](claude-codex.md#automatic-delivery-to-a-codex-parent).

### Example: implement, review, branch on the verdict, and meet again

This graph puts the features above together. `implement` hands out a sentence describing its change, and `review` takes that sentence as input and returns a verdict with a confidence. A `pass` with confidence 0.9 or more goes to `ship`, a `revise` with confidence 0.9 or more goes to `fix`, and anything else goes to `human_review`. The three branches meet again at `report`. Replace `make-change`, `review-tool` and the rest with your own tools. To hand the work to an agent, use the `agent` task above instead.

```json
{"contract_version": 2,
 "types": {"ReviewResult": {"type": "object", "fields": {
   "verdict": {"type": "enum", "values": ["pass", "revise", "review"]},
   "confidence": {"type": "float64", "min": 0, "max": 1}}}},
 "tasks": [
  {"id": "implement", "command": {"kind": "run", "command": ["make-change"]},
   "output_schema": {"type": "string"},
   "postprocess": {"command": ["summarize-tool"], "timeout_ms": 10000,
                   "stdin": {"text": {"from": "raw", "pointer": "/execution/stdout/text"}}}},
  {"id": "review", "command": {"kind": "run", "command": ["review-tool"]},
   "input_schema": {"type": "object", "fields": {"summary": {"type": "string"}}},
   "bindings": {"summary": {"from_task": "implement"}},
   "input_mapping": {"args": ["/summary"]},
   "output_schema": {"ref": "ReviewResult"},
   "transitions": {"cases": [
     {"when": {"all": [{"compare": {"path": "/verdict", "op": "eq", "value": "pass"}},
                       {"compare": {"path": "/confidence", "op": "ge", "value": 0.9}}]}, "to": ["ship"]},
     {"when": {"all": [{"compare": {"path": "/verdict", "op": "eq", "value": "revise"}},
                       {"compare": {"path": "/confidence", "op": "ge", "value": 0.9}}]}, "to": ["fix"]}],
     "otherwise": ["human_review"]}},
  {"id": "ship", "command": {"kind": "run", "command": ["ship-tool"]}},
  {"id": "fix", "command": {"kind": "run", "command": ["fix-tool"]}},
  {"id": "human_review", "command": {"kind": "run", "command": ["notify-reviewer"]}},
  {"id": "report", "command": {"kind": "run", "command": ["report-tool"]},
   "depends_on": ["ship", "fix", "human_review"]}]}
```

When `review` returns `pass` with confidence 0.95, `task-get` shows:

```text
state: succeeded
route: ship
attempt: review#1
revision: 7
input: summary <- implement (attempt implement#1)
output: {"confidence":0.95,"verdict":"pass"} (from postprocess.stdout.json)
```

- The `input:` line tells you which run of which task the value came from, and the `output:` line tells you where the result came from. A task that ended without a result shows `output: none`, with the failing stage and reason on an `error:` line.
- `fix` and `human_review` end with `skip: branch_not_selected`, and `report` waits only for `ship`, which ran, and succeeds.
- If `review` fails, the three branches and `report` are all skipped, and the cause shows as in `skip: upstream_unavailable (review failed)`.
- `revision` grows each time the task's record is saved. Use it to tell which of two reads of the same task is the later one.
- `confidence` here is a value the task declared in its result type, so branch conditions can use it. The `confidence` returned by a terminal state query is how sure Tasty is about the session's state, which is a different thing.

Tasks without a declared type can live in the same Workspace. A task made with `task-create --depends-on report` runs once `report` finishes. Reading a typed task's result through a placeholder such as `${task.review.output}` is rejected when you create the task, though. To pass a result along, put the receiving task in the graph too and take the value with `bindings`.

## Keeping and reading a run report

A typed group of tasks keeps a run report for people to read later. Each task has a part Tasty fills in automatically and notes the task writes itself while it runs.

- Automatic part: the final state, start and end times, the input actually received and the result produced, the failing stage and reason if it failed, and the reason if it was skipped. Shell command tasks add the exit code, agent tasks the session, and result-gathering tasks the method and number of inputs.
- Notes: a shell command task, the postprocess command that shapes its result, and a hand-written result-gathering shell get the environment variable `TASTY_TASK_REPORT`. Inside them, write `tasty agent report append 'skipped 3 tests'`. The command prints nothing when it succeeds, so it does not change the task's result; only a failure writes its reason to standard error. A shell command can also print a standard error line that starts with `::tasty-report::<note>` (the line stays in the standard error as well). An agent task gets, at the end of its instruction, the command that explains how to write notes (`tasty agent report usage`) and its address.

```sh
#!/bin/sh
# inside a shell command task
tasty agent report append "checked $(ls src | wc -l) files"
echo "::tasty-report::rebuilt the cache" >&2
```

Notes are accepted only while the task runs; after it ends they are refused. A note over the limit (1 KiB by default) is cut and marked as cut. Once one run's notes pass their total limit (16 KiB by default), further notes are only counted, not stored. Either way the command does not fail. Change both limits in **Settings** › **Misc** › **Task pipeline**. When you run a task again (`task-retry`), each run keeps its own notes. Notes are only a record, so a later task cannot take them as input (`bindings`).

```sh
tasty agent workflow-report m:review-loop                       # the whole group
tasty agent workflow-report m:review-loop --task build --attempt 2   # the second run of one task
tasty agent workflow-report m:review-loop --include-raw         # with standard output and error
```

Find the workflow ID with `tasty agent workflow-list`. Earlier runs that were retried keep their own automatic part, saved when the retry started, alongside their final state and notes.

## Watching progress

Select **Needs attention** to find tasks waiting for input, unknown outcomes, blocked tasks and failures with no successful fallback. The `attention` list in `tasty agent workflow-list` gives their task IDs. The parent’s `workflow-report` also lists tasks in child runs that need attention.

Run rows and task details show waiting and execution separately. A parent task waits while its child runs. The run counts overlapping execution once. Waiting inside a script counts as execution unless the script reports the wait. Missing timing data appears as unmeasured.

The task graph is a view of progress. Create and change tasks through the CLI. Check each node’s execution state together with the result produced by the task.

There are two screens for seeing how the work flows. Both look at the same data.

- Open the **Workflows** list with `Alt+Y` (`Cmd+Y` on macOS) or from the sidebar **Tools** menu. The list has search and a status filter. Select a workflow to replace the list with its graph. The top row shows zoom, fit to view, direction controls, and the runner indicator next to the back arrow.
- **Workflow tab** — a graph that takes up a whole Tab and stays open. Open it with `tasty new tab --pane <ID> --type workflow_graph`, or press `Alt+'` on an existing Surface and switch it to **Workflow**. It has zoom in and out, fit to view, and direction switching, and clicking a node shows the command, dependencies, elapsed time, exit code, and output.

Press `Alt+G` (`Cmd+G` on macOS) in a terminal to see its parent and child terminals. In a terminal’s details, select **View workflow** to see the workflows it created. If it created more than one, the button shows the count. Selecting a task opens its details at the current graph zoom. Press `Esc` to return to the graph.

The lines in the graph differ by relation. A dependency that only sets the order is solid, an input connection (`bindings`) is a teal dash-dot line, and a branch chosen from a result (`transitions`) is a lavender dashed line. A chosen branch is drawn thicker. Paths that were not chosen or will not run use a neutral color without reduced opacity, while keeping the solid, dash-dot or dashed pattern for their relation. When two tasks have both an order dependency and an input connection, only the input connection is drawn. A task skipped because its branch was not chosen is marked **Not selected**. Hovering over a node shows the task name and state, plus one more line with the reason when the task was skipped, has an unknown result, or is waiting for input. `task-graph --format dot` draws the same distinctions.

The small picture at the top left of a node is the task kind: a terminal for a shell command, a plug for an internal call, stacked layers for collecting results, a padlock for a wait, and a speech bubble for one Claude or Codex turn. Claude and Codex share the speech bubble; click the node to see which one ran it in the details.

A running task looks different depending on what it is doing. When a Claude or Codex session is waiting for a person's answer, the whole node turns yellow and shows the `!` mark, the label **Needs input**, and how long it has waited. Click that node and the details have an **Open session** button that takes you to the session's Tab so you can answer right away. Pressing it from the workflow list closes the list. In the list, the row of a workflow with a task waiting for input gets `! 1 needs input`. A task that is post-processing its result or waiting to try again keeps the running colour and adds which run it is on, as in **Postprocess · run 1** and **Retry wait · run 2**.

Task groups show finished tasks out of the total in each list row and at the top of the workflow tab. If tasks were skipped, the count follows, as in `· 2 skipped (1 not selected)`. The number in parentheses counts tasks in branches that were not selected.

Stored runs count finished jobs in the list and graph header. In the graph, each job has a header band with its ID and status, and a frame around its tasks. Solid lines show the order between jobs. Lines made of dots and dashes indicate tasks that read results from an earlier job. Select the header band to see the start condition, the number of finished tasks, and any prerequisite jobs that blocked the start or tasks that have yet to finish. In a Workspace attached to a remote Tasty instance, the task graph is displayed without job frames.

You can run several unrelated graphs in one Workspace. The list shows each stored run once as `w:<run ID>`. Add `--metadata '{"workflow":"review-loop","workflow_name":"Review workflow"}'` to other tasks to group them by key regardless of whether they are connected. This group has the ID `m:review-loop`, and `workflow_name` sets the name shown in the list. Tasks without a key are grouped by their connections and have IDs of the form `c:<root task ID>`.

| State | Meaning |
|---|---|
| **Waiting** | A task it depends on has not finished yet |
| **Ready** | It meets the conditions to run and is waiting for the runner |
| **Running** | Running |
| **Succeeded** · **Failed** | Finished |
| **Cancelled** · **Skipped** | A person cancelled it, or something before it failed and it was skipped |
| **Not selected** | Another branch was chosen, so it did not run. This is not a failure |
| **Needs input** | A task or a Claude or Codex session is waiting for an answer. The task stays running until it receives an answer |
| **Unknown** | Tasty could not determine the task result. Click the node to see the reason in the details. The command ended while Tasty was restarting, or Tasty kept watching it after the restart and it ended later; either way its exit code could not be collected (a restarted Tasty cannot receive that command's exit code). Later tasks wait until you run it again (`task-retry`) or cancel it. Tasks holding a semaphore or lease behave the same way: if the command is still running, it keeps the resource until it ends and then gives it back |

To see it from a terminal:

```sh
tasty agent workflow-list                                   # workflows in all open Workspaces
tasty agent workflow-get --workspace 2 --id m:review-loop
tasty agent task-list --workspace 2 --state waiting,ready,running
tasty agent task-get --workspace 2 --id "$BUILD"
tasty agent task-graph --workspace 2 --format dot   # draw it with Graphviz
```

`tasty agent task-graph` and `tasty agent workflow-get` print a parent ID table by default. Choose the format with `--format table|json|dot`; the default is `table`. To read JSON in scripts, add `--format json`. Scripts that parsed the default output as JSON in earlier versions also need this option.

The table uses Markdown-style pipe (`|`) rows. Its columns, in order, are `id`, `parents`, `name`, `state`. Multiple parents are joined with commas in `parents`; a task without parents shows `-`. A `|` inside a value is escaped as `\|`. The table's `parents` column lists the source of every edge regardless of edge kind. To see edge kinds, use `--format json` or `--format dot`. With no tasks, only the two header lines are printed and the exit code is 0.

`--format dot` writes only the graph to standard output, so you can hand it straight to Graphviz (for example `... --format dot | dot -Tsvg > graph.svg`). The cycle notice and runner status line go to standard error with both `--format dot` and table output. The same applies to `workflow-get`.

`task-list` and `task-get` print lines for people to read. To use them from a script, or to see the input a task received (`input_snapshot`) and its raw result (`typed_result.raw`), add `--json`. The response from Tasty is printed as JSON as it is.

## Waiting and fixing up

```sh
tasty agent task-await --workspace 2 --id "$TEST"             # wait until it finishes
tasty agent task-retry --workspace 2 --id "$TEST"             # retry a failed, cancelled, skipped or unknown task
tasty agent task-cancel --workspace 2 --id "$TEST"
tasty agent task-set-result --workspace 2 --id "$MANUAL" --state succeeded
tasty agent task-purge --workspace 2 --states succeeded
```

If a save response is lost, Tasty recovers pending completion notifications after checking the committed record. This also wakes waits with no time limit. An unknown save result remains an error, and checking it does not rerun the command. The same completion event can be delivered again across a restart; tools consuming events should deduplicate by `terminal_id`. If the record cannot be read, Tasty preserves it and checks again on the next task change or restart.

Tasks cancelled while the runner is off continue their cleanup even after you receive their completion notifications. An earlier response from another task does not skip cleanup of the cancelled command or its downstream tasks. Tasty normally checks that the previous attempt's processes have ended before releasing the semaphores and leases held by that attempt. A resource may remain held after cleanup if Tasty can't identify it or fails to release it.

- `task-await` waits up to 10 minutes by default and comes back with a timeout if the task has not finished by then. With `--timeout-ms 0` it waits indefinitely.
- The `outcome` in the `task-await` reply is `terminal` (finished, with `state` such as succeeded or failed), `timed_out`, or `not_found`. All three exit with status 0, so do not judge success by the exit status; read `outcome` and `state`. The root option `--response-timeout-ms` only limits how long the CLI waits for a reply; it is not the task wait time.
- Read a barrier with `tasty agent barrier-state`. It returns immediately and does not wait for the barrier to close. The older name `barrier-await` gives the same result.
- For a typed task, `task-retry` is refused once its fallback has run. If the main task succeeded again, a task that takes either of the two would see two values. To run it again, send it as a new task.
- `task-retry` is refused for a task skipped because its branch was not chosen (**Not selected**). Running it again would skip it again for the same reason.
- Typed tasks do not take `--reset-downstream`. The tasks after them already finished on the earlier run's failure or chosen path. `task-retry` runs only that task again. To rerun the tasks after it, send a new graph.
- `task-set-result` is for reporting that something the runner did not run is done — a check a person does by hand, for example.
  - A typed task gets an attempt ID (`<task ID>#<number>`) each time it runs. Name the attempt with `--attempt-id`. If the task has run again since, the old report is refused instead of finishing the new run.
  - Sending the same report again returns the same answer as the first time. A different result for an attempt that has already finished is refused.
- When you cancel a running command task with `task-cancel`, Tasty usually stops the command along with processes in its process group on Linux and macOS or its job object on Windows. Processes that left the group or job object or were never part of it may keep running. On Windows, if Tasty cannot use the job object, it can stop only the original command it can verify.

  If Tasty has not restarted and the task is still waiting for output after the original command has ended, Tasty can also stop processes still in the group or job object. Processes may keep running if Tasty cannot verify the original command. A daemon that closed its output and stays behind is not treated as part of the task once the task ends.

  When you cancel a task, Tasty handles process termination even if the runner is off. The cancel command returns without waiting for that work to finish. Tasty may wait until it finishes cleaning up the previous attempt to release the semaphore or lease. A task waiting for the same resource can start after that resource is released. If you run the task again with `task-retry` before cleanup finishes, it may wait in the ready state. While it waits, `task-list` adds `(waiting_previous_attempt)` at the end of its line and `task-get` shows a `phase: waiting_previous_attempt` line. Delayed cleanup from an earlier cancellation leaves a newer running attempt and its resource holdings alone.

  On Windows, if you cancel an earlier attempt after restarting Tasty, it can stop the processes in the job object together only if it can verify that the original command is still running. If the original command has already ended or cannot be verified, child processes may keep running even if they still hold the output open.
- By default, `task-delete` refuses to delete a task that another task references and reports the referencing task's ID. A running task has to be cancelled first. After you cancel a task, you cannot delete it until cleanup of the previous attempt is complete. This restriction lifts once cleanup is complete, even if Tasty could not identify the original process. Of the tasks that match the specified filters (state, elapsed time, or both), `task-purge` skips those still waiting for cleanup of the previous attempt. The response lists their IDs in `skipped` and gives their count in `skipped_count`.

## Receiving finished work as events

Instead of asking again and again whether a task is done, you can have it come to you.

```sh
tasty events follow --filter 'agent.*'
```

One event per line as JSON, so a shell loop can read it directly.

```sh
tasty events follow --filter 'agent.*' | while read -r line; do
  echo "event: $line"
done
```

- **Save your read position on the receiving side.** Pass the `next_offset` that comes back as the next `--offset` and you carry on from where you stopped. For a single read rather than a loop, use `tasty events fetch --offset <number>`.
- Events live in memory only, and only the most recent ones are kept. If you were away long enough for the ones in between to fall out, you are **not** quietly given the oldest ones instead — you are told how many were missed. That notice is kept out of the event stream, so the `while read` above is not disturbed.
- Restarting Tasty clears the events and starts positions over. If the `epoch` that comes with an answer differs from the one your position came from, that position belongs to the previous Tasty run.
- If the connection drops, `follow` tells you the `--offset` and `--epoch` to reattach with and exits. Run it again with those, and if Tasty restarted in the meantime you are told so and get the new events from their start. With `--reconnect` it does not exit but reconnects every second and carries on.
- What comes out today is **a task finishing** and **a barrier closing**. A task event carries its state together with the run (`attempt_id`), the record version (`revision`) and why it was skipped (`skip`, with the task and state that caused it when an earlier task was the reason). Why something failed is not carried in the event — use `tasty agent task-get` for that.
- Tasty does not keep growing a separate queue for a slow reader. Check for missed events if the reader falls behind the shared recent-event history.

## Concurrency limits and signals

Coordination devices for running several tasks at once come along with it.

| Device | Use |
|---|---|
| Semaphore | Decides how many tasks carrying the same name may run at once. `--concurrency-limit <name>` at task creation is the short form. As with a lease, the runner keeps pushing back the expiry of a semaphore attached to a task while it watches the task |
| Barrier | Blocks until the set number of signals have gathered. Slot it into the graph as a `wait_barrier` task |
| Lease | Makes something like a file be held by only one holder at a time. It has an expiry, and on a conflict it either fails or returns at once saying it was not acquired — it does not wait. For a lease attached to a task (`metadata.lease`), the runner keeps pushing the expiry back while it watches the task, so a long task does not lose its lease midway. It is not pushed back while the runner is off. The expiry attached to a task must be at least one second. If it still runs out before being pushed back and someone else takes the lease, `task-get` shows a `warning:` line. It covers only the current attempt, so after you run the task again the earlier attempt's warnings no longer show |
| Reducer | Merges the results of several tasks into one. Choose between first success only, all of them, JSON merge, or text concatenation, or merge them yourself with `custom:<shell command>`. That command reads the input results as a JSON array on standard input; if its standard output is JSON that value is the result, otherwise the text as it is |
| Rate limit | Decides how many times per period is allowed, per agent and per metric |

```sh
tasty agent semaphore-create --workspace 2 --name build --permits 2
tasty agent barrier-create --workspace 2 --name ready --count-required 3
tasty agent lease-acquire --workspace 2 --resource file:/tmp/db --holder agent-a --ttl-ms 60000
tasty agent task-reduce --workspace 2 --inputs "$A,$B" --strategy all --extract-path /stdout/text
```

Semaphore and barrier names use only lowercase letters, digits, `.`, `_`, and `-`. If a name contains any other character, the command is rejected and tells you which character is the problem. Lease resource names have no such limit.

The full list is in `tasty agent --help`.

## Submitting multiple jobs as a workflow run

A job is one task graph. `workflow-submit` validates multiple jobs and stores them as a single run. If the definition has an error, it creates neither the run nor its tasks. Save the following example as `review-run.json`. The first job asks for a review outcome. The second job prints the first job's result document to standard output. The example requires `cat`.

```json
{
  "contract_version": 2,
  "name": "Check the review outcome",
  "jobs": [
    {
      "id": "review",
      "graph": {"tasks": [{
        "id": "ask_review",
        "command": {
          "kind": "human_input",
          "prompt": "Select the review outcome.",
          "choices": [{"key": "pass", "label": "Pass"}, {"key": "revise", "label": "Needs revision"}],
          "timeout_ms": 3600000
        }
      }]},
      "result": {"decision": {"from_task": "ask_review", "pointer": "/choice"}}
    },
    {
      "id": "show",
      "needs": ["review"],
      "graph": {"tasks": [{
        "id": "show_review",
        "command": {"kind": "run", "command": ["cat"]},
        "input_schema": {"type": "object", "fields": {"review": {"type": "json"}}},
        "bindings": {"review": {"from_job": "review", "pointer": ""}},
        "input_mapping": {"stdin": true}
      }]}
    }
  ]
}
```

Replace `2` with the Workspace ID where you want to run the jobs. The first command uses `jq` to take the ID starting with `w:` from the submission response and put it in `RUN`. After you [answer the question](#waiting-for-a-persons-answer), query the run again to check the second job's status. When it finishes, find the result document in `typed_result.raw.execution.stdout.text` in the output of `tasty agent task-get --workspace 2 --id show_review --json`.

```sh
RUN=$(tasty agent workflow-submit --workspace 2 review-run.json | jq -er .id)
tasty agent task-run --workspace 2 --action start
tasty agent workflow-get --workspace 2 --id "$RUN" --format json
```

- Jobs without `needs` open immediately. When a job lists prerequisites in `needs`, Tasty checks its start condition once all of them finish. The default, `all_succeeded`, requires them all to succeed. With `all_finished`, the job opens even if a prerequisite failed or did not start. If the condition is unmet, the job ends as `not_started` and its tasks are skipped.
- A job's `result` names outputs from its tasks. When the job finishes, its result document records the status in `state` and the named values in `outputs`. If a value is missing, its entry in `outputs` is `null` and `output_missing` explains why. A later job uses `from_job` to read a document from a job in its own `needs`. An empty `pointer` reads the whole document, as in the example. A pointer such as `/outputs/decision` reads the value at that location.
- Task IDs must be unique across the run and must differ from those of existing tasks in the Workspace. `depends_on` and task output references are limited to the same job. To recover a run if you miss the submission response, set `--request-key` on the first submission. Resubmit with the same key or look up the run with `workflow-list --request-key`.

Until a job opens, you cannot cancel or retry its tasks or change their status. Once a job finishes, retries and status changes are rejected. `task-delete` cannot delete its tasks individually. `task-purge` and automatic cleanup delete the whole run once it finishes and all its tasks meet the cleanup criteria. To delete a finished run yourself, preview what will be deleted as shown below, then run the command without `--dry-run`.

```sh
tasty agent workflow-delete --workspace 2 "$RUN" --dry-run
```

### Call another workflow

Use this `command` in a task to run the saved `check@1` in the same workspace. The caller passes its inputs to the child and receives the result document of the `verify` job. Find the child run IDs under `run.children` in `workflow-get --format json`.

```json
{"kind":"workflow","definition":"check@1","job":"verify"}
```

To repeat the call, set `until` and `max_iterations` in the command’s `repeat` field. If the condition is still false at the limit, the result includes `exhausted: true`. For a list, use `"foreach":{"field":"paths","item":"path","concurrency":2}` instead. Each child receives one element of `paths` as `path`. Up to two run at once. Results follow input order.

With the default `strict` setting, a failed item makes the call fail after the other items finish. Check `tasks[].child_results` in `workflow-report` for each run ID and its errors. To handle partial failure in the next task, set `"collect":"settled"` inside `foreach`. Each item includes `state`, `outputs`, `output_missing` and `errors` in input order. For large outputs use `"collect":"references"` to omit the output payload and read individual results with `tasty agent workflow-report w:<run_id>`. In both modes the next task decides whether the batch passed.

To use a directory created by an earlier task, set `"input_mapping":{"cwd":"/dir"}` on a `run` task or a task that opens a new agent session. The input field `dir` supplies the working directory at execution time.

## Waiting for a person's answer

`human_input` is a task you can add to a typed graph or workflow run. It displays a question and waits for an answer, like `ask_review` above. When there are choices, the answer is recorded as `choice` and an optional `comment`. You can pass the value to the next task or use `/choice` as a branch condition. If you omit choices, the answer follows the task's output type. The default output type is JSON.

```sh
tasty agent task-get --workspace 2 --id ask_review
tasty agent task-answer --workspace 2 --id ask_review --wait-id 1.1 --choice pass
```

Replace `--wait-id`'s value with the wait ID from the query. If there are choices, pass the choice key to `--choice`. Use `--comment` to add an explanation. Without choices, pass JSON to `--answer` or use `--text` for a string. Each wait accepts one valid answer.

Open waits appear in `task-get`, `task-list --json`, and `workflow-get --format json`. In the workflow graph, select a **Needs input** task to see **Question**, **Choices**, **Deadline**, and **Answer with**. Use **Copy answer command** to copy the command and answer in the CLI. If a Claude or Codex session itself is waiting for input, answer directly in the session as described in [Watching progress](#watching-progress).

`timeout_ms` is in milliseconds. Omit it to wait for an answer indefinitely. Once the deadline passes, the graph shows **Deadline passed** and the answer command disappears. Late answers are rejected, and the task fails with `input_timeout`. If a wait closes without an answer, the details show why.

### Asking a question from a running task

Inside a typed `run` task's command, ask a question as shown below so the same task can receive the answer and continue.

```sh
tasty agent task-await-input --prompt 'Select the review outcome.' --choice pass --choice revise --timeout-ms 60000 --wait
```

With `--wait`, the command prints the answer as JSON and exits with code 0. If the wait closes without an answer, the command writes the reason to standard error and exits with code 3. For an `agent` task, add the question to the `task-await-input` command shown at the end of the instructions and end the current turn. When the answer arrives, the same task receives it on its next turn. Omit `--wait` in this case. The turn's time limit is paused while waiting for an answer.

## Reusing and releasing sessions

To send follow-up instructions to a session an earlier `agent` task opened or used, put `"session": {"kind": "from_task", "task": "first_review"}` in the later task's `command`. Both tasks must use the same kind of agent, such as Claude. In a workflow run, they must also belong to the same job. Set their order with `depends_on` or `transitions`. If the earlier task never used a session or the session has closed, the later task fails with `agent_unavailable`.

To find and reuse a session after the job finishes, give it a name in the job definition, for example `"resources": {"review_session": {"opened_by": "first_review"}}`. `opened_by` is the `agent` task that opens a new session in the same job. If a task runs a command that closes the session, you can list that task's ID in the `closed_by` array. The task must belong to the same job.

The submission response and `workflow-get` show whether the session stays open on all normal completion paths (`always`), on some paths (`on_paths`), or on none (`none`). When the job finishes, look up the actual open session's `surface_id` by name in the result document's `resources`. The document also explains any difference from the prediction.

## Controlling concurrency with the machine budget

The machine budget allocates CPU and memory to runner tasks and external reservations. Each resource is unlimited by default and can be set independently. Specify the requirements in the task's metadata. For example, add `--metadata '{"resources":{"cpu":"500m","memory":"1Gi"}}'` to `task-create`, or put the same JSON in the graph task's `metadata`. Specify CPU in cores or millicores (`m`) and memory in bytes or with the suffix `Ki`, `Mi`, `Gi`, or `Ti`. If a task already holds a lease or semaphore and the budget has too little room, it releases what it acquired and waits.

```sh
tasty agent budget-set --cpu 8 --memory 32Gi
tasty agent budget-list
```

You can change the same values under [Resource budget in Settings](../customize/settings.md#resource-budget). To remove one limit, use `budget-set --clear-cpu` or `--clear-memory`. Use `--clear` to remove both. Lowering a limit leaves running tasks in progress.

Tasty checks older requests first. If there is too little room for an earlier request, it may grant a later one that fits. If the oldest request waiting more than 16 minutes fits within the budget, Tasty sets aside what it needs first. When a budget is set and the system's actual available memory falls below the threshold, Tasty pauses new grants. Even with room in the budget, a request may wait until memory recovers.

When a ready task in the graph shows **Budget wait**, hover over it or open its details to see the **Reason for waiting**. It distinguishes insufficient CPU or memory, resources reserved for an older request, requests that exceed the budget, low actual available memory, and usage by directly opened sessions. If resources are reserved for another task in the same graph, you can jump to it from the details.

Claude and Codex sessions you open directly start without waiting for the budget and count toward usage by session type under `direct` in `budget-list` until they close. For example, `tasty agent budget-set --session claude --cpu 0.5 --memory 1Gi` sets the amount for each Claude session opened afterward. Unspecified amounts are 0. When a runner's `agent` task opens a new session, it reserves the session's share together with the task requirements. Once the session opens, its share counts as usage by that session.

### Reserving resources for work outside Tasty

Reserve resources from the same budget before starting external work. Add `--wait` to wait for approval. If you omit it, the command immediately returns a state of `waiting` or `granted`. Put the returned reservation's `id` in `RESERVATION` and confirm the reservation is `granted` before starting the external work.

```sh
tasty agent budget-reserve --cpu 2 --memory 4Gi --holder local-build --wait
tasty agent budget-get --id "$RESERVATION"
# Release after the external work finishes
tasty agent budget-release --id "$RESERVATION"
```

The reservation is released when its owner process exits or the time specified with `--ttl-ms` expires. Use `--owner-pid` to set the owner process if needed. `budget-list` shows the budget, usage, and waiting and granted entries together. If the same user has another Tasty instance running on the same machine with a budget set, it is shown in `budget-list` and Settings. Each instance calculates its budget independently.

<a id="what-to-read-next"></a>

## Keep exploring

- [Driving Tasty from the CLI](cli.md) — The commands agents use in general
- [Claude · Codex](claude-codex.md) — Spawning child agents and receiving completion notifications
- [Hooks, notifications, and webhooks](hooks-notifications.md) — Getting notified when a command finishes
