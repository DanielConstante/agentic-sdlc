---
name: code-review
description: Review the current diff for correctness, regressions, workarounds, dead code and tests that cannot fail, against this project's own rules. Use in the review gate, or before calling a change done.
---

# Code review

Read the diff (staged, unstaged, untracked and the branch), then **the files around it**. Read the project's `CLAUDE.md` and `.claude/rules/` first: written project rules are findings when broken, personal taste is not.

Check, in this order:
1. **Correctness.** Does it do what the requirements and QA matrix say? Edge cases, empty data, errors, concurrency.
2. **Regressions.** For each changed function, prop, dependency list or endpoint: who uses it, which controls reach it, and what proves each still works? Changing a hook's dependency list is a behaviour change.
3. **Root cause.** For every added guard, retry, flag or ref: what is still wrong that it hides?
4. **Tests that cannot fail.** Would the test pass if the code were deleted? Does it only check that a mock was called? "Not 200" also passes on a 500. Is the tested branch reachable?
5. **Second paths and dead code.** Unused code, or a second way to write the same data without the same checks.
6. **Project patterns.** HTTP client, forms, navigation, messages, design tokens, types. Find two existing examples before calling something a deviation.
7. **Data.** Reversible migrations, indexes on foreign keys, unbounded queries, N+1 queries, destructive commands.
8. **Deliverability.** Can the people who run production really run it? A manual script nobody can execute is not finished.
9. **Tidiness.** Unrelated changes, debug output, out-of-date comments and test names.

**Report:** BLOCKERS, then SUGGESTIONS. Each has `file:line`, the exact line, a concrete failure (this input gives that wrong result) and the root-cause fix. Then list the areas checked and found CLEAN, with evidence. Mark what you could not check UNVERIFIED and say what would settle it. "No blockers" is a good result: do not invent findings.
