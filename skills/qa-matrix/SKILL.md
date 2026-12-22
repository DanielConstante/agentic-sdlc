---
name: qa-matrix
description: Write or update the test matrix for one page before code is written. Lists every control, endpoint, message, user type and screen width, read from the code. Use in the requirements phase, or when a page has no matrix.
argument-hint: "<route> [spec id]"
---

# QA matrix

Every row cites the `file:line` it came from. A control missing here will never be tested, so search thoroughly.

1. **Find the page:** route → handler → page component → the components it renders. If `<paths.qa>/<page>.md` exists, update it and keep its rows.
2. **Users:** every guard and role branch. One row per user type, mapped to `userTypes` in the config, or NO ACCOUNT.
3. **Controls:** every button, link, field, option, tab, menu item, page size and modal; every empty, loading and error state; every conditional branch; phone-only versions.
4. **Endpoints:** for each request, the expected result for success, wrong role or another customer's record, bad input (4xx, never 500), missing CSRF token where it applies, and signed out.
5. **Messages:** the exact success and failure text of each action.
6. **Rules behind the endpoints:** limits, permissions and scopes, each mapped to a test or "to write".
7. **Shared components:** other pages that use what this change touches.
8. **Header:** fill in `routes`, `sources` and `specs`. `/agentic-sdlc:qa-page` picks pages by `sources`, so a missing file means a missed run.

Start from `<paths.qa>/_TEMPLATE.md`. Finish by reporting the row count per section, user types with no account, and anything UNVERIFIED. Then stop for approval.
