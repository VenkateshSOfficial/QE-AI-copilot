---
name: Architecture artifact structure
description: Structure and quality rules for docs/sdlc/<FEATURE>/02-architecture/architecture.md produced by the solution-architect agent.
applyTo: 'docs/sdlc/**/02-architecture/architecture.md'
---
# architecture.md: structure

Required sections: **Overview**, Architectural Drivers, Context Diagram, **Component Diagram**, **Components & Responsibilities**, **Data Flow**, **Technology Choices**, Interfaces & Contracts, Security Considerations, Error Handling Strategy, Risks & Trade-offs, Architecture Decision Records, **Requirements Traceability**.

Quality rules:
- Diagrams are fenced ` ```mermaid ` blocks that render: a context `flowchart`, a component `flowchart` with a system `subgraph`, and a `sequenceDiagram` with at least one failure path.
- Every component has exactly one responsibility, plus its inputs, outputs and dependencies.
- Technology choices name at least one alternative and give the rationale. Prefer existing repository technology.
- Security and error-handling sections reference the NFR ids they satisfy.
- **Requirements Traceability** covers every FR and NFR id in requirements.md. Unmapped ids are defects.
- When revising after design review, cite the `DR-NNN` / `DD-NNN` ids in the changed sections.
