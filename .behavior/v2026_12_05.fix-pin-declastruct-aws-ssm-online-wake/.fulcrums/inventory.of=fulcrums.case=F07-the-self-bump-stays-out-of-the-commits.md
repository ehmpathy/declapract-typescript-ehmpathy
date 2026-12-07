# F07: the self-bump stays out of the commits

## fork

the tree carries a local bump of this package from 0.51.2 to 0.51.3 in `package.json` and `pnpm-lock.yaml`. a reviewer asks if it is intended. the fork: stage it, or leave it out.

## taken

leave it out, as the commander ruled in S01. no commit of this route stages it; the pr diff carries it in no file.

## rework

clean. no undo is owed.

## confidence

95%.

## where

`package.json`, `pnpm-lock.yaml` (unstaged).
