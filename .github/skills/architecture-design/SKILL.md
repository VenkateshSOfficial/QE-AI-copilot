---
name: architecture-design
description: Produce a high-level architecture from approved requirements — architectural drivers, Mermaid context/component/sequence diagrams, single-responsibility components, technology choice matrix, security and error-handling strategy, ADRs and requirement traceability. Use when writing or revising architecture.md.
user-invocable: true
disable-model-invocation: false
metadata:
  version: "1.0.0"
  stage: "architecture"
---
# Architecture design

## Steps
1. **Drivers first**: list the NFRs and constraints that shape structure. Each one needs an explicit architectural response.
2. **Decompose**: one responsibility per component. Typical pipeline split: *Input/Collector → Domain/Transformer → Renderer/Writer*, plus cross-cutting *Config*, *Errors*, *Redaction/Security*, *Logging*.
3. **Diagrams** (Mermaid, must render):
   - Context: `flowchart LR` showing actors, the system and external systems.
   - Components: `flowchart TB` with a `subgraph` for the system boundary.
   - Data flow: `sequenceDiagram` covering the happy path **and** at least one failure path (`alt`/`else`).
4. **Technology choices**: a table with concern, choice, alternatives and rationale. Prefer what the repository already uses, and the fewest dependencies.
5. **Interfaces**: CLI flags, function signatures, config keys and file formats, so that planning can size tasks.
6. **Security**: where secrets come from, where they are redacted, input validation points.
7. **Error handling**: a failure → behaviour table (retry, skip and mark "Not Found", or abort with a message).
8. **ADRs**: one row per hard-to-reverse decision.
9. **Traceability**: every FR and NFR id → component(s). A gap is a design bug.

## Mermaid pitfalls
- Quote labels that contain punctuation: `A["Collector (GitHub API)"]`.
- No HTML tags. Node ids must not contain spaces.

## Example of good output
Based on the sample story US-001 (documentation sync). Use it as a model for style and level of detail, not as content to copy.

````markdown
| Component | Responsibility (single) | Inputs | Outputs | Depends on |
|---|---|---|---|---|
| ConfigLoader | Read and validate `repos.yml` | file path | list of repo names | — |
| GitHubCollector | Fetch metadata for one repository | repo name, token (env) | RepoInfo or NotFound | GitHub REST API |
| Renderer | Turn RepoInfo list into Markdown | RepoInfo[] | Markdown text | — |
| Redactor | Remove secrets from any text before it is written or logged | text | safe text | — |
| Writer | Write PROJECTS.md atomically | Markdown text | file | Redactor |

```mermaid
sequenceDiagram
  participant CLI
  participant Collector as GitHubCollector
  participant API as GitHub API
  CLI->>Collector: fetch("org/repo-a")
  Collector->>API: GET /repos/org/repo-a
  alt 200 OK
    API-->>Collector: metadata
    Collector-->>CLI: RepoInfo
  else 404 or timeout
    API-->>Collector: error
    Collector-->>CLI: NotFound (row shows "Not Found")
  end
```

| Concern | Choice | Alternatives considered | Rationale |
|---|---|---|---|
| HTTP client | built-in `fetch` (Node 18+) | axios, octokit | no new dependency; only 2 endpoints needed |

| Failure | Behaviour |
|---|---|
| 404 for a repository | mark row "Not Found", continue (FR-007) |
| 429 rate limit | wait for `Retry-After`, retry up to 3 times, then stop with exit code 2 (NFR-003) |
| `repos.yml` missing | stop with a clear message and exit code 1 |

| Req ID | Component(s) | Notes |
|---|---|---|
| FR-004 | GitHubCollector, Renderer | missing fields become the literal "Not Found" |
| NFR-001 | Redactor, Writer | every write and log line passes through Redactor |
````

**Why it is good:** one responsibility per component, the diagram shows a failure path, every choice names an alternative, and every requirement maps to a component.
