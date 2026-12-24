# F11 — #855 ships in a pr that supersedes #903, not in #903

## .the fork
the director asked for the #855 #850 commits in pull #903. #903's head is `beav/fix-absorb-practice-tasks-813-855`.
- (a) land the commits on that branch, so #903 carries them
- (b) carry them onto a new branch by the one cutover granted, and open a pr that supersedes #903

## .taken
(b). the paved tools reach no other path:
- `git.branch.cutover begin --into` must name a new branch; `--pick` is refused with `--from @tree`
- `git.branch.rebase` rebases onto `origin/main` only
- `git push origin HEAD:<branch>` is not paved; `git.commit.push` pushes the current branch to its own name
- a hand copy of the 61 files would route around the cutover gate

the ask's purpose is the #855 fix in the absorb pr, so svc-app-usage-events can pass 3.1; the pr number is a handle on that

## .rework
clean: close either pr. #903 stays open with a comment that points at the new pr, so naught is lost

## .confidence
70%: the ask named #903 by number, and a downstream watcher may key on it

## .where
branch `beav/fix-absorb-practice-tasks-813-855-with-855`; #903 comment

## .verdict
ruled by the director: (b) stands. keep #904, close #903 as superseded by #904
