---
name: Verification report artifact structure
description: Structure and quality rules for docs/sdlc/<FEATURE>/07-verification/verification-report.md produced by the qa-verifier agent.
applyTo: 'docs/sdlc/**/07-verification/verification-report.md'
---
# verification-report.md: structure

Required sections: Scope, Test Environment, **Unit Test Results**, **Integration Test Results**, Coverage, **Output Document Quality Check**, **Acceptance Criteria Verification**, Defects, **Verdict**.

- Test results are **verbatim** output summaries from commands actually run, in `text` code blocks.
- Output Document Quality Check uses the checklist table from the verification-suite skill.
- Acceptance Criteria Verification has one row per AC id from requirements.md, naming the test or manual step and Pass or Fail.
- Verdict is **Ready for PR** only if every Must AC passes and no Blocker or Major defect is open.
