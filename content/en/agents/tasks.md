<!-- source-hash: d5adf653b31f -->

<a id="task-dag"></a>

<a id="task-workflows-dag"></a>

# Task workflows

You can start tests when a build succeeds and send a notification when the tests finish. A **task** runs one command. Group tasks into a **job** to set their order or pass values between them. One or more jobs make up a **workflow**.

## Before you start

### Starting the runner

Tasty has one runner on this computer. Start it in a terminal and check its status.

```sh
tasty agent task-run --action start
tasty agent task-run --action status
```

`runner: running (ready=0 running=0)` means the runner is on and no tasks are ready or running. The runner looks for the next task when a task arrives or a command finishes.

Tasty keeps the run history across restarts, but the runner starts out stopped. Use `start` to resume. If you stop just the runner with `tasty agent task-run --action stop`, active `run` processes continue. You can restart the runner once its status changes from `stopping` to `stopped`.

### Running tasks on this computer

Add `--local` when creating a single task. In a workflow file, set `"local": true` at the top level. All the examples here run on this computer.

Otherwise, the network master chooses a computer for each task. If you submit from another computer, the response shows `handed_over` in place of `run_id`. The submission stays on the list of pending handovers to the master. View it with `tasty tool network pending`. Tasks cannot start if the computer is outside the network.

If you use only one computer, you can make it the master with `tasty tool network role master`. Tasks then run here even if you omit `local`. You still need `"local": true` for `human_input`, `custom` and `wait_barrier` tasks and for `agent` tasks that use an open session.

For network setup instructions, see [Distribute tasks across computers](network.md).

### Where tasks run

This computer has one dedicated Workspace for workflows. It appears as `[workflow]` in `tasty list workspaces` and stays hidden in regular main windows. A `run` command runs without a terminal. Agent sessions that tasks open appear in this Workspace.

To see the sessions, open the **Tools** menu, choose **Display windows…** and select the workflow Workspace. Terminals and tasks keep running when you close the display window. You cannot close or delete the workflow Workspace itself.

<a id="creating-a-task"></a>

## Running a single task

This example uses `echo` and `jq`, which reads the ID from JSON. Run the commands in order in the same terminal.

```sh
ID=$(tasty agent task-create --name hello --local --command '{"kind":"run","command":["echo","hello"]}' | jq -r .task_run)
tasty agent task-await --id "$ID"
tasty agent task-get --id "$ID"
```

`task-await` waits for the task to finish. Look for `state: succeeded` and `exit_code: 0` in the output of `task-get`. You should see `hello` under `standard output:`.

Creating a single task gives you a workflow with one job and one task. In the submission response, `task_run` is the task run ID (`tr-`) and `run_id` is the workflow run ID (`w-`). The example stores the task run ID in `ID`. For a long command, save the JSON to a file and use `--command @hello.json`.

## Connecting tasks in a workflow

<a id="sending-a-typed-group-of-tasks-at-once"></a>

### Setting the order

Save the following as `check.json`. Since `test` lists `build` in `depends_on`, `test` starts when `build` succeeds. Both tasks use `sh` to print short messages in place of a real build and test.

```json
{
  "contract_version": 2,
  "name": "check",
  "local": true,
  "jobs": [
    {
      "id": "main",
      "graph": {
        "tasks": [
          {"id": "build", "task": {"command": {"kind": "run", "command": ["sh", "-c", "echo built"]}}},
          {
            "id": "test",
            "task": {"command": {"kind": "run", "command": ["sh", "-c", "echo tested"]}},
            "depends_on": ["build"]
          }
        ]
      }
    }
  ]
}
```

Check the definition before submitting it. `--dry-run` checks only the definition and inputs, so it cannot tell you whether the commands will run on this computer. If the definition contains an error, Tasty reports its location and skips creating the run.

```sh
tasty agent workflow-submit check.json --dry-run
RUN=$(tasty agent workflow-submit check.json | jq -r .run_id)
tasty agent workflow-get --id "$RUN"
```

Once both tasks finish, the task table shows `build` under `parents` for `test` and `succeeded` under `state` in both rows.

