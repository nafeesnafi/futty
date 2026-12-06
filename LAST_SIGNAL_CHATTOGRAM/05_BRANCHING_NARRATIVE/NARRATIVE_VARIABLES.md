# NARRATIVE VARIABLES — LAST SIGNAL: CHATTOGRAM

**Department:** Creativity and Innovation (Creative Director, DIR-03), 05_BRANCHING_NARRATIVE
**Status:** UNDER REVIEW — pending independent QA (Gates 1–6). Not COMPLETE.
**Task reference:** No TASK-BOARD ID has been issued for this assignment. The COO is asked to log one; until then this file is traceable only to the Creative Director assignment.
**Canon basis:** `../CANON_BRIEF.md` sections 2, 3, 4 and 5. Canon events that are not choices are listed in section 1 and are never variable-driven.

---

## 1. Rules for the variable system

1. **Canon events are fixed.** Montasir forwards the fabricated recording before verifying it (Chapter 02). Nafees is lost while helping civilians (Chapter 05). Ahanaf is found alive and the recording is exposed (Chapter 06). Nafees's recording is delivered in Chapter 07 in every ending. Variables govern how the player responds to these events, never whether they happen.
2. **Separate axes.** Each persistent variable measures one thing. ACCOUNTABILITY is Montasir's own acceptance of his part. TRUTH_DISCLOSED is what the public knows. They are different, so Ending B (high accountability, high team bond, low public disclosure of private detail) is reachable. TRUST is the unit's trust in Montasir. CIVILIAN_TRUST is the civilians' trust in what the unit tells them.
3. **Ranges.** The five scalar variables are integers from 0 to 10. CHARACTER_RELATIONSHIPS are integers from −3 to +3 per pair. Values are clamped at the ends of the range, and every write is logged in the save file.
4. **Flags are not persistent variables.** Discrete states such as FORWARD_STANCE and AHANAF_PRIVACY are recorded as named flags. They are listed in section 3 because the ending resolver reads them.
5. **No cosmetic writes.** Every write is read by at least one later scene, option, mission state or ending rule. The decision-to-variable table in section 5 shows the read sites.
6. **Monotonic accountability.** ACCOUNTABILITY can only rise. Deflection gives no gain; it does not subtract. A player is not punished by a number for staying quiet; they simply never gain acceptance, and silence has its own recorded consequences in trust and bond.

---

## 2. Persistent variables

### 2.1 TRUST
- **What it measures:** The unit's trust in Montasir's judgement and honesty as a soldier and communicator. Held collectively by the unit (Taisir, Nafees, and the wider crew). It is not a romance or affection meter.
- **Range:** 0–10. **Starting value:** 5.
- **What changes it:**
  - Up: honest admission to Taisir (MAJ-01 Full), sharing the grief rite (MAJ-03 Shared), naming the forwarding in his own voice (MAJ-04 Named), apology to Taisir (MIN-09), unit-priority call in the first outage (MIN-01 Unit priority).
  - Down: joining the speculation about Ahanaf (MIN-04 Join), denial or partial confession discovered later (MAJ-01 Partial, Denied), deflecting the forwarding (MAJ-04 Deflected), grief handled alone (MAJ-03 Solitary), exposing Ahanaf's private reason (MAJ-05 Exposed).
- **Thresholds:**
  - ≤ 2: Taisir's Chapter 07 reconciliation scene plays in its cold form. The apology option (MIN-09) stays visible but the scene ends without an embrace.
  - ≥ 4: the unit's Chapter 07 scene includes the team reading the verified account together.
  - ≥ 7: the unit speaks for Montasir in the civil-support room, with a line that is his only public defence.
- **Read by:** MAJ-03 options (the Shared rite text changes at 6+), MIN-09 text, Chapter 07 team scene, Ending texture (ENDINGS.md). TRUST does not decide the ending category.

### 2.2 ACCOUNTABILITY
- **What it measures:** Montasir's internal acceptance of his responsibility for the forwarding and its consequences. The main axis of the Chapter 07 arc ("from believing every problem has a logical explanation, to accountability").
- **Range:** 0–10. **Starting value:** 1. Non-decreasing.
- **What changes it:**
  - Up: checking the file's metadata himself (MIN-05 Check, +1); full confession to Taisir (MAJ-01 Full, +2); refusing to join speculation and saying "wait for facts" (MIN-04 Wait, +1); the shared rite, where he speaks the truth about Nafees (MAJ-03 Shared, +1); holding the queue to verify rather than publish (MAJ-02 Hold, +1); naming the forwarding (MAJ-04 Named, +1, only when the gate is met); giving the final question back to the unit (MAJ-06, +1); apology to Taisir (MIN-09, +1).
  - No change: deflection, silence, the solitary grief route. These do not reward the player and do not subtract.
