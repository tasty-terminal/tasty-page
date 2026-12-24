# 여러 컴퓨터에 작업 나누기

Tasty 네트워크를 쓰면 노트북에서 작업을 제출하고 빌드 도구가 있는 데스크톱에서 돌릴 수 있습니다. Tasty 0.18.0부터 지원하며 네트워크 구성은 CLI에서만 합니다.

- **마스터**(`master`)는 네트워크를 구성하고 작업을 배정합니다. 직접 작업을 맡을 수도 있습니다.
- **허브**(`hub`)는 자기 목록에 있는 컴퓨터까지 연결하고 요청과 결과를 전달합니다.
- **leaf**는 요청을 받아 처리합니다. 다른 컴퓨터를 연결하지 않는 기본 역할입니다.

## 추천 작업 방식

네트워크를 미리 구성하고 마스터를 AI 에이전트의 지휘소로 쓰는 방식을 추천합니다. 마스터에서 러너를 켠 뒤 AI 에이전트를 실행하고 일을 맡기세요. 에이전트가 Tasty에 작업을 만들어 제출하면 마스터가 각 작업의 조건에 맞는 컴퓨터에 나눠 줍니다.

다른 컴퓨터를 쓸 때는 [마스터에 원격으로 접속해(attach)](../remote/attach.md) 같은 워크스페이스에서 일을 이어가세요.

## 한 대만 쓰기

