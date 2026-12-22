---
name: governance-audit
description: Check whether the team's own controls are really used - approvals, reviews, QA reports, branch rules, waivers - and recommend KEEP, FIX or RETIRE for each. Use monthly, before a major release, or to gather evidence for an audit.
---

# Governance audit

This audits the process, not the code. It is read-only. A control that is written down is not the same as a control that operates.

1. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/sdlc.js" report` for the local record. It is kept per machine, is not tamper-proof, and covers only sessions with the plugin active. For shared evidence use pull requests, CI runs and branch protection settings.
2. For each control, find the **observable**:

| Control | Evidence that it operates |
|---|---|
| Commit, push and database guards | `gate_block` events, or a test that triggers the guard |
| Waivers | `gate_waived` events. Many waivers mean the gate is wrong or ignored. |
| Phase approvals | Time between artifacts. Written seconds apart means nobody reviewed them. |
| Design security section | Open `design.md`: is it filled in or hand-waved? |
| Reviews every cycle | `skill` and `agent` events, and verdicts in `progress.md` |
| QA before production | A passing staging report for the released commit |
| Pull requests | Approvals, required checks, bypasses |

3. Give each a verdict:
   - **KEEP:** there is evidence it operates.
   - **FIX:** wanted, but not shown to work. Prove it by triggering it.
   - **RETIRE:** no use in 90 days or 10 cycles, another working control covers the risk, and no outside requirement needs it. Name that other control.

No record is not proof of a skipped step. Work done before the record began is **PREDATES RECORD**. What you cannot see is **UNVERIFIED**.

**Report:** a table of control, verdict and evidence, then the gaps ranked by who can act on them. Recommend only: change nothing.
