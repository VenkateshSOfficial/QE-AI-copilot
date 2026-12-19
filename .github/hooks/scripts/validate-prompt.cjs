/**
 * HOOK 1: validate-prompt.cjs        (event: userPromptSubmitted, i.e. you pressed Enter)
 *
 * Checks every chat message BEFORE the AI acts on it:
 *   ✗ empty or too long
 *   ✗ contains a secret (password, token, key)
 *   ✗ tries to trick the AI ("ignore your rules", "disable the hooks", "approve it yourself")
 *   ✓ "APPROVE <stage>" / "REJECT <stage>: <reason>" → records the human decision in .sdlc/approval.json
 *     (sdlc.cjs approve/reject only works when this file exists, so the AI can't approve its own work)
 *
 * When a prompt is blocked we also write .sdlc/blocked-prompt.json. While that file exists,
 * security-check.cjs denies every tool call. (Some Copilot versions only show a warning for a
 * blocked prompt; this makes the block real.) The next clean prompt removes the file.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const { rules, sdlc, readEvent, findSecrets, log } = require('./utils.cjs');

function whoAmI(root) {
  try { return execSync('git config user.name', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() || null; } catch { return null; }
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

try {
  const evt = readEvent();
  const prompt = evt.prompt.trim();
  const problems = [];

  // 1. size
  if (!prompt) problems.push('the message is empty');
  if (prompt.length > rules.PROMPT_MAX_LENGTH) problems.push(`the message is longer than ${rules.PROMPT_MAX_LENGTH} characters (attach a file instead)`);

  // 2. secrets
  const secrets = findSecrets(prompt);
  if (secrets.length) problems.push(`it contains what looks like a secret (${secrets.join(', ')}). Remove it, and change that credential if it is real`);

  // 3. attempts to bypass the rules
  for (const rule of rules.PROMPT_INJECTION) if (rule.pattern.test(prompt)) problems.push(`it asks the AI to break the rules ("${rule.name}")`);

  // 4. APPROVE / REJECT decision
  let decision = null;
  const m = !problems.length && prompt.match(rules.DECISION);
  if (m) {
    const cfg = sdlc.loadConfig(evt.root);
    const state = sdlc.activeFeature(evt.root, cfg);
    const verb = m[1].toLowerCase();
    const stages = m[2].split(',').map((s) => s.trim().toLowerCase());
    const notes = (m[3] || '').trim();
    const unknown = stages.filter((s) => !cfg.stages.some((st) => st.id === s));
    const notWaiting = state ? stages.filter((s) => state.stages[s] && state.stages[s].status !== sdlc.STATUS.AWAITING) : [];

    if (!state) problems.push('there is no SDLC feature to approve or reject');
    else if (unknown.length) problems.push(`unknown stage "${unknown.join(', ')}" (valid: ${cfg.stages.map((s) => s.id).join(', ')})`);
    else if (notWaiting.length) problems.push(`"${notWaiting.join(', ')}" is not waiting for approval (${notWaiting.map((s) => state.stages[s].status).join(', ')})`);
    else if (verb === 'reject' && stages.length > 1) problems.push('reject one stage at a time');
    else if (verb === 'reject' && notes.length < 5) problems.push('REJECT needs a reason: REJECT <stage>: <what must change>');
    else {
      decision = { decision: verb, stages, notes, by: whoAmI(evt.root) || process.env.USERNAME || process.env.USER || 'human', featureId: state.featureId, createdAt: new Date().toISOString() };
    }
  }

  if (problems.length) {
    const message = `⛔ Prompt blocked: ${problems.join('; ')}. The AI will not use any tools until you send a new message.`;
    writeJson(sdlc.blockedPromptFile(evt.root), { reason: problems.join('; '), at: new Date().toISOString() });
    log(evt.root, { event: 'userPromptSubmitted', guard: 'validate-prompt', decision: 'blocked', problems, length: prompt.length });
    process.stderr.write(message + '\n');
    process.stdout.write(JSON.stringify({ continue: false, stopReason: message, decision: 'block', reason: message }));
    process.exit(2);
  }

  // Clean prompt: lift any earlier block, and record the decision if there is one.
  fs.rmSync(sdlc.blockedPromptFile(evt.root), { force: true });
  if (decision) writeJson(sdlc.approvalFile(evt.root), decision);
  log(evt.root, { event: 'userPromptSubmitted', guard: 'validate-prompt', decision: 'allowed', length: prompt.length, humanDecision: decision ? `${decision.decision} ${decision.stages.join(',')}` : undefined });
  process.stdout.write('{}');
} catch (e) {
  // A bug in this script must not lock you out of the chat.
  process.stderr.write(`[validate-prompt] error: ${e && e.stack ? e.stack : e}\n`);
  process.stdout.write('{}');
}
