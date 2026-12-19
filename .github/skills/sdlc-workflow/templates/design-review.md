# Design Review

> Stage 3 · Produced by `design-reviewer` (senior reviewer persona) · Input: architecture.md + requirements.md

## 1. Review Scope
{{Artifacts and iterations reviewed (e.g. architecture.md iteration 1), review lenses applied.}}

## 2. Review Summary
**Verdict:** {{Approve as-is | Approve with changes | Rework required}}
{{Three-sentence summary of the overall design quality.}}

## 3. Findings
| ID | Severity | Area | Finding | Evidence (section / Req ID) | Recommendation | Resolution |
|---|---|---|---|---|---|---|
| DR-001 | {{Critical/High/Medium/Low}} | {{Security / Scalability / Reliability / Maintainability / Testability / Requirements gap}} | {{finding}} | {{architecture §5, NFR-002}} | {{recommendation}} | {{Accepted / Deferred / Rejected — reason}} |

## 4. Risks & Gaps
- {{risk or requirement not covered by the architecture}}

## 5. Agreed Design Decisions
| ID | Decision | Rationale | Related findings |
|---|---|---|---|
| DD-001 | {{decision}} | {{why}} | {{DR-001}} |

## 6. Architecture Changes Required
| Finding | Change to architecture.md | Section | Status |
|---|---|---|---|
| {{DR-001 or "None"}} | {{change}} | {{§}} | {{Applied in iteration N / Not required}} |

## 7. Sign-off Checklist
- [ ] Every Must requirement maps to at least one component
- [ ] Security, error handling and test strategy are addressed
- [ ] All Critical/High findings are resolved or explicitly accepted by the human
