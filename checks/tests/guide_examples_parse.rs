//! 사용자 가이드의 모든 페이지에 실린 `tasty …` 예시를 실제 clap 트리로 파싱한다.
//! 페이지 목록을 손으로 적지 않는다. 적지 않은 페이지의 틀린 예시가 통과하기 때문이다.
//! 명령 경로·필수 인자·옵션 이름이 맞는지만 본다. 문장의 정확성과 실행 결과는 보장하지 않는다.
//! 여러 줄에 걸친 명령은 한 줄로 이어 읽고, `이름=$(tasty … | …)`와 파이프는 앞의 tasty 명령만 읽는다.
//! plugin 명령과, 따옴표 밖에 자리 표시(`<ID>`·`…`·`[--옵션]`)나 그 밖의 셸 문법이 있는 줄은 판정하지 않는다.
//! 명령 트리는 .tasty-src의 tasty-cli 크레이트를 컴파일해 얻는다. 이 레포의 checks.yml에서 실행된다.

use clap::Parser;
use std::path::PathBuf;
use tasty_cli::Cli;
use tasty_doc_guards::floored_walk::{Descend, Floor, walk_with_floor};

/// 가이드 Markdown 수집의 하한. 원본과 번역을 함께 센다.
const GUIDE_FLOOR: Floor = Floor {
    min: 60,
    measured: 96,
    measured_on: "2026-12-24",
    counted_on: tasty_doc_guards::floored_walk::CountedOn::NEVER_COUNTED,
    why_this_gap: "한국어 원본과 번역 폴더의 Markdown을 모두 센다. 문서 분할·통합에 여유를 두되 하한 미달이면 실제 감소와 순회 오류를 확인한다.",
};

/// plugin이 더하는 최상위 명령. 코어 parser에 없으므로 건너뛴다.
const PLUGIN_TOP: &[&str] = &[
    "claude",
    "codex",
    "omp",
    "opencode",
    "markdown",
    "html",
    "image",
    "agent-stream",
];

fn site_content() -> PathBuf {
    tasty_page_checks::page_root().join("content")
}

/// 작은따옴표·큰따옴표만 아는 단어 분리. 따옴표 밖의 `#` 부터는 주석이다.
fn words(line: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut cur = String::new();
    let mut quote: Option<char> = None;
    let mut started = false;
    for ch in line.chars() {
        match quote {
            Some(q) if ch == q => quote = None,
            Some(_) => cur.push(ch),
            None if ch == '\'' || ch == '"' => {
                quote = Some(ch);
                started = true;
            }
            None if ch == '#' && !started => break,
            None if ch.is_whitespace() => {
                if started {
                    out.push(std::mem::take(&mut cur));
                    started = false;
                }
            }
            None => {
                cur.push(ch);
                started = true;
            }
        }
    }
    if started {
        out.push(cur);
    }
    out
}

/// 따옴표 안과 주석을 공백으로 바꾼 줄(바이트 위치는 그대로다)과, 줄 끝에 따옴표가 열려 있는지.
fn unquoted(line: &str) -> (String, bool) {
    let mut out = String::new();
    let mut quote: Option<char> = None;
    let mut before = ' ';
    for (at, ch) in line.char_indices() {
        match quote {
            Some(q) if ch == q => quote = None,
            None if ch == '\'' || ch == '"' => quote = Some(ch),
            None if ch == '#' && before.is_whitespace() => {
                out.extend(std::iter::repeat_n(' ', line.len() - at));
                return (out, false);
            }
            None => {
                out.push(ch);
                before = ch;
                continue;
            }
            Some(_) => {}
        }
        out.extend(std::iter::repeat_n(' ', ch.len_utf8()));
        before = ch;
    }
    (out, quote.is_some())
}

/// 줄에서 판정할 tasty 명령. `이름=$(…)`는 안쪽을, 파이프는 앞쪽을 읽는다.
fn judged(line: &str) -> Option<String> {
    let mut line = line.trim();
    if let Some((name, rest)) = line.split_once("=$(")
        && name.chars().all(|c| c.is_ascii_alphanumeric() || c == '_')
    {
        // 뒤에 주석이 붙어도 따옴표 밖의 마지막 `)`가 치환의 끝이다.
        line = &rest[..unquoted(rest).0.rfind(')')?];
    }
    if !line.starts_with("tasty ") {
        return None;
    }
    let (plain, _) = unquoted(line);
    let end = plain.find('|').unwrap_or(line.len());
    let skip = ["<", "…", "...", "$(", "$ ", "[-", "\\", "&&", ";"];
    if skip.iter().any(|s| plain[..end].contains(s)) {
        return None;
    }
    Some(line[..end].trim().to_string())
}

