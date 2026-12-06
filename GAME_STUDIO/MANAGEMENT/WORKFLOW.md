# Assignment Workflow

Every Owner assignment passes these ten steps in order. Each step names its owner and its record.

| Step | Owner | Action | Record |
|---|---|---|---|
| 1 | CEO | Interpret the assignment and state the desired outcome. | Task entry in `PROJECT_MANAGEMENT/TASK_BOARD.md` |
| 2 | COO | Break into tasks; set order and deadlines. | Task entries with IDs |
| 3 | COO | Select departments. Unneeded departments are not involved. | "Departments selected" line with reason |
| 4 | Directors | Assign each task to a worker in their department. | Assignee on each task |
| 5 | COO | Record dependencies; a task starts only when its dependencies are `APPROVED`. | `PROJECT_MANAGEMENT/DEPENDENCIES.md` |
| 6 | Workers | Produce outputs within their Authorised list. | Output files and status `UNDER REVIEW` |
| 7 | Directors | Review worker output; return it with notes or submit to QA. | Review note |
| 8 | QA | Test independently against acceptance criteria. | `QUALITY_ASSURANCE/QA_REPORTS/` |
| 9 | Executive, then CEO | Executive approves the department result; CEO approves the integrated deliverable. | `MANAGEMENT/APPROVAL_MATRIX.md` sign-off |
| 10 | CEO | Report to the Owner using the report format below. | `PROJECT_MANAGEMENT/PROGRESS_REPORTS/` |

## Owner report format
1. What was requested.
2. What was completed.
3. Departments that participated.
4. Workers who completed each task.
5. QA results (per gate).
6. Outstanding issues.
7. Files created or modified.
8. Final status (one of the statuses in `TASK_MANAGEMENT.md`).

## Rules
- A step may not be skipped. If one is not applicable, record "not applicable" with the reason.
- Rework returns to Step 6 and is logged with a revision count.
- Conflicting instructions go to the CEO and are logged in the Decision Register.
