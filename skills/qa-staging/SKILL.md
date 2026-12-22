---
name: qa-staging
description: After a merge to staging or development, wait for the deploy, then test the deployed app and record the result. Use as the evidence before promoting to production.
argument-hint: "[staging|development]"
---

# Test the deployed app

1. `git fetch origin`. The expected commit is the tip of the environment's branch on `origin`.
2. Find out what is deployed: a version endpoint, the hosting provider's status, or the CI deploy job. Wait with a background monitor, not a busy loop. After 30 minutes report "deploy not observed" and stop. If the project has no way to tell, say so and suggest adding a version endpoint.
3. **Smoke test:** the page loads, sign-in works, the main journey completes. If it fails, stop.
4. Run `/agentic-sdlc:qa-page staging`, or `/agentic-sdlc:qa-page full staging` before a production release.
5. Check error tracking for new problems since the deploy, or say "not checked".
6. Report PASS or FAIL. A FAIL means it is not ready for production.
