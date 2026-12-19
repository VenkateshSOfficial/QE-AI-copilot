# Architecture

> Stage 2 · Produced by `solution-architect` · Input: approved requirements.md

## 1. Overview
{{Architecture summary in 3-5 sentences: style (e.g. CLI pipeline, service, library), main building blocks, key trade-off.}}

## 2. Architectural Drivers
| Driver | Source (Req ID) | Architectural response |
|---|---|---|
| {{e.g. secrets must never reach output}} | {{NFR-002}} | {{redaction layer in Writer}} |

## 3. Context Diagram
```mermaid
flowchart LR
  user([{{Actor}}]) --> system[{{System}}]
  system --> ext[({{External system}})]
```

## 4. Component Diagram
```mermaid
flowchart TB
  subgraph {{System}}
    A[{{Component A}}] --> B[{{Component B}}]
  end
```

## 5. Components & Responsibilities
| Component | Responsibility (single) | Inputs | Outputs | Depends on |
|---|---|---|---|---|
| {{Component A}} | {{responsibility}} | {{in}} | {{out}} | {{deps}} |

## 6. Data Flow
```mermaid
sequenceDiagram
  participant U as {{Actor}}
  participant A as {{Component A}}
  U->>A: {{request}}
  A-->>U: {{response}}
```
{{Numbered narrative of the main flow and the main failure flows.}}

## 7. Technology Choices
| Concern | Choice | Alternatives considered | Rationale |
|---|---|---|---|
| {{Language / runtime}} | {{choice}} | {{alternatives}} | {{why}} |

## 8. Interfaces & Contracts
{{CLI flags, function signatures, API endpoints, file formats, config keys.}}

## 9. Security Considerations
{{Secrets handling, input validation, least privilege, dependency policy.}}

## 10. Error Handling Strategy
{{API failures, missing files, empty inputs, retries, "Not Found" semantics.}}

## 11. Risks & Trade-offs
| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| {{risk}} | {{L/M/H}} | {{L/M/H}} | {{mitigation}} |

## 12. Architecture Decision Records
| ADR | Decision | Status | Consequences |
|---|---|---|---|
| ADR-001 | {{decision}} | Proposed | {{consequences}} |

## 13. Requirements Traceability
| Req ID | Component(s) | Notes |
|---|---|---|
| FR-001 | {{Component A}} | {{notes}} |
