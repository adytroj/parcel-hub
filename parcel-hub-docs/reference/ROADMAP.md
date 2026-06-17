# reference/ — ROADMAP

## Purpose

Reference material for edge cases, error handling, and troubleshooting.
These files are referenced throughout the build process and should be
consulted when unexpected behavior occurs.

## Files

| File | Contents | When to use |
|------|----------|-------------|
| `60-EDGE-CASES.md` | 15 edge case scenarios with handling | During testing, when building edge case handling |
| `61-ERROR-HANDLING.md` | Error tables by app + retry logic + Supabase errors | When debugging, when implementing error UI |

## How to use

- During build: reference `60-EDGE-CASES.md` to ensure all edge cases
  are handled in code.
- During testing: systematically test each edge case from the reference.
- During debugging: check `61-ERROR-HANDLING.md` for common error patterns
  and solutions.
- When adding new features: add any new edge cases to `60-EDGE-CASES.md`
  and any new error patterns to `61-ERROR-HANDLING.md`.
