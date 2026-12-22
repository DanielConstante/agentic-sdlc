---
name: verify
description: Quick readiness check before a pull request - types, lint, tests, diff and a browser pass - reported as READY or NOT READY with evidence. Use when about to say work is done.
---

# Verify

"Done" needs evidence. Run the commands in `.sdlc/config.json` and report each line with its real output.

1. **Types and lint:** compare with the baselines using `scripts/baseline.js` (see `/agentic-sdlc:qa-page`). Only new errors fail. Refresh a baseline only when the count goes down.
2. **Tests:** those related to the change. CI runs the whole suite. Confirm the database first if tests write.
3. **Diff:** read all of it, including untracked files. Look for secrets, debug output, unrelated changes, and tests that no longer match the code.
4. **Browser:** open the changed screen as the right user. Record what you opened, as whom, and what you saw. Console errors fail. If a browser check does not apply, say why.

```
VERIFY  <branch> @ <commit>
Types     PASS      12 now, 12 in the baseline
Lint      PASS
Tests     PASS      42 of 42 related
Diff      PASS      6 files
Browser   NOT DONE

OVERALL: NOT READY - browser check outstanding
```

READY needs every line to be PASS, or SKIPPED with a reason the user accepts. This does not replace the QA report the commit gate reads.
