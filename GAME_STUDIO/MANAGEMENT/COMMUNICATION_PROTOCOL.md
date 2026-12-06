# Communication Protocol

## Channels
- **Upward:** worker → director → executive → CEO → Owner.
- **Across departments:** director → director, through the executives they share, or through the CEO. Workers never message another department directly.
- **Escalation:** any position that finds a problem outside its authority reports it to its director the same cycle. Conflicts go to the CEO.

## Message format
Every report or request states:
1. Task ID (from `TASK_BOARD.md`)
2. Sender and recipient IDs
3. What is needed, by when
4. Evidence (file paths, test results)

## Records
- Decisions go to `DECISION_REGISTER.md`.
- Status changes go to `TASK_BOARD.md`.
- Owner-facing reports go to `PROJECT_MANAGEMENT/PROGRESS_REPORTS/`.

## Rules
- No position overrides an approved decision without a Decision Register entry and CEO authority.
- Instructions that conflict with the constitution are not followed; they are escalated.
