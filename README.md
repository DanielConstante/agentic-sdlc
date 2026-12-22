# Agentic SDLC for Claude Code

[![CI](https://github.com/DanielConstante/agentic-sdlc/actions/workflows/ci.yml/badge.svg)](https://github.com/DanielConstante/agentic-sdlc/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen.svg)

**AI agents do the work. You approve every step.**

Agentic SDLC is a free, open source plugin that gives [Claude Code](https://code.claude.com/docs) a complete software development lifecycle. It takes a feature or bug from idea to release in clear phases, stops for your approval after each one, reviews and tests the result, and blocks the mistakes that hurt most.

[Quick start](#quick-start) · [How it works](#how-it-works) · [Commands](#commands) · [Guards](#guards) · [FAQ](#faq)

## Why use it

AI can write code faster than anyone can check it. That leads to familiar problems, and each one has an answer here.

| Without a process | With Agentic SDLC |
|---|---|
| The agent starts coding before the problem is understood | Discovery comes first, and every claim about your code cites a file and line |
| It rebuilds something you already have | The brief must list what exists before proposing anything new |
| "Done" means the code was written | "Done" means reviews and QA produced a passing report |
| Skipped checks go unnoticed | A check that did not run is reported as SKIPPED, never as a pass |
| One bad command reaches production | Hooks stop direct pushes, leaked secrets and database wipes |

## Quick start

You need Claude Code, Node.js 18 or newer, and Git. It works on macOS, Linux and Windows.

**1. Install the plugin** from inside Claude Code, then restart it:

```text
/plugin marketplace add DanielConstante/agentic-sdlc
/plugin install agentic-sdlc@danielconstante
```

**2. Set up your project.** This detects your test, lint and type-check commands and never overwrites a file:

```text
/agentic-sdlc:setup
```

**3. Build something:**

```text
/agentic-sdlc:sdlc add a "refer a colleague" link to the account page
```

For a small bug, take the short path:

```text
/agentic-sdlc:fix the invite email has the wrong link
```

Nothing changes in a project until you run setup there.

## Choose how strict it is

| Mode | Good for | What it does |
|---|---|---|
| `light` | Prototypes and solo work | Warns about process. Still blocks secrets and database wipes. |
| `standard` | Most projects (default) | Also blocks direct pushes and app code without a passing QA report |
| `strict` | Teams with firm rules | Also requires a spec for larger changes, and turns waivers off |

Pick one during setup, and change any single guard later. [Compare the modes](docs/configuration.md#modes)

## How it works

```mermaid
flowchart LR
  A[Discovery] -->|you approve| B[Requirements]
  B -->|you approve| C[Design]
  C -->|you approve| D[Tasks]
  D -->|you approve| E[Build]
  E --> F[Reviews and QA]
  F -->|you test| G[Commit]
  G --> H[Release]
```

| Phase | What you get | What it answers |
|---|---|---|
| Discovery | `brief.md` | What already exists, and what is really missing? |
| Requirements | `requirements.md` and a QA matrix | How will we know it works? |
| Design | `design.md` | What is the right approach, and what are the risks? |
| Tasks | `tasks.md` | What are the small, checkable steps? |
| Build | Code, tests and `progress.md` | Does each step pass its check? |
| Reviews and QA | One PASS or FAIL report | Is it correct, secure and safe to ship? |

The documents live in your repository, so your team can review the reasoning as well as the code. If a session ends halfway, the next one starts by telling Claude which work is active, its phase and the next task.

**Three helper agents** support the main conversation: a **researcher** that finds what exists, a **tester** that writes and runs tests, and a **reviewer** that reads the change with fresh eyes. Planning stays in the main conversation, so you always see what you are approving.

## Commands

**Build**

| Command | Use it to |
|---|---|
| `/agentic-sdlc:sdlc` | Take a feature or bug through every phase |
| `/agentic-sdlc:fix` | Fix a small bug: cause, failing test, fix, review |
| `/agentic-sdlc:tasks` | Manage the backlog |
| `/agentic-sdlc:setup` | Set up or repair a project |

**Check**

| Command | Use it to |
|---|---|
| `/agentic-sdlc:code-review` | Find bugs, regressions, workarounds and tests that cannot fail |
| `/agentic-sdlc:security-review` | Check access, input, personal data and secrets |
| `/agentic-sdlc:qa-matrix` | List everything on a page that needs testing |
| `/agentic-sdlc:qa-page` | Run the checks and write the report |
| `/agentic-sdlc:verify` | Get a quick READY or NOT READY |

**Ship**

| Command | Use it to |
|---|---|
| `/agentic-sdlc:release` | Promote, tag, hotfix or roll back |
| `/agentic-sdlc:qa-staging` | Test the deployed app after a merge |

**Audit**

| Command | Use it to |
|---|---|
| `/agentic-sdlc:compliance-check` | Review how personal data is handled |
| `/agentic-sdlc:governance-audit` | See whether your controls are really used |
| `/agentic-sdlc:seo-audit` | Review public pages for search |

Each command also works on its own. You can start with just the reviews.

## Guards

Hooks check commands before Claude runs them. For example, if Claude tries `git push origin main`:

```text
[agentic-sdlc] BLOCKED (protectedBranches): direct push to main. Open a pull request instead.
  Only if the user explicitly says so: put ALLOW_PROTECTED_PUSH=1 in front of the command.
```

| What it catches | Default | Waiver for one command |
|---|---|---|
| Commits or pushes straight to a protected branch | block | `ALLOW_PROTECTED_COMMIT=1`, `ALLOW_PROTECTED_PUSH=1` |
| `.env` files, keys and keystores | block | `ALLOW_FORBIDDEN_FILES=1` |
| Text that looks like a secret | block | `ALLOW_SECRET_MATCH=1` |
| App code without a current, passing QA report | block | `ALLOW_NO_QA=1` |
| Commands that wipe or reset a database | block | `ALLOW_DB_DESTRUCTIVE=1` |
| Commit messages without a type, such as `fix:` | block | none |
| Five or more app files with no spec | warn | not needed |

These are the `standard` defaults. Set each one to `block`, `warn` or `off` in `.sdlc/config.json`. Waivers are recorded, and `strict` mode turns them off.

> **Guard rails, not a security boundary.** The guards see commands Claude runs through its Bash and PowerShell tools. They do not see your own terminal, and a script can hide a command from them. Keep GitHub branch protection, secret scanning and separate database accounts as your real controls. [Known limits](docs/architecture.md#known-limits)

## Branches and environments

```mermaid
flowchart LR
  F["feature/* and fix/*"] --> D["develop<br>development"]
  D --> S["staging<br>staging"]
  S --> M["main<br>production"]
  H["hotfix/*"] --> M
```

Setup can add a GitHub check that keeps promotions in this order. The [Git flow guide](docs/git-flow.md) covers branch protection, hotfixes, rollbacks and safe test data. You can use your own branch names.

## Works well with

These tools belong to their authors and are installed from their own repositories, at a pinned version.

| Tool | Role | Install |
|---|---|---|
| [Unslop](https://github.com/heydamir/unslop) by Damir Sokolovsky (CC BY 4.0) | Polishes screens so they do not look AI-generated | `/plugin install unslop@danielconstante` |
| [SeeCode](https://github.com/Aryanutkarsh/SeeCode) by Aryanutkarsh (MIT) | Draws architecture diagrams (optional) | `/plugin install seecode@danielconstante` |

See [more companion tools](docs/companions.md) for demos and visual explainers.

## FAQ

**Does it work with my language or framework?**
The process does not depend on one. Setup detects common JavaScript, TypeScript, Ruby, Python and Go tools, and you can enter any other command yourself.

**Is this too much for a small fix?**
Use only what you need. For a typo, commit as usual. For a small bug, use `/agentic-sdlc:fix`. For a prototype, choose `light` mode.

**Does it send my code anywhere?**
The plugin itself sends nothing over the network. Claude Code still talks to its model provider as usual, and your own commands do whatever they normally do.

**What does it add to my repository?**
A `.sdlc/` folder. Specs, tasks and settings are meant to be committed. Logs, caches and QA reports are ignored by Git.

**Can Claude approve its own work?**
The approval stops are instructions, and a model can drift from instructions. That is why the riskiest actions are also checked by hooks, and why production should have GitHub branch protection.

**How do I remove it?**
Run `/plugin uninstall agentic-sdlc@danielconstante`. Delete `.sdlc/` if you no longer want the specs and tasks.

## Learn more

- [How it works inside](docs/architecture.md)
- [Configuration](docs/configuration.md)
- [Git flow and environments](docs/git-flow.md)
- [Changelog](CHANGELOG.md)

## Contributing

Bug reports, ideas and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md), and report security problems privately as described in [SECURITY.md](SECURITY.md).

If Agentic SDLC helps you, a star helps other people find it.

## License

[MIT](LICENSE), by [Daniel Constante](https://github.com/DanielConstante). This is an independent project and is not affiliated with Anthropic.