/// sh 코드 블록의 판정 대상 명령을 모은다. 줄 끝의 `\`와 닫히지 않은 따옴표는 다음 줄과 잇는다.
fn examples(text: &str) -> Vec<String> {
    let mut out = Vec::new();
    let mut in_sh = false;
    let mut pending = String::new();
    for line in text.lines() {
        let t = line.trim();
        if t.starts_with("```") {
            in_sh = !in_sh && t == "```sh";
            pending.clear();
            continue;
        }
        if !in_sh {
            continue;
        }
        pending.push_str(t);
        let (plain, open) = unquoted(&pending);
        if open {
            pending.push(' ');
            continue;
        }
        if plain.ends_with('\\') {
            pending.pop();
            pending.push(' ');
            continue;
        }
        out.extend(judged(&pending));
        pending.clear();
    }
    out
}

// 큰 CLI 명령 트리를 디버그 빌드로 파싱하면 기본 테스트 스레드 스택을 초과한다.
fn with_cli_stack(check: fn()) {
    std::thread::Builder::new()
        .stack_size(8 * 1024 * 1024)
        .spawn(check)
        .expect("start CLI example check")
        .join()
        .unwrap_or_else(|panic| std::panic::resume_unwind(panic));
}

#[test]
fn guide_examples_parse_with_the_real_command_tree() {
    with_cli_stack(check_examples);
}

fn check_examples() {
    let mut checked = 0;
    let mut failures = Vec::new();
    let root = site_content();
    let pages = walk_with_floor(&root, &root, &GUIDE_FLOOR, Descend::Everything, &|w| {
        w.rel.ends_with(".md")
    })
    .unwrap_or_else(|why| panic!("{why}"));
    for page in pages {
        let rel = &page.rel;
        let text = std::fs::read_to_string(&page.path)
            .unwrap_or_else(|e| panic!("가이드를 읽지 못했다: {rel} — {e}"));
        for line in examples(&text) {
            let argv = words(&line);
            if argv
                .get(1)
                .is_some_and(|w| PLUGIN_TOP.contains(&w.as_str()))
            {
                continue;
            }
            checked += 1;
            match Cli::try_parse_from(&argv) {
                Ok(_) => {}
                // `tasty help <명령>`과 `tasty --version`은 글을 출력하는 정상 경로다.
                Err(e)
                    if matches!(
                        e.kind(),
                        clap::error::ErrorKind::DisplayHelp
                            | clap::error::ErrorKind::DisplayVersion
                    ) => {}
                Err(e) => failures.push(format!("{rel}: {line}\n  {}", e.kind())),
            }
        }
    }
    assert!(failures.is_empty(), "{}", failures.join("\n"));
    // 2026-12-24 실측 판정 수는 번역을 합쳐 1204건이다. 가이드에서 예시가 크게 줄면 판정 범위부터 확인한다.
    assert!(checked >= 800, "판정한 예시가 {checked}건뿐이다");
}

#[test]
fn the_parser_rejects_paths_the_guides_must_not_use() {
    with_cli_stack(check_rejected_examples);
}

fn check_rejected_examples() {
    for line in [
        "tasty surface list",
        "tasty close workspace",
        "tasty read since-mark --cursor 1 --stream",
        "tasty pty state",
        "tasty remote attach --ssh me@host --workspace 3",
    ] {
        assert!(Cli::try_parse_from(words(line)).is_err(), "{line}");
    }
}

#[test]
fn words_keeps_quoted_text_and_drops_comments() {
    assert_eq!(
        words(r#"tasty send text "ls\r" --surface 57   # 보내기"#),
        ["tasty", "send", "text", r"ls\r", "--surface", "57"]
    );
    assert_eq!(words("tasty notify 'a # b'"), ["tasty", "notify", "a # b"]);
}

#[test]
fn examples_join_lines_and_read_the_command_in_a_substitution() {
    let text = r#"
```sh
RUN=$(tasty agent task-create --name a \
  --command '{"kind":"run",
              "command":["a;b"]}' | jq -r .run_id)   # 실행 ID
tasty agent task-list | head -3
tasty agent task-get --id <ID>
tasty list hooks [--surface 42]
tasty notify "a; <b>"
```
```json
tasty agent not-a-command
```
"#;
    assert_eq!(
        examples(text),
        [
            r#"tasty agent task-create --name a  --command '{"kind":"run", "command":["a;b"]}'"#,
            "tasty agent task-list",
            r#"tasty notify "a; <b>""#,
        ]
    );
}
