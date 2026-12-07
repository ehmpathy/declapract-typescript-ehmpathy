# F16 — the open-to-close snapshot records step names only

## .the fork

- (a) snapshot the full body of every step from the open to the close, as one l1 lane asked in round i001
- (b) snapshot the step names alone, as one l3 lane asked in round i002, since the full body of the `plan` and `evaluate plan` steps is unrelated bash that a reader cannot parse in a diff

## .taken

(b). the snapshot proves one claim: the close is last and appears after the alarm. names prove it. the close step itself is snapped whole in its own snapshot, so the body of the step this practice owns is still pinned. the unrelated bash bodies would redden the clamp on edits that have no link to the close, which invites a rubber-stamp resnap.

## .rework

clean. a one-line change in the guard test restores full bodies.

## .confidence — 80%, why not higher

two reviewers asked opposite things in two rounds. the choice follows the claim the snapshot makes, and either answer is a one-line rework.

## .where

`src/practices/cicd-service/vpcTunnelCloseGuard.declapract.integration.test.ts` ([case2] t0, second then).

## .verdict

best-guessed.
