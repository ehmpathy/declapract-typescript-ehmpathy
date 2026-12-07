# F03: the wake contract is tested in declastruct-aws, not in this pr

## the fork

a reviewer argues that the external contract behind this pr (the `declastruct-aws` bastion wake that waits for ssm `Online`, and the absent-grant error) owes a real integration test in this repo. two readings:

- A: this repo owns a real test of the wake and of the absent-grant failure
- B: this repo owns the pin; the wake and its error text belong to `declastruct-aws`, which ships and tests them (#145, #151)

## taken

B. this repo is a declaration library: it names which floor an adopter pins. it never calls the `declastruct-aws` wake, owns no aws credential for it, and owns no text of the grant error. a test here that wakes a bastion would need a real aws account and would prove `declastruct-aws`, not the pin. the pin is proven where this repo owns the behavior: `declastructAwsFloor.declapract.integration.test.ts` runs the real `executeApply` on a consumer below, at, above, and linked to the floor, red with the floor at `1.11.0`.

## rework

clean. a test of the wake in this repo would be a new file; its absence is the present form.

## confidence

80%. the rule asks for a real call to the real service; the pin has no such service of its own. the residual doubt is a reader who counts the pin as an external contract of this repo.

## what the commander rules

- keep B: no action
- choose A: name the aws account and credentials the test may use; the driver writes it
