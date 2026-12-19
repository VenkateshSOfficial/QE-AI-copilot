---
name: Implementation coding standards & implementation log
description: Coding and testing standards for source and test files written during the implementation stage, and the structure of docs/sdlc/<FEATURE>/05-implementation/implementation-log.md.
applyTo: 'src/**, lib/**, app/**, tests/**, test/**, docs/sdlc/**/05-implementation/implementation-log.md'
---
# Implementation standards

Code:
- Implement only what the approved impl-plan.md describes. Name the task id (`T-NN`) in the commit or log entry.
- Use small, single-purpose functions with self-explanatory names. Don't duplicate logic: extract a shared helper.
- Handle every external failure explicitly: API errors (4xx, 5xx, timeouts, rate limits), missing files, empty inputs. When data is missing, show **"Not Found"**; never output blanks or invented values.
- Validate all user and CLI input at the boundary.
- Secrets come from environment or config only. Never log or print them, or write them to output. Redact them in error messages.

Tests:
- Every AC id has at least one test. Each test covers the happy path **and** the edge cases: Not Found, missing field, empty input, API failure.
- Tests are deterministic: mock network and clock, use no real credentials, and use obviously fake fixture values.

implementation-log.md requires **Task Progress**, **Files Changed** and **Tests Added**, plus Summary, Design Deviations, Commands Run and Open Issues. Record every deviation from the design for human approval.
