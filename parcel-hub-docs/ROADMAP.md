# Parcel Hub Docs — ROADMAP

## Purpose of this folder

This is the **root documentation folder** for the entire Parcel Hub system.
Every subfolder and file here is designed to be fed to an AI coding assistant
to build the system step by step.

## Folder Structure

| Path | Contents |
|------|----------|
| `root/*.md` | Core docs: overview, tech stack, schema, auth, lifecycle, decisions |
| `apps/` | App specs: Admin Web Dashboard, Scanner App, Caller App |
| `modules/` | Feature specs: company mgmt, manifests, barcodes, CRM, drop points, etc. |
| `workflows/` | Operational flows: intake, calling, delivery, reconciliation, returns |
| `build/` | Build sequence: 5 steps from Supabase to deployment |
| `reference/` | Edge cases reference and error handling patterns |

## How to navigate

- **Starting from zero**: Read `01-PROJECT-OVERVIEW.md` → `02-TECH-STACK.md` → `03-DATABASE-SCHEMA.md`
- **Building the system**: Open `build/50-BUILD-SEQUENCE.md` and follow step 1 through 5
- **Looking up a feature**: Go to `modules/` and find the relevant `20-*.md` file
- **Understanding operations**: Go to `workflows/` for morning-to-evening procedures
- **Troubleshooting**: Check `reference/60-EDGE-CASES.md` and `reference/61-ERROR-HANDLING.md`
