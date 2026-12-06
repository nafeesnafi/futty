#!/usr/bin/env python3
"""Mechanical checks for the studio. Exit code 0 only if every check passes.

Run:  python3 GAME_STUDIO/AUTOMATION/validate.py
"""
import glob
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
STUDIO = os.path.dirname(HERE)
ROOT = os.path.dirname(STUDIO)
sys.path.insert(0, HERE)

from roster import EXECUTIVES, DEPARTMENTS, OWNER  # noqa: E402

failures = []
passes = []


def check(name, ok, detail=""):
    (passes if ok else failures).append(f"{'PASS' if ok else 'FAIL'} {name}" + (f" — {detail}" if detail and not ok else ""))


# 1. Build the expected position set from the roster.
positions = {}
for eid, title, code, reports_to, *_ in EXECUTIVES:
    positions[eid] = reports_to
for d in DEPARTMENTS:
    positions[d["dir_id"]] = d["exec_id"]
    for num, *_ in d["workers"]:
        positions[f"WRK-{d['code']}-{num:02d}"] = d["dir_id"]

check("roster has 75 positions", len(positions) == 75, f"got {len(positions)}")
check("roster has 5 executives, 9 directors, 61 workers",
      len(EXECUTIVES) == 5 and len(DEPARTMENTS) == 9 and sum(len(d["workers"]) for d in DEPARTMENTS) == 61)

# 2. Every manager exists (or is the Owner) and there are no reporting cycles.
bad_mgr = [k for k, v in positions.items() if v != OWNER and v not in positions]
check("every manager exists", not bad_mgr, str(bad_mgr))
cycle = False
reaches_owner = True
for start in positions:
    seen, cur = set(), start
    while cur in positions and cur != OWNER:
        if cur in seen:
            cycle = True
            break
        seen.add(cur)
        cur = positions[cur]
    if cur != OWNER:
        reaches_owner = False
check("no reporting cycles", not cycle)
check("every chain reaches the Owner", reaches_owner)

# 3. Exactly one director per department; each director reports to an executive.
exec_ids = {e[0] for e in EXECUTIVES}
check("each department has one director",
      len({d["dir_id"] for d in DEPARTMENTS}) == len(DEPARTMENTS) == 9)
check("each director reports to an executive",
      all(d["exec_id"] in exec_ids for d in DEPARTMENTS))
check("workers report only to their own director",
      all(positions[f"WRK-{d['code']}-{n:02d}"] == d["dir_id"] for d in DEPARTMENTS for n, *_ in d["workers"]))
check("QA director reports to CEO (independence, D-002)",
      positions["DIR-09"] == "EX-01")

# 4. Agent files: one per position, correct frontmatter, all 12 required fields, tool restrictions.
REQUIRED = ["Employee ID", "Full designation", "Department", "Reporting manager", "Job description",
            "Authorised responsibilities", "Prohibited responsibilities", "Required inputs",
            "Expected outputs", "Quality standards", "Approval authority", "Performance evaluation criteria"]
agent_files = sorted(glob.glob(os.path.join(ROOT, ".claude", "agents", "*.md")))
check("exactly 75 agent files in .claude/agents", len(agent_files) == 75, f"got {len(agent_files)}")

seen_ids = {}
for path in agent_files:
    text = open(path, encoding="utf-8").read()
    fname = os.path.basename(path)[:-3]
    m = re.match(r"---\nname: (.+)\ndescription: (.+)\ntools: (.+)\nmodel: .+\n---", text)
    if not m:
        failures.append(f"FAIL frontmatter malformed: {fname}")
        continue
    name, _desc, tools = m.group(1).strip(), m.group(2), m.group(3)
    if name != fname:
        failures.append(f"FAIL frontmatter name != filename: {fname}")
    eid = re.search(r"- \*\*Employee ID:\*\* (\S+)", text)
    if not eid:
        failures.append(f"FAIL no Employee ID: {fname}")
        continue
    eid = eid.group(1)
    seen_ids[eid] = seen_ids.get(eid, 0) + 1
    if eid not in positions:
        failures.append(f"FAIL agent ID not in roster: {eid}")
        continue
    missing = [f for f in REQUIRED if f"{f}" not in text]
    if missing:
        failures.append(f"FAIL {eid} missing fields: {missing}")
    mgr_line = re.search(r"- \*\*Reporting manager:\*\* (.+)", text)
    if mgr_line and positions[eid] != OWNER and positions[eid] not in mgr_line.group(1):
        failures.append(f"FAIL {eid} manager in file does not match roster")
    if eid.startswith("WRK-QA") or eid == "DIR-09":
        if "Edit" in [t.strip() for t in tools.split(",")]:
            failures.append(f"FAIL QA position {eid} has Edit tool")

