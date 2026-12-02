# F01 — the base ref is origin/main, named in the command

- **fork:** `origin/main` hardcoded · `${GITHUB_BASE_REF}` · `origin/HEAD` · a declared input
- **taken:** `origin/main`
- **why:** `test.yml` triggers on `push` and `workflow_call`, so `GITHUB_BASE_REF` is never set. the practice's own release action already hardcodes `heads/main` (`please-release/action.yml:362`), so a provisioned repo whose base is not `main` breaks there first
- **rework:** clean. one token in one command, in two files
- **confidence 90%, why not higher:** `gh repo list ehmpathy --no-archived` shows 100 repos, every one with a default branch on `main` (the lone exception, `rhachet-roles-mhonie`, is empty). repos in other orgs that adopt the practice were not swept
- **where:** `best-practice/package.json`, root `package.json`
- **verdict:** —
