# 설정

Tasty의 셸, 글꼴, 언어 등은 설정 윈도우에서 바꾸거나 `~/.tasty/config.toml`을 직접 편집해 설정할 수 있습니다. 단축키와 테마는 각각의 가이드에서 자세히 설명합니다.

## 목적별로 찾기

- [셸·입력](#터미널)
- [화면·글꼴](#외관)
- [키 조합](keybindings.md)
- [테마](themes.md)
- [플러그인](../plugins/index.md)
- [자동화](scripts.md)

## 설정 윈도우 열기

사이드바 맨 아래 **설정** <!-- en: Settings --> 버튼을 누르거나 `Ctrl+,` 를 누릅니다.
같은 단축키를 한 번 더 누르면 설정 윈도우가 닫힙니다. <!-- en: Press the same shortcut again to close the settings window. -->

<!-- tasty-diagram: settings-window -->
```
┌─────────────────────────────────────────────────────────────┐
│ [일반] [터미널] [외관] [단축키] [핸들러] [기타] [플러그인]  │  상단 탭
├──────────────┬──────────────────────────────────────────────┤
│ 섹션 검색…   │                                              │
│ ▸ 일반       │   선택한 섹션의 설정 항목                    │
│   알림       │                                              │
│   접근성     │                                              │
├──────────────┴──────────────────────────────────────────────┤
│                                        [ 취소 ]  [ 저장 ]   │
└─────────────────────────────────────────────────────────────┘
```

- 상단 탭 7개: **일반** <!-- en: General --> · **터미널** <!-- en: Terminal --> · **외관** <!-- en: Appearance --> · **단축키** <!-- en: Keybindings --> · **핸들러** <!-- en: Handler --> · **기타** <!-- en: Misc --> · **플러그인** <!-- en: Plugins -->.
- 왼쪽 목록은 그 탭의 섹션입니다. 위의 **섹션 검색…** <!-- en: Filter sections… --> 에 글자를 넣으면 목록이 걸러집니다. 탭을 바꾸면 검색어는 지워집니다.
- **저장** <!-- en: Save --> 을 누르면 바꾼 설정을 화면에 적용하고 파일 저장을 시작합니다. 파일을 쓰는 동안에도 계속 작업할 수 있습니다. **취소** <!-- en: Cancel --> 하면 편집한 내용은 버려집니다. 헤더에 닫기 버튼은 없습니다.
- 설정 윈도우가 열려 있는 동안 에이전트가 명령으로 바꾼 설정(입력 규칙, 원격 전송, 웹훅 외부 허용 등)은 **저장** 해도 그대로 남습니다. 저장은 이 윈도우에서 바꾼 항목만 덮어씁니다. 같은 항목을 양쪽에서 바꿨다면 이 윈도우의 값이 남습니다.
- 저장한 설정을 적용하지 못하면 오류 알림이 뜨고 설정은 그대로입니다. 화면에는 적용됐지만 `config.toml` 에 쓰지 못했다면 경고 알림이 뜹니다. 이때 바뀐 설정은 Tasty를 다시 시작하면 사라집니다.
- Tasty가 읽은 뒤 다른 프로그램이 `config.toml`을 바꾸면 그 파일을 덮어쓰지 않고 저장 실패를 알립니다. 외부에서 바꾼 설정을 읽으려면 Tasty를 다시 시작하세요.
- 처음 시작할 때 보정한 설정과 확인한 셸 경로는 함께 저장합니다. 저장 결과를 기다리는 동안 로딩 화면은 계속 갱신됩니다. 실행 중 저장이 대기 중이어도 새 윈도우는 이번 실행에 적용된 최신 설정을 사용합니다.
- **언어:** <!-- en: Language: --> 설정은 저장 후 Tasty를 다시 시작해야 적용됩니다. **터미널** 탭의 **성능** <!-- en: Performance --> 섹션에 있는 세 설정은 저장 후 새로 여는 터미널부터 적용됩니다. **프레임 레이트** <!-- en: Frame rate --> 설정은 저장하면 열려 있는 모든 윈도우에 바로 적용되며, Tasty를 다시 시작할 필요가 없습니다.
- 숫자 칸은 **입력**해서 바꿉니다. 드래그해서 올리거나 내리는 칸은 없습니다. 입력 중에는 값을 자동으로 보정하지 않고, 칸을 떠나거나 `Enter` 를 누를 때 허용 범위 안으로 맞춰집니다 — 범위를 벗어난 값을 쳐 두면 칸 테두리가 경고 색으로 바뀌고 그 아래에 허용 범위와 실제로 저장될 값이 한 줄로 나옵니다.
- 정수 칸은 값 전체가 보이도록 값 길이에 맞춰 넓어지고, 입력하는 동안에도 글자마다 넓어집니다. 단위는 칸 뒤에 표시됩니다. 설정 파일에 범위보다 큰 값이 적혀 있으면 그대로 보여 주는 항목도 있습니다. 다만 `[remote_attach] heartbeat_timeout_secs`가 10~600 범위를 벗어나면 읽을 때 기본값 30으로 되돌려 설정 파일에 다시 저장하고, 경고는 로그에만 남깁니다.
- 설정 윈도우를 아주 좁게 줄여 항목의 칸이 이름 옆에 들어가지 않으면, 그 항목만 이름 아래 줄로 칸이 내려갑니다. 다시 넓히면 옆으로 돌아옵니다.

## 탭별 항목

### 일반

| 섹션 | 항목 |
|------|------|
| **일반** | **시작 시 레이아웃 복원:** <!-- en: Restore layout on startup: --> · **재시작 시 서피스 내용 복원:** <!-- en: Restore surface content on restart: --> (터미널 스크롤백) · **워크스페이스 카테고리(폴더):** <!-- en: Workspace categories (folders): --> · **다음/이전 워크스페이스로 이동할 때 다른 카테고리도 포함:** <!-- en: Next/prev workspace crosses categories: --> · **탐색기: 파일 정보 자동 갱신:** <!-- en: Explorer: refresh file details: --> (기본 끔 — 켜면 열린 폴더 안 파일의 크기·수정 시각 변경도 몇 초 안에 반영하지만 확인할 때마다 그 폴더 항목을 모두 읽습니다. [파일 탐색기](../using/files.md)) · **종료 동작:** <!-- en: Close behavior: --> (물어보기 / 백그라운드로 최소화 / 종료) · **휠 스크롤 거리:** <!-- en: Wheel scroll distance: --> (10~200pt, 기본 50) — 휠 한 칸이 스크롤하는 거리이며 윈도우 안 모든 곳에 같이 적용됩니다 · **언어:** <!-- en: Language: --> (English / 한국어 / 日本語 + 설치한 [언어팩](#언어-추가하기-언어팩)) · **속성 창 시각 형식** <!-- en: Time format in Properties --> (분까지 / 초까지 / 초 + UTC 오프셋, 기본 분까지 — 탐색기 속성 창의 수정 시각·만든 시각·대상 수정 시각에 쓰며 이 컴퓨터의 시간대 기준입니다. 열린 속성 창에도 바로 적용됩니다) · **다른 컴퓨터의 웹훅 호출 받기:** <!-- en: Accept webhook calls from other computers: --> (기본 끔, 다음 시작부터 적용 — [웹훅](../agents/hooks-notifications.md)) |
| **알림** <!-- en: Notifications --> | **알림 활성화** <!-- en: Notifications enabled --> · **소리** <!-- en: Sound --> · **알림 병합 간격 (ms):** <!-- en: Coalesce interval (ms): --> |
| **접근성** <!-- en: Accessibility --> | **모션 줄이기** <!-- en: Reduced motion --> (토스트·오버레이 페이드, 로딩 스피너 회전, 모달 흔들기를 끕니다) · **수식키 힌트 표시** <!-- en: Show modifier key hints --> |
| **오버레이** <!-- en: Overlay --> | **토스트 표시 시간** <!-- en: Toast duration --> (1~10초) |
| **원격 전송** <!-- en: Remote transfer --> | **저장 폴더** <!-- en: Save folder --> (기본 `~/.tasty/transfers/`) · **최대 용량** <!-- en: Maximum size --> (MiB) — 원격 워크스페이스에서 받은 파일이 저장되는 곳 |
| **원격 Attach** <!-- en: Remote attach --> | **Attach 연결** <!-- en: Attach connections --> 아래 **끊기 전 대기 시간** <!-- en: Disconnect after --> — 초 단위, 기본 30, 범위 10~600. 원격 attach 연결에서 상대가 응답하지 않을 때 끊기까지 기다리는 시간 · **재연결 시도 시간** <!-- en: Keep reconnecting for --> — 기본 300초, 범위 0~3600초 |
| **표시** <!-- en: Display --> (macOS 만) | **Cmd 키 표시** · **Option 키 표시** · **Shift 키 표시** — 단축키 표기를 텍스트 / 심볼 중에서 고릅니다 |
| **권한** <!-- en: Permissions --> (macOS 만) | **전체 디스크 접근 권한** <!-- en: Full Disk Access --> · **화면 기록** <!-- en: Screen recording --> 상태, **모든 권한 요청하기** <!-- en: Request all permissions --> (폴더 · 화면 기록을 한 번에 요청), 전체 디스크 접근 권한 행의 **시스템 설정 열기** <!-- en: Open System Settings --> |

**재시작 시 서피스 내용 복원**을 끄면 다음 실행부터 이전 터미널 내용이 돌아오지 않습니다. 이미 저장된 이전 내용도 다시 복원하지 않으며, 탭 배치와 작업 디렉터리는 그대로 복원됩니다. 닫은 탭을 되살릴 때(`Ctrl+Shift+T`)도 설정이 꺼져 있는 동안에는 터미널 내용을 넣지 않습니다.

토스트 위에 포인터를 두면 그 토스트가 계속 표시됩니다. 이미 흐려지기 시작했어도 다시 또렷해집니다. 포인터를 떼면 **토스트 표시 시간**이 처음부터 흐릅니다. 토스트 위에서 클릭하거나 끌면 그 아래에 있는 대상이 입력을 받습니다.

**원격 전송**의 저장 폴더 옆 **찾아보기…**는 설정 안의 Tasty 폴더 피커를 엽니다. 선택한 하위 폴더 또는 현재 폴더를 **폴더 선택**으로 확정하면 입력칸만 바뀝니다. 설정의 **저장**을 눌러 적용하세요. 취소하거나 Esc를 누르면 폴더 값은 그대로입니다.

**설정** <!-- en: Settings --> › **일반** <!-- en: General --> › **원격 Attach**에서 **끊기 전 대기 시간**을 바꿉니다. 범위 밖 숫자는 Enter를 누르거나 다른 칸으로 이동해 입력을 확정할 때 10초 미만이면 10초, 600초 초과이면 600초로 맞춥니다. 저장한 값은 재시작 없이 새 연결부터 적용되며 이미 열린 연결은 그대로입니다. 양쪽 Tasty는 각자 자기 값을 쓰므로 상대가 먼저 끊을 수 있습니다. 설정 파일을 읽지 않는 CLI attach는 30초를 사용합니다.

**설정** <!-- en: Settings --> › **일반** <!-- en: General --> › **원격 Attach** <!-- en: Remote attach -->의 **재연결 시도 시간** <!-- en: Keep reconnecting for -->은 저장된 원격 행의 연결이 끊긴 뒤 자동 재연결을 시도하는 시간입니다. 기본 300초, 범위 0~3600초이며 0이면 자동 재연결을 끕니다. 직접 끊은 연결에는 적용하지 않습니다. 설정 파일의 키는 `[remote_attach] reconnect_timeout_secs`입니다.

### 원격 연결의 클립보드와 알림 설정

양쪽 Tasty가 이 기능을 지원하고 내 컴퓨터에서 GUI로 붙으면, 원격 프로그램의 OSC 52 읽기 요청에는 내 쪽 `config.toml`의 `[general]`에 있는 `allow_clipboard_read` 설정이 적용됩니다. 기본값은 꺼짐입니다. 알림 소리를 재생할지는 내 컴퓨터의 `notification.sound`만 따릅니다.

GUI 서버에 붙었을 때는 서버의 `notification.enabled`가 켜져 있어야 OSC 알림이 소리로 이어집니다. 벨 알림에는 서버의 `general.bell_notification`도 필요합니다. 헤드리스 서버에 붙었을 때는 내 컴퓨터의 `notification.enabled`와 `general.bell_notification`에 따라 내 쪽 Tasty에서 OSC 알림과 벨 알림을 만듭니다. 자세한 동작은 [원격 연결 중 알림](../agents/hooks-notifications.md#remote-attach-notifications)을 참고하세요.

### 터미널

| 섹션 | 항목 |
|------|------|
| **일반** | **셸:** <!-- en: Shell: --> · **시작 명령어:** <!-- en: Startup command: --> · **스크롤백 줄 수:** <!-- en: Scrollback lines: --> (기본 10000) · **실행 중 프로세스 닫기 확인:** <!-- en: Confirm close running process: --> · **작업 디렉토리 상속:** <!-- en: Inherit working directory: --> · **화면 반전 플래시 (DECSCNM):** <!-- en: Reverse-screen flash (DECSCNM): --> · **벨 알림 표시:** <!-- en: Show bell notification: --> · **링크 클릭 수식키:** <!-- en: Link click modifier: --> (Ctrl / Alt / 좌클릭 열기 끄기) · macOS: **Option을 Meta로 사용:** <!-- en: Use Option as Meta: --> |
| **입력** <!-- en: Input --> | 터미널 앱별 **Shift+Enter로 줄바꿈 문자 보내기** <!-- en: Send a newline with Shift+Enter --> 규칙 — 실행 파일 이름(예: `claude`)을 추가하고 켜면 그 앱이 입력을 받는 동안 `Shift+Enter` 가 줄바꿈 문자(LF)를 보냅니다. 끄거나 규칙이 없으면 플랫폼 기본 방식으로 보냅니다 |
| **마우스 캡처** <!-- en: Mouse Capture --> | **마우스 캡처 안내 표시:** <!-- en: Show mouse-capture hint: --> · **클릭을 Tasty가 처리할 프로그램** <!-- en: Let Tasty handle clicks in these programs --> · **캡처 안내를 다시 보지 않을 프로그램** <!-- en: Don't show the capture notice for these programs --> — 프로세스 이름 또는 `ht*` 같은 패턴 |
| **TUI** | **클립보드 읽기 허용 (OSC 52):** <!-- en: Allow clipboard read (OSC 52): --> — 기본 꺼짐. 켜면 터미널 안 프로그램이 클립보드를 읽을 수 있습니다 |
| **성능** <!-- en: Performance --> | **선택적 PTY 폴링** <!-- en: Targeted PTY polling --> · **스크롤백 디스크 스왑** <!-- en: Scrollback disk swap --> (스크롤백 줄 수를 넘은 줄을 디스크로 옮김) · **디스크 보관 줄 수** <!-- en: Lines kept on disk --> (기본 10000, -1 은 무제한 — 스크롤백 줄 수와 별도이며 넘으면 오래된 줄부터 버림). 칸 뒤에 단위 **줄** <!-- en: lines --> 이 붙고, -1 이면 단위 대신 **무제한** <!-- en: no limit --> 이 표시됩니다. 범위를 벗어난 값을 쳐 두면 칸 아래에 "-1 또는 0부터 100000000까지의 수를 입력하세요." 가 나옵니다. 탭 맨 위 안내대로 세 설정 모두 저장 후 새로 여는 터미널부터 적용되며, 이미 열린 터미널은 바로 바뀌지 않습니다 |
| **프레임 레이트** <!-- en: Frame rate --> | **출력 프레임 레이트** <!-- en: Output frame rate --> (기본 30 fps) · **입력 프레임 레이트** <!-- en: Input frame rate --> (기본 60 fps) |

**프레임 레이트**의 두 목록에는 15, 30, 60, 120, 144, 240 fps 중 연결된 모니터의 가장 높은 주사율을 반올림한 값 이하의 항목과 **모니터에 맞춤** <!-- en: Match monitor --> 이 표시됩니다. 주사율을 알 수 없는 모니터는 60 Hz로 봅니다. 저장된 값이 이 기준보다 높으면 **{n} fps (모니터 초과)** <!-- en: {n} fps (above monitor) --> 로 표시되고 그 값이 선택된 상태로 남습니다. 실제로 그리는 빈도는 **모니터에 맞춤**을 선택해도 각 윈도우가 있는 모니터의 주사율을 넘지 않습니다.

**링크 클릭 수식키**를 **좌클릭 열기 끄기** <!-- en: Disable left-click opening --> 로 두면 좌클릭으로 링크를 열지 않습니다. 수식키 없이 링크에 마우스를 올려 표시할 수 있고 링크 위 우클릭 메뉴는 계속 사용할 수 있습니다. 팝업이나 배너 위에서는 링크 표시가 차단될 수 있습니다. 마우스 캡처 항목의 의미는 [터미널 다루기](../using/terminal.md).

### 외관

| 섹션 | 항목 |
|------|------|
| **테마** <!-- en: Theme --> | 테마 카드 목록 — [테마](themes.md) |
| **색상** <!-- en: Colors --> | 현재 테마의 색을 항목별로 덮어쓰기 — [테마](themes.md) |
| **일반** | **기본 폰트 설정** <!-- en: Default Font Settings -->: **폰트:** <!-- en: Font family: --> · **커스텀 폰트 파일:** <!-- en: Custom font file: --> · **글자 크기:** <!-- en: Font size: --> (기본 14) · **줄 높이:** <!-- en: Line height: --> · **폰트 DPI 스케일링:** <!-- en: Font DPI scaling: --> (자동 / 고정). 그리고 **합자(Ligatures):** <!-- en: Ligatures: --> · **배경 투명도:** <!-- en: Background opacity: --> |
| **디스플레이** <!-- en: Display --> | **UI 배율** <!-- en: UI Scale --> — 작게 / 보통 / 크게 |
| **바** <!-- en: Bars --> | 바 켜기·끄기, 사이드바 너비와 위젯 배치 |
| **도구 모음** <!-- en: Toolbars --> | 항목 편집과 미리보기 |
| **Tasty** | 버튼·사이드바·탭의 색 — **강조색** <!-- en: Accent --> · **사이드바 배경** <!-- en: Sidebar background --> · **활성 탭 표시** <!-- en: Active tab indicator --> (밑줄 / 채움 / 점) |
| **터미널** | 터미널 서피스의 **포커스 배경** <!-- en: Focused background --> · **비포커스 배경** <!-- en: Unfocused background --> 과 개별 폰트 설정 |
| **탐색기** <!-- en: Explorer --> | 탐색기 전용 개별 폰트 설정 |
| **Markdown** · **HTML** | 플러그인이 추가한 페이지 — 마크다운 개별 폰트 설정과 **원격 콘텐츠 허용** <!-- en: Allow remote content -->, HTML 뷰어의 **기본 확대** <!-- en: Default zoom --> · **색 구성표** <!-- en: Color scheme --> · **원격 콘텐츠 허용** · **스크립트 샌드박스** <!-- en: Sandbox scripts --> |

`custom_font_path`에 지정한 폰트 파일을 읽을 수 있고 터미널에서 쓸 수 있으면 그 파일을 우선 사용합니다. `font_family`가 비어 있거나 다른 폰트 이름이어도 파일이 우선합니다. 파일에 없는 글자는 설정한 폰트, 번들 D2Coding, 운영체제의 대체 폰트 순으로 찾습니다. 파일을 읽을 수 없거나 터미널에서 쓸 수 없는 파일이면 파일을 건너뛰고, 지정한 폰트나 기본 폰트를 사용합니다. 저장한 폰트 파일과 줄 높이는 새 윈도우와 Tasty를 다시 시작한 뒤에도 적용됩니다.

폰트 설정은 **일반** 의 기본값이 터미널 · 마크다운 · 탐색기에 일괄 적용되고, 각 섹션에서 **기본값 사용** <!-- en: Use default --> 을 끄면 그 종류만 다른 값을 씁니다. **폰트 DPI 스케일링** 이 **자동** 이면 모니터가 달라도 글자의 물리 크기가 같고, **고정** 이면 픽셀 크기가 같아 고해상도 모니터에서 글자가 작아집니다.

**폰트** 목록을 열면 맨 위 검색칸에 이름 일부를 입력해 거를 수 있고, 목록을 닫으면 검색어는 지워집니다. **monospace (기본)** <!-- en: monospace (default) --> 항목은 검색어와 관계없이 맨 위에 있어 언제든 기본 폰트로 돌아갈 수 있습니다.

**폰트**나 **커스텀 폰트 파일**의 값을 쓸 수 없으면 해당 입력 아래에 오류가 표시됩니다. 이 컴퓨터에 설치되지 않은 폰트 이름도 오류로 표시됩니다. 입력칸에 포커스가 있거나 폰트 목록이 열려 있을 때, 입력한 값을 확인하는 중에는 오류 문구와 빨간 표시가 숨겨집니다. 쓸 수 없는 값도 **저장**할 수 있으며, 값은 그대로 저장되고 화면은 다른 폰트로 표시됩니다. **저장**을 누른 직후에는 쓸 수 없는 값마다 메인 윈도우에 경고 알림이 하나씩 뜨고, 알림 본문에 해당 값이 표시됩니다. 같은 값을 다시 저장해도 알림이 더 생기지 않으며, 설정 윈도우에서 입력하는 동안에는 알림이 뜨지 않습니다. 메인 윈도우가 여럿이면 포커스된 메인 윈도우에 뜨며, 표시 시간은 **일반** 탭의 **오버레이**에 있는 **토스트 표시 시간** 설정을 따릅니다.

**바**의 **메인 윈도우** <!-- en: Main window --> 그림에서 편집할 가장자리(**왼쪽 사이드바** <!-- en: Left sidebar --> · **상단바** <!-- en: Top bar --> · **오른쪽 사이드바** <!-- en: Right sidebar --> · **하단바** <!-- en: Bottom bar -->)를 고릅니다. 모서리 버튼을 누르면 맞닿은 다른 바가 그 모서리까지 이어집니다. **이 바 사용:** <!-- en: Use this bar: --> 을 꺼도 놓인 위젯은 남습니다. 사이드바의 **너비:** <!-- en: Width: --> 에서는 **좁게** <!-- en: Narrow --> · **보통** <!-- en: Medium --> · **넓게** <!-- en: Wide --> 중 하나를 고릅니다.

**위젯** <!-- en: Widgets --> 목록에서 순서를 바꾸거나 **다른 바로 이동** <!-- en: Move to --> 또는 **제거** <!-- en: Remove --> 를 고릅니다. **위젯 추가** <!-- en: Add widget --> 에는 **로고** <!-- en: Logo --> · **워크스페이스** <!-- en: Workspaces --> · **알림** · **도구 모음 N** <!-- en: Toolbar N --> 이 있습니다. 흐린 메뉴 항목에 포인터를 두면 **사이드바에만 배치 가능** <!-- en: Sidebars only -->, **이 바가 꺼져 있음** <!-- en: This bar is off -->, **이미 배치됨** <!-- en: Already placed --> 중 해당 이유가 표시됩니다. 길이는 **고정** <!-- en: Fixed --> 으로 1~8192를 지정합니다. 사이드바의 워크스페이스에서만 **채우기** <!-- en: Fill --> 도 고를 수 있습니다.

**도구 모음**에서 바에 놓인 도구 모음을 고르면 항목과 미리보기가 보입니다. **항목 추가** <!-- en: Add item --> 로 **도구** <!-- en: Tools --> · **플러그인** · **설정** · **접기** <!-- en: Collapse --> 를 넣고, 목록에서 순서를 바꾸거나 항목을 지웁니다. **접기**는 그 도구 모음이 놓인 바를 접습니다. 도구 모음을 제거하면 항목 목록도 지워지며, 새 도구 모음은 빈 목록으로 시작합니다. 바와 도구 모음 편집을 마치면 **저장**을 눌러 적용하세요.

### 단축키

[단축키](keybindings.md) 에서 다룹니다.

### 핸들러

파일을 열 때 "어떤 파일인지 식별" 하는 규칙과 "무엇으로 열지" 를 정하는 표입니다. 기본값으로도 마크다운 · 이미지 · HTML 은 알아서 열리므로 보통 손댈 일이 없습니다.

- **파일 확장자 매핑** <!-- en: File Extension Mapping --> — 같은 확장자를 여러 디텍터가 가져갈 때 우선순위.
- **파일 디텍터** <!-- en: File Detectors --> — 확장자 · 경로 패턴으로 파일 종류를 식별하는 규칙. 목록은 디텍터를 시도하는 순서대로 보입니다. 사용자 규칙을 추가할 수 있고, 이미 있는 디텍터 id 로 추가하면 그 디텍터에 내 규칙을 더합니다. 삭제는 내가 더한 부분만 지우며 내장 · 플러그인 규칙은 남습니다. 변경은 저장할 때 적용되고 그 전에는 행마다 되돌리기로 취소할 수 있습니다.
- **파일 핸들러** <!-- en: File Handlers --> — 식별된 종류를 어떤 서피스로 열지, 또는 OS 기본 앱으로 넘길지. 목록은 실행 순서입니다. priority 가 낮은 것이 먼저이고, 같으면 사용자 · 플러그인 · 기본 제공 순입니다.
- **훅 핸들러** <!-- en: Hook Handlers --> — 훅 · 웹훅 이벤트가 왔을 때 실행할 셸 명령과 내부 동작 목록. [훅 · 알림 · 웹훅](../agents/hooks-notifications.md).

이 표는 `config.toml` 이 아니라 `~/.tasty/file-handlers.toml` 과 `~/.tasty/hook-handlers.toml` 에 저장됩니다.

### 기타

- **스크립트** <!-- en: Scripts --> — 단축키나 이벤트로 실행할 Lua 스크립트를 등록합니다 ([Lua 스크립트](scripts.md)). 파일 경로(예: `~/.tasty/scripts/my-script.lua`)와 표시 이름을 넣고, 단축키는 **단축키** > **스크립트 실행** 에서 붙입니다. 등록 뒤 파일이 바뀌면 **변경됨** <!-- en: changed --> 표시가 붙고 다음 실행 때 확인을 묻습니다.
- **작업 파이프라인** <!-- en: Task pipeline --> — 워크플로 실행 기록의 크기 상한입니다. **기록 한 건 상한** <!-- en: Note size limit --> 을 넘는 기록은 잘리고, **회차 report 상한** <!-- en: Attempt report limit --> 을 넘는 기록은 저장하지 않고 개수만 셉니다. 앞의 값은 항상 뒤의 값보다 작아야 합니다 ([실행 기록](../agents/tasks.md#실행-기록-남기고-보기)).
- **자식 그래프** <!-- en: Child graph --> — 새 자식 그래프에서 전체 트리를 보려면 `[child_graph]`의 `show_full_tree`를 켜세요. 기본값은 꺼짐입니다. 열린 그래프에서 체크박스를 바꾸면 그 그래프에만 적용됩니다.
- **이상 탐지** <!-- en: Anomaly detection --> — 메모리 증가·반복 호출·호출 폭주의 알림 표시와 기준값을 바꿉니다. 정상 작업에서도 걸릴 수 있는 후보 신호입니다. 반복 호출은 응답 지연이 아니라 같은 호출의 반복 횟수를 셉니다. 알림을 꺼도 탐지와 기록은 계속되며 숫자는 편집할 수 있습니다. 저장한 값은 다음 판정부터 적용됩니다. 범위 밖 숫자는 Enter 또는 다른 칸으로 이동할 때 보정되고, 취소하면 편집 내용을 버립니다.

#### 리소스 한도

**기타** 탭의 **리소스 한도** <!-- en: Resource budget --> 페이지에서 장비 예산과 세션당 사용량을 설정합니다.

- **이 컴퓨터의 리소스 한도** <!-- en: Machine budget -->에서 CPU와 **메모리** <!-- en: Memory --> 한도를 각각 정합니다. CPU는 코어 수(`2`, `0.5`)나 밀리코어(`1500m`), 메모리는 `Ki`·`Mi`·`Gi`·`Ti`를 붙인 정수나 바이트 수로 입력하세요. 빈 칸은 제한이 없다는 뜻입니다. 저장할 때 예산은 밀리코어와 MiB 단위로 내림합니다. 0으로 저장되는 예산에는 해당 자원을 요청하는 작업이 시작할 수 없다는 경고가 붙습니다.
- **세션당 리소스** <!-- en: Per-session amounts -->에서 **Claude 세션** <!-- en: Claude session -->과 **Codex 세션** <!-- en: Codex session -->의 세션 하나당 사용량을 정합니다. 단위는 장비 예산과 같고 빈 칸은 0입니다. 사용량은 밀리코어와 MiB 단위로 올림하며, 저장한 값은 이후 여는 세션부터 적용됩니다.
- **이 컴퓨터:** <!-- en: This machine: -->에는 논리 코어 수와 전체 메모리가 표시됩니다. **측정값 평균:** <!-- en: Measured average: -->에는 설정 윈도우를 열 때 실행 중인 같은 종류의 세션을 재어 구한 평균이 나옵니다. 세션과 그 자식 프로세스의 메모리 사용량, 세션이 시작된 뒤의 평균 CPU 사용량을 보여 줍니다. 잰 값은 참고용입니다. 측정한 세션이 없으면 **아직 측정값 없음** <!-- en: No measurements yet -->이 표시됩니다.
- 같은 장비에서 실행 중인 같은 사용자의 다른 Tasty 인스턴스에 리소스 한도가 설정되어 있으면 경고가 표시됩니다. 인스턴스마다 예산을 따로 계산하므로 합계가 장비의 실제 자원보다 클 수 있습니다.

작업별 요구량과 CLI 예약은 [장비 예산으로 동시 실행 조절하기](../agents/tasks.md#장비-예산으로-동시-실행-조절하기)를 참고하세요.

### 플러그인

설치한 [플러그인](../plugins/index.md)이 제공하는 설정 페이지가 모입니다. 예를 들어 **Claude Code**와 **Codex**를 설치하면 각 플러그인의 설정 페이지가 표시됩니다.

## 언어 추가하기 (언어팩)

Tasty 에 들어 있는 언어는 English · 한국어 · 日本語 셋입니다. 그 밖의 언어는 **언어팩**을
직접 두면 언어 목록에 함께 나타납니다.

### 언어팩 만들기

`~/.tasty/lang/` 아래에 **언어 코드 이름의 폴더**를 만들고 그 안에 `pack.toml` 을 둡니다.
예를 들어 프랑스어라면 `~/.tasty/lang/fr/pack.toml` 입니다.

```toml
[meta]
name = "Français"          # 언어 목록에 보일 이름 (생략하면 폴더 이름)

[font]                     # 필수 — 아래 넷 중 하나만
builtin = true             # Tasty 기본 글꼴로 충분한 문자만
# file = "fonts/x.ttf"     # 팩 폴더 안에 함께 둔 글꼴 파일
# family = "Noto Sans"     # 컴퓨터에 설치된 글꼴 이름
# candidates = ["fonts/x.ttf", "Noto Sans"]   # 위에서부터 차례로 시도

[button]                   # 여기서부터는 번역할 문구
ok = "OK"
cancel = "Annuler"
```

- **`[font]` 은 생략할 수 없습니다.** 문구만 있고 글꼴 지정이 없으면 화면에 글자가 □ 로
  깨질 수 있어서, 팩을 만든 사람이 어느 글꼴로 볼지 밝히도록 했습니다.
- **선언한 글꼴은 UI 전체에 적용됩니다.** `file` · `family` · `candidates` 로 밝힌
  글꼴이 기본 글꼴 뒤에 더해져, 설정·팝업은 물론 플러그인 화면(클립보드 뷰어 ·
  마크다운 등)까지 그 언어의 글자가 함께 나옵니다. `builtin = true` 는 "기본 글꼴로 충분하니
  더하지 않는다" 는 뜻입니다.
- **전부 번역하지 않아도 됩니다.** 적지 않은 문구는 영어로 나옵니다. 값을 빈 문자열
  (`""`)로 두는 것도 "번역하지 않음" 으로 보고 영어로 나옵니다 — 화면에 빈 칸이
  생기지 않습니다.
- 문구의 이름(`[button] ok` 같은 것)은 Tasty 에 들어 있는 언어 파일과 같은 짜임새입니다.
  기존 언어 파일을 복사해서 시작하는 편이 빠릅니다.
- `{}` 가 들어 있는 문구는 실행할 때 값이 채워지는 자리입니다. **개수를 그대로 두어야
  합니다** — 지우면 그 값이 사라지고, 더 넣으면 `{}` 가 화면에 그대로 보입니다.

### 터미널 명령의 도움말도 번역됩니다

`tasty --help` 처럼 터미널에서 보는 도움말도 고른 언어로 나옵니다. 언어팩에서는
`[cli.help]` 아래의 문구가 그 자리입니다.

```toml
[cli.help._root]
about = "Émulateur de terminal accéléré par GPU"

[cli.help._root.new]
about = "Créer une ressource"
```

- 여기서도 **전부 번역하지 않아도 됩니다.** 적지 않은 명령은 영어 설명이 그대로 나오고,
  번역한 것과 섞여 보입니다.
- 도움말의 사용법·명령·옵션 제목, 기본값 안내와 인자 오류도 고른 언어로 표시됩니다.
  `tasty help help`와 플러그인의 `help help`도 같은 언어를 사용합니다. 인자 설명이
  없는 플러그인에서도 기본값 안내는 표시됩니다.
  명령 이름·옵션·허용 값은 그대로 사용합니다. 하위 파서가 제공한 상세 오류와 서버의
  오류 원문은 영어로 남을 수 있습니다.
- 플러그인 명령의 설명과 인자 도움말도 아래의 플러그인 번역 파일에서 바꿀 수 있습니다.
  예를 들어 한국어 Codex 도움말 제목은 `~/.tasty/lang/plugins/com.tasty.codex/ko.toml`에
  `[codex.cli]`와 `desc = "나의 Codex 명령"`을 넣어 바꿉니다. 번역 키가 없는 이전
  플러그인은 기존 설명을 유지합니다.

### 고르기

설정 윈도우 › **일반** › **언어:** <!-- en: Language: --> 목록에 팩이 함께 나옵니다. 고르고 **저장** 한 다음 Tasty 를
다시 시작하면 적용됩니다.

### 플러그인 문구 바꾸기

플러그인 설치 폴더를 고치지 않고도 문구를 덮어쓸 수 있습니다. 한국어라면
`~/.tasty/lang/plugins/com.tasty.clipboard-viewer/ko.toml`에 다음처럼 적으세요.

```toml
[clipboard_viewer.command]
open_viewer = "내 클립보드 열기"

[clipboard_viewer.popup]
title = "내 클립보드"
```

플러그인의 도구 항목과 내부 화면이 같은 파일을 읽습니다. 폴더 이름은 플러그인 ID이며,
다른 플러그인을 바꾸려면 그 플러그인의 ID와 번역 항목 이름을 사용하세요. 새 언어팩
`fr`에서는 `~/.tasty/lang/fr/plugins/com.tasty.clipboard-viewer.toml`에 둡니다.
먼저 `fr/pack.toml`을 만들고 그 언어를 선택해야 합니다.

설치본 영어 → 설치본 선택 언어 → 사용자 파일 순서로 덮습니다. 빈 값이나 빠진 항목은
앞 단계의 문구를 유지합니다. 파일이 잘못된 TOML이거나 2 MiB를 넘으면 무시하고 경고를
남깁니다. 수정 후 Tasty를 다시 시작하세요. 이 파일은 플러그인을 업그레이드해도
보존됩니다. 같은 플러그인 항목을 본체의 `ko.toml`이나 `pack.toml`에도 중복해서 넣지 마세요.

`TASTY_HOME`을 상대경로로 지정해 실행해도 플러그인은 Tasty를 실행한 디렉터리 기준의 사용자 번역을 읽습니다.
기본 번들 플러그인도 이 홈에서 기동하며, 사용자 번역에 없는 문구는 설치본 번역으로 표시됩니다.

### 이미 들어 있는 언어의 문구만 바꾸고 싶다면

폴더가 아니라 **파일 하나**를 둡니다 — `~/.tasty/lang/ko.toml` 처럼. 적은 문구만 기본값을
덮어쓰며 `[font]` 도 필요 없습니다. 이 방식은 English · 한국어 · 日本語 세 언어에만 씁니다.
새 언어를 이 방식으로 두면 목록에 나타나지 않습니다.

값을 빈 문자열(`""`)로 두면 언어팩과 마찬가지로 "바꾸지 않음" 으로 봅니다 — 원래 들어
있던 그 언어의 문구가 그대로 나오고, 화면에 빈 칸이 생기지 않습니다.

### 잘 안 될 때

- **목록에 안 보입니다** — 폴더 이름이 언어 코드인지, 그 안의 파일 이름이 정확히
  `pack.toml` 인지, `[font]` 이 있는지 확인합니다. 설정 윈도우를 닫았다가 다시 엽니다
  (목록은 윈도우를 열 때 한 번 읽습니다). `pack.toml` 은 **2 MiB 를 넘을 수 없습니다** — 내장
  언어 파일이 400 KiB 도 안 되므로 정상적인 번역은 여기 걸리지 않습니다.
- **영어로 뜨고 경고가 나옵니다** — 고른 언어의 팩을 찾지 못했거나 파일이 잘못됐다는
  뜻입니다. 경고에 어느 경로를 찾았는지 나옵니다. **설정은 그대로 남으므로**, 팩을 고쳐
  두고 다시 시작하면 그 언어로 돌아옵니다.
- **글자가 □ 로 나오고 글꼴 경고가 뜹니다** — 팩과 문구는 실렸지만 `[font]` 이
  가리키는 글꼴을 찾지 못했거나 열 수 없다는 뜻입니다. 문구는 그대로 나오고 글꼴만
  안 붙습니다. `file` 경로(팩 폴더 기준)나 `family` 이름을 확인하고 다시 시작합니다.
- 자세한 사유는 `~/.tasty/debug.log` 에 한 줄로 남습니다.

## 설정 파일 `~/.tasty/config.toml`

일반 설정은 이 파일에 저장됩니다. 핸들러 표와 테마 파일 등은 위에서 설명한 별도 경로를 사용합니다. 없는 키는 기본값으로 읽히므로 필요한 것만 적어도 됩니다.

`[agent]`에서 `budget_cpu_millicores`는 CPU 예산(밀리코어), `budget_memory_mib`는 메모리 예산(MiB)입니다. 정수로 적으며, 키를 생략하면 해당 자원의 제한이 없습니다. 세션 하나의 사용량은 `[agent.budget_sessions.claude]`나 `[agent.budget_sessions.codex]`의 `cpu_millicores`와 `memory_mib`에 적습니다. 지정하지 않은 사용량은 0으로 계산합니다. 파일에서 바꾼 값은 Tasty를 다시 시작할 때 적용됩니다.

여러 컴퓨터에서 작업을 나눠 실행할 때는 `[network]`에서 이 컴퓨터의 역할(`role`)과 라벨(`labels`)을 정합니다.

- `master`는 작업에 필요한 라벨을 보고 실행할 컴퓨터를 고릅니다.
- `hub`는 연결된 하위 컴퓨터에도 네트워크 구성 요청을 보냅니다.
- `leaf`(기본값)는 받은 요청에만 답합니다.

CLI에서 역할을 바꾸려면 `tasty tool network role master`처럼 역할을 지정하세요. `tasty tool network labels set` 뒤에 라벨을 나열하면 기존 목록을 교체합니다. 라벨을 하나도 적지 않으면 목록을 비웁니다.

**출력 프레임 레이트** <!-- en: Output frame rate --> 에 해당하는 `[performance]`의 `output_redraw_fps`는 터미널 출력이 일으키는 화면 다시 그리기의 초당 상한이며 기본값은 30입니다. **입력 프레임 레이트** <!-- en: Input frame rate --> 에 해당하는 `input_redraw_fps`는 키·마우스 등 사용자 입력이 일으키는 다시 그리기의 초당 상한이며 기본값은 60입니다. 입력 직후 같은 터미널에 돌아온 에코 출력도 입력 쪽 상한을 따릅니다. 쉬던 화면의 첫 입력은 기다리지 않고 바로 그립니다.

두 키에 쓸 수 있는 값은 `15`, `30`, `60`, `120`, `144`, `240`, `-1`입니다. `-1`은 **모니터에 맞춤** <!-- en: Match monitor --> 에 해당하며 별도의 초당 상한을 두지 않습니다. 저장한 값이 윈도우가 있는 모니터의 주사율보다 높아도 값은 그대로 유지되며, 실제로 그리는 빈도는 그 모니터의 주사율까지만 올라갑니다. 이 목록에 없는 값은 파일을 읽을 때 각 키의 기본값으로 바뀝니다.

설정 윈도우의 **터미널** 탭에서 **프레임 레이트**를 바꿀 수 있습니다. `config.toml`을 직접 고쳤다면 Tasty를 다시 시작해야 적용됩니다.

`[remote_attach]`의 `heartbeat_timeout_secs`는 원격 attach 연결에서 상대의 응답 없이 기다리는 시간입니다. 단위는 초이며 기본값은 30, 범위는 10~600입니다. 파일의 두 값 중 하나라도 범위 밖이면 `[remote_attach]` 전체를 기본값(`heartbeat_timeout_secs = 30`, `reconnect_timeout_secs = 300`)으로 되돌려 설정 파일에 다시 저장하고, 경고는 로그에만 남깁니다. 설정 파일을 직접 편집한 내용은 Tasty를 다음에 시작할 때 읽습니다. 재시작 없이 새 연결에 적용하려면 설정 윈도우에서 바꾸고 저장하세요.

`[remote_attach]`의 `reconnect_timeout_secs`는 저장된 원격 행의 자동 재연결 시도 시간입니다. 단위는 초이며 기본값은 300, 범위는 0~3600입니다. 0이면 자동 재연결을 끄고, 직접 끊은 연결에는 이 재시도를 적용하지 않습니다. 파일의 두 값 중 하나라도 범위 밖이면 `[remote_attach]` 전체를 기본값(`heartbeat_timeout_secs = 30`, `reconnect_timeout_secs = 300`)으로 되돌려 설정 파일에 다시 저장하고, 경고는 로그에만 남깁니다.

`[bars]`에는 메인 윈도우의 바 배치가 저장됩니다. `next_toolbar`는 새 도구 모음에 줄 번호이며 기본값은 `2`입니다. 파일에서 바꾼 배치는 다음에 Tasty를 시작할 때 적용됩니다.

| 설정 표 | 값과 배치 순서 |
|------|------|
| `[bars.left]` · `[bars.right]` | `on`으로 사이드바를 켜거나 끕니다. `width`는 `"narrow"`(176px), `"medium"`(212px), `"wide"`(256px) 중 하나이며 UI 배율과 무관합니다. `widgets`는 위에서부터 나열합니다. |
| `[bars.top]` · `[bars.bottom]` | `on`으로 상단바·하단바를 켜거나 끕니다. `widgets`는 왼쪽부터 나열합니다. `width` 키나 별도의 두께 설정은 없습니다. |
| `[bars.corners]` | `top_left`, `top_right`, `bottom_left`, `bottom_right`에 그 모서리에서 만나는 두 변 중 하나를 적습니다. 예를 들어 `top_left`에는 `"top"` 또는 `"left"`를 씁니다. 지정한 바는 윈도우 끝까지 이어지고 맞닿은 바는 그 앞에서 끝납니다. 지정한 바가 꺼져 있으면 맞닿은 바가 모서리까지 이어집니다. |
| `[bars.toolbars]` | 키는 따옴표로 감싼 도구 모음 번호이고, 값은 항목 ID를 표시 순서대로 적은 배열입니다. **도구**는 `"tools"`, **플러그인**은 `"plugins"`, **설정**은 `"settings"`, **접기**는 `"collapse"`입니다. |

`widgets`의 각 항목에는 종류(`kind`)와 길이(`length`)를 적습니다. 종류는 `"logo"`, `"workspaces"`, `"notifications"`, `"toolbar"`이며, 도구 모음에는 번호(`n`)도 적습니다. 도구 모음은 `[bars.toolbars]`에서 같은 번호의 항목 목록을 표시합니다. 길이는 UI 배율 1(보통) 기준 픽셀 수로 1~8192의 정수를 씁니다. `"fill"`은 사이드바의 워크스페이스에만 쓸 수 있습니다. 상단바·하단바에 적은 워크스페이스는 버립니다.

로고·워크스페이스·알림은 네 바를 통틀어 한 번씩, 도구 모음은 번호마다 한 번씩 놓을 수 있습니다. 겹치면 꺼진 바까지 포함해 왼쪽, 위, 오른쪽, 아래 순서로 처음 나온 것만 남습니다. 예를 들어 로고를 상단바로 옮기려면 왼쪽 사이드바의 `widgets`에서 로고를 빼세요.

Tasty는 파일을 읽을 때 다음 값을 보정해 다시 저장합니다.

- `length`가 없거나 1 미만이거나 쓸 수 없는 문자열이면 종류별 시작 길이를 씁니다. 사이드바에서는 로고 40, 워크스페이스 `"fill"`, 알림 60, 도구 모음 92입니다. 상단바·하단바에서는 로고 100, 알림 232, 도구 모음 272입니다. 8192를 넘는 길이는 8192로 줄입니다.
- 모르는 `kind`의 위젯은 버립니다. 모르는 `width`는 `"medium"`으로, 모르는 모서리 값은 아래 예시의 기본값으로 되돌립니다.
- 도구 모음의 `n`이 없거나 번호가 잘못됐으면 `next_toolbar`부터 새 번호를 주고 빈 항목 목록을 만듭니다. 어느 바에도 놓이지 않은 번호의 목록은 `[bars.toolbars]`에서 지웁니다.

`length = true`나 `n = "1"`처럼 값의 타입이 틀리면 설정 파일 읽기 오류가 납니다. 예전 키인 `[bars]`의 `sidebar`와 `[appearance]`의 `sidebar_width`는 더 이상 쓰지 않으며 다음 저장 때 파일에서 빠집니다.

설정 파일에 적은 글꼴 값(`[appearance.default_font]`의 `font_family` 등)을 쓸 수 없으면 Tasty를 시작한 뒤 메인 윈도우에 값마다 경고 알림이 하나씩 뜹니다. 알림 본문에는 해당 값이 표시되며, 화면은 다른 폰트로 표시됩니다. 알림이 뜨는 윈도우와 표시 시간은 위 외관 설명을 따릅니다. 에이전트가 명령으로 적용한 글꼴 값은 쓸 수 없어도 경고 알림 없이 로그에만 남깁니다.

```toml
[general]
language = "ko"                  # "en" | "ko" | "ja"
close_behavior = "ask"           # "ask" | "minimize" | "quit"
wheel_line_scroll = 50.0         # 휠 한 칸이 스크롤하는 거리(pt), 10~200
restore_layout = true
restore_surface_content = true
scrollback_lines = 10000
inherit_cwd = true
confirm_close_running = true
link_click_modifier = "ctrl"     # "ctrl" | "alt" | "none"
click_to_move_cursor = true      # 셸 입력 줄을 클릭하면 커서를 그 위치로 옮김
allow_clipboard_read = false
bell_notification = true
workspace_categories_enabled = false
explorer_refresh_file_details = false  # 탐색기가 열린 폴더 파일의 크기·수정 시각 변경도 자동 반영
explorer_props_time_format = "minutes"  # "minutes" | "seconds" | "seconds_offset" — 속성 창의 시각 형식
mouse_capture_blacklist = ["htop"]
shell = ""                       # 비우면 자동 감지
startup_command = ""

[appearance]
theme = "mocha"                  # ~/.tasty/themes/<id>.toml
ui_scale = "medium"              # "small" | "medium" | "large" — 바 안의 글자·아이콘·간격과 상단바·하단바 높이에 적용
                                 # 사이드바 너비는 [bars.left]·[bars.right]의 width로 지정
ligatures = true
background_opacity = 1.0
active_tab_indicator = "underline"   # "underline" | "fill" | "dot"

[appearance.default_font]
font_family = ""
font_size = 14.0
line_height = 1.0
font_scale_mode = "auto"         # "auto" | "fixed"

[appearance.terminal_font]       # 비워 두면 default_font 를 따름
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
output_redraw_fps = 30          # 터미널 출력의 초당 다시 그리기 상한 (-1은 모니터에 맞춤)
input_redraw_fps = 60           # 사용자 입력의 초당 다시 그리기 상한 (-1은 모니터에 맞춤)
targeted_pty_polling = true
scrollback_disk_swap = false
scrollback_disk_lines = 10000     # 디스크에 남길 줄 수, -1 이면 무제한

[remote_transfer]
dir = ""                         # 비우면 ~/.tasty/transfers/
max_mb = 500

[remote_attach]
reconnect_timeout_secs = 300     # 재연결 시도 시간(초), 0~3600, 0이면 자동 재연결 끔
heartbeat_timeout_secs = 30      # 상대 응답 없이 기다리다 끊는 시간(초), 10~600, 새 연결부터 적용

[network]
role = "leaf"                    # "master" | "hub" | "leaf" — 이 컴퓨터의 역할
labels = []                      # 라벨 하나당 영문 소문자, 숫자, _, -, .만 사용해 1~64자

[webhook]
allow_external = false           # true 면 다른 컴퓨터의 웹훅 호출도 받음(다음 시작부터)

[task_pipeline]
report_append_bytes = 1024       # 기록 한 건 상한, 64~65536
report_block_bytes = 16384       # 회차 report 상한, 128~131072, 기록 한 건 상한보다 커야 함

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
new_tab = ["alt+t"]              # 나머지는 keybindings.md
```

이상 탐지 기준은 이 파일에서 바꿉니다. 알림을 꺼도 탐지 기록은 남습니다. SlowLoop는 응답 시간을 재지 않고 정상 폴링에도 걸리므로 기본으로 기록만 남깁니다. RSS 증가 신호는 마지막 샘플이 최소 크기에 도달해야 합니다. 이어지는 RSS 증가 추세와 SlowLoop 반복 호출은 한 번만 기록하고, 알림을 다시 켜도 이전 기록을 소급해서 알리지 않습니다. 실행 중 기준을 바꾸어도 관측 상태를 유지합니다. 조회 기간이나 샘플 수를 줄이면 다음 확인에서 이력을 자르고, 늘려도 이미 버린 이력은 돌아오지 않습니다. 파일의 범위 밖 값은 이 절 전체를 기본값으로 되돌리고, 실행 중 잘못된 변경은 거절합니다.

- `[terminal_input]`에는 앱별 Shift+Enter 동작이 저장됩니다. **터미널 → 입력**에서 설정하세요. 예를 들어 `[[terminal_input.rules]]`에 `app = "claude"`, `shift_enter_newline = true`를 지정하면 Claude Code에 줄바꿈 문자를 보냅니다. `initialized_defaults`는 플러그인 기본값 적용 기록이므로 직접 수정하지 않아도 됩니다.
- `[appearance]` 아래에는 이 밖에도 테마 색 전체(`theme_base`)와 색상 탭에서 덮어쓴 값(`theme_overrides`)이 저장됩니다. 손으로 고치기보다 설정 윈도우를 쓰는 편이 안전합니다.
- `[plugin_settings."com.tasty.html"]` 처럼 플러그인 설정 페이지의 값은 플러그인 id 를 키로 한 절에 들어갑니다.
- Tasty는 실행 중에 이 파일을 감시하지 않습니다. 손으로 고친 값은 다음 시작 때 읽습니다. 실행 중 외부 변경이 감지되면 저장을 거절하고 파일을 보존합니다. 파일을 직접 편집할 때는 Tasty를 종료한 뒤 하세요.

원격 전송 항목만은 CLI 로도 읽고 쓸 수 있습니다.

```sh
tasty settings get-remote-transfer
tasty settings set-remote-transfer --dir ~/incoming --max-mb 1000
```

설정을 바꾸는 명령(`set-remote-transfer`, `set-input-rule`, `tasty webhook allow-external` 등)은 설정을 적용하고 `config.toml` 에 저장한 뒤에 결과를 출력합니다. 저장하지 못했으면 성공 대신 오류로 끝납니다. 이 경우 값은 이번 실행에만 적용됩니다.

## `~/.tasty` 폴더에 있는 것

`~/.tasty/config.toml`은 설정 파일입니다. 배치 저장소와 플러그인 자료는 별도로 관리합니다. 배치 복원 문제를 해결하기 위해 저장소 파일을 직접 편집하거나 지우지 마세요.

`TASTY_HOME`을 지정하면 아래 파일도 그 폴더에 있습니다. 로그의 보관 시점과 신고 방법은 [크래시·멈춤 리포트와 로그](../help/error-reports.md)를 참고하세요.

| 경로 | 내용 |
|------|------|
| `config.toml` | 위 설정 |
| `themes/` | 테마 파일 — [테마](themes.md) |
| `lang/` | 언어팩과 언어 덮어쓰기 파일 — [언어 추가하기](#언어-추가하기-언어팩) |
| `plugins/` · `plugins-logs/` · `plugin-approvals/` | 설치된 플러그인, 로그와 설치 승인 기록 — [플러그인](../plugins/index.md) |
| `file-handlers.toml` · `hook-handlers.toml` | 핸들러 탭의 사용자 항목 |
| `remote-profiles.toml` | 원격 연결 프로필 — [원격 작업 이어가기](../remote/attach.md) |
| `scripts/` | Lua 스크립트를 두는 관례 위치 — [Lua 스크립트](scripts.md) |
| `transfers/` | 원격에서 받은 파일 기본 저장 폴더 |
| `tasty.port` · `debug.log` | 실행 중 인스턴스의 포트, 경고 이상 로그 — [문제 해결](../help/troubleshooting.md) |
| `crash-reports/` | 크래시·멈춤 리포트 |
| `hook-failures.log` · `hook-failures.log.1` | 훅 실패 기록 |

<a id="다음-읽을-것"></a>

## 함께 살펴보기

- [단축키](keybindings.md) — 기본 표 · 프리셋 · 녹화.
- [테마](themes.md) — 테마 전환 · 색 덮어쓰기 · 직접 만들기.
- [플러그인](../plugins/index.md) — 플러그인 설정 페이지와 관리 윈도우.
