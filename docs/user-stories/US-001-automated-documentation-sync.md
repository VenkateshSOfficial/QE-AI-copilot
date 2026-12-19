# US-001: Automated Documentation Sync (sample story)

> Sample input for the capstone. Replace it with your real story, or point `/sdlc-start` at a JIRA/Confluence item or a Word export.

**As a** maintainer of several GitHub repositories,
**I want** a tool that reads each repository's metadata (description, primary language, topics, latest release, open issue count, license and contributors) through the GitHub API and regenerates a consolidated `PROJECTS.md` document,
**so that** our documentation always reflects the current state of the repositories without manual edits.

## Notes from the product owner
- Repositories are listed in a config file.
- If a field is unavailable, the document must show "Not Found" instead of leaving it blank.
- The GitHub token must never appear in the generated document or logs.
- Empty repositories and API failures must not crash the run.
