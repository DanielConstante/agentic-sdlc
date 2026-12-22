# Check the remote before saying something shipped

Local branches go out of date. Run `git fetch origin`, then compare with `origin/<branch>`:

`git merge-base --is-ancestor <commit> origin/main && echo shipped`

A squash or rebase changes commit ids, so if that says no, check whether the content is there before saying it is missing. Merged is not the same as deployed: confirm the running version too.
