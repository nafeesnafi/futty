# BRANCHING FLOWCHART — LAST SIGNAL: CHATTOGRAM

**Department:** Creativity and Innovation (Creative Director, DIR-03), 05_BRANCHING_NARRATIVE
**Status:** UNDER REVIEW — pending independent QA (Gates 1–6). Not COMPLETE.
**Companion files:** `DECISION_SYSTEM.md`, `NARRATIVE_VARIABLES.md`, `ENDINGS.md` (the only statement of the ending rule).
**Note on rendering:** the Mermaid block below is written in plain `flowchart TD` syntax, with quoted labels, pipe-style edge labels and no node named `end`. It was checked by reading, not by rendering, because no renderer is available to this department. QA should render it once before approval (Gate 5). This status is not claimed as verified.

---

## 1. Flowchart

```mermaid
flowchart TD
    PRO["Prologue THE FIRST DAY<br/>Starting values set"]

    subgraph CH1["Chapter 01 THE STATIC"]
        M1["MIN-01 Answer order in the outage"]
        M2["MIN-02 Nafees's joke"]
        M3["MIN-03 Heba's first contact"]
        D1["D1 Day 6 check: TOLD or NOT TOLD"]
    end

    CP1["Checkpoint 1: save to accumulated state"]

    subgraph CH2["Chapter 02 UNVERIFIED"]
        FWD["Canon event: forward before verifying (fixed)"]
        D2["D2 Forward to aid group: SQUAD ONLY or SQUAD AND AID GROUP"]
        M4["MIN-04 Team speculation about Ahanaf"]
        M5["MIN-05 Metadata check"]
    end

    CP2["Checkpoint 2: save to accumulated state"]

    subgraph CH3["Chapter 03 NAMES ON THE LIST"]
        MJ1["MAJ-01 Private confession to Taisir"]
        M6["MIN-06 Missing-person desk"]
        D3["D3 Search list: OFFICIAL or HEBA"]
    end

    CP3["Checkpoint 3: save to accumulated state"]

    subgraph CH4["Chapter 04 THE HUMAN QUEUE"]
        MJ2["MAJ-02 Relief-queue correction"]
        M7["MIN-07 Civilian call left unanswered"]
        D4["D4 Boat-team list: JOINT or HEBA"]
    end

    CP4["Checkpoint 4: save to accumulated state"]

    subgraph CH5["Chapter 05 THE QUIET HOUR"]
        MJ3["MAJ-03 How the unit handles Nafees's loss"]
        M8["MIN-08 Nafees's last voice note"]
    end

    CP5["Checkpoint 5: save to accumulated state"]

    subgraph CH6["Chapter 06 THE SOURCE"]
        EXP["Canon event: Ahanaf found alive, recording exposed (fixed)"]
        MJ4["MAJ-04 Public acknowledgment of the forwarding"]
        GATE1{"MAJ-04 statement gate (ENDINGS 1.1)"}
        MJ5["MAJ-05 Ahanaf's private reason"]
    end

    CP6["Checkpoint 6: save to accumulated state"]

    subgraph CH7["Chapter 07 THE LAST SIGNAL"]
        M9["MIN-09 Apology to Taisir"]
        MJ6["MAJ-06 The Patenga reply"]
        GATE2{"MAJ-06 stance gate (ENDINGS 1.1)"}
    end

    FIN["Patenga finale, identical in every ending: morning, recording, reply, question in narration, sea surge, cut, final card of four check-ins"]

    RES{"Resolver, runs once (ENDINGS 1.2)"}

    A["Coda A THE TRUTH (record)"]
    B["Coda B THE BROTHERHOOD (record)"]
    C["Coda C THE SILENCE (record)"]

    STATE["Accumulated state"]

    PRO --> M1 --> M2 --> M3 --> D1 --> CP1
    CP1 --> FWD --> D2 --> M4 --> M5 --> CP2
    CP2 --> MJ1 --> M6 --> D3 --> CP3
    CP3 --> MJ2 --> M7 --> D4 --> CP4
    CP4 --> MJ3 --> M8 --> CP5
    CP5 --> EXP --> MJ4 --> GATE1
    GATE1 --> MJ5 --> CP6 --> M9 --> MJ6 --> GATE2
    GATE2 --> FIN --> RES

    RES -->|"R1"| A
    RES -->|"R2"| B
    RES -->|"R3"| C
    RES -->|"R4"| C
    RES -->|"R5"| C

    CP1 -.->|"saves"| STATE
    CP2 -.->|"saves"| STATE
    CP3 -.->|"saves"| STATE
    CP4 -.->|"saves"| STATE
    CP5 -.->|"saves"| STATE
    CP6 -.->|"saves"| STATE
    STATE -.->|"read by"| GATE1
    STATE -.->|"read by"| GATE2
    STATE -.->|"read by"| RES
```

