<!-- source-hash: d5adf653b31f -->

<a id="任务-dag"></a>

<a id="任务顺序管理dag"></a>

# 任务顺序管理（工作流）

可以将任务串起来，在构建成功后启动测试，测试结束后通知结果。每个**任务**执行一条命令。将需要指定顺序或传递值的任务组成一个**作业**，再用一个或多个作业组成**工作流**。

## 准备工作

### 启动运行器

本机的 Tasty 只有一个运行器。在终端中启动运行器并查看状态。

```sh
tasty agent task-run --action start
tasty agent task-run --action status
```

`runner: running (ready=0 running=0)` 表示运行器已启动，没有等待运行或正在运行的任务。每当收到任务或命令结束时，运行器都会查找下一个任务。

重启 Tasty 后，运行记录会保留，运行器处于停止状态。用 `start` 重新启动即可继续。用 `tasty agent task-run --action stop` 单独停止运行器时，正在运行的 `run` 进程会继续执行。状态从 `stopping` 变为 `stopped` 后即可重新启动运行器。

### 在本机运行

创建单个任务时加上 `--local`，在工作流文件中则在顶层写入 `"local": true`。本页示例均在本机运行。

如果省略，网络中的主节点会为每个任务选择运行它的计算机。从其他计算机提交时，响应中会显示 `handed_over` 而非 `run_id`，提交的内容会留在等待转交给主节点的列表中。用 `tasty tool network pending` 查看列表。本机未加入网络时，任务不会启动。

如果只使用一台计算机，可以用 `tasty tool network role master` 将本机设为主节点。这样即使省略 `local` 也会在本机运行。`human_input`、`custom`、`wait_barrier` 任务以及使用已打开会话的 `agent` 任务仍需设置 `"local": true`。

网络配置方法请参阅[将任务分配到多台计算机](network.md)。

### 任务的运行位置

本机有一个工作流专用的工作区，在 `tasty list workspaces` 中标为 `[workflow]`，在普通主窗口中不可见。`run` 命令无需终端即可运行。任务新开的智能体会话会显示在此工作区中。

要查看会话，从**工具** <!-- en: Tools -->菜单打开**显示窗口…** <!-- en: Display windows… -->，选择工作流工作区。关闭显示窗口后，终端和任务会继续运行。无法关闭或删除工作流工作区本身。

<a id="创建任务"></a>

## 运行单个任务

本例需要 `echo` 和用于从 JSON 读取 ID 的 `jq`。在同一终端中依次执行以下命令。

```sh
ID=$(tasty agent task-create --name hello --local --command '{"kind":"run","command":["echo","hello"]}' | jq -r .task_run)
tasty agent task-await --id "$ID"
tasty agent task-get --id "$ID"
```

`task-await` 会等待任务结束。查看 `task-get` 的结果，确认其中有 `state: succeeded` 和 `exit_code: 0`。`standard output:` 下方会显示 `hello`。

即使只创建一个任务，也会生成包含一个作业和一个任务的工作流。提交响应中的 `task_run` 是任务运行 ID（`tr-`），`run_id` 是工作流运行 ID（`w-`）。上述命令将任务运行 ID 存入 `ID`。命令较长时，可以将 JSON 保存到文件中，再用 `--command @hello.json` 指定文件。

## 在工作流中串联多个任务

<a id="一次发送指定类型的任务组"></a>

### 指定顺序

将以下内容保存为 `check.json`。由于 `test` 的 `depends_on` 中指定了 `build`，`build` 成功后就会启动 `test`。这两个任务只用 `sh` 输出简短的消息，省去实际的构建和测试。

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

先检查定义，再提交。`--dry-run` 只检查定义和输入，无法判断命令能否在本机运行。定义有误时，Tasty 会指出错误位置，且不会创建运行。

```sh
tasty agent workflow-submit check.json --dry-run
RUN=$(tasty agent workflow-submit check.json | jq -r .run_id)
tasty agent workflow-get --id "$RUN"
```

两个任务结束后，任务表中 `test` 的 `parents` 显示为 `build`，两行的 `state` 均为 `succeeded`。

<a id="传递前序任务的结果"></a>

### 传递值