<a id="passing-results-from-earlier-tasks"></a>

### Passing values

By default, a `run` task passes its exit code to the next task. To read a version number from standard output and append it to the next command, use `postprocess` to produce an output value. Save this as `pass.json`.

```json
{
  "contract_version": 2,
  "name": "version-note",
  "local": true,
  "jobs": [
    {
      "id": "main",
      "graph": {
        "tasks": [
          {
            "id": "version",
            "task": {
              "command": {"kind": "run", "command": ["sh", "-c", "echo '{\"version\":\"1.4.0\"}'"]},
              "postprocess": {
                "command": ["jq", ".text | fromjson"],
                "stdin": {"text": {"from": "raw", "pointer": "/execution/stdout/text"}},
                "timeout_ms": 10000
              },
              "output_schema": {"type": "object", "fields": {"version": {"type": "string"}}}
            }
          },
          {
            "id": "note",
            "task": {
              "command": {"kind": "run", "command": ["echo", "Release"]},
              "input_schema": {"type": "object", "fields": {"version": {"type": "string"}}},
              "input_mapping": {"args": ["/version"]}
            },
            "bindings": {"version": {"from_task": "version", "pointer": "/version"}}
          }
        ]
      }
    }
  ]
}
```

```sh
RUN=$(tasty agent workflow-submit pass.json | jq -r .run_id)
tasty agent workflow-report "$RUN" --task note --include-raw
```

When `note` finishes, its standard output reads `Release 1.4.0`. The version number passes through three steps.

1. The postprocessing command `jq` in `version` receives the JSON object specified in `stdin`. It reads the standard output in `text` and prints `{"version":"1.4.0"}`. Postprocessing requires a timeout (`timeout_ms`) in milliseconds.
2. The `bindings` in `note` read `/version` from the previous task’s output. This also sets the order, so you can omit `depends_on`.
3. `input_mapping.args` appends the value to `echo Release` as a single argument. Spaces and shell syntax in the value are passed through literally.

To send all inputs as JSON to standard input, set `"stdin": true` in `input_mapping`. Pass an existing file path in `args` as `{"file":"/path"}`. To read the working directory for a `run` command or a new agent session from the input, use `"input_mapping":{"cwd":"/dir"}`.

<a id="example-implement-review-branch-on-the-verdict-and-meet-again"></a>

### Choosing the next task from a result

Save this example as `ask.json`. When `build` finishes, `ask` asks whether to release the build. The `transitions` rules run `release` only if the answer’s `/choice` is `yes`. Here the task just prints `released`.

```json
{
  "contract_version": 2,
  "name": "ask-before-release",
  "local": true,
  "jobs": [
    {
      "id": "main",
      "graph": {
        "tasks": [
          {"id": "build", "task": {"command": {"kind": "run", "command": ["echo", "built"]}}},
          {
            "id": "ask",
            "task": {
              "command": {
                "kind": "human_input",
                "prompt": "Release this build?",
                "choices": [
                  {"key": "yes", "label": "Release"},
                  {"key": "no", "label": "Stop here"}
                ]
              }
            },
            "depends_on": ["build"],
            "transitions": {
              "cases": [
                {"when": {"compare": {"path": "/choice", "op": "eq", "value": "yes"}}, "to": ["release"]}
              ],
              "no_match": "finish"
            }
          },
          {"id": "release", "task": {"command": {"kind": "run", "command": ["echo", "released"]}}}
        ]
      }
    }
  ]
}
```

