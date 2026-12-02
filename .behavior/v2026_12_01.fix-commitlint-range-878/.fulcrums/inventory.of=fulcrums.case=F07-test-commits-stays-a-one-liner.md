# F07 — `test:commits` stays a package.json one-liner, with no shipped shell file

- **fork:** a peer reviewer (mech-decode-friction) calls the inline count, plural suffix, short shas, and error tree decode friction
  - (a) extract to a shipped shell file, for example `scripts/test-commits.sh`, and let package.json read `sh scripts/test-commits.sh`
  - (b) keep the one-liner in `package.json`, as the vision drew it
- **taken:** (b)
- **why:**
  - the vision weighed the shipped file and chose the one-liner: a new file the practice must emit to every adopter, and keep byte-equal in the root, is more than a nano fix owes
  - the one-liner is the unit the self-application clamp and the adopter-upgrade clamp already pin byte for byte; a file adds a second artifact to drift
  - every part of the line has a clamp that runs it as shipped: the count, the plural, the error tree, the exit code
  - the read cost is real, and the vision named it
- **revisit when:** a second consumer needs the base of the pull and the range line, for example the dreams on pull titles and on the root diff since `origin/main`; extract the shared shell file then
- **rework:** clean. the extraction is a local move: the file keeps the same body, package.json calls it, the clamps read the file as they read the string now
- **confidence 70%, why not higher:** a reader of the line pays a decode cost, and the reviewer is not wrong that a named file reads better; the call rests on the nano scope
- **where:** `src/practices/conventional-commits/best-practice/package.json` · root `package.json`
- **verdict:** open
