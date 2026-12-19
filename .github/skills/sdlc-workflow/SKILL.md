---
name: sdlc-workflow
description: How the Agentic SDLC pipeline works day to day. Covers the sdlc.cjs commands, the 8 document templates, front matter and iterations, the status.md files, and the human APPROVE/REJECT protocol. Use whenever starting, submitting, approving, rejecting or revising a stage, or writing any stage document.
user-invocable: false
disable-model-invocation: false
---
# SDLC workflow

## 1. The commands (the only way status changes)

| Command | When | Result |
|---|---|---|
| `node scripts/sdlc/sdlc.cjs init --id FEAT-001 --title "…" --story <file>` | once per feature | creates `docs/sdlc/FEAT-001/` and every status file |
| `… start <stage>` | stage begins | status **In Progress**, document created from the [template](./templates/) |
| `… submit <stage> --summary "…"` | document finished | status **Awaiting Approval** (refused if sections are missing or `{{placeholders}}` remain) |
| `… approve <stage>` | after the human typed `APPROVE <stage>` | status **Approved**, document status **Approved** |
| `… reject <stage>` | after the human typed `REJECT <stage>: reason` | old version saved to `history/`, iteration +1, status **Changes Requested** |
| `… revise <stage> --reason "…"` | an Approved document must change | old version saved, iteration +1, status **Changes Requested** |
| `… note <stage> --event "…"` | record something (e.g. a clarification round) | adds a timeline entry |
| `… status` | any time | prints the board |
| `… pr-body` | before `gh pr create` | writes `.git/PR_BODY.md` |

## 2. Writing a stage document
- `start` copies the template from [templates/](./templates/). Replace **every** `{{…}}` placeholder. Keep every `##` section heading.
- The YAML front matter at the top is **generated** (stage, status, iteration, dates, timeline). Never edit it. Edit only the body below it.
- Use stable ids across documents: `FR-`, `NFR-`, `AC-`, `DR-`, `DD-`, `T-`, `CR-`, `VD-`.
- Missing information is written as **"Not Found"**, never invented.

## 3. Status files (generated, read-only)
- `docs/sdlc/<FEATURE>/status.md`: the dashboard (progress bar, stage board, next action, full timeline).
- `docs/sdlc/<FEATURE>/<NN-stage>/status.md`: one stage's status and timeline.
- `docs/sdlc/<FEATURE>/sdlc-state.json`: the data behind both.

## 4. Asking the human for approval
End the stage with this shape, then **end your turn**:

```markdown
### ⏳ Stage 2/8: Architecture is ready for your review
**Document:** [architecture.md](docs/sdlc/FEAT-001/02-architecture/architecture.md) · iteration 1 · Draft
**Status:** [status.md](docs/sdlc/FEAT-001/02-architecture/status.md)

- Key decision …
- Risk …
- Open question …

Reply **`APPROVE architecture`** to accept, or **`REJECT architecture: <what must change>`** to send it back.
```

Reply format (the whole message, any letter case):
```text
APPROVE <stage>[, <stage>] [: optional notes]
REJECT <stage>: <reason, at least 5 characters>
```

**Why the AI can't approve its own work:** the prompt hook writes `.sdlc/approval.json` only when the *human* types APPROVE/REJECT for a stage that is Awaiting Approval. `sdlc.cjs approve/reject` uses that file once and then deletes it. Without it, the command fails with exit code **3**. The security hook stops the AI from creating the file itself.
