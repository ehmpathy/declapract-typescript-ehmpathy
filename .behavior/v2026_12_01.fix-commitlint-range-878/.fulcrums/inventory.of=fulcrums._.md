# inventory.of=fulcrums

| case | title | rework | status | confidence |
|---|---|---|---|---|
| F01-base-is-origin-main | the base ref is `origin/main`, named in the command | clean | open | 90% |
| F02-empty-range-on-base | HEAD on main grades 0 commits | clean | open | 75% |
| F03-absent-base-fails-loud | an absent `origin/main` fails loud, no last-tag fallback | clean | open | 80% |
| F04-clamp-under-warn-140 | the "long footer on the pull reads red" clamp, under #886's warn-140 config | clean | ruled: guess stands | 70% |
| F05-stacked-pulls-grade-from-main | a stacked pull grades from main, so it includes its parent pull's commits | clean | ruled: guess stands | 85% |
| F06-drive-past-the-harness-stop | the integration stop cleared once the harness ran clean, so the stone drove on | clean | open | 80% |
| F07-test-commits-stays-a-one-liner | `test:commits` stays a package.json one-liner, with no shipped shell file | clean | open | 70% |
| F08-unrelated-churn-stays-out-of-the-commit | the dependency bumps and agent files in the tree stay out of the commit | clean | open | 75% |
| F09-test-layout-stays-as-the-vision-drew-it | the squash-body test file and the adopter fixture keep their names and place | clean | open | 80% |
| F10-clamps-run-the-command-not-npm-and-prove-the-upgrade-by-apply | the clamps run the command under `sh -c` and prove the upgrade by apply | clean | open | 70% |
| F11-case3-drops-the-tag-and-case1-snaps-full-stdout | [case3] [t3] drops the tag setup, and [case1] [t1.1] snaps full stdout | clean | open | 70% |