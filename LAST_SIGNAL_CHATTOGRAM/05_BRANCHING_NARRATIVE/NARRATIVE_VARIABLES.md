# NARRATIVE VARIABLES — LAST SIGNAL: CHATTOGRAM

**Department:** Creativity and Innovation (Creative Director, DIR-03), 05_BRANCHING_NARRATIVE
**Status:** UNDER REVIEW — pending independent QA (Gates 1–6). Not COMPLETE.
**Task reference:** No TASK-BOARD ID has been issued for this assignment (GV-01). Until EX-03 logs one, this file is traceable only to the Creative Director revision of the QA-failed cycle (see REVISION_LOG.md).
**Canon basis:** `../CANON_BRIEF.md` sections 2, 3, 4, 5 and 5.0 (owner directive, D-008). Canon events that are not choices are listed in section 1 and are never variable-driven.
**Companion files:** `DECISION_SYSTEM.md` (decision inventory, section 1.1), `ENDINGS.md` (the only statement of the ending rule), `BRANCHING_FLOWCHART.md`.

---

## 1. Rules for the variable system

1. **Canon events are fixed.** Montasir forwards the fabricated recording before verifying it (Chapter 02). Nafees is lost while helping civilians (Chapter 05). Ahanaf is found alive and the recording is exposed (Chapter 06). Nafees's recording is delivered at the Patenga finale in every ending. The Patenga finale itself (the sea surge, the death of the surviving group, and the signal log card) is fixed by the owner directive (CANON_BRIEF 5.0). Variables govern how the player responds to these events and what the record says afterwards, never whether they happen.
2. **Separate axes.** Each persistent variable measures one thing. ACCOUNTABILITY is Montasir's own acceptance of his part. TRUTH_DISCLOSED is what the public knows. They are different, so Ending B (high accountability, high team bond, private detail kept) is reachable. TRUST is the unit's trust in Montasir. CIVILIAN_TRUST is the civilians' trust in what the unit tells them.
3. **Ranges.** The five scalar variables are integers from 0 to 10. CHARACTER_RELATIONSHIPS are integers from −3 to +3 per pair. Values are clamped at the ends of the range, and every write is logged in the save file.
4. **Flags.** A flag is a discrete state. A flag is kept only if one of these reads it: the ending resolver (ENDINGS.md section 1), a gate (MAJ-04, MAJ-05 ask, MAJ-06), or a numeric write formula in DECISION_SYSTEM.md. A flag whose only reader is scene text is removed, together with the text it would have driven (see section 3.2).
5. **Canon variables are read by declared thresholds.** TRUST, ACCOUNTABILITY, TEAM_BOND, CIVILIAN_TRUST, TRUTH_DISCLOSED and CHARACTER_RELATIONSHIPS are required persistent variables (CANON_BRIEF 5.1). Each is read by a declared threshold, gate or resolver input listed in section 5. A declared threshold may change scene form (for example, the wording or staging of a scene) without changing the ending.
6. **No cosmetic writes.** Every write in DECISION_SYSTEM.md section 1.1 has a read site listed in section 5. A write with no read site is removed, not left in place.
7. **Monotonic accountability.** ACCOUNTABILITY can only rise. Deflection gives no gain; it does not subtract. A player is not punished by a number for staying quiet; they never gain acceptance, and silence has its own recorded consequences in trust and bond.

---

## 2. Persistent variables

### 2.1 TRUST
- **What it measures:** The unit's trust in Montasir's judgement and honesty as a soldier and communicator. Held collectively by the unit (Taisir, Nafees, and the wider crew). It is not a romance or affection meter.
- **Range:** 0–10. **Starting value:** 5.
- **What changes it (from DECISION_SYSTEM section 1.1):**
  - Up: MIN-01 unit priority (+1); MAJ-01 full confession (+1); MAJ-02 refer (+1); MAJ-03 shared rite (+1); MAJ-04 named (+2) and unit (+1); MAJ-06 give-back (+1); MIN-09 apology (+1).
  - Down: MIN-04 join (−1); MAJ-01 partial or denied, when discovered in Chapter 06 (−2); MAJ-01 denied (no separate write beyond the discovery rule); MAJ-03 solitary (−1); MAJ-04 deflected (−2, or −3 after PRIVATE_CONFESSION FULL); MAJ-04 silent (−1); MAJ-05 ask-else and expose (−1).
