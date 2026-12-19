#!/usr/bin/env node
/**
 * sdlc.cjs: the pipeline's record keeper.
 *
 * It is the ONLY thing that changes a stage's status. Agents run it in the terminal.
 * Every command updates three things for you:
 *   1. the artifact's front matter (stage, status, iteration, dates, timeline)
 *   2. the stage's own status.md          docs/sdlc/<FEATURE>/<NN-stage>/status.md
 *   3. the feature dashboard status.md   docs/sdlc/<FEATURE>/status.md
 *
 * Commands
 *   init     --id FEAT-001 --title "Short title" [--story docs/user-stories/US-001.md]
 *   start    <stage>                       open a stage (copies the template on first start)
 *   submit   <stage> --summary "one line"  send the artifact for human review
 *   approve  <stage>[,<stage>]             only works after the human typed APPROVE in chat
 *   reject   <stage>                       only works after the human typed REJECT in chat
 *   revise   <stage> --reason "why"        reopen an Approved stage (new iteration)
 *   note     <stage> --event "what" [--notes "details"]
 *   validate [<stage>]                     check required sections and leftover {{placeholders}}
 *   status   [<stage>]                     print the board
 *   pr-body                                write the PR body (no front matter) to .git/PR_BODY.md
 *
 * Stage status:    Not Started → In Progress → Awaiting Approval → Approved
 *                                                    ↓ reject
 *                                             Changes Requested → (edit, submit again)
 * Artifact status: Draft | Approved | Rejected
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const STATUS = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  AWAITING: 'Awaiting Approval',
  CHANGES: 'Changes Requested',
  APPROVED: 'Approved',
};
const OPEN_STATUSES = [STATUS.IN_PROGRESS, STATUS.CHANGES]; // agents may edit the artifact only in these

// A failure the user should see as a clear message (not a stack trace).
class SdlcError extends Error {
  constructor(message, exitCode = 1) {
    super(message);
    this.exitCode = exitCode;
  }
}

// ───────────────────────────── paths and config ─────────────────────────────

/** Repo root = the nearest folder (going up) that contains scripts/sdlc/sdlc.config.json. */
function findRoot(start = process.cwd()) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, 'scripts', 'sdlc', 'sdlc.config.json'))) return dir;
    const up = path.dirname(dir);
    if (up === dir) return path.resolve(start);
    dir = up;
  }
}

function loadConfig(root) {
  return JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'sdlc', 'sdlc.config.json'), 'utf8'));
}

const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const approvalFile = (root) => path.join(root, '.sdlc', 'approval.json');
const blockedPromptFile = (root) => path.join(root, '.sdlc', 'blocked-prompt.json');
const featureDir = (root, cfg, id) => path.join(root, cfg.artifactRoot, id);

function stageIndex(cfg, id) {
  const i = cfg.stages.findIndex((s) => s.id === id);
  if (i < 0) throw new SdlcError(`Unknown stage "${id}". Valid stages: ${cfg.stages.map((s) => s.id).join(', ')}`);
  return i;
}
/** e.g. "01-requirements" */
const stageFolderName = (cfg, id) => `${String(stageIndex(cfg, id) + 1).padStart(2, '0')}-${id}`;
const stageDir = (root, cfg, featureId, id) => path.join(featureDir(root, cfg, featureId), stageFolderName(cfg, id));
const artifactPath = (root, cfg, featureId, id) =>
  path.join(stageDir(root, cfg, featureId, id), cfg.stages[stageIndex(cfg, id)].artifact);

// ───────────────────────────── state ─────────────────────────────

function readState(root, cfg, featureId) {
  const p = path.join(featureDir(root, cfg, featureId), 'sdlc-state.json');
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null;
}

/** The active feature is the one that changed most recently. */
function activeFeature(root, cfg) {
  const base = path.join(root, cfg.artifactRoot);
  if (!fs.existsSync(base)) return null;
  let best = null;
  for (const name of fs.readdirSync(base)) {
    const state = readState(root, cfg, name);
    if (state && (!best || state.updatedAt > best.updatedAt)) best = state;
  }
  return best;
}

/** First stage that is not Approved yet (null = all done). */
function currentStage(cfg, state) {
  return cfg.stages.find((s) => state.stages[s.id].status !== STATUS.APPROVED) || null;
}

