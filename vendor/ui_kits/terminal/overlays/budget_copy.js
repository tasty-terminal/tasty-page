// Tasty UI kit — copy of the resource budget settings and of a task's budget wait (2026-12-10). Values for tasty
// lang/*.toml under the sections the keys name ([settings.misc.subtab], [settings.budget], [workflow.budget]). Written by
// Codex (en, ko, ja, zh-Hans; zh-Hans follows i18n/zh-Hans/glossary.json, terms budget, session, task) and checked by
// script (placeholder count, final periods on sentences, none on fragments). Send changes back to Codex rather than
// editing a value by hand. Keys are the proposed app keys; "{}" is a placeholder, filled in order.
// settings.performance.no_limit and settings.number.range_at_most are the app's existing keys, repeated here with the
// app's values so the budget fields read as the app's other number fields.
// Case: every en value is sentence case. workflow.budget.label is a card label: the card draws it in capitals by its style.

export const BUDGET_COPY = {
  "settings.performance.no_limit": {"en": "no limit", "ko": "무제한", "ja": "無制限", "zh-Hans": "无限制"},
  "settings.number.range_at_most": {"en": "At most {}. Value to save: {}.", "ko": "{} 이하입니다. 저장할 값: {}.", "ja": "{} 以下です。保存する値: {}。", "zh-Hans": "至多为 {}。将保存的值：{}。"},
  "settings.misc.subtab.budget": {"en": "Resource budget", "ko": "리소스 한도", "ja": "リソース上限", "zh-Hans": "资源预算"},
  "settings.budget.machine_section": {"en": "Machine budget", "ko": "이 컴퓨터의 리소스 한도", "ja": "マシン全体のリソース上限", "zh-Hans": "本机资源预算"},
  "settings.budget.cpu": {"en": "CPU", "ko": "CPU", "ja": "CPU", "zh-Hans": "CPU"},
  "settings.budget.cpu_desc": {"en": "Enter a core count (2, 0.5) or a millicore count (1500m). Leave blank for no limit.", "ko": "코어 수(2, 0.5) 또는 밀리코어 수(1500m)를 입력하세요. 비워 두면 무제한입니다.", "ja": "コア数（2、0.5）またはミリコア数（1500m）を入力してください。空欄は無制限です。", "zh-Hans": "输入核心数（2、0.5）或毫核数（1500m）。留空表示无限制。"},
  "settings.budget.memory": {"en": "Memory", "ko": "메모리", "ja": "メモリ", "zh-Hans": "内存"},
  "settings.budget.memory_desc": {"en": "Enter a value with Ki, Mi, Gi or Ti (base 1024), or enter a byte count without a suffix. Leave blank for no limit.", "ko": "값 뒤에 Ki, Mi, Gi, Ti(1024 기준) 중 하나를 붙이거나 단위 없이 바이트 수를 입력하세요. 비워 두면 무제한입니다.", "ja": "値に Ki、Mi、Gi、Ti（1024 ベース）のいずれかを付けるか、単位なしでバイト数を入力してください。空欄は無制限です。", "zh-Hans": "输入带 Ki、Mi、Gi 或 Ti 后缀（以 1024 为基数）的数值，或输入不带后缀的字节数。留空表示无限制。"},
  "settings.budget.measured": {"en": "This machine:", "ko": "이 컴퓨터:", "ja": "このマシン:", "zh-Hans": "本机："},
  "settings.budget.measured_cores": {"en": "{} logical cores", "ko": "논리 코어 {}개", "ja": "論理コア {} 個", "zh-Hans": "{} 个逻辑核心"},
  "settings.budget.measured_memory": {"en": "{} total", "ko": "총 {}", "ja": "合計 {}", "zh-Hans": "共 {}"},
  "settings.budget.unmeasurable": {"en": "Measurement unavailable", "ko": "측정 불가", "ja": "測定不可", "zh-Hans": "无法测量"},
  "settings.budget.rounds_to_zero": {"en": "This value rounds down to 0 when saved. Tasks that request this resource cannot start.", "ko": "이 값은 0으로 내림해 저장합니다. 이 리소스를 요청하는 작업은 시작할 수 없습니다.", "ja": "この値は 0 に切り捨てて保存されます。このリソースを要求するタスクは開始できません。", "zh-Hans": "此值向下取整为 0 后保存。请求此资源的任务无法启动。"},
  "settings.budget.lower_note": {"en": "Running work continues even if you lower the budget below current usage. Queued requests wait until there’s room in the budget.", "ko": "리소스 한도를 현재 사용량보다 낮춰도 실행 중인 작업은 계속됩니다. 큐에 있는 요청은 한도에 여유가 생길 때까지 대기합니다.", "ja": "リソース上限を現在の使用量より低くしても、実行中の処理は続きます。キュー内のリクエストは、上限に余裕ができるまで待機します。", "zh-Hans": "即使将资源预算调低至当前用量以下，运行中的任务和会话也会继续。队列中的请求会等到资源预算有足够余量。"},
  "settings.budget.other_instance": {"en": "Another Tasty instance on this machine is running with a budget set.", "ko": "이 컴퓨터에서 실행 중인 다른 Tasty 인스턴스에도 리소스 한도가 설정되어 있습니다.", "ja": "このマシンで実行中の別の Tasty インスタンスにもリソース上限が設定されています。", "zh-Hans": "本机上另一个正在运行的 Tasty 实例也设有资源预算。"},
  "settings.budget.sessions_section": {"en": "Per-session amounts", "ko": "세션당 리소스", "ja": "セッションごとのリソース量", "zh-Hans": "单会话资源量"},
  "settings.budget.sessions_desc": {"en": "Each session counts against the budget at the amounts set for its type, whether you start it or a runner agent task opens it.", "ko": "직접 시작한 세션과 러너의 에이전트 작업이 연 세션은 모두 종류별 설정값만큼 리소스 한도에서 차감됩니다.", "ja": "自分で開始したセッションも、ランナーのエージェントタスクが開いたセッションも、種類ごとの設定値をリソース上限に対する使用量として計上します。", "zh-Hans": "无论会话是手动启动的，还是由运行器的智能体任务打开的，都按该类会话的设定值计入资源预算。"},
  "settings.budget.sessions_apply": {"en": "Changes apply to sessions started afterward. Running sessions keep the values they started with.", "ko": "이후 시작하는 세션부터 새 값이 적용됩니다. 실행 중인 세션은 시작할 때의 값을 유지합니다.", "ja": "変更後に開始するセッションから新しい値が適用されます。実行中のセッションは開始時の値を使い続けます。", "zh-Hans": "更改适用于之后启动的会话。运行中的会话沿用启动时的值。"},
  "settings.budget.claude_session": {"en": "Claude session", "ko": "Claude 세션", "ja": "Claude セッション", "zh-Hans": "Claude 会话"},
  "settings.budget.codex_session": {"en": "Codex session", "ko": "Codex 세션", "ja": "Codex セッション", "zh-Hans": "Codex 会话"},
  "settings.budget.unset": {"en": "counts as 0", "ko": "0으로 계산", "ja": "0 として計上", "zh-Hans": "按 0 计"},
  "settings.budget.average": {"en": "Measured average:", "ko": "측정값 평균:", "ja": "実測値の平均:", "zh-Hans": "实测平均值："},
  "settings.budget.average_none": {"en": "No measurements yet", "ko": "아직 측정값 없음", "ja": "測定値なし", "zh-Hans": "暂无测量值"},
  "workflow.budget.label": {"en": "Budget wait", "ko": "리소스 대기", "ja": "リソース待ち", "zh-Hans": "等待资源预算"},
  "workflow.budget.tooltip": {"en": "Waiting for room in the budget", "ko": "리소스 한도에 여유가 생길 때까지 대기", "ja": "リソース上限に余裕ができるまで待機", "zh-Hans": "等待资源预算有足够余量"},
  "workflow.budget.why_caption": {"en": "Reason for waiting", "ko": "대기 이유", "ja": "待機理由", "zh-Hans": "等待原因"},
  "workflow.budget.why.insufficient_cpu": {"en": "Not enough CPU left in the budget", "ko": "리소스 한도 내 CPU 여유 부족", "ja": "リソース上限内で CPU の空き不足", "zh-Hans": "资源预算内的可用 CPU 不足"},
  "workflow.budget.why.insufficient_memory": {"en": "Not enough memory left in the budget", "ko": "리소스 한도 내 메모리 여유 부족", "ja": "リソース上限内でメモリの空き不足", "zh-Hans": "资源预算内的可用内存不足"},
  "workflow.budget.why.insufficient_both": {"en": "Too little CPU and too little memory left in the budget", "ko": "리소스 한도 내 CPU와 메모리 여유 모두 부족", "ja": "リソース上限内で CPU とメモリの両方が不足", "zh-Hans": "资源预算内的可用 CPU 和内存均不足"},
  "workflow.budget.why.protected_for": {"en": "Reserved for a request that has waited longer", "ko": "더 오래 대기한 요청에 예약됨", "ja": "より長く待っている別のリクエスト用に確保済み", "zh-Hans": "已为等待更久的请求预留"},
  "workflow.budget.why.no_candidate": {"en": "Waiting for a budget change because the request exceeds the total budget", "ko": "요청량이 리소스 한도를 초과해 한도가 바뀔 때까지 대기", "ja": "要求量がリソース上限を超えているため、上限の変更待ち", "zh-Hans": "请求量超出资源预算总量，等待资源预算调整"},
  "workflow.budget.why.memory_pressure": {"en": "Free system memory below the admission threshold", "ko": "시스템 여유 메모리가 새 요청을 받는 데 필요한 기준에 미달", "ja": "システムの空きメモリが新規リクエストの受付しきい値未満", "zh-Hans": "本机空闲内存低于新请求的准入阈值"},
  "workflow.budget.why.blocked_by_direct": {"en": "Capacity reserved for this request in use by sessions you started directly", "ko": "직접 시작한 세션이 이 요청에 예약된 리소스를 사용 중", "ja": "このリクエスト用に確保したリソースを、直接開始したセッションが使用中", "zh-Hans": "直接启动的会话占用了为此请求预留的资源"},
  "workflow.budget.held_for": {"en": "Reserved for", "ko": "예약 대상", "ja": "確保対象", "zh-Hans": "预留对象"},
};

export const BUDGET_LANGS = ["en", "ko", "ja", "zh-Hans"];
// The value of key in lang (en when the language has none), with each "{}" taking the next argument.
export function bc(key, lang = "en", ...args) {
  const row = BUDGET_COPY[key];
  if (!row) return key;
  let i = 0;
  return (row[lang] || row.en).replace(/\{\}/g, () => (i < args.length ? String(args[i++]) : "{}"));
}
