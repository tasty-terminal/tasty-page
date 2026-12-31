// Tasty UI kit — copy of a workflow run's jobs and of input waits (2026-12-10). Values for tasty lang/*.toml under the
// sections the keys name ([workflow.*], [workflow_list]). Written by Codex (en, ko, ja, zh-Hans; zh-Hans follows
// i18n/zh-Hans/glossary.json, terms job, human-input, task, workflow, session) and checked by script (placeholder count,
// final periods on sentences, none on fragments). Send changes back to Codex rather than editing a value by hand.
// Local user waits offer a form and the CLI command. Provider prompts stay in the session.
// workflow.detail.awaiting_notice and task_question_notice.* use the app values.
// Keys are the proposed app keys; "{}" is a placeholder, filled in order.
// workflow.why.lead, workflow_list.awaiting (+ _one, which only en has) and workflow.detail.open_session are the app's
// existing keys, repeated here with the app's values so those lines read as the app's.
// workflow.detail.output_truncated (part of the output was dropped) and workflow.detail.output_emptied (all of it was)
// are the line of dropped output (2026-12-30); "{}" is the dropped amount with its unit, from dropSize, one total for both
// streams. Each stream keeps its own end and the two are joined, so output_truncated does not say where the dropped part was.
// Case: every en value is sentence case. workflow.job_status.*, workflow.status.job_not_started and
// workflow.phase.deadline_passed are card labels: the card and the job header draw them in capitals by their style.