function addEvent(state, id, event, actor, notes = '') {
  const s = state.stages[id];
  s.updatedAt = now();
  state.updatedAt = s.updatedAt;
  s.timeline.push({ at: s.updatedAt, iteration: s.iteration, event, status: s.status, artifactStatus: s.artifactStatus, actor, notes });
}

// ───────────────────────────── rendering ─────────────────────────────

const q = (v) => (v === null || v === undefined ? 'null' : JSON.stringify(String(v)));
const stripFrontMatter = (text) => text.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');

/** YAML front matter placed at the top of every artifact. */
function artifactFrontMatter(cfg, state, id) {
  const i = stageIndex(cfg, id);
  const stage = cfg.stages[i];
  const s = state.stages[id];
  const lines = [
    '---',
    `artifact: ${q(stage.artifact)}`,
    `feature_id: ${q(state.featureId)}`,
    `stage: ${i + 1}`,
    `stage_id: ${q(id)}`,
    `stage_name: ${q(stage.title)}`,
    `generated_by: ${q(stage.agent)}`,
    `status: ${q(s.artifactStatus)}`,
    `iteration: ${s.iteration}`,
    `created_at: ${q(s.startedAt)}`,
    `updated_at: ${q(s.updatedAt)}`,
    `approved_by: ${q(s.approvedBy)}`,
    `approved_at: ${q(s.approvedAt)}`,
    `source_story: ${q(state.story)}`,
    'timeline:',
  ];
  for (const e of s.timeline) {
    lines.push(`  - at: ${q(e.at)}`, `    iteration: ${e.iteration}`, `    event: ${q(e.event)}`, `    status: ${q(e.artifactStatus)}`, `    actor: ${q(e.actor)}`);
    if (e.notes) lines.push(`    notes: ${q(e.notes)}`);
  }
  lines.push('---', '');
  return lines.join('\n');
}

const cell = (v) => (v === null || v === undefined || v === '' ? '—' : String(v).replace(/\|/g, '\\|').replace(/\r?\n/g, ' '));

function timelineTable(rows, withStage) {
  const head = withStage
    ? '| Time (UTC) | Stage | Iteration | Event | Stage status | Artifact status | Actor | Notes |\n|---|---|---|---|---|---|---|---|'
    : '| Time (UTC) | Iteration | Event | Stage status | Artifact status | Actor | Notes |\n|---|---|---|---|---|---|---|';
  const body = rows.map((e) =>
    withStage
      ? `| ${e.at} | ${e.stage} | ${e.iteration} | ${cell(e.event)} | ${e.status} | ${cell(e.artifactStatus)} | ${cell(e.actor)} | ${cell(e.notes)} |`
      : `| ${e.at} | ${e.iteration} | ${cell(e.event)} | ${e.status} | ${cell(e.artifactStatus)} | ${cell(e.actor)} | ${cell(e.notes)} |`
  );
  return [head, ...body].join('\n');
}

function stageStatusMd(cfg, state, id) {
  const i = stageIndex(cfg, id);
  const stage = cfg.stages[i];
  const s = state.stages[id];
  return `---
feature_id: ${q(state.featureId)}
stage: ${i + 1}
stage_id: ${q(id)}
stage_status: ${q(s.status)}
artifact_status: ${q(s.artifactStatus)}
iteration: ${s.iteration}
updated_at: ${q(s.updatedAt)}
---

# Stage ${i + 1}/${cfg.stages.length}: ${stage.title} (status)

> Generated by \`scripts/sdlc/sdlc.cjs\`. Do not edit by hand.

| Field | Value |
|---|---|
| Feature | ${cell(state.featureId)}: ${cell(state.title)} |
| Agent | \`${stage.agent}\` |
| Stage status | **${s.status}** |
| Artifact | [${stage.artifact}](./${stage.artifact}) |
| Artifact status | ${cell(s.artifactStatus)} |
| Iteration | ${s.iteration} |
| Started | ${cell(s.startedAt)} |
| Last updated | ${cell(s.updatedAt)} |
| Approved by | ${cell(s.approvedBy)} |
| Approved at | ${cell(s.approvedAt)} |

## Timeline

${timelineTable(s.timeline, false)}
`;
}

