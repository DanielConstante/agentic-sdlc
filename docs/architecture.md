# How it works

- **Skills** hold the process. Claude follows them, and they can be drifted from.
- **Agents** give a separate view for research, testing and review.
- **Hooks** are code. They run before a command and can refuse it.
- **`.sdlc/`** in your project holds the config, specs, tasks and reports.

Approvals and design stay in the main conversation so you can see the reasoning you approve.

## Hooks
`hooks/run.js` is the only entry point. `resume` tells a new session which work is active, its phase and the next task. `guard` checks Bash and PowerShell commands, `observe` records which skills, agents and artifacts were used, and `session` logs the state of the working tree. The record is a local JSON Lines file.

If a guard crashes, or the config is broken, it blocks instead of letting the command through.

## Known limits
- Only commands run through Claude's Bash and PowerShell tools are seen. Other tools and your own terminal are not.
- The phase shown at the start of a session comes from the `Status:` line in each artifact. Claude writes that line, so it is a reminder, not proof of approval.
- A command hidden in a script, alias or variable is not understood.
- `git add` and `git commit` must be separate commands, so the files can be checked first.
- The QA report check compares file times. It proves a report is newer than the files, not that it is honest.
- Claude could add a waiver itself. The skills forbid it and the record shows it. Strict mode turns waivers off, but the config is a file in the project, so only server-side rules truly prevent it.
