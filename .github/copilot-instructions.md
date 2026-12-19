# Repository instructions: Agentic SDLC pipeline

This repository delivers features through an **8-stage, human-gated SDLC pipeline**, driven by GitHub Copilot custom agents, skills, instructions and hooks.

## How work flows
1. The `sdlc-orchestrator` agent (start it with `/sdlc-start`) runs the stages in order: requirements → architecture → design-review → impl-plan → implementation → code-review → verification → pull-request.
2. Each stage is delegated to a specialist subagent that writes one artifact under `docs/sdlc/<FEATURE>/<NN-stage>/`.
3. After every stage, the orchestrator prints the stage status and **stops** until the human replies `APPROVE <stage>` or `REJECT <stage>: <reason>`.
4. All state (status, iteration, timeline) changes through `node scripts/sdlc/sdlc.cjs`, which rewrites the artifact front matter, the per-stage `status.md` and the feature dashboard `docs/sdlc/<FEATURE>/status.md`.

## Non-negotiable rules
- Never approve, reject or mark anything Approved on the human's behalf.
- Never hand-edit `status.md`, `sdlc-state.json`, `history/` snapshots or artifact front matter.
- No production code (`src/**`, `tests/**` …) before requirements, architecture, design-review and impl-plan are all Approved.
- No secrets in prompts, code, artifacts or logs. No destructive or irreversible commands.
- If a hook denies something, report the reason. Don't work around it.

## Conventions
- Stable ids across artifacts: `FR-`, `NFR-`, `AC-`, `DR-`, `DD-`, `T-`, `CR-`, `VD-`.
- Branch per feature: `feature/<feature-id>`. Commit messages: `docs(sdlc): …` for artifacts, conventional commits for code.
- Missing data in generated output is shown as **"Not Found"**, never left blank or invented.