- **Thresholds (declared, scene form):**
  - ≤ 2: the Chapter 07 team scene with Taisir plays in its cold form. The apology option (MIN-09) stays visible but the scene ends without an embrace.
  - ≥ 4: the Chapter 07 team scene includes the team reading the verified account together.
  - ≥ 7: the unit speaks for Montasir in the civil-support room, with a line that is his only public defence.
- **Read by:** MAJ-03 rite text (6 or more), MIN-09 text, Chapter 07 team scene, coda texture (ENDINGS.md sections 3 to 5). TRUST does not decide the ending category.

### 2.2 ACCOUNTABILITY
- **What it measures:** Montasir's internal acceptance of his responsibility for the forwarding and its consequences. The main axis of the Chapter 07 arc ("from believing every problem has a logical explanation, to accountability").
- **Range:** 0–10. **Starting value:** 1. Non-decreasing.
- **What changes it:**
  - Up: D1 told (+1); MIN-04 wait (+1); MIN-05 check (+1); MAJ-01 full confession (+2); MAJ-02 hold (+1); MAJ-03 shared (+1); MAJ-04 named (+1, only when its gate is met); MAJ-06 give-back (+1); MIN-09 apology (+1).
  - No change: deflection, silence, the solitary grief route, the unspoken route. These do not reward the player and do not subtract.
- **Thresholds (read by gates only):** the gates themselves are stated in ENDINGS.md section 1.1. ACCOUNTABILITY is read at the MAJ-04 gate and at the two MAJ-06 gates.
- **Read by:** MAJ-04 gate, MAJ-06 gates. It reaches the ending only through FORWARD_STANCE.

### 2.3 TEAM_BOND
- **What it measures:** The cohesion of the unit as a group: whether people eat together, cover for each other, and speak in the same room.
- **Range:** 0–10. **Starting value:** 6.
- **What changes it:**
  - Up: MIN-02 join (+1); MIN-08 play now (+1); MAJ-03 shared (+3) and official (+1); MIN-09 apology (+1); MAJ-06 give-back (+1).
  - Down: MIN-02 snap (−1); MAJ-01 denied (−1); MAJ-03 solitary (−2) and unspoken (−1); MAJ-06 old line (−1).
- **Thresholds:**
  - Resolver input: the B and C boundary is stated in ENDINGS.md section 1.2 (rules R2 and R3). This file does not restate it.
  - ≥ 5: the coda text for Ending B is fuller (ENDINGS.md section 4, record wording only).
  - ≤ 2: the Chapter 07 team scene places Heba and Taisir speaking to Montasir separately, not together. Manner only.
- **Read by:** the resolver (ENDINGS.md), Chapter 07 scene manner, coda wording.

