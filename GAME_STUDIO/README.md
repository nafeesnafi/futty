# Game Studio

An AI-run game development organisation for the futty project.

- **Constitution:** `CLAUDE.md` (imported by the repo-root `CLAUDE.md`)
- **Roster and generator:** `AUTOMATION/roster.py` (source), `AUTOMATION/generate.py` (builds agents and docs), `AUTOMATION/validate.py` (checks).
- **Agents:** `../.claude/agents/` (75 Claude Code subagent definitions; the only place they are defined).

## Rebuild after editing the roster
```bash
python3 GAME_STUDIO/AUTOMATION/generate.py
python3 GAME_STUDIO/AUTOMATION/validate.py
```

## Start an assignment
Give the studio one natural-language assignment to the main session. The CEO routes it through `MANAGEMENT/WORKFLOW.md`. The Owner is not asked which employee should act.

## Status
Establishment stage. No game production has started. See `PROJECT_MANAGEMENT/PROGRESS_REPORTS/`.