check("every position has exactly one agent file",
      set(seen_ids) == set(positions) and all(v == 1 for v in seen_ids.values()),
      f"missing={set(positions)-set(seen_ids)} extra={set(seen_ids)-set(positions)}")
check("all agent files pass field and tool checks",
      not any(f.startswith("FAIL") and ("missing" in f or "frontmatter" in f or "Edit" in f or "manager" in f or "Employee ID" in f or "not in roster" in f) for f in failures))

# 5. Required studio files from the specification exist.
REQUIRED_FILES = [
    "CLAUDE.md", "README.md",
    "EXECUTIVE/CEO.md", "EXECUTIVE/CTO.md", "EXECUTIVE/COO.md", "EXECUTIVE/CHRO.md", "EXECUTIVE/CPO.md",
    "ORGANIZATION/ORGANOGRAM.md", "ORGANIZATION/EMPLOYEE_DIRECTORY.md", "ORGANIZATION/JOB_DESCRIPTIONS.md",
    "ORGANIZATION/RESPONSIBILITY_MATRIX.md", "ORGANIZATION/REPORTING_STRUCTURE.md",
    "MANAGEMENT/TASK_MANAGEMENT.md", "MANAGEMENT/WORKFLOW.md", "MANAGEMENT/APPROVAL_MATRIX.md",
    "MANAGEMENT/QUALITY_GATES.md", "MANAGEMENT/COMMUNICATION_PROTOCOL.md", "MANAGEMENT/DECISION_REGISTER.md",
    "PROJECT_MANAGEMENT/PROJECT_ROADMAP.md", "PROJECT_MANAGEMENT/TASK_BOARD.md",
    "PROJECT_MANAGEMENT/DEPENDENCIES.md", "PROJECT_MANAGEMENT/MILESTONES.md",
    "PROJECT_MANAGEMENT/PROGRESS_REPORTS/README.md",
    "QUALITY_ASSURANCE/TESTING_PROTOCOL.md", "QUALITY_ASSURANCE/BUG_TRACKER.md",
    "QUALITY_ASSURANCE/TEST_CASES/README.md", "QUALITY_ASSURANCE/QA_REPORTS/README.md",
    "KNOWLEDGE_BASE/GAME_DESIGN_DOCUMENT.md", "KNOWLEDGE_BASE/TECHNICAL_DOCUMENTATION.md",
    "KNOWLEDGE_BASE/ART_BIBLE.md", "KNOWLEDGE_BASE/CHARACTER_BIBLE.md",
    "KNOWLEDGE_BASE/STORY_BIBLE.md", "KNOWLEDGE_BASE/AUDIO_BIBLE.md",
    "AGENTS/executives/README.md", "AGENTS/department_heads/README.md", "AGENTS/employees/README.md",
    "SKILLS/README.md", "AUTOMATION/generate.py", "AUTOMATION/validate.py", "ARCHIVE/README.md",
] + [f"DEPARTMENTS/{d['folder']}/README.md" for d in DEPARTMENTS]
missing_files = [f for f in REQUIRED_FILES if not os.path.exists(os.path.join(STUDIO, f))]
check("all required studio files exist", not missing_files, str(missing_files))

# 6. Department docs cover every worker.
dept_ok = True
for d in DEPARTMENTS:
    t = open(os.path.join(STUDIO, "DEPARTMENTS", d["folder"], "README.md"), encoding="utf-8").read()
    for num, *_ in d["workers"]:
        if f"WRK-{d['code']}-{num:02d}" not in t:
            dept_ok = False
check("every department README lists every worker", dept_ok)

print("\n".join(passes))
print("\n".join(failures) if failures else "")
print(f"\n{len(passes)} passed, {len(failures)} failed")
sys.exit(1 if failures else 0)
