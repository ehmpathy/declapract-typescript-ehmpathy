# F24 — `usekeyrack.boot` prints what the boot prints; it does not list the keys the boot read

## .the fork
the 5.3 enroll-verif-snapshot-blemishes review (nitpick 4): in the `[t3]` snapshot (own key granted, role key absent), a reader cannot tell "role key consulted and absent" from "role key never consulted".
- (a) the skill computes and prints the keys the boot demands
- (b) the skill prints the boot's own output, verbatim; the role key's absence from the demand is proven by assertions

## .taken
(b). the own-key list is computed by `getAllOwnKeyrackKeyNames`, a private step of the template's manifest walk; to print it, the skill would re-run that walk beside the boot, and a second copy of the walk can drift from the one the boot uses. the skill exists to show what a human sees at the start of a jest run, and the boot prints no key list. the role key's absence is asserted where it is decided: `[t2]` and `[t3]` assert `not.toContain('DECLAPRACT_PROBE_ROLE_KEY')`, and `useKeyrack-own-key-gate.declapract.integration.test.ts` [case2] snaps, against real keyrack, a refusal where an own key and a role key are both absent and only the own key is named.

## .rework
clean: a `keys demanded` line can be added once the template exports its own-key list.

## .confidence
80%: a vibecheck reader gains from the line; the cost is a second copy of the walk

## .where
`.agent/repo=.this/role=any/skills/usekeyrack.boot.sh`; `src/repoSkills.declapract.acceptance.test.ts` [case11]; `src/practices/tests-node/best-practice/src/.test/useKeyrack.ts` (`getAllOwnKeyrackKeyNames`)

## .verdict
open
