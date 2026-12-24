<a id="작업-dag"></a>

<a id="작업-순서-관리-dag"></a>

# 작업 순서 관리 (워크플로)

빌드가 성공하면 테스트를 시작하고, 테스트가 끝나면 결과를 알리도록 작업을 이을 수 있습니다. 명령 하나를 실행하는 단위가 **작업**입니다. 순서를 정하거나 값을 주고받을 작업을 **잡**으로 묶고, 하나 이상의 잡으로 **워크플로**를 만듭니다.

## 시작 전에

### 러너 켜기

러너는 이 컴퓨터의 Tasty에 하나입니다. 터미널에서 러너를 켜고 상태를 확인하세요.

```sh
tasty agent task-run --action start
tasty agent task-run --action status
```

`runner: running (ready=0 running=0)`이면 러너가 켜져 있고 실행을 기다리거나 실행 중인 작업은 없습니다. 작업이 들어오거나 명령이 끝나면 러너가 다음 작업을 찾습니다.

Tasty를 다시 켜면 실행 기록은 남지만 러너는 꺼져 있습니다. `start`로 다시 켜면 이어서 진행합니다. `tasty agent task-run --action stop`으로 러너만 멈추면 이미 실행 중인 `run` 프로세스는 계속됩니다. 상태가 `stopping`에서 `stopped`로 바뀐 뒤 다시 켤 수 있습니다.

### 이 컴퓨터에서 실행하기

작업 하나를 만들 때는 `--local`을 붙이고, 워크플로 파일에는 맨 바깥에 `"local": true`를 적으세요. 이 글의 예시는 모두 이 컴퓨터에서 실행합니다.

생략하면 네트워크의 마스터가 작업마다 실행할 컴퓨터를 고릅니다. 마스터가 아닌 컴퓨터에서 제출하면 `run_id` 대신 `handed_over`가 나오고 마스터로 넘길 목록에 남습니다. `tasty tool network pending`으로 목록을 보세요. 네트워크에 속하지 않으면 작업이 시작되지 않습니다.

컴퓨터 한 대만 쓴다면 `tasty tool network role master`로 이 컴퓨터를 마스터로 정할 수 있습니다. 그러면 `local`을 생략해도 여기서 실행합니다. 다만 `human_input`, `custom`, `wait_barrier` 작업과 이미 열린 세션을 쓰는 `agent` 작업을 쓰려면 `"local": true`가 필요합니다.

네트워크 구성 방법은 [여러 컴퓨터에 작업 나누기](network.md)를 참고하세요.

### 작업이 실행되는 곳

이 컴퓨터에는 워크플로 전용 워크스페이스가 하나 있습니다. `tasty list workspaces`에서 `[workflow]`로 표시되며 일반 메인 윈도우에는 나오지 않습니다. `run` 명령은 터미널 없이 실행되고, 작업이 새로 연 에이전트 세션은 이 워크스페이스에 나타납니다.

세션을 보려면 **도구** <!-- en: Tools --> 메뉴에서 **디스플레이 윈도우…** <!-- en: Display windows… -->를 열고 워크플로 워크스페이스를 선택하세요. 디스플레이 윈도우를 닫아도 터미널과 작업은 계속됩니다. 워크플로 워크스페이스 자체는 닫거나 삭제할 수 없습니다.

<a id="작업-만들기"></a>

## 작업 하나 실행하기

아래 예시에는 `echo`와 JSON에서 ID를 읽을 `jq`가 필요합니다. 같은 터미널에서 차례로 실행하세요.

```sh
ID=$(tasty agent task-create --name hello --local --command '{"kind":"run","command":["echo","hello"]}' | jq -r .task_run)
tasty agent task-await --id "$ID"
tasty agent task-get --id "$ID"
```

`task-await`가 작업이 끝날 때까지 기다립니다. `task-get`의 결과에서 `state: succeeded`와 `exit_code: 0`을 확인하세요. `standard output:` 아래에 `hello`가 나옵니다.

