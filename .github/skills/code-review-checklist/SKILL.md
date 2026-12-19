---
name: code-review-checklist
description: Structured peer code review across 7 areas — Correctness, Security, Error Handling, Test Coverage, Code Clarity, DRY Principle, Dependency Safety — with evidence-gathering commands, dependency audit commands per ecosystem, severity rubric and verdict rules. Use when producing code-review.md or reviewing any diff before a PR.
argument-hint: "[base branch, default main]"
user-invocable: true
disable-model-invocation: false
metadata:
  version: "1.0.0"
  stage: "code-review"
---
# Code review checklist

## Scope
```bash
git diff --stat main...HEAD
git diff main...HEAD
```

## The 7 areas (each needs Pass, Partial or Fail, plus evidence)
| Area | Review question | How to get evidence |
|---|---|---|
| Correctness | Does each component behave as specified in requirements.md? | Map each FR/AC to the code path and its test. Run the tests. |
| Security | Are secrets excluded from output? Is user input validated? | grep for tokens, env reads, logging of headers. Find the validation points. |
| Error Handling | Are API failures, missing files and empty repos handled gracefully? | Find the try/catch or error branches. Check the messages and exit codes. Check tests for failure paths. |
| Test Coverage | Do tests cover the happy path AND the 'Not Found' / missing-field edge cases? | List the test names per AC. Run coverage if it's configured. |
| Code Clarity | Are function names self-explanatory? Is the logic easy to follow without comments? | Look for long functions, deep nesting, vague names. |
| DRY Principle | Is there duplicated logic that could move into a shared function? | Search for repeated blocks and literals. |
| Dependency Safety | Are any known-vulnerable package versions used? | Run the ecosystem audit (below). Check the pinned versions. |

## Dependency audit commands
| Ecosystem | Command |
|---|---|
| Node.js | `npm audit --omit=dev` (or `pnpm audit`, `yarn npm audit`) |
| Python | `pip-audit` or `pip-audit -r requirements.txt` |
| .NET | `dotnet list package --vulnerable` |
| Java (Maven) | `mvn -q org.owasp:dependency-check-maven:check` |
| Go | `govulncheck ./...` |
If the tool isn't installed or has no network, write *Not run — reason* and list the versions you checked by hand.

## Severity and verdict
- **Blocker**: wrong behaviour against a Must requirement, a security exposure, or data loss.
- **Major**: a missing error handling or test for an AC, or a vulnerable dependency.
- **Minor**: clarity, DRY or naming issues.
- **Nit**: style.

Verdict: **Request changes** if any Blocker or Major remains, otherwise **Approve** or **Approve with nits**.

## Example of good output
Based on the sample story US-001 (documentation sync). Use it as a model for style and level of detail, not as content to copy.

```markdown
| Review Area | Review Question | Result | Evidence (file:line) |
|---|---|---|---|
| Correctness | Does each component behave as specified? | Pass | FR-001..FR-007 mapped to tests in tests/collector.test.ts, tests/renderer.test.ts; 42/42 pass |
| Security | Secrets excluded? Input validated? | Partial | src/logger.ts:18 logs `err.config.headers` (CR-001) |
| Error Handling | API failures, missing files, empty repos? | Pass | src/collector.ts:44-71 handles 404/5xx/429; tests "returns NotFound on 503" |
| Test Coverage | Happy path AND "Not Found" cases? | Pass | AC-004, AC-007 covered; line coverage 91% |
| Code Clarity | Names clear, logic easy to follow? | Pass | functions ≤ 30 lines; no nesting > 2 |
| DRY Principle | Duplicated logic? | Partial | "Not Found" literal repeated in 4 files (CR-002) |
| Dependency Safety | Vulnerable versions? | Pass | `npm audit --omit=dev`: found 0 vulnerabilities |

| ID | Severity | Area | File:Line | Issue | Suggested fix |
|---|---|---|---|---|---|
| CR-001 | Major | Security | src/logger.ts:18 | Error log can include the Authorization header | Pass the message through Redactor; never log headers |
| CR-002 | Minor | DRY | src/renderer.ts:12 (+3) | "Not Found" literal duplicated | Export a NOT_FOUND constant |

Verdict: Request changes (1 Major: CR-001).
```

**Weak vs strong evidence**
| Weak | Strong |
|---|---|
| "Security: Pass" | "Partial: src/logger.ts:18 logs headers (CR-001)" |
| "Tests look good." | named tests per AC, pass counts and coverage numbers |
