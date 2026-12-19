---
name: SDLC documents, front matter and status files
description: Rules for every file under docs/sdlc. Stage documents have generated front matter (stage, dates, iteration, Draft/Approved/Rejected status, timeline); status.md and sdlc-state.json are generated and never edited.
applyTo: 'docs/sdlc/**'
---
# SDLC documents

## Front matter (generated, don't edit)
Every stage document starts with YAML front matter written by `scripts/sdlc/sdlc.cjs`:

| Key | Meaning |
|---|---|
| `stage`, `stage_id`, `stage_name` | which stage produced the document (1–8) |
| `generated_by` | the agent that owns it |
| `status` | **Draft**, **Approved** or **Rejected** |
| `iteration` | starts at 1 and goes up on every rejection or revision |
| `created_at`, `updated_at` | date and time (UTC) |
| `approved_by`, `approved_at` | the human approver, or `null` |
| `timeline` | every change: time, iteration, event, status, who |

Edit only the body below the front matter.

## Iterations
- A rejected or revised version is saved to `history/<document>.v<N>.md` before the next iteration starts.
- Approved documents are frozen. The stage-gate hook blocks edits until the orchestrator runs `revise`.

## Generated files: never edit
`status.md` (feature dashboard and per-stage), `sdlc-state.json` and `history/**` are written only by `sdlc.cjs`. The security hook blocks direct edits.

## Content
- Keep every required `##` section from the template and replace every `{{placeholder}}`.
- Link other documents with relative links and stable ids (`FR-001`, `DR-002`, `T-03`).
- No secrets, tokens, internal hostnames or personal data.
