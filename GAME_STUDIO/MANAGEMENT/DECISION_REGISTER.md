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

## Open questions for the Owner
1. **Publication:** should `GAME_STUDIO/` be excluded from the public deploy? (D-007)
2. **Game scope:** the repo contains seven games. Which one is the first assignment's target?

