---
name: sdlc-status
description: Show the current SDLC stage board, the status of one stage, and recent timeline events (read-only).
argument-hint: Optional stage id, e.g. architecture
agent: ask
---
Show the SDLC status ${input:stage:optional stage id}.

- Read `docs/sdlc/<active feature>/status.md` (and the stage's `status.md` if I named a stage). Present the stage board, the current stage, iterations, approvals and the next action.
- Then list the last 10 timeline events.
- Don't change any state.
