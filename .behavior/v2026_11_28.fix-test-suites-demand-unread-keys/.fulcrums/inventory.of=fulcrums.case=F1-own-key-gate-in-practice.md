# F1: own-key strict gate lives in the practice, not a rhachet sdk option

## .the fork
- (a) practice: `useKeyrack` parses the repo's own `.agent/keyrack.yml` (via `yaml`) and runs one keyed strict source per own key
- (b) rhachet: the sdk gains an option that limits the strict gate to the repo's own keys; the practice passes it

## .taken
(a). it fixes every consumer on its next upgrade with no rhachet release in the path; the sdk already exposes `key`, so no new upstream contract is needed. (b) is caught as a reseed dream for rhachet.

## .rework
clean: once (b) ships, `useKeyrack` swaps its keyed loop for the option; no consumer file changes.

## .confidence
80%. the practice now reads a manifest shape rhachet owns; a section rename upstream would drift it.

## .where
`src/practices/tests-node/best-practice/src/.test/useKeyrack.ts`

## .verdict
ruled: stands — the director approved the vision with F1, F2, F3 as guessed (seed S1).
