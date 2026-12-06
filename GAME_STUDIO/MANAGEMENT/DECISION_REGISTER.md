# Decision Register

Every decision that changes structure, scope, approved content, or process is recorded here. Entries are append-only; a later decision supersedes an earlier one by a new entry that names it.

| ID | Date | Decision | Reason | Decided by | Status |
|---|---|---|---|---|---|
| D-001 | 2026-12-06 | No separate "Department Manager" layer. Directors manage workers directly. | The owner's hierarchy lists the layer, but no department defines it. A layer with no spec would create ambiguous ownership. | CEO (establishment) | Active |
| D-002 | 2026-12-06 | QA Director reports to the CEO, not to the COO or CPO. | COO owns deadlines and CPO owns acceptance; QA verdicts must not bend to either. | CEO (establishment) | Active |
| D-003 | 2026-12-06 | Overlapping titles are separated by boundaries in `ORGANIZATION/RESPONSIBILITY_MATRIX.md`, not merged. | The owner specified these titles; each keeps its own ID and a written boundary. | CEO (establishment) | Active |
| D-004 | 2026-12-06 | Agent definitions live only in `.claude/agents/`. `GAME_STUDIO/AGENTS/` holds indexes. | Claude Code reads agents only from `.claude/agents/`; duplicates would drift. | CTO (establishment) | Active |
| D-005 | 2026-12-06 | The studio is built in this repo (`GAME_STUDIO/`) and the repo-root `CLAUDE.md` imports the constitution. | Future sessions load only root-level `CLAUDE.md` and `.claude/` automatically. | CTO (establishment) | Active |
| D-006 | 2026-12-06 | No game production assets or gameplay code are created by the studio until the Owner gives the first assignment. | Owner instruction for establishment phase. | Owner | Active |
| D-007 | 2026-12-06 | Studio files are committed to `claude/cool-babbage-uquukk`. Whether they are published with the website is the Owner's call. | `GAME_STUDIO/` is in the served repository and may be published by the site's deploy. | COO (establishment), Owner to confirm | Open — Owner decision |
| D-008 | 2026-12-06 | LAST SIGNAL finale: a sudden, non-graphic sea-surge death at Patenga Sea Beach for Montasir, Taisir, Dr Heba and Ahanaf, identical across all endings. Endings A/B/C decide the record afterwards, not survival. The unit's signal log carries one unconfirmed check-in as an indirect hint. | Owner direction. Supersedes earlier ending canon where they conflict (see LAST_SIGNAL_CHATTOGRAM/CANON_BRIEF.md 5.0). | Owner | Active |
| D-009 | 2026-12-06 | LAST SIGNAL finale is at dawn on Day 19 (21 March 2027, 05:40 to 06:10). The recording is delivered at dusk on Day 18. | The screenplay (Chapter 7, C07-08 to C07-11) and final sequence already use these times; the story files used Day 18 and are corrected to match. Owner delegated the choice. | CEO (owner-delegated) | Active |
| D-010 | 2026-12-06 | Final signal-log card: CHECK-IN 1 to 3 "confirmed loss", CHECK-IN 4 "position not confirmed", identical in every file and every ending. No names. | Two files placed the unconfirmed entry at check-in 2; the screenplay and codas placed it at 4. One order is required by D-008. | CEO (owner-delegated) | Active |
| D-011 | 2026-12-06 | Narrator frame: Montasir's narration is a notebook kept up to the morning of the surge. No narration describes or implies anything after that dawn. | Retrospective narration implied he survived, which conflicts with D-008. Option (a) of PROJECT_STATUS owner decision 10. | CEO (owner-delegated) | Active |
| D-012 | 2026-12-06 | Scene-block count for the screenplay is 110, including C07-11. Other documents are corrected to 110. | CHAPTER_07 gained C07-11, so the earlier 109 is stale. The scope basis still needs CPO registration. | CEO (owner-delegated) | Active |

## Open questions for the Owner
1. **Publication:** should `GAME_STUDIO/` be excluded from the public deploy? (D-007)
2. **Game scope:** the repo contains seven games. Which one is the first assignment's target?

