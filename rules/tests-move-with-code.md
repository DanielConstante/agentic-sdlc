# Tests move with the code

When you rename, move, change or delete code, update its tests in the same commit.

When a test breaks: if the code is still used, repair the test or the code; if the behaviour moved, move the test; if it was removed on purpose, test that it is gone. Never delete or weaken a test to get a pass. List changed files with no test, the riskiest first.
