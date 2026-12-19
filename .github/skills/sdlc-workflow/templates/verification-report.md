# Verification Report

> Stage 7 · Produced by `qa-verifier` · Verifies the code AND the output document

## 1. Scope
{{What was verified, commit/iteration, environment.}}

## 2. Test Environment
| Item | Value |
|---|---|
| Runtime | {{e.g. Node 22 / Python 3.12}} |
| Command | {{test command}} |

## 3. Unit Test Results
```text
{{verbatim summary of the unit test run: passed / failed / skipped}}
```

## 4. Integration Test Results
```text
{{verbatim summary of the integration test run}}
```

## 5. Coverage
| Metric | Value | Target |
|---|---|---|
| Lines | {{%}} | {{%}} |

## 6. Output Document Quality Check
| Check | Result | Notes |
|---|---|---|
| All required sections present | {{Pass/Fail}} | {{notes}} |
| Missing data rendered as "Not Found" (never blank / invented) | {{Pass/Fail}} | {{notes}} |
| No secrets / tokens in output | {{Pass/Fail}} | {{notes}} |
| Markdown renders cleanly (headings, tables, links) | {{Pass/Fail}} | {{notes}} |

## 7. Acceptance Criteria Verification
| AC ID | Verified by (test / manual step) | Result |
|---|---|---|
| AC-001 | {{test name}} | {{Pass/Fail}} |

## 8. Defects
| ID | Severity | Description | Status |
|---|---|---|---|
| {{"None" or VD-001}} | {{sev}} | {{desc}} | {{Open/Fixed}} |

## 9. Verdict
**{{Ready for PR | Not ready}}** — {{justification}}
