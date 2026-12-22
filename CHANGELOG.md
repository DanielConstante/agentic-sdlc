# Changelog

Versions follow [Semantic Versioning](https://semver.org).

## 0.2.0 - Unreleased
- **Windows:** the guards now check PowerShell commands as well as Bash, including commands passed to another shell.
- **Modes:** choose `light`, `standard` or `strict`. Existing configs keep working as `standard`.
- **Resume:** a new session is told which work is active, its phase and the next task. Artifacts now carry a `Status:` line that records your approval.
- **`/agentic-sdlc:fix`:** a short path for small bugs.
- `waivers: "block"` turns off every waiver.

## 0.1.0 - First public version
- 13 skills, 3 agents and 11 working rules.
- Guards for protected branches, forbidden files, secrets, commit messages, QA reports and destructive database commands.
- Development, staging and production flow with GitHub checks.
- Links to Unslop for screen polish and SeeCode for diagrams.
