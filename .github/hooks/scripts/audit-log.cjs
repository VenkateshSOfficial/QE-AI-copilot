/**
 * HOOK 5: audit-log.cjs <event>      (events: session start/end, tool used, agent start/stop, errors)
 *
 * Writes one line per event to .sdlc/audit/audit-YYYY-MM-DD.jsonl. Like CCTV: it records, never blocks.
 * Secrets are replaced with [REDACTED]. Blocked actions are logged by the guard that blocked them.
 *
 * Read the log:  type .sdlc\audit\audit-2026-12-19.jsonl      (Windows)
 *                cat  .sdlc/audit/audit-2026-12-19.jsonl      (Mac/Linux)
 */
'use strict';

const u = require('./utils.cjs');

try {
  const evt = u.readEvent();
  const entry = { event: process.argv[2] || 'unknown', session: evt.sessionId || undefined };
  if (evt.toolName) {
    entry.tool = evt.toolName;
    const cmd = u.getCommand(evt.args);
    if (cmd) entry.command = cmd.slice(0, 300);
    const files = u.getPaths(evt.args).map((p) => u.toRepoPath(evt.root, p));
    if (files.length) entry.files = files;
  }
  const r = evt.raw;
  const agent = r.agentName || r.agent_name || r.agentType || r.agent_type;
  if (agent) entry.agent = agent;
  if (r.error) entry.error = String(r.error.message || r.error).slice(0, 300);
  if (r.reason) entry.reason = String(r.reason).slice(0, 200);
  u.log(evt.root, entry);
} catch { /* never block */ }
process.stdout.write('{}');
