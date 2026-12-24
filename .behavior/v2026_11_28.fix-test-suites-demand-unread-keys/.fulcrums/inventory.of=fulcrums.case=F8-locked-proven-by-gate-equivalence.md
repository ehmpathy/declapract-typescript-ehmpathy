# F8: the locked-own-key refusal is proven by gate equivalence, not by a real locked vault

## .the fork
the behavior-intent reviewer asks for a real-keyrack test of an own key in status `locked`, with its `keyrack unlock` tip.
- (a) prove it by equivalence: the gate's decision treats every not-granted status alike; the real tests cover `absent`, `granted`, and the waiver
- (b) build a hermetic locked vault per test: a temp HOME, a generated ssh key, `rhx keyrack init`, an `os.secure` key, and no unlock session

## .taken
(a). rhachet's strict decision reads `keysNotGranted = keysForEnv.filter((k) => k.status !== 'granted')` (`sourceAllKeysIntoEnv.js:133`), then waives by `is-optional-if-has`; `locked` and `absent` take the same branch to the same refusal. the template's own part, which keys get a keyed strict source, does not see status at all. the status line and its tip are rhachet's render, already covered by rhachet's own tests. (b) couples this suite to the keyrack daemon and to ssh key generation on every runner, for a branch the template never touches.

## .rework
clean: a later case adds a locked vault fixture to `useKeyrack-own-key-gate.declapract.integration.test.ts` with no change to the template.

## .confidence
85%. the open part is whether the director wants the locked render pinned here too, despite the fixture cost.

## .where
`src/practices/tests-node/useKeyrack-own-key-gate.declapract.integration.test.ts`

## .verdict
superseded at 5.3: (b) proved cheap. rhachet reads a not-granted key as `locked` when its `os.direct` vault json under `$HOME` has the slug (`inferKeyrackKeyStatusWhenNotGranted.js`), so a temp HOME with one json file makes the status real, with no daemon and no ssh key. real-keyrack case15 now snaps the locked block.
