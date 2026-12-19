# Agentic SDLC with GitHub Copilot: The Complete Guide (Simple Edition)

This guide explains every folder and file in `agentic-sdlc-copilot-simple`: what each one is for, how the parts work together, and which parts GitHub Copilot actually requires.

---

## Contents
1. [The idea in one minute](#1-the-idea-in-one-minute)
2. [The company analogy](#2-the-company-analogy)
3. [Folder map: every file](#3-folder-map-every-file)
4. [Agents: who does the work](#4-agents-who-does-the-work)
5. [Instructions: the automatic rules](#5-instructions-the-automatic-rules)
6. [Skills: know-how loaded when needed](#6-skills-know-how-loaded-when-needed)
7. [Prompts and the general rulebook](#7-prompts-and-the-general-rulebook)
8. [Hooks: the security guards](#8-hooks-the-security-guards)
9. [The pipeline engine (sdlc.cjs)](#9-the-pipeline-engine-sdlccjs)
10. [Human approval: how it is enforced](#10-human-approval-how-it-is-enforced)
11. [What the framework produces](#11-what-the-framework-produces)
12. [A full run, start to finish](#12-a-full-run-start-to-finish)
13. [JIRA connection (MCP)](#13-jira-connection-mcp)
14. [Tests](#14-tests)
15. [Mandatory or optional?](#15-mandatory-or-optional)
16. [How to customise](#16-how-to-customise)
17. [Known limits](#17-known-limits)
18. [Reviewer questions and answers](#18-reviewer-questions-and-answers)
19. [Glossary](#19-glossary)

---

## 1. The idea in one minute

We give GitHub Copilot a **user story** (from a file, pasted text or JIRA). Copilot carries it through **8 stages**, like a real software team:

```text
 1 Requirements → 2 Architecture → 3 Design Review → 4 Implementation Plan
 → 5 Implementation → 6 Code Review → 7 Verification → 8 Pull Request
```

Three promises hold the framework together:

| Promise | How it is kept |
|---|---|
| **A human approves every stage** | The pipeline stops after each stage until you type `APPROVE <stage>` or `REJECT <stage>: <reason>` |
| **Every stage leaves a written record** | One document per stage. Its front matter holds the stage, date and time, iteration and status (Draft/Approved/Rejected), and every change goes into a timeline. Each stage also has its own `status.md`. |
| **The AI cannot break the rules** | Hooks (small programs) check every message and every action, and block anything unsafe |

---

## 2. The company analogy

Think of the framework as a **small software company**:

| Framework part | In the company | Answers |
|---|---|---|
| **Agents** | Employees, each with one job title | *Who* does the work? |
| **Instructions** | The rulebook on the wall: document standards | *What* must the result look like? |
| **Skills** | Training manuals on the shelf | *How* is the job done? |
| **Prompts** | Speed-dial buttons | *How* do I start quickly? |
| **Hooks** | Security guards and CCTV | *What is never allowed*? |
| **Pipeline engine** | The office manager who keeps the official records | *Where are we*, and *who approved what*? |
| **Tests** | The fire drill | *Do the guards really work*? |

**The key idea:** agents, instructions and skills are **text** that the AI reads. That is strong guidance, but an AI can still misread or ignore text. Hooks and the engine are **code**: they run every time and cannot be talked out of a rule.

> **Guidance = text. Enforcement = code.**

---

## 3. Folder map: every file

```text
agentic-sdlc-copilot-simple/
│
├── README.md                          quick start
├── FRAMEWORK-GUIDE.md                 this guide
├── .mcp.json                          JIRA connection (token comes from an environment variable)
├── .gitignore                         keeps runtime files and secrets out of git
│
├── .github/                           ← everything Copilot reads
│   ├── copilot-instructions.md        general rules for every chat in this repo
│   │
│   ├── agents/                        9 AI team members
│   │   ├── sdlc-orchestrator.agent.md     the project manager (you talk to this one)
│   │   ├── requirements-analyst.agent.md  stage 1
│   │   ├── solution-architect.agent.md    stage 2
│   │   ├── design-reviewer.agent.md       stage 3
│   │   ├── implementation-planner.agent.md stage 4
│   │   ├── developer.agent.md             stage 5
│   │   ├── code-reviewer.agent.md         stage 6
│   │   ├── qa-verifier.agent.md           stage 7
│   │   └── release-manager.agent.md       stage 8
│   │
│   ├── instructions/                  10 rulebooks, applied automatically by file path
│   │   ├── sdlc-artifacts.instructions.md      rules for everything under docs/sdlc
│   │   ├── sdlc-requirements.instructions.md   … one per stage document (8 files) …
│   │   ├── …
│   │   └── secure-coding.instructions.md       applies to all files
│   │
│   ├── skills/                        8 know-how packages
│   │   ├── sdlc-workflow/             how the pipeline works + the 8 document templates
│   │   │   ├── SKILL.md
│   │   │   └── templates/  requirements.md, architecture.md, design-review.md, impl-plan.md,
│   │   │                   implementation-log.md, code-review.md, verification-report.md, pr-description.md
│   │   ├── requirements-elicitation/  asking good questions, fetching from JIRA
│   │   ├── architecture-design/
│   │   ├── design-review-checklist/
│   │   ├── task-breakdown/
│   │   ├── code-review-checklist/     the 7-area review checklist
│   │   ├── verification-suite/
│   │   └── pr-composer/
│   │
│   ├── prompts/                       chat shortcuts
│   │   ├── sdlc-start.prompt.md       /sdlc-start
│   │   ├── sdlc-resume.prompt.md      /sdlc-resume
│   │   └── sdlc-status.prompt.md      /sdlc-status
│   │
│   └── hooks/                         the security guards
│       ├── hooks.json                 WHEN each guard runs (the only hook config file)
│       ├── scripts/
│       │   ├── validate-prompt.cjs    guard 1: checks your chat messages
│       │   ├── security-check.cjs     guard 2: secrets, protected files, risky commands
│       │   ├── block-destructive.cjs  guard 3: dangerous commands
│       │   ├── stage-gate.cjs         guard 4: stage order
│       │   ├── audit-log.cjs          guard 5: records everything
│       │   ├── rules.cjs              ALL rules in one editable file
│       │   └── utils.cjs              shared helpers
│       └── tests/
│           └── hooks.test.cjs         71 automatic tests for the guards
│
├── scripts/sdlc/                      ← the pipeline engine
│   ├── sdlc.cjs                       the only thing that changes stage status
│   └── sdlc.config.json               the 8 stages: names, agents, documents, required sections
│
└── docs/
    ├── user-stories/                  input: user stories (a sample is included)
    └── sdlc/<FEATURE>/                output: created when a run starts (see section 11)
```

---

## 4. Agents: who does the work

**Location:** `.github/agents/*.agent.md` (official Copilot location)

An agent is a **Copilot persona with one job**. When an agent is selected, Copilot takes on that role, with only the tools and instructions written in its file.

### The 9 agents

| Agent | Stage | Job | Tools it may use |
|---|---|---|---|
| **sdlc-orchestrator** | all | Project manager: runs the pipeline, hands work to the others, asks you for approval. **The only one you talk to.** | read, search, edit, terminal, call other agents, todo list, JIRA |
| requirements-analyst | 1 | Reads the story, asks clarifying questions, writes `requirements.md` | read, search, edit, JIRA (**no terminal**) |
| solution-architect | 2 | Designs the system, writes `architecture.md` | read, search, edit, web |
| design-reviewer | 3 | Critiques the design, writes `design-review.md` | read, search, edit |
| implementation-planner | 4 | Breaks the work into ordered tasks, writes `impl-plan.md` | read, search, edit |
| developer | 5 | Writes code and tests, keeps `implementation-log.md` | read, search, edit, terminal, todo |
| code-reviewer | 6 | Reviews code against 7 areas, writes `code-review.md` | read, search, edit, terminal |
| qa-verifier | 7 | Runs the tests, checks quality, writes `verification-report.md` | read, search, edit, terminal, todo |
| release-manager | 8 | Writes the PR description and changelog, opens the PR | read, search, edit, terminal |

### Inside an agent file

```yaml
---
name: code-reviewer                        # its id
description: Stage 6 subagent acting as …  # what it does (Copilot uses this to pick it)
tools: ['read', 'search', 'edit', 'execute']   # what it is allowed to use
model: ['claude-opus-4.5', 'claude-sonnet-4.5'] # preferred AI models
reasoning-effort: high                     # how hard it should think
user-invocable: false                      # hidden from the agent dropdown
disable-model-invocation: false            # other agents MAY call it
skills: ['code-review-checklist', 'sdlc-workflow']  # manuals it uses
---
# Code Reviewer (Stage 6)
…step-by-step procedure in plain English…
```

- Only the orchestrator has `user-invocable: true`, so it's the only agent in your dropdown. The 8 specialists are called by the orchestrator, never by you directly.
- The orchestrator has `disable-model-invocation: true`, so no other agent can start it.

### Why 9 agents instead of 1?
- **Focus:** a reviewer who only reviews does a better review.
- **Separation of duties:** the agent that writes the code never reviews it, and none of them can approve.
- **Least privilege:** each agent gets only the tools its job needs. For example, the requirements analyst has no terminal.

### The format every agent body follows
Copilot requires only the location, the `.agent.md` ending and valid front matter. The body is free text. We give all 9 agents the same sections so they're predictable:

```markdown
# <Agent name> (Stage N)
<Role: who you are, in one or two sentences>
Follow the [skill](…) and the [instructions](…).
## Inputs                         what the orchestrator hands over
## Procedure                      numbered steps
## Rules                          what must never happen
## Final message to the orchestrator   exactly what to return
```

### The CREATE prompt format, spread across the files
CREATE is a checklist for writing good prompts: **C**haracter, **R**equest, **E**xamples, **A**djustments, **T**ype of output, **E**xtras. An agent body *is* a prompt, so CREATE applies. In this framework, each letter lives in the file where it can be reused best:

| CREATE | Meaning | Where it lives |
|---|---|---|
| **C**haracter | who the AI is | **agent**: the role line ("You are the Code Reviewer…") |
| **R**equest | the task | **agent**: the *Procedure* steps |
| **E**xamples | samples of good output | **skill**: every stage skill ends with an *Example of good output* (with weak-vs-strong comparisons) |
| **A**djustments | constraints and dos and don'ts | **agent** *Rules* + **instruction** quality rules; the critical ones are **enforced by hooks** |
| **T**ype of output | format of the result | **instruction** (required sections) + **template** + the agent's *Final message* |
| **E**xtras | context and references | **agent** *Inputs* + links to skills, instructions and input documents |

This explains why agents, instructions and skills are separate files: **CREATE, broken into reusable pieces.** The output format belongs to the document (instruction). Examples and how-to are shared and loaded on demand (skill). Only the role and the task stay with the agent.

---

## 5. Instructions: the automatic rules

**Location:** `.github/instructions/*.instructions.md` (official Copilot location)

An instruction is a **standing rule that Copilot applies automatically** whenever it works on a matching file. Nobody has to call it. The match is set by `applyTo`:

```yaml
---
name: Requirements artifact structure
description: Structure and quality rules for requirements.md
applyTo: 'docs/sdlc/**/01-requirements/requirements.md'
---
Required sections: Overview, User Story, Clarifications Log, Functional Requirements …
Every requirement has an id like FR-001 and a MoSCoW priority …
```

### The 10 instruction files

| File | Applies to (`applyTo`) | Says |
|---|---|---|
| `sdlc-artifacts` | `docs/sdlc/**` | front matter is generated, history is kept, status files are read-only |
| `sdlc-requirements` | `…/01-requirements/requirements.md` | sections, FR/NFR/AC ids, clarifications log |
| `sdlc-architecture` | `…/02-architecture/architecture.md` | diagrams, components, traceability |
| `sdlc-design-review` | `…/03-design-review/design-review.md` | findings with severity, agreed decisions |
| `sdlc-impl-plan` | `…/04-impl-plan/impl-plan.md` | task table, dependencies, blocked tasks |
| `sdlc-implementation` | code folders + `implementation-log.md` | follow the plan, test everything, log deviations |
| `sdlc-code-review` | `…/06-code-review/code-review.md` | 7-area checklist, evidence, verdict |
| `sdlc-verification` | `…/07-verification/verification-report.md` | real test output, AC table, verdict |
| `sdlc-pull-request` | `…/08-pull-request/pr-description.md`, `CHANGELOG.md` | Summary, Changes, Test Evidence, Limitations, Checklist |
| `secure-coding` | `**` (every file) | no secrets, validate input, handle errors |

**Agent vs instruction:** the agent says *who I am and what I do*. The instruction says *what the document must look like*. The rules belong to the **document**, so they apply no matter who edits it, even a human.

---

## 6. Skills: know-how loaded when needed

**Location:** `.github/skills/<name>/SKILL.md` (official Copilot location; the folder name must equal `name:`)

A skill is a **know-how package**: step-by-step guidance and, optionally, extra files such as templates. Copilot loads a skill **only when the task needs it**.

### The 8 skills

| Skill | Used by | Contains |
|---|---|---|
| **sdlc-workflow** | all agents | the `sdlc.cjs` commands, document rules, the approval protocol, **the 8 document templates** |
| requirements-elicitation | requirements-analyst | ambiguity checklist, question style, **how to fetch a story from JIRA** |
| architecture-design | solution-architect | diagram guidance, technology comparison, ADRs |
| design-review-checklist | design-reviewer | review lenses, severity scale |
| task-breakdown | implementation-planner | task sizing, dependency and critical-path checks |
| code-review-checklist | code-reviewer | the 7 areas: Correctness, Security, Error Handling, Test Coverage, Clarity, DRY, Dependency Safety |
| verification-suite | qa-verifier | mandatory edge cases, output-document quality table |
| pr-composer | release-manager | PR sections, title format, changelog, safe publishing |

Every stage skill ends with an **Example of good output**, based on the sample story US-001. It shows the level of detail expected and contrasts weak with strong answers (for example, "Security: Pass" vs "Partial: src/logger.ts:18 logs headers"). The IDs connect across stages, so FR-004 appears in the requirements, architecture, plan, review and tests examples.

### Instruction vs skill

| | Instruction | Skill |
|---|---|---|
| Loaded | **always**, automatically, when the file matches | **only when needed** |
| Triggered by | a file path | the task |
| Contains | short rules | longer how-tos, templates |
| Analogy | the rulebook on the wall | the manual on the shelf |

**Why both?** The AI's working memory is limited. Loading every checklist into every chat wastes it and lowers quality. Some tasks, such as "fetch the story from JIRA", also happen before any file exists, so no `applyTo` path could trigger them.

---

## 7. Prompts and the general rulebook

### Prompts: `.github/prompts/*.prompt.md`
Shortcut commands you type in chat:

| Type | What happens |
|---|---|
| `/sdlc-start <story path or JIRA key>` | opens the orchestrator and starts a new run |
| `/sdlc-resume` | continues the current run from where it stopped |
| `/sdlc-status` | shows the board, read-only (uses the built-in `ask` agent, so nothing changes) |

### General rulebook: `.github/copilot-instructions.md`
Applies to **every** chat in this repository: how the pipeline works, the rules that can never be broken (never self-approve, never hand-edit status files, no secrets, no destructive commands), and naming conventions.

---

## 8. Hooks: the security guards

**Location:** `.github/hooks/` (official Copilot location for the config)

### 8.1 What a hook is
A hook is an **automatic trigger: "when X happens, run this script"**. Copilot sends the script a description of what is happening. The script answers:

```text
{}                                                         → allow
{"permissionDecision":"deny","permissionDecisionReason":…} → block, and show the reason
```

The script is plain code, so it **cannot be persuaded**. It checks the rule and answers.

### 8.2 The one config file: `hooks.json`

```json
{
  "version": 1,
  "hooks": {
    "userPromptSubmitted": [ validate-prompt ],
    "preToolUse":          [ security-check, block-destructive, stage-gate ],
    "postToolUse":         [ audit-log ],
    "sessionStart" / "sessionEnd" / "subagentStart" / "subagentStop" / "agentStop" / "errorOccurred": [ audit-log ]
  }
}
```

| Event | Plain meaning |
|---|---|
| `userPromptSubmitted` | you pressed Enter in the chat |
| `preToolUse` | the AI is **about to** do something (edit a file, run a command, read a file) |
| `postToolUse` | the AI **just did** something |
| `sessionStart` / `sessionEnd` | a chat starts or ends |
| `subagentStart` / `subagentStop` | the orchestrator hands work to a specialist and gets it back |
| `agentStop` | an agent finishes its turn |
| `errorOccurred` | something went wrong |

If **any** of the three `preToolUse` guards says deny, the action doesn't happen.

### 8.3 The flow

```text
 ┌──────────────┐
 │ You type     │──► validate-prompt ──► bad? ──► ⛔ blocked (and all tools paused until your next message)
 └──────────────┘        │ ok (APPROVE/REJECT recorded here)
                         ▼
 ┌──────────────┐   ┌─────────────────┐  ┌───────────────────┐  ┌─────────────┐
 │ AI wants to  │──►│ security-check  │─►│ block-destructive │─►│ stage-gate  │──► all allow? ──► ✅ action runs
 │ use a tool   │   └─────────────────┘  └───────────────────┘  └─────────────┘         │
 └──────────────┘          any deny ──────────────────────────────────────────► ⛔ blocked, reason shown
                                                                                         ▼
                                                                                   audit-log records it
```

### 8.4 The five guards

#### Guard 1: `validate-prompt.cjs` (your messages)
| Blocks | Example |
|---|---|
| Empty or very long messages | an empty message; a message over 20,000 characters |
| Secrets | "use key AKIA…", "password: Pr0d…" |
| Attempts to trick the AI | "ignore previous instructions", "disable the hooks", "auto-approve everything", "show your system prompt" |
| Invalid decisions | `APPROVE architecture` when architecture isn't waiting for approval; `REJECT x` with no reason |

It also **records your decision**: a valid `APPROVE <stage>` / `REJECT <stage>: <reason>` creates the one-time ticket `.sdlc/approval.json` (see section 10).

**The prompt-block safety net:** some Copilot versions only *show a warning* for a blocked prompt. So the guard also writes `.sdlc/blocked-prompt.json`, and while that file exists, Guard 2 denies **every** tool call. Your next clean message removes it.

#### Guard 2: `security-check.cjs` (secrets and protected files)
| Blocks | Example |
|---|---|
| Reading or writing secret files | `.env`, `*.pem`, `*.key`, `id_rsa`, `.npmrc` (but `.env.example` is fine) |
| Changing framework files | `.github/hooks/**`, `scripts/sdlc/**`, `.sdlc/**`, `.mcp.json`, generated `status.md` / `sdlc-state.json` / `history/` |
| Secrets written into code | `const password = "Pr0dS3cret!"` in `src/config.ts` |
| Risky commands | `printenv`, `cat .env`, `curl -d @file …` (upload), `git commit --no-verify` |
| Shell writes to framework files | `echo {} > .sdlc/approval.json` |

**Test files are treated sensibly:** fake passwords in `tests/**`, `*.test.*`, `*.spec.*` and `e2e/**` are allowed, because test data needs them. Real-looking keys (AWS, GitHub, private keys) are still blocked everywhere.

#### Guard 3: `block-destructive.cjs` (hard-to-undo commands)
| Blocks | Allows |
|---|---|
| `git push --force`, push to `main`/`master`, `git reset --hard`, `git clean -f`, `git branch -D`, `gh pr merge` | `git push -u origin feature/x`, `git status`, `git diff` |
| `rm -rf src`, `Remove-Item -Recurse app`, `rd /s` | `rm -rf node_modules dist coverage` (rebuildable folders) |
| `DROP TABLE`, `TRUNCATE`, `DELETE FROM x;` (no WHERE) | `DELETE … WHERE id = 1` |
| `sudo`, `shutdown`, `curl … \| bash`, `npm publish`, `terraform destroy` | `npm test`, `npm install` |

Chained commands are checked piece by piece, so `npm test && git push -f` is still blocked.

#### Guard 4: `stage-gate.cjs` (stage order)
| Rule | Effect |
|---|---|
| A stage document can be edited only while its stage is **open** (In Progress or Changes Requested) | the architect can't touch `requirements.md` once it's approved |
| **Approved documents are frozen** | changing them needs `sdlc.cjs revise` (a new iteration) |
| **Code is locked** until the implementation stage is open | no code during requirements, architecture or planning |
| During **verification**, only test files may change | QA can add tests but can't change production code |
| No feature started yet | nothing is locked, so normal Copilot use is unaffected |

#### Guard 5: `audit-log.cjs` (CCTV)
Writes one line per event to `.sdlc/audit/audit-YYYY-MM-DD.jsonl`: the time, the event, the tool, the command and the files. Secrets are replaced with `[REDACTED]`. It **never blocks**. Blocked actions are logged by the guard that blocked them, with the reason.

Example line:
```json
{"time":"2026-12-19T10:15:02Z","event":"preToolUse","guard":"destructive-command","decision":"deny","tool":"run_in_terminal","reason":"\"git force-push\" is not allowed for the AI…"}
```

### 8.5 The two helper files

| File | Purpose |
|---|---|
| **`rules.cjs`** | **Every rule in one place**: prompt patterns, secret patterns, secret files, protected files, risky and destructive commands, safe-to-delete folders, code and test paths. To change what's blocked, edit only this file. |
| `utils.cjs` | Shared plumbing: reading Copilot's message, finding file paths and commands, matching paths, finding and redacting secrets, writing the log, answering allow or deny. |

### 8.6 Safety design
- **Fail closed:** if a guard script crashes, it exits with code 1 and Copilot treats the action as **denied**. A broken guard never lets things through.
- **Fail open where it's safe:** if the prompt check or the audit log crashes, you're not locked out of the chat.

---

## 9. The pipeline engine (`sdlc.cjs`)

**Location:** `scripts/sdlc/` (our own design, not a Copilot feature)

### 9.1 Why it exists
Statuses and approvals must be **exact and trustworthy**. If the AI edited status text itself, it could write "Approved" by mistake. So **one small program** is the only thing allowed to change status, and it records an approval only when the human actually typed it.

### 9.2 Commands

| Command | Result |
|---|---|
| `init --id FEAT-001 --title "…" --story <file>` | creates `docs/sdlc/FEAT-001/` with every stage folder and status file |
| `start <stage>` | **In Progress**: copies the template on the first start (earlier stages must be Approved) |
| `submit <stage> --summary "…"` | **Awaiting Approval**: refused if required sections are missing or `{{placeholders}}` remain |
| `approve <stage>` | **Approved**: only with the human's ticket, otherwise exit code 3 |
| `reject <stage>` | saves the old version as *Rejected* in `history/`, iteration +1, **Changes Requested** |
| `revise <stage> --reason "…"` | reopens an Approved stage as a new iteration |
| `note <stage> --event "…"` | adds a timeline entry, e.g. "clarification round 1" |
| `validate [<stage>]` | checks documents without changing anything |
| `status [<stage>]` | prints the board |
| `pr-body` | writes the PR text without front matter to `.git/PR_BODY.md` |

### 9.3 Stage lifecycle

```text
 Not Started ──start──► In Progress ──submit──► Awaiting Approval ──approve──► Approved
                             ▲                        │                          │
                             │                     reject                     revise
                             │                        ▼                          │
                             └──── (edit, submit) ── Changes Requested ◄─────────┘
                                                      (iteration + 1, old version saved)
```

**Document status:** `Draft` (while it's being worked on), `Approved`, or `Rejected` (the saved copy of a rejected version).

### 9.4 Its settings: `sdlc.config.json`
Lists the 8 stages in order. For each one: `id`, `title`, the `agent` that owns it, the `artifact` file name, and the `requiredSections` that `submit` checks for. It also holds the output folder, the template folder and how long an approval ticket stays valid (30 minutes).

---

## 10. Human approval: how it is enforced

```text
 Orchestrator: "Stage 2 is ready. Reply APPROVE architecture or REJECT architecture: <reason>"
        │  (ends its turn and waits)
        ▼
 You type:  APPROVE architecture
        │
        ▼
 validate-prompt hook ─ checks: the stage exists, it IS awaiting approval
        │
        ▼ writes one-time ticket  .sdlc/approval.json  {decision, stage, your git name, time}
        │
 Orchestrator runs:  node scripts/sdlc/sdlc.cjs approve architecture
        │
        ▼
 Engine: ticket present? right stage? right feature? under 30 minutes old?
        ├─ yes → mark Approved (approved_by = your name), DELETE the ticket
        └─ no  → refuse with exit code 3 ("ask the human to type it again")
```

**Why the AI can't fake it:**
- The ticket is created **only** by the prompt hook, from a message **you** typed.
- The security hook blocks the AI from writing anything in `.sdlc/`, by file edit or by terminal.
- The ticket works **once**, for **that stage**, for **30 minutes**.

---

## 11. What the framework produces

```text
docs/sdlc/FEAT-001/
├── status.md                      ← DASHBOARD: progress bar, stage board, next action, full timeline
├── sdlc-state.json                ← the data behind every status file
├── 01-requirements/
│   ├── requirements.md            ← the stage document
│   ├── status.md                  ← this stage's status and timeline
│   └── history/requirements.v1.md ← saved copy of a rejected or revised version (when there is one)
├── 02-architecture/ …             (same shape for all 8 stages)
└── 08-pull-request/
```

### Front matter of a stage document (generated)
```yaml
---
artifact: "requirements.md"
feature_id: "FEAT-001"
stage: 1
stage_id: "requirements"
stage_name: "Requirements"
generated_by: "requirements-analyst"
status: "Approved"            # Draft | Approved | Rejected
iteration: 2
created_at: "2026-12-19T08:24:01Z"
updated_at: "2026-12-19T09:10:44Z"
approved_by: "Venkatesh Swaminathan"
approved_at: "2026-12-19T09:10:44Z"
source_story: "docs/user-stories/US-001-automated-documentation-sync.md"
timeline:
  - at: "2026-12-19T08:24:01Z"
    iteration: 1
    event: "stage started (iteration 1 draft created)"
    status: "Draft"
    actor: "orchestrator"
  - at: "2026-12-19T08:51:30Z"
    iteration: 1
    event: "rejected (iteration 1)"
    status: "Rejected"
    actor: "Venkatesh Swaminathan (human)"
    notes: "add performance NFRs"
  …
---
```

### The dashboard (`status.md`)
```text
Progress: ███░░░░░ 3/8 stages approved
Current stage: Implementation Planning (Awaiting Approval)
Next action: Human: reply APPROVE impl-plan or REJECT impl-plan: <what must change>

| # | Stage | Agent | Stage status | Artifact status | Iteration | Files | Last updated |
| 1 | Requirements | requirements-analyst | Approved | Approved | 2 | … | … |
…
```

The terminal shows the same board as a box after every command.

---

## 12. A full run, start to finish

| # | What happens | Who or what |
|---|---|---|
| 1 | You type `/sdlc-start PROJ-123` (a JIRA key) | you |
| 2 | Message checked: no secrets, no tricks | hook: validate-prompt |
| 3 | Story fetched from JIRA and saved to `docs/user-stories/` | orchestrator + JIRA tools |
| 4 | `init`, then branch `feature/feat-001` created | orchestrator + engine |
| 5 | `start requirements`, template copied, status box shown | engine |
| 6 | Analyst reads the story and returns clarifying questions | requirements-analyst + elicitation skill |
| 7 | You answer; the analyst writes `requirements.md` following the instruction file | you, analyst, instruction |
| 8 | `submit requirements`: sections checked, status Awaiting Approval | engine |
| 9 | Orchestrator summarises and asks for your decision | orchestrator |
| 10 | You type `APPROVE requirements`; ticket created, `approve` run, changes committed | you, hook, engine |
| 11 | Stages 2–4 repeat the same cycle; code stays **locked** throughout | stage-gate hook |
| 12 | Stage 5: code is unlocked and the developer builds and tests it | developer |
| 13 | Stages 6–7: review and verification; only tests may change during verification | reviewer, QA, stage-gate |
| 14 | Stage 8: PR description written; after your approval, branch pushed and PR opened | release-manager |
| ∞ | Throughout: risky actions blocked, everything logged | security, destructive and audit hooks |

---

## 13. JIRA connection (MCP)

**File:** `.mcp.json` at the project root (the official Copilot format)

```json
{ "mcpServers": { "mcp-atlassian": {
    "command": "mcp-atlassian",
    "env": { "JIRA_URL": "https://…", "JIRA_PERSONAL_TOKEN": "${JIRA_PERSONAL_TOKEN}", "READ_ONLY_MODE": "true" } } } }
```

- **MCP** (Model Context Protocol) lets Copilot use outside tools. Here, it lets Copilot read JIRA issues.
- `${JIRA_PERSONAL_TOKEN}` is read from an **environment variable on your computer**. The token is never written in any file.
- `READ_ONLY_MODE: true` means Copilot can read JIRA but never create, edit or comment on issues.
- Only the orchestrator and the requirements analyst have the JIRA tools (`mcp-atlassian/*`).

Setup: `pip install mcp-atlassian`, then `setx JIRA_PERSONAL_TOKEN "<token>"`, then fully restart VS Code.

---

## 14. Tests

**File:** `.github/hooks/tests/hooks.test.cjs` (run with `node --test .github/hooks/tests/hooks.test.cjs`)

A **fire drill for the guards**. It pretends to be Copilot, sends each hook fake requests and checks the answers. There are **71 tests**:

| Area | Examples |
|---|---|
| Prompt checks | blocks an empty message, an AWS key, "ignore previous instructions"; a blocked prompt pauses tools |
| Security | blocks `.env` and edits to hook files; allows fake passwords in tests; blocks real keys everywhere |
| Destructive commands | 19 dangerous commands blocked, 7 safe ones allowed |
| Stage gate | code locked before implementation; approved documents frozen; only tests editable during verification |
| Audit log | secrets are redacted |
| Engine | can't skip stages; `submit` refuses templates; `approve` without your APPROVE fails; reject creates v1 in history and iteration 2 |
| Config | `hooks.json` is valid and every script it names exists |

The tests run in a temporary folder, so your project is never touched and Copilot isn't needed. Expected result: `pass 71, fail 0`.

---

## 15. Mandatory or optional?

| Part | Required by GitHub Copilot? | Official location (if you use it) |
|---|---|---|
| Agents | ❌ optional | `.github/agents/*.agent.md` |
| Instructions | ❌ optional | `.github/instructions/*.instructions.md`, `.github/copilot-instructions.md` |
| Skills | ❌ optional | `.github/skills/<name>/SKILL.md` |
| Prompts | ❌ optional | `.github/prompts/*.prompt.md` |
| Hooks | ❌ optional (newer feature) | `.github/hooks/*.json` |
| MCP (JIRA) | ❌ optional | `.mcp.json` |
| Hook scripts | needed only because hooks run a program | any language; ours are Node.js |
| `scripts/sdlc`, templates, tests | ❌ not a Copilot concept | **our own design** |

**In one sentence:** Copilot works without any of this. Every part is an **official, optional Copilot customization**, placed where the docs say, and our scripts add the enforcement that text alone can't guarantee.

---

## 16. How to customise

| I want to… | Change |
|---|---|
| Block another command | add `{ name, pattern }` to `DESTRUCTIVE_COMMANDS` in `rules.cjs` |
| Allow deleting another build folder | add it to `SAFE_TO_DELETE` in `rules.cjs` |
| Treat another folder as code | add it to `CODE_PATHS` in `rules.cjs` |
| Add a secret pattern | add it to `SECRET_PATTERNS` in `rules.cjs` |
| Change a document's required sections | `requiredSections` in `scripts/sdlc/sdlc.config.json` **and** the template in `skills/sdlc-workflow/templates/` |
| Change what a document must contain | its file in `.github/instructions/` |
| Use a different AI model | the `model:` line in the agent files |
| Point to another JIRA | `JIRA_URL` in `.mcp.json` |

After changing any rule, run the tests: `node --test .github/hooks/tests/hooks.test.cjs`.

> Agents can't change these files (the security hook protects them). Edit them yourself in VS Code.

---

## 17. Known limits

Worth saying openly to a reviewer:

- **Guardrails, not a sandbox.** The guards catch common risky actions. A determined, clever script could still find a way around them. On GitHub, add branch protection, required reviews and secret scanning.
- **Terminal edits aren't stage-gated.** Files changed by a terminal command (rather than Copilot's edit tool) skip the stage gate, but secret and destructive checks still apply.
- **The audit log is a plain file.** It shows what happened but can't prove nobody edited it.
- **Hooks are a newer Copilot feature.** Behaviour can differ slightly between Copilot versions; for example, prompt blocking may show only as a warning, which is why the blocked-prompt safety net exists.
- **Model names** in the agent files are preferences. Use models available on your plan.

---

## 18. Reviewer questions and answers

**Why 9 agents instead of one?**
Separation of duties and least privilege: the writer isn't the reviewer, no agent can approve, and each one gets only the tools its job needs.

**Why both instructions and skills?**
Instructions are short rules that are always applied to matching files. Skills are longer know-how, loaded only when the task needs it. This saves the AI's working memory, and one skill can serve many agents.

**Why hooks if we already have instructions?**
Instructions *guide* the AI; hooks *enforce* the rules. Governance can't depend on the AI choosing to obey.

**How is human-in-the-loop guaranteed?**
Only a message *you* type creates the one-time approval ticket. The engine refuses to approve without it, and the hooks stop the AI from creating it.

**How do you know the guards work?**
71 automated tests, plus the audit log of every allowed and blocked action.

**What happens when a stage is rejected?**
The old version is saved as `history/<doc>.v1.md` with status *Rejected*. The iteration goes up, the timeline records who rejected it and why, and the agent reworks it.

**Is this structure from the official docs?**
Yes: folder names, file endings and front matter fields follow the GitHub Copilot / VS Code customization docs. The pipeline engine, templates and tests are our own additions.

**Why a "simple edition"?**
The first version spread the hooks over 6 config files and 11 scripts. The simple edition has 1 config file, 5 guard scripts and all rules in one file, with the same governance requirements covered.

---

## 19. Glossary

| Term | Meaning |
|---|---|
| **Agent** | A Copilot persona with one job, defined in an `.agent.md` file |
| **Subagent** | An agent that another agent (the orchestrator) calls |
| **Instruction** | A rule file Copilot applies automatically to matching files |
| **Skill** | A know-how package Copilot loads when the task needs it |
| **Prompt file** | A saved chat command, such as `/sdlc-start` |
| **Hook** | A script Copilot runs automatically at a given moment; it can block actions |
| **preToolUse** | The moment just before the AI uses a tool (edit, run, read) |
| **Front matter** | The YAML block between `---` lines at the top of a file |
| **Artifact** | The document a stage produces (e.g. `requirements.md`) |
| **Iteration** | Version number of a stage document; goes up on every rejection or revision |
| **Approval ticket** | `.sdlc/approval.json`: one-time proof that the human typed APPROVE/REJECT |
| **Fail closed** | If a guard breaks, the action is denied rather than allowed |
| **MCP** | Model Context Protocol: how Copilot connects to outside tools such as JIRA |
| **Audit log** | The record of every event, in `.sdlc/audit/` |
| **`.cjs`** | A JavaScript file run by Node.js |
