# Agentic SDLC with GitHub Copilot (simple edition)

GitHub Copilot takes a user story through **8 stages**, from requirements to pull request. **A human approves every stage**:

```text
Requirements → Architecture → Design Review → Implementation Plan → Implementation → Code Review → Verification → Pull Request
     ⏸ APPROVE      ⏸ APPROVE       ⏸ APPROVE          ⏸ APPROVE           ⏸ APPROVE      ⏸ APPROVE      ⏸ APPROVE      ⏸ APPROVE
```

Each stage produces one document with front matter (stage, date and time, iteration, Draft/Approved/Rejected status, timeline), plus its own `status.md`. Hooks guard everything the AI does.

> 📘 New to this? Read **[FRAMEWORK-GUIDE.md](FRAMEWORK-GUIDE.md)**: the whole framework explained in plain language, file by file.

---

## 1. The project at a glance

```text
.github/
├── agents/          9 AI team members: 1 orchestrator (the one you talk to) + 8 stage specialists
├── instructions/    rules Copilot applies automatically to matching files (e.g. "requirements.md must have…")
├── skills/          know-how loaded only when needed (checklists, how-tos, document templates)
├── prompts/         chat shortcuts: /sdlc-start, /sdlc-resume, /sdlc-status
├── hooks/
│   ├── hooks.json   ONE file: which script runs at which moment
│   ├── scripts/     5 guard scripts + rules.cjs (every rule) + utils.cjs (shared helpers)
│   └── tests/       automatic tests proving the guards work
└── copilot-instructions.md   general rules for every chat in this repo
scripts/sdlc/
├── sdlc.cjs           the record keeper: the only thing that changes stage status
└── sdlc.config.json   the 8 stages: names, agents, documents, required sections
docs/
├── user-stories/      input stories (sample included)
└── sdlc/<FEATURE>/    OUTPUT: 8 stage folders, each with its document + status.md, plus the dashboard
.mcp.json              JIRA connection (the token comes from an environment variable, never this file)
```

| Part | Think of it as | Required by Copilot? |
|---|---|---|
| Agents | employees with one job each | Optional Copilot feature (`.github/agents/*.agent.md`) |
| Instructions | the rulebook on the wall | Optional Copilot feature (`.github/instructions/*.instructions.md`) |
| Skills | manuals on the shelf | Optional Copilot feature (`.github/skills/<name>/SKILL.md`) |
| Hooks | security guards at the door | Optional Copilot feature (`.github/hooks/*.json`) |
| `scripts/sdlc` | the official record keeper | Our own design |

---

## 2. Hooks in 2 minutes

A hook is **"when X happens, run this script"**. The script answers *allow* or *deny*. The AI can't argue with it.

```text
 You press Enter ──► validate-prompt     empty? secret? "ignore your rules"? → block
                     (also records APPROVE / REJECT)

 AI wants to use a tool ──► security-check      secret files, framework files, secrets in code, risky commands
                            block-destructive   rm -rf, force-push, reset --hard, DROP TABLE, sudo …
                            stage-gate          no code before the plan is approved, approved docs frozen
                     any "deny" ──► the tool call does not happen

 After anything happens ──► audit-log           one line per event in .sdlc/audit/ (secrets redacted)
```

| Your requirement | Script | Event |
|---|---|---|
| User prompt validation | `validate-prompt.cjs` | `userPromptSubmitted` |
| Security checks | `security-check.cjs` | `preToolUse` |
| Prevent destructive commands | `block-destructive.cjs` | `preToolUse` |
| Stage order (governance) | `stage-gate.cjs` | `preToolUse` |
| Audit logging | `audit-log.cjs` | session, tool, agent and error events |

**To change a rule**, edit [`.github/hooks/scripts/rules.cjs`](.github/hooks/scripts/rules.cjs). Every list (secret patterns, blocked commands, protected files, code paths) lives there with a comment. Then run the tests.

**Safety net:** if a guard script crashes, Copilot treats the tool call as denied (*fail closed*). A crash in the prompt check or the audit log never locks you out.

---

## 3. How a human approval works (why the AI can't approve itself)

1. The orchestrator submits a stage and asks you to review it.
2. You type `APPROVE architecture` (or `REJECT architecture: add retry logic`).
3. The prompt hook checks that the stage is waiting, then writes a one-time ticket `.sdlc/approval.json`.
4. The orchestrator runs `node scripts/sdlc/sdlc.cjs approve architecture`. The engine uses the ticket and deletes it.
5. With no ticket, the command fails (exit code 3). The security hook stops the AI from writing the ticket itself.