export const WORKFLOW_RUN_COPY = {
  "workflow.why.lead": {"en": "Why: {}", "ko": "이유: {}", "ja": "理由: {}", "zh-Hans": "原因：{}"},
  "workflow_list.attention": {"en": "Needs attention", "ko": "조치 필요", "ja": "要対応", "zh-Hans": "需要处理"},
  "workflow.detail.waiting": {"en": "Waiting", "ko": "대기 시간", "ja": "待機時間", "zh-Hans": "等待时间"},
  "workflow.detail.executing": {"en": "Execution", "ko": "실행 시간", "ja": "実行時間", "zh-Hans": "执行时间"},
  "workflow.detail.unmeasured": {"en": "Unmeasured", "ko": "미측정", "ja": "未計測", "zh-Hans": "未计时"},
  "workflow.phase.child_wait": {"en": "Waiting for workflow", "ko": "하위 실행 대기", "ja": "子の実行待ち", "zh-Hans": "等待子工作流"},
  "workflow.phase.barrier_wait": {"en": "Barrier wait", "ko": "배리어 대기", "ja": "バリア待ち", "zh-Hans": "等待屏障"},
  "workflow.duration.ms": {"en": "{}ms", "ko": "{}ms", "ja": "{}ミリ秒", "zh-Hans": "{}毫秒"},
  "workflow_list.times": {"en": "Wait {} · Run {}", "ko": "대기 {} · 실행 {}", "ja": "待機 {} · 実行 {}", "zh-Hans": "等待 {} · 执行 {}"},
  "workflow.phase.postprocess_wait": {"en": "Waiting for processing", "ko": "후처리 대기", "ja": "後処理待ち", "zh-Hans": "等待后处理"},
  "workflow_list.awaiting": {"en": "{} need input", "ko": "{}개 입력 대기", "ja": "{} 件が入力待ち", "zh-Hans": "{} 个待输入"},
  "workflow_list.awaiting_one": {"en": "{} needs input"},
  "workflow.detail.open_session": {"en": "Open session", "ko": "세션 열기", "ja": "セッションを開く", "zh-Hans": "打开会话"},
  "workflow.job_status.pending": {"en": "Pending", "ko": "대기", "ja": "待機", "zh-Hans": "等待中"},
  "workflow.job_status.active": {"en": "Active", "ko": "활성", "ja": "アクティブ", "zh-Hans": "进行中"},
  "workflow.job_status.succeeded": {"en": "Succeeded", "ko": "성공", "ja": "成功", "zh-Hans": "成功"},
  "workflow.job_status.failed": {"en": "Failed", "ko": "실패", "ja": "失敗", "zh-Hans": "失败"},
  "workflow.job_status.cancelled": {"en": "Cancelled", "ko": "취소", "ja": "取消", "zh-Hans": "已取消"},
  "workflow.job_status.not_started": {"en": "Not started", "ko": "미시작", "ja": "未開始", "zh-Hans": "未开始"},
  "workflow.job_status.judgment_pending": {"en": "Result pending", "ko": "결과 확정 대기", "ja": "結果確定待ち", "zh-Hans": "结果待定"},
  "workflow.job_tooltip.pending": {"en": "Pending", "ko": "대기", "ja": "待機", "zh-Hans": "等待中"},
  "workflow.job_tooltip.active": {"en": "Active", "ko": "활성", "ja": "アクティブ", "zh-Hans": "进行中"},
  "workflow.job_tooltip.succeeded": {"en": "Succeeded", "ko": "성공", "ja": "成功", "zh-Hans": "成功"},
  "workflow.job_tooltip.failed": {"en": "Failed", "ko": "실패", "ja": "失敗", "zh-Hans": "失败"},
  "workflow.job_tooltip.cancelled": {"en": "Cancelled", "ko": "취소", "ja": "取消", "zh-Hans": "已取消"},
  "workflow.job_tooltip.not_started": {"en": "Not started", "ko": "미시작", "ja": "未開始", "zh-Hans": "未开始"},
  "workflow.job_tooltip.judgment_pending": {"en": "Result pending", "ko": "결과 확정 대기", "ja": "結果確定待ち", "zh-Hans": "结果待定"},
  "workflow.job_why.pending": {"en": "Waiting for {}", "ko": "대기 중인 의존 잡 · {}", "ja": "{} の終了待ち", "zh-Hans": "正在等待 {} 结束"},
  "workflow.job_why.not_started": {"en": "A prerequisite job finished without meeting the start condition", "ko": "의존 잡이 시작 조건을 충족하지 못한 채 종료됨", "ja": "依存ジョブが開始条件を満たさずに終了", "zh-Hans": "有依赖作业结束时未满足启动条件"},
  "workflow.job_why.waiting_on": {"en": "Unfinished tasks · {}", "ko": "종료되지 않은 작업 {}개", "ja": "未終了のタスク {} 件", "zh-Hans": "{} 个任务尚未结束"},
  "workflow.job_why.judgment_pending": {"en": "The runner stopped before determining the result", "ko": "결과를 확정하기 전에 러너가 정지함", "ja": "結果を確定する前にランナーが停止", "zh-Hans": "运行器在确定结果前已停止"},
  "workflow.job_detail.kind_tag": {"en": "Job", "ko": "잡", "ja": "ジョブ", "zh-Hans": "作业"},
  "workflow.job_detail.start_condition": {"en": "Start condition", "ko": "시작 조건", "ja": "開始条件", "zh-Hans": "启动条件"},
  "workflow.job_detail.when.all_succeeded": {"en": "When all prerequisite jobs succeed", "ko": "모든 의존 잡 성공 시", "ja": "すべての依存ジョブが成功したとき", "zh-Hans": "所有依赖作业均成功"},
  "workflow.job_detail.when.all_finished": {"en": "When all prerequisite jobs finish", "ko": "모든 의존 잡 종료 시", "ja": "すべての依存ジョブが終了したとき", "zh-Hans": "所有依赖作业均结束"},
  "workflow.job_detail.tasks": {"en": "Tasks", "ko": "작업", "ja": "タスク", "zh-Hans": "任务"},
  "workflow.job_detail.tasks_value": {"en": "{} / {} finished", "ko": "{} / {} 종료", "ja": "{} / {} 終了", "zh-Hans": "{} / {} 已结束"},
  "workflow.job_detail.job_id": {"en": "Job id", "ko": "잡 ID", "ja": "ジョブ ID", "zh-Hans": "作业 ID"},
  "workflow.job_detail.needs": {"en": "Depends on", "ko": "의존", "ja": "依存", "zh-Hans": "依赖"},
  "workflow.job_detail.needs_none": {"en": "No dependencies · starts with the run", "ko": "의존 잡 없음 · 워크플로 실행과 함께 시작", "ja": "依存ジョブなし · ワークフローの実行と同時に開始", "zh-Hans": "无依赖 · 工作流开始运行时启动"},
  "workflow.job_detail.why_not_started": {"en": "Why not started", "ko": "시작하지 않은 이유", "ja": "未開始の理由", "zh-Hans": "未开始的原因"},
  "workflow.job_detail.not_started_body": {"en": "These prerequisite jobs finished without meeting the start condition, so this job and its tasks never started.", "ko": "아래 의존 잡이 시작 조건을 충족하지 못한 채 종료되어 이 잡과 소속 작업이 시작되지 않았습니다.", "ja": "以下の依存ジョブが開始条件を満たさずに終了したため、このジョブとそのタスクは開始されませんでした。", "zh-Hans": "以下依赖作业结束时未满足启动条件，因此此作业及其任务均未启动。"},
  "workflow.job_detail.why_active": {"en": "Why still active", "ko": "아직 활성 상태인 이유", "ja": "アクティブのままの理由", "zh-Hans": "仍在进行中的原因"},
  "workflow.job_detail.why_active_body": {"en": "This job stays active until all its tasks reach a final state, including those below.", "ko": "아래 작업을 포함해 이 잡의 모든 작업이 종료 상태에 도달해야 잡이 끝납니다.", "ja": "以下のタスクを含め、このジョブのすべてのタスクが終了状態になるとジョブが終了します。", "zh-Hans": "包括以下任务在内，此作业的所有任务都进入终态后，作业才会结束。"},
  "workflow.job_detail.judgment_pending_notice": {"en": "All tasks have reached a final state. The runner stopped before determining this job's result. The result will be determined the next time the runner or Tasty starts.", "ko": "모든 작업이 종료 상태입니다. 러너가 이 잡의 결과를 확정하기 전에 정지했습니다. 러너나 Tasty가 다시 시작되면 결과가 확정됩니다.", "ja": "すべてのタスクが終了状態です。ランナーはこのジョブの結果を確定する前に停止しました。次にランナーまたは Tasty が起動したときに結果が確定します。", "zh-Hans": "所有任务均已进入终态。运行器在确定此作业的结果前已停止。运行器或 Tasty 下次启动时将确定结果。"},
  "workflow.status.job_not_started": {"en": "Job not started", "ko": "잡 미시작", "ja": "ジョブ未開始", "zh-Hans": "作业未开始"},
  "workflow.tooltip.job_not_started": {"en": "Job not started", "ko": "잡 미시작", "ja": "ジョブ未開始", "zh-Hans": "作业未开始"},
  "workflow.why.job_not_started": {"en": "Job {} did not start", "ko": "{} 잡 미시작", "ja": "ジョブ {} が開始されなかったため", "zh-Hans": "作业 {} 未开始"},
  "workflow.why.job_pending": {"en": "Waiting for job {} to start", "ko": "{} 잡 시작 대기 중", "ja": "ジョブ {} の開始待ち", "zh-Hans": "正在等待作业 {} 启动"},
  "workflow.detail.job": {"en": "Job", "ko": "잡", "ja": "ジョブ", "zh-Hans": "作业"},
  "workflow.detail.job_pending_note": {"en": "This task is saved and becomes available when job {} starts. A task that belongs to a run can be referenced only by tasks in the same run.", "ko": "이 작업은 저장되었으며 {} 잡이 시작되면 사용할 수 있습니다. 실행에 속한 작업은 같은 실행의 작업에서만 참조할 수 있습니다.", "ja": "このタスクは保存済みで、ジョブ {} が開始されると利用できるようになります。実行に属するタスクを参照できるのは、同じ実行に属するタスクだけです。", "zh-Hans": "此任务已保存，作业 {} 启动后即可使用。属于某次运行的任务只能由同一次运行中的任务引用。"},
  "workflow.detail.job_not_started_note": {"en": "Skipped because job {} did not start.", "ko": "{} 잡이 시작되지 않아 건너뛰었습니다.", "ja": "ジョブ {} が開始されなかったため、スキップしました。", "zh-Hans": "作业 {} 未开始，已跳过此任务。"},
  "workflow.detail.output_truncated": {"en": "Some output ({} total) was dropped.", "ko": "출력 일부(총 {})를 버렸습니다.", "ja": "出力の一部（合計 {}）を破棄しました。", "zh-Hans": "已丢弃部分输出（共 {}）。"},
  "workflow.detail.output_emptied": {"en": "All output ({}) was dropped.", "ko": "출력 전체({})를 버렸습니다.", "ja": "出力全体（{}）を破棄しました。", "zh-Hans": "已丢弃全部输出（{}）。"},
  "workflow.rel.from_job": {"en": "job result", "ko": "잡 결과", "ja": "ジョブの結果", "zh-Hans": "作业结果"},
  "workflow.header.job_progress": {"en": "{} / {} jobs done", "ko": "잡 {} / {} 완료", "ja": "ジョブ {} / {} 件完了", "zh-Hans": "{} / {} 个作业已完成"},
  "workflow_list.job_count": {"en": "{}/{} jobs", "ko": "잡 {}/{}", "ja": "ジョブ {}/{}", "zh-Hans": "{}/{} 个作业"},
  "workflow.count.not_started": {"en": "{} not started", "ko": "{}개 미시작", "ja": "{} 件未開始", "zh-Hans": "{} 个未开始"},
  "workflow.run_state.open": {"en": "open", "ko": "런 열림", "ja": "ラン受付中", "zh-Hans": "运行实例开放中"},
  "workflow.run_state.closed": {"en": "closed", "ko": "런 종료", "ja": "ラン終了", "zh-Hans": "运行实例已关闭"},
  "workflow.kind.human_input": {"en": "Human input", "ko": "사람의 입력", "ja": "手動入力", "zh-Hans": "人工输入"},
  "workflow.input.notice_node": {"en": "Waiting for your answer · {}. The graph continues after you answer.", "ko": "응답 대기 중 · {}. 응답하면 그래프가 이어집니다.", "ja": "応答待ち · {}。応答するとグラフが続行します。", "zh-Hans": "正在等待回复 · {}。回复后，图将继续执行。"},
  "workflow.input.notice_declared_agent": {"en": "The {} session requested an answer · {}. The graph continues after you answer.", "ko": "{} 세션이 응답을 요청했습니다 · {}. 응답하면 그래프가 이어집니다.", "ja": "{} セッションが応答を求めました · {}。応答するとグラフが続行します。", "zh-Hans": "{} 会话已请求回复 · {}。回复后，图将继续执行。"},
  "workflow.input.notice_declared_run": {"en": "The command requested an answer · {}. The graph continues after you answer.", "ko": "명령이 응답을 요청했습니다 · {}. 응답하면 그래프가 이어집니다.", "ja": "コマンドが応答を求めました · {}。応答するとグラフが続行します。", "zh-Hans": "命令已请求回复 · {}。回复后，图将继续执行。"},
  "workflow.input.answer": {"en": "Answer", "ko": "응답", "ja": "応答", "zh-Hans": "回复"},
  "workflow.input.comment": {"en": "Comment (optional)", "ko": "의견 (선택 사항)", "ja": "コメント（任意）", "zh-Hans": "备注（可选）"},
  "workflow.input.comment_placeholder": {"en": "Add a comment", "ko": "의견 추가", "ja": "コメントを追加", "zh-Hans": "添加备注"},
  "workflow.input.answer_placeholder": {"en": "Enter your answer", "ko": "응답 입력", "ja": "応答を入力", "zh-Hans": "输入回复"},
  "workflow.input.send": {"en": "Send", "ko": "보내기", "ja": "送信", "zh-Hans": "发送"},
  "workflow.input.sending": {"en": "Sending", "ko": "보내는 중", "ja": "送信中", "zh-Hans": "正在发送"},
  "workflow.input.sent": {"en": "Answer sent", "ko": "응답 전송 완료", "ja": "応答を送信済み", "zh-Hans": "回复已发送"},
  "workflow.input.sent_by_you": {"en": "You", "ko": "나", "ja": "あなた", "zh-Hans": "你"},
  "workflow.input.rejected.already_answered": {"en": "{} already answered this question.", "ko": "이 질문에는 이미 {}의 응답이 있습니다.", "ja": "この質問には {} がすでに応答しました。", "zh-Hans": "{} 已回复此问题。"},
  "workflow.input.rejected.wait_closed": {"en": "The wait for an answer has ended.", "ko": "응답 대기가 종료되었습니다.", "ja": "応答待機は終了しました。", "zh-Hans": "已停止等待回复。"},
  "workflow.input.rejected.invalid_answer": {"en": "The answer doesn't match the required format.", "ko": "응답이 지정된 형식과 맞지 않습니다.", "ja": "応答が指定の形式と一致しません。", "zh-Hans": "回复不符合指定格式。"},
  "workflow.input.recorded_answer": {"en": "Recorded answer", "ko": "기록된 응답", "ja": "記録された応答", "zh-Hans": "已记录的回复"},
  "workflow.input.closed.attempt_ended": {"en": "Task attempt ended while waiting for an answer", "ko": "응답 대기 중 작업 시도 종료", "ja": "応答待機中にタスクの試行が終了", "zh-Hans": "等待回复时本次任务执行已结束"},
  "workflow.input.owner_agent": {"en": "The {} role is responsible for answering · {}.", "ko": "{} 역할이 응답을 담당합니다 · {}.", "ja": "{} 役割が応答を担当します · {}。", "zh-Hans": "由角色 {} 负责回复 · {}。"},
  "workflow.input.owner_agent_session": {"en": "Open session", "ko": "세션 열기", "ja": "セッションを開く", "zh-Hans": "打开会话"},
  "workflow.input.handoff_caption": {"en": "Passed to you", "ko": "나에게 전달됨", "ja": "あなたに引き継ぎ済み", "zh-Hans": "已转交给你"},
  "workflow.input.answer_in_session": {"en": "Answer in the session", "ko": "세션에서 직접 답", "ja": "セッションで応答", "zh-Hans": "在会话中回复"},
  "workflow_list.questions": {"en": "Open questions", "ko": "응답 대기 중인 질문", "ja": "未回答の質問", "zh-Hans": "待回复问题"},
  "workflow_list.questions_count": {"en": "Open questions · {}", "ko": "응답 대기 중인 질문 · {}", "ja": "未回答の質問 · {}", "zh-Hans": "待回复问题 · {}"},
  "workflow_list.question_meta": {"en": "{} · {} · {}", "ko": "{} · {} · {}", "ja": "{} · {} · {}", "zh-Hans": "{} · {} · {}"},
  "workflow_list.question_role": {"en": "Role {}", "ko": "역할 {}", "ja": "役割 {}", "zh-Hans": "角色 {}"},
  "workflow.detail.awaiting_notice": {"en": "The {} session is waiting for a person · {}. The graph continues after you answer it.", "ko": "{} 세션이 사람의 입력을 기다리고 있습니다 · {}. 답하면 그래프가 이어집니다.", "ja": "{} セッションが入力を待っています · {}。応答するとグラフが続行します。", "zh-Hans": "{} 会话正在等待人工输入 · {}。回复后图将继续执行。"},
  "task_question_notice.timeout": {"en": "The {} role did not answer in time.", "ko": "{} 역할이 정한 시간 안에 답하지 않았습니다.", "ja": "{} 担当が時間内に回答しませんでした。", "zh-Hans": "{} 角色未在规定时间内回答。"},
  "task_question_notice.no_session": {"en": "The session for {} is unavailable.", "ko": "{} 역할의 세션을 사용할 수 없습니다.", "ja": "{} 担当のセッションを利用できません。", "zh-Hans": "{} 角色的会话不可用。"},
  "task_question_notice.handed_over": {"en": "The {} role passed this question to you. {}", "ko": "{} 역할이 질문을 사용자에게 넘겼습니다. {}", "ja": "{} 担当から質問が引き継がれました。{}", "zh-Hans": "{} 角色已将问题转交给您。{}"},
  "workflow.input.prompt": {"en": "Question", "ko": "질문", "ja": "質問", "zh-Hans": "问题"},
  "workflow.input.choices": {"en": "Choices", "ko": "선택지", "ja": "選択肢", "zh-Hans": "选项"},
  "workflow.input.deadline": {"en": "Deadline", "ko": "응답 기한", "ja": "応答期限", "zh-Hans": "截止时间"},
  "workflow.input.time_left": {"en": "{} left", "ko": "{} 남음", "ja": "残り {}", "zh-Hans": "剩余 {}"},
  "workflow.input.answer_with": {"en": "Answer with", "ko": "응답 명령", "ja": "応答コマンド", "zh-Hans": "回复命令"},
  "workflow.input.copy_command": {"en": "Copy answer command", "ko": "응답 명령 복사", "ja": "応答コマンドをコピー", "zh-Hans": "复制回复命令"},
  "workflow.input.deadline_passed_notice": {"en": "The deadline passed at {}. Answers are no longer accepted. The wait closes when the runner resumes.", "ko": "응답 기한({})이 지났습니다. 이제 응답할 수 없습니다. 러너가 다시 실행되면 대기가 종료됩니다.", "ja": "応答期限（{}）を過ぎました。応答は受け付けません。ランナーが再開すると待機が終了します。", "zh-Hans": "已过截止时间（{}）。已停止接收回复。运行器恢复运行后将结束等待。"},
  "workflow.phase.deadline_passed": {"en": "Deadline passed", "ko": "기한 경과", "ja": "期限切れ", "zh-Hans": "已过截止时间"},
  "workflow.tooltip.deadline_passed": {"en": "Deadline passed", "ko": "기한 경과", "ja": "期限切れ", "zh-Hans": "已过截止时间"},
  "workflow.why.input_node": {"en": "Waiting for your answer · {}", "ko": "응답 대기 중 · {}", "ja": "応答待ち · {}", "zh-Hans": "正在等待回复 · {}"},
  "workflow.why.input_declared_agent": {"en": "The {} session requested an answer · {}", "ko": "{} 세션이 응답을 요청했습니다 · {}", "ja": "{} セッションが応答を求めました · {}", "zh-Hans": "{} 会话已请求回复 · {}"},
  "workflow.why.input_declared_run": {"en": "The command requested an answer · {}", "ko": "명령이 응답을 요청했습니다 · {}", "ja": "コマンドが応答を求めました · {}", "zh-Hans": "命令已请求回复 · {}"},
  "workflow.why.deadline_passed": {"en": "The answer deadline passed at {}", "ko": "응답 기한({}) 경과", "ja": "応答期限（{}）を経過", "zh-Hans": "已过回复截止时间（{}）"},
  "workflow.input.answered_note": {"en": "Answer received. The session reads it on its next turn.", "ko": "응답을 받았습니다. 세션은 다음 턴에 이 응답을 읽습니다.", "ja": "応答を受け取りました。セッションは次のターンで応答を読み取ります。", "zh-Hans": "已收到回复。会话将在下一轮读取回复。"},
  "workflow.detail.wait_closed": {"en": "Why the wait closed", "ko": "대기가 종료된 이유", "ja": "待機が終了した理由", "zh-Hans": "等待结束的原因"},
  "workflow.input.closed.input_timeout": {"en": "No answer received before the deadline", "ko": "기한 내 응답 없음", "ja": "期限内に応答なし", "zh-Hans": "截止时间前未收到回复"},
  "workflow.input.closed.cancelled": {"en": "Cancelled while waiting for an answer", "ko": "응답 대기 중 취소", "ja": "応答待機中に取消", "zh-Hans": "等待回复时已取消"},
  "workflow.input.closed.host_restart": {"en": "Tasty restarted during the wait, so the session that requested the answer is unavailable", "ko": "응답 대기 중 Tasty가 재시작해 응답을 요청한 세션을 사용할 수 없음", "ja": "応答待機中に Tasty が再起動し、応答を求めたセッションが利用できなくなりました", "zh-Hans": "等待回复期间 Tasty 重启，发起请求的会话已不可用"},
};

export const WORKFLOW_RUN_LANGS = ["en", "ko", "ja", "zh-Hans"];
// The value of key in lang (en when the language has none), with each "{}" taking the next argument.
// A count line as the app's t_count: the _one key when the count is 1 and the language has one, else the key itself.
export function wrCount(key, lang = "en", n, ...args) {
  const one = WORKFLOW_RUN_COPY[key + "_one"];
  return wr(n === 1 && one && one[lang] ? key + "_one" : key, lang, ...args);
}
export function wr(key, lang = "en", ...args) {
  const row = WORKFLOW_RUN_COPY[key];
  if (!row) return key;
  let i = 0;
  return (row[lang] || row.en).replace(/\{\}/g, () => (i < args.length ? String(args[i++]) : "{}"));
}
