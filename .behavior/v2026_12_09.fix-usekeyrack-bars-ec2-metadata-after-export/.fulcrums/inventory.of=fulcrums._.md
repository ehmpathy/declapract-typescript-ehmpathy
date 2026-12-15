# inventory.of=fulcrums

| case | title | rework | status | confidence |
|---|---|---|---|---|
| `F1-order-only-not-a-child-env-strip` | move the bar after the export, and also strip a parent-set bar from the export's child env (flipped at execution, from order only) | clean | best-guessed, flipped | 75% |
| `F2-one-bar-line-on-a-joined-path` | set the bar once, after both cred paths join; not twice, as svc-proknow's patch does | clean | best-guessed | 90% |
| `F4-test-polish-follows-the-extant-file-and-the-approved-vision` | keep the new test cases in the extant style; leave the approved vision unedited | clean | best-guessed | 78% |
| `F3-hermetic-fake-aws-not-a-live-aws-test` | prove the child env with a real child and a fake aws; the live run is the post-release host run | clean | best-guessed | 80% |
