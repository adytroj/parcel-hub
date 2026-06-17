# Resume Protocol — Read This First, Always

> **This file is the AI's contract for every new session.**
> It defines the *only* legal way to resume work on ParcelHub without
> re-reading the full documentation tree.

---

## The One Rule

> **On session start, read ONLY `00-PROGRESS-LOG.md`. Nothing else.**

The progress log is a single, always-current file. It tells you:

1. What the **current chunk** is (the next thing to do).
2. Which **doc files** to read for that chunk only.
3. What is already done, what is blocked, what decisions are locked.

You do **not** read the spec docs (`01-...` through `61-...`) upfront.
You read them on-demand, only the ones the log points you to, only when
the current chunk needs them.

---

## Session Lifecycle (5 phases)

### Phase 1 — Resume (≤2 minutes)

1. Read `00-PROGRESS-LOG.md` end-to-end. It is short by design.
2. Find the **Current Chunk** field at the top.
3. Note the **Doc files for current chunk** list right under it.
4. Note anything in **Blockers** — if a blocker is unresolved and
   blocks the current chunk, stop and tell the user instead of working
   around it.

### Phase 2 — Load Context (≤5 minutes)

1. Open ONLY the doc files listed under "Doc files for current chunk".
2. Do not browse other doc files. Do not "skim the whole folder".
3. If a doc file references another doc file you have not read, you may
   read that referenced file — but only the section it points to.

### Phase 3 — Execute the Chunk (30-60 minutes)

1. Implement the chunk's goal.
2. Commit after each meaningful sub-step with `git commit -m "feat(chunk-id): ..."`.
3. If you discover the chunk is bigger than expected, **do not split it
   mid-session**. Finish it. Splitting happens in the plan, not in code.

### Phase 4 — Verify

1. Run the chunk's verification (manual or command).
2. If verification fails, fix it before moving on.
3. If verification is impossible (e.g., needs hardware), note it in the
   log under **Verification Deferred** with the reason.

### Phase 5 — Update the Log (mandatory, ≤3 minutes)

Before ending the session, edit `00-PROGRESS-LOG.md`:

1. Mark the completed chunk in the **Completed** checklist (`[ ]` → `[x]`).
2. Set **Current Chunk** to the next chunk ID from `00-EXECUTION-PLAN.md`.
3. Copy the next chunk's **Read** list into **Doc files for current chunk**.
4. Update **Last session** with: date, what you did, what's next.
5. Add anything to **Decisions locked** if you had to make a non-obvious
   choice (e.g., "chose Leaflet over Google Maps for the drop-point map
   because no API key needed").
6. Add anything to **Gotchas** if you hit a snag the next AI should know
   (e.g., "Supabase RLS blocks `employees` self-insert — had to use
   service-role key in the seed script").
7. Update **Env snapshot** if any URLs, keys, or versions changed.

If you do NOT update the log, the next session will repeat your work.
**This is the single most common cause of wasted AI sessions.**

---

## When Things Go Wrong

### "I don't have enough context to do the current chunk"

The log entry for the current chunk should list the doc files. If you
read them and still lack context, the chunk is mis-scoped. Update the log:

- Move the current chunk to **Blockers** with reason "needs more context on X".
- Pick the next chunk you CAN do.
- Note this in **Last session** so the human sees it.

### "The current chunk depends on something not done yet"

Update the log's **Blockers** section. Pick the next unblocked chunk.

### "I broke something in a previous chunk"

1. `git status` and `git log` to find the last good commit.
2. If you can revert cleanly, do it: `git revert <sha>`.
3. Log the breakage and the revert in **Gotchas**.
4. Re-mark the broken chunk as `[ ]` in the completed list.

### "I want to skip a chunk"

Don't. The plan is sequenced for a reason. If you genuinely believe a
chunk should be skipped, log it under **Blockers** as "proposed skip" and
let the human decide. Never silently skip.

### "The user asked me to do something not in the plan"

Log it under **Last session → Out-of-plan work** with what was requested
and what you did. Do not silently expand scope.

---

## Anti-Patterns (Do NOT Do These)

- ❌ Re-reading `03-DATABASE-SCHEMA.md` at the start of every session.
  Read it only when the current chunk touches the schema.
- ❌ Reading the entire `apps/` or `modules/` folder "to get context".
  Read only the file the log points you to.
- ❌ Updating code without updating `00-PROGRESS-LOG.md`.
- ❌ Marking a chunk `[x]` without verifying it works.
- ❌ Starting a new chunk before committing the previous one.
- ❌ Working on two chunks in parallel "to be efficient". One at a time.
- ❌ Editing `00-EXECUTION-PLAN.md` mid-session to add chunks. The plan
  is the contract. If you need a new chunk, propose it in the log under
  **Proposed plan changes** and let the human approve.

---

## File Roles (Quick Reference)

| File | Role | When to read |
|------|------|--------------|
| `00-RESUME-PROTOCOL.md` | This file. The rules. | Once, on your first session ever. Then never again. |
| `00-PROGRESS-LOG.md` | Current state. The only file you MUST read every session. | Every session start. |
| `00-EXECUTION-PLAN.md` | The full list of 55 chunks. Reference only — read the one chunk the log points you to. | When you need to find the next chunk's ID and goal. |
| `01-...` through `61-...` | The spec docs. | Only when the current chunk's Read list points you to them. |

---

## TL;DR for the AI

```
1. Open 00-PROGRESS-LOG.md.
2. Read "Current Chunk" + "Doc files for current chunk".
3. Open ONLY those doc files.
4. Do the work. Commit. Verify.
5. Update 00-PROGRESS-LOG.md.
6. End session.
```
