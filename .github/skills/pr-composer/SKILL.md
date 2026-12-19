---
name: pr-composer
description: Compose a pull request that completes the agentic SDLC cycle — required sections (Summary, Changes Made, Test Evidence, Known Limitations, Reviewer Checklist), Keep-a-Changelog entry, conventional PR title, and safe publishing with git push to a feature branch and gh pr create --body-file. Never merge. Use when producing pr-description.md or opening the PR.
user-invocable: true
disable-model-invocation: false
metadata:
  version: "1.0.0"
  stage: "pull-request"
---
# PR composer

## Required sections (the PR body)
| Section | Content rule |
|---|---|
| Summary | 2–3 sentences: what was built and why, naming the feature id |
| Changes Made | One bullet per file from `git diff --name-status <base>...HEAD`: `path` — Added/Modified — reason |
| Test Evidence | Verbatim test summary from verification-report.md, or the CI run URL |
| Known Limitations | Every "Not Found", deferred finding, Won't-have requirement, or open defect |
| Reviewer Checklist | `- [ ]` items the reviewer must tick: requirements met, tests, security, error handling, changelog |

## Title
`<type>(<scope>): <imperative summary> [FEAT-NNN]`, where type is one of feat, fix, docs, refactor, test or chore.

## Changelog (Keep a Changelog)
```markdown
## [Unreleased]
### Added
- Automated documentation sync for … (FEAT-001)
```

## Publishing (only after the human approves `pull-request`)
```bash
git push -u origin feature/<feature-id>
node scripts/sdlc/sdlc.cjs pr-body
gh pr create --base main --head feature/<feature-id> --title "<title>" --body-file .git/PR_BODY.md
```
`pr-body` writes `.git/PR_BODY.md` without the YAML front matter and the title, so the PR body has exactly the review sections. Hooks deny force-pushes, pushes to protected branches and `gh pr merge`.

## Example of good output
Based on the sample story US-001 (documentation sync). Use it as a model for style and level of detail, not as content to copy.

Title: `feat(docs-sync): generate PROJECTS.md from GitHub metadata [FEAT-001]`

```markdown
## Summary
Adds a CLI that reads repositories from `repos.yml`, fetches their metadata from the GitHub API and regenerates `PROJECTS.md` (FEAT-001). Missing fields show "Not Found" and the token never reaches the output or logs.

## Changes Made
- `src/config.ts`: Added. Loads and validates `repos.yml` (FR-001).
- `src/collector.ts`: Added. Fetches metadata; handles 404/5xx/429 (FR-002, FR-007).
- `src/redactor.ts`: Added. Strips tokens from output and logs (NFR-001).
- `tests/*.test.ts`: Added. 34 unit tests and 1 integration test.

## Test Evidence
Tests 34 passed (34), Duration 1.82s. Full output in verification-report.md §3.

## Known Limitations
- API base URL is fixed to github.com (DR-003, deferred).
- Contributors are limited to the top 5 (decision Q3).

## Reviewer Checklist
- [ ] Every Must requirement is met (see verification-report.md §7)
- [ ] No secrets in code, output or logs
- [ ] Error paths behave as described in architecture.md §10
- [ ] CHANGELOG.md updated
```
