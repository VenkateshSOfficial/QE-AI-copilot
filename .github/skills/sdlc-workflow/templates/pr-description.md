# Pull Request Description

> Stage 8 · Produced by `release-manager` · This body is used verbatim for the PR.

## Summary
{{2-3 sentence overview of what was built and why.}}

## Changes Made
- `{{path}}` — {{added/modified}}: {{reason}}

## Test Evidence
```text
{{paste the test run output or link to CI results}}
```

## Known Limitations
- {{anything marked 'Not Found' or out of scope}}

## Reviewer Checklist
- [ ] Requirements in requirements.md are met (see verification-report.md §7)
- [ ] Architecture and design-review decisions are respected
- [ ] Tests cover happy path and 'Not Found' / missing-field edge cases
- [ ] No secrets in code, logs or generated output
- [ ] Error handling for API failures, missing files and empty repos
- [ ] CHANGELOG entry is accurate

## Changelog Entry
```markdown
## [{{version or Unreleased}}] - {{YYYY-MM-DD}}
### Added
- {{entry}}
```

## Linked Artifacts
- requirements.md · architecture.md · design-review.md · impl-plan.md · implementation-log.md · code-review.md · verification-report.md
