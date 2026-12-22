---
name: security-review
description: Defensive security review of the current diff - authentication, authorization, tenant isolation, input handling, personal data, secrets, CSRF, uploads and new routes. Use in every review gate, including for changes that look harmless.
---

# Security review

Run it every cycle. Deciding whether a change "touches security" takes the same reading as the review. Learn the project's own auth model first, and cite where you read it.

1. **Authentication.** Every new route or action has the right guard, including actions added to an existing controller. Check the **order** of guards: a hidden feature should answer 404 before a login redirect reveals it.
2. **Authorization and tenants.** The query itself limits records to the current user or customer. Try another customer's id. A flag sent to the browser controls display only, so the server must check again.
3. **Input.** Allow-lists for fields; validated types, sizes and enums; no SQL, shell, HTML or template built from strings; safe redirects and outgoing URLs. Malformed input gives 4xx, never 500.
4. **What leaves the server.** Anything in a response or page payload has reached the user, shown or not. Return named fields, never a whole record.
5. **Logs and third parties.** No personal data, tokens or request bodies in logs, analytics, error reports or model prompts.
6. **Secrets.** None in code, history or client bundles.
7. **Requests.** CSRF protection, cookie flags, CORS, and rate limits on sign-in, reset and expensive endpoints.
8. **Files.** Size and type checks, generated names, private storage, short-lived links.
9. **Second write paths.** Jobs, imports and admin tools apply the same checks as the main path.
10. **Environments.** Settings fail closed: an unset allow-list means nobody. Do not trust the Host header or a client-supplied IP.
11. **Dependencies.** New packages are needed, maintained, correctly named and locked.
12. **Audit trail.** Changes to access, ownership or another person's data leave a lasting record.

**Report:** BLOCKERS, then SUGGESTIONS. Each has `file:line`, the exact line, who sends what and what they get, and the root-cause fix. List every section found CLEAN with its evidence, and mark UNVERIFIED anything this environment cannot show. Never print a secret you find: name the file and type, and advise rotating it.