- **Thresholds:**
  - ≥ 5: the NAMED statement is complete (MAJ-04). Below 5, choosing NAMED produces a statement that stops short and is recorded as UNIT ("stopped short").
  - ≥ 5: the silent or deflecting stance can be raised to UNIT at the Patenga reply (MAJ-06).
  - ≥ 6: a stopped-short UNIT can be raised to NAMED at the Patenga reply (MAJ-06).
- **Read by:** MAJ-04 gate, MAJ-06 gates, Chapter 07 reflection scene, ENDINGS resolver (indirectly, through FORWARD_STANCE).

### 2.3 TEAM_BOND
- **What it measures:** The cohesion of the unit as a group: whether people eat together, cover for each other, and speak in the same room.
- **Range:** 0–10. **Starting value:** 6.
- **What changes it:**
  - Up: joining Nafees's joke in the first outage (MIN-02 Join, +1); the shared rite (MAJ-03 Shared, +3); the official-honour route (MAJ-03 Official, +1); playing the last voice note now (MIN-08 Play, +1); apology to Taisir (MIN-09, +1); the question given back (MAJ-06, +1).
  - Down: snapping at Nafees (MIN-02 Snap, −1); denial to Taisir (MAJ-01 Denied, −1); the solitary route (MAJ-03 Solitary, −2); the unspoken route (MAJ-03 Unspoken, −1); the old line said at Patenga (MAJ-06 Old line, −1).
- **Thresholds:**
  - ≥ 3: the minimum for Ending B. Below 3 with privacy kept and a verified account, Ending C applies (see ENDINGS.md).
  - ≥ 5: Ending B is written with a warm, shared final scene. Below 5 it is written with a fragile, rebuilt-in-progress scene.
  - ≤ 2: the unit's Chapter 07 scene is held apart. Heba and Taisir speak to Montasir separately, not together.
- **Read by:** Ending B gate, Chapter 05 unit scenes, Chapter 07 scenes.