`run` 任务默认将退出码传给下一个任务。要从标准输出读取版本号并追加到下一条命令中，使用 `postprocess` 生成输出值。将以下内容保存为 `pass.json`。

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

`note` 结束后，标准输出中会显示 `Release 1.4.0`。版本号按以下步骤传递。

1. `version` 的后处理命令 `jq` 接收 `stdin` 中指定的 JSON 对象，读取 `text` 中的标准输出，再输出 `{"version":"1.4.0"}`。后处理必须指定超时时间（`timeout_ms`），单位为毫秒。
2. `note` 的 `bindings` 从前一个任务的输出中读取 `/version`。这也确定了执行顺序，无需另写 `depends_on`。
3. `input_mapping.args` 将收到的值作为一个参数追加到 `echo Release` 后面。值中的空格和 Shell 语法会原样传递。

要将全部输入以 JSON 格式发送到 stdin，在 `input_mapping` 中设置 `"stdin": true`。已有文件的路径用 `{"file":"/path"}` 传给 `args`。要从输入中获取 `run` 命令或新智能体会话的工作目录，指定 `"input_mapping":{"cwd":"/dir"}`。

<a id="示例实现评审根据判定分支并重新汇合"></a>

### 根据结果选择下一任务

将以下示例保存为 `ask.json`。`build` 结束后，`ask` 会询问是否发布此构建。仅当回复中的 `/choice` 为 `yes` 时，`transitions` 才会执行 `release`。本例只输出 `released`。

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

