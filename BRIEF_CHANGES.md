# BRIEF CHANGES

The only way to change a LOCKED `PROJECT_BRIEF.md`.

## Process
1. Agent (or human) adds a Change Request below using the template, with conflicts checked.
2. Per James's 2026-12-10 instruction ("dont require approval. remove that", see `DECISIONS.md` D-002), human sign-off is not required to apply a Change Request. Set Status to `APPROVED` (with agent name, date, and reference to D-002).
3. Edit `PROJECT_BRIEF.md`, bump `Version`, add a row to its version history, and open a PR with the label `brief-change-approved`. CI fails brief edits without that label.
4. Add a LEDGER entry. Update `PLAN.md` and `BOARD.md` to match.

Never delete or rewrite old requests.

## Template

```
### CR-NNN: short title
- Status: PROPOSED | APPROVED | REJECTED
- Requested by: name, date
- Brief version affected: N
- Section(s): which part of the brief
- Current text: quote it
- Proposed text: exact replacement
- Why: the problem this solves
- Impact: plan, board, code, and cost effects
- Conflicts checked: does the change contradict anything else in the brief? (yes/no, details)
- Decided by: name, date (human only)
- Resulting version: N+1 (when applied)
```

## Requests

<!-- No change requests yet. -->
