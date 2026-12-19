---
name: Code review artifact structure
description: Structure and quality rules for docs/sdlc/<FEATURE>/06-code-review/code-review.md produced by the code-reviewer agent.
applyTo: 'docs/sdlc/**/06-code-review/code-review.md'
---
# code-review.md: structure

Required sections: Review Scope, **Checklist Results**, **Findings**, Refactoring Suggestions, **Verdict**.

- **Checklist Results** has exactly these 7 rows, with their review questions: Correctness, Security, Error Handling, Test Coverage, Code Clarity, DRY Principle, Dependency Safety. Each has Pass, Partial or Fail, with evidence (`file:line`, test name or command output).
- Findings: `CR-NNN`, Severity (Blocker/Major/Minor/Nit), Area, File:Line, Issue, Suggested fix.
- Dependency Safety records the audit command and its result, or *Not run — reason*.
- Verdict is **Request changes** if any Blocker or Major finding remains, otherwise **Approve** or **Approve with nits**.