If you choose `no`, `"no_match": "finish"` marks `release` as **Not selected** and the workflow succeeds. Use this file to try answering the question in [Waiting for a person's answer](#waiting-for-a-persons-answer).

To run other tasks when no branch matches, list their IDs in `otherwise`. By default, the task fails if multiple branches match. Use `"mode":"all_matches"` to run all matching branches. Where branches rejoin, the task waits only for the selected branches.

<a id="submitting-multiple-jobs-as-a-workflow-run"></a>

### Connecting jobs

To report results even when tests fail, put testing and reporting in separate jobs. Set the reporting job’s start condition to `all_finished`. Save this as `jobs.json`.

```json
{
  "contract_version": 2,
  "name": "test-target",
  "local": true,
  "inputs": {"target": {"type": "string"}},
  "jobs": [
    {
      "id": "test",
      "graph": {
        "tasks": [
          {
            "id": "unit",
            "task": {
              "command": {"kind": "run", "command": ["echo", "test"]},
              "input_schema": {"type": "object", "fields": {"target": {"type": "string"}}},
              "input_mapping": {"args": ["/target"]}
            },
            "bindings": {"target": {"from_input": "target"}}
          }
        ]
      },
      "result": {"exit_code": {"from_task": "unit"}}
    },
    {
      "id": "report",
      "needs": ["test"],
      "start_when": "all_finished",
      "graph": {
        "tasks": [
          {"id": "notify", "task": {"command": {"kind": "run", "command": ["echo", "done"]}}}
        ]
      }
    }
  ]
}
```

```sh
tasty agent workflow-submit jobs.json --input target=api
```

- `unit` takes the `target` you supply at submission and prints `test api`. You cannot submit without the required input `target`. Use `--input-json` for values other than strings and `--input-file` for file contents.
- `report` prints `done` once all jobs in `needs` finish. If you omit `start_when`, the default is `all_succeeded`, so all preceding jobs must succeed first.
- In the `test` job, `result` exposes the exit code of `unit` as `exit_code`. To read it in a task in a later job, set the input field in `bindings` to `{"from_job":"test","pointer":"/outputs/exit_code"}`.

### Saving a workflow by name

Save a frequently used workflow under the name in the file and a version number. You can then run it again with different inputs.

```sh
tasty agent workflow-def-save jobs.json --version 1
tasty agent workflow-def-list
tasty agent workflow-run test-target@1 --input target=api
```

To delete the saved definition, use `tasty agent workflow-def-delete test-target@1`.

<a id="checking-the-result"></a>

## Viewing results

<a id="waiting-and-managing-tasks"></a>

### Checking results in the CLI

Find the workflow run ID with `workflow-list` and assign it to `RUN`. To look up a single task, find its `task_run` in the task table from `workflow-get` and assign it to `ID`.

```sh
tasty agent workflow-list
tasty agent workflow-get --id "$RUN"
tasty agent task-list --state ready,running,unknown
tasty agent task-get --id "$ID"
```

A task waiting for an earlier task has no task run ID yet, so it appears only in `workflow-get`. Add `--format json` to read each task’s `id`, `state` and `task_run` from `.workflow.jobs[].slots[]`. Use `--format dot` to draw the graph with Graphviz.

`task-await` waits 10 minutes by default or indefinitely with `--timeout-ms 0`. The command exits with code 0 whether the task finished (`terminal`), the wait expired (`timed_out`) or the task was missing (`not_found`). In scripts, check that `outcome` is `terminal` and use `state` to tell whether the task succeeded.

### Watching progress

Press `Alt+Y` (`Cmd+Y` on macOS) or choose **Tools** › **Workflows** in the sidebar. Select a run on this computer to open its graph. Select **Needs attention** to find tasks waiting for answers, tasks with unknown results, blocked tasks and failures that have yet to be resolved.

- To keep the graph open in a tab, press `Alt+'` in a Surface and switch to **Workflow**. To open a new tab, use `tasty new tab --pane "$PANE" --type workflow_graph`.
- To find a workflow created in a specific terminal, press `Alt+G` (`Cmd+G` on macOS) to open the child terminal graph. Click **View workflow** in the terminal details.
- Click a task to see its command, output and exit code, along with separate wait and run times. Press `Esc` to return to the graph at the same zoom level. Use the CLI to create or edit tasks.

Each job has a frame with its ID and status in the header. Click the header to see the start condition and unfinished tasks. Between jobs, solid lines show order and dash-dot lines show where a job reads an earlier job’s result.

Between tasks, solid lines show order, teal dash-dot lines show values passed between tasks and purple dashed lines show branches based on results. If two tasks share both order and value connections, only the value connection appears. Selected branches have thicker lines. Paths that won’t run keep their line pattern in a neutral color.

The icon at the top left of each node shows the task type. A terminal runs a command, a plug calls a Tasty action, stacked layers collect results, a lock indicates a wait and a speech bubble marks an agent task. Hover over a node to see its name and status.

| Status | Meaning |
|---|---|
| **Waiting** | Waiting for earlier tasks to finish. |
| **Ready** | Waiting for the runner to start the task or for resources to become available. |
| **Running** | The task is in progress. The attempt number also appears during postprocessing or while waiting to retry. |
| **Succeeded** · **Failed** | The task has finished. |
| **Cancelled** · **Skipped** | The task was cancelled or skipped because an earlier task failed. |
| **Not selected** | Another branch was selected, so this task did not run. |
| **Needs input** | The task or agent session is waiting for an answer. The task is still running. |
| **Unknown** | The result is `unknown` and the task is still open, so later tasks keep waiting. |

When a Claude Code or Codex CLI session needs approval, the node turns yellow and shows `!` and the elapsed wait time. Click **Open session** in the task details to answer in the session. [Use the CLI](#waiting-for-a-persons-answer) to answer questions from the workflow itself.

### Keeping and reading a run report

`workflow-report` shows each task’s inputs, outputs, start and end times, exit code and reason for failure. You can filter by task and attempt. Tasty keeps the last 64 KiB each of standard output and standard error for `run`. Add `--include-raw` to see them in the report.

```sh
tasty agent workflow-report "$RUN"
tasty agent workflow-report "$RUN" --task test --attempt 1 --include-raw
```

Use either command in a task script to add a note. Change the size limit for notes under **Settings** › **Misc** › **Task pipeline**.

```sh
tasty agent report append 'Skipped 3 tests'
echo '::tasty-report::Rebuilt the cache' >&2
```

<a id="receiving-finished-work-as-events"></a>

### Receiving completion events

```sh
tasty events follow --filter 'agent.*'
```

When a task finishes or a barrier closes, you get one JSON event per line. Check `task-get` for the cause of a failure. If the connection drops, run the command again with the `--offset` and `--epoch` shown in the message, or use `--reconnect` from the start. Restarting Tasty clears past events.

## Waiting for a person's answer

Submit the `ask.json` file you saved earlier. When the `human_input` task `ask` asks its question, the run list shows `ask (awaiting_input)`.

```sh
RUN=$(tasty agent workflow-submit ask.json | jq -r .run_id)
tasty agent task-list --state running
```

Assign the task run ID for `ask` to `ID` and check the question.

```sh
tasty agent task-get --id "$ID"
```

```text
phase: awaiting_input
awaiting input (node): Release this build?
choices: yes (Release), no (Stop here)
```

Reply with the command on the `answer with` line. You can also click **Copy answer command** in the graph’s task details and paste the command into a terminal. Replace `1.1` below with the wait ID you just looked up.

```sh
tasty agent task-answer --id "$ID" --wait-id 1.1 --choice yes --comment "checked"
tasty agent workflow-get --id "$RUN"
```

Pass the choice key to `--choice`. This sends `{"choice":"yes","comment":"checked"}` and starts `release`. You can omit `--comment`. For questions without choices, use `--text` to send a string or `--answer` to send JSON.

If the question specifies `timeout_ms`, the task fails unless it receives an answer within that many milliseconds. Otherwise it waits indefinitely.

### Asking a question from a running task

A script in a `run` task can ask a question, receive the answer and continue processing it in the same script.

```sh
tasty agent task-await-input --prompt "Continue?" --choice yes=Continue --choice no=Stop --wait
```

Reply with `task-answer` as above. Choosing `yes` prints `{"choice":"yes"}` to standard output. If the question closes without an answer, the exit code is 3.

In an `agent` task, the agent asks a question using the `task-await-input` command in its instructions and ends the turn without `--wait`. The answer arrives on the next turn of the same task.

<a id="waiting-and-fixing-up"></a>

<a id="order-and-failure-handling"></a>

## Failures, retries and cancellations

By default, Tasty skips downstream tasks after a failure. To change this, add `on_failure` at the same level as the task’s `id`.

| Desired behavior | Where to set it | Value of `on_failure` |
|---|---|---|
| Clean up even if the build fails | The cleanup task that follows the build | `{"kind":"continue_downstream"}` |
| Run `backup` if the build fails | The build task that might fail | `{"kind":"fallback","task":"backup"}` |

**Once a job finishes, its result is final and you can no longer retry its tasks.** If you ran just one task and it failed, fix the cause and submit it again.

While the job is active, you can retry individual tasks that failed, were cancelled or skipped, or have unknown results. For example, if `build` failed while another task in the same job is still running, use this command.

```sh
tasty agent workflow-retry "$RUN" build
```

Retry each downstream task that was already skipped. They won’t start automatically. If you have the task run ID, you can also use `tasty agent task-retry --id "$ID"`. For `unknown`, first check whether the command ran to avoid doing the work twice.

Cancel one task at a time with `tasty agent workflow-cancel "$RUN" build` or `tasty agent task-cancel --id "$ID"`.

Tasty automatically deletes completed runs after seven days. To delete a run now, preview what the command will delete, then run it again without `--dry-run`. This also deletes child runs and task run records.

```sh
tasty agent workflow-delete "$RUN" --dry-run
```

<a id="concurrency-limits-and-signals"></a>

## Resource pools and limits

### Limiting concurrency with named limits

To run at most two builds at once, set a limit named `build` to 2 and have each build use one unit.

```sh
tasty agent budget-set --limit build=2
tasty agent task-create --name build --local --command '{"kind":"run","command":["echo","built"]}' --metadata '{"resources":{"limits":{"build":1}}}'
tasty agent budget-list
```

If two running tasks each use one unit of this limit, a third waits in `ready`. In a workflow file, put `"metadata":{"resources":{"limits":{"build":1}}}` alongside `command` inside `task`. Requests for an undefined limit or more than the total limit fail immediately.

Remove the limit with `tasty agent budget-set --clear-limit build`. Limit and pool names must be 1–64 characters long and may contain only lowercase English letters, digits, `_` and `-`.

### Taking one resource per task from a pool

If each task needs a different port number, register the available numbers in a pool. Save this as `ports.json`.

```json
{"name": "ports", "elements": [{"id": "a", "value": 4001}, {"id": "b", "value": 4002}]}
```

```sh
tasty agent pool-def-save ports.json
tasty agent pool-list --pool ports
```

Save this as `serve.json`. The `take` binding gets an available element from the pool and `/port/value` passes its number to the command.

```json
{
  "contract_version": 2,
  "name": "use-port",
  "local": true,
  "jobs": [
    {
      "id": "main",
      "graph": {
        "tasks": [
          {
            "id": "serve",
            "task": {
              "command": {"kind": "run", "command": ["echo", "port"]},
              "input_schema": {
                "type": "object",
                "fields": {"port": {"type": "pool_element", "pool": "ports", "value": {"type": "int64"}}}
              },
              "input_mapping": {"args": ["/port/value"]}
            },
            "bindings": {"port": {"take": "ports"}}
          }
        ]
      }
    }
  ]
}
```

```sh
RUN=$(tasty agent workflow-submit serve.json | jq -r .run_id)
tasty agent workflow-report "$RUN" --task serve --include-raw
```

If the task gets element `a`, it prints `port 4001`. The element returns to the pool when the task finishes. To pass the same element on to the next task, put `{"from_task":"serve","read":"element","pointer":"/port"}` in the corresponding input’s `bindings`.

Use this command to borrow an element directly from a terminal for 600 seconds. It fails immediately if none are available. Add `--wait` to wait and set the wait time in seconds with `--timeout`.

```sh
tasty agent pool-acquire --pool ports --for 600
```

To return it early, run `tasty agent pool-release --pool ports --element a` with the ID you received in place of `a`.

### Controlling concurrency with the machine budget

CPU and memory are unlimited by default. This example gives tasks a shared budget of 8 CPU cores and 32 GiB of memory.

```sh
tasty agent budget-set --cpu 8 --memory 32Gi
tasty agent budget-list
```

You can also change these values under [Resource budget in Settings](../customize/settings.md#resource-budget). Add `--clear-cpu` or `--clear-memory` to `budget-set` to remove one limit, or `--clear` to remove both. Running tasks continue even if you lower the budget.

Specify each task’s requirements in `metadata` under `task`. This example requests half a CPU core and 1 GiB of memory. Use cores or millicores (`m`) for CPU and bytes or `Ki`, `Mi`, `Gi` or `Ti` for memory.

```json
{"resources":{"cpu":"500m","memory":"1Gi"}}
```

Tasty considers requests in arrival order but may grant a smaller request first if it fits the remaining budget. Once requests have waited over 16 minutes, Tasty sets aside resources for the oldest one first. Low available memory can delay new grants even with budget left. In the graph, click a task marked **Budget wait** and check **Reason for waiting**.

By default, tasks wait if a pool element, a share of a named limit or machine resources are unavailable. In `metadata`, set `on_unavailable` to `"fail"` to fail immediately or `{"wait_ms":30000}` to wait up to 30 seconds.

Claude Code and Codex CLI sessions you open directly never wait for budget. Set a per-session share with `tasty agent budget-set --session claude --cpu 0.5 --memory 1Gi`. Each Claude Code session you open from then on counts toward `direct` in `budget-list` until it closes. When the runner opens a new session, it reserves the task requirements and session share together in advance.

### Reserving resources for work outside Tasty

To use the same budget for an external build, reserve resources before starting it. Add `--wait` to wait for approval. Assign the returned `id` to `RESERVATION` and start the build once the status is `granted`.

```sh
tasty agent budget-reserve --cpu 2 --memory 4Gi --holder local-build --wait
tasty agent budget-get --id "$RESERVATION"
```

Release the reservation with `tasty agent budget-release --id "$RESERVATION"` when the build finishes. It also expires when the owning process ends or the time set with `--ttl-ms` elapses. Use `--owner-pid` to specify the owning process.

### Collecting signals with a barrier

If the next task needs ready signals from three sources, create a barrier. Choose a name unique among barriers on this computer using lowercase English letters, digits, `.`, `_` and `-`.

```sh
tasty agent barrier-create --name ready --count-required 3
```

Run the first command once at each source when it’s ready. Use the second to check the current status.

```sh
tasty agent barrier-signal --name ready
tasty agent barrier-state --name ready
```

In a workflow, a task with `command` set to `{"kind":"wait_barrier","name":"ready"}` waits for all three signals.

## More options

<a id="asking-an-agent-and-taking-its-answer-as-the-result"></a>

### Assigning a task to an agent

You can have Codex CLI update the installation instructions in the README, Claude Code review the changes, and Codex CLI make further edits only if the review finds a problem.

Install and enable the plugins you plan to use. Replace all three `cwd` values in the example with your project folder and save the file as `review-loop.json`. If you use just one plugin, set every `provider` to its name (`claude` or `codex`). If you set all three to `codex` and run Codex CLI in a sandbox that blocks network access, `review` fails because `task-submit` can’t reach Tasty to submit the result specified by `output_schema`, while tasks that return the final reply as a string are unaffected.

```json
{
  "contract_version": 2,
  "name": "implement-and-review",
  "local": true,
  "jobs": [
    {
      "id": "main",
      "graph": {
        "tasks": [
          {
            "id": "implement",
            "task": {
              "command": {
                "kind": "agent",
                "provider": "codex",
                "session": {"kind": "new", "cwd": "/home/me/project"},
                "instruction": "Update the installation instructions in the README to match the current code and summarize your changes."
              }
            }
          },
          {
            "id": "review",
            "task": {
              "command": {
                "kind": "agent",
                "provider": "claude",
                "session": {"kind": "new", "cwd": "/home/me/project"},
                "instruction": "Compare the input summary with the actual changes as you review them. If anything needs fixing, set verdict to revise and describe the issues in notes."
              },
              "input_schema": {"type": "object", "fields": {"summary": {"type": "string"}}},
              "input_mapping": {"input_block": true},
              "output_schema": {
                "type": "object",
                "fields": {
                  "verdict": {"type": "enum", "values": ["pass", "revise"]},
                  "notes": {"type": "string"}
                }
              }
            },
            "bindings": {"summary": {"from_task": "implement"}},
            "transitions": {
              "cases": [
                {"when": {"compare": {"path": "/verdict", "op": "eq", "value": "revise"}}, "to": ["fix"]}
              ],
              "no_match": "finish"
            }
          },
          {
            "id": "fix",
            "task": {
              "command": {
                "kind": "agent",
                "provider": "codex",
                "session": {"kind": "new", "cwd": "/home/me/project"},
                "instruction": "Make the fixes requested in the review notes provided as input."
              },
              "input_schema": {"type": "object", "fields": {"notes": {"type": "string"}}},
              "input_mapping": {"input_block": true}
            },
            "bindings": {"notes": {"from_task": "review", "pointer": "/notes"}}
          }
        ]
      }
    }
  ]
}
```

```sh
tasty agent workflow-submit review-loop.json
```

`review` receives the final reply from `implement` as a string in its `summary` input. `input_block` appends the input to the instructions as JSON. `review` uses `tasty agent task-submit` to submit the verdict (`verdict`) and review comments (`notes`) defined in `output_schema`.

- If the verdict is `revise`, `transitions` selects `fix` and `bindings` passes it `notes`. There is no further review after the fixes.
- If the verdict is `pass`, `"no_match": "finish"` marks `fix` as **Not selected** and the workflow succeeds.

<a id="reusing-and-releasing-sessions"></a>

### Reusing a session

To send follow-up instructions to the review session in the same job, bind the session to an input of the next task.

1. In `input_schema`, declare `review_session` as an object with fields `provider` (string) and `surface_id` (`int64`).
2. In `bindings`, add `"review_session":{"from_task":"review","read":"session"}`.
3. Use the same `provider`. In `command`, set `session` to `{"kind":"from_input","pointer":"/review_session"}`.

To pass the session to another job, give it a name in the earlier job’s `result` in the same way. If the earlier job’s ID is `check`, the later job reads it with `{"from_job":"check","pointer":"/outputs/review_session"}`. Tasks sharing a session run one at a time.

<a id="call-another-workflow"></a>

### Calling a child workflow

To invoke a saved workflow, replace `task` with `call`. This example passes input to `test-target@1` and receives the result document from the `test` job.

```json
{
  "id": "check_api",
  "call": {"definition": "test-target@1", "job": "test"},
  "bindings": {"target": {"literal": "api"}}
}
```

- To repeat the call until a condition holds, set the stop condition (`until`) and maximum iteration count (`max_iterations`) in `repeat` under `call`. Check `exhausted` in the result to see if the call used all its iterations.
- To run once per list item, specify the list field (`field`), input name (`item`) and maximum concurrency (`concurrency`) in `foreach`. With the default `collect` setting of `strict`, a single failure fails the call. Set `collect` to `settled` to include failed items in the result or `references` to omit output bodies.

### Collecting results

Set the task’s `command` to `{"kind":"reduce","strategy":{"kind":"all"}}`. The `strategy` field requires an object. A string is rejected.

Add `"bindings":{"records":{"records_of":["build","test"]}}` at the same level as the task’s `id` to wait for both tasks to finish. With `all`, you get the status of each task and whether it produced output, including tasks that failed. To change strategies, set `kind` inside `strategy` to `first_success` for the first successful value, `merge_json` to merge JSON objects or `concat_text` to join strings.

<a id="what-to-read-next"></a>

## Keep exploring

- [Driving terminals with the tasty CLI](cli.md)
- [Working with Claude and Codex](claude-codex.md)
- [Hooks, notifications, and webhooks](hooks-notifications.md)
