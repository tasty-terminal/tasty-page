# Tasty 홈페이지

[Tasty](https://github.com/tasty-terminal/tasty)의 랜딩 페이지와 사용자 가이드 소스 레포다. 공개 레포다.

## 역할

- Tasty를 내려받아 쓰는 사람을 위한 정보를 제공한다. 소스 경로, IPC 메서드 이름처럼 개발자용 내용은 넣지 않는다.
- 공개 사이트는 사용자가 받을 수 있는 버전을 설명한다.

사이트 구조와 빌드·집필 규칙은 [사이트 개발 문서](docs/dev/site.md)에 있다.

## 게시용 페이지와 최신 페이지

이 레포는 페이지를 두 벌 관리한다.

- 게시용 페이지: 릴리스된 Tasty 버전을 설명하는 페이지 소스다. 공개 사이트에 배포하는 것은 이 페이지뿐이다.
- 최신 페이지: 개발 중에 바뀐 사실을 바로 반영해 두는 페이지 소스다. 로컬에서만 확인하고 배포하지 않는다.
- 기능 설명이나 버전이 바뀌는 변경은 최신 페이지에 쓰고, Tasty를 릴리스할 때 게시용 페이지로 옮겨 배포한다.
- 그렇지 않은 변경(문구, 메타데이터 등)도 최신 페이지에 쓰고 다음 승격 때 함께 배포한다. 게시용 페이지에만 따로 넣는 길은 없다.
- 게시용 페이지에는 그 릴리스와 같은 버전 태그를 붙인다. 태그 이름은 Tasty 레포의 릴리스 태그와 같게 쓴다.

### 브랜치

Tasty와 같은 `develop`·`release`·`main` 세 브랜치를 쓴다.

- `develop`: 최신 페이지다. 기획서, 문구, 갤러리 디자인 작업을 포함해 모든 커밋은 `develop`에 먼저 들어간다. 작업 브랜치는 `develop`에서 갈라 `develop` 위로 rebase해 fast-forward로 합친다. push하면 Pages 워크플로가 배포 태그 판정 시험과 사이트 빌드, 링크·sitemap·번역 검사를 하고 배포하지 않는다.
- `release`: 릴리스 후보다. Tasty를 릴리스할 때 `develop`의 한 시점을 골라 fast-forward로 옮긴다. 여기에 직접 커밋하지 않는다. 릴리스 문제는 `develop`에 고쳐 넣고 `release`를 다시 fast-forward한다. push하면 Pages 워크플로가 배포 태그 판정 시험과 사이트 빌드, 링크·sitemap·번역 검사를 하고 배포하지 않는다.
- `main`: 게시용 페이지다. `release`의 커밋으로 fast-forward로만 옮기고 직접 커밋하지 않는다. 배포는 `main`에 push하거나 `main`에서 Pages 워크플로를 수동으로 실행할 때만 한다.
- 승격: Tasty 릴리스를 먼저 게시하고 최신 릴리스(Latest)로 표시되는지 확인한다. `release`를 `develop`의 고른 커밋으로 fast-forward해 push한 뒤, `release`에서 `checks`와 `design` 워크플로를 수동으로 실행해 통과시킨다. 그다음 `main`을 그 커밋으로 fast-forward하고, 그 커밋에 Tasty 릴리스와 같은 태그를 붙여 `git push --atomic origin main <tag>`로 함께 push한다. 이 단계에 pull request를 쓰지 않는다. 태그를 push하면 두 워크플로가 다시 돌고, `checks`는 같은 이름의 Tasty 태그와 대조한다. 이 검사는 배포와 동시에 돌아 배포를 막지 않으므로, 태그를 붙이기 전에 `release`에서 통과를 확인한다.
  `main`의 Pages 워크플로는 배포 전에 HEAD의 `v*` 태그 중 하나가 공개된 Tasty 최신 릴리스의 태그와 일치하는지 확인한다. 일치하는 태그가 없으면 배포하지 않는다. Tasty 릴리스 게시가 늦어 실패했다면 해당 릴리스가 Latest로 표시된 뒤 `main`에서 Pages 워크플로를 수동으로 다시 실행한다.
- 검사: 개발 중의 빌드와 검사는 debug 프로필로 한다(2026-12-27 결정). `checks`(가이드와 Tasty 소스 대조)와 `design`(디자인 정본 검사) CI는 버전 태그(`v*`) push와 수동 실행에서만 돌고, `checks`는 매일 한 번 더 돈다. 브랜치 push와 pull request에서는 둘 다 돌지 않으므로, 개발 중에 이 내용을 확인하는 것은 로컬 검사(pre-commit의 `tasty.localCheck`와 "디자인 작업 규칙"의 명령)뿐이다.
- 공개된 Tasty 버전의 기능 설명이나 버전이 바뀌지 않는 변경도 `develop`에 넣는다. 이런 변경만 먼저 배포할 수는 없다. `main`은 `develop`의 커밋으로만 옮기므로, 배포하려면 그 커밋까지의 `develop`을 승격한다.
- merge 커밋은 만들지 않는다. `develop`·`release`·`main`은 fast-forward로만 옮기고 역병합 단계는 없다(2026-12-15 결정). 그 전의 승격이 만든 merge 커밋은 이력에 남아 있다.

## 갤러리

이 레포의 갤러리는 Tasty UI 디자인의 정본이다. 다른 곳에 디자인 사본을 두지 않는다. 디자인 변경은 레포를 넘어 아래 순서로 진행한다.

1. 이 레포의 갤러리에 디자인을 먼저 반영한다. 디자인은 구현하는 세션이 정하지 않고, 디자인을 맡은 별도의 Claude 세션이 이 레포의 갤러리 소스를 고쳐 정한다.
2. Tasty 레포의 갤러리(`crates/tasty-gallery`)에 같은 형상을 구현한다.
3. Tasty 본체 소스에 적용한다. 갤러리와 본체는 같은 컴포넌트 소스를 쓰므로, 모양만 바꾸는 변경은 2단계에서 본체에도 반영된다.

갤러리도 두 벌 규칙을 따른다. 디자인은 최신 페이지(`develop`)의 갤러리에 반영하고, 게시용 갤러리는 릴리스할 때 함께 옮긴다.

### 디자인 작업 규칙

디자인 정본은 `vendor/`다. 구성과 기본 원칙은 [vendor/README.md](vendor/README.md), 대비와 바탕·잉크 규칙은 [vendor/RULES.md](vendor/RULES.md)에 있다. 디자인 변경 기록은 커밋 이력이 맡으므로 커밋 본문에 바꾼 것, 근거, 구현 쪽이 알아야 할 것을 적는다.

- 토큰은 3계층이다(primitive → semantic → component, 모두 `--tasty-*`). UI에 literal이나 primitive를 직접 쓰지 않는다. 토큰은 추가만 하고 이름을 바꾸거나 지우지 않는다. 예외는 요청이 토큰 리팩토링(이름 체계 정리, 토큰 합치기)으로 정한 작업이다. 이때는 (1) 레포 안의 모든 사용처(토큰 CSS, `tasty.tokens.json`, `ground-ink-rules.json`, 갤러리, ui_kits, 검사 스크립트, 문서)를 같은 커밋에서 옮기고, (2) 옛 이름의 별칭을 남기지 않으며, (3) 커밋 본문에 옛 이름 → 새 이름 대응표를 적고, (4) tasty의 vendor 사본은 구현 쪽이 그 커밋을 받아 갱신한다.
- 토큰 CSS를 바꾸면 같은 커밋에서 `vendor/tokens/tasty.tokens.json`을 `scripts/design-tokens/gen_tokens_json.py`로 다시 만들고 `scripts/design-tokens/verify_tokens_json.py`로 대조한다. 값을 손으로 옮겨 적지 않는다.
- Catppuccin Mocha(기본)와 Latte, 4px 그리드, 1px 보더, 4px radius, 14px UI 폰트 상한, 터미널 콘텐츠 0ms를 지킨다. 페이지 안의 표면에는 shadow를 쓰지 않는다. 떠 있는 표면만 `--tasty-shadow-popover`, `--tasty-shadow-modal` 중 하나를 쓴다.
- 이모지는 쓰지 않는다. 아이콘은 `vendor/icons/<name>.svg`와 `Icon` 컴포넌트로만 쓴다.
- 문구는 번역 키마다 en, ko, ja, zh-Hans를 모두 정한다. 영어는 sentence case로 쓴다. 앱 문구의 번역 값은 모든 언어(새 언어를 일괄 번역할 때 포함)를 디자이너가 Codex로 쓴다. zh-Hans 용어는 `vendor/i18n/zh-Hans/glossary.json`을 따른다.
- 대비는 텍스트 4.5:1, 테두리·포커스·아이콘 3:1을 Mocha와 Latte 양쪽에서 지킨다.
- 창·모달·팝업·공용 위젯을 만들거나 바꾸면 같은 커밋에서 `vendor/gallery/`의 표본도 고친다. 표본에서 토큰이나 컴포넌트 시각을 다시 정의하지 않는다.
- 갤러리 파일은 ES 모듈이다. `gallery/<페이지>/index.jsx`와 그 페이지 폴더, 공용 `gallery/parts/`에 두고 `import`로 연결한다. 형식은 [vendor/gallery/README.md](vendor/gallery/README.md)를 따른다.
- 계약 행을 더하면 페이지의 `states.jsx`에 계약 이름을, 부품 위치가 필요하면 `parts/part-map.js`에 넣는다.
- 숨은 상태는 클릭하지 않아도 보이도록 프레임으로 둔다. `data-audit-exempt`와 `data-ink-grade`는 `vendor/RULES.md` 14절대로 표시한다.
- 디자인을 바꾼 뒤 `npm run build`, `npm run check-contrast`, `npm run check-icons`, `npm run check-tokens-copy`, `npm run check-size-primitives`를 통과시킨다.
- 갤러리·키트·컴포넌트 소스에 `var(--tasty-size-<숫자>)`를 새로 쓰지 않는다. 직접 사용을 줄였으면 `npm run check-size-primitives -- --update`로 기준선을 낮춰 같은 커밋에 넣는다.
- `scripts/design-tokens/verify_ground_ink_tokens.py`로 바탕·잉크 규칙의 토큰 목록을 토큰 CSS와 대조한다.

## 기획서

홈페이지 기획서는 `docs/plan/`에 두고 커밋한다.

- 기획서는 어떤 페이지를 두고 페이지마다 무엇을 보여 줄지 정리한 문서다. 페이지 소스가 아니다.
- 기획서에는 문구를 적지 않는다. 문구는 최신 페이지에 바로 쓴다.
- 페이지를 고칠 때는 기획서를 기준으로 삼는다.

## Git 규칙

- 커밋 형식과 단위는 [커밋 컨벤션](https://github.com/tasty-terminal/tasty/blob/develop/docs/dev-guide/commit-convention.md)을 따른다.
- 새 clone에서 `git config core.hooksPath .githooks`를 한 번 실행해 훅을 켠다. pre-commit은 그 clone의 로컬 설정 `tasty.localCheck`가 가리키는 검사가 있으면 실행하고, 없으면 아무것도 하지 않는다.
- `--no-verify`를 쓰지 않는다. 훅이 막으면 우회하지 말고 고치거나 보고한다.
- `.claude`와 `.claude-workspace`는 git에 넣지 않는다. 로컬 경로와 로컬 작업 문서를 이 레포에 적지 않는다.
