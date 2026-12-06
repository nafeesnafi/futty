# Task Management

## Task IDs
`TSK-YYYY-NNN` (e.g., `TSK-2026-001`). IDs are never reused.

## Statuses
Use exactly these, in this order:
`NOT STARTED` → `ASSIGNED` → `IN PROGRESS` → `UNDER REVIEW` → `QA PASSED` → `APPROVED` → `COMPLETED`

Side states: `QA FAILED` and `REVISION REQUIRED` (return to `IN PROGRESS`).

A task is `COMPLETED` only after Gate 6 in `QUALITY_GATES.md`. Never report a task as completed while it sits in any other state.

## Task entry fields
ID · title · requested by · department(s) · assignee (position ID) · director · dependencies · acceptance criteria · gate results · status · revision count · output files · approver.

## Rules
- One assignee per task. Split work rather than sharing it.
- Every status change is written to `TASK_BOARD.md` with the date.
- Work that is simulated or role-played (not executed by a separate agent) is labelled as such.
