# F3 — third-party cycles counted per package; ehmpathy cycles named per cycle

## .the fork
how much of a dep cycle does the output show?
- (a) third-party: one line per package (name@version · repo · count); ehmpathy: one line per cycle
- (b) every dep cycle, one line each
- (c) third-party silent; ehmpathy named

## .taken
(a). the wish asks only that ehmpathy cycles be named. a full list of joi's internals is noise no reader acts on; a silent drop hides what the repo ships. one line per package keeps it visible at a glance.

## .rework
clean. a render choice in one file.

## .confidence
80%.

## .where
`case=2`, `case=3`

## .verdict
open