### 2.4 CIVILIAN_TRUST
- **What it measures:** How much civilians (Dr Heba's medical network, relief-queue callers, families in the missing-person records, residents of Patenga) trust the unit's information.
- **Range:** 0–10. **Starting value:** 5.
- **What changes it:**
  - Up: MIN-01 civilian first (+1); MIN-03 listen (+1); MIN-06 with Heba (+1); MIN-07 take the line (+1, new in this revision); MAJ-02 publish (+2) and refer (+1); MAJ-03 official (+1); D3 official list (none; see DECISION_SYSTEM D3).
  - Down: MIN-01 silence (−1); MIN-06 alone (−1); MIN-07 unanswered (−1); MAJ-02 hold (−1), silence (−1); MAJ-04 named (−2), unit (−1), deflected (−2), silent (−1); MAJ-02 (d) (−1); D2 squad and aid group (−1); D3 official list (−1).
- **Thresholds (declared, scene form):**
  - ≤ 2: the Chapter 07 civilian scene at the shore is cold. The reply to the final question is received with hostility.
  - ≥ 7: the civilian scene includes a relief-queue family thanking the unit by name.
- **Read by:** Chapter 07 civilian scene, coda wording. It does not decide the ending category.

### 2.5 TRUTH_DISCLOSED
- **What it measures:** How much of the verified truth is known outside the unit.
- **Range:** 0–10. **Starting value:** 0.
- **Derived, not free-typed.** Its value is calculated at each checkpoint from these components:
  - Fabrication exposed by the investigation (canon, Chapter 06): **+4** on arrival in Chapter 06.
  - Forwarding stance: NAMED **+3**; UNIT **+2**; DEFLECTED **0**; SILENT **0** (MAJ-04 and MAJ-06 may change the stance).
  - Ahanaf's private reason made public (AHANAF_PRIVACY = EXPOSED): **+3**.
  - Queue correction published now (MAJ-02 publish): **+1**.
  - Capped at 10.
- **Possible range after Chapter 06:** 4 to 10.
- **Coda bands (record wording only, read after the resolver has chosen the coda).** These bands replace the earlier single-value thresholds, which overlapped once the queue correction is counted:
  - Ending A (NAMED): 7 to 10.
  - Ending B (UNIT, KEPT): 6 to 7.
  - Ending C (DEFLECTED or SILENT): 4 to 5. Ending C (UNIT with EXPOSED): 9 to 10.
- **Read by:** coda record text only (ENDINGS.md sections 3 to 5). It is never a resolver input.

### 2.6 CHARACTER_RELATIONSHIPS (per pair)
- **What it measures:** The personal relationship between two characters. Each pair is a separate value.
- **Range:** −3 to +3 per pair.
- **Live pairs (have a writer and a declared read):**

| Pair | Start | Writers | Declared read | Meaning of +3 / −3 |
|---|---|---|---|---|
| M–N (Montasir–Nafees) | +3 | MIN-02, MIN-08 (b), MAJ-03 (a) | ≥ 2: Montasir speaks before the recording at the finale (scene form). ≤ −1: the recording plays with no preamble | Closest friends / estranged over a joke or a lie |
| M–A (Montasir–Ahanaf) | +2 | MIN-04, MAJ-05 | ≥ 1: MAJ-05 ask gate (Ahanaf answers "keep it") | Childhood friends / a bitter, unspoken break |
| M–T (Montasir–Taisir) | 0 | D1 (told), MIN-09, MAJ-01, MAJ-02 (c), MAJ-03 (c), MAJ-06 (c) | ≥ 1: MIN-09 full truth at the shore without rupture (scene form) | Respect with a commander / open trust or open disregard |
| M–H (Montasir–Heba) | 0 | MIN-01, MIN-03, MIN-06, MIN-07, MAJ-02, MAJ-03 (c), D2, D3, D4 | ≥ 1: MIN-03 access to Heba's queue data (Chapter 04 gate). ≤ −2: Heba stands apart in the Chapter 07 scene (manner only; she is present) | Unknown / problem / ally |
| N–A (Nafees–Ahanaf) | +2 | MIN-04 | ≤ 0: no warm greeting at the Chapter 06 reunion (scene form) | Loyal friends (no family tie assumed) / Nafees has cut Ahanaf off |
| N–T (Nafees–Taisir) | +1 | MAJ-03 (a) | ≤ 0: Taisir's Chapter 07 line about the recording is omitted (scene form) | Easy respect / open breach |
| N–H (Nafees–Heba) | +1 | MAJ-03 (a) | ≥ 2: Heba reads one of Nafees's notes aloud at the finale (scene form) | Friendly banter / open friction |

- **Static pairs (no writer, no reader; removed from the live model in this revision):** A–T (Ahanaf–Taisir), A–H (Ahanaf–Heba), T–H (Taisir–Heba). Their values never change and no threshold reads them. They stay at their starting character-bible values as text only. DIR-07 is asked to confirm or remove them (REVISION_LOG, routed item).
- **Note on surnames:** Nafees Abrar and Ahanaf Abrar share a surname. No family tie is assumed (canon section 3). Montasir Mustafa and Taisir Mustafa share a surname and no relation is assumed (DEC-005).
- **Ahanaf's absence (Chapters 02 to 05):** While he is missing, A-pairs move only through stances taken about him (MIN-04). They are frozen while the team has no contact with him.
- **Nafees's absence (after Chapter 05):** N-pairs and M–N do not move through contact. They move only through remembered events (MAJ-03, MIN-08). Each moves at most ±1 at the finale.
- **Read by:** the MAJ-05 and MIN-03 gates, and the declared scene-form reads above.

---

## 3. State flags

### 3.1 Flags kept

| Flag | Values | Set by | Read by (gate, resolver or formula) |
|---|---|---|---|
| FORWARD_STANCE | NAMED, UNIT, DEFLECTED, SILENT | MAJ-04; raised only by MAJ-06 | Resolver (ENDINGS.md section 1.2); MAJ-06 gates |
| AHANAF_PRIVACY | KEPT, EXPOSED | MAJ-05. Silence (d) sets KEPT, with no separate value | Resolver (ENDINGS.md section 1.2) |
| PRIVATE_CONFESSION | FULL, PARTIAL, DENIED | MAJ-01 (a), (b), (c). Silence (d) sets no value | MAJ-04 TRUST formulas (FULL, DENIED); MAJ-01 (b) discovery write in Chapter 06 (PARTIAL) |

### 3.2 Flags removed in this revision

Each flag below had no gate, resolver input or numeric formula reading it. Its only reader was scene text in a file this department does not own, or no reader at all. The decision keeps its numeric writes. Where the flag was the only effect of an option, the option is listed in DECISION_SYSTEM as "no write".

| Removed flag | Set by | Former reader (text only) | Effect of removal |
|---|---|---|---|
| CALLER_UNANSWERED | MIN-01 (c) | Chapter 04 Heba's line | MIN-01 (c) keeps CIVILIAN_TRUST −1 |
| SELF_CHECK | MIN-05 (b), (c) | Chapter 03 investigation length | MIN-05 (b) and (c) become "no write"; MIN-05 (a) keeps ACCOUNTABILITY +1 |
| QUEUE_SILENCE | MIN-07 (c) | Chapter 05 Taisir's account | MIN-07 (c) keeps CIVILIAN_TRUST −1 and M–H −1 |
| NOTE_HELD | MIN-08 (b) | Chapter 07 delivery order | MIN-08 (b) keeps M–N +1 |
| NAFEES_HANDLING | MAJ-03 | Chapter 06 and 07 text | MAJ-03 keeps all numeric writes |
| QUEUE_STATE (and its value HEBA_INDEPENDENT) | MAJ-02 | Chapter 04 consequence, Chapter 07 civilian scene | MAJ-02 keeps all numeric writes, including M–H −2 on (d) |

Scene text that depended on these flags (for example, Heba's Chapter 04 line naming the unanswered caller) is removed from the branching design. DIR-04 is asked to remove the matching lines from the screenplay (REVISION_LOG, routed item).

### 3.3 Plot-level decision states

D1 to D4 record which option the player took. They are not flags. Each one writes only to canon variables listed in section 5 (ACCOUNTABILITY, TRUST, CIVILIAN_TRUST, CHARACTER_RELATIONSHIPS), so they need no flag. See DECISION_SYSTEM section 1.2.

---

## 4. Derived readouts used in codas

- **Stance points:** NAMED = 3, UNIT = 2, DEFLECTED = 0, SILENT = 0. Feeds TRUTH_DISCLOSED.
- **Public state:** a readout only. It is never a resolver input. The resolver reads FORWARD_STANCE, AHANAF_PRIVACY and TEAM_BOND directly (ENDINGS.md section 1).

---

## 5. Variable reader index

Every variable, pair and flag kept in this file, with its writers and its reader. The writes are the rows of DECISION_SYSTEM.md section 1.1. This index is the check that each variable has a reader.

| Variable or flag | Writers (DECISION_SYSTEM IDs) | Reader (declared) | Reader type |
|---|---|---|---|
| FORWARD_STANCE | MAJ-04, MAJ-06 | ENDINGS 1.2 resolver; MAJ-06 gates | Resolver and gate |
| AHANAF_PRIVACY | MAJ-05 | ENDINGS 1.2 resolver; MAJ-05 ask gate reads M–A | Resolver |
| PRIVATE_CONFESSION | MAJ-01 | MAJ-04 TRUST formulas; MAJ-01 (b) discovery | Formula |
| TEAM_BOND | MIN-02, MIN-08, MIN-09, MAJ-01, MAJ-03, MAJ-06 | ENDINGS 1.2 resolver; coda wording | Resolver |
| ACCOUNTABILITY | D1, MIN-04, MIN-05, MIN-09, MAJ-01, MAJ-02, MAJ-03, MAJ-04, MAJ-06 | MAJ-04 gate; MAJ-06 gates (ENDINGS 1.1) | Gate |
| TRUST | MIN-01, MIN-04, MIN-09, MAJ-01, MAJ-02, MAJ-03, MAJ-04, MAJ-05, MAJ-06 | Scene-form thresholds 2, 4, 7 (section 2.1); MAJ-03 rite text | Declared threshold |
| CIVILIAN_TRUST | MIN-01, MIN-03, MIN-06, MIN-07, MAJ-02, MAJ-03, MAJ-04, D2, D3 | Scene-form thresholds 2, 7 (section 2.4) | Declared threshold |
| TRUTH_DISCLOSED | MAJ-02 (a), MAJ-04 (derived), MAJ-05 (c) (derived) | Coda record bands (section 2.5) | Coda text |
| M–N | MIN-02, MIN-08 (b), MAJ-03 (a) | Finale scene form (section 2.6) | Declared threshold |
| M–A | MIN-04, MAJ-05 | MAJ-05 ask gate (≥ 1) | Gate |
| M–T | D1, MIN-09, MAJ-01, MAJ-02 (c), MAJ-03 (c), MAJ-06 (c) | MIN-09 threshold (≥ 1) | Declared threshold |
| M–H | MIN-01, MIN-03, MIN-06, MIN-07, MAJ-02, MAJ-03 (c), D2, D3, D4 | MIN-03 gate (≥ 1); Chapter 07 manner (≤ −2) | Gate and manner |
| N–A | MIN-04 | Chapter 06 reunion threshold (≤ 0) | Declared threshold |
| N–T | MAJ-03 (a) | Finale threshold (≤ 0) | Declared threshold |
| N–H | MAJ-03 (a) | Finale threshold (≥ 2) | Declared threshold |

Static pairs A–T, A–H and T–H have no writer and no reader; they are not in this index (section 2.6).

---

## 6. Open items for QA

1. The numeric values above are design targets and are to be playtested. The threshold rules are fixed for this draft.
2. The ASK behaviour in MAJ-05 depends on an unresolved canon item (DECISION_SYSTEM.md, ASSUMPTION A-1). The variable mechanics do not depend on the content of the private reason.
3. The pair-value starting points and the declared scene-form thresholds for N–A, N–T, N–H and M–N are creative assumptions (label: ASSUMPTION). DIR-07 confirms the starting values.
4. QA re-runs the variable read and write audit (section 5 against DECISION_SYSTEM section 1.1) after the revisions.
