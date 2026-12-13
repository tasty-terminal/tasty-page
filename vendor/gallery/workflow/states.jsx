// Which contracts of tokens/ground-ink-rules.json this page owns, by specimen. See gallery/coverage.md.
export const STATES = {
  "task-node-every-execution-state": [
    "Workflow node",
    "Workflow node.running",
    "Workflow node.failed",
    "Workflow node.partially-failed"
  ],
  "running-phase-only-awaiting-input-gets-its-own-look": [
    "Workflow node.unknown",
    "Workflow node.awaiting"
  ],
  "host-runner-state": [
    "Workflow runner badge.stalled",
    "Workflow runner badge.crashed"
  ],
  "empty-states-and-the-cycle-warning": [
    "Workflow cycle notice",
    "Workflow empty state"
  ]
};
