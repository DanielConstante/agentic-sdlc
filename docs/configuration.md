# Configuration

Everything is in `.sdlc/config.json`. Run `node <plugin>/scripts/sdlc.js doctor` through `/agentic-sdlc:setup` to check it. If the file is broken, commits and pushes are blocked until it is fixed.

| Key | Meaning |
|---|---|
| `mode` | `light`, `standard` or `strict`. Sets the starting value of every gate. |
| `waivers` | `allow` or `block`. With `block`, no command can skip a guard. |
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

## Modes

| Guard | light | standard | strict |
|---|---|---|---|
| Protected branches | warn | block | block |
| Commit message format | warn | block | block |
| Current QA report | off | block | block |
| Spec for larger changes | off | warn at 5 files | block at 3 files |
| Forbidden files, secrets, forbidden remotes, database wipes | block | block | block |
| Waivers | allowed | allowed | not allowed |

Anything you set in `gates` or `waivers` wins over the mode. For example, light mode with a QA reminder:

```json
{ "mode": "light", "gates": { "qaReport": "warn" } }
```

A config from version 0.1 has no `mode`. It is treated as `standard` and its own gates still apply.
