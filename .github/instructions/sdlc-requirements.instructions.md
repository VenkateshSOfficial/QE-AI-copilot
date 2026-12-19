---
name: Requirements artifact structure
description: Structure and quality rules for docs/sdlc/<FEATURE>/01-requirements/requirements.md produced by the requirements-analyst agent.
applyTo: 'docs/sdlc/**/01-requirements/requirements.md'
---
# requirements.md: structure

Required sections, in this order (numbering optional): **Overview**, **User Story**, **Clarifications Log**, **Functional Requirements**, **Non-Functional Requirements**, **Acceptance Criteria**, Assumptions & Constraints, **Out of Scope**, Open Questions. Bold sections are checked by hooks.

Quality rules:
- **User Story**: quote it verbatim, with its source. For JIRA stories, give the key, the browse URL, the snapshot file `docs/user-stories/<KEY>.md` and the fetched-at time, for example `Source: JIRA PROJ-123 (https://jiraeu.epam.com/browse/PROJ-123), snapshot fetched 2026-12-18T09:00Z`.
- Acceptance criteria and comments taken from JIRA are carried into **Acceptance Criteria** and the **Clarifications Log**, with the source cited as `JIRA comment <date>` or `JIRA AC`.
- **Clarifications Log**: every question Copilot asked and the human's answer, with the round number and the impacted ids. Keep all rounds; never delete history.
- **FR-NNN**: atomic, testable "shall" statements, each with a MoSCoW priority and a source (story or Q#).
- **NFR-NNN**: measurable target and verification method. Always cover Security (secrets never in output, input validation) and Error Handling (API failures, missing data → "Not Found").
- **AC-NNN**: Given/When/Then, each referencing the FR/NFR ids it proves. Every Must requirement has at least one AC.
- **Out of Scope**: at least one explicit exclusion.
- **Open Questions**: mark each one Blocking Yes or No. The stage shouldn't be submitted with a blocking question unless the human explicitly accepts it.
- No implementation details (frameworks, class names). Those belong in architecture.md.
