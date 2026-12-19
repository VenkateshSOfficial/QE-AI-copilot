---
name: requirements-elicitation
description: Techniques for turning a user story (Word/Markdown/JIRA/Confluence) into testable requirements — ambiguity checklist, clarifying-question rules, shall-statements, MoSCoW, measurable NFRs and Given/When/Then acceptance criteria. Use when writing or reworking requirements.md.
argument-hint: "[path to user story]"
user-invocable: true
disable-model-invocation: false
metadata:
  version: "1.0.0"
  stage: "requirements"
---
# Requirements elicitation

## Reading the story
- `.md` / `.txt`: read it directly.
- `.docx`: if no reader tool is available, ask the orchestrator to have the human export it to Markdown or paste the text. Never guess what it says.
- JIRA: see *Fetching a story from JIRA* below.
- Confluence: use the `mcp-atlassian` Confluence tools if they're available. Otherwise ask for the pasted text. Record the page URL as the source.

## Fetching a story from JIRA (mcp-atlassian)
1. **Get the issue** with the `mcp-atlassian` "get issue" tool (named like `jira_get_issue`), passing the key, e.g. `PROJ-123`. Request all fields, plus comments and links if the tool offers them.
2. **Extract:**
   | JIRA field | Use |
   |---|---|
   | Key, Summary, Issue type, Status, Priority, Labels, Fix version | snapshot header |
   | Description | main story text, kept verbatim |
   | Acceptance Criteria (often a custom field or a section of the description) | seed for the `AC-` rows |
   | Comments | clarifications already given; cite them as sources |
   | Linked issues / sub-tasks / epic | dependencies and scope hints; fetch a linked issue only if the story depends on it |
   | Attachments | list the names only; ask the human for any content you need |
3. **Save a snapshot** to `docs/user-stories/<KEY>.md` (traceability, and the pipeline stays reproducible if JIRA changes):
   ```markdown
   # <KEY>: <Summary>
   - Source: JIRA <KEY> (<JIRA_URL>/browse/<KEY>)
   - Fetched at: <ISO-8601 UTC timestamp>
   - Type / Status / Priority: <...>
   - Labels / Fix version: <...>

   ## Description
   <verbatim>

   ## Acceptance criteria (from JIRA)
   <verbatim or "Not Found">

   ## Comments
   - <date>: <comment text>

   ## Linked issues
   - <KEY>: <summary> (<link type>)
   ```
4. **Privacy:** don't copy personal data such as e-mail addresses or phone numbers, or credentials, into the snapshot. Author names may be replaced with roles.
5. **Read-only:** never create, update, comment on or transition JIRA issues from the pipeline.
6. **On failure** (401 or 403 = token/permission, 404 = wrong key, timeout): stop, report the error, and ask the human to fix the connection or paste the story.

## Ambiguity checklist (ask about anything the story does not settle)
| Area | Typical questions |
|---|---|
| Actors & triggers | Who starts it? CLI, scheduled job, CI, or API? |
| Inputs | Which sources, formats, sizes and auth? What if an input is missing or empty? |
| Outputs | Format, location, naming, overwrite or append? Who consumes it? |
| Data rules | Which fields are mandatory? How is missing data shown ("Not Found")? |
| Errors | API failures, rate limits, timeouts, partial results. Retry or fail? |
| Security | Secrets handling, what must never appear in the output, least privilege |
| Performance | Volume, latency, frequency |
| Constraints | Language or runtime, hosting, dependencies allowed |
| Scope | What is explicitly out of scope for this iteration? |

## Clarifying-question rules
- 3–8 questions per round. Ask the highest-impact ones first.
- Each question is closed or offers options ("A or B?"). Each names the requirement or assumption it affects.
- Don't ask what the story already answers. Don't bundle two questions into one.
- When the human doesn't know, record an **Assumption** with your recommended default.

## Writing requirements
- **FR**: one behaviour per row: "The system shall … when …". Priority uses MoSCoW: Must, Should, Could or Won't.
- **NFR**: measurable ("p95 < 2 s for 100 repos", "0 secrets in output, verified by a scan test"). Categories: Security, Performance, Reliability, Usability, Maintainability, Compliance.
- **AC**: Given / When / Then, observable, one per behaviour. Cover the edge cases: Not Found, empty input, API failure.
- **Out of Scope**: at least one explicit exclusion, to prevent scope creep.

## Example of good output
Based on the sample story US-001 (documentation sync). Use it as a model for style and level of detail, not as content to copy.

**Clarifying questions returned to the orchestrator**
```markdown
Clarifying Questions (round 1):
1. Where is the list of repositories kept: a `repos.yml` file in this repo, or a GitHub organisation name? (affects FR-001)
2. Should PROJECTS.md be fully rewritten on every run, or only when something changed? (affects FR-006)
3. "Contributors": the top 5 by commit count, or everyone? (affects FR-003)
4. When the GitHub API rate limit is reached: wait and retry, or stop and report? (affects NFR-003)
Blocking open questions: yes (Q1)
```

**Requirements excerpt**
```markdown
| ID | Requirement (shall-statement) | Priority (MoSCoW) | Source |
|---|---|---|---|
| FR-001 | The system shall read the repository list from `repos.yml`. | Must | US-001, Q1 |
| FR-004 | The system shall write "Not Found" for any metadata field the GitHub API does not return. | Must | PO note 2 |
| FR-007 | If the API returns 404 for a repository, the system shall mark that row "Not Found" and continue with the next repository. | Must | PO note 4 |

| ID | Category | Requirement (measurable) | Verification method |
|---|---|---|---|
| NFR-001 | Security | The GitHub token appears 0 times in PROJECTS.md and in logs. | automated scan test |
| NFR-002 | Performance | A sync of 50 repositories finishes in under 60 s. | timed integration test |

| ID | Req IDs | Given | When | Then |
|---|---|---|---|---|
| AC-004 | FR-004 | a repository with no licence | the sync runs | its License cell shows "Not Found" |
| AC-007 | FR-007 | `repos.yml` lists a repository that was deleted | the sync runs | that row shows "Not Found" and the other rows are complete |
```

**Weak vs strong**
| Weak | Strong | Why |
|---|---|---|
| "The tool should be fast." | "NFR-002: a sync of 50 repositories finishes in under 60 s." | measurable, so it can be tested |
| "Handle errors properly." | FR-007 above | one behaviour, one testable outcome |
| "What about errors, auth and the output format?" | three separate closed questions | one decision per question |
