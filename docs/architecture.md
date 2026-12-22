# How it works

- **Skills** hold the process. Claude follows them, and they can be drifted from.
- **Agents** give a separate view for research, testing and review.
- **Hooks** are code. They run before a command and can refuse it.
- **`.sdlc/`** in your project holds the config, specs, tasks and reports.

Approvals and design stay in the main conversation so you can see the reasoning you approve.

## Hooks
`hooks/run.js` is the only entry point. `guard` checks Bash commands, `observe` records which skills, agents and artifacts were used, and `session` logs the state of the working tree. The record is a local JSON Lines file.

If a guard crashes, or the config is broken, it blocks instead of letting the command through.

## Known limits
- Only commands run through Claude's Bash tool are seen. PowerShell, other tools and your own terminal are not.
- A command hidden in a script, alias or variable is not understood.
- `git add` and `git commit` must be separate commands, so the files can be checked first.
- The QA report check compares file times. It proves a report is newer than the files, not that it is honest.
- Claude could add a waiver itself. The skills forbid it and the record shows it, but only server-side rules prevent it.
