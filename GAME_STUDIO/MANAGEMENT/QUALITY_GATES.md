# Quality Gates

A deliverable advances only when it passes each gate in order. Failure at any gate sets the status to `QA FAILED` or `REVISION REQUIRED` and returns it to the owning worker.

| Gate | Question | Checked by | Pass evidence |
|---|---|---|---|
| 1. Requirement Verification | Does it satisfy the Owner's instruction and the acceptance criteria? | QA (Functional Tester), CPO for criteria | Criteria checklist, all ticked |
| 2. Department Quality | Does it meet the department's standard (its README and bible)? | Director | Review note |
| 3. Technical Quality | Does it work correctly? | Functional and Performance testers; CTO for code | Test results |
| 4. Integration Quality | Does it work with the rest of the game? | Regression Tester; Build and Deployment Engineer | Regression report |
| 5. Independent QA | Has a tester outside the producing department verified it? | QA Director | QA report with verdict |
| 6. Executive Approval | Has the responsible executive approved it? | Executive (CEO for integration) | Sign-off in `APPROVAL_MATRIX.md` |

## Rules
- A deliverable is **COMPLETE** only after Gate 6.
- The producing department never runs Gate 5.
- A gate may be marked "not applicable" only with a reason written in the task entry.
- Gate results are recorded per task, not as a general claim.
