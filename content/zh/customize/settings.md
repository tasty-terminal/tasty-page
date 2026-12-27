<!-- source-hash: f156b2d512a7 -->
# 设置

Tasty 的 Shell、字体、语言等可在设置窗口中更改，也可直接编辑 `~/.tasty/config.toml` 进行配置。按键绑定和主题在各自的指南中详细说明。

## 按用途查找

- [Shell 与输入](#终端)
- [显示与字体](#外观)
- [按键组合](keybindings.md)
- [主题](themes.md)
- [插件](../plugins/index.md)
- [自动化](scripts.md)

## 打开设置窗口

点击侧边栏最底部的 **设置** <!-- en: Settings --> 按钮，或按 `Ctrl+,`。
再次按相同快捷键即可关闭设置窗口。 <!-- en: Press the same shortcut again to close the settings window. -->

<!-- tasty-diagram: settings-window -->
```
┌─────────────────────────────────────────────────────────────┐
│ [常规] [终端] [外观] [按键绑定] [处理器] [其他] [插件]        │  顶部标签页
├──────────────┬──────────────────────────────────────────────┤
│ 筛选分区…    │                                              │
│ ▸ 常规       │   所选分区的设置项                           │
│   通知       │                                              │
│   辅助功能   │                                              │
├──────────────┴──────────────────────────────────────────────┤
│                                        [ 取消 ]  [ 保存 ]   │
└─────────────────────────────────────────────────────────────┘
```

- 顶部有 7 个标签页：**常规** <!-- en: General --> · **终端** <!-- en: Terminal --> · **外观** <!-- en: Appearance --> · **按键绑定** <!-- en: Keybindings --> · **处理器** <!-- en: Handler --> · **其他** <!-- en: Misc --> · **插件** <!-- en: Plugins -->。
- 左侧列表显示该标签页的分区。在上方的 **筛选分区…** <!-- en: Filter sections… --> 中输入文字即可筛选列表。切换标签页会清除搜索词。
- 点击 **保存** <!-- en: Save --> 后，会将更改的设置应用到界面并开始保存文件。写入文件期间可继续工作。点击 **取消** <!-- en: Cancel --> 会丢弃编辑内容。标题区域没有关闭按钮。
- 设置窗口打开期间，智能体通过命令更改的设置（输入规则、远程传输、允许外部 Webhook 等）在点击 **保存** 后仍会保留。保存只覆盖在此窗口中更改的项。如果两边更改了同一项，则保留此窗口中的值。
- 无法应用已保存的设置时，会显示错误通知，设置保持原样。如果已应用到界面，但无法写入 `config.toml`，则显示警告通知。此时更改的设置会在重启 Tasty 后丢失。
- 如果其他程序在 Tasty 读取 `config.toml` 后更改了该文件，Tasty 会报告保存失败，不会覆盖文件。要读取外部更改的设置，请重启 Tasty。
- 首次启动时校正的设置与已确认的 Shell 路径会一同保存。等待保存结果期间，加载界面会持续更新。运行期间即使仍有保存操作在等待，新窗口也会使用本次运行中已应用的最新设置。
- **语言：** <!-- en: Language: --> 需要保存并重启 Tasty 后才会生效。**终端** 标签页的 **性能** <!-- en: Performance --> 分区中，三项设置均从保存后新打开的终端开始生效。保存 **帧率** <!-- en: Frame rate --> 设置后，所有已打开的窗口都会立即应用更改，无需重启 Tasty。
- 数值框通过 **输入** 更改，没有可通过拖动增减数值的框。输入期间不会自动校正数值，离开输入框或按 `Enter` 时才会调整到允许范围内——输入超出范围的值时，输入框边框会变为警告色，下方会用一行显示允许范围和实际将保存的值。
- 整数框会根据数值长度变宽，以显示完整数值，输入期间也会随每个字符变宽。单位显示在框后。部分设置项会原样显示配置文件中超出范围的值。但如果 `[remote_attach] heartbeat_timeout_secs` 超出 10~600 范围，读取时会恢复为默认值 30，并重新保存到配置文件，警告仅写入日志。
- 如果设置窗口缩得过窄，某项的输入控件无法放在名称旁边，则仅将该项的控件移到名称下方。重新加宽后会移回旁边。

## 各标签页的设置项

### 常规

| 分区 | 设置项 |
|------|------|
| **常规** | **启动时恢复布局：** <!-- en: Restore layout on startup: --> · **重启时恢复 Surface 内容：** <!-- en: Restore surface content on restart: -->（终端回滚缓冲区）· **工作区分类（文件夹）：** <!-- en: Workspace categories (folders): --> · **切换到下一个或上一个工作区时跨分类：** <!-- en: Next/prev workspace crosses categories: --> · **文件浏览器：刷新文件详细信息：** <!-- en: Explorer: refresh file details: -->（默认关闭——开启后，打开的文件夹内文件的大小和修改时间变化也会在几秒内反映，但每次检查都会读取该文件夹的所有条目。[文件浏览器](../using/files.md)）· **关闭行为：** <!-- en: Close behavior: -->（询问 / 最小化到后台 / 退出）· **滚轮滚动距离：** <!-- en: Wheel scroll distance: -->（10~200 pt，默认 50）——滚轮滚动一格的距离，统一应用于窗口内所有位置 · **语言：** <!-- en: Language: -->（English / 한국어 / 日本語 + 已安装的[语言包](#添加语言语言包)）· **属性中的时间格式** <!-- en: Time format in Properties -->（精确到分 / 精确到秒 / 秒 + UTC 偏移量，默认精确到分——用于文件浏览器属性窗口中的修改时间、创建时间、目标修改时间，以本机时区为准。也会立即应用于已打开的属性窗口）· **接受其他计算机的 Webhook 调用：** <!-- en: Accept webhook calls from other computers: -->（默认关闭，从下次启动开始生效——[Webhook](../agents/hooks-notifications.md)） |
| **通知** <!-- en: Notifications --> | **启用通知** <!-- en: Notifications enabled --> · **声音** <!-- en: Sound --> · **合并间隔（ms）：** <!-- en: Coalesce interval (ms): --> |
| **辅助功能** <!-- en: Accessibility --> | **减少动态效果** <!-- en: Reduced motion -->（关闭短暂提示和叠加层的淡入淡出、加载指示器旋转、模态框抖动）· **显示修饰键提示** <!-- en: Show modifier key hints --> |
| **叠加层** <!-- en: Overlay --> | **短暂提示显示时长** <!-- en: Toast duration -->（1~10 秒） |
| **远程传输** <!-- en: Remote transfer --> | **保存文件夹** <!-- en: Save folder -->（默认 `~/.tasty/transfers/`）· **最大容量** <!-- en: Maximum size -->（MiB）——从远程工作区接收的文件的保存位置 |
| **远程附加** <!-- en: Remote attach --> | **附加连接** <!-- en: Attach connections --> 下的 **断开前等待时长** <!-- en: Disconnect after -->——单位为秒，默认 30，范围 10~600。远程附加连接中对端无响应时，断开前等待的时间 · **重新连接尝试时长** <!-- en: Keep reconnecting for --> ——默认 300 秒，范围 0~3600 秒 |
| **显示** <!-- en: Display -->（仅 macOS） | **Cmd 键显示** · **Option 键显示** · **Shift 键显示**——选择以文本或符号显示快捷键 |
| **权限** <!-- en: Permissions -->（仅 macOS） | **完全磁盘访问权限** <!-- en: Full Disk Access --> · **屏幕录制** <!-- en: Screen recording --> 状态，**请求所有权限** <!-- en: Request all permissions -->（一次请求文件夹和屏幕录制权限），完全磁盘访问权限行的 **打开系统设置** <!-- en: Open System Settings --> |

关闭 **重启时恢复 Surface 内容** 后，从下次运行开始不再恢复之前的终端内容。已保存的旧内容也不会恢复，但标签页布局和工作目录仍会恢复。恢复已关闭的标签页（`Ctrl+Shift+T`）时，只要此设置处于关闭状态，也不会填入终端内容。

将指针停在短暂提示上时，该提示会继续显示。已经开始淡出的提示也会恢复清晰。移开指针后，会重新按完整的**短暂提示显示时长**计时。在提示上点击或拖动时，输入会传给下方的内容。

**远程传输** 的保存文件夹旁的 **浏览…** 会打开设置内的 Tasty 文件夹选择器。用 **选择文件夹** 确认所选子文件夹或当前文件夹后，只会更改输入框。点击设置中的 **保存** 才会应用。取消或按 Esc 会保留原文件夹值。

在 **设置** <!-- en: Settings --> › **常规** <!-- en: General --> › **远程附加** 中更改 **断开前等待时长**。按 Enter 或移至其他输入框确认输入时，超出范围的数值会调整：小于 10 秒调整为 10 秒，大于 600 秒调整为 600 秒。保存的值无需重启即可应用于新连接，已打开的连接保持原样。两端 Tasty 各自使用自己的值，因此对端可能先断开。不读取配置文件的 CLI 附加使用 30 秒。

**设置** <!-- en: Settings --> › **常规** <!-- en: General --> › **远程附加** <!-- en: Remote attach --> 中的 **重新连接尝试时长** <!-- en: Keep reconnecting for --> 控制已保存远程行的连接中断后自动重新连接的持续时间。默认 300 秒，范围 0~3600 秒，0 禁用自动重新连接。不适用于手动断开的连接。配置键为 `[remote_attach] reconnect_timeout_secs`。

### 附加期间的剪贴板和通知设置

通过 GUI 附加且两端的 Tasty 均支持此功能时，远程程序发出的 OSC 52 读取请求由本地 `config.toml` 中 `[general]` 节的 `allow_clipboard_read` 设置控制。此设置默认关闭。是否播放通知声音仅取决于本地的 `notification.sound` 设置。

连接 GUI 服务器时，服务器必须开启 `notification.enabled`，OSC 通知才会发出声音。响铃通知还需要开启服务器的 `general.bell_notification`。连接无界面服务器时，本地 Tasty 根据本地的 `notification.enabled` 和 `general.bell_notification` 设置创建 OSC 通知和响铃通知。详见[附加期间的通知](../agents/hooks-notifications.md#remote-attach-notifications)。

### 终端

| 分区 | 设置项 |
|------|------|
| **常规** | **Shell：** <!-- en: Shell: --> · **启动命令：** <!-- en: Startup command: --> · **回滚缓冲区行数：** <!-- en: Scrollback lines: -->（默认 10000）· **关闭运行中的进程前确认：** <!-- en: Confirm close running process: --> · **继承工作目录：** <!-- en: Inherit working directory: --> · **屏幕反色闪烁（DECSCNM）：** <!-- en: Reverse-screen flash (DECSCNM): --> · **显示响铃通知：** <!-- en: Show bell notification: --> · **点击链接的修饰键：** <!-- en: Link click modifier: -->（Ctrl / Alt / 禁用左键点击打开）· macOS：**将 Option 用作 Meta：** <!-- en: Use Option as Meta: --> |
| **输入** <!-- en: Input --> | 按终端应用设置的 **使用 Shift+Enter 发送换行符** <!-- en: Send a newline with Shift+Enter --> 规则——添加可执行文件名（例如 `claude`）并开启后，该应用接收输入期间，`Shift+Enter` 会发送换行符（LF）。关闭或没有规则时，按平台默认方式发送 |
| **鼠标捕获** <!-- en: Mouse Capture --> | **显示鼠标捕获提示：** <!-- en: Show mouse-capture hint: --> · **让 Tasty 处理这些程序中的点击** <!-- en: Let Tasty handle clicks in these programs --> · **不为这些程序显示捕获通知** <!-- en: Don't show the capture notice for these programs -->——进程名或 `ht*` 等模式 |
| **TUI** | **允许读取剪贴板（OSC 52）：** <!-- en: Allow clipboard read (OSC 52): -->——默认关闭。开启后，终端内的程序可以读取剪贴板 |
| **性能** <!-- en: Performance --> | **定向 PTY 轮询** <!-- en: Targeted PTY polling --> · **回滚缓冲区磁盘交换** <!-- en: Scrollback disk swap -->（将超出回滚缓冲区行数的行移到磁盘）· **磁盘保留行数** <!-- en: Lines kept on disk -->（默认 10000，-1 表示无限制——独立于回滚缓冲区行数，超出后从最旧的行开始丢弃）。输入框后显示单位 **行** <!-- en: lines -->，值为 -1 时，单位会替换为 **无限制** <!-- en: no limit -->。输入超出范围的值时，框下会显示“请输入 -1 或 0 到 100000000 之间的数值。”。如标签页顶部说明所述，这三项设置均从保存后新打开的终端开始生效，已打开的终端不会立即更改 |
| **帧率** <!-- en: Frame rate --> | **输出帧率** <!-- en: Output frame rate -->（默认 30 fps）· **输入帧率** <!-- en: Input frame rate -->（默认 60 fps） |

**帧率** 的两个列表均提供 **匹配显示器** <!-- en: Match monitor -->，以及 15、30、60、120、144、240 fps 中不超过已连接显示器最高刷新率的选项。最高刷新率四舍五入取整，未报告刷新率的显示器按 60 Hz 计算。若已保存的值超过这一上限，该值会显示为 **{n} fps（超出刷新率）** <!-- en: {n} fps (above monitor) --> 并保持选中。即使选择 **匹配显示器**，实际重绘频率也不会超过窗口所在显示器的刷新率。

将 **链接点击修饰键** 设为 **禁用左键点击打开** <!-- en: Disable left-click opening --> 后，左键点击不会打开链接。仍可在不按修饰键的情况下将鼠标悬停在链接上使其显示，也可继续使用链接上的右键菜单。弹窗或横幅可能阻止链接显示。鼠标捕获设置项的含义见[使用终端](../using/terminal.md)。

### 外观

| 分区 | 设置项 |
|------|------|
| **主题** <!-- en: Theme --> | 主题卡片列表——[主题](themes.md) |
| **颜色** <!-- en: Colors --> | 按项覆盖当前主题的颜色——[主题](themes.md) |
| **常规** | **默认字体设置** <!-- en: Default Font Settings -->：**字体：** <!-- en: Font family: --> · **自定义字体文件：** <!-- en: Custom font file: --> · **字号：** <!-- en: Font size: -->（默认 14）· **行高：** <!-- en: Line height: --> · **字体 DPI 缩放：** <!-- en: Font DPI scaling: -->（自动 / 固定）。以及 **连字：** <!-- en: Ligatures: --> · **背景不透明度：** <!-- en: Background opacity: --> |
| **显示** <!-- en: Display --> | **界面缩放** <!-- en: UI Scale -->——小 / 中 / 大 |
| **栏** <!-- en: Bars --> | 启用或关闭栏、设置侧边栏宽度、调整小组件布局 |
| **工具栏** <!-- en: Toolbars --> | 编辑和预览工具栏项目 |
| **Tasty** | 按钮、侧边栏、标签页的颜色——**强调色** <!-- en: Accent --> · **侧边栏背景** <!-- en: Sidebar background --> · **活动标签页指示器** <!-- en: Active tab indicator -->（下划线 / 填充 / 圆点） |
| **终端** | 终端 Surface 的 **获焦点时的背景** <!-- en: Focused background --> · **未获焦点时的背景** <!-- en: Unfocused background --> 和单独的字体设置 |
| **文件浏览器** <!-- en: Explorer --> | 文件浏览器专用的单独字体设置 |
| **Markdown** · **HTML** | 插件添加的页面——Markdown 单独字体设置和 **允许远程内容** <!-- en: Allow remote content -->，HTML 查看器的 **默认缩放** <!-- en: Default zoom --> · **配色方案** <!-- en: Color scheme --> · **允许远程内容** · **在沙箱中运行脚本** <!-- en: Sandbox scripts --> |

如果 `custom_font_path` 指定的字体文件可读取且能在终端使用，终端会优先使用该文件。即使 `font_family` 为空或指定了其他字体，文件仍然优先。文件缺少的字形会依次从指定字体、随附的 D2Coding 和操作系统的回退字体中查找。如果文件无法读取或使用，终端会跳过该文件，并使用指定字体或默认字体。新开窗口或重启 Tasty 后，保存的字体文件和行高仍会生效。

字体设置中，**常规** 的默认值统一应用于终端、Markdown、文件浏览器；在各分区关闭 **使用默认值** <!-- en: Use default --> 后，仅该种类使用不同的值。**字体 DPI 缩放** 为 **自动** 时，不同显示器上的文字物理尺寸相同；为 **固定** 时，像素尺寸相同，因此高分辨率显示器上的文字会变小。

打开 **字体族** 列表后，可在顶部搜索框输入部分名称进行筛选，关闭列表会清除搜索词。**monospace（默认）** <!-- en: monospace (default) --> 项始终位于最顶部，不受搜索词影响，可随时返回默认字体。

**字体族** 或 **自定义字体文件** 的值无法使用时，会在对应输入框下方显示错误。本机未安装的字体名称也会显示为错误。输入框有焦点或字体列表打开时，以及正在检查输入值期间，会隐藏错误文字和红色标记。无法使用的值也可以 **保存**，值会原样保存，界面会使用其他字体显示。点击 **保存** 后，主窗口会立即为每个无法使用的值显示一条警告通知，通知正文中会显示对应的值。再次保存相同的值不会增加通知，在设置窗口中输入时也不会显示通知。有多个主窗口时，通知会显示在有焦点的主窗口中，显示时长遵循 **常规** 标签页中 **叠加层** 下的 **短暂提示显示时长** 设置。

在 **栏** 的 **主窗口** <!-- en: Main window --> 示意图中，选择要编辑的边（**左侧边栏** <!-- en: Left sidebar -->、**顶部栏** <!-- en: Top bar -->、**右侧边栏** <!-- en: Right sidebar -->、**底部栏** <!-- en: Bottom bar -->）。点击角落的按钮，相邻的另一栏就会延伸到该角。关闭 **启用此栏：** <!-- en: Use this bar: --> 后，已放置的小组件仍会保留。侧边栏的 **宽度：** <!-- en: Width: --> 可选 **窄** <!-- en: Narrow -->、**中等** <!-- en: Medium --> 或 **宽** <!-- en: Wide -->。

在 **小组件** <!-- en: Widgets --> 列表中，可以调整顺序，也可以选择 **移至其他栏** <!-- en: Move to --> 或 **移除** <!-- en: Remove -->。**添加小组件** <!-- en: Add widget --> 菜单中有 **标志** <!-- en: Logo -->、**工作区** <!-- en: Workspaces -->、**通知** 和 **工具栏 N** <!-- en: Toolbar N -->。将指针悬停在灰色菜单项上即可查看原因：**仅可放置在侧边栏** <!-- en: Sidebars only -->、**此栏已关闭** <!-- en: This bar is off --> 或 **已放置** <!-- en: Already placed -->。长度选 **固定** <!-- en: Fixed --> 时，可指定 1~8192 的值。只有侧边栏中的工作区还可以选择 **填充** <!-- en: Fill -->。

在 **工具栏** 中选择已放置在栏中的工具栏，即可查看项目列表和预览。点击 **添加项目** <!-- en: Add item --> 可添加 **工具** <!-- en: Tools -->、**插件**、**设置** 和 **折叠** <!-- en: Collapse -->，也可在列表中调整顺序或移除项目。**折叠** 会收起工具栏所在的栏。移除工具栏时，其项目列表也会被删除。新工具栏的项目列表为空。编辑完栏和工具栏后，点击 **保存** 应用更改。

### 按键绑定

见[按键绑定](keybindings.md)。

### 处理器

这些表用于设置打开文件时“识别文件种类”的规则和“用什么打开”。默认设置即可自动打开 Markdown、图片、HTML，通常无需修改。

- **文件扩展名映射** <!-- en: File Extension Mapping -->——多个检测器匹配同一扩展名时的优先级。
- **文件检测器** <!-- en: File Detectors -->——通过扩展名、路径模式识别文件种类的规则。列表按尝试检测器的顺序显示。可添加用户规则，使用已有检测器 id 添加时，会将自定义规则加入该检测器。删除仅移除自行添加的部分，内置和插件规则会保留。更改在保存时应用，此前可通过每行的撤销操作取消。
- **文件处理器** <!-- en: File Handlers -->——用哪种 Surface 打开已识别的种类，或是否交给操作系统默认应用。列表按执行顺序排列。priority 较低的优先；相同时，按用户、插件、内置的顺序执行。
- **钩子处理器** <!-- en: Hook Handlers -->——收到钩子或 Webhook 事件时执行的 Shell 命令和内部操作列表。[钩子、通知、Webhook](../agents/hooks-notifications.md)。

这些表保存在 `~/.tasty/file-handlers.toml` 和 `~/.tasty/hook-handlers.toml` 中，而非 `config.toml`。

### 其他

- **脚本** <!-- en: Scripts -->——注册通过按键绑定或事件执行的 Lua 脚本（[Lua 脚本](scripts.md)）。输入文件路径（例如 `~/.tasty/scripts/my-script.lua`）和显示名称，在 **按键绑定** > **运行脚本** 中分配按键绑定。注册后文件发生更改时，会显示 **已更改** <!-- en: changed --> 标记，并在下次运行时请求确认。
- **任务流水线** <!-- en: Task pipeline -->——工作流运行报告中记录的大小上限。超过 **单条记录大小上限** <!-- en: Note size limit --> 的记录会被截断，超过 **单次尝试报告上限** <!-- en: Attempt report limit --> 的记录不会保存，只统计数量。前一个值必须始终小于后一个值（[运行记录](../agents/tasks.md#保存和查看运行记录)）。
- **父子关系图** <!-- en: Child graph -->——在 `[child_graph]` 下启用 `show_full_tree`，新打开的父子关系图就会显示整棵树。默认关闭。在已打开的图中切换复选框只影响当前图。
- **异常检测** <!-- en: Anomaly detection -->——更改内存增长、重复调用、调用激增的通知显示和阈值。这些是正常任务也可能触发的候选信号。重复调用统计的是同一调用的重复次数，而非响应延迟。关闭通知后仍会继续检测和记录，数值也可编辑。保存的值从下一次判定开始生效。超出范围的数值会在按 Enter 或移至其他输入框时校正，取消会丢弃编辑内容。

#### 资源预算

在 **其他** 标签页的 **资源预算** <!-- en: Resource budget --> 页面设置本机资源预算和单会话用量。

- 在 **本机资源预算** <!-- en: Machine budget --> 中分别设置 CPU 和 **内存** <!-- en: Memory --> 上限。CPU 可输入核心数（`2`、`0.5`）或毫核数（`1500m`），内存可输入带 `Ki`、`Mi`、`Gi` 或 `Ti` 后缀的整数或字节数。留空表示无限制。保存时，预算以毫核和 MiB 为单位向下取整。如果预算保存为 0，会提示请求此资源的任务无法启动。
- 在 **单会话资源量** <!-- en: Per-session amounts --> 中设置每个 **Claude 会话** <!-- en: Claude session --> 和 **Codex 会话** <!-- en: Codex session --> 的用量。单位与本机资源预算相同，留空按 0 计。用量以毫核和 MiB 为单位向上取整，保存的值适用于之后打开的会话。
- **本机：** <!-- en: This machine: --> 显示逻辑核心数和总内存。**实测平均值：** <!-- en: Measured average: --> 显示打开设置窗口时测得的同类运行中会话的平均值，包括会话及其子进程的内存用量，以及会话启动以来的平均 CPU 用量。测量值仅供参考。如果没有测量过会话，会显示 **暂无测量值** <!-- en: No measurements yet -->。
- 如果同一用户在本机运行的其他 Tasty 实例也设有资源预算，界面会显示警告。各实例分别计算资源预算，因此预算总量可能超过本机的实际资源。

任务所需资源和通过 CLI 预留资源的方法见[使用本机资源预算控制并发](../agents/tasks.md#使用本机资源预算控制并发)。

### 插件

这里显示已安装的[插件](../plugins/index.md)提供的设置页面。例如，安装 **Claude Code** 和 **Codex** 后，这里会显示各自的设置页面。

## 添加语言（语言包）

Tasty 内置 English · 한국어 · 日本語 三种语言。其他语言可自行放入 **语言包**，
随后会一同显示在语言列表中。

### 创建语言包

在 `~/.tasty/lang/` 下创建 **以语言代码命名的文件夹**，并在其中放入 `pack.toml`。
例如法语为 `~/.tasty/lang/fr/pack.toml`。

```toml
[meta]
name = "Français"          # 语言列表中显示的名称（省略时使用文件夹名）

[font]                     # 必填——仅使用下面四项中的一项
builtin = true             # 所需字符均可使用 Tasty 默认字体显示
# file = "fonts/x.ttf"     # 随语言包放在文件夹内的字体文件
# family = "Noto Sans"     # 本机已安装的字体名称
# candidates = ["fonts/x.ttf", "Noto Sans"]   # 从上到下依次尝试

[button]                   # 从这里开始是要翻译的文本
ok = "OK"
cancel = "Annuler"
```

- **不能省略 `[font]`。** 只有文本而未指定字体时，文字可能显示为 □，
  因此语言包作者必须明确使用哪种字体。
- **声明的字体会应用于整个界面。** 通过 `file` · `family` · `candidates` 指定的
  字体会添加在默认字体之后，使设置、弹窗及插件界面（剪贴板查看器、
  Markdown 等）都能显示该语言的文字。`builtin = true` 表示“默认字体足够，
  无需添加”。
- **不必全部翻译。** 未填写的文本会显示为英语。将值设为空字符串
  （`""`）也视为“未翻译”，会显示英语——界面不会出现空白。
- 文本的键名（如 `[button] ok`）与 Tasty 内置语言文件的结构相同。
  复制已有语言文件作为起点更快。
- 含有 `{}` 的文本会在运行时填入对应值。**必须保持数量不变**
  ——删除会使对应值消失，增加则会在界面上原样显示 `{}`。

### 终端命令的帮助也会翻译

在终端中查看的帮助，如 `tasty --help`，也会使用所选语言。语言包中，
对应文本位于 `[cli.help]` 下。

```toml
[cli.help._root]
about = "Émulateur de terminal accéléré par GPU"

[cli.help._root.new]
about = "Créer une ressource"
```

- 这里也 **不必全部翻译。** 未填写的命令会保留英语说明，
  与已翻译的内容混合显示。
- 帮助中的用法、命令、选项标题，默认值说明和参数错误也会使用所选语言。
  `tasty help help` 和插件的 `help help` 也使用同一语言。插件参数即使没有说明，
  也会显示默认值说明。
  命令名称、选项、允许值保持不变。底层解析器提供的详细错误和服务器的
  原始错误文本可能仍为英语。
- 插件命令说明和参数帮助也可通过下述插件翻译文件更改。
  例如，要更改韩语 Codex 帮助标题，在 `~/.tasty/lang/plugins/com.tasty.codex/ko.toml` 中
  添加 `[codex.cli]` 和 `desc = "我的 Codex 命令"`。没有翻译键的旧版
  插件会保留原有说明。

### 选择

语言包会显示在设置窗口 › **常规** › **语言：** <!-- en: Language: --> 列表中。选择并点击 **保存** 后，重启 Tasty
即可应用。

### 修改插件文本

无需更改插件安装文件夹，即可覆盖文本。以韩语为例，
在 `~/.tasty/lang/plugins/com.tasty.clipboard-viewer/ko.toml` 中写入以下内容。

```toml
[clipboard_viewer.command]
open_viewer = "내 클립보드 열기"

[clipboard_viewer.popup]
title = "내 클립보드"
```

插件的工具项和内部界面读取同一文件。文件夹名称为插件 ID，
要更改其他插件，请使用对应插件的 ID 和翻译项名称。对于新语言包
`fr`，文件位于 `~/.tasty/lang/fr/plugins/com.tasty.clipboard-viewer.toml`。
必须先创建 `fr/pack.toml` 并选择该语言。

按安装版英语 → 安装版所选语言 → 用户文件的顺序覆盖。空值或缺失项会
保留前一阶段的文本。TOML 格式错误或超过 2 MiB 的文件会被忽略，并留下警告。
修改后请重启 Tasty。插件升级后，此文件仍会保留。
不要在主程序的 `ko.toml` 或 `pack.toml` 中重复添加相同的插件条目。

即使启动时将 `TASTY_HOME` 指定为相对路径，插件也会以启动 Tasty 的目录为基准读取用户翻译。
默认捆绑的插件也从此主目录启动，用户翻译中缺失的文本会使用安装版翻译。

### 仅修改内置语言的文本时

放入 **单个文件** 而非文件夹——例如 `~/.tasty/lang/ko.toml`。仅覆盖写入的文本，
也不需要 `[font]`。此方式仅用于 English · 한국어 · 日本語 三种语言。
以此方式放入新语言时，不会显示在列表中。

与语言包相同，将值设为空字符串（`""`）也视为“不更改”——会保留该语言
原有的文本，界面不会出现空白。

### 无法正常工作时

- **未显示在列表中**——检查文件夹名是否为语言代码，其中的文件名是否准确为
  `pack.toml`，以及是否包含 `[font]`。关闭设置窗口后重新打开
  （列表仅在窗口打开时读取一次）。`pack.toml` **不能超过 2 MiB**——内置
  语言文件不足 400 KiB，正常翻译不会触及此限制。
- **显示英语并出现警告**——表示找不到所选语言的语言包，或文件有误。
  警告会显示查找的路径。**设置会保留**，因此修复语言包
  并重启后即可恢复为该语言。
- **文字显示为 □ 并出现字体警告**——表示语言包和文本已加载，但找不到或无法打开
  `[font]` 指定的字体。文本仍会显示，只是未添加字体。
  检查 `file` 路径（相对于语言包文件夹）或 `family` 名称，然后重启。
- 详细原因会以一行写入 `~/.tasty/debug.log`。

## 配置文件 `~/.tasty/config.toml`

常规设置保存在此文件中。处理器表和主题文件等使用上文说明的独立路径。缺失的键会读取默认值，因此只需填写需要的项。

`[agent]` 中的 `budget_cpu_millicores` 设置 CPU 预算（毫核），`budget_memory_mib` 设置内存预算（MiB）。使用整数设置，省略某个键表示该资源无限制。在 `[agent.budget_sessions.claude]` 或 `[agent.budget_sessions.codex]` 的 `cpu_millicores` 和 `memory_mib` 中设置单个会话的用量。未指定的用量按 0 计。在文件中修改的值会在 Tasty 重启后生效。

在多台计算机上分担任务时，在 `[network]` 中设置本机的角色（`role`）和标签（`labels`）。

- `master` 根据任务所需的标签选择运行任务的计算机。
- `hub` 还会向已连接的下级计算机发送网络配置请求。
- `leaf`（默认值）只响应收到的请求。

通过 CLI 更改角色时，像 `tasty tool network role master` 这样指定角色。在 `tasty tool network labels set` 后列出标签可替换现有列表。不指定任何标签则清空列表。

`[performance]` 中的 `output_redraw_fps`（**输出帧率** <!-- en: Output frame rate -->）是终端输出引起的屏幕重绘每秒上限，默认值为 30。`input_redraw_fps`（**输入帧率** <!-- en: Input frame rate -->）是按键、鼠标等用户输入引起的重绘每秒上限，默认值为 60。输入后立即返回同一终端的回显输出也遵循输入侧的上限。屏幕停止更新后的首次输入会立即重绘，无需等待。

两个键均可设为 `15`、`30`、`60`、`120`、`144`、`240` 或 `-1`。`-1` 对应 **匹配显示器** <!-- en: Match monitor -->，无需另设每秒重绘上限。即使保存的值高于窗口所在显示器的刷新率，该值也会保留，实际重绘频率以该显示器的刷新率为上限。读取文件时，此列表以外的值会恢复为各键的默认值。

可以在设置窗口的 **终端** 标签页中更改 **帧率** 设置。直接编辑 `config.toml` 后，需要重启 Tasty 才能应用更改。

`[remote_attach]` 的 `heartbeat_timeout_secs` 是远程附加连接在对端无响应时等待的时间。单位为秒，默认值为 30，范围为 10~600。文件中的任一值超出范围时，会将整个 `[remote_attach]` 恢复为默认值（`heartbeat_timeout_secs = 30`、`reconnect_timeout_secs = 300`），重新写入配置文件，警告仅写入日志。直接编辑配置文件的内容会在下次启动 Tasty 时读取。要在不重启的情况下应用于新连接，请在设置窗口中更改并保存。

`[remote_attach]` 中的 `reconnect_timeout_secs` 为已保存远程行的自动重新连接尝试时长，单位为秒，默认 300，范围 0~3600。0 禁用自动重新连接，不重试手动断开的连接。文件中的任一值超出范围时，会将整个 `[remote_attach]` 恢复为默认值（`heartbeat_timeout_secs = 30`、`reconnect_timeout_secs = 300`），重新写入配置文件，警告仅写入日志。

`[bars]` 保存主窗口的栏布局。`next_toolbar` 是分配给新工具栏的编号，默认值为 `2`。在文件中修改的布局会在下次启动 Tasty 时生效。

| 配置表 | 取值与排列顺序 |
|------|------|
| `[bars.left]` · `[bars.right]` | 用 `on` 启用或关闭侧边栏。`width` 可设为 `"narrow"`（176 像素）、`"medium"`（212 像素）或 `"wide"`（256 像素），宽度不受界面缩放影响。`widgets` 按从上到下的顺序排列。 |
| `[bars.top]` · `[bars.bottom]` | 用 `on` 启用或关闭顶部栏或底部栏。`widgets` 按从左到右的顺序排列。这两个栏没有 `width` 键，也没有单独的厚度设置。 |
| `[bars.corners]` | `top_left`、`top_right`、`bottom_left`、`bottom_right` 的值分别取对应角上两条边中的一条。例如，`top_left` 可设为 `"top"` 或 `"left"`。指定的栏延伸到窗口边缘，相邻的栏到此栏为止。如果指定的栏已关闭，相邻的栏会延伸到该角。 |
| `[bars.toolbars]` | 键是用引号括起的工具栏编号，值是按显示顺序排列的项目 ID 数组。**工具** 对应 `"tools"`，**插件** 对应 `"plugins"`，**设置** 对应 `"settings"`，**折叠** 对应 `"collapse"`。 |

`widgets` 中的每个项目都要指定类型（`kind`）和长度（`length`）。类型可选 `"logo"`、`"workspaces"`、`"notifications"` 或 `"toolbar"`，工具栏还要指定编号（`n`）。工具栏显示 `[bars.toolbars]` 中相同编号的项目列表。长度取 1~8192 的整数，单位为界面缩放比例为 1（中）时的像素。`"fill"` 仅适用于侧边栏中的工作区。配置在顶部栏或底部栏中的工作区会被丢弃。

四个栏中，标志、工作区和通知各只能放置一次，每个编号的工具栏也只能放置一次。重复时，按左、上、右、下的顺序只保留首次出现的小组件，已关闭的栏也计入此顺序。例如，要把标志移到顶部栏，需要从左侧边栏的 `widgets` 中移除标志。

Tasty 读取配置文件时会修正以下值并重新保存：

- 如果 `length` 缺失、小于 1 或为无效字符串，则使用该类型的初始长度。侧边栏中，标志为 40，工作区为 `"fill"`，通知为 60，工具栏为 92。顶部栏和底部栏中，标志为 100，通知为 232，工具栏为 272。超过 8192 的长度会缩短为 8192。
- 如果 `kind` 无法识别，则丢弃该小组件。无法识别的 `width` 会恢复为 `"medium"`，无法识别的角落配置值会恢复为下方示例中的默认值。
- 如果工具栏缺少 `n` 或编号无效，则从 `next_toolbar` 开始分配新编号，并创建空的项目列表。如果某个编号的工具栏未放置在任何栏中，则从 `[bars.toolbars]` 中删除该编号的列表。

值的类型错误（如 `length = true` 或 `n = "1"`）会导致配置文件读取失败。`[bars]` 中的旧键 `sidebar` 和 `[appearance]` 中的旧键 `sidebar_width` 已停用，下次保存时会从文件中移除。

配置文件中的字体值（如 `[appearance.default_font]` 中的 `font_family`）无法使用时，启动 Tasty 后，主窗口会为每个值显示一条警告通知。通知正文中会显示对应的值，界面会使用其他字体显示。显示通知的窗口和显示时长遵循上方外观部分的说明。智能体通过命令应用的字体值即使无法使用，也只写入日志，不会显示警告通知。

```toml
[general]
language = "ko"                  # "en" | "ko" | "ja"
close_behavior = "ask"           # "ask" | "minimize" | "quit"
wheel_line_scroll = 50.0         # 滚轮滚动一格的距离(pt), 10~200
restore_layout = true
restore_surface_content = true
scrollback_lines = 10000
inherit_cwd = true
confirm_close_running = true
link_click_modifier = "ctrl"     # "ctrl" | "alt" | "none"
click_to_move_cursor = true      # 点击 Shell 输入行时将光标移到该位置
allow_clipboard_read = false
bell_notification = true
workspace_categories_enabled = false
explorer_refresh_file_details = false  # 文件浏览器也自动反映打开的文件夹内文件的大小和修改时间变化
explorer_props_time_format = "minutes"  # "minutes" | "seconds" | "seconds_offset" — 属性窗口中的时间格式
mouse_capture_blacklist = ["htop"]
shell = ""                       # 留空时自动检测
startup_command = ""

[appearance]
theme = "mocha"                  # ~/.tasty/themes/<id>.toml
ui_scale = "medium"              # "small" | "medium" | "large" — 应用于栏内的文字、图标、间距以及顶部栏和底部栏的高度
                                 # 侧边栏宽度由 [bars.left] 和 [bars.right] 中的 width 指定
ligatures = true
background_opacity = 1.0
active_tab_indicator = "underline"   # "underline" | "fill" | "dot"

[appearance.default_font]
font_family = ""
font_size = 14.0
line_height = 1.0
font_scale_mode = "auto"         # "auto" | "fixed"

[appearance.terminal_font]       # 留空时使用 default_font
font_size = 15.0

[bars]
next_toolbar = 2

[bars.left]
on = true
width = "medium"
widgets = [
  { kind = "logo", length = 40 },
  { kind = "workspaces", length = "fill" },
  { kind = "notifications", length = 60 },
  { kind = "toolbar", length = 92, n = 1 },
]

[bars.right]
on = false
width = "medium"
widgets = []

[bars.top]
on = false
widgets = []

[bars.bottom]
on = false
widgets = []

[bars.corners]
top_left = "left"
top_right = "right"
bottom_left = "left"
bottom_right = "right"

[bars.toolbars]
"1" = ["tools", "plugins", "settings"]

[notification]
enabled = true
sound = false
coalesce_ms = 500

[accessibility]
reduced_motion = false

[modifier_hint]
enabled = true

[overlay]
toast_duration_ms = 2000

[performance]
output_redraw_fps = 30          # 终端输出引起的每秒重绘上限（-1 表示匹配显示器）
input_redraw_fps = 60           # 用户输入引起的每秒重绘上限（-1 表示匹配显示器）
targeted_pty_polling = true
scrollback_disk_swap = false
scrollback_disk_lines = 10000     # 磁盘保留行数, -1 表示无限制

[remote_transfer]
dir = ""                         # 留空时使用 ~/.tasty/transfers/
max_mb = 500

[remote_attach]
reconnect_timeout_secs = 300     # 重新连接尝试时长（秒），0~3600，0 禁用自动重新连接
heartbeat_timeout_secs = 30      # 对端无响应时等待至断开的时间(秒), 10~600, 从新连接开始生效

[network]
role = "leaf"                    # "master" | "hub" | "leaf" — 本机的角色
labels = []                      # 每个标签限 1～64 个字符，只能使用小写英文字母、数字、_、-、.

[webhook]
allow_external = false           # true 时也接受其他计算机的 Webhook 调用(从下次启动开始)

[task_pipeline]
report_append_bytes = 1024       # 单条记录大小上限, 64~65536
report_block_bytes = 16384       # 单次尝试报告上限, 128~131072, 必须大于单条记录大小上限

[anomaly_detection]
rss_surge_notify = true
rss_surge_samples = 5            # 3~20
rss_surge_min_mib = 256          # 0~65536 MiB
slow_loop_notify = false
slow_loop_window_secs = 300      # 30~3600
slow_loop_threshold = 20         # 2~10000
call_burst_notify = true
call_burst_window_secs = 60      # 1~600
call_burst_threshold = 1000      # 10~100000

[keybindings]
new_tab = ["alt+t"]              # 其余见 keybindings.md
```

异常检测阈值在此文件中更改。关闭通知后仍会保留检测记录。SlowLoop 不测量响应时间，正常轮询也可能触发，因此默认只记录。RSS 增长信号要求最后一个样本达到最小大小。持续的 RSS 增长趋势和 SlowLoop 重复调用仅记录一次，重新开启通知也不会追溯通知之前的记录。运行期间更改阈值会保留观测状态。缩短查询时间段或减少样本数时，会在下次检查时裁剪历史；增加后也无法恢复已丢弃的历史。文件中超出范围的值会使整个分区恢复为默认值，运行期间的无效更改会被拒绝。

- `[terminal_input]` 保存各应用的 Shift+Enter 行为。请在 **终端 → 输入** 中设置。例如，在 `[[terminal_input.rules]]` 中指定 `app = "claude"` 和 `shift_enter_newline = true`，即可向 Claude Code 发送换行符。`initialized_defaults` 是插件默认值的应用记录，无需手动修改。
- `[appearance]` 下还保存完整的主题颜色（`theme_base`）和在颜色标签页中覆盖的值（`theme_overrides`）。使用设置窗口比手动修改更安全。
- 插件设置页面的值保存在以插件 id 为键的分区中，例如 `[plugin_settings."com.tasty.html"]`。
- Tasty 运行期间不会监视此文件。手动修改的值会在下次启动时读取。运行期间检测到外部更改时，会拒绝保存并保留文件。请在退出 Tasty 后直接编辑文件。

只有远程传输设置项也可通过 CLI 读写。

```sh
tasty settings get-remote-transfer
tasty settings set-remote-transfer --dir ~/incoming --max-mb 1000
```

更改设置的命令（`set-remote-transfer`、`set-input-rule`、`tasty webhook allow-external` 等）会先应用设置并保存到 `config.toml`，再输出结果。如果无法保存，会以错误结束，不会报告成功。此时该值仅在本次运行中生效。

## `~/.tasty` 文件夹中的内容

`~/.tasty/config.toml` 是配置文件。布局存储和插件数据单独管理。不要为排查布局恢复问题而直接编辑或删除存储文件。

如果指定了 `TASTY_HOME`，以下文件也位于该文件夹中。保存日志的时机和报告方法，参阅[崩溃、无响应报告与日志](../help/error-reports.md)。

| 路径 | 内容 |
|------|------|
| `config.toml` | 上述设置 |
| `themes/` | 主题文件——[主题](themes.md) |
| `lang/` | 语言包和语言覆盖文件——[添加语言](#添加语言语言包) |
| `plugins/` · `plugins-logs/` · `plugin-approvals/` | 已安装的插件、日志和安装批准记录 — [插件](../plugins/index.md) |
| `file-handlers.toml` · `hook-handlers.toml` | 处理器标签页中的用户项 |
| `remote-profiles.toml` | 远程连接配置档——[继续远程工作](../remote/attach.md) |
| `scripts/` | 放置 Lua 脚本的惯例位置——[Lua 脚本](scripts.md) |
| `transfers/` | 远程接收文件的默认保存文件夹 |
| `tasty.port` · `debug.log` | 运行中实例的端口、警告及以上级别的日志——[故障排除](../help/troubleshooting.md) |
| `crash-reports/` | 崩溃和无响应报告 |
| `hook-failures.log` · `hook-failures.log.1` | 钩子失败记录 |

<a id="接下来阅读"></a>

## 相关阅读

- [按键绑定](keybindings.md)——默认表、预设、录制。
- [主题](themes.md)——切换主题、覆盖颜色、自行创建。
- [插件](../plugins/index.md)——插件设置页面和管理窗口。