function nextAction(cfg, state) {
  const cur = currentStage(cfg, state);
  if (!cur) return 'All stages are Approved. The human reviews and merges the pull request.';
  const s = state.stages[cur.id];
  if (s.status === STATUS.NOT_STARTED) return `Orchestrator: run \`node scripts/sdlc/sdlc.cjs start ${cur.id}\`.`;
  if (s.status === STATUS.AWAITING) return `Human: reply \`APPROVE ${cur.id}\` or \`REJECT ${cur.id}: <what must change>\` in chat.`;
  return `\`${cur.agent}\` works on ${cur.artifact}, then the orchestrator runs \`submit ${cur.id}\`.`;
}

function dashboardMd(cfg, state) {
  const approved = cfg.stages.filter((s) => state.stages[s.id].status === STATUS.APPROVED).length;
  const total = cfg.stages.length;
  const cur = currentStage(cfg, state);
  const bar = '█'.repeat(approved) + '░'.repeat(total - approved);
  const rows = cfg.stages.map((st, i) => {
    const s = state.stages[st.id];
    const folder = stageFolderName(cfg, st.id);
    return `| ${i + 1} | ${st.title} | \`${st.agent}\` | **${s.status}** | ${cell(s.artifactStatus)} | ${s.iteration} | [${st.artifact}](./${folder}/${st.artifact}) · [status](./${folder}/status.md) | ${cell(s.updatedAt)} |`;
  });
  const events = [];
  for (const st of cfg.stages) for (const e of state.stages[st.id].timeline) events.push({ ...e, stage: st.id });
  events.sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0));
  return `---
feature_id: ${q(state.featureId)}
title: ${q(state.title)}
current_stage: ${q(cur ? cur.id : 'complete')}
approved_stages: ${approved}
total_stages: ${total}
updated_at: ${q(state.updatedAt)}
---

# ${state.featureId}: ${state.title} (SDLC status)

> Generated by \`scripts/sdlc/sdlc.cjs\`. Do not edit by hand.

**Progress:** \`${bar}\` ${approved}/${total} stages approved
**Current stage:** ${cur ? `${cur.title} (${state.stages[cur.id].status})` : 'Complete'}
**Next action:** ${nextAction(cfg, state)}
**User story:** ${cell(state.story)}

## Stage board

| # | Stage | Agent | Stage status | Artifact status | Iteration | Files | Last updated |
|---|---|---|---|---|---|---|---|
${rows.join('\n')}

## Timeline (all stages)

${timelineTable(events, true)}
`;
}

/** Save state and regenerate every file that shows it. */
function save(root, cfg, state) {
  const dir = featureDir(root, cfg, state.featureId);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'sdlc-state.json'), JSON.stringify(state, null, 2) + '\n');
  for (const st of cfg.stages) {
    fs.mkdirSync(stageDir(root, cfg, state.featureId, st.id), { recursive: true });
    fs.writeFileSync(path.join(stageDir(root, cfg, state.featureId, st.id), 'status.md'), stageStatusMd(cfg, state, st.id));
    const art = artifactPath(root, cfg, state.featureId, st.id);
    if (fs.existsSync(art)) {
      const body = stripFrontMatter(fs.readFileSync(art, 'utf8'));
      fs.writeFileSync(art, artifactFrontMatter(cfg, state, st.id) + body);
    }
  }
  fs.writeFileSync(path.join(dir, 'status.md'), dashboardMd(cfg, state));
}

/** Copy the current artifact to history/<name>.v<N>.md before a new iteration starts. */
function snapshot(root, cfg, state, id) {
  const art = artifactPath(root, cfg, state.featureId, id);
  if (!fs.existsSync(art)) return null;
  const hist = path.join(stageDir(root, cfg, state.featureId, id), 'history');
  fs.mkdirSync(hist, { recursive: true });
  const name = cfg.stages[stageIndex(cfg, id)].artifact.replace(/\.md$/, '');
  const file = path.join(hist, `${name}.v${state.stages[id].iteration}.md`);
  const body = stripFrontMatter(fs.readFileSync(art, 'utf8'));
  fs.writeFileSync(file, artifactFrontMatter(cfg, state, id) + body);
  return path.relative(root, file).replace(/\\/g, '/');
}

// ───────────────────────────── checks ─────────────────────────────

