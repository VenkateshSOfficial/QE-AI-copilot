---
name: Design review artifact structure
description: Structure and quality rules for docs/sdlc/<FEATURE>/03-design-review/design-review.md produced by the design-reviewer agent.
applyTo: 'docs/sdlc/**/03-design-review/design-review.md'
---
# design-review.md: structure

Required sections: **Review Scope** (name the architecture.md iteration reviewed), Review Summary (with verdict), **Findings**, Risks & Gaps, **Agreed Design Decisions**, **Architecture Changes Required**, Sign-off Checklist.

Quality rules:
- Findings table: `DR-NNN`, Severity (Critical/High/Medium/Low), Area, Finding, Evidence (architecture section or requirement id), Recommendation, Resolution.
- Apply every review lens in the design-review-checklist skill. If a lens finds nothing, say so explicitly.
- Every Critical or High finding resolved as Accepted must appear in **Architecture Changes Required**.
- **Agreed Design Decisions** (`DD-NNN`) capture what implementation must respect.
- The reviewer never edits architecture.md. Changes are applied in a new architecture iteration.
