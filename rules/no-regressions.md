# Do not break what works

A change is done when the new behaviour works **and** everything the code already did still works.

**Before editing,** list the callers, the user controls that reach the code, and what the framework call really does. Find two existing examples and follow them. If you cannot list what depends on the code, keep reading.

**After editing,** use each of those paths. Do things twice: page 2, then 3, then 1; switch tabs and back; reload. A first click hides most state bugs.

- Changing hook dependencies, caching or effect timing changes behaviour.
- A fix suggested by a review needs the same care as any other change.
- Do not refactor unrelated code in the same change.
- Fix causes, not symptoms. If a workaround is unavoidable, label it and log the real fix.
