<!-- source-hash: d5adf653b31f -->

<a id="タスク-dag"></a>

<a id="タスクの順序管理dag"></a>

# タスクの順序管理（ワークフロー）

ビルドが成功したらテストを開始し、テストが終わったら結果を通知するようにタスクをつなげられます。コマンドを 1 つ実行する単位が **タスク** です。実行順序を決めたり値を受け渡したりするタスクを **ジョブ** にまとめ、1 つ以上のジョブで **ワークフロー** を作ります。

## 始める前に

### ランナーを起動する

このコンピューターの Tasty にはランナーが 1 つあります。ターミナルでランナーを起動し、状態を確認してください。

```sh
tasty agent task-run --action start
tasty agent task-run --action status
```

`runner: running (ready=0 running=0)` ならランナーは起動しており、実行待ちや実行中のタスクはありません。タスクが届くかコマンドが終了すると、ランナーは次のタスクを探します。

Tasty を再起動すると、実行履歴は残りますが、ランナーは停止しています。`start` で起動すると処理を再開します。`tasty agent task-run --action stop` でランナーだけを停止しても、実行中の `run` プロセスは続行します。状態が `stopping` から `stopped` に変わると、再び起動できます。

### このコンピューターで実行する

タスクを 1 つ作成するときは `--local` を付け、ワークフローファイルでは最上位に `"local": true` を指定してください。このページの例はすべてこのコンピューターで実行します。

省略すると、ネットワークのマスターがタスクごとに実行先を選びます。マスター以外のコンピューターから送信すると、`run_id` の代わりに `handed_over` が返り、マスターへの引き渡し待ちの一覧に残ります。`tasty tool network pending` で一覧を確認してください。ネットワークに参加していない場合、タスクは開始されません。

コンピューターが 1 台だけなら、`tasty tool network role master` でこのコンピューターをマスターにできます。これで `local` を省略してもここで実行されます。ただし、`human_input`、`custom`、`wait_barrier` の各タスクと、開いているセッションを使う `agent` タスクには `"local": true` が必要です。

ネットワークの設定方法は、[複数のコンピューターにタスクを分配する](network.md) を参照してください。

### タスクの実行場所

このコンピューターにはワークフロー専用のワークスペースが 1 つあります。`tasty list workspaces` では `[workflow]` と表示され、通常のメインウィンドウには表示されません。`run` コマンドはターミナルを使わずに実行されます。タスクが新しく開いたエージェントセッションはこのワークスペースに表示されます。

セッションを見るには、**ツール** <!-- en: Tools --> メニューから **表示ウィンドウ…** <!-- en: Display windows… --> を開き、ワークフロー用のワークスペースを選択してください。表示ウィンドウを閉じてもターミナルとタスクは動き続けます。このワークスペース自体は閉じることも削除することもできません。

<a id="タスクを作成する"></a>

## タスクを 1 つ実行する

この例では `echo` と、JSON から ID を読み取るための `jq` が必要です。同じターミナルで順に実行してください。

```sh
ID=$(tasty agent task-create --name hello --local --command '{"kind":"run","command":["echo","hello"]}' | jq -r .task_run)
tasty agent task-await --id "$ID"
tasty agent task-get --id "$ID"
```

`task-await` はタスクが終わるまで待ちます。`task-get` の結果で `state: succeeded` と `exit_code: 0` を確認してください。`standard output:` の下に `hello` が表示されます。

タスクを 1 つだけ作成しても、ジョブ 1 つとタスク 1 つを含むワークフローができます。送信時の応答の `task_run` はタスク実行 ID（`tr-`）、`run_id` はワークフロー実行 ID（`w-`）です。上の例ではタスク実行 ID を `ID` に入れます。長いコマンドは JSON をファイルに保存し、`--command @hello.json` のように指定できます。

## 複数のタスクをワークフローでつなぐ

<a id="型を指定したタスクのまとまりを一度に送る"></a>

### 順序を決める

次の内容を `check.json` として保存してください。`test` の `depends_on` に `build` を指定しているので、`build` が成功すると `test` が始まります。どちらのタスクも実際のビルドやテストの代わりに `sh` で短いメッセージを出力します。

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

