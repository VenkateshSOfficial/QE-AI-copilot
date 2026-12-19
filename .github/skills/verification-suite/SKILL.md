---
name: verification-suite
description: Generate and run a comprehensive verification suite — unit and integration tests mapped to acceptance criteria, edge cases (Not Found, missing fields, empty inputs, API failures), verbatim test evidence, and a content-quality check of the generated output document. Use when producing verification-report.md.
argument-hint: "[output document path]"
user-invocable: true
disable-model-invocation: false
metadata:
  version: "1.0.0"
  stage: "verification"
---
# Verification suite

## 1. Map acceptance criteria to tests
Make a table: one row per `AC-NNN`, with the existing test name and any gap. Every gap gets a new test under `tests/`.

## 2. Mandatory edge cases
- External API returns 404, 401/403, 429, 5xx, or times out.
- Required field missing or null → output shows **"Not Found"**, never blank or invented.
- Empty input (empty repository, no items) → valid output with a clear message.
- Missing local file or config → a clear error and a non-zero exit code.
- Secrets present in the environment → never appear in the output or logs.

## 3. Run and capture
Run unit tests, then integration tests, with the project's commands. Paste the summary lines **verbatim** into the report (totals, failures, duration). If a suite can't run, record why. Never write "all tests pass" without output to show it.

## 4. Output document quality check
Open the generated document and fill this table in **Output Document Quality Check**:

| Check | Result | Evidence |
|---|---|---|
| All required headings present | Pass/Fail | list missing ones |
| No empty sections | Pass/Fail | |
| Missing data shown as "Not Found" (count them) | Pass/Fail | n markers |
| No leftover `{{placeholders}}` | Pass/Fail | |
| No secrets or tokens | Pass/Fail | |
| Relative links resolve | Pass/Fail | broken links |

## 5. Verdict
**Ready for PR** only when every Must AC passes and no Blocker or Major defect is open.

## Example of good output
Based on the sample story US-001 (documentation sync). Use it as a model for style and level of detail, not as content to copy.

````markdown
## 3. Unit Test Results
```text
$ npm test
 ✓ tests/config.test.ts (6)
 ✓ tests/collector.test.ts (14)
 ✓ tests/renderer.test.ts (9)
 ✓ tests/redactor.test.ts (5)
 Test Files  4 passed (4)
      Tests  34 passed (34)
   Duration  1.82s
```

## 6. Output Document Quality Check
| Check | Result | Notes |
|---|---|---|
| All required sections present | Pass | Overview, Repositories, Last Updated |
| Missing data rendered as "Not Found" | Pass | 3 markers (repo-c licence, repo-d release, repo-x deleted) |
| No secrets / tokens in output | Pass | scan for `ghp_`, `github_pat_`, `Bearer`: 0 hits |
| Markdown renders cleanly | Pass | table has 7 columns on every row |

## 7. Acceptance Criteria Verification
| AC ID | Verified by (test / manual step) | Result |
|---|---|---|
| AC-004 | renderer.test.ts › "shows Not Found when licence missing" | Pass |
| AC-007 | collector.test.ts › "continues after 404 for deleted repo" | Pass |

## 9. Verdict
Ready for PR: all 9 Must ACs pass; no Blocker or Major defects open.
````

**Never write:** "All tests pass ✅" without the pasted command output. A result you did not run is not evidence.
