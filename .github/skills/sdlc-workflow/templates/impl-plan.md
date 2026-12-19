# Implementation Plan

> Stage 4 · Produced by `implementation-planner` · Input: approved architecture.md + design-review.md

## 1. Overview
{{Delivery approach, increments, and what "done" means for this feature.}}

## 2. Work Breakdown
| Task ID | Task | Component | Depends On | Priority | Estimate | Req / AC IDs | Status |
|---|---|---|---|---|---|---|---|
| T-01 | {{task}} | {{component}} | — | P1 | {{S/M/L}} | {{FR-001, AC-001}} | Planned |

## 3. Dependency Graph
```mermaid
flowchart LR
  T01[T-01 {{task}}] --> T02[T-02 {{task}}]
```

## 4. Execution Order
1. {{T-01 — reason it goes first}}

## 5. Blocked Tasks
| Task ID | Blocked by | Reason | Unblock condition |
|---|---|---|---|
| {{T-03 or "None"}} | {{T-01}} | {{reason}} | {{condition}} |

## 6. Test Strategy
| Level | Scope | Tooling | Owner task |
|---|---|---|---|
| Unit | {{scope}} | {{framework}} | {{T-0x}} |
| Integration | {{scope}} | {{framework}} | {{T-0x}} |

## 7. Definition of Done
- [ ] All tasks complete and traced to Req/AC IDs
- [ ] Unit + integration tests pass; edge cases ("Not Found", missing fields, empty input) covered
- [ ] No secrets in code or output; inputs validated
- [ ] {{feature-specific criterion}}

## 8. Risks
- {{delivery risk and mitigation}}