まず定義を検査してから送信してください。`--dry-run` が検査するのは定義と入力だけなので、このコンピューターでコマンドを実行できるかどうかまではわかりません。定義に誤りがあれば、その位置が表示され、実行は作成されません。

```sh
tasty agent workflow-submit check.json --dry-run
RUN=$(tasty agent workflow-submit check.json | jq -r .run_id)
tasty agent workflow-get --id "$RUN"
```

両方のタスクが終わると、タスク一覧で `test` の `parents` に `build` が、両方の行の `state` に `succeeded` が表示されます。

<a id="前のタスクの結果を渡す"></a>

### 値を渡す

`run` タスクが次のタスクに渡す既定の値は終了コードです。標準出力からバージョン番号を読み取って次のコマンドに追加するには、`postprocess` で出力値を作成してください。次の内容を `pass.json` として保存してください。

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

`note` が終わると標準出力に `Release 1.4.0` が表示されます。バージョン番号は次の順に渡されます。

1. `version` の後処理コマンド `jq` は `stdin` で指定した JSON オブジェクトを受け取ります。`text` に入った標準出力を読み取り、`{"version":"1.4.0"}` を出力します。後処理にはタイムアウト（`timeout_ms`）をミリ秒で指定する必要があります。
2. `note` の `bindings` が前のタスクの出力から `/version` を読み取ります。これで順序も決まるため、`depends_on` は不要です。
3. `input_mapping.args` が受け取った値を `echo Release` の後ろに引数として追加します。値に含まれる空白やシェル構文はそのまま渡されます。

入力全体を JSON として標準入力に送るには、`input_mapping` に `"stdin": true` を指定してください。既存のファイルのパスは `args` に `{"file":"/path"}` として渡します。`run` コマンドや新しいエージェントセッションの作業ディレクトリを入力から取得するには、`"input_mapping":{"cwd":"/dir"}` のように指定してください。

<a id="例-実装とレビューの後判定に応じて分岐して再び合流する"></a>

### 結果に応じて次のタスクを選ぶ

次の例を `ask.json` として保存してください。`build` が終わると、`ask` がリリースするかどうかを尋ねます。`transitions` は回答の `/choice` が `yes` の場合だけ `release` を実行します。この例では `released` と出力するだけです。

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

