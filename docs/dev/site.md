# 공개 사이트 (GitHub Pages)

랜딩 페이지와 **사용자 가이드**를 정적 HTML 로 발행하는 경로. 산출물은 GitHub Pages 로 배포된다.

- 앱: 레포 루트 (Astro + React, Node 22)
- 콘텐츠: `content/` (한국어 정본) · `content/en/` (영어 번역). 번역 폴더는 언어 목록의 `contentDir`이 정한다
- 문구: `src/lib/i18n/` (언어당 사전 하나. "언어 목록과 사전" 참고)
- 산출물: 레포 루트 아래 `dist/` — 빌드가 만들며 Git에서 제외한다(경로 인용으로 안 적는다. 갓 클론한
  트리에는 없어서 좌표를 실재로 판정하는 CI의 경로 검사가 실패할 수 있다)
- 배포: `.github/workflows/pages.yml`. `develop`·`release`·`main`의 push마다 `npm run build`로 빌드하고
  `npm run check-links`로 산출물의 내부 링크와 `content/` 앵커의 실제 HTML 결과, 디자인 페이지 사이 링크의 언어 유지를 전수 판정하고, `npm run check-sitemap`으로
  공개 페이지와 sitemap을 대조하고, `npm run check-translations`로 영어·일본어·중국어 가이드를 한국어 원본과 대조한다.
  **배포는 `main` push와 `main`에서 수동 실행할 때만** 한다. 공개 사이트는 사용자가 받을 수 있는
  버전을 설명해야 하기 때문이다. `develop`은 최신 페이지, `release`는 릴리스 후보라 빌드와 검사만 한다. 표시 버전은 공개된 최신
  Tasty 릴리스(`release.json`)이고, 이 파일이 없는 로컬 빌드는 버전을 표시하지 않는다.
  `main`에서 배포할 때는 빌드 전에 [`scripts/check-deploy-tag.sh`](../../scripts/check-deploy-tag.sh)가
  HEAD의 `v*` 태그와 `release.json`의 `tagName`을 대조한다. 버전 태그가 없거나 어느 태그도 일치하지 않으면 빌드가 실패해 배포하지 않는다.
  모든 브랜치의 Pages 빌드에서 [`scripts/check-deploy-tag.test.mjs`](../../scripts/check-deploy-tag.test.mjs)로 이 판정 로직을 시험한다.
- 승격: Tasty 릴리스를 먼저 게시하고 GitHub에서 최신 릴리스(Latest)로 표시되는지 확인한다.
  `release`를 `develop`의 고른 커밋으로 fast-forward해 push하고, `release`에서
  `checks.yml`과 `design.yml`을 수동으로 실행해 통과시킨다. 그다음 `main`을 그 커밋으로 fast-forward한다. 그 커밋에 Tasty 릴리스와 같은 태그를 붙여 `git push --atomic origin main <tag>`로 함께 push한다.
  이 단계는 pull request로 하지 않는다. 태그를 push하면 두 워크플로가 다시 돌고, `checks.yml`은 같은 이름의 Tasty 태그와 대조한다.
  이 검사는 배포와 동시에 돌아 배포를 막지 않으므로, 태그를 붙이기 전에 `release`에서 통과를 확인한다.
  기능 설명이나 버전이 바뀌는 변경은 이때 함께 공개한다.
  Tasty 릴리스를 게시하기 전에 승격해 태그 대조가 실패했다면, 해당 릴리스가 Latest로 표시된 뒤 `main`에서 Pages 워크플로(`pages.yml`)를 수동으로 다시 실행한다.
  이미 push한 `main`과 태그는 다시 push하지 않는다.
- merge 커밋은 만들지 않는다. 모든 커밋은 `develop`에 먼저 들어가고 `release`와 `main`은 fast-forward로만 옮긴다(2026-12-15 결정).
  그래서 공개된 Tasty 버전의 기능 설명이나 버전이 바뀌지 않는 변경(문구, 메타데이터 등)도 `develop`에 넣고 다음 승격 때 배포한다.
  이런 변경만 먼저 배포하는 길은 없다([CLAUDE.md](../../CLAUDE.md) "게시용 페이지와 최신 페이지"). 배포 조건은 push된 커밋의 `pages.yml`이 정한다.
- 다른 CI: `checks.yml`은 `checks/`의 Rust 시험으로 가이드를 Tasty 소스와 대조한다. 버전 태그(`v*`) push, 매일 한 번, 수동 실행에서 돈다. Tasty 소스는
  `.tasty-src`에 받는다. 태그 push에서는 같은 이름의 Tasty 태그, 매일 실행에서는 Tasty `develop`을 쓴다. 수동 실행은 고른 브랜치를 따라 `release`에서는 Tasty `release`,
  `main`에서는 가장 가까운 태그와 같은 이름의 Tasty 태그, `develop`과 그 밖의 브랜치에서는 Tasty `develop`을 쓴다. `release`에서 수동 실행할 때는 태그가 생기기 전이므로
  Tasty의 릴리스 후보와 대조한다. 그래서 `release`는 Tasty `release`와 같은 시점을 담을 때만 통과를 기대한다.
  `design.yml`은 버전 태그 push와 수동 실행에서 `vendor/` 디자인 정본을 검사한다(아래 "vendor 검사").
  브랜치 push와 pull request에서는 두 워크플로가 돌지 않는다. 개발 중에 이 내용을 확인하는 것은 로컬 검사뿐이다(2026-12-27 결정).
  `checks/Cargo.lock`은 추적하지 않는다. `checks/`의 의존성은 받은 Tasty 소스를 따라 움직이므로, CI는 실행할 때
  `.tasty-src/Cargo.lock`을 복사해 쓴다. 로컬에서 돌릴 때도 `cargo test` 전에 같은 복사를 한다.
  `checks/`는 따로 선 workspace라 Tasty의 `[patch.crates-io]`를 받지 못한다. 받은 Tasty 소스에 `vendor/vtparse`가 있으면
  `cargo test` 단계가 그 패치를 `--config`로 넘긴다. 로컬에서도 같은 인자를 준다. 정확한 조건과 인자는 `checks.yml`의 `cargo test` 단계에 있다.

