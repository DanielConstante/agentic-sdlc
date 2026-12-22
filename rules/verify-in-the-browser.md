# Check user-facing changes in a real browser

Simulated DOMs have no layout, so they miss overlap, contrast, overflow and hidden elements. Open the page as the right user, use the control, and read the result back.

- Confirm the URL first: a check can pass while sitting on the login page.
- Wait for a condition, not a fixed time.
- Check desktop and phone widths, and both themes if there are two.
- Turn a useful check into an automated test.
- Stop the servers you started.
- If a browser check does not apply, say why. If it did not run, report SKIPPED.
