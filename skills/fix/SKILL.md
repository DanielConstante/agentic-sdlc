---
name: fix
description: Fix a small, contained bug on a short path - find the cause, write a failing test, fix it, review it - with one approval stop before the code and one before the commit. Use for a bug with one clear cause. Use sdlc for new features, schema or auth changes, or work that spreads across the app.
argument-hint: "<what is wrong, or a task id>"
---

# Small fix

Never commit or push until the user asks for it. A check that did not run is **SKIPPED**, never PASS.

## Is this the right path?
Move to `/agentic-sdlc:sdlc` and say why if any of these is true, now or later:
- it adds a feature, or needs a product decision
- it changes the database schema, sign-in, permissions, payments or a public API
- the cause is unclear, or there is more than one

## 1. Find the cause
1. Search the backlog and the completed files. Reopen a ticket that covers this, or create one with `/agentic-sdlc:tasks new`.
2. Work on `fix/<id>`, from the development branch. A production emergency uses the hotfix path in `/agentic-sdlc:release`.
3. Reproduce the problem. If you cannot, say so and stop.
4. Read the code until you can name the cause with `file:line`. Follow `${CLAUDE_PLUGIN_ROOT}/rules/measure-before-planning.md`.
5. List what else depends on the code you will change (`${CLAUDE_PLUGIN_ROOT}/rules/no-regressions.md`).

Show the cause, the proposed change, what could be affected and how you will prove it. **STOP for approval.**

## 2. Fix it
1. Write a test that fails because of this bug, and show it failing. If a test is not practical, say why and record the manual steps.
2. Fix the cause, not the symptom. Change nothing unrelated.
3. Show the test passing, then check what you listed in step 1.5.

## 3. Review it
1. `/agentic-sdlc:code-review`
2. `/agentic-sdlc:security-review`
3. `/agentic-sdlc:qa-page`, last, limited to what the change can affect. It reuses the results above and writes the report the commit gate reads.

Show the cause, the change, every result and everything SKIPPED. **STOP.** The user tests it and says when to commit. Then update the ticket.