작업 하나만 만들어도 잡 하나와 작업 하나가 든 워크플로가 생깁니다. 제출 응답의 `task_run`은 작업 실행 ID(`tr-`), `run_id`는 워크플로 실행 ID(`w-`)입니다. 위 명령은 작업 실행 ID를 `ID`에 담습니다. 명령이 길면 JSON을 파일에 저장하고 `--command @hello.json`처럼 지정할 수 있습니다.

## 여러 작업을 워크플로로 잇기

<a id="타입을-정한-작업-묶음-한-번에-보내기"></a>

### 순서 정하기

다음을 `check.json`으로 저장하세요. `test`의 `depends_on`에 `build`를 적었으므로 `build`가 성공하면 `test`가 시작됩니다. 두 작업은 실제 빌드와 테스트 대신 `sh`로 짧은 문구를 출력합니다.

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

먼저 정의를 검사한 뒤 제출하세요. `--dry-run`은 정의와 입력만 검사하므로 이 컴퓨터에서 명령을 실행할 수 있는지까지는 알 수 없습니다. 정의에 오류가 있으면 위치를 알려 주고 실행을 만들지 않습니다.

```sh
tasty agent workflow-submit check.json --dry-run
RUN=$(tasty agent workflow-submit check.json | jq -r .run_id)
tasty agent workflow-get --id "$RUN"
```

두 작업이 끝나면 작업 표에서 `test`의 `parents`에 `build`가, 두 줄의 `state`에 모두 `succeeded`가 나옵니다.

<a id="앞-작업의-결과-넘기기"></a>

### 값 넘기기

`run` 작업이 다음 작업에 넘기는 기본값은 종료 코드입니다. 표준 출력에서 버전 번호를 읽어 다음 명령에 붙이려면 `postprocess`로 출력값을 만드세요. 다음을 `pass.json`으로 저장하세요.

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

`note`가 끝나면 표준 출력에 `Release 1.4.0`이 나옵니다. 버전 번호는 다음 순서로 전달됩니다.

1. `version`의 후처리 명령 `jq`가 `stdin`에 지정한 JSON 객체를 받습니다. `text`에 담긴 표준 출력을 읽고 `{"version":"1.4.0"}`을 출력합니다. 후처리에는 제한 시간(`timeout_ms`)을 밀리초로 적어야 합니다.
2. `note`의 `bindings`가 앞 작업의 출력에서 `/version`을 읽습니다. 이 연결로 순서도 정해지므로 `depends_on`을 따로 적을 필요가 없습니다.
3. `input_mapping.args`가 받은 값을 `echo Release` 뒤에 인자로 붙입니다. 값 안의 공백이나 셸 문법은 다시 해석하지 않습니다.

입력 전체를 JSON으로 표준 입력에 보내려면 `input_mapping`에 `"stdin": true`를 적으세요. 이미 있는 파일의 경로는 `args`에 `{"file":"/path"}`로 넘깁니다. `run` 명령이나 새 에이전트 세션의 작업 폴더를 입력에서 받으려면 `"input_mapping":{"cwd":"/dir"}`처럼 지정하세요.

<a id="예-구현하고-검토한-뒤-판정대로-갈라졌다-다시-모이기"></a>

### 결과에 따라 다음 작업 고르기

다음 예시를 `ask.json`으로 저장하세요. `build`가 끝나면 `ask`가 배포할지 묻습니다. `transitions`는 답의 `/choice`가 `yes`일 때만 `release`를 실행합니다. 여기서는 `released`만 출력합니다.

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

