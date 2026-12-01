# F2 — #819: secrets scans binary with `-a`; timestamps keeps `-I`

## .the fork
- both hooks scan with `-a`, so no blob skips the scan
- secrets takes `-a`; timestamps keeps `-I`

## .taken
secrets takes `-a`: a key in a blob grep calls binary ships to every clone, and a key match in binary is rare and real. timestamps keeps `-I`: a binary blob (an image, a font) has byte runs that read as a clock, and the hook takes zero exemptions (`rule.forbid.timestamp-hook-exemptions`), so a false halt there has no cure but a rewrite of the asset. #862 (outside the window) asks the same of timestamps and stays open for its own measure.

## .rework
clean: one flag in one hook, a restamp of the lock, and its snapshot.

## .confidence
75%. low because no corpus of binary blobs was probed.

## .where
`check.secrets.sh:74`, `check.timestamps.sh:178`.

## .verdict
open.