---

## 2. Text legend

**Node shapes.** Rectangles are scenes, decisions and the finale. Rounded labels named "Checkpoint" are points where the variables are saved into the accumulated state. Diamonds are gates or the resolver. Subgraphs group each chapter.

**Node prefixes.** MIN-nn is a minor decision and MAJ-nn is a major decision (DECISION_SYSTEM.md section 1.1). D1 to D4 are plot-level decisions (DECISION_SYSTEM.md section 1.2), with the IDs and option names the screenplay uses. "Canon event" nodes are fixed story events that do not branch.

**Solid arrows.** The main story path. Every chapter runs in order; no chapter is skipped and no chapter ends early. Choices inside a chapter do not change the order of scenes.

**Dotted arrows "saves" and "read by".** Each checkpoint saves the variables set by the chapter that precedes it into the accumulated state. The accumulated state is read by the two gates and by the resolver. It is not shown as a score.

**The finale.** After the MAJ-06 gate, one finale node runs. Its beats are the same in every ending (ENDINGS.md section 2). It then passes to the resolver, which runs once and selects one coda. The coda is the record, not a different ending of the events.

**Resolver edges.** The edge labels R1 to R5 point to the rules in ENDINGS.md section 1.2. The flowchart does not restate the rules.

**Why the ending is not one choice.** The record depends on the accumulated state and the stance. ACCOUNTABILITY is built in Chapters 01 (D1 told), 02 (MIN-04 Wait, MIN-05 Check), 03 (MAJ-01 Full), 04 (MAJ-02 Hold), 05 (MAJ-03 Shared) and 07 (MIN-09, MAJ-06 give-back). It sets the MAJ-04 and MAJ-06 gates. FORWARD_STANCE is set in Chapter 06 by MAJ-04 and raised only by the Chapter 07 gate. AHANAF_PRIVACY is set by MAJ-05. TEAM_BOND is shaped in Chapters 01 (MIN-02), 03 (MAJ-01), 05 (MAJ-03, MIN-08) and 07 (MIN-09, MAJ-06).

**Silence in the flowchart.** Every decision node has a "Say nothing" option (DECISION_SYSTEM.md section 3). Silence is recorded and follows the same path through the chart. It is not shown as a separate branch to keep the diagram readable.

**Time pressure in the flowchart.** Time windows exist only in Chapter 01 (MIN-01), Chapter 02 (speculation pacing, MIN-04) and Chapter 04 (MIN-07). None of the grief or reveal scenes (Chapter 05, MAJ-03; Chapter 06 reveal; Chapter 07) is timed, and the finale has no timer.

---

## 3. Checkpoint contents

| Checkpoint | After | Written to accumulated state |
|---|---|---|
| CP1 | Chapter 01 | TRUST, CIVILIAN_TRUST, TEAM_BOND, ACCOUNTABILITY (D1 told), M–N, M–H, M–T |
| CP2 | Chapter 02 | ACCOUNTABILITY, TRUST, M–A, N–A |
| CP3 | Chapter 03 | PRIVATE_CONFESSION, M–T, TRUST, ACCOUNTABILITY, CIVILIAN_TRUST (D3 official) |
| CP4 | Chapter 04 | CIVILIAN_TRUST, TRUTH_DISCLOSED (correction point), M–H |
| CP5 | Chapter 05 | TEAM_BOND, TRUST, ACCOUNTABILITY, M–N, N–T, N–H |
| CP6 | Chapter 06 | FORWARD_STANCE, AHANAF_PRIVACY, TRUST, CIVILIAN_TRUST, TRUTH_DISCLOSED |

Chapter 07 reads CP6 and writes only the MAJ-06 gate result and the final bond values. The resolver then runs once, after the finale beats.
