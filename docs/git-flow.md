# Git flow and environments

| Branch | Environment | Receives | Deploys |
|---|---|---|---|
| `main` | Production | `staging`, `hotfix/*` | Real users |
| `staging` | Staging | `develop`, `hotfix/*`, `main` (sync) | Final testing |
| `develop` | Development | `feature/*`, `fix/*` | Team testing |

**Normal work:** branch from `develop` → pull request to `develop` → pull request to `staging` → test the deployed app → pull request to `main` → tag `vX.Y.Z`.

**Hotfix:** branch from `main` → pull request to `main` → tag → merge `main` back into `staging`, and open a `fix/*` pull request to `develop`.

Squash feature branches into `develop` if you like. Between `develop`, `staging` and `main`, use merge commits.

## Data and settings
- Each environment has its own database, storage, keys and third-party accounts.
- Lower environments use generated data, or a copy with personal details masked. Never raw production data.
- Test on a restored backup before a risky migration.

## Protect the branches on GitHub
In **Settings → Rules → Rulesets**, create a branch ruleset for `main`, `staging` and `develop`:
1. Restrict deletions and block force pushes.
2. Require a pull request. Require an approval if you have more than one maintainer.
3. Require status checks: your tests, plus `allowed-source` for `main` and `staging`.
4. For `main`, allow only merge commits.

This repository's own rules are in [`.github/rulesets`](../.github/rulesets). You can import them with **New ruleset → Import a ruleset**, after changing the check names to match your CI. They ask for a pull request but no approval, because a single maintainer cannot approve their own.

Then turn on secret scanning and push protection in the security settings. In **Settings → Environments**, add required reviewers to `production`. Some of these need a public repository or a paid plan.
