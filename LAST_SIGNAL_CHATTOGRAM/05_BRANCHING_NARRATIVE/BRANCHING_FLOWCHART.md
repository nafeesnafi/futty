# BRANCHING FLOWCHART — LAST SIGNAL: CHATTOGRAM

**Department:** Creativity and Innovation (Creative Director, DIR-03), 05_BRANCHING_NARRATIVE
**Status:** UNDER REVIEW — pending independent QA (Gates 1–6). Not COMPLETE.
**Companion files:** `DECISION_SYSTEM.md`, `NARRATIVE_VARIABLES.md`, `ENDINGS.md`.
**Note on rendering:** the Mermaid block below is written to standard `flowchart TD` syntax. It was checked by reading, not by rendering, because no renderer is available to this department. QA should render it once before approval (Gate 5).

---

## 1. Flowchart

```mermaid
flowchart TD
    PRO["Prologue THE FIRST DAY<br/>Initialise variables at starting values"]

    subgraph CH1["Chapter 01 THE STATIC"]
        M1["MIN-01 Answer order in the outage"]
        M2["MIN-02 Nafees's joke"]
        M3["MIN-03 Heba's first contact"]
    end

    CP1["Checkpoint 1<br/>TRUST, CIVILIAN_TRUST, TEAM_BOND, M-N, M-H, M-T"]

    subgraph CH2["Chapter 02 UNVERIFIED"]
        FWD["Canon event: Montasir forwards the recording before verifying (fixed)"]
        M4["MIN-04 Team speculation about Ahanaf"]
        M5["MIN-05 Metadata check"]
    end

    CP2["Checkpoint 2<br/>ACCOUNTABILITY band, SELF_CHECK, M-A"]

    subgraph CH3["Chapter 03 NAMES ON THE LIST"]
        MJ1["MAJ-01 Private confession to Taisir"]
        M6["MIN-06 Missing-person desk"]
    end

    CP3["Checkpoint 3<br/>PRIVATE_CONFESSION, M-T"]

    subgraph CH4["Chapter 04 THE HUMAN QUEUE"]
        MJ2["MAJ-02 Relief-queue correction"]
        M7["MIN-07 Civilian call left unanswered"]
    end

    CP4["Checkpoint 4<br/>QUEUE_STATE, TRUTH_DISCLOSED plus 1 if published"]

    subgraph CH5["Chapter 05 THE QUIET HOUR"]
        MJ3["MAJ-03 How the unit handles Nafees's loss"]
        M8["MIN-08 Nafees's last voice note"]
    end

    CP5["Checkpoint 5<br/>NAFEES_HANDLING, TEAM_BOND, M-N"]

    subgraph CH6["Chapter 06 THE SOURCE"]
        EXP["Canon event: Ahanaf found alive, recording exposed (fixed)"]
        MJ4["MAJ-04 Public acknowledgment of the forwarding"]
        GATE1{"Named statement: ACCOUNTABILITY at least 5?"}
        MJ5["MAJ-05 Ahanaf's private reason"]
    end

    CP6["Checkpoint 6<br/>FORWARD_STANCE, AHANAF_PRIVACY"]

    subgraph CH7["Chapter 07 THE LAST SIGNAL at Patenga Sea Beach"]
        M9["MIN-09 Apology to Taisir"]
        MJ6["MAJ-06 The Patenga reply"]
        GATE2{"Raise stance? UNIT to NAMED needs ACCOUNTABILITY 6, DEFLECTED or SILENT to UNIT needs 5"}
        REC["Nafees's recording delivered (all endings)"]
    end

    ACC["Accumulated state<br/>ACCOUNTABILITY, TEAM_BOND, TRUST, CIVILIAN_TRUST, TRUTH_DISCLOSED, pairs"]

    PREC["Overlap precedence<br/>1 stance, then 2 privacy, then 3 bond"]

    RES{"Resolver R1 to R5<br/>total, deterministic"}

    A["ENDING A THE TRUTH"]
    B["ENDING B THE BROTHERHOOD"]
    C["ENDING C THE SILENCE"]

    PRO --> M1 --> M2 --> M3 --> CP1
    CP1 --> FWD --> M4 --> M5 --> CP2
    CP2 --> MJ1 --> M6 --> CP3
    CP3 --> MJ2 --> M7 --> CP4
    CP4 --> MJ3 --> M8 --> CP5
    CP5 --> EXP --> MJ4 --> GATE1
    GATE1 -->|"Named, ACCOUNTABILITY 5 or more"| MJ5
    GATE1 -->|"Named but below 5, recorded as UNIT"| MJ5
    GATE1 -->|"Unit, deflected or silent"| MJ5
    MJ5 --> CP6 --> M9 --> MJ6 --> GATE2
    GATE2 --> REC --> RES

    CP1 -. "writes" .-> ACC
    CP2 -. "writes" .-> ACC
    CP3 -. "writes" .-> ACC
    CP4 -. "writes" .-> ACC
    CP5 -. "writes" .-> ACC
    CP6 -. "writes" .-> ACC
    ACC -. "gates" .-> GATE1
    ACC -. "gates" .-> GATE2
    ACC -. "feeds" .-> RES

    RES -->|"R1 stance NAMED"| A
    RES -->|"R2 UNIT, KEPT, bond 3 or more"| B
    RES -->|"R3 UNIT, KEPT, bond 2 or less"| C
    RES -->|"R4 UNIT, EXPOSED"| C
    RES -->|"R5 DEFLECTED or SILENT"| C

    RES -. "conflicts resolved by" .-> PREC
    PREC -. "no state falls through" .-> RES
```

