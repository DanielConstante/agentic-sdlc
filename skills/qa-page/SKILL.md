---
name: qa-page
description: Run the QA checks for the current change and write one PASS or FAIL report, which the commit gate reads. Checks only what changed by default, and the full page matrix for risky changes. Use before committing app code, or against a deployed environment.
argument-hint: "[full] [staging|development]"
---

# QA run

This skill **reports and never fixes**. Do not edit app code during a run.

## 1. Scope
- Changed files: the diff against the development branch, plus staged, unstaged and untracked files.
- In-scope pages: matrices whose `sources` include a changed file. List changed app files that no matrix covers.
- **change** (default): the parts of those pages the change can reach.
- **full**: every row. Use it when the user asks, before production, or when the change touches auth, payments, tenant scoping, shared components, a new endpoint or an AI call. State which scope you chose and why.

## 2. Run
Independent lanes can run at the same time. Lanes that share a server, a database or test data run one after another. Do not start more than the machine can handle.

| Lane | What runs |
|---|---|
| Browser | `commands.e2e` for in-scope pages, per user type, at desktop and phone width. Read back what the page shows, and check for console errors. |
| Code | `commands.testRelated` or the targeted tests; type check and lint compared with the baselines |
| Endpoints | Success, refusal and bad input for each endpoint touched |
| Accessibility | axe or the project's own tool, on the pages in scope |
| Security | `commands.dependencyAudit` and `commands.staticSecurity` |
| Reviews | `/agentic-sdlc:code-review`, `/agentic-sdlc:security-review` and the `sdlc-reviewer` agent. Reuse their results if the code has not changed since. |
| AI | `${CLAUDE_PLUGIN_ROOT}/rules/ai-changes.md`, only if the diff touches a model call |

Compare types and lint with the saved baselines:
`npx tsc --noEmit --pretty false | node "${CLAUDE_PLUGIN_ROOT}/scripts/baseline.js" tsc .sdlc/cache/typecheck-baseline.txt`
`npx eslint -f json <files> | node "${CLAUDE_PLUGIN_ROOT}/scripts/baseline.js" eslint .sdlc/cache/eslint-baseline.json`

**Test data:** confirm which database the environment uses before any test that writes. Create tagged records through the app and remove only those. Never touch other people's records.

**Deployed environment:** use its `url` from the config, and first confirm it serves the expected commit. Never write to production.

## 3. Report
Write `<paths.qa>/reports/<YYYY-MM-DDTHH-MM>.md`. For a local run, also copy it to `LATEST.md`. For a deployed run, copy it to `LATEST-<environment>.md`, which never satisfies the local commit gate.

1. Line 1 is exactly `OVERALL: PASS` or `OVERALL: FAIL`.
2. Line 2 gives scope, branch, commit, target and time.
3. **Not proven:** everything SKIPPED or without an account, with the reason.
4. Results per page and user type, then per lane, each with the command and its real output.
5. Blockers, suggestions, and pages with no matrix.

It is FAIL if any check failed, any blocker is open, or the browser lane was skipped for a change users can see. An issue that existed before the change is listed as pre-existing and does not fail the run, unless the change makes it worse.
