# F03 — an absent origin/main fails loud

- **fork:** fail loud and name the fetch · fall back to the last-tag range · fall back to the root commit
- **taken:** fail loud
- **why:** a fallback reopens the defect in exactly the checkouts that cannot see the base. a loud stop names the ref it sought and its fix: fetch it, or repoint the command where the base is not `main` (case=6). ci never hits it under `fetch-depth: 0`
- **rework:** clean
- **confidence 80%, why not higher:** a fresh local repo with no remote reds `npm run test` until it gains one
- **where:** `case=4`
- **verdict:** —
