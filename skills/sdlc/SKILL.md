---
name: sdlc
description: Take a feature or bug from idea to reviewed code in five gated phases - discovery, requirements, design, tasks, implementation - stopping for the user's approval after each. Use for any non-trivial work, such as a new page or endpoint, a schema change, an auth change or a background job. For a small bug with one clear cause, use fix.
argument-hint: "<task id or one-line intent>"
---

# Gated development lifecycle

Run one phase, write its artifact, then **stop and wait for approval**. Never merge or skip phases unless the user says so.

## Always
- Never commit or push until the user asks for it.
- Fix the root cause. If only a workaround is possible now, say so and log the real fix.
- Follow the patterns the codebase already uses. Do not add a second way of doing something.
- Paths and commands come from `.sdlc/config.json`. If it is missing, run `/agentic-sdlc:setup` first.
- A check that did not run is **SKIPPED**, never PASS.

Artifacts live in `<paths.specs>/<id>/`: `brief.md`, `requirements.md`, `design.md`, `tasks.md`, `progress.md`.

**Recording approval.** End each of the first four with `Status: waiting for approval`. Only after the user approves it, change that line to `Status: approved YYYY-MM-DD`. Never write it on their behalf. If an approved artifact changes, set it back to waiting and ask again. New sessions read this line to find where the work stands.

## Phase 0: Start
1. Search the backlog and the completed files. If a ticket covers this work in any status, reopen it. Otherwise create one with `/agentic-sdlc:tasks new`.
2. Set it to `in_progress` and write its id to `<paths.specs>/.active`, so the local record is tied to this work.
3. If the spec folder exists, resume at the first artifact that is missing or not approved, or at the first unticked task. Tell the user where that is before continuing.
4. Work on a branch from the development branch: `feature/<id>` or `fix/<id>`.

## Phase 1: Discovery → `brief.md`
Follow `${CLAUDE_PLUGIN_ROOT}/rules/measure-before-planning.md`. Read the code before describing it.

For a sweep across several areas, send `agentic-sdlc:sdlc-researcher` agents in parallel, one per area: the feature's vocabulary, the backend, the frontend and its callers, and CI. For a small change, read the files yourself. An agent's summary is a lead: open the file before relying on it, and check every "does not exist" claim yourself.

The brief contains: intent; route (extend, new, bug fix, or split up); **what already exists**, with `file:line` for each claim; what is really missing; affected areas; out of scope; open questions. If the ticket is wrong about the code, say so.

**STOP for approval.**

## Phase 2: Requirements → `requirements.md`
Write testable requirements: *WHEN <trigger>, the system SHALL <behaviour>*; *IF <condition>, THEN the system SHALL <behaviour>*. Give each one observable acceptance criteria. Cover performance, access, analytics, accessibility, small screens and data changes.

For each page touched, run `/agentic-sdlc:qa-matrix <route>`. The matrix is approved together with the requirements.

**STOP for approval.**

## Phase 3: Design → `design.md`
Follow `${CLAUDE_PLUGIN_ROOT}/rules/research-before-design.md`. Every decision cites a source or a `file:line`. Include:
- research basis, the options considered, and the recommended one
- backend, data and frontend changes, with reversible migrations
- a file plan: path, new or edited, purpose
- how each slice will be checked, the risks, and the rollback
- **Security, privacy and governance, never blank:** who can reach it, tenant scoping, personal data stored or logged, input rules, secrets, audit trail, retention and deletion

**New or reworked screens:** when `uiPolish.enabled` is true, record the visual direction here. Read the existing design system first. If the Unslop skill (`unslop:unslop`) is installed, use its audit and direction steps. If it is not, say so and offer the install command from the README.

**Complex architecture:** if SeeCode is installed, offer a diagram. Otherwise use a Mermaid diagram.

**STOP for approval.**

## Phase 4: Tasks → `tasks.md`
Smallest useful slices, in order, one line each: `- [ ] T1 <what>`. Under it, each has a boundary (files it may touch), its dependencies, and the check that proves it. Migrations come before the code that needs them. Tests belong to the same task as the code they cover.

**STOP for approval.**

## Phase 5: Build → code and `progress.md`
For each task:
1. List what depends on the code you will change: callers, controls and routes (`${CLAUDE_PLUGIN_ROOT}/rules/no-regressions.md`).
2. Write a failing test where practical, then the code. `agentic-sdlc:sdlc-tester` can write the tests.
3. Run the task's check and add the real result to `progress.md`. Tick the task, `- [x]`, only when the check passed.
4. If the design turns out to be wrong, stop and return to Phase 3.

**Screen polish.** If the diff changes how a screen looks and polish is enabled, run Unslop on the changed screens only, in the direction approved in Phase 3. Keep the product's brand, features and content. Do this before the final checks, because it changes code.

**Review gate, every cycle:**
1. `/agentic-sdlc:code-review`
2. `/agentic-sdlc:security-review`
3. the `agentic-sdlc:sdlc-reviewer` agent, for a fresh view
4. `/agentic-sdlc:qa-page`, last, because any later edit makes its report out of date. It reuses the three results above.

Mark each finding fixed, rejected with a reason, or logged as follow-up. After a fix, repeat the checks it affects. For a test that guards something important, break the code, watch the test fail, then restore it.

Show the change summary, every result, and everything SKIPPED. **STOP.** The user tests it and says when to commit.

## Phase 6: Finish
After the user approves the commit: update the ticket, record new lessons where the project keeps them, and delete `<paths.specs>/.active`. Move the work between environments with `/agentic-sdlc:release`.

## Enforced, or only instructed
The hooks enforce protected branches, forbidden files, secrets, commit format, a current QA report and destructive database commands. The approval stops and reviews are instructions. `/agentic-sdlc:governance-audit` checks whether they really happen.