`no` を選ぶと、`"no_match": "finish"` により `release` は **未選択** <!-- en: Not selected --> と表示され、ワークフローは成功で終わります。[人の応答を待つ](#人の応答を待つ) ではこのファイルを使って質問に答えられます。

一致する分岐がないときに別のタスクを実行するには、`otherwise` にタスク ID の一覧を指定してください。既定では複数の条件に一致するとタスクは失敗します。一致する分岐をすべて実行するには `"mode":"all_matches"` を使ってください。合流先のタスクは選択された分岐だけを待ちます。

<a id="複数のジョブをワークフロー実行として送信する"></a>

### 複数のジョブをつなぐ

テストが失敗しても結果を報告するには、テストと報告を別々のジョブに分け、報告のジョブの開始条件を `all_finished` にしてください。次の内容を `jobs.json` として保存してください。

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

- `unit` は送信時に指定した `target` を受け取り、`test api` を出力します。必須入力の `target` がないと送信できません。文字列以外の値は `--input-json` で、ファイルの内容は `--input-file` で渡してください。
- `report` は `needs` に指定したジョブがすべて終わると `done` を出力します。`start_when` を省略すると既定値の `all_succeeded` が使われ、前のジョブがすべて成功したときだけ開始します。
- `test` の `result` では `unit` の終了コードに `exit_code` という名前を付けます。後続ジョブのタスクでこの値を読むには、`bindings` の入力フィールドに `{"from_job":"test","pointer":"/outputs/exit_code"}` を指定してください。

### 名前を付けて保存する

よく使うワークフローはファイル内の名前とバージョンを指定して保存すると、入力だけを変えて実行できます。

```sh
tasty agent workflow-def-save jobs.json --version 1
tasty agent workflow-def-list
tasty agent workflow-run test-target@1 --input target=api
```

保存した定義を削除するには `tasty agent workflow-def-delete test-target@1` を使ってください。

<a id="結果を確認する"></a>

## 結果を見る

<a id="タスクの待機と管理"></a>

### CLI で確認する

`workflow-list` でワークフロー実行 ID を探して `RUN` に入れてください。`workflow-get` のタスク一覧で `task_run` を確認し、`ID` に入れると、そのタスクだけを照会できます。

```sh
tasty agent workflow-list
tasty agent workflow-get --id "$RUN"
tasty agent task-list --state ready,running,unknown
tasty agent task-get --id "$ID"
```

前のタスクを待っている間はタスク実行 ID がないため、`workflow-get` にだけ表示されます。`--format json` を付けると、`.workflow.jobs[].slots[]` からタスクごとの `id`、`state`、`task_run` を読み取れます。Graphviz で描画するには `--format dot` を使ってください。

`task-await` は既定で 10 分間、`--timeout-ms 0` を付けると無期限に待ちます。タスクが終了した場合（`terminal`）、待機時間を過ぎた場合（`timed_out`）、タスクが見つからない場合（`not_found`）のいずれもコマンドの終了コードは 0 です。スクリプトでは応答の `outcome` が `terminal` であることを確認し、`state` で成否を判断してください。

### 進行状況を見る

`Alt+Y`（macOS では `Cmd+Y`）を押すか、サイドバーの **ツール** メニューから **ワークフロー** <!-- en: Workflows --> を開いてください。このコンピューターの実行一覧から 1 件選ぶとグラフが開きます。**要対応** <!-- en: Needs attention --> を選ぶと、応答待ちのタスク、結果が不明なタスク、進行が止まったタスク、失敗から復旧できていないタスクを探せます。

- グラフをタブに表示しておくには、サーフェスで `Alt+'` を押して **ワークフロー** <!-- en: Workflow --> に切り替えてください。新しいタブは `tasty new tab --pane "$PANE" --type workflow_graph` で開きます。
- 特定のターミナルで作成したワークフローを探すには、`Alt+G`（macOS では `Cmd+G`）で子ターミナルのグラフを開き、ターミナルの詳細で **ワークフローを表示** <!-- en: View workflow --> をクリックしてください。
- タスクをクリックすると、コマンド、出力、終了コードに加え、待機時間と実行時間が別々に表示されます。`Esc` を押すと同じ倍率のグラフに戻ります。タスクの作成や変更には CLI を使ってください。

ジョブごとに枠があり、見出しにジョブ ID と状態が表示されます。見出しをクリックすると開始条件と未完了のタスクがわかります。ジョブ間の実線は順序、一点鎖線は前のジョブの結果を読み取る接続を示します。

タスク間の実線は順序、青緑の一点鎖線は値の受け渡し、紫の破線は結果による分岐を示します。同じタスク間で順序と値の受け渡しが重なると、値の受け渡しだけが表示されます。選択された分岐は太線で、実行されない経路は線種を保ったまま中間色で表示されます。

ノード左上のアイコンは、コマンド実行ならターミナル、Tasty の操作の呼び出しならプラグ、結果の集約なら重なった層、待機なら鍵、エージェントタスクなら吹き出しです。ノードにマウスを合わせるとタスク名と状態が表示されます。

| 状態 | 意味 |
|---|---|
| **待機** <!-- en: Waiting --> | 前のタスクが終わるのを待っています。 |
| **準備** <!-- en: Ready --> | ランナーがタスクを開始するか、必要なリソースが空くのを待っています。 |
| **実行** <!-- en: Running --> | タスクの実行中です。後処理中や再試行待ちの間は試行回数も表示されます。 |
| **成功** <!-- en: Succeeded --> · **失敗** <!-- en: Failed --> | タスクが終了しました。 |
| **取消** <!-- en: Cancelled --> · **スキップ** <!-- en: Skipped --> | タスクが取り消されたか、前のタスクの失敗によりスキップされました。 |
| **未選択** | 別の分岐が選択されたため実行されませんでした。 |
| **入力待ち** <!-- en: Needs input --> | タスクまたはエージェントセッションが応答を待っています。タスクは実行中です。 |
| **不明** <!-- en: Unknown --> | 結果を確認できない状態（`unknown`）です。タスクが終わっていないため、後続のタスクも待機します。 |

Claude Code や Codex CLI のセッションが承認待ちになると、ノードが黄色に変わり、`!` と待機時間が表示されます。タスクの詳細で **セッションを開く** <!-- en: Open session --> をクリックし、セッションで直接応答してください。ワークフローからの質問には [CLI で応答します](#人の応答を待つ)。

### 実行記録を残して見る

`workflow-report` にはタスクごとの入出力、開始・終了時刻、終了コード、失敗の理由が表示されます。タスクと試行回数を指定して絞り込めます。`run` の標準出力と標準エラーはそれぞれ末尾の 64 KiB まで保存されます。記録を見るときに `--include-raw` を付けると表示されます。

```sh
tasty agent workflow-report "$RUN"
tasty agent workflow-report "$RUN" --task test --attempt 1 --include-raw
```

タスクのスクリプト内で次のいずれかの方法でメモを残せます。メモのサイズ上限は **設定** <!-- en: Settings --> › **その他** <!-- en: Misc --> › **タスクパイプライン** <!-- en: Task pipeline --> で変更できます。

```sh
tasty agent report append 'テストを 3 件スキップ'
echo '::tasty-report::キャッシュを再作成' >&2
```

### 完了をイベントとして受け取る

```sh
tasty events follow --filter 'agent.*'
```

タスクが終わるかバリアが閉じると、1 行に 1 件ずつ JSON でイベントが出力されます。失敗の理由は `task-get` で確認してください。接続が切れたら案内に表示された `--offset` と `--epoch` を付けて再実行するか、最初から `--reconnect` を付けてください。Tasty を再起動すると以前のイベントは消えます。

## 人の応答を待つ

先ほど保存した `ask.json` を送信してください。`human_input` タスクの `ask` が質問を表示すると、実行一覧に `ask (awaiting_input)` が表示されます。

```sh
RUN=$(tasty agent workflow-submit ask.json | jq -r .run_id)
tasty agent task-list --state running
```

`ask` のタスク実行 ID を `ID` に入れ、質問を確認してください。

```sh
tasty agent task-get --id "$ID"
```

```text
phase: awaiting_input
awaiting input (node): Release this build?
choices: yes (Release), no (Stop here)
```

`answer with` の行にあるコマンドで応答してください。グラフのタスク詳細で **応答コマンドをコピー** <!-- en: Copy answer command --> をクリックしてターミナルに貼り付けることもできます。以下の `1.1` は確認した待機 ID に置き換えてください。

```sh
tasty agent task-answer --id "$ID" --wait-id 1.1 --choice yes --comment "checked"
tasty agent workflow-get --id "$RUN"
```

`--choice` には選択肢のキーを指定します。この回答は `{"choice":"yes","comment":"checked"}` として渡され、`release` が始まります。`--comment` は省略できます。選択肢がない場合は `--text` で文字列を、`--answer` で JSON を送ってください。

質問に `timeout_ms` を指定すると、そのミリ秒数以内に回答が届かない場合にタスクが失敗します。省略すると無期限に待ちます。

### 実行中のタスクから質問する

`run` タスクのスクリプト内で質問すると、同じスクリプトで回答を受け取って処理を続けられます。

```sh
tasty agent task-await-input --prompt "Continue?" --choice yes=Continue --choice no=Stop --wait
```

上と同じように `task-answer` で応答してください。`yes` を選ぶと標準出力に `{"choice":"yes"}` が表示されます。回答がないまま質問が閉じると、終了コードは 3 です。

`agent` タスクでは、エージェントが指示にある `task-await-input` コマンドで質問し、`--wait` を付けずにターンを終えます。回答は同じタスクの次のターンに届きます。

<a id="待機と手直し"></a>

<a id="順序と失敗の処理"></a>

## 失敗・再試行・取り消し

既定では前のタスクが失敗すると後続のタスクはスキップされます。動作を変えるには、タスクの `id` と同じ階層に `on_failure` を指定してください。

| 目的 | 指定する場所 | `on_failure` の値 |
|---|---|---|
| ビルドが失敗しても後片付けをする | 後続のクリーンアップタスク | `{"kind":"continue_downstream"}` |
| ビルドが失敗したら `backup` を実行する | 失敗する可能性のあるビルドタスク | `{"kind":"fallback","task":"backup"}` |

**ジョブが終了すると結果が確定し、再試行できません。** タスクを 1 つだけ実行して失敗した場合も、原因を取り除いてから再送信してください。

ジョブが進行中なら、失敗したタスク、取り消したタスク、スキップされたタスク、結果が不明なタスクを個別に再試行できます。例えば、同じジョブの別のタスクが実行中で `build` が失敗した場合は、次のコマンドを使ってください。

```sh
tasty agent workflow-retry "$RUN" build
```

すでにスキップされた後続タスクは自動では始まらないので、個別に再試行してください。タスク実行 ID があれば `tasty agent task-retry --id "$ID"` でも再試行できます。`unknown` の場合は、二重実行を避けるために、まずコマンドが実際に実行されたか確認してください。

取り消す場合もタスクを 1 つずつ指定します。`tasty agent workflow-cancel "$RUN" build` または `tasty agent task-cancel --id "$ID"` を使ってください。

終了した実行は 7 日後に自動で削除されます。すぐに削除するには、次のコマンドで削除対象を確認してから `--dry-run` を外して実行してください。子の実行とタスクの実行記録も削除されます。

```sh
tasty agent workflow-delete "$RUN" --dry-run
```

<a id="同時実行の制限とシグナル"></a>

## リソースプールと上限

### 名前付きの上限で同時実行数を制限する

ビルドの同時実行を 2 件までにするには、`build` という上限を 2 に設定し、各ビルドが 1 ずつ使うように指定してください。

```sh
tasty agent budget-set --limit build=2
tasty agent task-create --name build --local --command '{"kind":"run","command":["echo","built"]}' --metadata '{"resources":{"limits":{"build":1}}}'
tasty agent budget-list
```

同じ上限を 1 ずつ使うタスクが 2 つ実行中なら、3 つ目は `ready` で待ちます。ワークフローファイルでは `task` の中で `command` と同じ階層に `"metadata":{"resources":{"limits":{"build":1}}}` を指定してください。未定義の上限を要求したり、上限の総量を超えて要求したりすると、すぐに失敗します。

上限を削除するには `tasty agent budget-set --clear-limit build` を使ってください。上限とプールの名前には英小文字、数字、`_`、`-` だけを使い、1～64 文字にしてください。

### プールからリソースを 1 つずつ取得する

タスクごとに異なるポート番号が必要な場合は、使える番号をプールに登録してください。次の内容を `ports.json` として保存してください。

```json
{"name": "ports", "elements": [{"id": "a", "value": 4001}, {"id": "b", "value": 4002}]}
```

```sh
tasty agent pool-def-save ports.json
tasty agent pool-list --pool ports
```

次の内容を `serve.json` として保存してください。`take` でプールから空いている要素を 1 つ取得し、`/port/value` でその番号をコマンドに渡します。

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

要素 `a` を受け取ると `port 4001` と出力します。タスクが終わると要素はプールに戻ります。次のタスクで同じ要素を引き続き使うには、その入力の `bindings` に `{"from_task":"serve","read":"element","pointer":"/port"}` を指定してください。

ターミナルから直接 600 秒間借りるには次のコマンドを使ってください。空きがないとすぐに失敗します。待つ場合は `--wait` を付け、待機時間は `--timeout` で秒単位で指定してください。

```sh
tasty agent pool-acquire --pool ports --for 600
```

早めに返すには、`tasty agent pool-release --pool ports --element a` の `a` を受け取った要素の ID に置き換えて実行してください。

### マシン全体のリソース上限で同時実行を調整する

既定では CPU とメモリに上限はありません。次の例ではタスクに割り当てる上限を CPU 8 コア、メモリ 32 GiB に設定します。

```sh
tasty agent budget-set --cpu 8 --memory 32Gi
tasty agent budget-list
```

[設定のリソース上限](../customize/settings.md#リソース上限) でも変更できます。`budget-set` に `--clear-cpu` または `--clear-memory` を付けると片方の上限を、`--clear` を付けると両方の上限を解除できます。上限を下げても実行中のタスクは続行します。

タスクごとに必要な量を `task` の `metadata` に指定してください。次の例では CPU 0.5 コアとメモリ 1 GiB を要求します。CPU はコアまたはミリコア（`m`）、メモリはバイトまたは `Ki`、`Mi`、`Gi`、`Ti` で指定します。

```json
{"resources":{"cpu":"500m","memory":"1Gi"}}
```

Tasty は待ち始めた順に要求を調べますが、残りの予算に収まる小さな要求を先に承認することがあります。16 分を超えて待っている要求のうち、最も古いものに必要な分を優先して確保します。実際の空きメモリが少ないと、予算が残っていても新しい承認を保留することがあります。グラフで **リソース待ち** <!-- en: Budget wait --> と表示されたタスクをクリックし、**待機理由** <!-- en: Reason for waiting --> を確認してください。

プールの要素、名前付きの上限の空き、マシンのリソースが不足している場合、既定ではタスクは待機します。`metadata` の `on_unavailable` を `"fail"` にするとすぐに失敗し、`{"wait_ms":30000}` にすると最長 30 秒待ちます。

自分で開いた Claude Code や Codex CLI のセッションはリソースの割り当てを待ちません。`tasty agent budget-set --session claude --cpu 0.5 --memory 1Gi` でセッションごとの割り当てを決めると、以後開く Claude Code セッションは閉じるまで `budget-list` の `direct` に計上されます。ランナーが新しいセッションを開くときは、タスクの要求量とセッションの割り当てを合わせて事前に予約します。

### Tasty の外で実行する処理のリソースを予約する

外部のビルドでも同じ予算を使うには、開始前に予約してください。`--wait` を付けると承認を待ちます。応答の `id` を `RESERVATION` に入れ、状態が `granted` になったことを確認してからビルドを開始してください。

```sh
tasty agent budget-reserve --cpu 2 --memory 4Gi --holder local-build --wait
tasty agent budget-get --id "$RESERVATION"
```

ビルドが終わったら `tasty agent budget-release --id "$RESERVATION"` で予約を解放してください。予約を所有するプロセスが終了したときや `--ttl-ms` で指定した時間が過ぎたときにも解放されます。所有プロセスは `--owner-pid` で指定できます。

### バリアでシグナルを集める

次のタスクを始める前に 3 か所から準備完了のシグナルが必要なら、バリアを作成してください。英小文字、数字、`.`、`_`、`-` を使い、このコンピューターの他のバリアと重複しない名前を付けてください。

```sh
tasty agent barrier-create --name ready --count-required 3
```

準備ができたところから、それぞれ 1 回ずつ最初のコマンドを実行してください。2 番目のコマンドで現在の状態を確認できます。

```sh
tasty agent barrier-signal --name ready
tasty agent barrier-state --name ready
```

ワークフローで `command` が `{"kind":"wait_barrier","name":"ready"}` のタスクは、シグナルが 3 つ集まるまで待ちます。

## その他の使い方

<a id="エージェントに仕事を任せて回答を結果として受け取る"></a>

### エージェントにタスクを任せる

たとえば、Codex CLI が README のインストール手順を更新し、Claude Code が変更をレビューして、問題がある場合だけ Codex CLI が修正するようにタスクをつなげられます。

使用するプラグインをインストールして有効にしてください。次の例の 3 か所の `cwd` を実際のプロジェクトフォルダーに置き換え、`review-loop.json` として保存してください。プラグインを 1 つだけ使う場合は、すべての `provider` にその名前（`claude` または `codex`）を指定してください。すべてを `codex` に設定し、ネットワーク接続を遮断するサンドボックスで Codex CLI を実行すると、`task-submit` が Tasty に接続できず、`output_schema` で結果の型を指定した `review` は失敗しますが、最後の回答を文字列として受け取るタスクには影響しません。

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
                "instruction": "README のインストール手順を現在のコードに合わせて更新し、変更内容を要約してください。"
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
                "instruction": "入力された要約と実際の変更を照らし合わせてレビューしてください。修正が必要な場合は verdict を revise に設定し、修正点を notes に記入してください。"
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
                "instruction": "入力されたレビューの指摘に沿って修正してください。"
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

`implement` の最後の回答が文字列として `review` の入力 `summary` に入ります。`input_block` は指示の末尾に入力を JSON 形式で追加します。`review` は `output_schema` で定義した判定（`verdict`）とレビューコメント（`notes`）を `tasty agent task-submit` で送信します。

- `revise` の場合、`transitions` が `fix` を選び、`bindings` が `notes` を渡します。修正後の再レビューはありません。
- `pass` の場合、`"no_match": "finish"` により `fix` は **未選択** と表示され、ワークフローは成功で終わります。

<a id="セッションを再利用して解放する"></a>

### セッションを再利用する

同じジョブでレビューを依頼したセッションに追加の指示を送るには、次のタスクの入力にセッションを割り当ててください。

1. `input_schema` で `review_session` をオブジェクトとして宣言してください。フィールドは `provider`（文字列）と `surface_id`（`int64`）です。
2. `bindings` に `"review_session":{"from_task":"review","read":"session"}` を指定してください。
3. 同じ `provider` を使い、`command` の `session` を `{"kind":"from_input","pointer":"/review_session"}` にしてください。

別のジョブに渡すには、前のジョブの `result` で同じようにセッションに名前を付けてください。前のジョブの ID が `check` なら、後続のジョブでは `{"from_job":"check","pointer":"/outputs/review_session"}` で読み取ります。同じセッションを使うタスクは順番に実行されます。

<a id="別のワークフローを呼び出す"></a>

### 子ワークフローを呼び出す

保存したワークフローを呼び出すには、`task` の代わりに `call` を指定してください。次の例では `test-target@1` に入力を渡し、`test` ジョブの結果ドキュメントを受け取ります。

```json
{
  "id": "check_api",
  "call": {"definition": "test-target@1", "job": "test"},
  "bindings": {"target": {"literal": "api"}}
}
```

- 条件を満たすまで繰り返すには、`call` の `repeat` に終了条件（`until`）と最大回数（`max_iterations`）を指定してください。上限に達したかどうかは結果の `exhausted` で確認できます。
- リストの各項目について実行するには、`foreach` にリストのフィールド（`field`）、項目を受け取る入力名（`item`）、最大同時実行数（`concurrency`）を指定してください。`collect` の既定値 `strict` では 1 件でも失敗すると呼び出しが失敗します。`collect` を `settled` にすると失敗した項目も結果に含まれ、`references` にすると出力本文が省かれます。

### 結果を集める

タスクの `command` に `{"kind":"reduce","strategy":{"kind":"all"}}` を指定してください。`strategy` にはオブジェクトを指定します。文字列を指定すると拒否されます。

タスクの `id` と同じ階層に `"bindings":{"records":{"records_of":["build","test"]}}` を指定すると、両方のタスクが終わるまで待ちます。`all` は失敗したタスクも含めて状態と出力の有無を集めます。別の方法を使うには `strategy` の `kind` の値を変えてください。最初に成功した値だけを使うには `first_success`、JSON オブジェクトをマージするには `merge_json`、文字列を連結するには `concat_text` を指定します。

<a id="次に読むもの"></a>

## あわせて読む

- [tasty CLI でターミナルを操作する](cli.md)
- [Claude・Codex と一緒に使う](claude-codex.md)
- [フック・通知・ウェブフック](hooks-notifications.md)