### 2.4 CIVILIAN_TRUST
- **What it measures:** How much civilians (Dr Heba's medical network, relief-queue callers, families in the missing-person records, residents of Patenga) trust the unit's information.
- **Range:** 0–10. **Starting value:** 5.
- **What changes it:**
  - Up: answering the civilian caller first (MIN-01, +1); listening to Heba's account (MIN-03, +1); going to the missing-person desk with Heba (MIN-06, +1); publishing the verified queue correction now (MAJ-02 Publish, +2); referring the queue to Taisir (MAJ-02 Refer, +1); the official-honour route as seen by civilians (MAJ-03 Official, +1).
  - Down: leaving the caller unanswered (MIN-01 Silence, −1; MIN-07, −1); going to the desk alone (MIN-06 Alone, −1); holding without telling Heba (MAJ-02 Hold, −1); Heba going to her own channel (MAJ-02 Silence, −1); the forwarding named (MAJ-04 Named, −2); the forwarding unit-level (MAJ-04 Unit, −1); deflecting (MAJ-04 Deflected, −2); silence on the forwarding (MAJ-04 Silent, −1).
- **Thresholds:**
  - ≤ 2: the Chapter 07 civilian scene at the Patenga shore is cold. The reply to the final question is received with hostility.
  - ≥ 7: the civilian scene includes a relief-queue family thanking the unit by name.
- **Read by:** MAJ-02 consequences, Chapter 07 civilian scene, ENDINGS texture. It does not decide the ending category.

### 2.5 TRUTH_DISCLOSED
- **What it measures:** How much of the verified truth is known outside the unit.
- **Range:** 0–10. **Starting value:** 0.
- **Derived, not free-typed.** Its value is calculated at each checkpoint from these components:
  - Fabrication exposed by the investigation (canon, Chapter 06): **+4** on arrival in Chapter 06.
  - Forwarding stance: NAMED **+3**; UNIT **+2**; DEFLECTED **0**; SILENT **0** (MAJ-04 and MAJ-06 may change the stance).
  - Ahanaf's private reason made public (AHANAF_PRIVACY = EXPOSED): **+3**.
  - Queue correction published now (MAJ-02 Publish): **+1**.
  - Capped at 10.
- **Possible range after Chapter 06:** 4 to 10. A value of 4 means the fabrication is public and nothing else is.
- **Thresholds:**
  - 4: the fabrication is public but the forwarding and the private detail are not. This is Ending C's public state.
  - 6: the verified account, with the unit's forwarding named. This is the public state of Ending B.
  - 7 or more with the private detail kept: Ending A's public state, where Montasir has named himself.
  - 10: fully disclosed, which is Ending A with the private detail exposed.
- **Read by:** Chapter 06 and 07 public scenes, press and review text, ENDINGS final-consequence text.

### 2.6 CHARACTER_RELATIONSHIPS (per pair)
- **What it measures:** The personal relationship between two characters. Each pair is a separate value.
- **Range:** −3 to +3 per pair. **Starting values** are listed below.
- **Pair list (all ten pairs among the five named characters):**

| Pair | Start | Meaning of +3 / −3 |
|---|---|---|
| M–N (Montasir–Nafees) | +3 | Closest friends, teasing and trusting / estranged over a joke or a lie |
| M–A (Montasir–Ahanaf) | +2 | Childhood friends, reserved / a bitter, unspoken break |
| M–T (Montasir–Taisir) | 0 | Respect and distance with a commander / open disregard or open trust |
| M–H (Montasir–Heba) | 0 | Unknown to each other / Heba treats him as a problem / Heba treats him as an ally |
| N–A (Nafees–Ahanaf) | +2 | Loyal friends (no family tie assumed) / Nafees has cut Ahanaf off |
| N–T (Nafees–Taisir) | +1 | Easy respect / a disagreement that has become a breach |
| N–H (Nafees–Heba) | +1 | Friendly banter / open friction |
| A–T (Ahanaf–Taisir) | +1 | Respectful / Ahanaf is in open conflict with her |
| A–H (Ahanaf–Heba) | 0 | Unknown / hostile |
| T–H (Taisir–Heba) | 0 | Working professional respect / open rivalry between command and civilian doctor |

- **Note on surnames:** Nafees Abrar and Ahanaf Abrar share a surname. No family tie is assumed (canon section 3). Montasir Mustafa and Taisir Mustafa share a surname and no relation is assumed (DEC-005).
- **Ahanaf's absence (Chapters 02 to 05):** While he is missing, A-pairs move only through stances taken about him: MIN-04 (defend, wait, or join), the team's blame, and the accusing recording. They are frozen while the team has no contact with him.
- **Nafees's absence (after Chapter 05):** N-pairs do not move through contact. They move only through remembered events: MAJ-03 (the rite or the route chosen) and the recording and the last voice note in Chapter 07. Each N-pair moves at most ±1 in Chapter 07.
- **Thresholds that are read:**
  - M–A ≥ 1 allows the ASK option in MAJ-05 to produce a "keep it" answer from Ahanaf. Otherwise the same ask produces "do what you have to".
  - M–T ≥ 1 allows Taisir to be told the full truth at the Patenga shore without a rupture (MIN-09).
  - M–H ≤ −2 locks Heba out of the Chapter 07 scene with Montasir.
- **Read by:** MAJ-05, MAJ-06, MIN-09, Chapter 07 scenes.

---

## 3. State flags (not persistent variables, read by the resolver)

| Flag | Values | Set by | Read by |
|---|---|---|---|
| FORWARD_STANCE | NAMED, UNIT, DEFLECTED, SILENT | MAJ-04, raised only by MAJ-06 | Resolver, TRUTH_DISCLOSED, MAJ-06 gates |
| AHANAF_PRIVACY | KEPT, EXPOSED | MAJ-05 (silence defaults to KEPT, flagged UNDECIDED) | Resolver, TRUTH_DISCLOSED |
| PRIVATE_CONFESSION | FULL, PARTIAL, DENIED, SILENT | MAJ-01 | Chapter 06 Taisir scene, TRUST correction, MAJ-04 TRUST effect |
| SELF_CHECK | TRUE, FALSE | MIN-05 | Chapter 03 investigation length |
| NAFEES_HANDLING | SHARED, OFFICIAL, SOLITARY, UNSPOKEN | MAJ-03 | Chapter 06 and 07 text |
| QUEUE_STATE | PUBLISHED, HELD, REFERRED, HEBA_INDEPENDENT | MAJ-02 | Chapter 04 consequence, Chapter 07 civilian scene |
| CALLER_UNANSWERED | TRUE, FALSE | MIN-01 Silence | Chapter 04 Heba's line |
| QUEUE_SILENCE | TRUE, FALSE | MIN-07 | Chapter 05 Taisir's account |
| NOTE_HELD | TRUE, FALSE | MIN-08 | Chapter 07 Nafees delivery order |

---

## 4. Derived readouts used in endings

- **Stance points:** NAMED = 3, UNIT = 2, DEFLECTED = 0, SILENT = 0. Feeds TRUTH_DISCLOSED.
- **Public state:** a readout only. It is never a resolver input. The resolver reads FORWARD_STANCE, AHANAF_PRIVACY and TEAM_BOND directly (see ENDINGS.md).

---

## 5. Decision-to-variable table

Values are the writes made by each decision. Blank means no write. "Flag" lists the flag set. Pair writes use the notation pair +n or −n.

| ID | Chapter | Choice (short) | TRUST | ACC | BOND | CIV | TRUTH (direct) | Pair writes | Flag | Later read |
|---|---|---|---|---|---|---|---|---|---|---|
| MIN-01 | 01 | Answer order in the first outage | Unit priority +1 | | | Civilian first +1; Silence −1 | | M–H +1 (civilian first) | CALLER_UNANSWERED (silence) | Ch04 Heba line |
| MIN-02 | 01 | Nafees's joke during the outage | | | Join +1; Snap −1 | | | M–N +1 (join) / −1 (snap) | | Ch05 M–N tone |
| MIN-03 | 01 | Heba's first contact | | | | Listen +1; Logistics 0 | | M–H +1 (listen) / −1 (logistics) | | Ch04 queue data access |
| MIN-04 | 02 | Team speculation about Ahanaf | Join −1 | Wait +1 | | | | Defend: N–A +1, M–A +1; Join: N–A −1, M–A −1 | | Ch06 reunion opening |
| MIN-05 | 02 | Check the recording's metadata | | Check +1 | | | | | SELF_CHECK | Ch03 investigation length |
| MAJ-01 | 03 | Private confession to Taisir | Full +1; Partial/Denied later −2 | Full +2 | Denied −1 | | | M–T +2 (Full); −2 (Denied); −1 (Silent) | PRIVATE_CONFESSION | Ch06 Taisir scene, TRUST correction |
| MIN-06 | 03 | Missing-person desk | | | | With Heba +1; Alone −1 | | M–H +1 (with Heba) / −1 (alone) | | Ch04 queue sheet |
| MAJ-02 | 04 | Relief-queue correction | Refer +1 | Hold +1 | | Publish +2; Hold −1; Refer +1; Silence −1 | Publish +1 | M–H +1 (Publish) / −2 (Silence); M–T +1 (Refer) | QUEUE_STATE | Ch07 civilian scene, endings |
| MIN-07 | 04 | Leave a civilian call unanswered | | | | −1 | | M–H −1 | QUEUE_SILENCE | Ch05 Taisir account |
| MAJ-03 | 05 | Nafees's loss, how the unit handles it | Shared +1; Solitary −1 | Shared +1 | Shared +3; Official +1; Solitary −2; Unspoken −1 | Official +1 | | Shared: M–N +1, N–T +1, N–H +1; Solitary: M–T −1, M–H −1 | NAFEES_HANDLING | Ch06 and 07 text, M–N for Ch07 |
| MIN-08 | 05 | Nafees's last voice note now or later | | | Play +1 | | | Hold: M–N +1 | NOTE_HELD | Ch07 delivery order |
| MAJ-04 | 06 | Public acknowledgment of forwarding | Named +2; Unit +1; Deflected −2 (−3 after Full); Silent −1 | Named +1 (gate ACC ≥ 5) | | Named −2; Unit −1; Deflected −2; Silent −1 | Named +3; Unit +2 (see §4) | | FORWARD_STANCE | Resolver |
| MAJ-05 | 06 | Ahanaf's private reason | Exposed −1 | | | | Exposed +3 | Ask (M–A ≥ 1) +1 / Ask (else) −1; Expose −2; Silence −1 | AHANAF_PRIVACY (default KEPT if silent) | Resolver |
| MIN-09 | 07 | Apology to Taisir | +1 | Apology +1 | Apology +1 | | | M–T +2 | | Ch07 Taisir scene |
| MAJ-06 | 07 | The Patenga reply | Give back +1 | Give back +1 | Give back +1; Old line −1 | | | Old line: M–T −1 | Raises FORWARD_STANCE only if gates are met | Resolver |

**Consistency check:** every write above appears in the decision entries of DECISION_SYSTEM.md. Changes to a value require a DECISION_REGISTER entry first (canon section 3, rule 4).

---

## 6. Open items for QA

1. The numeric values above are design targets and are to be playtested. The threshold rules are fixed for this draft.
2. The ASK behaviour in MAJ-05 depends on an unresolved canon item (see DECISION_SYSTEM.md, ASSUMPTION A-1). The variable mechanics do not depend on the content of the private reason.
3. Pair-value starting points are creative assumptions (label: ASSUMPTION) and are to be confirmed by the Character Director (dir-07).