---

## 2. Text legend

**Node shapes.** Rectangles are scenes or decisions. Rounded labels named "Checkpoint" are points where the variables are saved and summarised. Diamonds are gates or the resolver. Subgraphs group each chapter.

**Node prefixes.** MIN-nn is a minor decision (see DECISION_SYSTEM.md section 5). MAJ-nn is a major decision (section 6). "Canon event" nodes are fixed story events that do not branch: the forward (Chapter 02), and the exposure and Ahanaf's return (Chapter 06). They are shown so the player's choices can be read in context.

**Solid arrows.** The main story path. Every chapter runs in order; no chapter is skipped and no chapter ends early. Choices inside a chapter do not change the order of scenes.

**Dotted arrows labelled "writes".** Each checkpoint saves the variables set by the chapter that precedes it into the accumulated state. The accumulated state is the only place the later gates and the resolver read from. It is not shown as a score.

**Dotted arrows labelled "gates".** Two places read the accumulated state before a stance can change. The first is the MAJ-04 gate: a NAMED statement is complete only at ACCOUNTABILITY 5 or more; below that it is recorded as UNIT ("stopped short"). The second is the MAJ-06 gate: a silent or deflecting stance can be raised to UNIT at ACCOUNTABILITY 5 or more, and a UNIT stance can be raised to NAMED at ACCOUNTABILITY 6 or more.

**Dotted arrow "feeds" into the resolver.** TEAM_BOND, which the resolver reads directly, is part of the accumulated state. The stance and privacy values are set in Chapter 06 and raised in Chapter 07 and are carried through the checkpoints.

**The resolver.** Labels R1 to R5 are the resolver rules in ENDINGS.md section 1.2. The resolver takes exactly one path for any combination of inputs. The overlap precedence node records the order in which conditions are tested (stance, then privacy, then bond), which is the fallback rule in ENDINGS.md section 1.4.

**Why the ending is not one choice.** The final ending depends on:

- ACCOUNTABILITY, which is built or not built in Chapters 02 (MIN-04 Wait, MIN-05 Check), 03 (MAJ-01 Full), 04 (MAJ-02 Hold), 05 (MAJ-03 Shared), and 07 (MIN-09, MAJ-06 give-back). It sets the MAJ-04 and MAJ-06 gates.
- FORWARD_STANCE, set in Chapter 06 by MAJ-04 and raised only by the Chapter 07 gate.
- AHANAF_PRIVACY, set in Chapter 06 by MAJ-05. It depends on M–A, which is shaped in Chapters 01 (MIN-02), 02 (MIN-04) and 06 itself.
- TEAM_BOND, shaped in Chapters 01 (MIN-02), 03 (MAJ-01), 05 (MAJ-03, MIN-08) and 07 (MIN-09, MAJ-06).

No single decision decides the ending. A change in any of Chapters 02, 03, 04, 05 or 07 can move the outcome only through the gates and the resolver.

**Silence in the flowchart.** Every decision node has a "Say nothing" option (DECISION_SYSTEM.md section 3). Silence is recorded and follows the same path through the chart. It is not shown as a separate branch to keep the diagram readable.

**Time pressure in the flowchart.** Time windows exist only in Chapter 01 (MIN-01), Chapter 02 (speculation pacing, MIN-04) and Chapter 04 (MIN-07). None of the grief or reveal scenes (Chapter 05, MAJ-03; Chapter 06 reveal; Chapter 07) is timed.

**Fallback in the flowchart.** The only fallback branches are the two lines to Ending C from UNIT in R3 and R4, and the overlap precedence node. Good-faith play cannot reach R3 without declining both Chapter 07 bond options (ENDINGS.md section 1.4, item 4).

---

## 3. Checkpoint contents

| Checkpoint | After | Written to accumulated state |
|---|---|---|
| CP1 | Chapter 01 | TRUST, CIVILIAN_TRUST, TEAM_BOND, M–N, M–H, M–T, CALLER_UNANSWERED |
| CP2 | Chapter 02 | ACCOUNTABILITY band, SELF_CHECK, M–A, N–A, TRUST after speculation |
| CP3 | Chapter 03 | PRIVATE_CONFESSION, M–T, TRUST, ACCOUNTABILITY |
| CP4 | Chapter 04 | QUEUE_STATE, QUEUE_SILENCE, CIVILIAN_TRUST, TRUTH_DISCLOSED (correction point) |
| CP5 | Chapter 05 | NAFEES_HANDLING, NOTE_HELD, TEAM_BOND, M–N, N–T, N–H |
| CP6 | Chapter 06 | FORWARD_STANCE, AHANAF_PRIVACY, TRUST, CIVILIAN_TRUST, TRUTH_DISCLOSED |

The Chapter 07 scene reads CP6 and writes only the MAJ-06 gate result and the final bond values. The resolver then runs once.