**`docs/` 는 발행하지 않는다.** 이 레포의 `docs/`는 사이트를 고치는 사람과 에이전트를 위한 개발 문서(`docs/dev/`)와
기획서(`docs/plan/`)이고, 사이트는 Tasty 를 받아서 쓰는 사람을 위한 것이라 독자가 다르다. Tasty의 명세·설계는
[Tasty 레포](https://github.com/tasty-terminal/tasty)의 `docs/`에 있다. 사이트가 실을 내용은 전부 `content/` 에 사용자 시점으로
따로 쓴다. 사용자에게 보이는 동작이 바뀌면 기획서를 기준으로 최신 페이지(`develop`)의 가이드를 고친다.

## 사이트 문구와 어조

사이트는 터미널 자체를 먼저 소개하고, 구체적인 사용 상황과 실제 동작으로 기능을 설명한다.
랜딩 제목과 설명은 사용자의 행동·감정을 연출하는 광고 문구보다 기능과 사용 조건을 담는다.
“에이전트에게 맡기고, 내 작업도 이어가세요”처럼 막연한 효익을 권하는 대구는 피한다.
설치·조작에 필요한 안내는 “하세요”로 쓰되, 기능 소개마다 행동 권유를 반복하지 않는다.
한국어는 설명에 "합니다", 안내에 "하세요"를 사용한다. "이 페이지를 읽으면" 같은 반복적인
도입부, 과장된 보장, 내부 구현을 빗댄 표현은 피한다. 사용자 상태 보호는 포커스·선택·스크롤처럼
보장하는 범위를 명시하고, 연동 설정이 필요한 알림은 그 조건을 함께 설명한다.
크로스 플랫폼 소개는 워크스페이스·탭·화면 분할처럼 같은 방식으로 사용하는 기능을 설명하고,
설치 방법과 지원 아키텍처는 설치 가이드로 연결한다.
일본어는 설명에 です・ます체, 안내에 〜してください를 쓴다. 한국어의 "합니다", "하세요"에 대응한다.
일본어 표기는 앱 `lang/ja.toml`의 다수를 따른다. 일본어와 라틴 문자·숫자·인라인 코드 사이에 반각 공백을 넣는다. 괄호는 전각 `（）`를 쓰되 코드와 명령 안은 그대로 둔다. 콜론은 반각 `: `, `。`와 `、`는 전각이다.
중국어 간체는 `vendor/i18n/zh-Hans/glossary.json`의 `style.common`을 따른다.

- 사이트 문구는 가이드를 포함해 Codex가 쓴다. Claude는 문구를 직접 쓰지 않고, Codex가 쓴 문구를 사실과 이 규칙에 대조한다. 어긋나면 Codex에게 다시 쓰게 한다(사용자 결정).
- 사이트 화면의 문구는 `src/lib/i18n/<언어>.mjs`의 사전에서 관리한다. 랜딩과 앱 예시는 `landing`, 검색·공유 소개는 `meta`, 공통 안내와 푸터는 `chrome`, 사이드바 묶음은 `sections`, 개인정보 안내는 `privacy`, 그림 라벨은 `diagrams`다. 모든 언어의 값을 함께 고친다.
- 사용자 가이드는 `content/`와 모든 번역 폴더를 같은 의미로 수정한다.
  명령어, 설정 키, 실제 메뉴 이름과 주의사항은 의미를 유지한다. 번역을 수정한 뒤 스탬프를 갱신한다.
- 제목을 바꿀 때 기존 앵커를 별칭으로 남겨 저장된 링크도 계속 열리게 한다.
- 디자인 소개와 메타 설명은 사전의 `designHome`에서 `intro`와 `description`으로 나누어 관리한다.
  두 값은 뜻을 같게 쓰고, `description`은 평문으로 쓴다. 갤러리 도입부는 `src/lib/design.ts`의
  `GALLERY_INTROS`에서 관리한다. 갤러리 본문 소개와 메타 설명은 같은 값을 사용한다.
  토큰 페이지의 제목과 소개는 `vendor/gallery/tokens/index.jsx`의 `page.head`, 메타 설명은 `TokenSystem.astro`의 `DESCRIPTION`이다.
  디자인 킷의 예시와 명세는 vendor 원본을 사용한다.

## 용어와 문체

- 주 독자는 여러 터미널과 로그·문서를 함께 쓰는 개발자다. 에이전트 설치를 모든 독자의 전제로 삼지 않는다. 처음 방문한 사람은 제품 파악 → 설치 파일 선택 → 첫 화면 이해 → 작업 배치 구성으로 안내하고, 사용 중인 사람은 목적별 안내와 정확한 조작 참조로 연결한다. CLI 자동화·원격 사용자는 필요한 가이드로 바로 들어갈 수 있게 하고, 디자인 기여자는 별도 디자인 구역으로 안내한다. AI 에이전트를 함께 쓰는 개발자도 중요한 독자다. 처음 방문한 뒤의 독자는 터미널 조작, 맞춤 설정, 자동화, 원격 연결, 문제 해결로 갈라진다. 방문 수·전환율 목표는 측정 근거 없이 수치로 제시하지 않는다.
- 한국어 설명은 합니다체, 필요한 조작 안내는 하세요체로 쓴다. 매 문단을 권유로 시작하지 않으며, 영어도 기능과 조건을 먼저 설명한다.
- 화면 계층은 윈도우(Window) → 워크스페이스(Workspace) → 페인(Pane) → 탭(Tab) → 서피스(Surface)로 구분한다. 윈도우는 OS 윈도우, 워크스페이스는 프로젝트 단위, 페인은 독립 탭 바를 가진 영역, 탭은 함께 전환되는 서피스의 묶음, 서피스는 터미널·문서가 표시되는 단위다.
- ‘작업 공간’은 설명용 보통말로만 쓰고, 실제 객체·메뉴는 ‘워크스페이스’로 쓴다. 페인과 서피스를 모두 터미널 분할로 뭉뚱그리지 않는다.
- ‘전체화면 무대’와 UI 배율 Zoom을 구분한다. 전체화면을 터미널 페인 확대 기능으로 소개하지 않는다.
- 배치 복원, 닫은 항목 복원, 프리셋 적용, 에이전트 세션 재개를 구분한다. 재시작 뒤 실행 중이던 모든 프로세스가 그대로 살아난다고 쓰지 않는다.
- 알림 패널, 서피스 강조, 부모 대화로 결과 전달을 구분한다. 응답 종료·idle·작업 성공을 같은 뜻으로 쓰지 않는다.
- 제품명은 Tasty, 명령은 `tasty`, 연동 대상은 Claude Code·Codex CLI로 쓴다. 웹사이트 언어는 영어·한국어·일본어·중국어 간체, 앱 내장 언어는 영어·한국어·일본어로 구분한다.
- 메뉴 이름은 앱의 실제 메뉴 이름을 기준으로 쓴다. 한국어 가이드의 첫 등장에는 영어 라벨을 HTML 주석으로 붙인다. 언어별 문구는 각 언어의 페이지에 나누어 싣는다.
- 원칙의 지향점이나 향후 구상을 현재 구현의 보장으로 옮기지 않는다. 플러그인 인증처럼 아직 제공하지 않는 제도를 현재 기능으로 홍보하지 않는다.

## FE 골격

앱 UI 를 그림이나 아스키 아트가 아니라 **디자인 시스템의 실제 컴포넌트**로 보여주는 것이
목적이다 — 랜딩의 제품 창도, 가이드의 UI 설명도, 디자인 섹션도 전부
[`vendor/`](../../vendor/README.md) 의 킷에서 온다.

```
./
  package.json          astro · @astrojs/react · react 18
  astro.config.mjs      정적 출력, React 아일랜드
  vendor/               Tasty UI 디자인 정본. 사이트가 그대로 import한다
  public/fonts/         D2Coding 원본 글꼴과 OFL 전문. 빌드가 그대로 복사한다 (아래 "D2Coding 글꼴 파일")
  scripts/              check-links · check-sitemap · check-translations · check-contrast · check-icons · check-tokens-copy · check-size-primitives · stamp · design-tokens/
  src/pages/            라우트
  src/components/ src/layouts/ src/lib/ src/styles/
```

정본의 컴포넌트와 표본은 ES 모듈이다. 사이트는 변환 단계 없이 `vendor/`를 Astro 프로젝트 안에서 직접 import한다. 정본은 `vendor/` 하나이고 생성 트리는 없다.

토큰과 정적 파일은 빌드할 때 `vendor/`에서 파생한다.

| 산출물 | 만드는 곳 |
|------|------|
| 페이지 토큰 | `src/styles/tokens.css`. tier 순서로 `vendor/` 토큰을 `@import`한다. D2Coding의 `@font-face`는 `src/styles/d2coding.css`에 따로 있다 |
| `/design/kit.css` | `src/lib/vendor-assets.ts`와 이를 읽는 엔드포인트 |
| `/tasty-icon.svg` · `/tasty-icon.png` | `assets/icons/`의 `tasty-icon.svg` · `icon_256.png`(Tasty 레포의 로고·앱 아이콘과 같은 파일)를 읽는 엔드포인트 `src/pages/tasty-icon.svg.ts` · `tasty-icon.png.ts` |
| `/tasty-share-en.png` · `/tasty-share-ko.png` · `/tasty-share-ja.png` · `/tasty-share-zh-Hans.png` | `vendor/share/`의 `tasty-share-en.png` · `tasty-share-ko.png` · `tasty-share-ja.png` · `tasty-share-zh-Hans.png`를 읽는 엔드포인트 `src/pages/tasty-share-en.png.ts` · `tasty-share-ko.png.ts` · `tasty-share-ja.png.ts` · `tasty-share-zh-Hans.png.ts` |
| `/robots.txt` · `/sitemap.xml` | 엔드포인트 `src/pages/robots.txt.ts` · `sitemap.xml.ts`. 주소는 `src/lib/site.ts`의 `absolute()`로 만든다 |

### 갤러리 페이지

갤러리는 앱이 따르는 정본이다. 페이지 규칙은 `vendor/gallery/README.md`에 있고 사이트 구현은 다음과 같다.

- `src/layouts/Design.astro`: 안내·토큰·갤러리가 함께 쓰는 레이아웃이다. 공용 머리글·테마·푸터(`Base.astro`), 메뉴, 머리 부분(제목과 소개), 이전·다음을 그린다. 페이지 순서와 묶음은 `src/lib/design.ts`의 `DESIGN_GROUPS`가 정한다.
- `src/components/design/SpecimenPage.astro`: 토큰과 갤러리 페이지의 래퍼다. `[data-gallery-page]`를 두르고 `specimen.css`와 `design/kit.css`를 싣는다. 레이아웃에 두지 않는 이유는 표본을 보여 주는 페이지만 이 스타일시트를 쓰기 때문이다.
- `src/pages/[...locale]/design/gallery/*/index.astro`: 라우트마다 `vendor/gallery/<페이지>/index.jsx`의 `page`와 기본 내보내기를 싣는다. `client:load`는 컴파일할 때 import를 찾아야 하므로 15개를 파일 하나로 합치지 않는다.
- 언어 경로: `getStaticPaths`는 `src/lib/langs.mjs`의 `localePaths`이고 언어 목록에서 만든다. 언어별 파일을 복제하지 않으며 표본은 같은 소스를 쓴다.
- `lang`: 헤더와 푸터는 페이지 언어다. 메뉴와 이전·다음은 `lang="en"`이다. 메뉴의 `lang`은 사이드바 안쪽 `div`에 둔다. 좁은 화면 서랍은 사이드바에 페이지 언어의 사이트 메뉴를 복제해 넣으므로, 사이드바에 두면 그 메뉴까지 영어 구역이 되어 중국어 글자가 일본어 글꼴로 그려진다. `main`은 안내 페이지에서는 표시하지 않고 토큰과 갤러리에서는 `lang="en"`이다. 레이아웃은 언어 코드를 비교하지 않고 페이지 자료의 `translated`를 읽는다. `<title>`과 메타 설명은 머리에 있어 `lang`을 표시할 수 없다.
- 표본 안의 페이지 사이 링크는 상대 경로(`../plugins/#html`)로 쓴다. 어느 언어 경로에서든 같은 언어의 페이지로 가고 표본에 언어 개념이 들어가지 않는다. `npm run check-links`가 디자인 페이지에서 다른 언어의 디자인 페이지로 나가는 링크를 실패로 처리한다. 예외는 언어 전환(`a[data-lang]`)이다.
- 표본의 범위는 `[data-gallery-page]`다. 사이트 전역 규칙 중 표본과 부딪히는 것(`img`, `:focus-visible`)은 이 범위를 뺀다.
- `parts/specimen.jsx`의 `Spec`이 제목, 데모, 상태 격자, 숨은 상태의 프레임, 명세 표 순서로 그린다. `?audit=1`을 붙이면 지연 마운트 없이 모든 데모를 그린다.

### 사이트 페이지의 바탕과 잉크

사이트 스타일은 1단계 색을 직접 읽지 않고 앱과 같은 역할 토큰을 읽는다. 위치마다 쓸 토큰은 `vendor/tokens/ground-ink-rules.json`의 `site.places`가 정한다. 1단계 색을 읽으면 Mocha에서 통과한 값이 Latte에서 미달할 수 있기 때문이다.

- 브랜드: 귤색 키캡은 테마에 상관없이 같은 색을 쓴다. 워드마크는 마침표 없이 `tasty`로 쓴다. 브랜드 색 글자와 글리프는 `brand-ink`를 읽는다.
- 주요 버튼: 바탕은 두 테마 모두 표식의 과육(`site-cta-bg`), 글자는 씨앗(`site-cta-fg`)이다. 포인터 올림과 누름도 과육의 색조다. 가이드 그림 라벨(`.anat::after`)도 같은 짝이다.
- 링크: `accent-primary-raised`다. 본문 안 링크는 평소에도 밑줄을 긋는다. Latte에서 이 잉크는 밝기만으로 본문과 구분하기 어렵다. 메모 안 링크는 본문 잉크에 밑줄이다. 틴트 위에 두 번째 색상을 쓰지 않기 위해서다.
- 머리글: 불투명한 `bg-sidebar`다. 뒤로 지나가는 내용이 잉크에 영향을 주지 않는다.
- 포커스 링: 앱과 같은 `border-focus`다.
- 건너뛰기 링크: 키보드 포커스를 받을 때만 머리글 위 왼쪽 위에 나타난다. 자기 `bg-panel` 칠과 1px 테두리에 링크 잉크를 쓰고 포커스 링이 그 둘레를 두른다.
- 인라인 코드: 칩 바탕은 `site-inline-code-bg`, 테두리는 1px `border-default`다. Latte에서 `raised`는 본문에서 지나치게 튀어 `mantle`로 내린다.
- 글꼴 고지: 푸터의 `.site-footer__font`다. 문장 안의 링크라 밑줄을 긋는다.
- 번역 안내: `.note`는 경고 틴트(번역이 뒤처졌을 때), `.note--untranslated`는 주 색 틴트(디자인 첫 페이지의 영어 전용 안내)다. 앞머리 낱말과 색 테두리는 없다.
- 표: 가이드의 Markdown 표는 렌더링 단계(`src/lib/satteri-table-wrap.mjs`)에서 `.table-wrap`으로 감싼다. 1px 테두리와 `mantle` 머리 행을 그리고 좁은 화면에서는 안쪽에서 가로 스크롤한다. `.table-wrap`은 `tabindex="0"`이라 넘치지 않는 표도 Tab 정지점이 되고, 포커스하면 방향키로 밀 수 있다. 표 안의 인라인 코드는 모든 폭에서 공백과 하이픈 같은 원래 나눔 지점에서만 줄을 바꾸고, 칸보다 긴 코드는 끊지 않고 표를 넓혀 가로 스크롤로 보낸다. 파일 이름, 플러그인 ID, 환경 변수를 나누지 않고 같은 규칙으로 다룬다. 일본어와 중국어는 글자마다 줄을 바꿀 수 있어 칸이 한 글자 폭까지 줄어들므로, 이 두 언어의 칸에만 `min-width: 10em`을 둔다. 표 밖 본문의 인라인 코드는 `.prose`의 `word-break: break-word`를 그대로 써서, 줄보다 긴 코드만 글자 단위로 끊어 페이지 폭을 넘지 않는다.
- 구분자: 이동 경로의 `/`는 장식이다. `aria-hidden`과 `data-ink-grade="none" data-ink-why="ornament"`를 붙이고 `glyph-dim`을 쓴다.
- 코드 블록: 두 테마에서 같은 어두운 팔레트(`site-code-*`)다. 하이라이터가 색을 인라인으로 쓰므로 `global.css`의 `pre.astro-code` 규칙이 `!important`로 바탕, 기본 잉크, 주석 색을 덮는다. 주석은 `style` 속성의 `#6A737D`로 찾으므로 하이라이터 테마를 바꾸면 이 선택자도 함께 고친다. 다른 하이라이터 잉크는 예외 없이 일반 기준으로 잰다.
- 앱 그림: 페이지가 직접 그리는 터미널과 창 그림은 프로그램 출력이 아니므로 `ansi-content` 예외를 쓰지 않는다. 선은 `term`과 `base` 바탕의 글자 셀을 읽는다. `AppShell.jsx`와 `WindowAnatomy.jsx`는 킷 `work.jsx`의 `C`와 같은 잉크를 쓴다.

가이드의 그림은 Markdown 렌더링 단계에서 킷을 정적 HTML로 그려 콘텐츠 캐시(`node_modules/.astro/data-store.json`)에 들어간다. Astro는 이 캐시를 본문과 설정의 해시로만 판단해 킷이 바뀌어도 다시 그리지 않으므로, `npm run build`는 `astro build --force`로 캐시를 비운다. 개발 서버에서 킷을 고친 뒤 가이드 그림이 그대로면 `astro dev --force`로 시작한다.

### 렌더링 대비 검사

`npm run check-contrast`는 빌드 결과를 띄워 갤러리 페이지와 사이트 페이지를 Mocha와 Latte로 렌더링한다. `--site-only`와 `--gallery-only`로 한쪽만 실행하고, `--page <키>`는 갤러리 한 페이지만 잰다. 잘못된 인자는 브라우저를 띄우기 전에 거절하고 종료 코드 2로 끝난다. 알 수 없는 인자와 위치 인자, 같은 옵션의 반복, `--page`·`--json`의 값 누락이나 빈 값, `--site-only`를 `--gallery-only`나 `--page`와 함께 쓰는 경우, 빌드에 없는 페이지 키가 여기에 해당한다. 다음 옵션은 값으로 받지 않으므로 `--`로 시작하는 파일명은 `./--이름`으로 준다. `--site-only --json <파일>`과 `--gallery-only --page <키>`는 함께 쓸 수 있는 조합이다([`scripts/contrast-args.mjs`](../../scripts/contrast-args.mjs)의 `parseArgs()`와 [`scripts/contrast-args.test.mjs`](../../scripts/contrast-args.test.mjs) 참조). 하위 폴더의 페이지 키는 빌드 결과에서 `design/gallery/<이름>/index.html`이 일반 파일일 때만 갤러리 목록에 넣으며, `--site-only`에서는 이 목록을 건너뛴다([`scripts/contrast-site.mjs`](../../scripts/contrast-site.mjs)의 `galleryPages()`와 [`scripts/contrast-site.test.mjs`](../../scripts/contrast-site.test.mjs) 참조). 갤러리와 사이트 목록을 읽을 때 대상이 없거나(`ENOENT`), 파일을 거치거나(`ENOTDIR`), 고리를 이루어(`ELOOP`) 따라갈 수 없는 링크는 건너뛴다. 하위 폴더와 필수 페이지의 `index.html`에도 같은 규칙을 적용하며, `EACCES` 등 그 밖의 오류는 그대로 던진다. 사이트 목록의 `sitePages()`는 이미 들어와 있는 조상 폴더로 돌아가는 링크도 건너뛴다. 갤러리 목록을 읽는 실행은 `design/gallery/` 디렉터리가 없거나, 필수 페이지인 foundations(`design/gallery/`)와 토큰 페이지(`design/tokens/`) 중 어느 한쪽에라도 일반 파일인 `index.html`이 없으면 페이지 키 검증, 페이지 수 검사, 브라우저 실행 전에 종료 코드 2로 끝난다(`design/gallery/` 디렉터리가 없으면 갤러리 빌드가 없다고 알린다). 갤러리 측정은 [`scripts/contrast-gallery.mjs`](../../scripts/contrast-gallery.mjs)의 `measureGallery()`에, 결과 집계는 [`scripts/check-contrast.mjs`](../../scripts/check-contrast.mjs)의 `run()`에 있다. 사이트 측정은 `scripts/contrast-site.mjs`가 맡는다. 갤러리 측정이 실패해도 열린 탭을 닫으려 시도한다. 탭 닫기도 실패할 수 있다(`scripts/contrast-watchdog.mjs`의 `closingTab()`). 빌드 목록을 확인하고 `--page`가 있으면 페이지 키를 검증한 뒤부터 검사 전체 시간과 [진행](../../scripts/contrast-watchdog.mjs)(브라우저 호출 시작이나 `listen`·`launch`·컨텍스트 생성·닫기 등 실행 단계 표시)이 없는 시간(정체)을 잰다. 두 시간의 상한은 `scripts/check-contrast.mjs`의 `TOTAL_S`와 `STALL_S`에 두며, 환경 변수 `CONTRAST_TIMEOUT_S`와 `CONTRAST_STALL_S`로 각각 초 단위로 바꿀 수 있고 정체 상한은 전체 상한보다 작아야 한다. 보고서의 JSON 직렬화 등 검사 프로세스의 동기 작업 중에는 시간 제한이 작동하지 않는다. 읽는 쪽이 없는 FIFO처럼 파일 열기가 멈춰도 검사가 끝나도록 `--json` 보고서는 자식 Node 프로세스가 쓴다. 쓰기는 `CLOSE_GRACE_MS`까지 기다리며, 이 시간을 넘기면 자식에게 종료 신호를 보내고 `REAP_GRACE_MS`까지 회수를 기다린다. 보고서 경로로 `/dev/stdout`·`/dev/stderr`를 쓰면 자식이 물려받은 출력의 종류에 따라 동작이 달라진다. 파이프에서는 보고서가 같은 스트림에 쓰인 출력(예를 들어 `/dev/stdout`의 요약·판정 줄, `/dev/stderr`의 시간 초과 진단이나 `nothing measured` 줄)과 섞인다. `stdout`과 `stderr`를 따로 받으면 다른 스트림의 줄은 섞이지 않는다. 일반 파일은 처음부터 다시 열어 쓰므로 앞선 출력을 덮고, 뒤따르는 줄이 보고서를 덮을 수 있다. 소켓은 열기에 실패해(`ENXIO`) 측정을 마친 실행은 종료 코드 1, 시간 초과 실행은 종료 코드 3으로 끝난다. 보고서는 별도 파일 경로에 쓰는 편이 안전하다. 어느 상한이든 넘으면 브라우저 닫기를 시작하고 진행 중이던 작업을 출력한다. 브라우저 닫기(`CLOSE_GRACE_MS`까지)와 `--json`을 지정한 경우의 부분 보고서(`complete: false`) 쓰기를 함께 기다린다. 그 뒤 `stderr`가 비워지기를 `FLUSH_GRACE_MS`까지 기다리고 종료 코드 3으로 끝난다. 측정을 마친 실행은 시간 상한 감시를 멈춘 뒤 보고서 쓰기와 필요한 회수를 위 유예에 따라 기다린다. 쓰기가 실패하거나 늦으면 `stderr`에 진단 한 줄을 남기고 `FLUSH_GRACE_MS`까지 출력이 끝나기를 기다린 뒤 최종 판정 줄(`check-contrast: passed`·`check-contrast: FAILED`)을 생략한 채 각각 종료 코드 1과 3으로 끝난다. 쓰기에 성공했거나 `--json`을 지정하지 않았으면 측정 결과에 따라 0 또는 1로 끝난다. 종료 코드가 1이나 3이면 보고서가 없거나 비어 있거나 일부만 남을 수 있으므로 검사 결과는 종료 코드로 판단한다([`scripts/contrast-report.mjs`](../../scripts/contrast-report.mjs)의 `writeReport()`·`reportExit()`와 [`scripts/contrast-report.test.mjs`](../../scripts/contrast-report.test.mjs) 참조). [`scripts/contrast-cli.test.mjs`](../../scripts/contrast-cli.test.mjs)는 빌드 결과를 대상으로 검사 명령을 직접 실행해 브라우저 실행 전 거절(종료 코드 2)과 응답 없는 대역 브라우저로 인한 시간 초과(종료 코드 3)를 확인한다. `playwright-core` 대역([`scripts/contrast-cli.stand-in.mjs`](../../scripts/contrast-cli.stand-in.mjs))으로 측정을 마친 실행이 보고서 쓰기 결과에 따라 끝나는지와, 시간 초과 경로에서 예외가 나도 종료 코드 3으로 끝나는지도 확인한다(같은 시험 파일의 "a finished run …"·"a timed out run exits 3 when its timeout path throws" 사례).

페이지를 열 때마다 [`settlePage()`](../../scripts/contrast-site.mjs)는 Astro 아일랜드와 글꼴 로딩이 끝나고 요소 수와 글자 수가 연속 3회 같을 때까지 기다린다. 갤러리 표본을 잴 때는 모든 Stage가 그려져야 한다. 120초와 정체 상한 중 더 짧은 시간 안에 안정되지 않으면 그 페이지를 재지 않고 검사가 실패한다. 갤러리와 사이트의 일반·목차 패스는 이를 페이지 오류(`page error`)로 기록한다.

갤러리 페이지와 토큰 페이지(`design/tokens/`)에서는 다음을 잰다. 토큰 페이지는 갤러리 수에 넣지 않고 [`scripts/contrast-site.mjs`](../../scripts/contrast-site.mjs)의 `SPECIMEN_ROUTES`로 더한다. 기본 언어 경로에서 한 번만 잰다. 다른 언어 경로의 표본은 같은 소스라 다시 재지 않는다.

- 고정 셀은 `vendor/tokens/ground-ink-rules.json`의 계약에서 선택한 부품을 재고, 행별 측정 여부와 셀의 테마에서 기대하는 잉크 및 대비 등급을 확인한다. 부품 선택과 `data-parts` 검증, 기대 테마 판정은 [`scripts/contrast-page.mjs`](../../scripts/contrast-page.mjs)의 `pageLib()`에 있는 `selectParts()`, `validateParts()`, `expectedTheme()`가 맡는다. 부품 위치는 `vendor/gallery/parts/part-map.js`에 있다. 행이 읽는 SVG 칠마다 그 행에 적용되는 기준(토큰·대비 등급)으로 판정하고, 실패 상세에 읽은 칠 수와 토큰과 다른 칠 수를 붙인다(`scripts/contrast-page.mjs`의 `pageLib()`에 있는 `judgeSvgPart()`와 `scripts/contrast-page.test.mjs` 참조). 토큰이 없는 계약 행은 그 상태에서 부품이 아무것도 칠하지 않는다는 기대값이다. 읽지 못한 칠 값은 칠 없음으로 보지 않는다(`scripts/contrast-gallery.mjs`의 `measureGallery()`, `scripts/contrast-page.mjs`의 `judgeNoSvgPaint()`, `scripts/contrast-page.test.mjs`의 "a contract row without a token" 시험).
- 나머지 글자·글리프·입력: 글자는 4.5, 글리프는 3을 기준으로 잰다. `data-audit-exempt`와 `data-ink-grade`의 규칙은 `vendor/RULES.md` 14절을 따르고, 쓰인 예외 id와 횟수를 출력한다. 완전히 투명한 요소와 브라우저가 그리지 않는 내용은 화면에 없는 것으로 보며, `details`의 첫 `summary`는 재고 본문(`details` 바로 아래의 텍스트 포함)은 본문 슬롯(`::details-content`)의 `visibility` 계산값이 `hidden`이나 `collapse`이면 `display` 값과 상관없이 건너뛰며, 그 외에는 `display` 계산값이 `none`이면 건너뛰고 `contents`이면 잰다. 그 밖의 `display` 값에서는 `content-visibility` 계산값이 `hidden`일 때 건너뛴다. 닫힌 `details`의 본문은 기본적으로 숨겨지며, 작성자 CSS에 따라 표시 여부가 달라질 수 있다. 브라우저가 슬롯의 계산 스타일을 빈 값으로 돌려주면 `open` 속성이 없는 `details`를 닫힌 것으로 본다. `details` 바로 아래의 텍스트는 슬롯 자체의 배경색을 바탕 위에 합성한 뒤 슬롯의 글자색으로 잰다. 슬롯은 `details`의 글자색을 상속하며 작성자 CSS로 글자색을 따로 지정할 수 있다. 슬롯의 글자색을 읽을 수 없으면 `details`의 글자색으로 잰다. 그 밖의 `opacity`는 합성해 잰다(`scripts/contrast-page.mjs`의 `pageLib()`에 있는 `rendered()`·`visible()`·`shapeShown()`·`inClosedSlot()`·`textColorOf()`·`slotFill()`과 `scripts/contrast-page.test.mjs` 참조).
- SVG: 보이는 도형의 stroke와 fill을 각각 재고 도형 수를 출력한다. 도형 자신의 `stroke-opacity`·`fill-opacity`와 SVG 안 `<g>`를 포함한 모든 조상의 opacity를 곱한다. SVG 안 `<text>`는 fill을 글자 기준으로 잰다. 아무것도 칠하지 않는 SVG의 수도 출력한다. 바탕은 조상과 다른 요소의 배경에서 읽으므로(아래 “바탕” 항목) 같은 SVG 안에서 도형 아래 깔린 다른 도형은 바탕으로 보지 않는다. `<use>`의 대상 내부와 그라데이션·패턴 칠은 재지 않으며 그라데이션·패턴 칠의 수를 출력한다.
- 표본이 설명용으로만 그리는 점선 표시(`vendor/RULES.md`의 “Annotation marks”)는 3:1을 기준으로 잰다. 고정 셀과 면제 영역 밖에서 보이는 요소의 `outline`이나 `border`의 한 변이 점선이고, 폭이 0보다 크며, 계산된 색이 해당 요소에서 구한 `--tasty-specimen-annotation-border`의 색과 허용 오차 안에서 일치하면 표시로 본다. 다른 토큰을 쓰거나 색을 직접 지정해도 같은 기준을 적용한다. 요소 하나를 표시 하나로 센다. 바깥쪽 `outline`은 요소 아래 바탕에서 재고, `outline-offset`이 음수인 `outline`은 요소 자체의 채움 위에서 잰다. 배경 레이어가 여러 개면 레이어마다 자기 `background-clip`을 따른다. `border` 아래에는 그 값이 `border-box`인 배경 레이어만 깔린 것으로 보며, 배경색은 마지막 레이어의 `background-clip`을 따른다. 테두리 아래에 깔린 배경 레이어가 없으면 요소 아래 바탕에서 잰다. 색이 일치하는 변이 여러 개면 대비가 가장 낮은 변으로 판정한다. 3:1에 못 미치면 페이지의 다른 대비 미달과 같이 실패로 센다. 바탕은 위 레이어부터 읽고, 선을 확실히 덮는 레이어가 나올 때까지 아래 레이어와 조상 배경을 계속 읽는다. 배경 이미지 레이어가 아래를 가리려면 `background-clip`이 `border-box`이고, 크기가 `auto`이며 양방향으로 반복되고, 레이어 안의 색을 모두 읽었고 그 색이 모두 불투명해야 한다. 배경색은 불투명하면 아래를 가린다. 두 경우 모두 배경을 칠한 요소와 모든 조상의 `opacity`가 1이어야 한다. 선 아래 드러나는 바탕에 이미지가 있거나 바탕의 색이 하나로 정해지지 않을 때(색이 둘 이상인 그라데이션, 선 자리를 다 칠하지 않는 레이어. `layersOf()`·`compose()` 참조)만 그림 바탕으로 세며, 대비는 판정하지 않는다. 요약 줄에 찾은 표시 수, 판정한 칠 수, 그림 바탕 위에 놓인 칠 수를 출력한다. 조상 배경으로 칠한 scrim은 바탕 계산에 넣는다. `border` 아래에서는 요소 자신의 의사 요소를 읽지 않는다. 상자 안쪽에서 시작하면 테두리 아래에 닿지 않을 수 있다. 조상의 의사 요소와 `outline` 바탕의 의사 요소는 `position: absolute`로 배치되고 요소 상자를 덮을 만큼 큰 `::before`·`::after`의 배경색만 바탕 계산에 넣는다. 표시를 scrim 위에 두지 않는다는 배치 규칙은 이 검사에서 판정하지 않는다([`scripts/contrast-page.mjs`](../../scripts/contrast-page.mjs)의 `pageLib()`에 있는 `measureMarks()`와 [`scripts/contrast-page.test.mjs`](../../scripts/contrast-page.test.mjs) 참조).
- 비활성 조상(`:disabled`, `aria-disabled="true"`, `data-ink-why="disabled"`) 안: 등급 없는 비활성 토큰만 등급을 면제한다. 그 밖의 잉크는 일반 기준으로 잰다.
- 측정 0건, 알 수 없는 예외 id, 페이지 오류도 실패다.
- 표본 밖의 머리글·사이드바·푸터도 같은 기준으로 잰다. 사이트 패스와 같은 잉크 불일치 면제 판정을 적용하며, 사이트 행의 대비 미달(`below`)과 잉크 불일치(`wrong ink`) 기록은 건마다 갤러리 검사 실패로 센다. 행별 요소 발견 수, 측정 수, 지정 잉크 출현 수에 따른 판정은 사이트 패스가 맡는다([`scripts/contrast-site.mjs`](../../scripts/contrast-site.mjs)의 `chromeFailures()`와 [`scripts/contrast-page.test.mjs`](../../scripts/contrast-page.test.mjs) 참조).

사이트 페이지는 기본 언어의 갤러리 밖에 있는 빌드된 페이지 전부(랜딩, 가이드, 디자인, privacy, 모든 언어)다. 다른 언어의 `design/gallery/*`도 여기에 들어가며, 사이트 패스는 `[data-gallery-page]` 안을 재지 않으므로 그 페이지에서는 표본을 뺀 공통 부분만 잰다. 기본 언어가 아닌 언어마다 갤러리 페이지 수가 맞지 않거나, 표본 페이지에 `[data-gallery-page]`가 정확히 1개가 아니면 실패한다. 언어 하나당 15페이지 × 2폭 × 2테마가 는다. 기준은 `vendor/tokens/ground-ink-rules.json`의 `site.places`이고 `vendor/RULES.md` 15절이 같은 내용을 설명한다. 검사 브라우저 컨텍스트의 언어는 기본 언어(`CHECK_LOCALE`, `en-US`)로 고정한다. 루트 랜딩은 저장된 언어 선택이 없으면 브라우저 언어에 맞는 다른 언어의 랜딩으로 보낼 수 있기 때문이다. 사이트 패스는 요청한 경로와 열린 문서의 경로가 다르면 실패한다(`scripts/contrast-site.mjs`의 `openPage()`).

- 패스: 각 페이지를 넓은 화면(1440px)과 좁은 화면(390px)에서 잰다. 좁은 화면에서는 사이트 머리글의 메뉴 서랍(`drawerPass()`)과 모든 언어 랜딩 창의 사이드바 서랍(`landingDrawerPass()`)을 열어서도 재고, 기본 랜딩의 키보드 포커스도 잰다. 랜딩 서랍이 열린 동안 scrim 아래는 페이지가 `under-scrim`으로 표시한다. 넓은 화면에서는 랜딩 창의 나머지 탭, 포인터 올림과 누름, 키보드 포커스, 검색 결과도 잰다. 목차의 현재 항목 행(`toc-active`·`toc-bar`)은 실행 파일에 따라 첫 화면에 현재 항목이 있기도 없기도 해서 일반 측정에서 빼고, `TOC_PAGE`에서 첫 제목을 관찰 띠 안으로 스크롤한 뒤 `<페이지> [toc]` 패스로 잰다([`scripts/contrast-site.mjs`](../../scripts/contrast-site.mjs)의 `measureToc()`와 [`scripts/contrast-browser.test.mjs`](../../scripts/contrast-browser.test.mjs) 참조). 포인터 패스는 행의 선택자 대안마다 그 대안이 나타나는 페이지 중 사이트 페이지 목록에서 가장 앞선 페이지를 고른다. 사이트 페이지 목록과 해당 대안이 나타나는 페이지 집합이 실행 간에 각각 같으면 같은 페이지를 기록한다(`scripts/contrast-site.mjs`의 `recordFound()`·`orderFound()`).
- 키보드 포커스 패스는 폭마다 `FOCUS_PAGES`가 정한 페이지를 연다(넓은 화면은 랜딩, first-look 가이드, 설정 가이드, 좁은 화면은 랜딩). 처음 14번의 Tab에서는 `focus` 행에 해당하는 정지점을 모두 잰다. 그 뒤에는 `FOCUS_FRAMES`가 폭과 페이지마다 정한 틀만 재고, 모든 종류를 한 번 이상 재거나 Tab을 총 120번 누르면 멈춘다. 틀은 `:focus-visible`에 맞고 윤곽선(`outline`)이 보여야 한다. `:focus-visible`에 맞지 않거나 윤곽선 스타일이 `none`이거나 폭이 0이거나 칠이 없으면 잉크 불일치(`wrong ink`)로 실패한다. 그 밖의 정지점은 행이 정한 속성을 읽는다(입력은 테두리). 윤곽선을 요소 안쪽에 그리는 정지점(음수 `outline-offset`, 입력 제외)은 그 요소 자신의 채움부터 바탕을 읽는다([`scripts/contrast-page.mjs`](../../scripts/contrast-page.mjs)의 `paintOf()`와 [`scripts/contrast-browser.test.mjs`](../../scripts/contrast-browser.test.mjs) 참조). 정한 틀 종류를 한 번도 재지 못하면 사이트 검사가 실패하고, 페이지·폭·선택자를 실패 상세 줄과 `--json` 사이트 결과의 `focusMissing`에 남긴다. 잰 틀은 `focusFrames`에 남는다([`scripts/contrast-site.mjs`](../../scripts/contrast-site.mjs)의 `walkFocus()`, [`scripts/contrast-page.mjs`](../../scripts/contrast-page.mjs)의 `measureFocus()`, [`scripts/contrast-page.test.mjs`](../../scripts/contrast-page.test.mjs) 참조). 칠이 보이는 윤곽선이 조상의 overflow 클립에 잘리거나 잘림을 알 수 없으면 실패하고, 실패 상세 줄과 `--json` 사이트 결과의 `focusClipped`에 남는다([`scripts/contrast-page.mjs`](../../scripts/contrast-page.mjs)의 `ringClip()`·`ringClipLoss()`, [`scripts/contrast-page.test.mjs`](../../scripts/contrast-page.test.mjs), [`scripts/contrast-browser.test.mjs`](../../scripts/contrast-browser.test.mjs) 참조).
- 행: 선택자가 어느 페이지에서도 요소를 찾지 못하면 실패한다. 요소를 하나도 재지 못해도, 등급에 못 미쳐도, 어떤 행도 지정하지 않은 잉크를 보여도 실패한다. 행이 읽는 SVG 칠마다 그 행에 적용되는 기준(토큰·대비 등급)으로 판정하고, 실패 상세에 읽은 칠 수와 토큰과 다른 칠 수를 붙인다(`scripts/contrast-page.mjs`의 `pageLib()`에 있는 `rowInks()`·`judgeInks()`와 `scripts/contrast-page.test.mjs` 참조). 행이 토큰과 다른 잉크를 읽었을 때, 같은 요소를 가리키는 다른 행이 자기 토큰에 맞는 잉크를 읽으면 그 건의 잉크 불일치(`wrong ink`)를 면제한다. 이 면제는 사이트 패스의 일반 측정·랜딩 탭·메뉴·검색·언어 단계와 갤러리 페이지 공통 부분에서 `measureRows()`로 머문 상태를 재는 행에만 적용한다. 포인터 올림·누름은 `measureAimed()`로, 포커스는 `measureFocus()`로 잰다. 두 행은 같은 종류여야 하고 의사 요소(`::before`·`::after`·`::placeholder` 또는 없음)도 같아야 한다. 다른 행의 상태는 `focus`를 제외한 같은 상태이거나, 측정한 행이 일반(`rest`)일 때 선택(`selected`)이어야 한다. 대비 미달(`below`)과 지정 잉크 출현 수는 면제와 관계없이 센다(`scripts/contrast-page.mjs`의 `pageLib()`에 있는 `measureRows()`와 `scripts/contrast-page.test.mjs` 참조).
- 여러 잉크를 묶는 행: 한 선택자를 여러 행이 나눠 쓰거나 `a`처럼 범위가 넓거나 `.shell`처럼 창 그림 전체를 가리키는 행이다. 해당 잉크가 한 번 이상 나타나면 되고, 요소마다 등급은 그대로 잰다.
- 행이 없는 것: 보이는 글자, 생성 내용(`::before`, `::after`), 입력값, placeholder는 4.5로 잰다. 24px 이상 또는 18.66px 이상 굵은 글자는 3이다. SVG 도형은 3이다. 브라우저가 그리지 않는 내용은 재지 않으며, `details`의 첫 `summary`는 재고 본문(`details` 바로 아래의 텍스트 포함)은 본문 슬롯(`::details-content`)의 `visibility` 계산값이 `hidden`이나 `collapse`이면 `display` 값과 상관없이 건너뛰며, 그 외에는 `display` 계산값이 `none`이면 건너뛰고 `contents`이면 잰다. 그 밖의 `display` 값에서는 `content-visibility` 계산값이 `hidden`일 때 건너뛴다. 닫힌 `details`의 본문은 기본적으로 숨겨지며, 작성자 CSS에 따라 표시 여부가 달라질 수 있다. 브라우저가 슬롯의 계산 스타일을 빈 값으로 돌려주면 `open` 속성이 없는 `details`를 닫힌 것으로 본다. `details` 바로 아래의 텍스트는 슬롯 자체의 배경색을 바탕 위에 합성한 뒤 슬롯의 글자색으로 잰다. 슬롯은 `details`의 글자색을 상속하며 작성자 CSS로 글자색을 따로 지정할 수 있다. 슬롯의 글자색을 읽을 수 없으면 `details`의 글자색으로 잰다(`scripts/contrast-page.mjs`의 `pageLib()`에 있는 `scan()`·`inClosedSlot()`·`textColorOf()`·`slotFill()`과 `scripts/contrast-page.test.mjs` 참조).
- 바탕: 요소와 조상의 배경을 칠하는 순서대로 레이어마다(배경 이미지 하나가 한 레이어) 합성하고, 아래를 확실히 가리는 레이어에서 멈춘다. 글자 자리를 다 칠하지 않는 레이어는 칠하지 않은 자리의 바탕도 함께 잰다. 글자 자리는 화면에 놓인 글자의 위치로 정한다([`scripts/contrast-page.mjs`](../../scripts/contrast-page.mjs)의 `pageLib()`에 있는 `groundsOf()`·`textPlace()`·`elementPlace()`·`layersOf()`·`compose()` 참조). 그라데이션은 색 지점과 그 사이에 칠하는 색을 재서 가장 낮은 값을 쓴다([`scripts/contrast-page.mjs`](../../scripts/contrast-page.mjs)의 `pageLib()`에 있는 `readGradient()`와 [`scripts/contrast-browser.test.mjs`](../../scripts/contrast-browser.test.mjs) 참조). 그림 바탕 위 글자는 값을 잴 수 없어 실패하고, 합성할 바탕 조합이 상한(`MAX_PAIRS`)을 넘는 글자도 그림 바탕으로 보아 실패한다. 재는 값은 바탕의 실제 값이며 행의 `grounds`와 대조하지는 않는다.
- 조상이 아닌 요소의 바탕: 형제나 사촌처럼 조상도 자손도 아닌 요소가 글자·글리프·입력 아래에 칠한 배경도 칠하는 순서대로 바탕에 넣는다. 갤러리와 사이트에 같이 적용한다.
  - 칠 순서: 측정 직전에 CDP `DOMSnapshot.captureSnapshot`으로 요소마다 칠 순서를 받아 페이지에 넘긴다(`installPaint()`·`setPaint()`). 순서 값은 레이어마다 하나이므로 같은 레이어 안의 순서는 블록 배경, float, 인라인 내용, 문서 순서로 정하고, 음수 `z-index`는 따로 보정한다(`before()`). 글자 위에 칠한 면(scrim, 팝업)은 바탕에 넣지 않는다. 스냅숏의 요소가 페이지와 다르면 한 번 다시 찍고, 또 다르거나 측정할 때 요소 수가 달라져 있으면 오류로 끝난다.
  - 겹침: 화면에 남은 상자가 글자 자리에 0.5px과 글리프 없는 위아래 여백을 더한 것보다 깊이 들어와야 겹친 것으로 본다. 그래서 다음 줄의 인라인 코드 칩이 윗줄 글자의 여백에만 닿으면 바탕이 아니다. SVG 도형의 자리는 도형의 상자이므로, 상자 일부에만 겹친 면은 도형의 선이나 채움이 실제로 지나가는 경우에만 넣는다(`inkIn()`). 수평선과 수직선은 상자의 한 축이 0이므로 화면에 그려지는 획 두께만큼 넓힌 상자를 자리로 쓴다(`drawnBox()`).
  - 일부만 덮는 면은 그 면과 옆 바탕을 모두 재서 낮은 값을 쓴다. 일부만 덮는 면이 여럿이면 덮는 영역을 비교해, 서로 겹치는 곳이 있을 때만 겹쳐 칠한 색을 바탕에 넣는다(`compose()`). 위에 있는 면이 자기 영역을 확실히 다 칠하면 아래의 일부만 덮는 면에서 그 영역을 빼고, 남는 영역이 없으면 그 면의 색은 바탕에 넣지 않는다. 남은 조각과 겹쳐 칠한 조각은 얕아도 위의 면을 다 칠할 때까지 두고, 같은 색끼리 붙어 있으면 합친다. 깊이는 모든 면을 칠한 뒤 한 번 재서 겹침 기준보다 얕은 조각을 뺀다. 갤러리 계약 행은 토큰을 바탕 하나에서 대조하므로 일부만 덮는 면을 판정에 넣지 않고 `--json`의 `sidePartial`에 남긴다.
  - 공통 조상 아래에서 `opacity`가 1보다 작은 요소는 그 안의 칠을 먼저 합친 뒤 `opacity`를 한 번 곱한다(`foldGroups()`). 서로 다른 부분 영역이 겹치거나 여러 색을 내는 레이어가 겹쳐 정확히 합칠 수 없으면 그림 바탕으로 세고 대비를 판정하지 않는다.
  - 스크롤 상자 밖으로 밀려 화면에 없는 요소는 뺀다(`offScreen()`). 순서나 화면에 남은 상자를 알 수 없는 요소는 바탕에 넣지 않고 센다. 요약 줄은 조상이 아닌 요소의 바탕을 읽은 수와 알 수 없던 수를 출력한다(`sideUnder`·`sideUnknown`).
  - 읽지 않는 것: 계약 행이 아닌 테두리, 포커스 링, 점선 표시의 바탕은 조상만 읽는다. 둥근 모서리로 비는 자리와, 상자를 덮지 않는 의사 요소의 칠은 따지지 않는다.
  - `zoom` 아래의 글자 자리: Chromium은 `getClientRects()`를 화면 좌표로, 계산된 길이를 `zoom` 적용 전 값으로 준다. 그래서 길이에 `currentCSSZoom`을 곱해 자리를 구한다. 포커스 링 계산은 `zoom` 아래를 여전히 알 수 없음으로 둔다.
  - 구현은 [`scripts/contrast-page.mjs`](../../scripts/contrast-page.mjs)의 `sideLayers()`와 [`scripts/contrast-gallery.mjs`](../../scripts/contrast-gallery.mjs)의 `groundOf()`에, 화소와 대조하는 시험은 [`scripts/contrast-browser.test.mjs`](../../scripts/contrast-browser.test.mjs)에 있다.
- 예외: 규칙 파일의 `exceptions` id를 쓴 `data-audit-exempt`와 `data-ink-grade="none"`만 인정한다. 쓰인 횟수를 출력한다.
- 고정 마크업: 릴리스 버전, 번역 상태, 가이드 본문에 따라 달라 빌드 결과에 없는 행(메모, 작은 제목, 링크 속 코드, 인용 속 링크, 버전 칩)은 `contrast-site.mjs`의 `FIXTURES`로 넣어 재고, 출력에 행 이름을 적는다. 규칙이 깨지면 다른 잉크가 나와 실패한다. 실제 페이지에 그 요소가 있다는 뜻은 아니다.
- 재지 않는 것: 데모의 오버레이(설정 창, 명령 팔레트 등)는 갤러리에서 잰다. 일반 포인터 패스(`pointerPass()`)는 검색 결과와 언어 메뉴 선택자를 건너뛴다. 둘은 각각 검색 패스(`searchPass()`)와 언어 목록 패스(`langPass()`)에서 잰다. 일반 포인터 패스는 그 밖에 넓은 화면의 기본 측정에서 발견한 선택자 대안마다 앞서 정한 페이지에서 대상 하나의 측정을 시도한다. 대상은 `scripts/contrast-page.mjs`의 `aim()`이 고르며, `aria-current`가 없는 후보를 우선한다.

측정은 시간이 아니라 조건을 기다린다. 스타일 변경은 transition의 프레임을 거쳐야 계산값에 나타난다. `global.css`의 reduced motion 규칙은 `transition-duration`만 0.01ms로 바꾸므로 기본값 `transition-property: all`과 합쳐져 모든 속성의 변경이 transition을 거친다. 그래서 탭 클릭, 포인터, 포커스, 검색 뒤의 모든 측정 전에 `contrast-page.mjs`의 `stylesSettled`가 끝이 있는 애니메이션이 모두 끝나기를 기다린다. 30초 안에 끝나지 않으면 실패한다. 고정 시간을 기다리면 부하가 걸렸을 때 옛 잉크를 읽고, `color-mix` 토큰의 진행 중 값은 `oklab()`이라 `parse`가 읽지 못해 그 요소나 바탕을 건너뛴다.

`--json` 보고서의 `passes`(사이트), `chromePasses`(갤러리 머리글 등), 테마별 `passes`(갤러리 페이지)에 패스별 측정 수가 있다. 같은 `dist`의 두 실행은 이 값이 같아야 한다. `themes.<theme>.chromeRows`에는 `below`와 `mismatch` 배열이 있고, 각 기록의 `row`에 행 ID가 있다.

브라우저는 `CHROMIUM_PATH`, Playwright 캐시의 Chromium, `/snap/bin/chromium` 순으로 찾는다. 의존성은 `playwright-core`뿐이라 `npm ci`는 브라우저를 받지 않는다. 로컬에서는 `npx playwright-core install chromium`으로 한 번 받는다. CI에서는 `design.yml`이 빌드 뒤 `npx playwright-core install --with-deps chromium`으로 `playwright-core`와 맞는 Chromium을 받아 이 검사를 실행한다.

### Stage 안쪽 잘림 측정

`npm run stage-clip`은 갤러리 표본 틀(`Stage`) 안에서 내용이 잘리는 상자를 390px와 1440px 폭에서 잰다. 통과 기준이 없는 측정 도구라 잘림이 있어도 종료 코드는 0이고, CI에서는 폭 대조와 요약 표의 시험([`scripts/stage-clip.test.mjs`](../../scripts/stage-clip.test.mjs))만 돌린다. 빌드 머신에서 `npm run build` 뒤에 실행한다.

- 재는 것: `Stage` 자손 중 `overflow`가 `hidden`이나 `clip`인 축에서 내용이 상자보다 1px 넘게 큰 요소다. 축마다 따로 판정하므로 스크롤되는 축의 넘침은 세지 않는다. `Stage` 자체의 가로 스크롤도 세지 않는다([`scripts/stage-clip.mjs`](../../scripts/stage-clip.mjs)의 `measureStageClips()`).
- 조건: 기본 언어 경로의 갤러리 페이지 전부를 Mocha로 연다. `?audit=1`을 붙여 모든 `Stage`를 한 번에 그린다. 토큰 페이지는 재지 않는다.
- 출력: 기본은 JSON 줄이다. 폭과 페이지마다 `Stage` 수와 잘림 수를 적은 줄이 하나씩 있고 잘림마다 한 줄이 이어진다. `--summary`는 두 폭을 나란히 놓은 표를 낸다. `kind 390/1440` 열은 잘림의 종류를 폭마다 `box`, `ellipsis`(말줄임 텍스트), `tiny`(1px 이하 상자)로 적고, `nested 390/1440` 열은 같은 `Stage`의 다른 잘림 상자 안에 있는지를 폭마다 `nested`나 `no`로 적는다. 두 열 모두 그 폭에 잘림이 없으면 `-`로 적는다. 한 폭이라도 `box`인 쌍은 이 표에 줄로 나온다. 말줄임 텍스트와 1px 이하 상자는 폭마다 그 폭의 종류로 `Stage`별 개수를 내고, `--all`을 더하면 개수 대신 모든 쌍을 줄로 낸다. `--page <키>`는 한 페이지만 재고, `--out <파일>`은 JSON 줄을 파일에도 쓴다.
- 분류 후보(`pairClips()`): 두 폭의 값이 같으면 `same`으로, 앱도 똑같이 자르는 상자일 수 있다. 390px에만 있거나 390px에서 더 크면 `narrow`로, 좁은 `Stage`에서 표본 틀이 눌린 것일 수 있다. 1440px에만 있거나 더 크면 `wide`다. 어느 쪽인지는 표본 소스를 읽어 확정한다.
- 종료 코드: 페이지 오류가 있거나 페이지가 안정되지 않으면 1, 인자가 틀렸거나 빌드가 없으면 2다.

### vendor 검사

`vendor/`는 Tasty UI 디자인의 정본이다. 디자인 변경은 디자이너 Claude 세션이
이 폴더를 고쳐 커밋한다. 절차와 규칙은 [`CLAUDE.md`](../../CLAUDE.md)의 "갤러리" 절과
[`vendor/README.md`](../../vendor/README.md)에 있고, 변경 기록은 커밋 이력이다. Tasty 본체가 이 레포의 어느 커밋을
따르는지는 [Tasty 레포](https://github.com/tasty-terminal/tasty)가 기록한다.

`design.yml`은 버전 태그(`v*`) push와 수동 실행 때 다음 순서로 실행한다. Python 설정 뒤 토큰 계층과 JSON을 빌드 전에 검사한다.

- `test_verify_token_tiers.py`와 `test_gen_tokens_json.py`를 실행한 뒤 [`verify_token_tiers.py`](../../scripts/design-tokens/verify_token_tiers.py)로 세 토큰 CSS 파일에서 기계로 판정할 수 있는 계층 규칙만 검사하며,
  합성 값의 재료와 토큰의 의미는 리뷰에서 판단한다.
  변수 함수 표기와 토큰 이름 문법은 별개의 규칙이며, 세부 기준은 [`vendor/TOKENS.md`의 Adding a token](../../vendor/TOKENS.md#adding-a-token)과 검사기 docstring에 있다.
- `scripts/design-tokens/gen_tokens_json.py`로 `vendor/tokens/tasty.tokens.json`을 다시 만들고 `git diff --exit-code`로 커밋된 파일과 차이가 없는지 확인한다. 이어 `scripts/design-tokens/verify_tokens_json.py`로 이름, 값, 별칭, Latte 값과 CSS에서 추론한 `$type`을 대조한다. 최상위 `$description` 한 필드를 제외하면 JSON은 손으로 고치지 않는다.
- `test_verify_ground_ink_tokens.py`로 바탕·잉크 토큰 목록 대조 스크립트를 시험한 뒤 렌더링 대비 검사 스크립트의 단위 시험을 실행한다. 로컬에서도 [Design 워크플로](../../.github/workflows/design.yml#L59-L60)와 같은 파일 목록을 `node --test`에 명시한다. 인자 없는 `node --test`는 종료 경로 시험(Linux 전용), 브라우저 임시 폴더 시험(Linux 전용), 배너 더보기 메뉴 시험, 모션 감소 설정의 팝업 키 입력 시험, 랜딩 사이드바 서랍 시험, 대비 측정 브라우저 시험도 자동으로 찾아 실행하므로 빌드 결과(`dist`)와 Chromium이 필요하다.
- `check-size-primitives.test.mjs`를 실행한 뒤 [`check-size-primitives.mjs`](../../scripts/check-size-primitives.mjs)로 `vendor/gallery`·`vendor/ui_kits`·`vendor/components`의 소스에서 size primitive를 직접 쓴 줄(`var(--tasty-size-<숫자>`와 `` var(--tasty-size-${…} ``)을 파일별로 세어 기준선 `scripts/size-primitives.baseline.json`과 대조한다.
  - 기준선보다 늘면 실패한다. 줄어도 `npm run check-size-primitives -- --update`로 기준선을 낮출 때까지 실패한다. `--update`는 기준선을 올리거나 파일을 더하지 않는다.
  - 토큰 이름을 다른 꼴로 조립한 것(`` `var(--tasty-${token})` ``)과 숫자 literal은 보지 못한다.
- `npm ci`와 `npm run build`를 실행한다. 빌드 직후 `node --test scripts/contrast-cli.test.mjs`를 별도 단계로 실행한다. 이 시험은 Linux 전용이며 `/proc`를 읽고 `mkfifo`로 FIFO를 만든다. 이어 Chromium을 설치하고 `npm run check-contrast`를 실행한다(위 "렌더링 대비 검사").
- Chromium에서 작은 HTML을 측정하는 시험은 `scan()`·`measureMarks()`·`measureRows()`·`measureGallery()`·`recordAlts()`·`measurePointer()`·`recordReading()`·`walkFocus()`·`ringClip()`·`ringBand()`를 검증한다. [contrast-browser.test.mjs](../../scripts/contrast-browser.test.mjs)
- `scripts/design-tokens/verify_ground_ink_tokens.py`로 `vendor/tokens/ground-ink-rules.json`의 토큰 목록을 토큰 CSS와 대조한다.
- `npm run check-tokens-copy`로 `vendor/tokens.css`가 되풀이하는 1단계 값이 `vendor/tokens/primitives.css`와 같은지 확인한다.
- `npm run check-icons`로 `vendor/icons/*.svg`와 `vendor/components/core/Icon.jsx`가 같은 글리프를 그리는지 원문을 비교한다.
- 배너 더보기 메뉴 단계는 워크플로가 취소되지 않았고 Chromium 설치에 성공했으면 앞 검사가 실패해도 [`scripts/banner-more.test.mjs`](../../scripts/banner-more.test.mjs)를 3분 제한으로 실행한다. 빌드된 갤러리에서 한 JS 작업 안에 트리거의 `click()`을 두 번 호출하거나, 다른 컨트롤에서 누른 Space를 트리거에서 뗄 때 문서의 `keyup` 핸들러에서 트리거의 `click()`을 0·1·2회 호출해 메뉴 토글을 확인한다. 포인터 시험은 열린 메뉴의 트리거를 눌러 닫는 동작, 트리거와 터미널 본문에서 각각 뗄 때의 메뉴 상태, 다시 열릴 때의 포커스를 확인한다. 키와 포커스 시험은 다음을 확인한다.
  - 메뉴를 연 첫 프레임에서 메뉴는 focused, 터미널은 unfocused로 그려진다.
  - 키를 놓은 메뉴에서는 Tab으로 행에 들어가도 행에 keyboard-active 표시가 생기지 않는다.
  - 메뉴가 키를 쥔 동안에는 포커스가 카드 밖에 있어도 Esc가 메뉴를 닫는다.
  - 사이트의 검색 결과, 언어 메뉴, 서랍이 열려 있으면 첫 Esc는 그것만 닫고 다음 Esc가 메뉴를 닫는다. 검색 결과는 포커스가 검색 입력에 있을 때와 결과 링크에 있을 때를 모두 확인한다.
  - 눌린 채인 Esc의 반복은 메뉴를 닫지 않는다. 위 층을 닫은 Esc를 떼고 새로 눌러야 메뉴가 닫힌다.
- 다음 단계는 같은 조건과 3분 제한으로 [`scripts/reduce-keys.test.mjs`](../../scripts/reduce-keys.test.mjs)를 실행한다. 모션 감소 설정을 켠 상태와 기본 상태에서 Tools 메뉴를 열었을 때의 포커스와 첫 ↓ 입력, 갤러리 방 크기가 바뀔 때의 메뉴 크기 조정을 확인한다. 모션 감소 설정에서는 메뉴가 포커스를 받는 순간의 ↓ 입력과 Columns 선택기의 첫 Tab·Esc 동작도 확인한다. 세부 판정은 시험 파일에 있다.
  랜딩 검색의 포커스는 [`searchCloseFocus`](../../scripts/reduce-keys.test.mjs#L203)와 [`searchTabFocus`](../../scripts/reduce-keys.test.mjs#L263)에서 확인한다.
- 다음 단계는 같은 조건과 3분 제한으로 [`scripts/menu-submenu.test.mjs`](../../scripts/menu-submenu.test.mjs)를 실행한다. 갤러리의 실제 메뉴에서 서브메뉴가 포인터·클릭·키로 열리고 접히는 동작과 창 가장자리에서의 위치를 확인한다. 세부 판정은 시험 파일에 있다.
- 다음 단계는 같은 조건과 5분 제한으로 [`scripts/tooltip-live.test.mjs`](../../scripts/tooltip-live.test.mjs)를 실행한다. 갤러리의 실제 툴팁이 크기가 바뀌면 다시 놓이는지, 앵커가 가려지면 페이드 없이 닫히는지, 스크롤로 앵커가 포인터 밑에 오면 열리는지, Stage 안의 강제 툴팁이 왼쪽으로 넘치지 않는지 확인한다. 세부 판정은 시험 파일에 있다.
- 다음 단계는 같은 조건과 3분 제한으로 [`scripts/plugins-add.test.mjs`](../../scripts/plugins-add.test.mjs)를 실행한다. 갤러리의 플러그인 창에서 취소 버튼이 보이는 조건, 취소 뒤의 포커스, 액션 바 높이, 헤더 닫기 버튼의 두 상태를 확인한다. 세부 판정은 시험 파일에 있다.
- 마지막 단계는 같은 조건과 5분 제한으로 [`scripts/landing-drawer.test.mjs`](../../scripts/landing-drawer.test.mjs)를 실행한다. 700px 이하 랜딩 창의 사이드바 서랍을 확인한다. 세부 판정은 시험 파일에 있다.
  키 포커스를 가진 팝업 아래 랜딩 창의 그림은 [`popupKeyFocus`](../../scripts/landing-drawer.test.mjs#L1326)와 [`searchUnderWindow`](../../scripts/landing-drawer.test.mjs#L1360)에서, 검색 바와 그 터미널의 키 포커스 그림은 [`searchKeyFocus`](../../scripts/landing-drawer.test.mjs#L1397)에서 확인한다.
- 여섯 브라우저 시험은 정적 서버와 Chromium 탐색에 [`scripts/lib/browser-test.mjs`](../../scripts/lib/browser-test.mjs)를 함께 쓴다.
- 대비 검사와 브라우저 시험, 공유 이미지 렌더러는 Chromium을 [`scripts/lib/browser-launch.mjs`](../../scripts/lib/browser-launch.mjs)의 `launchBrowser`로 띄운다. 이 도우미가 실행마다 임시 폴더를 만들고 프로세스가 끝날 때 지운다. 지원 범위와 동작은 파일 머리 주석에 있다.
  실행이 끝나는 경우마다 임시 폴더에 남는 것이 없는지는 [`scripts/browser-temp.test.mjs`](../../scripts/browser-temp.test.mjs)가 확인한다. `design.yml`은 이 시험을 `design-source`의 20분 제한에 넣지 않으려고 별도 job `browser-temp`에서 빌드와 Chromium 설치 뒤 5분 제한으로 실행한다.

## 빌드

```bash
npm install          # 최초 1 회

npm run build        # astro build --force -> dist/
npm run dev          # 개발 서버
npm run preview      # 빌드 결과 확인
npm run check-links     # 빌드 결과의 내부 링크·앵커 검사
npm run check-sitemap   # 빌드 결과의 공개 페이지와 sitemap.xml 대조
npm run check-contrast  # 빌드 결과의 갤러리·사이트 페이지 렌더링 대비 검사
npm run check-icons     # vendor 아이콘 파일과 Icon 컴포넌트의 글리프 대조
npm run check-tokens-copy  # vendor/tokens.css의 1단계 값과 primitives.css 대조
npm run check-size-primitives  # vendor 소스의 size primitive 직접 사용과 기준선 대조
npm run check-translations -- en ja zh  # 번역 가이드와 한국어 원본의 구조 대조 (아래 "번역 구조 검사")

# 번역 파일에 원본 해시 스탬프 (아래 "번역 모델")
npm run stamp content/en/index.md
```

## URL 구조

| 경로 | 내용 |
|------|------|
| `/` · `/ko/` · `/ja/` · `/zh/` | 영어, 한국어, 일본어, 중국어 간체 랜딩. 라우트는 `src/pages/[...locale]/index.astro` 하나다 |
| `/guide/**` | 영어 가이드. `content/en/**.md` 를 발행한다. 파일이 없으면 빌드가 실패한다 |
| `/ko/guide/**` | 한국어 가이드 (`content/**.md`, canonical) |
| `/ja/guide/**` · `/zh/guide/**` | 일본어, 중국어 간체 가이드. `content/ja/**.md`, `content/zh/**.md` 를 발행한다. 파일이 없으면 빌드가 실패한다 |
| `/privacy/` · `/ko/privacy/` · `/ja/privacy/` · `/zh/privacy/` | 개인정보 안내. 구성은 `src/components/Privacy.astro`, 문구는 사전의 `privacy`에 있고 푸터에서 연결한다 |
| `/design/` · `/<언어>/design/` | 디자인 구역 안내. 제목·소개·안내는 경로의 언어로 나오고, 디자인 가이드가 영어 전용이라는 안내(`.note--untranslated`)를 제목 아래에 둔다. 왼쪽 메뉴는 영어다 |
| `/design/tokens/` · `/<언어>/design/tokens/` | 3티어 토큰 표본(`vendor/gallery/tokens/`). `client:load` 없이 정적으로 그려 토큰 JSON을 브라우저로 보내지 않는다. 내용은 영어 고정이다. 기본 언어 경로만 색인하고 sitemap에 넣는다. 다른 언어 경로는 `noindex, follow`다 |
| `/design/gallery/**` · `/<언어>/design/gallery/**` | 레퍼런스 갤러리 15 페이지. 머리글, 푸터, 검색, 언어 전환은 경로의 언어이고 내용은 영어 고정이며 표본은 같은 소스다. 모든 언어 경로를 `noindex, follow`로 색인에서 빼고 sitemap에도 넣지 않는다 |
| `/fonts/D2Coding-ligature-Regular.ttf` · `/fonts/D2Coding-ligature-Bold.ttf` · `/fonts/D2Coding-OFL.txt` | D2Coding 원본 글꼴과 OFL 전문(`public/fonts/`). 페이지가 아니므로 sitemap에 넣지 않는다. 푸터의 고지가 OFL 전문으로 연결한다. 아래 "D2Coding 글꼴 파일" 참고 |
| `/icons/LICENSE-lucide.txt` · `/icons/LICENSE-feather.txt` | Lucide의 ISC 라이선스와 Feather의 MIT 라이선스 전문(`public/icons/`). 푸터의 아이콘 고지가 두 파일로 연결한다. 글꼴 파일과 마찬가지로 sitemap에 넣지 않는다. 아래 "Lucide 아이콘 라이선스 파일" 참고 |
| `/robots.txt` | 전체 허용과 `Sitemap:` 줄. `Disallow`를 넣지 않는다. 막으면 크롤러가 갤러리의 `noindex`를 읽지 못한다 |
| `/sitemap.xml` | 랜딩, 가이드, privacy의 모든 언어와 색인 대상인 디자인 페이지. 언어는 언어 목록 하나에서 읽는다. 랜딩과 privacy의 경로는 언어 행에, 가이드와 디자인은 `buildPages`와 `DESIGN_PAGES`에 있어 페이지를 추가하면 자동으로 들어간다. 디자인 페이지는 `indexed` 값으로 정해진다. 갤러리는 넣지 않는다. `lastmod`, `changefreq`, `priority`는 정확한 값을 얻을 근거가 없어 넣지 않는다. `npm run check-sitemap`이 빌드된 HTML 중 `<head>`에 `noindex`가 없는 페이지(`404.html` 제외)를 공개 페이지로 보고 `<loc>`와 대조한다. 빠진 공개 페이지, 없는 페이지나 `noindex` 페이지를 가리키는 `<loc>`, 중복, 비어 있거나 없는 sitemap은 실패다 |
| `/search-index.json` (en) · `/search-index.ko.json` · `/search-index.ja.json` · `/search-index.zh.json` | 검색 인덱스. 파일 이름은 언어 행의 `searchIndex`이고 라우트는 `src/pages/[searchIndex].ts` 하나다. 페이지마다 제목·섹션과 본문 앞 600자를 싣는다(`src/lib/search.ts`). 찾기는 부분 일치라 띄어쓰기 없는 일본어와 중국어도 찾는다. 입력기가 조합 중인 키는 검색 상자가 처리하지 않는다. 코드 블록과 HTML 태그는 빼고, 인라인 코드는 글자로 남기며, 단어 안의 하이픈은 지워지지 않아 `task-await` 같은 명령 이름이 입력한 그대로 맞는다. 명령 이름으로 찾게 하려면 그 이름을 제목이나 첫 문단에 쓴다 |

### 배포 경로 (base)

사이트는 GitHub Pages의 커스텀 도메인 `https://tasty.zilhak.org/`의 **루트**에서 서빙한다. 도메인은
저장소의 Pages 설정에 지정하며, Actions로 배포하므로 `CNAME` 파일을 두지 않는다. 경로 접두사는
[`src/lib/base.mjs`](../../src/lib/base.mjs) **한 곳에만** 적고(현재 빈 문자열), 나머지는
전부 거기서 파생한다.

| 소비자 | 어떻게 받는가 |
|--------|---------------|
| 페이지·컴포넌트의 모든 내부 링크 | `astro.config.mjs` 의 `base` → `import.meta.env.BASE_URL` → `src/lib/site.ts` 의 `url()` |
| 개발 서버 | 같은 `base` — `astro dev` 도 그 경로 아래에 마운트한다. **로컬과 배포가 같은 값으로 돈다** |
| 마크다운 파이프라인의 다이어그램 | 직접 주입받는다. Astro 설정에서 로드돼 `BASE_URL` 이 닿지 않는 컨텍스트라 그 경계에서 한 번 적용한다 |
| `npm run check-links` | 직접 import 한다. 여기서 base 를 모르면 배포가 못 여는 링크를 통과시킨다 |
| 킷·갤러리 모듈 | `import.meta.env.BASE_URL` 을 읽는 `BASE` 상수를 파일 머리에 둔다 |

**어떤 경로도 두 번 적지 않는다.** 도메인 루트가 아닌 경로로 옮기면 `base.mjs` 의 값만 바꾼다.

기본 URL과 랜딩 `/`는 영어로 제공한다.
정본이 한국어인 것과는 별개다 — 작성은 한국어로, 노출 기본은 영어로.

랜딩 `/`는 첫 화면을 그리기 전에 언어를 판단한다(`src/pages/[...locale]/index.astro`).
언어 전환으로 고른 값(`localStorage`의 `tasty-lang`)이 있으면 그 값을, 없으면 `navigator.language`를 소문자로 바꿔
언어 행의 `browserMatch`와 대조하고 맞는 행의 랜딩으로 이동한다. 기본 언어 행에는 이 값이 없어 저장값 `en`은 그 자리에 머문다.
간체 태그(`zh`, `zh-CN`, `zh-SG`, `zh-Hans`)는 `/zh/`로 가고 번체 태그(`zh-TW`, `zh-HK`, `zh-MO`, `zh-Hant`)는 맞는 행이 없어 영어 랜딩에 남는다. 다른 페이지는 이동하지 않아 공유한 링크가 그 언어로 열린다. JS가 꺼져 있으면
영어 랜딩이 그대로 보인다. 페이지마다 `Base.astro`가 자기 주소를 `canonical`과 `og:url`로 알리고, 언어가 나뉜 페이지는
언어별 주소를 `hreflang`과 `og:locale:alternate`로 함께 알린다. 호출하는 쪽은 언어 코드별 경로 맵 `hrefs`를 넘기고, 언어 전환은 언어 목록 순서대로 맵에 있는 언어를 보여 준다. 번역되지 않은 디자인 페이지(토큰, 갤러리)는 내용이 같은 영어라 다른 언어판이 없으므로
`announceLanguages={false}`로 `hreflang`과 `og:locale:alternate`를 내지 않고, 언어 전환은 그대로 보여 준다. `x-default`는 기본 언어의 경로다. 절대 주소는 `src/lib/site.ts`의 `absolute()`가 `src/lib/base.mjs`의 `SITE`로 만든다.
언어 목록은 `src/lib/langs.mjs`에 있다. 언어마다 코드, 경로 접두어, 언어 전환에 보일 그 언어의 이름, `og:locale` 값, 랜딩·가이드·개인정보 경로, 첫 페이지 이동 대상 `browserMatch`, 검색 색인 파일, 공유 이미지 경로를 한 행에 적고, 기본 언어를 `DEFAULT_LANG`으로 내보낸다. 행에는 번역 폴더 `contentDir`도 있다. 한국어 정본은 `null`이다. 코드에서 언어 코드를 비교하지 않고 행의 값을 읽으며, 주소와 언어 코드가 다를 수 있으므로 `code`로 경로를 만들지 않는다(`code`는 `hreflang`과 `<html lang>`에 나간다). `CANONICAL_LANG`은 정본 언어이고, 모든 언어에 있는 페이지의 `hrefs`는 `hrefsFor`로 목록에서 만든다. `hrefs`에 페이지 언어가 없으면 `Base.astro`가 언어 코드를 담아 실패한다.

### 언어 목록과 사전

문구는 `src/lib/i18n/<언어>.mjs`에 언어당 파일 하나로 둔다. `src/lib/i18n/index.mjs`에 사전을 등록하고, `dictionaryFor`로 읽는다. `stringsFor`와 `copyFor`도 이 사전을 읽는다. 외부 번역 라이브러리는 쓰지 않는다. 사전은 Markdown 처리기(Vite 밖)와 스크립트에서도 읽도록 `.mjs`로 둔다.

`index.mjs`를 import하면 `src/lib/i18n/check.mjs`가 사전을 영어와 대조한다. `npm run build`는 타입을 검사하지 않으므로 타입이 아니라 실행 시 검사로 실패시킨다. 메시지에는 언어 코드와 키 경로가 들어간다.

- 빌드 실패: 빠진 키, 남는 키, 값의 종류 차이, 배열 길이 차이, 자리 표시(`{os}`, `{issues}`) 차이, 빈 값, `chrome.lang`과 언어 코드의 차이, 사전이 없는 언어 행.
- 빈 값 예외: 어순 때문에 빌 수 있는 `landing.titleLead`, `landing.titleAccent`, `landing.titleTail`.
- 언어 행이 아직 없는 사전도 등록하면 대조한다. 번역을 끝낸 뒤 행을 더할 수 있다.
- 없는 언어를 다른 언어로 대체하지 않는다. `langRow`, `dictionaryFor`는 예외를 던진다.
- 사전에 넣지 않는 곳: 영어로 고정한 `src/lib/design.ts`의 `GALLERY_INTROS`, `DESIGN_GROUPS`, `TokenSystem.astro`, `vendor/gallery/`.
- `AppShell`은 `client:load` 섬이다. 섬에서 사전을 import하면 모든 언어 문구가 브라우저로 가므로 현재 언어의 값(`landing.shellDoc`, `landing.shellSidebar` 등)만 props로 넘긴다.
- `privacy`의 본문 값은 HTML로 출력한다.

Astro 내장 i18n은 쓰지 않는다. 7.3.1에서 확인한 결과 `i18n` 설정은 페이지를 만들어 주지 않고(경로는 어차피 `getStaticPaths`가 만든다), `Astro.preferredLocale`은 정적 빌드에서 `undefined`이며, `astro:i18n`은 `scripts/`와 Markdown 처리기에서 읽지 못해 언어 목록이 둘이 된다. `fallback`은 번역이 빠져도 빌드를 통과시켜 위 규칙과 반대다.
`Base.astro`는 언어 행의 `shareImage`로 1200×630 공유 이미지의 절대 주소를 `og:image`로 내고 크기를 `og:image:width`와 `og:image:height`로 함께 알린다. `twitter:card`는 `summary_large_image`다. 새 언어는 자기 이미지가 생기기 전까지 이미 있는 다른 언어의 이미지를 가리키게 한다(`shareImage`는 있는 파일이어야 한다).
네이버 Search Advisor의 사이트 소유 확인 태그(`naver-site-verification`)는 `src/pages/[...locale]/index.astro`의 `head` 슬롯에서 기본 언어일 때만 나가므로 `/`에만 있다.

## 방문자 분석

방문 통계는 Cloudflare Web Analytics로 수집한다. `tasty.zilhak.org`는 프록시를 거치지 않는 DNS 전용
레코드라 자동 삽입이 동작하지 않으므로, 비콘 스크립트를 페이지에 직접 넣는다.

- 스크립트와 사이트 토큰은 `src/components/Analytics.astro` 한 곳에 둔다. 토큰은 발행된 모든
  페이지에 노출되는 공개 값이다.
- `<head>`를 가진 `Base.astro`가 이 컴포넌트를 싣는다. `Design.astro`, `Guide.astro`는 `Base.astro`를 통해 함께 포함된다.
- production 빌드에만 포함되어 `astro dev` 방문은 집계되지 않는다.
- 수집 항목이나 처리 주체가 바뀌면 개인정보 안내(사전의 `privacy`)의 모든 언어 본문과 최종 수정일을 함께 고친다. 앱에 외부 전송 기능을 추가할 때도 안내의 앱 항목을 확인한다.
- 통계는 Cloudflare 대시보드의 Web Analytics에서 본다. 저장소 Insights의 Traffic은 Pages 방문을 집계하지 않는다.

## 콘텐츠 구조

`content/` 의 디렉토리가 사이드바 섹션이고, 페이지 순서는 `src/lib/guide.ts` 의 `ORDER` 가
정한다. 파일 이름 순이 아니다 — 읽을 순서를 배열로 명시한다.

```
content/
  index.md                      가이드 홈
  getting-started/  install · first-look
  using/            workspaces · workflow-layouts · panes-tabs-splits · terminal · files
  customize/        keybindings · settings · themes · scripts
  agents/           cli · background-tasks · claude-codex · tasks · hooks-notifications
  remote/           attach
  plugins/          index
  help/             troubleshooting
  en/               위 트리의 1:1 미러 (번역). 번역 폴더마다 같다
```

- 새 페이지를 추가하면 `ORDER` 에도 넣는다. 빠뜨리면 발행되지 않는다.
- 가이드의 모든 페이지와 번역의 `sh` 코드 블록에 있는 `tasty …` 예시는 이 레포의 `checks/tests/guide_examples_parse.rs`가 Tasty 소스(`.tasty-src`)의 실제 명령 트리로 파싱한다(`checks.yml`). 페이지를 새로 만들어도 따로 등록하지 않는다. 여러 줄에 걸친 명령은 이어 읽고, `이름=$(tasty … | …)`와 파이프는 앞의 `tasty` 명령만 읽는다. 명령 경로·필수 인자·옵션 이름만 확인하며 plugin 명령과, 따옴표 밖에 자리 표시(`<ID>`·`…`·`[--옵션]`)나 그 밖의 셸 문법이 있는 줄은 판정하지 않는다. 문장의 정확성과 실행 결과는 이 검사가 보장하지 않는다.
- 새 디렉토리(섹션)를 만들면 `SECTIONS` 에 디렉토리를, 모든 사전의 `sections` 에 라벨을 추가한다.
  등록되지 않은 디렉토리에 페이지를 두면 빌드가 실패한다.
- 페이지 첫 줄 `# 제목` 이 사이드바 라벨이다 (괄호 · 대시 이후는 잘린다. 전각 괄호 `（`와 전각 대시 `——`, `―`, `－`도 같다).
- `# 제목` 바로 아래 문단의 첫 문장이 그 페이지의 검색 · 공유 설명(`description`, `og:description`)이다(`src/lib/guide.ts`의 `descriptionOf`). 문장 끝은 `.`, `!`, `?` 뒤의 공백이나 전각 `。`, `！`, `？`다. 첫 문장은 페이지를 혼자서 설명하게 쓴다.

### 집필 규칙

독자는 **설치해서 쓰는 사람**이다. 다음은 가이드에 넣지 않는다: 소스 경로 · IPC 메서드
이름(CLI 명령으로 대신) · 내부 타입명 · Status/주체 같은 명세 머리 항목 · 수용 기준 · 구현 히스토리 ·
개발 문서(이 레포와 Tasty 레포의 `docs/`)로의 링크. 메뉴 · 버튼 · 설정 항목은 Tasty 레포 `lang/ko.toml` 의 실제 라벨을 쓰고, 처음 등장할 때 영어
라벨을 HTML 주석으로 붙인다(`**설정** <!-- en: Settings -->`) — 번역이 그대로 쓴다.
확인 못 한 사실은 쓰지 말고 `<!-- TODO verify: … -->` 로 남긴다.

**문체는 합니다체다** — 마이크로소프트 한국어 스타일 가이드를 따른다. 사이트에 나가는 한국어는
가이드 본문도 랜딩 문구도 UI 문자열도 전부 `합니다` / `합니다체` 로 끝맺고, 사용자에게 시키는
문장은 `하십시오` 가 아니라 `하세요` 로 쓴다. 명사에 `수행` · `실행` · `제공` 을 붙이는 번역투는
동사로 푼다(`개요를 제공합니다` → `설명합니다`). 표 셀이나 목록의 명사구 조각은 그대로 둔다 —
종결어미가 있는 완전한 문장에만 해당한다. 이 레포의 `docs/`(개발 문서와 기획서)는 이 규칙 밖이며 한다체로
쓴다(독자가 다르다).

## 번역 모델

한국어(`content/`)가 canonical 이고 나머지 언어는 번역이다. 번역 폴더는 언어 행의 `contentDir`이 정한다(`content/en/`).

- **경로 1:1** — `content/<번역 폴더>/<rel>` 이 `content/<rel>` 을 그대로 미러한다.
- **빠진 번역** — 언어 행의 `contentDir` 폴더에 번역 파일이 없으면 빌드가 언어와 파일 경로를 담아 실패한다.
  한국어 본문으로 대체하지 않는다. 오래된 번역(아래 스탬프)은 실패가 아니라 안내만 낸다. 실패로 만들면 한국어 가이드를 고칠 때마다 빌드가 막히기 때문이다.
- **스탬프** — 번역 파일 첫 줄에 원본의 내용 해시를 박는다:

  ```
  <!-- source-hash: 90acc4edaa45 -->
  # Tasty guide
  ```

  원본이 바뀌어 해시가 달라지면 그 페이지에 "원문보다 오래됐습니다" 배너가 뜬다.
  스탬프가 없는 번역은 stale 로 본다.
- **링크 경로는 원본과 동일하게, 앵커는 그 언어 제목의 slug 로 쓴다.** 번역 페이지의 상대 링크는
  같은 트리 안에서 원본과 같은 모양으로 해석되므로 파일 경로는 그대로 둔다. 반면 `#앵커` 는 제목 텍스트에서
  만들어지므로 번역된 페이지의 앵커는 그 언어의 slug 다(`install.md#설치-위치` → `install.md#install-locations`).
  `npm run check-links` 가 언어별 산출 트리에서 모든 `#앵커` 의 존재를 검사해 없으면 깨진
  링크로 집계한다.
- **고아 번역** — 대응하는 한국어 원본이 없는 번역 파일은 발행되지 않는다(빌드는 경고 없이 뺀다 — 빌드는 `ORDER` 만 돈다). `npm run check-translations` 는 이를 실패로 낸다.
- **행이 없는 번역 폴더** — 번역 파일은 언어 행보다 먼저 들어온다. 행이 없는 폴더는 발행되지 않는다(`buildPages`와 경로는 행만 읽는다). 글로브 로더는 이 파일도 렌더링하지만 결과를 쓰는 페이지가 없다. 폴더 안 상대 링크는 행이 없어도 같은 값이고, 그림 라벨은 행이 생기기 전까지 정본 언어로 그려진다. 언어 목록은 `langs.mjs` 하나뿐이고, 행이 없는 폴더는 도구의 명령줄에서 이름을 댄다.

### 번역 절차

```bash
# 1. 원본을 같은 상대경로에 번역해 쓴다 (링크 경로는 그대로, 앵커는 영어 slug)
$EDITOR content/en/using/terminal.md

# 2. 스탬프를 찍는다 (첫 줄에 삽입하거나, 이미 있으면 갱신)
npm run stamp content/en/using/terminal.md

# 언어 행이 아직 없는 폴더는 이름을 댄다. 이름을 대지 않은 폴더는 실패한다
npm run stamp -- --tree ja content/ja/using/terminal.md

# 3. 구조를 대조한다
npm run check-translations -- ja
```

`npm run stamp` 는 **번역을 실제로 손본 직후에만** 실행한다. 갱신 없이 스탬프만 찍으면 stale 표시만
사라지고 내용은 어긋난 채 남는다.

### 번역 구조 검사

`npm run check-translations`(`scripts/check-translations.mjs`)는 번역 폴더를 한국어 원본과 페이지별로 대조한다. 폴더를 인자로 받고 인자가 없으면 언어 행에서 읽는다. 문장의 뜻은 재지 못한다.

| 규칙 | 실패 조건 |
|---|---|
| `files` | 파일 집합이 `ORDER`와 다르다 |
| `headings` | 제목 수나 깊이의 순서가 다르다 |
| `fences` | 코드 펜스 수나 언어의 순서가 다르다 |
| `commands` | 코드 펜스 안의 `tasty ...` 줄이 다르다. `#` 뒤 주석은 뺀다. 원본에서 한글이 든 따옴표 값, `<자리 표시>`, 낱말은 예시 글이라 번역할 수 있다 |
| `links` | 링크 대상 경로(앵커 제외)의 묶음이 다르다. 순서는 보지 않는다 |
| `diagrams` | `tasty-diagram` 표식의 이름이나 순서가 다르다 |
| `labels` | 언어 행의 `code`가 `en`이면 원본의 `<!-- en: ... -->` 값이 영어 본문에 없다. 마크다운 서식은 걷고 `{n}` 같은 중괄호 자리 표시는 임의의 값과 맞춘다. 다른 언어는 주석 값의 집합이 다르다 |
| `stamp` | 스탬프가 없거나 원본 해시와 다르다 |
| `hangul` | 한글이 남아 있다. 앱 언어 이름 `한국어`와 앱의 한국어 표시 예시는 스크립트의 `ALLOWED_HANGUL`에 적어 뺀다 |
| `kana` | `zh` 폴더에 가나가 있다 |

`zh` 폴더에서 GB2312 밖의 한자는 번체 후보로 출력하며 실패가 아니다. 근사이므로 사람이 본다.

영어 번역은 라벨 주석을 싣지 않고 본문에 영어 라벨을 그대로 쓴다. CI는 `en`, `ja`, `zh`를 모두 판정한다.

`--counts`는 규칙별 수만 내고 항상 0으로 끝난다. `--skip-missing`은 없는 폴더를 건너뛴다.

### 언어를 더할 때 고칠 곳

- `src/lib/i18n/`: 사전을 쓰고 `index.mjs`에 등록한다.
- `content/<폴더>/`: 번역 파일을 넣고 스탬프를 찍는다.
- `checks/src/lib.rs`의 `TRANSLATION_DIRS`: Rust는 `langs.mjs`를 실행하지 못해 폴더 이름을 여기 적는다. 새 폴더를 빠뜨리면 번역이 한국어 원본으로 읽혀 "이름이 가이드에 있는가" 검사가 약해진다. 언어 행의 `contentDir`이 여기 없으면 시험이 실패한다. 행 없이 들어온 폴더는 이 시험이 잡지 못하므로 파일을 넣기 전에 먼저 고친다.
- `checks/tests/guide_examples_parse.rs`의 `MAY_BE_ABSENT`: 번역이 들어오는 동안만 쓴다. 행을 더할 때 비운다.
- `.github/workflows/pages.yml`의 `check-translations` 줄: 폴더 이름. 파일을 행보다 먼저 넣는 동안만 `--skip-missing`을 쓰고 행을 더할 때 뺀다.
- `src/lib/langs.mjs`: 번역 파일과 경로가 준비된 뒤 마지막에 행을 더한다.

**콘텐츠의 내부 링크는 상대경로로 쓴다.** hast 플러그인이 그것을 라우트로 바꾸고, 그 라우트는
`src/lib/site.ts` 의 `url()` 을 통해 설정된 base 를 반영한다.

## 문서 변환 규칙

원본 마크다운은 고치지 않는다. 변환은 전부 렌더 단계 — Astro 7 의 기본 마크다운 처리기인
Sätteri 의 hast 플러그인(`src/lib/satteri-*.mjs`)에서 일어난다.

| 원본 | 산출 |
|------|------|
| `content/` 안의 `*.md` 링크 | 대응하는 라우트 (파일 깊이가 아니라 **라우트 깊이** 기준의 상대경로) |
| 콘텐츠 트리를 벗어나는 링크 (`../../../CHANGELOG.md`) | GitHub blob URL |
| 존재하지 않는 대상 · 없는 `#앵커` | `npm run check-links` 가 집계한다 |
| `##` · `###` | 우측 목차 + 앵커. slug 는 GitHub 규칙(한글 보존) |
| 표 | 가로 스크롤 컨테이너로 감싼다 |
| 코드 펜스 | Shiki 가 하이라이팅한다 — 색은 토큰이 정한다 |
| `<!-- tasty-diagram: <이름> -->` + 다음 코드 블록 | 그 블록을 킷 컴포넌트로 그린 다이어그램으로 교체 |

## 테마

**사이트는 색을 정의하지 않는다.** 팔레트는 `vendor/tokens/` 에서 오고, 그것이
앱 UI 킷이 렌더하는 것과 같은 원본이다 ([`vendor/README.md`](../../vendor/README.md)).
`src/styles/tokens.css`가 tier 순서(`primitives` → `semantic` → `components` → `base`)로 `vendor/` 토큰을 import하고, 레이아웃이 사이트 스타일보다 **먼저** import 한다.

- 테마 이름은 앱의 것을 그대로 쓴다 — **mocha**(다크, 기본) · **latte**(라이트).
  latte 만 `data-theme="latte"` 를 달고, mocha 는 속성 없는 `:root` 다.
- 코드 하이라이팅도 같은 토큰(`--tasty-color-mauve` · `-green` · `-peach` …)을
  참조하므로 테마 토글에 함께 반응한다.
- 색은 모두 vendor 토큰을 쓴다. **치수(간격·크기·반경)는 출처에 따라 두 척도로 나뉜다.**
  vendor 스케일은 앱 chrome 용이라(14px UI 상한, 조밀한 4/8/12 간격) 웹 본문에 그대로 쓰면
  읽히지 않기 때문이다.

선택은 `localStorage` 에 남고(`tasty-theme`), 저장값이 없으면 OS나 브라우저 설정과 상관없이
mocha 로 시작한다. 첫 페인트 전에 인라인 스크립트가 적용해 깜빡임이 없다. 옛 빌드가 저장한
`"light"` · `"dark"` 도 그대로 해석된다.

### 치수 척도의 두 출처

판정 단위는 파일이 아니라 **규칙(선택자 블록)** 이다. 한 파일에 두 출처가 섞이면 규칙마다
판정하고, 한 규칙 안에서 출처가 갈리는 선언이 있으면 그 선언만 따로 판정한다. 물음은 하나다 — *Design System 이 킷에서 이 값을 바꾸면 이 규칙도 따라 바뀌어야
하는가.* 그렇다면 Design System 출처, 아니면 사이트 독자다.

| 출처 | 대상 | 쓰는 척도 |
|------|------|-----------|
| Design System | `vendor/` 정본과 거기서 파생한 파일(`kit.css` · `tokens.css` · 갤러리). 사이트 스타일시트 안에서는 킷 컴포넌트가 그리는 앱 화면을 재현하거나 그 값을 그대로 옮기는 규칙 — 랜딩·가이드의 제품 창 chrome(`app-shell.css` 의 `.shell` · `.shell__*` · `.shell-overlays*`), 킷 창 크기를 옮긴 Settings 무대(`.anat-settings__stage`), 디자인 구역의 머리 부분(`design.css`의 `.design-head`, `.ds-group`의 글꼴과 제목) | Design System 토큰 `--tasty-*` 의 semantic 층(`--tasty-space-*`, `--tasty-radius*`, `--tasty-font-size-<역할>` …). 토큰 파일 머리말대로 primitive(`--tasty-size-N` 등)는 직접 읽지 않는다 |
| 사이트 독자 | 사이트가 스스로 디자인한 것 — 페이지 레이아웃, 헤더 · 사이드바 · 목차, 본문 타이포그래피(`global.css`), 랜딩 섹션과 제품 창을 감싸는 카드(`landing.css` 의 `.window` 포함), 디자인 구역의 페이지 배치(`design.css`), 가이드 그림의 영역 라벨(`.anat*`)과 배치(`.workflow-diagram*`) | 사이트 척도 — 간격 `--sp-1`(4px) ~ `--sp-24`(96px), 반경 `--radius-sm` · `--radius` · `--radius-lg`, 요소 크기 `--size-control-sm` · `-md` · `-lg`(32 · 36 · 44px)와 `--size-icon-sm` · `-md` · `-lg` · `-xl`(16 · 18 · 20 · 24px), 레이아웃 변수(`--header-h`, 여러 규칙이 함께 쓰는 폭 `--page-max` 1440px · `--landing-max` 1180px 등). `global.css` 의 `:root` 가 정의한다 |

- 선언 단위로 갈리는 경우 — 제품 창을 **페이지에 얼마나 크게 보일지**(`.shell` 의 높이
  `clamp(…, vw, …)`, 가이드 그림의 높이 · 너비)는 킷이 정하지 않는 페이지 배치라 Design System
  출처 규칙 안의 선언이어도 사이트 독자 값으로 본다(hero 높이 clamp, 그림 높이 420 · 400 · 620px, 그림 폭
  820px, 작업 흐름 패인 최소 높이 190px). 반대로 킷이 정한 창 크기를 옮긴 값은 Design System 출처다 —
  Settings 무대는 `--tasty-settings-window-width` · `-height`, 제품 창 토스트의 하단 거리는
  `--tasty-toast-stack-offset-bottom` 을 읽는다.
- 갤러리 표본의 스타일시트(`vendor/gallery/parts/specimen.css`)는 `--tasty-*`만 쓴다. 디자인 구역의 페이지 배치(`src/styles/design.css`)는 사이트 독자 규칙이다.
- primitive 직접 참조 금지는 Design System 출처 규칙의 **치수**에만 적용한다. 색 토큰을 어느 층에서
  읽는지는 이 절이 다루지 않는다.
- 요소 크기 척도는 용도로 나눈다. `--size-control-*` 는 컨트롤의 높이 · 너비다 — `sm` 은 헤더의
  아이콘 버튼 · 언어 전환 · 검색 입력과 검색 아이콘 칸(좁은 화면에서 접힌 검색 폭 포함), `md` 는
  랜딩 기능 카드 칩과 터미널 그림 제목 막대, 언어 목록 줄, `lg` 는 랜딩 CTA 버튼과 좁은 화면·터치 환경의 언어 목록 줄이다. `--size-icon-*` 는 글리프
  크기다 — `sm` 헤더 아이콘 버튼과 검색 돋보기, `md` CTA와 기능 카드 칩, `lg` 플랫폼 줄, `xl`
  브랜드 마크다.
- 척도에 넣지 않는 값은 숫자로 남기고 파일 머리 주석에 그 범주를 적는다 — 글꼴 크기, 선 굵기,
  pill 반경, 그림의 세부인 장식(eyebrow 점 7px · 창 점 10px · 사이드바 스크롤바 8px), 한 곳에서만
  쓰는 레이아웃 폭(검색 기본 폭 220px, 펼친 검색 190px, 640px 이하에서 포커스한 검색칸은 머리글 내용 폭으로 머리글을 덮고 터치 기기에서는 글자 16px, 검색 결과 `min(460px, 82vw)`, 640px 이하에서는 머리글 내용 폭과 같은 화면 고정 위치, 좁은 화면
  사이드바 `min(320px, 86vw)`, 푸터 열 최소 140px). `--sp-*` 는 간격
  척도라 크기 값에 빌려 쓰지 않고, `--size-*` 를 간격에 빌려 쓰지도 않는다.
- 상대 단위(`em` · `rem` · `ch`)인지는 한 물음으로 가른다 — *사용자가 브라우저 글꼴 크기를 키웠을 때
  이 값이 그대로면 글자와 어긋나는가.* 글줄 안에서 글자에 붙은 값(인라인 코드의 안쪽 여백
  `0.15em 0.4em`)과 글줄 길이를 정하는 값(본문 폭 `62ch` · `42em` · `34ch`)은 어긋나므로 상대 단위로
  두고 파일 머리 주석에 그 범주를 적는다. 블록과 블록 사이 간격은 어긋나지 않는다 — 문단 · 목록의
  위아래 여백(`.prose p` 의 `--sp-4`)과 같은 축이라 사이트 척도를 쓴다. 그림의 위아래 여백
  (`.prose img` · `.anat-window` · `.anat-settings` · `.workflow-diagram`)과 그림과 캡션 사이 여백이
  여기에 든다.
- 고른 척도에 대응 값이 없으면 값이 우연히 같은 다른 토큰·변수를 부르지 않고 숫자로 둔 채
  "대응 값 없음" 주석을 단다 — 없는 관계가 생기기 때문이다. Design System 출처인데 토큰이 없으면
  값을 로컬에서 정하지 않고 디자인 요청으로 올린다. 사이트 독자 척도에 필요한 값이 없어도 변수를
  즉석에서 만들지 않는다.
- 미디어 쿼리와 컨테이너 쿼리의 **조건**은 숫자로 남긴다. media feature 는 custom property 를
  읽지 못한다(`@media (max-width: var(--x))` 는 파싱되지 않는다). 블록 안의 선언은 위 규칙을 따른다.

## D2Coding 글꼴 파일

`public/fonts/`에 Tasty 앱이 쓰는 D2Coding ligature 원본 TTF 두 개와 SIL Open Font License 1.1 전문을 둔다. 빌드는 이 폴더를 같은 이름으로 복사하므로 글꼴과 라이선스가 사이트의 `/fonts/`에 나란히 나간다. 갤러리 표본만 이 파일로 그린다(아래 "사용 범위와 로딩").

| 파일 | sha256 | 크기(byte) |
|---|---|---|
| `D2Coding-ligature-Regular.ttf` | `0890bd19cc222951f99fc4f29b46141c828c613719a8b16189eae3e21788c142` | 4224160 |
| `D2Coding-ligature-Bold.ttf` | `2d7d153b6bc29a7216e62070348e1240305c95263a78da2b5ef836cf5ce59343` | 4398252 |
| `D2Coding-OFL.txt` | `1807e8dec4d65f474cbf9be39f5e2254ecb81702babc320749e272ea66ffcc69` | 4511 |

- 글꼴의 출처와 판: [Tasty 레포](https://github.com/tasty-terminal/tasty)의 `crates/tasty-font/assets/`에 있는 파일과 같다. upstream 릴리스 [VER1.3.2](https://github.com/naver/d2-coding-font/releases/tag/VER1.3.2)의 ZIP에 있는 `D2CodingLigature/` 파일과도 해시가 같다. 판은 글꼴의 name 5(`Version 1.3.2; Build 20180524`)와 해시로 대조한다. `head.fontRevision`은 1.002라 판 번호와 다르다.
- 라이선스의 출처: Tasty 레포의 `LICENSES/D2Coding-OFL.txt`와 같고, upstream 태그 `VER1.3.3`의 `OFL.txt`와도 같다. 태그 `VER1.3.2`와 그 릴리스 ZIP에는 라이선스 파일이 없다.
- 폴더: Vite가 처리하는 import는 이름에 해시가 붙어 라이선스 파일과 떨어진다. 엔드포인트는 파일마다 코드가 필요한데 바이트를 그대로 내보내는 일만 한다. `public/`은 처리 없이 복사하므로 이름과 바이트가 그대로 유지된다.
- 대조: 이 레포에서 `sha256sum public/fonts/*`를 실행하고, 빌드한 뒤 산출물의 `fonts` 폴더에도 실행해 위 표와 비교한다. 글꼴을 올릴 때는 Tasty 레포의 파일과도 비교한다.

**세 파일을 고치지 않는다.** OFL은 형식 변환과 구성 요소의 추가, 삭제, 교체를 Modified Version으로 정의하고, Modified Version은 Reserved Font Name인 `D2Coding`, `D2Coding-Bold`를 쓸 수 없다. 글꼴을 고치면 이름과 CSS 패밀리까지 바꿔야 한다.

- 서브셋을 만들지 않는다. [OFL FAQ](https://openfontlicense.org/ofl-faq/) 2.6은 글리프와 스마트 글꼴 코드를 빼는 것을 수정으로 본다.
- WOFF, WOFF2로 변환하지 않는다. FAQ 2.2.1의 조건을 맞추면 수정이 아니지만 바이트 해시로 대조할 수 없다. 필요해지면 사용자에게 올린다.
- 글꼴 메타데이터의 저작권 표기와 OFL 파일 머리의 저작권 줄이 달라도 어느 쪽도 맞춰 고치지 않고 함께 배포한다. 글꼴을 고치면 수정본이 되고, OFL 파일은 upstream 원문이다.
- 글꼴의 메타데이터에는 라이선스가 한 문장뿐이고 Reserved Font Name 문구가 없다. 그래서 OFL 파일을 빼면 안 된다.

### 사용 범위와 로딩

- 브라우저는 그 글꼴로 글자를 처음 그릴 때 파일을 받는다. 파일이 4 MB가 넘으므로 어느 글자가 D2Coding을 읽는지가 전송량을 정한다.
- `@font-face`는 `src/styles/d2coding.css`에 있고 `design.css`가 불러온다. 디자인 구역 밖 페이지에는 규칙이 없다.
- UI 글꼴 `--tasty-font-ui`도 D2Coding으로 시작한다. 디자인 구역의 `[data-site-chrome]`은 `--font-mono`를 시스템 고정폭 글꼴로 덮는다. 토큰 페이지(`[data-gallery-page="tokens"]`)는 고정폭 글꼴과 UI 글꼴을 모두 시스템 글꼴로 덮는다. 토큰 페이지는 이름과 값의 표이고 검색에 노출된다.
- 디자인 첫 페이지와 갤러리의 머리말·묶음 설명(`.design-head`, `.ds-group`)은 설명용 글꼴 `--tasty-font-prose`를 읽는다. 디자인 첫 페이지는 글자를 이 글꼴로 그리므로 D2Coding 파일을 요청하지 않는다. 이 페이지나 토큰 페이지에 고정폭 글자를 더하면 요청이 생기는지 다시 잰다.
- 갤러리의 섹션 제목, 표본 설명(`when`), Note, spec 표, 표본 캡션(`.g-cap`), 아이콘 역할 글자(`.icontile .irole`)도 `--tasty-font-prose`(시스템 sans)를 읽는다. 표본만 D2Coding으로 그린다.
- `bcefcc7` 빌드를 Chromium으로 처음 열었을 때 1440px과 390px에서 `/design/`와 `/design/tokens/`는 각각 글꼴 파일을 0개 요청했고, `/design/gallery/components/`는 두 파일을 요청했다.
- `font-display: swap`이다. `fallback`과 `optional`은 Slow 4G에서 같은 바이트를 다 받고도 그 페이지를 다른 글꼴로 남겼다. 파일을 받는 값을 그 페이지에서 보여 주는 쪽을 골랐다.
- preload는 쓰지 않는다. 표본은 첫 렌더링에서 바로 요청하므로(약 1초) 끝나는 시각이 거의 같다. `local()`은 쓰지 않는다. 설치된 판이 다르면 표본이 앱과 달라진다.
- 두 굵기를 모두 싣는다. 표본의 badge와 제목이 Bold를 쓰고 앱에도 Bold가 있다. 500은 Regular, 600 이상은 Bold로 그려진다.
- 갤러리에서는 터미널 내용(`data-terminal-content`)만 `font-variant-ligatures: contextual`을 쓴다. 그 위 UI(`data-terminal-ui`)와 폼 컨트롤을 포함한 나머지는 `none`을 쓴다. 설명 글꼴과 합자의 적용 범위를 바꾸기 전후의 글꼴 요청 수는 같다. 갤러리 밖 페이지의 `code`, `kbd`, `pre`, `samp`는 `contextual`을 쓴다. 디자인 구역 밖 페이지는 파일이 없어 명령 예시의 모양이 바뀌지 않는다.

측정(Linux, Chromium, 첫 방문, Slow 4G는 1.6 Mbps·150 ms). 글꼴 전송은 압축이 없을 때 값이고, gzip이면 Regular 2095509, Bold 2216213 byte다. GitHub Pages의 `.ttf` 압축은 배포 전에는 잴 수 없다.

| 범위 | 글꼴을 받는 페이지(전체 168쪽 중) | `/guide/` 전송량 |
|---|---|---|
| 사이트 전체에 적용할 경우 | 168쪽 모두 두 파일을 받는다. | 8656838 byte |
| chrome을 포함한 디자인 구역 전체에 적용할 경우 | 68쪽 모두 두 파일을 받는다. | 33889 byte |
| 현재 적용 범위(갤러리 표본) | `9e3bfaf` 빌드에서 첫 방문에 화면 너비 1440px로 끝까지 스크롤했다. 갤러리는 en·ko·ja·zh-Hans 각 15쪽, 합계 60쪽이다. 언어별로 `explorer-ops`를 포함한 12쪽(합계 48쪽)은 Regular·Bold 두 파일을 받고, `icons`, `rules`, `rules-map` 3쪽(합계 12쪽)은 Regular만 받는다. 각 언어의 디자인 홈과 토큰 페이지(합계 8쪽)는 글꼴 파일을 받지 않는다. | 34024 byte. 푸터 줄로 135 byte 늘었다. |

쪽 수는 `9e3bfaf` 빌드 기준이며, 전송량은 각 행의 적용 범위를 정할 때 잰 값으로 다시 측정하지 않았다.

| 지금의 페이지 | 전송량 | 글꼴 요청 | Slow 4G 글꼴 완료 | CLS 전 → 후 |
|---|---|---|---|---|
| `/design/gallery/` | 8823321 byte | 2 | 46.3초, gzip이면 24.0초 | 0.0260 → 0.0266 |
| `/design/gallery/components/` | 8846105 byte | 2 | 46.6초, gzip이면 23.8초 | 0.0208 → 0.0207 |
| `/design/gallery/icons/` | 4375573 byte | 1 | 28.0초, gzip이면 14.6초 | 0.0226 → 0.0369 |

- 글꼴이 도착하는 시점의 이동: 한 화면 넘게 내려간 상태에서 CLS 증가는 0.003 이하다. 위 표의 CLS에는 표본 마운트의 이동이 들어 있다.
- `DOMContentLoaded`는 약 1~1.6초로 글꼴의 영향이 적다. `load`는 글꼴이 끝날 때까지 늦어진다.
- 표본의 글꼴 폭: 이 Linux의 대체 글꼴 `Noto Sans Mono CJK JP`는 11px에서 글자당 5.5px이고 D2Coding은 앱처럼 6px로 반올림된다. 문서 높이는 페이지마다 0.3~1.7% 늘고 문서 가로 넘침은 없다. 안쪽에서 잘리는 요소는 1440폭에서 434개에서 452개로 늘었다. 내용을 확인한 새 잘림은 말줄임 표시, 경로 입력 칸, 값이 잘리는 사례를 보여 주는 표본이다.

### Lucide 아이콘 라이선스 파일

디자인 갤러리의 아이콘 80개 중 35개는 `vendor/icons.json`의 `source` 필드에 Lucide 출처를 표시하고, 나머지 45개에는 출처 표시가 없다. Lucide 아이콘과 도형이 같은 17개는 `Same shape as`로 표시한다. 도형 비교에서 유사성이 확인된 18개는 보수적으로 `Adapted from`으로 표시한다. Lucide는 ISC 라이선스를 적용하며, Feather에서 가져온 부분에는 MIT 라이선스가 적용된다.

`vendor/icons/`의 `LICENSE-lucide.txt`와 `LICENSE-feather.txt`를 `public/icons/`에 바이트 그대로 복사한다. 빌드는 두 파일을 사이트의 `/icons/`에 내보낸다. 라이선스 파일은 sitemap에 넣지 않으며 `check-sitemap`은 빌드된 HTML 페이지만 대조한다.

| 파일 | sha256 | 크기(byte) |
|---|---|---|
| `LICENSE-lucide.txt` | `1e7290b35280a048667bbf0ebabac1c7fd52a75300e8b2946ac165715997f2bc` | 880 |
| `LICENSE-feather.txt` | `308028e93fcf84972523cdf6e616f73168546b4953895f516d01287f16fe7bee` | 1082 |

### 라이선스 고지

푸터의 `MIT` 줄 아래에 별도 줄을 둔다(`Base.astro`, 사전의 `footerFontNote`, `footerFontLicense`, `footerFontSource`). 줄이 글꼴과 라이선스를 직접 말하므로 `MIT` 줄이 글꼴까지 덮는 것으로 읽히지 않는다. 라이선스 이름은 `/fonts/D2Coding-OFL.txt`로, 출처는 원 배포처 주소로 연결한다. 모든 페이지에 있다.

- 저작권자 이름은 이 줄에 적지 않는다. OFL 파일 머리와 글꼴 메타데이터에 있고 두 표기가 다르므로, 한쪽을 골라 다시 적지 않는다.
- 내려받기 안내가 아니다. 글꼴 링크를 사이트에 두지 않는다.

모든 페이지의 글꼴 고지 아래에 아이콘 고지를 둔다. `Base.astro`가 같은 `.site-footer__font` 클래스와 두 `span`을 쓴다. 첫째는 Lucide와 도형이 같거나 파생 형태로 분류한 아이콘의 출처를 고지하고(`footerIconNote`), Lucide의 `ISC License`(`footerIconLicense`)와 Feather의 `MIT License`(`footerIconMitLicense`)를 각각 `/icons/LICENSE-lucide.txt`와 `/icons/LICENSE-feather.txt`로 연결한다. 둘째는 출처 문구(`footerIconSource`)와 Lucide 공식 사이트 링크를 묶는다. 저작권자 이름은 라이선스 전문에 있다. [Lucide](https://lucide.dev)

## 언어별 글꼴과 줄바꿈

페이지 언어(`<html lang>`)가 일본어나 중국어일 때만 값이 달라진다. 영어와 한국어 경로의 계산값은 언어를 더하기 전과 같다. 규칙은 `src/styles/global.css`에 있다.

### 줄바꿈

`body`의 `word-break: keep-all`은 한국어를 위한 값이다. 일본어와 중국어에서는 문장 부호까지 줄을 바꾸지 않아 줄 길이가 들쭉날쭉해지고 줄 수가 늘어난다. 그래서 `:root:lang(ja)`, `:root:lang(zh)`의 `body`는 `normal`이다.

`:root`를 함께 쓰는 이유는 기준이 요소가 아니라 페이지 언어이기 때문이다. `:lang(ko)`로 옮기거나 `:lang(ja)`만 쓰면 영어 경로 표본 안의 `lang="ko"`, `lang="ja"` 요소의 줄바꿈이 달라진다.

### 영어 구역의 경계

`word-break`와 `font-family`는 상속된다. 일본어·중국어 경로의 메뉴, 이전·다음, 토큰과 갤러리의 `main`은 `lang="en"`이지만 그대로 두면 `body`의 값을 물려받아, 같은 소스여야 할 표본이 언어 경로마다 달라진다. 그래서 가장 바깥의 `[lang="en"]`에서 다른 경로와 같은 값으로 되돌린다. 이 선택자는 명시도가 0이라 값을 직접 정한 규칙이 항상 이긴다. 되돌리는 값은 `--font-sans`, `--font-mono`, `font-family`, `word-break`다. `--font-*-default`가 그 값을 담는다.

### 글꼴 대체

같은 한자도 언어마다 모양이 다르다. 글꼴 이름이 없으면 시스템 기본으로 떨어져 다른 언어의 글꼴로 그려질 수 있다. Windows에서는 `Malgun Gothic`이 먼저 잡힐 수 있다. 그래서 `:root:lang(ja)`, `:root:lang(zh)`가 `--font-cjk`에 그 언어의 시스템 글꼴 이름과 Linux 배포판의 Noto 이름을 적고, `--font-sans`와 `--font-mono`가 이를 읽는다.

- 순서는 토큰, `--font-cjk`, 한국어 이름, 일반 글꼴이다. 토큰이 앞이라 라틴 글자의 모양이 언어마다 달라지지 않고, 한국어 이름이 뒤라 한국어 글꼴이 일본어·중국어를 그리지 않는다.
- 이 대체를 위해 글꼴 파일을 배포하거나 외부 글꼴을 요청하지 않는다. 이름만 더한다.
- `--tasty-font-ui`는 루트에서 덮지 않는다. 커스텀 속성은 상속되어 표본까지 내려간다.
- 일본어와 중국어의 `--font-mono`는 `--tasty-font-family-mono-system`, `--font-cjk-mono`, Linux와 Android의 고정폭 글꼴 이름(`Noto Sans Mono`, `DejaVu Sans Mono`, `Liberation Mono`, `Droid Sans Mono`), `--font-cjk`, `monospace` 순서다. `--tasty-font-family-mono`를 그대로 쓰면 일반 글꼴 `monospace`가 `--font-cjk`보다 앞에 온다. `monospace`가 CJK 글자를 가진 글꼴로 풀리는 환경(Linux의 `Noto Sans Mono CJK JP`)에서는 코드 안의 한자가 중국어 경로에서도 일본어 모양으로 나온다.
- `--font-cjk-mono`는 그 언어의 CJK 고정폭 이름이다(`Noto Sans Mono CJK JP`, `Noto Sans Mono CJK SC`). `--font-cjk`의 글꼴은 라틴 글자를 비례폭으로 그리므로 그 앞에 있는 이름은 모두 고정폭이어야 한다. 그래야 파일 이름 같은 라틴 코드가 비례폭으로 떨어지지 않는다. `--font-cjk-mono` 뒤의 이름에는 한자가 없어, 한자는 `--font-cjk`로 넘어가 그 언어의 모양으로 나온다.
- 이 값에는 D2Coding이 없다. 글꼴이 설치된 컴퓨터에서도 번역 문장 옆 코드의 가나와 한자가 D2Coding과 다른 글꼴로 섞이지 않게 하기 위해서다. 표본과 메뉴처럼 `lang="en"`인 구역은 경계에서 `--font-mono-default`로 돌아간다.

### 번역 문구를 그리는 고정폭 규칙

번역 문구를 그리는 고정폭 규칙은 일본어와 중국어에서 `--font-sans`를 읽는다. 앱의 `--tasty-font-label`([RULES](../../vendor/RULES.md) 8절)과 같은 규칙이다. 고정폭 글꼴에 없는 글자가 많아 한 낱말 안에서 글꼴이 섞이기 때문이다. 대상은 `.breadcrumb`, `.page-nav .dir`, `.search__results .r-crumb`다. 디자인 머리 부분인 `.design-head`, `.ds-group`도 `--tasty-font-ui`에 CJK 이름이 없어 같은 페이지의 본문과 글꼴 체인을 맞추려고 `--font-sans`를 읽는다.

선택자가 요소의 `:lang`이라 `lang="en"`인 곳에는 걸리지 않는다. 디자인 구역의 이전·다음과 토큰·갤러리의 머리 부분은 영어 고정이라 그대로다.

값을 담는 고정폭 규칙은 모든 언어에서 유지한다. `.brand__version`은 버전, `.code-block__lang`은 코드 언어 이름이다. `.copy-btn`은 영어 고정이면 유지하고 번역하면 대상이 된다.

언어 전환은 고정폭을 쓰지 않는다. 언어 이름(`English`, `한국어`, `日本語`, `简体中文`)은 어느 페이지에서든 그 언어의 글꼴 체인으로 그린다. 페이지 언어가 정하는 `--font-sans`가 닿지 않으므로 `.lang-switch [lang]` 규칙이 `--font-cjk-ja`, `--font-cjk-zh`를 직접 읽는다.

랜딩 창 문서의 제목(`.shell__doc-title`)도 번역 문구라 일본어와 중국어에서 `--font-sans`를 읽는다. 터미널 그림의 줄은 터미널 내용이라 `--tasty-font-mono` 그대로다.

## 랜딩의 구조화 데이터

모든 언어 랜딩의 `<head>`에 `src/lib/structured-data.ts`가 만든 JSON-LD를 넣는다. 다른 페이지에는 넣지 않는다.

- `SoftwareApplication`은 모든 랜딩에 넣고 `WebSite`는 첫 페이지인 `/`에만 넣는다.
- 값은 실제 제품 사실만 적고 이미 있는 곳에서 읽는다. `description`은 `src/lib/i18n/` 사전의 `meta.description`, `downloadUrl`은 `RELEASES_URL`, `softwareVersion`은 `releaseVersion`, `sameAs`는 `REPO`, 주소는 `absolute()`다.
- `softwareVersion`은 공개된 최신 릴리스다. 개발 중인 버전을 쓰지 않는다. `release.json`이 없는 로컬 빌드에는 이 키가 없다.
- `inLanguage`는 앱 내장 언어(영어, 한국어, 일본어)다. 웹사이트 언어가 아니다.
- `offers`의 `price`는 내려받는 값이 0이라는 사실이고, `USD`는 금액을 나타내려고 형식상 필요한 통화 표시다. 요금제가 아니다.
- 평점과 리뷰(자료가 없다), `image`와 `screenshot`(요구사항이 `og:image`와 `twitter:card`까지다), `featureList`(새 문구를 만들지 않는다), `SearchAction`(사이트 검색에 결과 주소가 없다)은 넣지 않는다.

## 랜딩의 다운로드 버튼

랜딩 hero 의 기본 다운로드 버튼(`#dl-primary`)은 처음에는 릴리스 페이지(`RELEASES_URL`)로 연결된다.
빌드 때 `src/lib/release.ts` 가 `release.json`(이 레포의 `pages.yml` 이 빌드 전에 `gh release view --repo tasty-terminal/tasty`로 레포 루트에 만드는 생성물, Git 제외)의 자산 이름을 파일명 접미사로 OS·아키텍처에
대응시키고, 자산이 있는 조합만 `data-<os>-<arch>` 속성으로 버튼에 싣는다.

| 속성 | 자산 접미사 |
|---|---|
| `data-macos-arm64` | `-macos-arm64.dmg` |
| `data-windows-x64` | `-windows-x64.msi` |
| `data-windows-arm64` | `-windows-arm64.msi` |
| `data-linux-x64` | `-x86_64.AppImage` |
| `data-linux-arm64` | `-aarch64.AppImage` |

브라우저에서는 `site.js` 가 OS 와 아키텍처를 판별해 두 값이 모두 맞는 속성이 있을 때만 버튼의 링크와
문구(`{os}용 다운로드`)를 바꾼다.

- OS 는 `navigator.userAgentData.platform` 또는 `navigator.platform` 으로 판별한다.
- Windows·Linux 의 아키텍처는 `navigator.userAgentData.getHighEntropyValues(["architecture", "bitness"])` 를
  먼저 사용한다. 64비트 `arm` 은 arm64, 64비트 `x86` 은 x64 로 본다. 이 API 가 아키텍처를 주면 그 값만
  따르며, 32비트 같은 다른 조합은 대응 자산이 없으므로 릴리스 페이지에 남는다.
- 이 API 가 없거나 거부되거나 빈 값을 주면 `navigator.platform`, 그다음 user agent 문자열에서
  `aarch64`·`arm64` 는 arm64, `x86_64`·`amd64`·`x64` 는 x64 로 읽는다. `armv8`·`armv8l` 처럼 32비트 ARM 환경일 수 있는 이름은 arm64 로 보지 않는다. 어느 쪽도 맞지 않으면
  아키텍처를 모르는 것으로 보고 릴리스 페이지에 남긴다.
- macOS 는 Apple silicon 산출물만 배포하고 Safari 가 아키텍처를 알려 주지 않으므로 아키텍처를 묻지 않고
  `data-macos-arm64` 를 사용한다.
- 브라우저가 보고한 값만 사용한다. Windows ARM 기기의 브라우저가 x64 라고 보고하면 x64 설치 파일로
  연결된다. 아키텍처를 판별하지 못한 방문자에게 다른 아키텍처의 파일을 대신 고르지 않는다.
- `release.json` 이 없거나 해당 조합의 자산이 없으면 속성이 없으므로 버튼은 릴리스 페이지로 간다.
  모든 언어의 랜딩은 같은 컴포넌트와 스크립트를 사용한다.

## 랜딩의 제품 창

랜딩 hero 의 창은 스크린샷도 전사본도 아니다 — 킷의 `app.jsx` 와 **같은 컴포넌트**를 같은
순서로 합성한 것이고(타이틀바 → 사이드바 | 탭 스트립 → 분할 서피스 → 상태바), 킷이 바뀌면
같이 바뀐다. `src/components/AppShell.jsx`, 프레임 스타일은 `src/styles/app-shell.css`.

**동작한다.** 탭을 고르고 닫고 열 수 있고(마크다운 탭은 패인을 마크다운 서피스로 바꾼다. 키보드는 활성 탭에 Tab 정지점 하나를 두고 좌우 방향키, Home, End로 탭을 고른다. 활성 탭의 닫기 단추가 다음 정지점이고, 닫으면 포커스는 활성 탭으로, 탭이 없으면 새 탭 단추로 간다. 키트의 `Tab`을 바꾸지 않고 `AppShell.jsx`가 밖에서 속성을 붙인다. 탭과 +가 창 폭을 넘으면 키트 탭 줄이 양 끝에 화살표를 그리고, 화살표나 손가락으로 줄을 스크롤한다. 활성 탭을 보이는 자리로 옮기는 것은 `AppShell.jsx`다),
워크스페이스를 옮기고, 사이드바를 접었다가 작업 영역 가장자리의 다시 여는 버튼으로 다시 열고, 터미널 검색을 열고, 사이드바 버튼으로 Settings ·
Plugins · Ports · Remote · 커맨드 팔레트를 연다. 페이지이기 때문에 킷 프리뷰와 다른 점이 셋 있다.

- **테마는 페이지의 것이다.** `site.js` 가 `window.tastyTheme` 로 getter/setter 를 내주고
  셸의 상태바와 Settings 창이 그것을 통해서만 테마를 읽고 쓴다 — 헤더 토글과 어긋날 수 없고
  저장 규칙이 한 곳에 남는다.
- **오버레이는 `<body>` 끝의 고정 레이어로 나간다.** Settings 는 1100×700 이라 hero 가 셸에
  주는 프레임보다 크고, 도구 메뉴는 뷰포트 좌표에 앵커한다. 그림 안에 욱여넣어 줄이는 대신
  제 크기로 페이지 위에 띄운다.
- **700px 이하에서는 사이드바가 서랍이다.** 인라인 사이드바를 그리지 않고, 탭 줄 첫 칸의 토글이 사이드바
  전체를 그림 위에 서랍으로 연다. 상태바는 모든 폭에서 보인다. 앱에는 없는 사이트 전용 형태이며 모양과 동작의
  정본은 갤러리 Layouts › Sidebar의 서랍 표본(`vendor/gallery/layouts/sidebar-drawer.jsx`의 `LiveDrawer`)이다.
  부품은 킷 `sidebar_drawer.jsx`, 동작 확인은 [`scripts/landing-drawer.test.mjs`](../../scripts/landing-drawer.test.mjs)다.

랜딩의 AppShell과 갤러리처럼 상호작용이 필요한 곳은 React를 실행한다.
일반 가이드는 React 앱을 띄우지 않지만 테마·내비게이션을 위한 공용 사이트 스크립트는 사용한다.

### React 섬의 SSR

`astro.config.mjs`는 `react({ experimentalDisableStreaming: true })`로 섬을 `renderToString`으로 그린다. react-dom 18.3.1의 Node 스트림 렌더러(`renderToPipeableStream`)는 다음 글자가 멀티바이트라 2048바이트 버퍼의 남은 자리에 들어가지 않으면 안 쓴 자리까지 버퍼 전체를 내보내, HTML에 NUL 바이트가 들어간다. 18.3.1은 18.x의 마지막 버전이고 어느 페이지에 생기는지는 문구에 달려 있어, 스트림을 쓰지 않는 쪽을 고른다. 페이지가 Suspense로 스트리밍할 일은 없으므로 잃는 것이 없다.

- `useId`를 쓰지 않는다. 이 경로는 `identifierPrefix`를 넘기지 않아 한 페이지의 섬끼리 id가 겹칠 수 있다. 쓰게 되면 이 선택부터 다시 정한다.
- `Suspense`와 `lazy`도 지금 쓰지 않는다. `renderToString`은 Suspense 경계를 기다리지 않는다.
- 가이드 그림은 이 경로를 쓰지 않는다. `src/lib/diagrams.jsx`가 `renderToStaticMarkup`으로 그린다.

## 디자인 섹션

디자인 시스템 자체를 발행하는 구역이다. `vendor/` 가 정본이고 사이트는 소비자다. 세 종류의 페이지가 레이아웃 하나(`src/layouts/Design.astro`)를 쓰므로 페이지를 오갈 때 폭, 메뉴, 머리 부분이 바뀌지 않는다. 선택한 언어는 구역 안에서 유지되고, 안내 페이지 밖의 내용은 모든 언어에서 영어다. 메뉴 순서와 이전·다음은 `src/lib/design.ts`의 `DESIGN_GROUPS` 한 목록에서 나온다. 머리 부분은 `vendor/gallery/README.md`의 "Headings"를 따른다.

- **안내** (`/design/`) — 디자인 구역에서 유일하게 번역하는 페이지다. 문구는 사전의 `designHome`에 두고, 없는 언어는 영어로 대체하지 않고 예외를 던진다.
- **토큰** (`/design/tokens/`) — `vendor/gallery/tokens/`의 표본을 `tokens/tasty.tokens.json`에서 읽어 정적으로 그린다.
  갤러리와 같이 `SpecimenPage.astro`를 쓴다.
- **갤러리** (`/design/gallery/**`) — `vendor/gallery/<페이지>/` 15 페이지. 살아 있는 표본이라
  호버 · 포커스 · 열고 닫기가 실제로 동작하고, 각 표본이 레이아웃 스펙과 소비하는 토큰을
  함께 적는다. 구현은 위 [갤러리 페이지](#갤러리-페이지) 절에 있다.

## 작업 흐름 가이드의 그림

`using/workflow-layouts`는 페인별 작업 배치와 프리셋 재사용을, `agents/background-tasks`는 숨겨진 PTY의 생성·입력·조회·탭 전환·정리를 안내한다. 두 페이지는 한국어와 영어로 제공한다.

`src/components/diagrams/WorkflowLayout.jsx`는 vendor의 TabStrip과 TerminalPane을 조합한 정적 예시다. Markdown의 `tasty-diagram: workflow-layout` 및 `tasty-diagram: background-task` 표식을 통해 렌더한다. 가이드의 캡션은 실제 앱이 아닌 배치 예시임을 명시하고, 랜딩은 `caption` 값으로 자기 문구를 넘긴다. 비활성 컨트롤은 inert 처리한다. 좁은 화면에서는 페인을 세로로 배치한다. 문서의 실제 조작 순서와 명령이 그림의 설명을 보완한다.

## 갤러리 개발 서버와 빌드 캐시

개발 서버를 켠 상태에서도 배포 빌드를 실행할 수 있도록 Vite 의 의존성 캐시는 command·mode 별로 분리한다. `astro.config.mjs`의 `tasty-isolate-dependency-cache` 플러그인이 이 경로를 설정한다. 개발용 JSX 코드는 React의 `jsxDEV`를 사용하므로 production 의존성 번들을 재사용하면 갤러리 hydration이 실패하고 지연 렌더링하는 Stage가 비게 된다.

갤러리 검증은 HTTP 응답과 pageerror만으로 판정하지 않는다. 콘솔의 hydration 오류, React 아일랜드의 SSR 상태 해제, 첫 Stage의 실제 컨트롤 표시, 아래쪽 Stage의 스크롤 후 표시를 함께 확인한다. 개발 서버를 유지한 채 build한 뒤에도 새 브라우저에서 같은 검사를 수행한다.

가이드 사이드바의 현재 페이지와 본문 목차의 현재 절은 디자인 시스템의 `--tasty-accent-primary`로 강조한다. 선택 배경도 같은 토큰에서 파생하며, 사이트 강조색인 `--brand`를 선택 상태에 사용하지 않는다.

## 랜딩의 혼합 서피스 예시

메인 AppShell은 터미널과 마크다운이 한 탭에 나란히 놓인 혼합 배치로 시작한다. 기존 에이전트 터미널과 README는 별도 탭으로 전환한다. vendor의 MarkdownSurface는 path·children·focused를 받아 주소바와 본문, 포커스 배경을 구분한다. 이 컴포넌트와 layouts 갤러리의 혼합 분할 예시는 같은 디자인 원본에서 가져온다.

사이트 소유 AppShell은 한국어·영어 문서 예시와 현재 CLI 문법을 사용하며, 예시 명령을 실제로 실행하지 않는다. 혼합 배치에서는 터미널이 포커스된 표면이고 검색과 상태바도 해당 표면을 가리킨다. 모바일에서는 두 서피스를 세로로 배치해 문서를 숨기지 않는다.
