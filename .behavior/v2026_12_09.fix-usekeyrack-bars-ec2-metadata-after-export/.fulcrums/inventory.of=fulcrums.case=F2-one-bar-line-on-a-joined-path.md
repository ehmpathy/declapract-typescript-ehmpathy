# F2 — one bar line, on a joined path

## .the fork

- **A, taken**: the two cred paths join, and one line after the join sets the bar:
  export only when no static creds sit in env → clear the profile keys → set the bar
- **B**: svc-proknow's patch. each path sets the bar: the shell-creds branch before its early
  return, and the profile path after the splice

## .taken, and why

- invariant [i1] (bar set on every aws path) then rests on one line that every path reaches, not on
  two copies that must both stay in step. a third cred path added later inherits the bar for free
- the early return goes away, which the mechanic's narrative-flow rules prefer
- behavior is the same as B on every cell of the inventory

## .rework

clean. B is a two-line move inside one function.

## .confidence — 90%, why not higher

A diverges from the proven svc-proknow patch, so the clamp must carry the proof that B carried on a
real host. the clamp in `case=1` and `case=2` does.

## .where

`src/practices/tests-node/best-practice/src/infra/useKeyrack.prep.ts` — `useKeyrack`, the aws tail

## .verdict

open.
