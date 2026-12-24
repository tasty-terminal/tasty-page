<!-- source-hash: 0aaab4f6e125 -->
# 将任务分配到多台计算机

通过 Tasty 网络，可以在笔记本电脑上提交任务，在装有构建工具的台式机上运行。此功能从 Tasty 0.18.0 开始提供，只能通过 CLI 配置网络。

- **主节点**（`master`）负责配置网络和分配任务，也可以自己运行任务。
- **中继节点**（`hub`）连接自己列表中的计算机，转发请求和结果。
- **叶节点**（`leaf`）处理收到的请求，不再连接其他计算机。这是默认角色。

## 推荐的工作方式

建议提前配置好网络，把主节点作为 AI 智能体的指挥中心。在主节点上先启动运行器，再启动 AI 智能体并交代工作。智能体创建任务并提交到 Tasty 后，主节点会将每个任务分配给符合要求的计算机。

使用其他计算机时，可以[远程附加到主节点的工作区（attach）](../remote/attach.md)，在同一个工作区继续工作。

## 只用一台计算机

将这台计算机设为主节点即可，无需另行配置网络。接下来直接[提交任务](#提交任务)。

```sh
tasty tool network role master
```

## 连接两台计算机

### 1. 注册远程计算机

在两台计算机上运行 Tasty 0.18.0 或更高版本。确认能从笔记本电脑通过 SSH 连接台式机，然后按照[创建远程连接配置](../remote/attach.md)的步骤保存一份 `tasty-attach` 配置。本例中，连接配置名为 `desk-ssh`，机器列表中的名称为 `desk`。

在笔记本电脑上注册台式机并检查机器列表。配置网络时，Tasty 会尝试连接列表中的所有远程计算机。

```sh
tasty tool machine add desk --profile desk-ssh
tasty tool machine list
```

### 2. 指定角色

在台式机上运行以下命令。

```sh
tasty tool network role leaf
```

将笔记本电脑设为主节点。

```sh
tasty tool network role master
```

### 3. 配置网络并检查结果

在笔记本电脑上配置网络，查看已保存的结果。

```sh
tasty tool network configure
tasty tool network show
```

确认 `desk` 的角色（`role`）为 `leaf`，状态（`state`）为 `connected`。在台式机上运行以下命令可查看主节点的设备 ID。如果台式机未加入任何网络，命令会返回 `null`。

```sh
tasty tool network membership
```

### 通过中继节点连接

如果只有台式机能连接第三台计算机，按步骤 1 在台式机上注册第三台计算机。用以下命令将台式机设为中继节点，然后在笔记本电脑上重复步骤 3。

```sh
tasty tool network role hub
```

## 提交任务

在主节点上启动运行器，提交一个输出计算机名称的任务。本例假定每台计算机都能运行 `hostname` 命令。

```sh
tasty agent task-run --action start
tasty agent task-create --name where --command '{"kind":"run","command":["hostname"]}'
tasty agent task-list --json
```

在 `tasks` 中找到刚创建的 `where`。`state.kind` 表示运行状态，`placed_on.machine` 表示接下任务的计算机。将 `placed_on.device_id` 与配置结果中的设备 ID 核对。如果尚未分配任务，稍后再查看列表。

### 按标签选择计算机

在台式机上查看现有标签，添加 `build`。`set` 会替换整个列表。要保留其他标签，请将它们写在 `build` 后面，用空格分隔。

```sh
tasty tool network labels
tasty tool network labels set build
```

在主节点上刷新标签并提交任务。如果只有台式机带有 `build` 标签，这个任务就只能在台式机上运行。多次指定 `--label` 时，计算机必须具备所有指定的标签。

```sh
tasty tool network labels refresh
tasty agent task-create --name where-build --label build --command '{"kind":"run","command":["hostname"]}'
tasty agent task-list --json
```

### 只在提交任务的计算机上运行

如果任务使用本机独有的文件，提交时加上 `--local`。它不能与 `--label` 同时使用。要在本机运行整个[工作流](tasks.md)，在定义的顶层设置 `"local": true`。

```sh
tasty agent task-run --action start
tasty agent task-create --name here --local --command '{"kind":"run","command":["hostname"]}'
```

### 从中继节点或叶节点提交

未指定 `local` 时，主节点会取走提交的任务并选择运行任务的计算机。如果提交任务的计算机未加入网络，Tasty 会发出警告，暂缓自动运行，直到该计算机加入网络。

在提交任务的计算机上查看已提交的任务并查询结果。将 `3` 替换为提交响应中的 `handed_over.seq` 值。

```sh
tasty tool network handed-over
tasty tool network handed-over 3
```

## 关机或退出网络

**先停止接收新任务或退出网络，再关机。**

- **要先完成已接收的任务**，在这台计算机上运行以下命令。计算机会留在网络中，继续处理已接收的任务。等任务结束后再关机。

```sh
tasty tool network decline-new on
```

重新启动 Tasty 后会恢复接收新任务。要在不重启的情况下恢复接收，运行以下命令。

```sh
tasty tool network decline-new off
```

- **要停止已接收的任务并退出网络**，在中继节点或叶节点上运行以下命令。中继节点还会请求下级计算机断开连接。

```sh
tasty tool network membership leave
```

如果直接关机，主节点会等待这台计算机重新上线。重新启动后，Tasty 会尝试恢复原任务。断开连接时，只有明确退出网络，主节点才会另选计算机从头运行任务。如果主节点还没收到退出通知就关机，可能要等到这台计算机重新上线。

**如果运行任务的计算机上的 Tasty 退出，正在运行的 `run` 命令可能会再执行一次。** 请确保重复执行不会造成问题。例如，向文件追加内容前先检查已有的行，只追加缺少的行。

## 排查问题

在主节点上查看当前配置和上次失败的配置。

```sh
tasty tool network show
tasty tool network show --failed
```

在出现问题的计算机上检查角色、所属网络、拒绝加入的主节点列表、新任务接收状态和待发送列表。

```sh
tasty tool network role
tasty tool network membership
tasty tool network reject list
tasty tool network decline-new
tasty tool network pending
```

- **无法连接。** 确认目标计算机上的 Tasty 正在运行，且直接上级的机器列表中已注册正确的 SSH 连接配置（`tasty-attach`），然后在主节点上重新配置网络。
- **拒绝加入网络。** 如果状态为 `rejected`，在拒绝列表中查找主节点的设备 ID。`other_network` 表示该计算机已加入其他网络。如果仍在本网络中，只是不接收新任务，检查 `decline-new`。
- **没有符合标签要求的计算机。** 如果已连接的计算机中没有一台具备所有必需的标签，Tasty 会拒绝提交或将任务标记为失败。检查拼写，在主节点上刷新标签后重新提交。
- **正在等待结果。** 用 `pending` 查看提交的任务是否仍在列表中。按序号查询时，`answer` 显示最近收到的答复。如果出现 `question.expected_at_ms`，在该预计时间过后用同一序号再次查询。答复也可能更晚到达。
