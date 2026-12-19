---
name: Implementation plan artifact structure
description: Structure and quality rules for docs/sdlc/<FEATURE>/04-impl-plan/impl-plan.md produced by the implementation-planner agent.
applyTo: 'docs/sdlc/**/04-impl-plan/impl-plan.md'
---
# impl-plan.md: structure

Required sections: Overview, **Work Breakdown**, **Dependency Graph**, **Execution Order**, **Blocked Tasks**, Test Strategy, **Definition of Done**, Risks.

Quality rules:
- Work Breakdown columns: `Task ID | Task | Component | Depends On | Priority | Estimate | Req / AC IDs | Status`. Ids are `T-NN`. Depends On is a comma-separated list or `—`.
- Every task traces to FR, NFR or AC ids. Every Must requirement has at least one task.
- The Mermaid dependency graph has the same edges as the table.
- Execution Order is a valid topological order. No task appears before a task it depends on, and there are no cycles.
- Blocked Tasks lists each task that can't start until another finishes, with the unblock condition (`None` if there are none).
