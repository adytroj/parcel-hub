# build/ — Roadmap

> **What this folder contains:** the step-by-step build sequence for
> ParcelHub, plus the resume protocol and progress log that let any AI
> session pick up where the last one stopped without re-reading the
> whole spec.

---

## File Order — Read in This Sequence

The files are numbered to be read top-to-bottom. The `00-` files are
the **operating system** for AI sessions; the `5x-` files are the
**spec per build step**.

| # | File | Purpose | Who reads it |
|---|------|---------|--------------|
| 00 | `00-RESUME-PROTOCOL.md` | The rules: how to resume, what to read first, what NOT to do. | Every new AI agent, once, on first session. |
| 00 | `00-PROGRESS-LOG.md` | The single live state file. Current chunk, completed checklist, blockers, decisions, gotchas, env snapshot. | Every AI session, FIRST, every time. |
| 00 | `00-EXECUTION-PLAN.md` | The full list of 55 session-sized chunks with Goal + Read-list per chunk. | Reference only — read the one chunk the log points you to. |
| 50 | `50-BUILD-SEQUENCE.md` | Master overview of the 5 steps + vibe-coding rules. | Human + AI, when planning a session. |
| 51 | `51-STEP1-SUPABASE.md` | Step 1 spec: Supabase project, schema, RLS, admin user, seed. | AI, only when current chunk is `1.x`. |
| 52 | `52-STEP2-WEB-DASHBOARD.md` | Step 2 spec: 13 web dashboard pages. | AI, only when current chunk is `2.x`. |
| 53 | `53-STEP3-SCANNER-APP.md` | Step 3 spec: 6 scanner app screens. | AI, only when current chunk is `3.x`. |
| 54 | `54-STEP4-CALLER-APP.md` | Step 4 spec: 8 caller app screens. | AI, only when current chunk is `4.x`. |
| 55 | `55-STEP5-INTEGRATION-TESTING.md` | Step 5 spec: end-to-end test, cron, deploy. | AI, only when current chunk is `5.x`. |

---

## How to Navigate This Folder

### If you are the human (project owner)

1. Read `50-BUILD-SEQUENCE.md` once to understand the 5-step arc.
2. Skim `00-EXECUTION-PLAN.md` to see the 55 chunks at a glance.
3. Open `00-PROGRESS-LOG.md` anytime to see where the build is.
4. When an AI session ends, glance at the "Last Session" entry in the
   log to see what got done.

### If you are the AI (vibe-coding agent)

1. **First session ever:** Read `00-RESUME-PROTOCOL.md` once.
2. **Every session:** Open `00-PROGRESS-LOG.md` FIRST. Read it end-to-end.
3. Find the "Current Chunk" field at the top. Note the chunk ID and the
   "Doc files for current chunk" list.
4. Open ONLY those doc files. Do not browse other docs.
5. Do the work. Commit. Verify. Update the log. End session.

That's it. The protocol is intentionally minimal so the AI never gets
lost in 3,700 lines of spec.

---

## Relationship Between Files

```
00-RESUME-PROTOCOL.md   ← rules (read once, ever)
        │
        ▼
00-PROGRESS-LOG.md      ← live state (read first, every session)
        │
        │  points to one chunk ID
        ▼
00-EXECUTION-PLAN.md    ← master list (read only that one chunk's row)
        │
        │  that chunk row lists which spec docs to read
        ▼
5x-STEP*.md + modules/* + apps/* + reference/*
                        ← the actual spec (read only what the chunk says)
```

The arrows are one-way. You never read a spec doc unless a chunk in
`00-EXECUTION-PLAN.md` told you to. You never read a chunk in the plan
unless `00-PROGRESS-LOG.md` told you to. You never read the log unless
`00-RESUME-PROTOCOL.md` is already in your head.

---

## When to Add New Entries to This Folder

- **New chunk proposals** go in `00-PROGRESS-LOG.md → Proposed Plan Changes`,
  NOT as new files here. The human approves before a new chunk is added
  to `00-EXECUTION-PLAN.md`.
- **New build steps** (e.g., "Step 6: Offline mode") get a new
  `56-STEP6-*.md` file and a new section in `00-EXECUTION-PLAN.md`.
  Add the new file to the table above when you create it.
- **Post-launch operations runbooks** (e.g., "how to handle a Supabase
  outage") belong in a new `operations/` folder at the project root,
  NOT in `build/`. This folder is for building, not running.

---

## File Dependencies at a Glance

| File depends on | Depends on |
|---|---|
| `00-RESUME-PROTOCOL.md` | nothing (root rule) |
| `00-PROGRESS-LOG.md` | `00-RESUME-PROTOCOL.md` (rules), `00-EXECUTION-PLAN.md` (chunk IDs + goals) |
| `00-EXECUTION-PLAN.md` | `5x-STEP*.md` files (chunk specs live there), all `modules/`, `apps/`, `workflows/`, `reference/` docs |
| `50-BUILD-SEQUENCE.md` | `00-EXECUTION-PLAN.md` (this is the older 5-step overview; the 55-chunk plan supersedes it for AI work) |
| `5x-STEP*.md` | `01-...` through `61-...` (the actual spec) |

---

## TL;DR

- **Human:** read `50-BUILD-SEQUENCE.md` for the big picture, then watch `00-PROGRESS-LOG.md`.
- **AI:** read `00-RESUME-PROTOCOL.md` once, then `00-PROGRESS-LOG.md` every session, then the one chunk it points you to. Nothing else.
