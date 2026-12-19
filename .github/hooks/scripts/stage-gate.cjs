/**
 * HOOK 4: stage-gate.cjs             (event: preToolUse, i.e. the AI is about to edit a file)
 *
 * Makes the AI follow the stage order:
 *   - A stage document (e.g. architecture.md) can be edited only while that stage is open
 *     (In Progress or Changes Requested). Approved documents are frozen.
 *   - Code (rules.CODE_PATHS) can be edited only while the implementation stage is open.
 *     During verification, the QA agent may add test files (rules.TEST_PATHS).
 *   - If no SDLC feature has been started yet, nothing is locked (normal Copilot use).
 */
'use strict';

const u = require('./utils.cjs');
const { rules, sdlc } = u;

const GUARD = 'stage-gate';

u.runGuard('stage-gate', () => {
  const evt = u.readEvent();
  if (!u.isWriteTool(evt.toolName)) return u.allow();

  const cfg = sdlc.loadConfig(evt.root);
  const active = sdlc.activeFeature(evt.root, cfg);
  if (!active) return u.allow();

  const isOpen = (state, id) => sdlc.OPEN_STATUSES.includes(state.stages[id].status);
  const root = cfg.artifactRoot.replace(/\\/g, '/');

  for (const file of u.getPaths(evt.args).map((p) => u.toRepoPath(evt.root, p))) {
    // Stage document:  docs/sdlc/<FEATURE>/<NN-stage>/<artifact>.md
    const m = file.match(new RegExp(`^${root}/([^/]+)/\\d\\d-([a-z-]+)/([^/]+)$`, 'i'));
    if (m) {
      const [, featureId, stageId, name] = m;
      const stage = cfg.stages.find((s) => s.id === stageId);
      const state = sdlc.readState(evt.root, cfg, featureId);
      if (stage && state && name === stage.artifact && !isOpen(state, stageId)) {
        return u.deny(evt, GUARD, `${name} is "${state.stages[stageId].status}" and cannot be edited now. ` +
          (state.stages[stageId].status === sdlc.STATUS.APPROVED
            ? `To change it, the orchestrator must run: node scripts/sdlc/sdlc.cjs revise ${stageId} --reason "..."`
            : `It can be edited only while the stage is In Progress or Changes Requested.`));
      }
      continue;
    }

    // Code and tests
    if (u.matchesAny(file, rules.CODE_PATHS) || u.matchesAny(file, rules.TEST_PATHS)) {
      if (isOpen(active, 'implementation')) continue;
      if (isOpen(active, 'verification') && u.matchesAny(file, rules.TEST_PATHS)) continue;
      const cur = sdlc.currentStage(cfg, active);
      return u.deny(evt, GUARD, `Code is locked. ${file} can be changed only while the implementation stage is open ` +
        `(tests also during verification). Current stage: ${cur ? `${cur.id} (${active.stages[cur.id].status})` : 'all stages approved'}.`);
    }
  }
  u.allow();
});
