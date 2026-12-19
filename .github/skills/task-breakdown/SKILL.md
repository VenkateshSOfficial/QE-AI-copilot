---
name: task-breakdown
description: Break an approved architecture into a prioritised, dependency-ordered task list — task sizing, traceability to requirement/AC ids, dependency graph, topological execution order, blocked-task detection, test strategy and definition of done. Use when writing impl-plan.md.
argument-hint: "[path to impl-plan.md]"
user-invocable: true
disable-model-invocation: false
metadata:
  version: "1.0.0"
  stage: "impl-plan"
---
# Task breakdown

## Rules
- A task is ≤ ½ day, touches one component, and has a verifiable outcome. Name it verb-first: "Implement GitHub collector pagination".
- Every task traces to at least one `FR`, `NFR` or `AC` id. Every Must requirement has at least one task.
- Put tests in the same task as the code (or in an explicit test task that depends on it).
- Priority: **P1** is on the critical path or a Must requirement, **P2** is a Should, **P3** is a Could.
- `Depends On` lists task ids separated by commas, or `—`.
- **Blocked tasks**: tasks that can't start until another task finishes, or that wait on an external input or a human decision. Give the unblock condition.

## Check the plan before submitting
- Every id in **Depends On** exists in the table.
- There are no cycles (A needs B, B needs A).
- **Execution Order** lists a task only after all the tasks it depends on.
- The **critical path** is the longest chain of dependent tasks. Name it in the plan.
- Every task has at least one Req/AC id.

## Example of good output
Based on the sample story US-001 (documentation sync). Use it as a model for style and level of detail, not as content to copy.

```markdown
| Task ID | Task | Component | Depends On | Priority | Estimate | Req / AC IDs | Status |
|---|---|---|---|---|---|---|---|
| T-01 | Scaffold project, test runner and lint | — | — | P1 | S | — | Planned |
| T-02 | Implement ConfigLoader with validation + tests | ConfigLoader | T-01 | P1 | S | FR-001, AC-001 | Planned |
| T-03 | Implement Redactor + tests | Redactor | T-01 | P1 | S | NFR-001, AC-009 | Planned |
| T-04 | Implement GitHubCollector incl. 404/5xx/429 paths + tests | GitHubCollector | T-02, T-03 | P1 | M | FR-002, FR-004, FR-007, AC-004, AC-007 | Planned |
| T-05 | Implement Renderer ("Not Found" cells) + tests | Renderer | T-01 | P1 | S | FR-004, AC-004 | Planned |
| T-06 | Implement Writer + CLI wiring + integration test | Writer | T-04, T-05 | P1 | M | FR-006, AC-006 | Planned |

Execution Order: T-01 → T-02 → T-03 → T-05 → T-04 → T-06
Critical path: T-01 → T-02 → T-04 → T-06

| Task ID | Blocked by | Reason | Unblock condition |
|---|---|---|---|
| T-06 | OQ-2 | Overwrite vs update-only behaviour not decided | Human answers OQ-2 |
```

**Why it is good:** small tasks, each with one component and its tests, every task traced to ids, the order respects every dependency, and the blocked task says exactly what unblocks it.