选择 `no` 时，根据 `"no_match": "finish"` 的设置，`release` 会标为**未选中** <!-- en: Not selected -->，工作流成功结束。可以在[等待人工回复](#等待人工回复)中用此文件尝试回答问题。

没有匹配的分支时，要执行其他任务，在 `otherwise` 中列出任务 ID。默认情况下，匹配多个分支会导致任务失败。要执行所有匹配的分支，使用 `"mode":"all_matches"`。分支汇合处的任务只等待选中的分支。

<a id="将多个作业提交为一次工作流运行"></a>

### 串联多个作业

要在测试失败时也报告结果，将测试和报告分为两个作业，把报告作业的启动条件设为 `all_finished`。将以下内容保存为 `jobs.json`。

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

- `unit` 接收提交时指定的 `target`，输出 `test api`。缺少必填输入 `target` 时无法提交。用 `--input-json` 传递非字符串值，用 `--input-file` 传递文件内容。
- `report` 在 `needs` 中列出的作业全部结束后输出 `done`。省略 `start_when` 时，默认值为 `all_succeeded`，必须等前面的作业全部成功后才会启动。
- `test` 的 `result` 将 `unit` 的退出码命名为 `exit_code`。要在后续作业的任务中读取此值，在 `bindings` 的输入字段中写入 `{"from_job":"test","pointer":"/outputs/exit_code"}`。

### 按名称保存

常用的工作流可以按文件中的名称和指定的版本保存，之后只需更换输入即可运行。

```sh
tasty agent workflow-def-save jobs.json --version 1
tasty agent workflow-def-list
tasty agent workflow-run test-target@1 --input target=api
```

用 `tasty agent workflow-def-delete test-target@1` 删除已保存的定义。

<a id="查看结果"></a>

## 查看运行结果

<a id="等待和管理任务"></a>

### 通过 CLI 查看

用 `workflow-list` 找到工作流运行 ID 并存入 `RUN`。在 `workflow-get` 的任务表中找到 `task_run`，存入 `ID` 即可单独查询该任务。

```sh
tasty agent workflow-list
tasty agent workflow-get --id "$RUN"
tasty agent task-list --state ready,running,unknown
tasty agent task-get --id "$ID"
```

等待前序任务时，任务还没有运行 ID，只会出现在 `workflow-get` 中。加上 `--format json` 即可从 `.workflow.jobs[].slots[]` 读取每个任务的 `id`、`state` 和 `task_run`。用 Graphviz 绘图时指定 `--format dot`。

`task-await` 默认等待 10 分钟，加上 `--timeout-ms 0` 则无限期等待。无论任务已结束（`terminal`）、等待超时（`timed_out`）还是找不到任务（`not_found`），命令的退出码都是 0。在脚本中，先确认响应中的 `outcome` 为 `terminal`，再根据 `state` 判断任务是否成功。

### 查看进度

按 `Alt+Y`（macOS 上按 `Cmd+Y`），或从侧边栏的**工具**菜单打开**工作流** <!-- en: Workflows -->。在本机的运行列表中选择一次运行即可打开图。选择**需要处理** <!-- en: Needs attention -->可查找等待回复、结果未知、进度受阻或失败后尚未恢复的任务。

- 要在标签页中保留此图，在 Surface 中按 `Alt+'` 切换到**工作流** <!-- en: Workflow -->。用 `tasty new tab --pane "$PANE" --type workflow_graph` 打开新标签页。
- 要查找在特定终端中创建的工作流，按 `Alt+G`（macOS 上按 `Cmd+G`）打开子终端图，在终端详情中点击**查看工作流** <!-- en: View workflow -->。
- 点击任务可查看命令、输出和退出码，等待时间和运行时间会分开显示。按 `Esc` 返回原缩放比例的图。创建或修改任务时使用 CLI。

每个作业都有边框，标题栏显示作业 ID 和状态。点击标题栏可查看启动条件和未结束的任务。作业之间的实线表示顺序，点划线表示读取前序作业的结果。

任务之间的实线表示顺序，青绿色点划线表示传值，紫色虚线表示根据结果分支。同一对任务之间既有顺序又有传值关系时，只显示传值连线。选中的分支用粗线表示，未执行的路径保留原线型，改用中性色。

节点左上角的图标表示任务类型。终端表示执行命令，插头表示调用 Tasty 操作，叠层表示汇总结果，锁表示等待，气泡表示智能体任务。将鼠标悬停在节点上可查看任务名称和状态。

| 状态 | 含义 |
|---|---|
| **等待中** <!-- en: Waiting --> | 正在等待前序任务结束。 |
| **就绪** <!-- en: Ready --> | 正在等待运行器启动任务或所需资源可用。 |
| **运行中** <!-- en: Running --> | 任务正在运行。后处理或等待重试时还会显示尝试次数。 |
| **成功** <!-- en: Succeeded --> · **失败** <!-- en: Failed --> | 任务已结束。 |
| **已取消** <!-- en: Cancelled --> · **已跳过** <!-- en: Skipped --> | 任务已取消，或因前序任务失败而跳过。 |
| **未选中** | 选中了其他分支，此任务未执行。 |
| **需要输入** <!-- en: Needs input --> | 任务或智能体会话正在等待回复。任务仍在运行。 |
| **未知** <!-- en: Unknown --> | 无法确定结果（`unknown`）。任务尚未结束，后续任务也会继续等待。 |

Claude Code 或 Codex CLI 会话等待批准时，节点变为黄色，显示 `!` 和已等待的时间。在任务详情中点击**打开会话** <!-- en: Open session -->，直接在会话中回复。工作流提出的问题要[通过 CLI 回复](#等待人工回复)。

### 保存和查看运行记录

`workflow-report` 显示各任务的输入、输出、开始和结束时间、退出码及失败原因。可以按任务和尝试次数筛选。`run` 的标准输出和标准错误各保留最后 64 KiB，查询记录时加上 `--include-raw` 才会显示。

```sh
tasty agent workflow-report "$RUN"
tasty agent workflow-report "$RUN" --task test --attempt 1 --include-raw
```

在任务脚本中，可以用以下任一方式添加备注。在**设置** <!-- en: Settings --> › **其他** <!-- en: Misc --> › **任务流水线** <!-- en: Task pipeline -->中可以更改备注大小上限。

```sh
tasty agent report append '已跳过 3 项测试'
echo '::tasty-report::已重建缓存' >&2
```

<a id="以事件形式接收完成的任务"></a>

### 以事件形式接收完成通知

```sh
tasty events follow --filter 'agent.*'
```

任务结束或屏障关闭时，会以 JSON 格式输出事件，每行一个。用 `task-get` 查看失败原因。连接中断后，带上提示中的 `--offset` 和 `--epoch` 重新执行，或从一开始就加上 `--reconnect`。重启 Tasty 后，以前的事件会消失。

## 等待人工回复

提交之前保存的 `ask.json`。`human_input` 任务 `ask` 提问时，运行列表中会显示 `ask (awaiting_input)`。

```sh
RUN=$(tasty agent workflow-submit ask.json | jq -r .run_id)
tasty agent task-list --state running
```

将 `ask` 的任务运行 ID 存入 `ID`，查看问题。

```sh
tasty agent task-get --id "$ID"
```

```text
phase: awaiting_input
awaiting input (node): Release this build?
choices: yes (Release), no (Stop here)
```

用 `answer with` 所在行的命令回复。也可以在图中的任务详情里点击**复制回复命令** <!-- en: Copy answer command -->，再将命令粘贴到终端中。把下方的 `1.1` 替换为查到的等待 ID。

```sh
tasty agent task-answer --id "$ID" --wait-id 1.1 --choice yes --comment "checked"
tasty agent workflow-get --id "$RUN"
```

在 `--choice` 中填入选项键。回复会以 `{"choice":"yes","comment":"checked"}` 的形式传递，随后启动 `release`。`--comment` 可以省略。没有选项时，用 `--text` 发送字符串，或用 `--answer` 发送 JSON。

如果问题中指定了 `timeout_ms`，在指定的毫秒数内未收到回复，任务就会失败。省略时会无限期等待。

### 从运行中的任务提问

在 `run` 任务的脚本中提问后，同一脚本可以接收回复并继续处理。

```sh
tasty agent task-await-input --prompt "Continue?" --choice yes=Continue --choice no=Stop --wait
```

按上述方法用 `task-answer` 回复。选择 `yes` 时，标准输出会显示 `{"choice":"yes"}`。问题关闭时如果仍未收到回复，退出码为 3。

在 `agent` 任务中，智能体用指令中给出的 `task-await-input` 命令提问，不加 `--wait` 就结束本轮。回复会传到同一任务的下一轮。

<a id="等待和调整"></a>

<a id="顺序和失败处理"></a>

## 失败、重试和取消

默认情况下，前序任务失败后会跳过后续任务。要更改此行为，在与任务 `id` 同级的位置写入 `on_failure`。

| 预期行为 | 设置位置 | `on_failure` 的值 |
|---|---|---|
| 构建失败时也执行清理 | 后续的清理任务 | `{"kind":"continue_downstream"}` |
| 构建失败时运行 `backup` | 可能失败的构建任务 | `{"kind":"fallback","task":"backup"}` |

**作业结束后，结果即已确定，无法重试。** 即使只运行了一个任务，失败后也要先解决问题再重新提交。

作业仍在运行时，可以单独重试失败、已取消、已跳过或结果未知的任务。例如，`build` 失败时，如果同一作业中还有其他任务在运行，使用以下命令。

```sh
tasty agent workflow-retry "$RUN" build
```

已跳过的后续任务不会自动启动，需单独重试。有任务运行 ID 时也可以用 `tasty agent task-retry --id "$ID"` 重试。如果状态为 `unknown`，先确认命令是否已执行，以免重复操作。

取消时也要逐个指定任务。使用 `tasty agent workflow-cancel "$RUN" build` 或 `tasty agent task-cancel --id "$ID"`。

已结束的运行会在 7 天后自动清理。要立即删除，先用以下命令查看删除范围，再去掉 `--dry-run` 执行。子运行和任务运行记录也会一并删除。

```sh
tasty agent workflow-delete "$RUN" --dry-run
```

<a id="并发限制和信号"></a>

## 资源池和限额

### 使用命名限额限制并发数

要让构建最多同时运行两个，将名为 `build` 的限额设为 2，指定每次构建占用 1 个单位。

```sh
tasty agent budget-set --limit build=2
tasty agent task-create --name build --local --command '{"kind":"run","command":["echo","built"]}' --metadata '{"resources":{"limits":{"build":1}}}'
tasty agent budget-list
```

如果两个运行中的任务各占用该限额的 1 个单位，第三个任务就会以 `ready` 状态等待。在工作流文件的 `task` 中，与 `command` 并列写入 `"metadata":{"resources":{"limits":{"build":1}}}`。请求未定义的限额或请求量超过限额总量时，任务会立即失败。

用 `tasty agent budget-set --clear-limit build` 删除限额。限额和资源池的名称长度为 1～64 个字符，只能使用小写英文字母、数字、`_` 和 `-`。

### 每个任务从资源池领取一个资源

如果每个任务需要不同的端口号，将可用端口号注册到资源池中。将以下内容保存为 `ports.json`。

```json
{"name": "ports", "elements": [{"id": "a", "value": 4001}, {"id": "b", "value": 4002}]}
```

```sh
tasty agent pool-def-save ports.json
tasty agent pool-list --pool ports
```

将以下内容保存为 `serve.json`。`take` 从资源池领取一个空闲元素，`/port/value` 将对应的端口号传给命令。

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

领到元素 `a` 时会输出 `port 4001`。任务结束后，元素会归还资源池。要让下一个任务继续使用同一元素，在对应输入的 `bindings` 中写入 `{"from_task":"serve","read":"element","pointer":"/port"}`。

要直接从终端借用元素 600 秒，使用以下命令。没有空闲元素时命令会立即失败。要等待，加上 `--wait`，用 `--timeout` 指定等待秒数。

```sh
tasty agent pool-acquire --pool ports --for 600
```

要提前归还，将 `tasty agent pool-release --pool ports --element a` 中的 `a` 换成领到的元素 ID 后执行。

### 使用本机资源预算控制并发

CPU 和内存默认不设上限。以下示例将任务共享的资源预算设为 8 个 CPU 核心和 32 GiB 内存。

```sh
tasty agent budget-set --cpu 8 --memory 32Gi
tasty agent budget-list
```

也可以在[设置的资源预算](../customize/settings.md#资源预算)中修改。给 `budget-set` 加上 `--clear-cpu` 或 `--clear-memory` 可取消单项限制，加上 `--clear` 可取消两项限制。调低预算后，正在运行的任务会继续执行。

在每个 `task` 的 `metadata` 中指定所需资源。以下示例请求半个 CPU 核心和 1 GiB 内存。CPU 用核心或毫核（`m`）表示，内存用字节或 `Ki`、`Mi`、`Gi`、`Ti` 表示。

```json
{"resources":{"cpu":"500m","memory":"1Gi"}}
```

Tasty 按等待先后检查请求，但可能优先批准剩余预算能满足的小额请求。对于等待超过 16 分钟的请求，会优先为等待最久的请求留出所需份额。实际可用内存不足时，即使预算有余，也可能暂缓批准新请求。在图中点击标有**等待资源预算** <!-- en: Budget wait -->的任务，查看**等待原因** <!-- en: Reason for waiting -->。

资源池元素、限额或本机资源预算暂时不足时，任务默认等待。将 `metadata` 中的 `on_unavailable` 设为 `"fail"` 会立即失败，设为 `{"wait_ms":30000}` 则最多等待 30 秒。

直接打开的 Claude Code 和 Codex CLI 会话不会等待预算。用 `tasty agent budget-set --session claude --cpu 0.5 --memory 1Gi` 设置单个会话的份额后，之后打开的 Claude Code 会话都会计入 `budget-list` 的 `direct`，直到会话关闭。运行器打开新会话时，会提前一并预留任务所需的资源和会话份额。

### 为 Tasty 外运行的任务预留资源

外部构建要使用同一预算时，先预留资源。加上 `--wait` 可等待批准。将响应中的 `id` 存入 `RESERVATION`，确认状态为 `granted` 后再开始构建。

```sh
tasty agent budget-reserve --cpu 2 --memory 4Gi --holder local-build --wait
tasty agent budget-get --id "$RESERVATION"
```

构建结束后，用 `tasty agent budget-release --id "$RESERVATION"` 释放预留资源。持有预留资源的进程结束或 `--ttl-ms` 指定的时间到期时，也会自动释放。可以用 `--owner-pid` 指定持有进程。

### 使用屏障收集信号

如果下一任务需要等到三处都发出就绪信号才能启动，创建一个屏障。用小写英文字母、数字、`.`、`_` 和 `-` 命名，名称不能与本机其他屏障重复。

```sh
tasty agent barrier-create --name ready --count-required 3
```

每处就绪后各执行一次第一条命令。用第二条命令查看当前状态。

```sh
tasty agent barrier-signal --name ready
tasty agent barrier-state --name ready
```

在工作流中，`command` 为 `{"kind":"wait_barrier","name":"ready"}` 的任务会等到收齐三个信号。

## 更多用法

<a id="让智能体执行任务并将回答作为结果"></a>

### 将任务交给智能体

例如，可以让 Codex CLI 更新 README 中的安装说明，再由 Claude Code 评审更改。只有发现问题时，才由 Codex CLI 继续修改。

安装并启用要使用的插件。将以下示例中 3 处 `cwd` 的值替换为实际的项目文件夹，然后保存为 `review-loop.json`。如果只用一个插件，将所有 `provider` 都设为该插件的名称（`claude` 或 `codex`）。如果全部设为 `codex`，并在禁止访问网络的沙盒中运行 Codex CLI，`task-submit` 就无法连接到 Tasty，导致用 `output_schema` 指定结果类型的 `review` 任务失败，但以最后一条回复作为字符串结果的任务不受影响。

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
                "instruction": "根据当前代码更新 README 中的安装说明，并概述所做的更改。"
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
                "instruction": "评审时请将输入中的摘要与实际更改进行对照。如需修改，将 verdict 设为 revise，并在 notes 中写明需要修改的内容。"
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
                "instruction": "根据输入中的评审意见进行修改。"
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

`implement` 的最后一条回复会作为字符串传给 `review` 的输入字段 `summary`。`input_block` 会将输入以 JSON 格式附加到指令末尾。`review` 通过 `tasty agent task-submit` 提交 `output_schema` 中定义的评审结论（`verdict`）和评审意见（`notes`）。

- 如果结论为 `revise`，`transitions` 会选中 `fix`，`bindings` 会将 `notes` 传给它。修改后不再评审。
- 如果结论为 `pass`，根据 `"no_match": "finish"` 的设置，`fix` 会标为**未选中**，工作流成功结束。

<a id="复用和释放会话"></a>

### 复用会话

要在同一作业中向评审会话发送后续指令，将该会话绑定到下一任务的输入。

1. 在 `input_schema` 中将 `review_session` 声明为对象，字段为 `provider`（字符串）和 `surface_id`（`int64`）。
2. 在 `bindings` 中写入 `"review_session":{"from_task":"review","read":"session"}`。
3. 使用相同的 `provider`，将 `command` 中的 `session` 设为 `{"kind":"from_input","pointer":"/review_session"}`。

要将会话传给其他作业，在前序作业的 `result` 中用同样的方式为会话命名。若前序作业的 ID 为 `check`，后续作业就用 `{"from_job":"check","pointer":"/outputs/review_session"}` 读取。使用同一会话的任务会依次执行。

<a id="调用其他工作流"></a>

### 调用子工作流

要调用已保存的工作流，用 `call` 替换 `task`。以下示例向 `test-target@1` 传递输入，并接收 `test` 作业的结果文档。

```json
{
  "id": "check_api",
  "call": {"definition": "test-target@1", "job": "test"},
  "bindings": {"target": {"literal": "api"}}
}
```

- 要重复调用直到满足条件，在 `call` 的 `repeat` 中指定结束条件（`until`）和最大次数（`max_iterations`）。可以通过结果中的 `exhausted` 查看是否已用完次数。
- 要对列表中的每一项执行一次，在 `foreach` 中指定列表字段（`field`）、接收该项的输入名称（`item`）和最大并发数（`concurrency`）。当 `collect` 使用默认值 `strict` 时，任一项失败都会导致调用失败。将 `collect` 设为 `settled` 可在结果中保留失败项，设为 `references` 则省略输出正文。

### 汇总结果

将任务的 `command` 设为 `{"kind":"reduce","strategy":{"kind":"all"}}`。`strategy` 必须是对象，传入字符串会被拒绝。

在与任务 `id` 同级的位置写入 `"bindings":{"records":{"records_of":["build","test"]}}`，即可等待两个任务都结束。`all` 会汇总每个任务的状态和是否有输出，包括失败的任务。要更换策略，修改 `strategy` 中的 `kind` 值。只取第一个成功结果用 `first_success`，合并 JSON 对象用 `merge_json`，拼接字符串用 `concat_text`。

<a id="接下来阅读"></a>

## 相关阅读

- [使用 tasty CLI 操作终端](cli.md)
- [配合 Claude 和 Codex 使用](claude-codex.md)
- [钩子、通知和 Webhook](hooks-notifications.md)
