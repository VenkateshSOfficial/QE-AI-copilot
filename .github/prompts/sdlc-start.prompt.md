---
name: sdlc-start
description: Start a new Agentic SDLC run for a user story (requirements through pull request, with human approval at every stage).
argument-hint: Path to the user story (.md/.docx), a JIRA/Confluence key, or paste the story text
agent: sdlc-orchestrator
---
Start a new SDLC pipeline run for this user story: ${input:story:path, JIRA key or pasted text}

1. Check for an active feature (`node scripts/sdlc/sdlc.cjs status`). If one is in progress, show its board and ask whether to resume it or start a new feature.
2. Otherwise, if I gave a JIRA key, fetch the story with the `mcp-atlassian` tools and save the snapshot to `docs/user-stories/<KEY>.md` (see the requirements-elicitation skill). Then propose a feature id (you may reuse the JIRA key, e.g. `PROJ-123`) and a title, initialise the run with `--story docs/user-stories/<KEY>.md`, and create the feature branch.
3. Begin Stage 1 (requirements). Print the stage status, delegate to `requirements-analyst`, and bring its clarifying questions back to me.