그 컴퓨터를 마스터로 지정하세요. 별도로 네트워크를 구성할 필요가 없습니다. 아래 [작업 제출하기](#작업-제출하기)로 넘어가세요.

```sh
tasty tool network role master
```

## 두 대 연결하기

### 1. 접속할 컴퓨터 등록하기

두 컴퓨터에서 Tasty 0.18.0 이상을 실행하세요. 노트북에서 데스크톱으로 SSH 접속이 되는지 확인하고 [원격 접속 프로필 만들기](../remote/attach.md)를 따라 `tasty-attach` 프로필을 저장하세요. 여기서는 프로필 이름으로 `desk-ssh`, 머신 목록에 표시할 이름으로 `desk`를 씁니다.

노트북에서 데스크톱을 등록하세요. 구성할 때 목록에 있는 모든 원격 컴퓨터에 연결을 시도하므로 목록도 확인하세요.

```sh
tasty tool machine add desk --profile desk-ssh
tasty tool machine list
```

### 2. 역할 정하기

데스크톱에서 실행하세요.

```sh
tasty tool network role leaf
```

노트북을 마스터로 지정하세요.

```sh
tasty tool network role master
```

### 3. 구성하고 확인하기

노트북에서 네트워크를 구성하고 저장된 결과를 확인하세요.

```sh
tasty tool network configure
tasty tool network show
```

`desk`의 역할(`role`)이 `leaf`이고 상태(`state`)가 `connected`인지 확인하세요. 데스크톱에서는 다음 명령으로 마스터의 기기 ID를 확인할 수 있습니다. 소속이 없으면 `null`입니다.

```sh
tasty tool network membership
```

### 허브를 거쳐 연결하기

세 번째 컴퓨터에 데스크톱에서만 접속할 수 있다면 데스크톱에서 1단계처럼 그 컴퓨터를 등록하고 데스크톱을 허브로 바꾸세요. 그런 다음 노트북에서 3단계를 반복하세요.

```sh
tasty tool network role hub
```

## 작업 제출하기

마스터에서 러너를 켜고 컴퓨터 이름을 출력하는 작업을 제출하세요. 예제는 각 컴퓨터에서 `hostname` 명령을 쓸 수 있다고 가정합니다.

```sh
tasty agent task-run --action start
tasty agent task-create --name where --command '{"kind":"run","command":["hostname"]}'
tasty agent task-list --json
```

`tasks`에서 방금 만든 `where`를 찾으세요. `state.kind`는 실행 상태이고, `placed_on.machine`은 작업을 맡은 컴퓨터입니다. 기기 ID(`placed_on.device_id`)를 구성 결과와 대조하세요. 아직 배정되지 않았다면 목록을 다시 조회하세요.

### 라벨로 컴퓨터 고르기

데스크톱에서 라벨을 확인하고 `build`를 붙이세요. `set`은 목록 전체를 바꾸므로 유지할 라벨은 `build` 뒤에 공백으로 구분해 함께 적으세요.

```sh
tasty tool network labels
tasty tool network labels set build
```

마스터에서 라벨을 다시 읽고 작업을 제출하세요. `build`가 데스크톱에만 있으면 이 작업은 데스크톱에서만 실행됩니다. `--label`을 여러 번 쓰면 라벨이 모두 있어야 합니다.

```sh
tasty tool network labels refresh
tasty agent task-create --name where-build --label build --command '{"kind":"run","command":["hostname"]}'
tasty agent task-list --json
```

### 제출한 컴퓨터에서만 돌리기

이 컴퓨터에만 있는 파일을 쓴다면 작업에 `--local`을 붙이세요. `--label`과 함께 쓸 수 없습니다. [워크플로](tasks.md) 전체를 여기서 돌리려면 정의의 최상위에 `"local": true`를 넣으세요.

```sh
tasty agent task-run --action start
tasty agent task-create --name here --local --command '{"kind":"run","command":["hostname"]}'
```

### 허브나 leaf에서 제출하기

`local`을 지정하지 않으면 마스터가 작업을 가져가 실행할 컴퓨터를 고릅니다. 제출한 컴퓨터가 네트워크에 속하지 않았다면 경고가 나오고 네트워크에 들어갈 때까지 자동 실행을 보류합니다.

제출한 컴퓨터에서 넘긴 작업 목록을 보고 결과를 요청하세요. `3`은 제출 응답의 `handed_over.seq` 값으로 바꾸세요.

```sh
tasty tool network handed-over
tasty tool network handed-over 3
```

## 컴퓨터를 끄거나 빼기

**먼저 새 작업을 받지 않도록 설정하거나 네트워크에서 나간 뒤 컴퓨터를 끄세요.**

- **맡은 일을 끝내고 끄려면** 해당 컴퓨터에서 다음 명령을 실행하세요. 네트워크에 남아 이미 맡은 일은 계속합니다. 작업이 끝나면 끄세요.

```sh
tasty tool network decline-new on
```

Tasty를 다시 켜면 새 작업을 받습니다. 끄지 않고 다시 받으려면 다음 명령을 쓰세요.

```sh
tasty tool network decline-new off
```

- **맡은 일도 멈추고 나가려면** 허브나 leaf에서 다음 명령을 실행하세요. 허브는 아래 컴퓨터에도 연결 해제를 요청합니다.

```sh
tasty tool network membership leave
```

그냥 꺼지면 마스터는 그 컴퓨터가 돌아오기를 기다립니다. 다시 켜면 원래 작업을 이어받으려 합니다. 연결이 끊겼을 때 마스터가 다른 컴퓨터를 골라 새로 시작하는 것은 네트워크에서 명시적으로 나간 경우입니다. 나간 사실을 마스터가 알기 전에 끄면 다시 켤 때까지 기다릴 수 있습니다.

**작업을 맡은 컴퓨터에서 Tasty가 꺼지면 실행 중이던 `run` 명령이 한 번 더 실행될 수 있습니다.** 두 번 실행해도 괜찮게 만드세요. 예를 들어 파일에 같은 줄을 계속 덧붙이는 대신 기존 내용을 확인하고 빠진 줄만 추가하세요.

## 잘 안 될 때

마스터에서 현재 구성과 마지막으로 실패한 구성을 확인하세요.

```sh
tasty tool network show
tasty tool network show --failed
```

문제가 생긴 컴퓨터에서 역할, 소속, 거부한 마스터, 새 작업 수신 여부와 전송 대기 목록을 확인하세요.

```sh
tasty tool network role
tasty tool network membership
tasty tool network reject list
tasty tool network decline-new
tasty tool network pending
```

- **연결이 안 됩니다.** 대상의 Tasty가 켜져 있는지, 바로 위 컴퓨터의 머신 목록에 올바른 SSH 접속용 `tasty-attach` 프로필을 등록했는지 확인하고 마스터에서 다시 구성하세요.
- **가입을 거부합니다.** `rejected`이면 거부 목록에서 마스터의 기기 ID를 찾으세요. `other_network`이면 이미 다른 네트워크에 속해 있습니다. 소속은 그대로인데 새 작업만 받지 않으면 `decline-new`를 확인하세요.
- **라벨이 맞는 컴퓨터가 없습니다.** 연결된 컴퓨터 중 요구한 라벨을 모두 가진 곳이 없으면 작업을 거절하거나 실패로 끝냅니다. 철자를 확인하고 마스터에서 라벨을 다시 읽은 뒤 제출하세요.
- **결과를 기다리는 중입니다.** `pending`에서 제출이 남아 있는지 확인하세요. 순번으로 조회하면 마지막으로 받은 답(`answer`)이 보입니다. `question.expected_at_ms`가 있으면 그 예상 시각이 지난 뒤 같은 순번으로 다시 조회하세요. 답이 더 늦게 올 수도 있습니다.
