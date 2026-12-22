---
name: setup
description: Set up agentic-sdlc in the current project. Creates .sdlc/config.json, detects the test, lint and type-check commands, and optionally adds the rules and the GitHub branch checks. Use once per project, or to repair a broken config.
argument-hint: "[--mode=light|standard|strict] [--rules] [--github]"
---

# Setup

The guards do nothing until `.sdlc/config.json` exists, so installing the plugin never changes a project by itself.

1. From the project root run `node "${CLAUDE_PLUGIN_ROOT}/scripts/sdlc.js" init`. It never overwrites a file. Add `--rules` to copy the working rules into `.claude/rules/agentic-sdlc/`, where Claude loads them every session. Add `--github` for the pull request template and branch checks. Ask before using either flag.
   Ask which mode fits and pass it as `--mode=`: `light` for a prototype, `standard` for most projects, `strict` for a team that wants a spec and no waivers. To change it later, edit `mode` in the config.
2. Read the project's manifests and CI workflows. Correct any command the detector got wrong. Leave a command blank when the project has none: its check is then reported as SKIPPED.
3. Ask the user only for what the code cannot tell you:
   - the production, staging and development branches and their URLs
   - the kinds of user, and the **names** of the environment variables holding each test login, never the values
   - whether a database is shared, and whether AI attribution is allowed in commits
4. Save type and lint baselines if the project already has errors:
   `npx tsc --noEmit --pretty false > .sdlc/cache/typecheck-baseline.txt`
   `npx eslint -f json . > .sdlc/cache/eslint-baseline.json`
5. Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/sdlc.js" doctor` and show the result.

`userTypes` looks like `[{ "name": "admin", "userEnv": "E2E_ADMIN_USER", "passwordEnv": "E2E_ADMIN_PASSWORD" }]`.
Do not commit. Show what was created and stop.
