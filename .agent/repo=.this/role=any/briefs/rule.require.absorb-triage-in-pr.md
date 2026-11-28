# rule.require.absorb-triage-in-pr

## .what

a pr that absorbs queued practice tasks (the radio issues a fleet sent this repo) owes a **triage**:
one table that places every task in the window, and a link to it as the first line of the pr body.

```md
> 🗺️ **triage first:** [every task #781–#811, fixed or left open with its reason](./.behavior/<route>/1.vision.yield.md#the-triage)
```

## .why

- a reviewer of an absorb reads the triage first: it is the pr in one screen. each row maps an issue
  to its fix, so the reviewer checks the tree against the table, never the reverse
- a sender scans for its own issue number and sees, in one row, whether its task landed
- a task with no row is a task silently dropped. the table makes the drop visible

## .the shape

the triage lives in the route's vision yield, under `## .the triage`. three tables, in this order:

| table | holds | each row owes |
|---|---|---|
| fixed — upgrade trips first | a ci red a consumer cannot fix, a check that can never pass, a hook that fails open, an ignore that leaks host files | `task` · `fix`, as shipped |
| fixed — small and safe | the rest of what lands | `task` · `fix`, as shipped |
| left open, with the reason posted on the issue | each task this release does not fix | `task` · `reason` · the fast-follow task link |

- **every task in the window gets a row.** a task outside the window that touches the same code gets
  one line above the tables that says why it is out
- **one row may hold several tasks** when one fix closes them all. never split one task's items
  across rows without the item numbers (`#788 items 1, 3–10`)
- **a left-open row links its fast follow**: a new radio task, or the issue itself where it already
  holds the shape of the fix and stays QUEUED. a reseed to another repo names that repo's task; a
  row that owes none says why. a reason with no task is a deferral with no owner
- **a row names the fix, not the effort.** what shipped, in the consumer's words

## .the test

> **can a reviewer find every task number in the window in the triage, and, for each, read what
> shipped or why not and where it goes next?**

## .enforcement

- an absorb pr with no triage table = **blocker**
- a task in the window with no row = **blocker**
- a pr body whose first line does not link the triage = **blocker**
- a left-open row with no fast-follow link and no reason that none is owed = **blocker**
- a row that names effort rather than the fix shipped = **nitpick**

## .see also

- `rule.require.entool-requests-as-practices.md` — each fix lands in the practice that owns it
- the first worked case: `.behavior/v2026_11_19.fix-absorb-queued-practice-tasks/1.vision.yield.md`
