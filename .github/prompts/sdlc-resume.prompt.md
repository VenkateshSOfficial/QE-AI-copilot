---
name: sdlc-resume
description: Resume the active Agentic SDLC run from its recorded state.
agent: sdlc-orchestrator
---
Resume the SDLC pipeline.

Run `node scripts/sdlc/sdlc.cjs status`, print the board, and continue from the **Next action**. If a stage is Awaiting Approval, summarise it again and ask for my decision. Don't redo approved stages.