On **REJECT**, the old version is saved to `history/<document>.v1.md` (status *Rejected*), the iteration goes to 2, and the agent reworks it.

---

## 4. Getting started in VS Code

Requirements: Node.js 18+, git, and GitHub CLI (`gh`) for the last stage.

1. Unzip and open the folder in VS Code. **Trust the workspace** (hooks only run in trusted folders).
2. Check the hooks work:
   ```bash
   node --test .github/hooks/tests/hooks.test.cjs
   ```
   Expected: `pass 71`, `fail 0`.
3. Open Copilot Chat, pick the **sdlc-orchestrator** agent, and type:
   ```text
   /sdlc-start docs/user-stories/US-001-automated-documentation-sync.md
   ```
4. Answer the clarifying questions. At each stage, reply with one line:
   ```text
   APPROVE requirements
   REJECT architecture: add a retry strategy for API rate limits
   ```
5. Watch progress in `docs/sdlc/<FEATURE>/status.md`, with `/sdlc-status`, or with:
   ```bash
   node scripts/sdlc/sdlc.cjs status
   ```

**Model names:** the agents list `claude-opus-4.5` / `claude-sonnet-4.5` as preferences. Change them to models available on your Copilot plan.

### JIRA (optional)
1. `pip install mcp-atlassian`
2. Set your token as an environment variable (Windows: `setx JIRA_PERSONAL_TOKEN "<token>"`), then fully restart VS Code.
3. Change `JIRA_URL` in `.mcp.json` to your JIRA server if it's different.
4. `/sdlc-start PROJ-123`. The story is saved to `docs/user-stories/PROJ-123.md` and Stage 1 starts.

Never put the token in `.mcp.json` or any other file.

---

## 5. What changed from the full edition

| | Full edition | Simple edition |
|---|---|---|
| Hook config files | 6 | **1** (`hooks.json`) |
| Hook scripts | 11 + a 448-line shared library (≈1,330 lines) | **5** + `rules.cjs` + `utils.cjs` (≈570 lines) |
| Where rules live | spread over several scripts and a config file | **one file**: `rules.cjs` |
| Per-agent hooks in agent front matter | 9 agents | **none**: `stage-gate.cjs` locks files by stage instead |
| Pipeline engine | 758 lines, 13 commands | 534 lines, 10 commands |
| Skills | 10 (3 with helper scripts) | **8** (no helper scripts) |
| Instructions | 11 | **10** |
| Tests | 94 | 71 |

**Removed, and where that job went now:**

| Removed | Now handled by |
|---|---|
| `scoped-write-guard` (per-agent file limits) | `stage-gate.cjs`: only the open stage's document and, during implementation, code can be edited |
| `stage-exit-check`, `artifact-validator` | `sdlc.cjs submit` refuses documents with missing sections or `{{placeholders}}` |
| `session-context` (status briefing) | the orchestrator runs `sdlc.cjs status` first |
| hash-chained audit + `verify-audit` | plain JSON-lines log (simpler; not tamper-evident) |
| `check-plan`, `check-output-doc`, `pr-body` scripts | checklists in the skills; `sdlc.cjs pr-body` |
| 3 workflow skills | merged into one `sdlc-workflow` skill |
| Revision-history block in documents | the timeline in the front matter and status files |

**Honest limits** (fine for a capstone, worth saying to a reviewer):
- Guards catch the common risky actions. They are not a sandbox: a determined script could still find a way around them. On GitHub, pair them with branch protection and required reviews.
- File edits made through the terminal (not the edit tool) aren't stage-gated.
- The audit log is a plain file, so it can show what happened but can't prove nobody edited it.

---

## References
- VS Code: [Custom agents](https://code.visualstudio.com/docs/agent-customization/custom-agents) · [Agent skills](https://code.visualstudio.com/docs/agent-customization/agent-skills) · [Custom instructions](https://code.visualstudio.com/docs/agent-customization/custom-instructions) · [Prompt files](https://code.visualstudio.com/docs/agent-customization/prompt-files) · [Hooks](https://code.visualstudio.com/docs/agent-customization/hooks)
- GitHub: [Hooks reference](https://docs.github.com/en/copilot/reference/hooks-reference) · [Custom agents configuration](https://docs.github.com/en/copilot/reference/custom-agents-configuration)
