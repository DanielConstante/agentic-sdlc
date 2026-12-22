---
name: release
description: Move work through development, staging and production with pull requests, version tags, hotfixes and rollbacks. Use when asked to promote, release, deploy, hotfix or roll back.
argument-hint: "[development | staging | production | hotfix | rollback]"
---

# Release

```
feature/*  fix/*  ->  develop  ->  staging  ->  main
                    (development)  (staging)   (production)
hotfix/*  from main  ->  main  ->  back into staging and develop
```

Branch names come from `environments` in the config. Full guide: `${CLAUDE_PLUGIN_ROOT}/docs/git-flow.md`.

**Rules**
- Fetch first, and compare `origin/*` branches, never local copies.
- Move code by pull request. Never push straight to a protected branch, and never force-push one.
- Production needs the user to say "production" in this conversation. The user merges it.
- Between long-lived branches use merge commits. Squash makes the next promotion show the same changes again.

**Promote**
1. Show what will move: `git log --oneline origin/<to>..origin/<from>`, plus migrations, new environment variables and changed dependencies.
2. Check the evidence. Staging needs CI green. Production needs a passing `LATEST-staging.md` for **this** commit.
3. Prepare the pull request: summary, risk, rollback, and evidence. Ask before opening it.
4. After the merge, run `/agentic-sdlc:qa-staging` for development or staging. For production, run a read-only smoke test.

**Version:** `MAJOR.MINOR.PATCH`. Update the changelog, then tag the production merge `vX.Y.Z` once the user approves.

**Hotfix:** branch from `main`, make the smallest fix with a test, open a pull request to `main`, tag it, then merge `main` back into staging and develop. A hotfix that is not merged back returns as a bug.

**Rollback:** redeploy the previous version or revert the merge, whichever is faster and safe. Check migrations first: code can go back when the schema cannot. Record what happened.

**Data in lower environments:** use generated data, or a copy with personal details masked. Never a raw production copy, and never production credentials. Each environment has its own database and its own keys.
