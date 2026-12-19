---
name: design-review-checklist
description: Senior-reviewer checklist for architecture design reviews — review lenses (requirements coverage, security/STRIDE, reliability, scalability, maintainability, testability, operability, cost), severity rubric, finding format and how to derive agreed design decisions and required architecture changes. Use when producing design-review.md.
user-invocable: true
disable-model-invocation: false
metadata:
  version: "1.0.0"
  stage: "design-review"
---
# Design review checklist

## Lenses (apply all of them, and record "no issues" explicitly)
| Lens | Probe |
|---|---|
| Requirements coverage | Is every Must FR/NFR traced to a component? Are any components unjustified? |
| Security (STRIDE) | Spoofing (auth to external APIs), Tampering (inputs), Repudiation (logging), Information disclosure (**secrets in output/logs**), DoS (rate limits), Elevation (token scopes) |
| Reliability | API failures, timeouts, retries with backoff, partial results, idempotency |
| Data quality | Missing or empty data shown as "Not Found". No silent defaults. |
| Scalability & performance | Pagination, batching, concurrency limits against the NFR targets |
| Maintainability | Coupling, single responsibility, configuration over hard-coding, DRY |
| Testability | Seams for mocking external APIs, deterministic outputs, fixture strategy |
| Operability | Logging, exit codes, configuration, run documentation |
| Dependencies & cost | New dependencies justified, maintained, licence-compatible |

## Severity rubric
- **Critical**: violates a Must requirement or creates a security exposure. The design can't proceed.
- **High**: likely to cause defects or rework. Fix before planning.
- **Medium**: worth fixing now, or record an accepted risk.
- **Low**: an improvement or a nit.

## Outputs
- Findings: `DR-NNN` with severity, area, evidence (architecture section or requirement id), a recommendation, and a resolution of Accepted, Deferred (with reason) or Rejected (with reason).
- **Agreed Design Decisions** (`DD-NNN`): decisions kept or adopted, with rationale.
- **Architecture Changes Required**: every Critical or High finding that's Accepted must appear here, or be explicitly deferred by the human.
- Verdict: *Approve as-is* (no Critical or High), *Approve with changes*, or *Rework required*.

## Example of good output
Based on the sample story US-001 (documentation sync). Use it as a model for style and level of detail, not as content to copy.

```markdown
| ID | Severity | Area | Finding | Evidence (section / Req ID) | Recommendation | Resolution |
|---|---|---|---|---|---|---|
| DR-001 | High | Reliability | Only 404 and 429 are handled; a 5xx or network timeout would crash the run. | architecture §10, PO note 4 | Treat 5xx/timeout like 404: mark "Not Found", log, continue. | Accepted |
| DR-002 | Medium | Security | Logger writes raw error objects, which can include the Authorization header. | architecture §9, NFR-001 | Route all log output through Redactor. | Accepted |
| DR-003 | Low | Maintainability | API base URL is hard-coded. | architecture §8 | Move to config with a default. | Deferred: single-org use for now |

| ID | Decision | Rationale | Related findings |
|---|---|---|---|
| DD-001 | Keep built-in fetch, no octokit | two endpoints only; fewer dependencies | — |

| Finding | Change to architecture.md | Section | Status |
|---|---|---|---|
| DR-001 | Add 5xx/timeout row to the failure table | §10 | Open |
| DR-002 | Logger depends on Redactor | §5, §9 | Open |

Verdict: Approve with changes (1 High, 1 Medium accepted; architecture must be revised).
```

**Weak vs strong**
| Weak | Strong |
|---|---|
| "Error handling could be better." | DR-001: names the missing cases, the evidence, and the exact fix |
| "Looks fine." | every lens recorded, with "no issues" written explicitly where true |
