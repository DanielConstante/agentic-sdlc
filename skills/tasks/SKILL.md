---
name: tasks
description: Manage the project's task files - list the backlog, add a task, complete one, show status, or list what was deployed. Use when the user mentions a ticket, the backlog, or what to work on next.
argument-hint: "[list | new <description> | complete <id> | status | deployed]"
---

# Tasks

Files: `<paths.tasks>/backlog.yml` for open work and `<paths.tasks>/completed/YYYY-MM.yml` for finished work. If the project tracks work elsewhere, such as GitHub Issues, use that and say so.

- **list:** open tasks by priority, each with its first unfinished subtask, then a count.
- **new:** search both files for the subject first. If a ticket already covers it, reopen that one with a dated `scope_added` note. Otherwise draft the entry, show it, and write it once approved.
- **complete:** move the entry to this month's file with `completed`, `commit` and `deployed`. Confirm first.
- **status:** branch, active spec, tasks in progress, last five commits, next action.
- **deployed:** tasks whose commit is in production.

`deployed` is `no`, `staging`, or a production date. Before recording one, run `git fetch origin` and check that the commit is on that remote branch. After a squash merge, check the content instead (`${CLAUDE_PLUGIN_ROOT}/rules/verify-against-remote-refs.md`).
