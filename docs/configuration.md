# Configuration

Everything is in `.sdlc/config.json`. Run `node <plugin>/scripts/sdlc.js doctor` through `/agentic-sdlc:setup` to check it. If the file is broken, commits and pushes are blocked until it is fixed.

| Key | Meaning |
|---|---|
| `appPaths` | Folders that count as app code for the QA and spec checks |
| `commands` | Your commands. A blank one is reported as SKIPPED. |
| `environments` | Branch and URL for production, staging and development |
| `git.protectedBranches` | Branches that take pull requests only |
| `git.forbiddenRemotes` | Remotes that must never be pushed to, such as a direct deploy remote |
| `git.forbiddenFiles` | File patterns that must not be committed. `!` allows one again. |
| `git.commitTypes` | Allowed commit types. An empty list turns the check off. |
| `git.aiAttribution` | `allow` or `block` |
| `gates` | `block`, `warn` or `off` for each guard |
| `userTypes` | Name, and the environment variable **names** for each test login |
| `uiPolish.enabled` | Whether the lifecycle includes the screen polish step |

**Lighter setup** for a prototype: `"gates": { "qaReport": "warn", "protectedBranches": "off" }`.
