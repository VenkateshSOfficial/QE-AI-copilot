/**
 * utils.cjs: small helpers shared by the hook scripts.
 *
 * How a hook talks to Copilot:
 *   - Copilot sends a JSON description of the event on stdin (the prompt, or the tool + its arguments).
 *   - The script prints a JSON answer on stdout:
 *       {}                                                              → allow
 *       {"permissionDecision":"deny","permissionDecisionReason":"..."}  → block the tool call
 */
'use strict';

const fs = require('fs');
const path = require('path');
const rules = require('./rules.cjs');
const sdlc = require('../../../scripts/sdlc/sdlc.cjs'); // reuse the pipeline helpers (root, config, active feature)

// ───────────── reading the event ─────────────

function parseMaybeJson(v) {
  if (typeof v !== 'string') return v || {};
  try { return JSON.parse(v); } catch { return v; }
}

/** Read the event Copilot sends and give it one simple shape (Copilot uses camelCase or snake_case). */
function readEvent() {
  let raw = {};
  try { raw = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { raw = {}; }
  const root = sdlc.findRoot(raw.cwd || process.cwd());
  return {
    root,
    prompt: typeof raw.prompt === 'string' ? raw.prompt : '',
    toolName: raw.toolName || raw.tool_name || '',
    args: parseMaybeJson(raw.toolArgs !== undefined ? raw.toolArgs : raw.tool_input),
    sessionId: raw.sessionId || raw.session_id || null,
    raw,
  };
}

// ───────────── understanding the tool call ─────────────

const isShellTool = (name) => /terminal|shell|bash|powershell|execute|run_in/i.test(name || '');
const isWriteTool = (name) => /(^|_)(create|edit|write|patch|replace|insert|delete|rename|multiedit)/i.test(name || '') || ['Write', 'Edit', 'MultiEdit'].includes(name);

/** The terminal command, if the tool runs one. */
function getCommand(args) {
  if (typeof args === 'string') return args;
  for (const k of ['command', 'cmd', 'script', 'commandLine']) if (args && typeof args[k] === 'string') return args[k];
  return '';
}

/** Every file path the tool call touches (also paths inside an apply_patch). */
function getPaths(args) {
  const out = new Set();
  if (!args || typeof args !== 'object') return [];
  for (const k of ['path', 'filePath', 'file_path', 'file', 'target', 'oldPath', 'newPath', 'notebook_path']) {
    if (typeof args[k] === 'string') out.add(args[k]);
  }
  for (const k of ['paths', 'files', 'filePaths']) if (Array.isArray(args[k])) args[k].forEach((p) => typeof p === 'string' && out.add(p));
  if (Array.isArray(args.replacements)) args.replacements.forEach((r) => r && typeof r.filePath === 'string' && out.add(r.filePath));
  const patch = typeof args.patch === 'string' ? args.patch : typeof args.input === 'string' ? args.input : '';
  for (const m of patch.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)) out.add(m[1].trim());
  return [...out];
}

/** All text the tool call would write (file content, replacement strings…). */
function getWrittenText(args) {
  const parts = [];
  const walk = (v, key) => {
    if (typeof v === 'string') { if (!/path|file$/i.test(key || '')) parts.push(v); }
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key));
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k);
  };
  walk(args, '');
  return parts.join('\n');
}

/** Absolute or relative path → "folder/file.ext" relative to the repo, with forward slashes. */
function toRepoPath(root, p) {
  const abs = path.resolve(root, String(p));
  const rel = path.relative(root, abs);
  return (rel.startsWith('..') ? abs : rel).replace(/\\/g, '/');
}

/** Simple glob match: "**" = any folders, "*" = anything except "/". */
function matchesAny(file, globs) {
  return globs.some((g) => {
    // Convert piece by piece so one replacement can't be rewritten by the next.
    const re = g.replace(/\*\*\/|\*\*|\*|\?|[.+^${}()|[\]\\]/g, (t) =>
      t === '**/' ? '(?:.*/)?' : t === '**' ? '.*' : t === '*' ? '[^/]*' : t === '?' ? '[^/]' : `\\${t}`);
    return new RegExp(`^${re}$`, 'i').test(file);
  });
}

// ───────────── secrets ─────────────

/** Names of the secret rules the text breaks (empty list = clean). */
function findSecrets(text, { inTestFile = false } = {}) {
  const hits = [];
  for (const rule of rules.SECRET_PATTERNS) {
    if (inTestFile && rule.allowedInTests) continue;
    const global = new RegExp(rule.pattern.source, rule.pattern.flags.replace('g', '') + 'g');
    for (const m of String(text).matchAll(global)) {
      if (rule.allowPlaceholders && rules.PLACEHOLDER_WORDS.test(m[1] || m[0])) continue;
      hits.push(rule.name);
      break;
    }
  }
  return hits;
}

/** Replace secrets with [REDACTED] before anything is written to the log. */
function redact(text) {
  let out = String(text || '');
  for (const rule of rules.SECRET_PATTERNS) out = out.replace(new RegExp(rule.pattern.source, rule.pattern.flags.replace('g', '') + 'g'), '[REDACTED]');
  return out;
}

// ───────────── audit log ─────────────

/** Append one line to .sdlc/audit/audit-YYYY-MM-DD.jsonl. Never throws. */
function log(root, entry) {
  try {
    const dir = path.join(root, '.sdlc', 'audit');
    fs.mkdirSync(dir, { recursive: true });
    const line = JSON.stringify({ time: new Date().toISOString(), ...entry });
    fs.appendFileSync(path.join(dir, `audit-${line.slice(9, 19)}.jsonl`), redact(line) + '\n');
  } catch { /* logging must never break the agent */ }
}

// ───────────── answering Copilot ─────────────

const allow = () => process.stdout.write('{}');

function deny(evt, guard, reason) {
  log(evt.root, { event: 'preToolUse', guard, decision: 'deny', tool: evt.toolName, reason });
  process.stdout.write(JSON.stringify({ permissionDecision: 'deny', permissionDecisionReason: `[${guard}] ${reason}` }));
}

/**
 * Run a guard. If the script itself crashes, exit with code 1:
 * Copilot then treats the tool call as DENIED (fail closed: a broken guard never lets things through).
 */
function runGuard(name, fn) {
  try {
    fn();
  } catch (e) {
    process.stderr.write(`[${name}] crashed: ${e && e.stack ? e.stack : e}\n`);
    process.exit(1);
  }
}

module.exports = { rules, sdlc, readEvent, isShellTool, isWriteTool, getCommand, getPaths, getWrittenText, toRepoPath, matchesAny, findSecrets, redact, log, allow, deny, runGuard };