/** Returns a list of problems with the artifact (empty list = OK). */
function validateArtifact(root, cfg, state, id) {
  const stage = cfg.stages[stageIndex(cfg, id)];
  const art = artifactPath(root, cfg, state.featureId, id);
  if (!fs.existsSync(art)) return [`${stage.artifact} does not exist yet`];
  const body = stripFrontMatter(fs.readFileSync(art, 'utf8'));
  const headings = body.split(/\r?\n/).filter((l) => /^#{1,6}\s/.test(l)).map((l) => l.toLowerCase());
  const problems = [];
  for (const sec of stage.requiredSections) {
    if (!headings.some((h) => h.includes(sec.toLowerCase()))) problems.push(`missing section "${sec}"`);
  }
  const placeholders = body.match(/\{\{[^}]*\}\}/g);
  if (placeholders) problems.push(`${placeholders.length} template placeholder(s) still present, e.g. ${placeholders[0]}`);
  return problems;
}

/** The human's APPROVE / REJECT, recorded by the prompt hook. Used once, then deleted. */
function takeHumanDecision(root, cfg, state, decision, ids) {
  const file = approvalFile(root);
  const retry = `Ask the human to type it again in chat: ${decision === 'approve' ? `APPROVE ${ids.join(', ')}` : `REJECT ${ids[0]}: <reason>`}`;
  if (!fs.existsSync(file)) throw new SdlcError(`No human ${decision.toUpperCase()} was recorded. ${retry}`, 3);
  const ticket = JSON.parse(fs.readFileSync(file, 'utf8'));
  const ageMin = (Date.now() - Date.parse(ticket.createdAt)) / 60000;
  const problem =
    ticket.decision !== decision ? `the human's last decision was ${String(ticket.decision).toUpperCase()}, not ${decision.toUpperCase()}`
    : ticket.featureId !== state.featureId ? `the decision was for ${ticket.featureId}, not ${state.featureId}`
    : ids.some((id) => !ticket.stages.includes(id)) ? `the decision covered ${ticket.stages.join(', ')}, not ${ids.join(', ')}`
    : !(ageMin <= cfg.approvalValidMinutes) ? `the decision is older than ${cfg.approvalValidMinutes} minutes`
    : null;
  if (problem) throw new SdlcError(`Human decision not usable: ${problem}. ${retry}`, 3);
  fs.rmSync(file, { force: true }); // one-time use
  return ticket;
}

// ───────────────────────────── commands ─────────────────────────────

function requireFeature(root, cfg) {
  const state = activeFeature(root, cfg);
  if (!state) throw new SdlcError('No SDLC feature yet. Run: node scripts/sdlc/sdlc.cjs init --id FEAT-001 --title "..."');
  return state;
}
function requireStatus(state, id, allowed, hint) {
  const st = state.stages[id].status;
  if (!allowed.includes(st)) throw new SdlcError(`Stage "${id}" is ${st}. ${hint}`);
}

