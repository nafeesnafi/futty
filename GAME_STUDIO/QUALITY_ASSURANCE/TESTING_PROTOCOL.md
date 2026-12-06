# Testing Protocol

## Principles
- QA verifies; it does not fix. Defects go to the owning worker through the director.
- Every test cites the acceptance criterion and the build or file tested.
- QA positions may write only in `QUALITY_ASSURANCE/`. They never modify production code, assets, or specs.

## Procedure
1. Receive the deliverable at Workflow Step 8 with its acceptance criteria.
2. Run the test set for the relevant testers (Functional, Gameplay, UI, Performance, Compatibility, Regression).
3. Record each result as PASS, FAIL, or BLOCKED, with evidence.
4. Log each FAIL in `BUG_TRACKER.md`.
5. Write the QA report to `QA_REPORTS/` with a verdict: QA PASSED or QA FAILED.
6. Bug Verification Specialist confirms fixes against the original report before closure.

## Evidence rules
- Browser or device tests state the browser, device, and date.
- Performance tests state the budget and the measured value.
- A test that could not run is BLOCKED, not PASS.
