# Approval Matrix

Who may approve what. "Approves" means the sign-off is recorded on the task entry.

| Deliverable | Produced by | Reviewed by | QA gate | Approved by |
|---|---|---|---|---|
| Worker output (any department) | Worker | Director | Gate 5 (QA) | Department executive |
| Department deliverable | Director | Executive | Gate 5 (QA) | Executive |
| Integrated game deliverable | COO | CEO | Gate 5 (QA) | CEO |
| Architecture, engine, or security change | Engineering | CTO | Gate 5 (QA) | CTO, then CEO |
| Approved specification change | Owning director | Executive | Gate 5 (QA) | Executive, logged in Decision Register |
| Roles and job descriptions | CHRO | CEO | n/a | CEO |
| Publication, deployment, release | Build and Deployment Engineer | CTO | Gate 5 (QA) | CEO and Owner |
| Spending, external services | Any | COO | n/a | Owner |

## Rules
- No one approves their own deliverable.
- Anything marked "Owner" requires the Owner's explicit approval in the conversation.
- Approvals are recorded with date and approver ID.