const commands = {
  init(root, cfg, args) {
    const id = args.id;
    if (!id || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(id)) throw new SdlcError('Give a feature id with letters, numbers, - or _, e.g. --id FEAT-001');
    if (!args.title) throw new SdlcError('Give a title, e.g. --title "Automated documentation sync"');
    if (readState(root, cfg, id)) throw new SdlcError(`Feature ${id} already exists.`);
    if (args.story && !fs.existsSync(path.resolve(root, args.story))) throw new SdlcError(`Story file not found: ${args.story}`);
    const t = now();
    const state = { featureId: id, title: args.title, story: args.story || null, createdAt: t, updatedAt: t, stages: {} };
    for (const st of cfg.stages) {
      state.stages[st.id] = { status: STATUS.NOT_STARTED, artifactStatus: null, iteration: 1, startedAt: null, updatedAt: null, approvedBy: null, approvedAt: null, timeline: [] };
    }
    save(root, cfg, state);
    return state;
  },

  start(root, cfg, args) {
    const state = requireFeature(root, cfg);
    const id = args._[0];
    const i = stageIndex(cfg, id);
    const notDone = cfg.stages.slice(0, i).filter((s) => state.stages[s.id].status !== STATUS.APPROVED);
    if (notDone.length) throw new SdlcError(`Cannot start "${id}": these earlier stages are not Approved yet: ${notDone.map((s) => s.id).join(', ')}`);
    requireStatus(state, id, [STATUS.NOT_STARTED, STATUS.CHANGES], 'Only a Not Started or Changes Requested stage can be started.');
    const s = state.stages[id];
    const first = s.status === STATUS.NOT_STARTED;
    s.status = STATUS.IN_PROGRESS;
    s.artifactStatus = 'Draft';
    s.startedAt = s.startedAt || now();
    const art = artifactPath(root, cfg, state.featureId, id);
    if (!fs.existsSync(art)) {
      const tpl = path.join(root, cfg.templatesDir, cfg.stages[i].artifact);
      fs.mkdirSync(path.dirname(art), { recursive: true });
      fs.writeFileSync(art, fs.existsSync(tpl) ? stripFrontMatter(fs.readFileSync(tpl, 'utf8')) : `# ${cfg.stages[i].title}\n`);
    }
    addEvent(state, id, first ? `stage started (iteration ${s.iteration} draft created)` : `rework started (iteration ${s.iteration})`, 'orchestrator');
    save(root, cfg, state);
    return state;
  },

  submit(root, cfg, args) {
    const state = requireFeature(root, cfg);
    const id = args._[0];
    stageIndex(cfg, id);
    requireStatus(state, id, OPEN_STATUSES, 'Only an open stage (In Progress / Changes Requested) can be submitted.');
    const problems = validateArtifact(root, cfg, state, id);
    if (problems.length) throw new SdlcError(`Cannot submit "${id}". Fix these first:\n  - ${problems.join('\n  - ')}`);
    const s = state.stages[id];
    s.status = STATUS.AWAITING;
    s.artifactStatus = 'Draft';
    addEvent(state, id, `submitted for human review (iteration ${s.iteration})`, cfg.stages[stageIndex(cfg, id)].agent, args.summary || '');
    save(root, cfg, state);
    return state;
  },

  approve(root, cfg, args) {
    const state = requireFeature(root, cfg);
    const ids = String(args._[0] || '').split(',').map((x) => x.trim()).filter(Boolean).concat(args._.slice(1));
    if (!ids.length) throw new SdlcError('Which stage? e.g. approve requirements');
    ids.forEach((id) => { stageIndex(cfg, id); requireStatus(state, id, [STATUS.AWAITING], 'Only a stage Awaiting Approval can be approved.'); });
    const ticket = takeHumanDecision(root, cfg, state, 'approve', ids);
    for (const id of ids) {
      const s = state.stages[id];
      s.status = STATUS.APPROVED;
      s.artifactStatus = 'Approved';
      s.approvedBy = ticket.by;
      s.approvedAt = now();
      addEvent(state, id, `approved (iteration ${s.iteration})`, `${ticket.by} (human)`, ticket.notes || '');
    }
    save(root, cfg, state);
    return state;
  },

  reject(root, cfg, args) {
    const state = requireFeature(root, cfg);
    const id = args._[0];
    stageIndex(cfg, id);
    requireStatus(state, id, [STATUS.AWAITING], 'Only a stage Awaiting Approval can be rejected.');
    const ticket = takeHumanDecision(root, cfg, state, 'reject', [id]);
    const s = state.stages[id];
    s.artifactStatus = 'Rejected';
    s.status = STATUS.CHANGES;
    addEvent(state, id, `rejected (iteration ${s.iteration})`, `${ticket.by} (human)`, ticket.notes);
    const snap = snapshot(root, cfg, state, id);
    s.iteration += 1;
    s.artifactStatus = 'Draft';
    addEvent(state, id, `iteration ${s.iteration} opened for rework`, 'orchestrator', snap ? `previous version saved to ${snap}` : '');
    save(root, cfg, state);
    return state;
  },

  revise(root, cfg, args) {
    const state = requireFeature(root, cfg);
    const id = args._[0];
    stageIndex(cfg, id);
    if (!args.reason) throw new SdlcError('Give a reason, e.g. --reason "DR-002: add retry component"');
    requireStatus(state, id, [STATUS.APPROVED], 'Only an Approved stage can be revised.');
    const snap = snapshot(root, cfg, state, id);
    const s = state.stages[id];
    s.iteration += 1;
    s.status = STATUS.CHANGES;
    s.artifactStatus = 'Draft';
    s.approvedBy = null;
    s.approvedAt = null;
    addEvent(state, id, `reopened as iteration ${s.iteration}`, 'orchestrator', `${args.reason}${snap ? ` (previous version saved to ${snap})` : ''}`);
    save(root, cfg, state);
    return state;
  },

  note(root, cfg, args) {
    const state = requireFeature(root, cfg);
    const id = args._[0];
    stageIndex(cfg, id);
    if (!args.event) throw new SdlcError('Give an --event, e.g. --event "clarification round 1"');
    addEvent(state, id, args.event, 'orchestrator', args.notes || '');
    save(root, cfg, state);
    return state;
  },

  validate(root, cfg, args) {
    const state = requireFeature(root, cfg);
    const ids = args._[0] ? [args._[0]] : cfg.stages.filter((s) => state.stages[s.id].status !== STATUS.NOT_STARTED).map((s) => s.id);
    let bad = 0;
    for (const id of ids) {
      const problems = validateArtifact(root, cfg, state, id);
      console.log(problems.length ? `✗ ${id}\n  - ${problems.join('\n  - ')}` : `✓ ${id}`);
      bad += problems.length;
    }
    if (bad) throw new SdlcError('Validation failed.');
    return null;
  },

  status(root, cfg) {
    return requireFeature(root, cfg);
  },

  'pr-body'(root, cfg) {
    const state = requireFeature(root, cfg);
    const art = artifactPath(root, cfg, state.featureId, 'pull-request');
    if (!fs.existsSync(art)) throw new SdlcError('pr-description.md does not exist yet.');
    const out = path.join(root, '.git', 'PR_BODY.md');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, stripFrontMatter(fs.readFileSync(art, 'utf8')).replace(/^# .*\r?\n+/, ''));
    console.log(`PR body written to .git/PR_BODY.md`);
    return null;
  },
};

// ───────────────────────────── terminal output ─────────────────────────────

function printBoard(cfg, state, onlyStage) {
  const icon = { [STATUS.NOT_STARTED]: '○', [STATUS.IN_PROGRESS]: '◐', [STATUS.AWAITING]: '⏳', [STATUS.CHANGES]: '↺', [STATUS.APPROVED]: '✔' };
  const approved = cfg.stages.filter((s) => state.stages[s.id].status === STATUS.APPROVED).length;
  const lines = [`SDLC ${state.featureId}: ${state.title}   [${approved}/${cfg.stages.length} approved]`, ''];
  cfg.stages.forEach((st, i) => {
    if (onlyStage && st.id !== onlyStage) return;
    const s = state.stages[st.id];
    lines.push(`${icon[s.status]} ${i + 1}. ${st.title.padEnd(24)} ${s.status.padEnd(18)} iter ${s.iteration}  ${s.artifactStatus || ''}`);
  });
  lines.push('', `Next: ${nextAction(cfg, state).replace(/`/g, '')}`);
  const width = Math.max(...lines.map((l) => l.length)) + 2;
  console.log(`┌${'─'.repeat(width)}┐`);
  for (const l of lines) console.log(`│ ${l.padEnd(width - 1)}│`);
  console.log(`└${'─'.repeat(width)}┘`);
}

function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) args[key] = true;
      else { args[key] = next; i++; }
    } else args._.push(a);
  }
  return args;
}

function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  if (!cmd || !commands[cmd]) {
    console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(2, 30).map((l) => l.replace(/^ \*\/?\s?/, '')).join('\n'));
    process.exit(cmd ? 1 : 0);
  }
  const root = findRoot();
  const cfg = loadConfig(root);
  const args = parseArgs(rest);
  try {
    const state = commands[cmd](root, cfg, args);
    if (state) printBoard(cfg, state, cmd === 'status' ? args._[0] : null);
  } catch (e) {
    if (e instanceof SdlcError) {
      console.error(`✗ ${e.message}`);
      process.exit(e.exitCode);
    }
    throw e;
  }
}

// When required by a hook script, only share the helpers (don't run a command).
module.exports = { STATUS, OPEN_STATUSES, findRoot, loadConfig, activeFeature, readState, currentStage, approvalFile, blockedPromptFile, stageFolderName };

if (require.main === module) main();
