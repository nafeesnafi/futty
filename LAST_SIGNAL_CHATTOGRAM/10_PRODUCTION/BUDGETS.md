# BUDGETS: LAST SIGNAL: CHATTOGRAM (financial budget)

**Owner:** COO (EX-03)
**Status:** UNDER REVIEW. Scaffold only. Not approved.
**Scope:** the financial budget for the project: categories, basis, and source for each cost line. This is not the technical performance budget (draw calls, texel density, frame time). That budget is planned for `09_TECHNICAL_DESIGN/BUDGETS.md` under task 049.
**Related:** `TASK_REGISTER.md` (tasks 134, 135, OD codes in section 3), `MILESTONES.md`, `PRODUCTION_ROADMAP.md`.

---

## 1. Rules

1. **No amount is stated in this file.** Every amount, the currency, and every total is MISSING. The owner's input is needed before any number is entered.
2. **Durations are not costs.** The roadmap's relative weeks are ESTIMATE in relative units, and the reference team is not defined (OD-01). They are not a cost basis, and nothing here converts them into money.
3. **Spend needs Owner approval.** No external spend starts without Owner approval (`APPROVAL_MATRIX.md`; TASK_REGISTER task 135).
4. **Each line names its source.** The source is the OD code or the task that the number waits on. Where no OD code exists, the line says so.
5. **Status of each line** is MISSING, unless the owner has given the input. No line may be marked estimated by the COO.

---

## 2. Cost categories

| # | Category | Phase and tasks | Estimate | Currency | Basis (what is known) | Source | Owner input needed |
|---|---|---|---|---|---|---|---|
| B-01 | Internal team for the reference plan (roster positions only; no hires assumed) | M0 to M1; tasks 134, 135 | MISSING | MISSING | Team size and rate not given. No hire or external role is assumed (task 134). | OD-01 | Team size and budget (OD-01) |
| B-02 | Voice recording, Prologue | M2; tasks 083 | MISSING | MISSING | No session plan, performer count, or rate. The text depends on the Prologue screenplay (023, 024). | OD-09; task 083 | Spend approval (OD-09) |
| B-03 | Voice recording, Chapter 07 final sequence | M2; task 086 | MISSING | MISSING | The text is under revision (tasks 207, 208, 216). A new quote is needed after the revision. | OD-09; task 086 | Spend approval (OD-09), after revision |
| B-04 | Original music, Prologue theme set and Chapter 07 final sequence | M2; tasks 080, 085 | MISSING | MISSING | Original compositions only (canon, section 0.3). No sourcing decision is recorded. | Not yet an OD code (see section 4) | Sourcing decision (see section 4) |
| B-05 | Sound effects, foley, and Patenga ambience | M2; tasks 079, 081, 082 | MISSING | MISSING | No sourcing decision (in-house, contract, or licensed). Ambience must match validated features only (task 031). | Not yet an OD code (see section 4) | Sourcing decision (see section 4) |
| B-06 | External Bangladeshi cultural reviewer (Canon check 6) | M0 and revision; tasks 037, 219 | MISSING | MISSING | No reviewer is named. CULTURAL_VALIDATION_REPORT.md: Canon check 6 is blocked until one is named. No fee is quoted. | OD-12; tasks 037, 219 | Reviewer and cost (OD-12) |
| B-07 | Geographic data, tools, and any paid data (OpenStreetMap-derived data is recorded under ODbL in `08_CHATTOGRAM_GEOGRAPHY/MAP_LICENSE_AND_ATTRIBUTION.md`) | M0; tasks 027 to 031 | MISSING | MISSING | Licence terms are recorded. Any cost for tools or paid data is not stated. The geographic owner is interim (OD-07). | OD-13; OD-07 | Paid licences (OD-13); owner for geographic work (OD-07, CHRO-GEO-01) |
| B-08 | Engine and technology licences | M1; task 047 | MISSING | MISSING | No engine decision. `GAME_ENGINE_EVALUATION.md` is a desk study without a prototype. | OD-13; task 047 | Paid licence approval (OD-13) |
| B-09 | Target platforms and test devices | M1 to M3; tasks 048, 102, 118 | MISSING | MISSING | Platforms not decided. | OD-10; tasks 048, 102 | Target platforms (OD-10) |
| B-10 | Performance and compatibility test tooling | M1 to M3; tasks 101, 102, 118 | MISSING | MISSING | No tooling decision. | OD-10, OD-13 | Platforms (OD-10); paid tools (OD-13) |
| B-11 | Animation and clip production tools, and any motion capture | M2; tasks 070, 073, 075 | MISSING | MISSING | No tool decision. Shot lists depend on the revised finale (214). | OD-13 (if paid) | Paid tool approval (OD-13) |
| B-12 | External art, modelling, or animation services (if any) | M2; tasks 051, 066, 068 to 071, 073, 075 | MISSING | MISSING | No decision to outsource is recorded. | Not yet an OD code (see section 4) | Outsourcing decision (see section 4) |
| B-13 | Legal review of copyright similarity to the inspiration works (canon, section 0.3) | M0 and M1 gates | MISSING | MISSING | No comparison has been performed (REQUIREMENT_COMPLIANCE_REPORT.md, P-03: UNVERIFIED). Whether counsel is needed is not decided. | Not yet an OD code (see section 4) | Decision on whether to commission review (see section 4) |
| B-14 | Field research in Chattogram (site visits, if approved) | M0 to M1; tasks 027 to 031 | MISSING | MISSING | No field research is approved. Geographic work is currently desk-based. | Not yet an OD code (see section 4) | Approval (see section 4) |
| B-15 | Publication and hosting of `GAME_STUDIO/` and any slice build | M4; tasks 122, 138 | MISSING | MISSING | Publication (D-007) is open. No deployment is decided. | OD-11; task 138 | Publication decision (OD-11) |
| B-16 | Contingency | All phases | MISSING | MISSING | No basis. The Owner decides whether to hold one and at what level. | Not yet an OD code (see section 4) | Owner decision (see section 4) |

---

## 3. Owner inputs that block this file

| Input | Lines it blocks | Status |
|---|---|---|
| OD-01 team size and budget | B-01, and every conversion of durations to dates | Open. MISSING |
| OD-09 voice recording spend | B-02, B-03 | Open. MISSING |
| OD-10 target platforms | B-09, B-10 | Open. MISSING |
| OD-11 publication | B-15 | Open. MISSING |
| OD-12 external cultural reviewer and cost | B-06 | Open. MISSING |
| OD-13 paid engine or technology licences | B-07, B-08, B-10, B-11 | Open. MISSING |
| OD-07 geographic research owner (CHRO-GEO-01) | B-07, B-14 | Open. Interim owner in use |

---

## 4. Decisions needed from the Owner that are not yet logged as OD codes

These lines have no OD code in `TASK_REGISTER.md` section 3. The COO proposes that the Owner accepts or rejects this list. Accepted items will be logged as OD codes (OD-16 onward) in the register.

1. Sourcing for original music and for sound effects, foley, and ambience (B-04, B-05): in-house, contract, or licensed.
2. Whether any art, modelling, or animation work is outsourced (B-12).
3. Whether a legal review of copyright similarity is commissioned (B-13).
4. Whether field research in Chattogram is approved (B-14).
5. Whether a contingency is held, and at what level (B-16).

---

## 5. Totals

- Total: MISSING.
- Currency: MISSING.
- Basis for total: MISSING until sections 2 and 3 are answered.

No total is shown, because a total built from MISSING lines would be a number with no basis.