`no`를 고르면 `"no_match": "finish"`에 따라 `release`는 **선택 안 됨** <!-- en: Not selected -->으로 표시되고 워크플로는 성공으로 끝납니다. [사람의 답 기다리기](#사람의-답-기다리기)에서 이 파일로 질문에 답해 볼 수 있습니다.

조건에 맞는 갈래가 없을 때 다른 작업을 실행하려면 `otherwise`에 작업 ID 목록을 적으세요. 기본 설정에서는 조건이 둘 이상 맞으면 작업이 실패합니다. 맞는 갈래를 모두 실행하려면 `"mode":"all_matches"`를 쓰세요. 갈래가 다시 만나는 작업은 선택한 갈래만 기다립니다.

<a id="여러-잡을-워크플로-실행으로-제출하기"></a>

### 여러 잡 잇기

테스트가 실패해도 보고할 때는 테스트와 보고를 별도 잡으로 나누고, 보고할 잡의 시작 조건을 `all_finished`로 정하세요. 다음을 `jobs.json`으로 저장하세요.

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

- `unit`은 제출할 때 준 `target`을 받아 `test api`를 출력합니다. 필수 입력인 `target`이 빠지면 제출할 수 없습니다. 문자열 외의 값은 `--input-json`으로, 파일 내용은 `--input-file`로 넘기세요.
- `report`는 `needs`에 적은 잡이 모두 끝나면 `done`을 출력합니다. `start_when`을 생략하면 기본값이 `all_succeeded`이므로 앞 잡이 모두 성공해야 시작합니다.
- `test`의 `result`는 `unit`의 종료 코드에 `exit_code`라는 이름을 붙입니다. 뒤 잡의 작업에서 이 값을 읽으려면 `bindings`의 입력 필드에 `{"from_job":"test","pointer":"/outputs/exit_code"}`를 적으세요.

### 이름으로 저장하기

자주 쓰는 워크플로는 파일에 적은 이름과 버전으로 저장해 두고 입력만 바꿔 실행할 수 있습니다.

```sh
tasty agent workflow-def-save jobs.json --version 1
tasty agent workflow-def-list
tasty agent workflow-run test-target@1 --input target=api
```

저장한 정의를 지우려면 `tasty agent workflow-def-delete test-target@1`을 쓰세요.

<a id="결과-확인하기"></a>

## 결과 보기

<a id="작업-기다리기와-관리"></a>

### CLI에서 확인하기

`workflow-list`에서 워크플로 실행 ID를 찾아 `RUN`에 넣으세요. `workflow-get`의 작업 표에서 `task_run`을 찾아 `ID`에 넣으면 해당 작업만 조회할 수 있습니다.

```sh
tasty agent workflow-list
tasty agent workflow-get --id "$RUN"
tasty agent task-list --state ready,running,unknown
tasty agent task-get --id "$ID"
```

앞 작업을 기다리는 동안에는 작업 실행 ID가 없어 `workflow-get`에서만 보입니다. `--format json`을 붙이면 `.workflow.jobs[].slots[]`에서 작업별 `id`, `state`, `task_run`을 읽을 수 있습니다. Graphviz로 그리려면 `--format dot`을 쓰세요.

`task-await`는 기본 10분, `--timeout-ms 0`을 붙이면 기한 없이 기다립니다. 작업이 끝났을 때(`terminal`), 대기 시간이 지났을 때(`timed_out`), 작업이 없을 때(`not_found`) 모두 명령의 종료 코드는 0입니다. 스크립트에서는 응답의 `outcome`이 `terminal`인지 보고 `state`로 성공 여부를 판단하세요.

<a id="진행-보기"></a>

### 화면에서 진행 보기

`Alt+Y`(macOS는 `Cmd+Y`)를 누르거나 사이드바 **도구** 메뉴에서 **워크플로** <!-- en: Workflows -->를 여세요. 이 컴퓨터의 실행 목록에서 하나를 고르면 그래프가 열립니다. **조치 필요** <!-- en: Needs attention -->를 선택하면 답을 기다리거나 결과를 알 수 없는 작업, 진행이 막힌 작업, 복구하지 못한 실패를 찾을 수 있습니다.

- 그래프를 탭에 띄워 두려면 서피스에서 `Alt+'`를 눌러 **워크플로** <!-- en: Workflow -->로 바꾸세요. 새 탭은 `tasty new tab --pane "$PANE" --type workflow_graph`로 엽니다.
- 특정 터미널에서 만든 워크플로를 찾으려면 `Alt+G`(macOS는 `Cmd+G`)로 자식 터미널 그래프를 열고 터미널 상세에서 **워크플로 보기** <!-- en: View workflow -->를 누르세요.
- 작업을 누르면 명령, 출력, 종료 코드와 함께 대기 시간과 실행 시간이 따로 나옵니다. `Esc`를 누르면 같은 배율의 그래프로 돌아갑니다. 작업을 만들거나 바꿀 때는 CLI를 씁니다.

잡마다 틀이 있고 머리글에는 잡 ID와 상태가 나옵니다. 머리글을 누르면 시작 조건과 아직 끝나지 않은 작업을 볼 수 있습니다. 잡 사이의 실선은 순서, 점·파선은 앞 잡의 결과를 읽는 연결입니다.

작업 사이의 실선은 순서, 청록색 점·파선은 값 전달, 보라색 파선은 결과에 따른 갈래입니다. 같은 두 작업 사이에 순서와 값 전달이 겹치면 값 전달만 그립니다. 선택한 갈래는 굵게, 실행하지 않는 경로는 선 모양을 유지한 채 중립색으로 표시합니다.

노드 왼쪽 위 그림은 명령 실행이면 터미널, Tasty 동작 호출이면 플러그, 결과 모으기면 겹친 층, 기다림이면 자물쇠, 에이전트 작업이면 말풍선입니다. 노드에 마우스를 올리면 작업 이름과 상태가 나옵니다.

| 상태 | 뜻 |
|---|---|
| **대기** <!-- en: Waiting --> | 앞 작업이 끝나기를 기다립니다. |
| **준비** <!-- en: Ready --> | 러너가 작업을 시작하거나 필요한 자원이 생기기를 기다립니다. |
| **실행** <!-- en: Running --> | 작업이 진행 중입니다. 후처리나 재시도 대기 중에는 회차도 보입니다. |
| **성공** <!-- en: Succeeded --> · **실패** <!-- en: Failed --> | 작업이 끝났습니다. |
| **취소** <!-- en: Cancelled --> · **건너뜀** <!-- en: Skipped --> | 작업을 취소했거나 앞 작업이 실패해 건너뛰었습니다. |
| **선택 안 됨** | 다른 갈래를 선택해 실행하지 않았습니다. |
| **입력 대기** <!-- en: Needs input --> | 작업이나 에이전트 세션이 답을 기다립니다. 작업은 실행 중입니다. |
| **알 수 없음** <!-- en: Unknown --> | 결과를 확인할 수 없는 상태(`unknown`)입니다. 작업이 끝나지 않아 뒤 작업도 기다립니다. |

Claude Code나 Codex CLI 세션에서 승인을 기다리면 노드가 노란색으로 바뀌고 `!`와 기다린 시간이 나옵니다. 작업 상세에서 **세션 열기** <!-- en: Open session -->를 눌러 세션에서 직접 답하세요. 워크플로가 띄운 질문에는 [CLI로 답합니다](#사람의-답-기다리기).

### 실행 기록 남기고 보기

`workflow-report`에는 작업별 입력과 출력, 시작·종료 시각, 종료 코드와 실패 이유가 나옵니다. 특정 작업과 회차만 고를 수 있습니다. `run`의 표준 출력과 표준 오류는 각각 마지막 64KiB까지 보관하며, 기록을 조회할 때 `--include-raw`를 붙여야 보입니다.

```sh
tasty agent workflow-report "$RUN"
tasty agent workflow-report "$RUN" --task test --attempt 1 --include-raw
```

작업 스크립트 안에서 다음 두 방법 중 하나로 메모를 남길 수 있습니다. 메모 크기 상한은 **설정** <!-- en: Settings --> › **기타** <!-- en: Misc --> › **작업 파이프라인** <!-- en: Task pipeline -->에서 바꿉니다.

```sh
tasty agent report append '테스트 3개 건너뜀'
echo '::tasty-report::캐시를 다시 만들었음' >&2
```

### 끝난 것을 사건으로 받기

```sh
tasty events follow --filter 'agent.*'
```

작업이 끝나거나 배리어가 닫히면 한 줄에 사건 하나가 JSON으로 나옵니다. 실패 이유는 `task-get`으로 확인하세요. 연결이 끊기면 안내에 나온 `--offset`과 `--epoch`을 붙여 다시 실행하거나 처음부터 `--reconnect`를 붙이세요. Tasty를 다시 켜면 이전 사건은 사라집니다.

## 사람의 답 기다리기

앞에서 저장한 `ask.json`을 제출하세요. `human_input` 작업인 `ask`가 질문을 띄우면 실행 목록에 `ask (awaiting_input)`이 나옵니다.

```sh
RUN=$(tasty agent workflow-submit ask.json | jq -r .run_id)
tasty agent task-list --state running
```

`ask`의 작업 실행 ID를 `ID`에 넣고 질문을 확인하세요.

```sh
tasty agent task-get --id "$ID"
```

```text
phase: awaiting_input
awaiting input (node): Release this build?
choices: yes (Release), no (Stop here)
```

`answer with` 줄에 나온 명령으로 답하세요. 그래프의 작업 상세에서도 **응답 명령 복사** <!-- en: Copy answer command -->를 눌러 터미널에 붙여 넣을 수 있습니다. 아래의 `1.1`은 조회한 대기 ID로 바꾸세요.

```sh
tasty agent task-answer --id "$ID" --wait-id 1.1 --choice yes --comment "checked"
tasty agent workflow-get --id "$RUN"
```

`--choice`에는 선택지 키를 넣습니다. 이 답은 `{"choice":"yes","comment":"checked"}`로 전달되고 `release`가 시작됩니다. `--comment`는 생략할 수 있습니다. 선택지가 없으면 `--text`로 문자열을, `--answer`로 JSON을 보내세요.

질문에 `timeout_ms`를 적으면 지정한 밀리초 안에 답을 받지 못한 작업은 실패합니다. 생략하면 기한 없이 기다립니다.

### 실행 중인 작업에서 질문하기

`run` 작업의 스크립트 안에서 질문하면 같은 스크립트가 답을 받아 이어서 처리할 수 있습니다.

```sh
tasty agent task-await-input --prompt "Continue?" --choice yes=Continue --choice no=Stop --wait
```

위와 같이 `task-answer`로 답하세요. `yes`를 고르면 표준 출력에 `{"choice":"yes"}`가 나옵니다. 답을 받지 못한 채 질문이 닫히면 종료 코드는 3입니다.

`agent` 작업에서는 에이전트가 지시문에 안내된 `task-await-input` 명령으로 질문하고 `--wait` 없이 턴을 마칩니다. 답은 같은 작업의 다음 턴으로 전달됩니다.

<a id="기다리기와-손보기"></a>

<a id="순서와-실패-처리"></a>

## 실패·재시도·취소

앞 작업이 실패하면 기본적으로 뒤 작업을 건너뜁니다. 다른 동작을 원하면 작업의 `id`와 같은 단계에 `on_failure`를 적으세요.

| 원하는 동작 | 적을 곳 | `on_failure` 값 |
|---|---|---|
| 빌드가 실패해도 정리하기 | 뒤따르는 정리 작업 | `{"kind":"continue_downstream"}` |
| 빌드가 실패하면 `backup` 실행하기 | 실패할 수 있는 빌드 작업 | `{"kind":"fallback","task":"backup"}` |

**잡이 끝나면 결과가 확정돼 재시도할 수 없습니다.** 작업 하나만 실행했다가 실패한 경우에도 원인을 고치고 다시 제출하세요.

잡이 진행 중일 때는 실패하거나 취소한 작업, 건너뛴 작업, 결과를 알 수 없는 작업을 개별적으로 다시 실행할 수 있습니다. 예를 들어 같은 잡의 다른 작업이 실행 중이고 `build`가 실패했다면 다음 명령을 쓰세요.

```sh
tasty agent workflow-retry "$RUN" build
```

이미 건너뛴 뒤 작업은 자동으로 시작되지 않으므로 따로 재시도하세요. 작업 실행 ID가 있으면 `tasty agent task-retry --id "$ID"`로도 재시도할 수 있습니다. `unknown`이면 같은 작업을 두 번 하지 않도록 명령이 실제로 실행됐는지 먼저 확인하세요.

취소할 때도 작업을 하나씩 지정합니다. `tasty agent workflow-cancel "$RUN" build` 또는 `tasty agent task-cancel --id "$ID"`를 쓰세요.

끝난 실행은 7일 뒤 자동으로 정리됩니다. 바로 지우려면 아래 명령으로 삭제 대상을 확인한 뒤 `--dry-run`을 빼고 실행하세요. 하위 실행과 작업 실행 기록도 함께 삭제됩니다.

```sh
tasty agent workflow-delete "$RUN" --dry-run
```

<a id="동시-실행-제한과-신호"></a>

## 자원 풀과 한도

### 이름 붙인 한도로 동시 실행 수 제한하기

빌드를 한 번에 두 개까지만 실행하려면 `build`라는 한도를 2로 정하고 각 빌드가 1씩 쓰도록 지정하세요.

```sh
tasty agent budget-set --limit build=2
tasty agent task-create --name build --local --command '{"kind":"run","command":["echo","built"]}' --metadata '{"resources":{"limits":{"build":1}}}'
tasty agent budget-list
```

같은 한도를 1씩 쓰는 작업 두 개가 실행 중이면 세 번째 작업은 `ready`로 기다립니다. 워크플로 파일에서는 `task` 안에 `command`와 나란히 `"metadata":{"resources":{"limits":{"build":1}}}`를 넣으세요. 정의하지 않은 한도를 요청하거나 전체 한도보다 많이 요청하면 바로 실패합니다.

한도를 지우려면 `tasty agent budget-set --clear-limit build`를 쓰세요. 한도와 풀 이름은 영문 소문자, 숫자, `_`, `-`로 1~64자까지 쓸 수 있습니다.

### 풀에서 자원 하나씩 받기

작업마다 서로 다른 포트 번호가 필요하면 쓸 수 있는 번호를 풀에 등록하세요. 다음을 `ports.json`으로 저장하세요.

```json
{"name": "ports", "elements": [{"id": "a", "value": 4001}, {"id": "b", "value": 4002}]}
```

```sh
tasty agent pool-def-save ports.json
tasty agent pool-list --pool ports
```

다음을 `serve.json`으로 저장하세요. `take`가 풀에서 비어 있는 요소 하나를 받고 `/port/value`가 그 번호를 명령에 넘깁니다.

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

요소 `a`를 받으면 `port 4001`을 출력합니다. 작업이 끝나면 요소는 풀로 돌아갑니다. 다음 작업이 같은 요소를 이어 쓰려면 해당 입력의 `bindings`에 `{"from_task":"serve","read":"element","pointer":"/port"}`를 적으세요.

터미널에서 직접 600초 동안 빌리려면 아래 명령을 쓰세요. 빈 요소가 없으면 바로 실패합니다. 기다리려면 `--wait`를 붙이고, 기다릴 시간은 `--timeout`에 초 단위로 지정하세요.

```sh
tasty agent pool-acquire --pool ports --for 600
```

일찍 돌려주려면 `tasty agent pool-release --pool ports --element a`에서 `a`를 받은 요소 ID로 바꾸세요.

### 장비 예산으로 동시 실행 조절하기

CPU와 메모리는 기본적으로 제한이 없습니다. 다음은 작업에 나눠 줄 예산을 CPU 8코어와 메모리 32GiB로 정하는 예입니다.

```sh
tasty agent budget-set --cpu 8 --memory 32Gi
tasty agent budget-list
```

[설정의 리소스 한도](../customize/settings.md#리소스-한도)에서도 바꿀 수 있습니다. `budget-set`에 `--clear-cpu`나 `--clear-memory`를 붙이면 한쪽 제한을, `--clear`를 붙이면 양쪽 제한을 없앱니다. 예산을 줄여도 이미 실행 중인 작업은 계속됩니다.

작업마다 필요한 양을 `task`의 `metadata`에 적으세요. 다음은 CPU 반 코어와 메모리 1GiB를 요청하는 예입니다. CPU는 코어나 밀리코어(`m`), 메모리는 바이트나 `Ki`·`Mi`·`Gi`·`Ti` 단위로 적습니다.

```json
{"resources":{"cpu":"500m","memory":"1Gi"}}
```

Tasty는 먼저 기다린 요청부터 살피되 남은 예산에 맞는 작은 요청을 먼저 승인할 수 있습니다. 16분 넘게 기다린 요청 중 가장 오래된 요청에 필요한 몫을 우선 남겨 둡니다. 실제 가용 메모리가 부족하면 예산이 남아도 새 승인을 보류할 수 있습니다. 그래프에서 **리소스 대기** <!-- en: Budget wait -->가 붙은 작업을 눌러 **대기 이유** <!-- en: Reason for waiting -->를 확인하세요.

풀 요소나 한도, 장비 예산이 당장 부족하면 작업은 기본적으로 기다립니다. `metadata`의 `on_unavailable`을 `"fail"`로 정하면 바로 실패하고, `{"wait_ms":30000}`으로 정하면 최대 30초 기다립니다.

직접 연 Claude Code·Codex CLI 세션은 예산을 기다리지 않습니다. `tasty agent budget-set --session claude --cpu 0.5 --memory 1Gi`로 세션 하나의 몫을 정하면 이후 여는 Claude Code 세션은 닫힐 때까지 `budget-list`의 `direct`에 잡힙니다. 러너가 새 세션을 열 때는 작업 요구량과 세션 몫을 합쳐 미리 예약합니다.

### Tasty 밖에서 실행하는 작업 예약하기

외부 빌드도 같은 예산을 쓰려면 시작 전에 예약하세요. `--wait`를 붙이면 승인을 기다립니다. 응답의 `id`를 `RESERVATION`에 넣고 `granted` 상태를 확인한 뒤 빌드를 시작하세요.

```sh
tasty agent budget-reserve --cpu 2 --memory 4Gi --holder local-build --wait
tasty agent budget-get --id "$RESERVATION"
```

빌드가 끝나면 `tasty agent budget-release --id "$RESERVATION"`으로 반환하세요. 예약을 소유한 프로세스가 끝나거나 `--ttl-ms`로 지정한 시간이 지나도 예약이 풀립니다. 소유 프로세스는 `--owner-pid`로 지정할 수 있습니다.

### 배리어로 신호 모으기

세 곳에서 준비 신호를 받아야 다음 작업을 시작할 수 있다면 배리어를 만드세요. 이 컴퓨터의 다른 배리어와 이름이 겹치지 않도록 영문 소문자, 숫자, `.`, `_`, `-`로 이름을 지으세요.

```sh
tasty agent barrier-create --name ready --count-required 3
```

준비를 마친 곳마다 첫 명령을 한 번씩 실행하세요. 두 번째 명령으로 현재 상태를 볼 수 있습니다.

```sh
tasty agent barrier-signal --name ready
tasty agent barrier-state --name ready
```

워크플로에서 `command`가 `{"kind":"wait_barrier","name":"ready"}`인 작업은 신호 세 개가 모일 때까지 기다립니다.

## 더 알아보기

<a id="에이전트에게-일을-시키고-답을-결과로-받기"></a>

### 에이전트에게 작업 맡기기

예를 들어 Codex CLI가 README의 설치 방법을 고치고 Claude Code가 검토한 뒤, 문제가 있을 때만 Codex CLI가 다시 고치도록 작업을 이을 수 있습니다.

사용할 플러그인을 설치하고 켜세요. 다음 예시의 `cwd` 세 곳을 실제 프로젝트 폴더로 바꿔 `review-loop.json`으로 저장하세요. 플러그인을 하나만 쓴다면 모든 `provider`를 해당 이름(`claude` 또는 `codex`)으로 맞추세요. 모두 `codex`로 설정하고 네트워크를 차단하는 샌드박스에서 Codex CLI를 실행하면 `task-submit`이 Tasty에 연결할 수 없어 `output_schema`로 결과 타입을 정한 `review`는 실패하지만, 마지막 답변을 문자열로 받는 작업은 영향을 받지 않습니다.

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
                "instruction": "README의 설치 방법을 지금 코드에 맞게 고치고, 바꾼 내용을 요약해 주세요."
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
                "instruction": "입력의 요약과 실제 변경을 대조해 검토해 주세요. 고칠 것이 있으면 verdict를 revise로 하고 notes에 적어 주세요."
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
                "instruction": "입력의 검토 의견대로 고쳐 주세요."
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

`implement`의 마지막 답변이 문자열로 `review`의 입력 `summary`에 들어갑니다. `input_block`은 입력을 지시문 뒤에 JSON으로 붙입니다. `review`는 `output_schema`에 정한 판정(`verdict`)과 검토 의견(`notes`)을 `tasty agent task-submit`으로 제출합니다.

- `revise`이면 `transitions`가 `fix`를 고르고 `bindings`가 `notes`를 넘깁니다. 수정한 뒤에는 다시 검토하지 않습니다.
- `pass`이면 `"no_match": "finish"`에 따라 `fix`는 **선택 안 됨**으로 표시되고 워크플로는 성공으로 끝납니다.

<a id="세션-이어-쓰기와-반환하기"></a>

### 세션 이어 쓰기

같은 잡에서 검토를 맡긴 세션에 후속 지시를 보내려면 다음 작업의 입력에 세션을 연결하세요.

1. `input_schema`에 `review_session`을 객체로 선언하세요. 이 객체의 필드는 `provider`(문자열)와 `surface_id`(`int64`)입니다.
2. `bindings`에 `"review_session":{"from_task":"review","read":"session"}`을 적으세요.
3. 같은 `provider`를 쓰고 `command`의 `session`을 `{"kind":"from_input","pointer":"/review_session"}`으로 정하세요.

다른 잡에 넘기려면 앞 잡의 `result`에 같은 방식으로 세션에 이름을 붙이세요. 앞 잡의 ID가 `check`라면 뒤 잡에서는 `{"from_job":"check","pointer":"/outputs/review_session"}`으로 읽습니다. 같은 세션을 쓰는 작업은 차례로 실행됩니다.

<a id="다른-워크플로-호출하기"></a>

### 하위 워크플로 호출하기

저장한 워크플로를 부르려면 `task` 대신 `call`을 적으세요. 다음 예시는 `test-target@1`에 입력을 넘기고 `test` 잡의 결과 문서를 받습니다.

```json
{
  "id": "check_api",
  "call": {"definition": "test-target@1", "job": "test"},
  "bindings": {"target": {"literal": "api"}}
}
```

- 조건을 만족할 때까지 반복하려면 `call`의 `repeat`에 종료 조건(`until`)과 최대 횟수(`max_iterations`)를 적으세요. 횟수를 다 쓰면 결과의 `exhausted`에서 확인할 수 있습니다.
- 목록의 항목마다 실행하려면 `foreach`에 목록 필드(`field`), 항목을 받을 입력 이름(`item`), 최대 동시 실행 수(`concurrency`)를 적으세요. `collect`의 기본값인 `strict`에서는 하나라도 실패하면 호출이 실패합니다. `collect`를 `settled`로 정하면 실패한 항목도 결과에 담고, `references`로 정하면 출력 본문을 뺍니다.

### 결과 모으기

작업의 `command`에 `{"kind":"reduce","strategy":{"kind":"all"}}`을 적으세요. `strategy`는 문자열이 아닌 객체로 지정합니다.

작업의 `id`와 같은 단계에 `"bindings":{"records":{"records_of":["build","test"]}}`를 적으면 두 작업이 모두 끝날 때까지 기다립니다. `all`은 실패한 작업까지 상태와 출력 유무를 모읍니다. 다른 전략을 쓰려면 `strategy`의 `kind` 값을 바꾸세요. 첫 성공 값만 쓰려면 `first_success`, JSON 객체를 합치려면 `merge_json`, 문자열을 이으려면 `concat_text`를 고르세요.

<a id="다음-읽을-것"></a>

## 함께 살펴보기

- [tasty CLI로 터미널 조작하기](cli.md)
- [Claude·Codex와 함께 쓰기](claude-codex.md)
- [훅 · 알림 · 웹훅](hooks-notifications.md)
