# Code Review

> Stage 6 · Produced by `code-reviewer` (peer reviewer persona) · Input: implementation diff + requirements.md

## 1. Review Scope
{{Files / commits reviewed, iteration of implementation-log.md, tools used.}}

## 2. Checklist Results
| Review Area | Review Question | Result (Pass / Partial / Fail) | Evidence (file:line) |
|---|---|---|---|
| Correctness | Does each component behave as specified in requirements.md? | {{result}} | {{evidence}} |
| Security | Are secrets excluded from output? Is user input validated? | {{result}} | {{evidence}} |
| Error Handling | Are all API failures, missing files, and empty repos handled gracefully? | {{result}} | {{evidence}} |
| Test Coverage | Do tests cover the happy path AND the 'Not Found' / missing-field edge cases? | {{result}} | {{evidence}} |
| Code Clarity | Are function names self-explanatory? Is logic easy to follow without comments? | {{result}} | {{evidence}} |
| DRY Principle | Is there duplicated logic that can be refactored into a shared function? | {{result}} | {{evidence}} |
| Dependency Safety | Are any known-vulnerable package versions used? | {{result}} | {{evidence}} |

## 3. Findings
| ID | Severity | Area | File:Line | Issue | Suggested fix |
|---|---|---|---|---|---|
| CR-001 | {{Blocker/Major/Minor/Nit}} | {{area}} | {{file:line}} | {{issue}} | {{fix}} |

## 4. Refactoring Suggestions
- {{"None" or suggestion}}

## 5. Verdict
**{{Approve | Approve with nits | Request changes}}** — {{one-line justification}}
