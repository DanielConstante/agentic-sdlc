# Contributing

1. Branch from `develop`: `feature/<name>` or `fix/<name>`.
2. Run `npm test`. There is nothing to install.
3. Add a test for every change to a guard, including a case that must **not** be blocked.
4. Try it: `claude --plugin-dir .`
5. Open a pull request to `develop`, with a commit message such as `fix: allow tags on protected branches`.

Keep skills short, in plain language, and free of any one company's or framework's details. Keep the plugin free of dependencies.

**Releasing:** update the version in `plugin.json` and `package.json`, and the changelog. Promote `develop` → `staging` → `main`, then tag `vX.Y.Z` on `main`.
