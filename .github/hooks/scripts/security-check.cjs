/**
 * HOOK 2: security-check.cjs         (event: preToolUse, i.e. the AI is about to use a tool)
 *
 * Blocks the tool call when:
 *   1. your last prompt was blocked (see validate-prompt.cjs)
 *   2. it reads or writes a secret file (.env, *.pem, id_rsa …)
 *   3. it writes to a framework file (hooks, sdlc engine, status files, approval ticket)
 *   4. it writes a secret into a file (fake passwords in TEST files are allowed)
 *   5. it runs a risky terminal command (print env vars, upload data, --no-verify …)
 *   6. a terminal command changes framework files (only `node scripts/sdlc/sdlc.cjs` may)
 */
'use strict';

const fs = require('fs');
const u = require('./utils.cjs');
const { rules } = u;

const GUARD = 'security';
const SDLC_CLI = /^\s*node\s+["']?(\.\/)?scripts\/sdlc\/sdlc\.cjs["']?(\s|$)/i;

u.runGuard('security-check', () => {
  const evt = u.readEvent();

  // 1. Last prompt was blocked → no tools at all.
  const blocked = u.sdlc.blockedPromptFile(evt.root);
  if (fs.existsSync(blocked)) {
    const why = JSON.parse(fs.readFileSync(blocked, 'utf8')).reason;
    return u.deny(evt, GUARD, `Your last prompt was blocked (${why}). Send a new message first.`);
  }

  const writing = u.isWriteTool(evt.toolName);
  const files = u.getPaths(evt.args).map((p) => u.toRepoPath(evt.root, p));

  for (const f of files) {
    // 2. Secret files
    if (u.matchesAny(f, rules.SECRET_FILES) && !u.matchesAny(f, rules.SECRET_FILE_EXCEPTIONS)) {
      return u.deny(evt, GUARD, `${f} is a secret file. The AI may not read or change it.`);
    }
    // 3. Framework files
    if (writing && u.matchesAny(f, rules.PROTECTED_FILES)) {
      return u.deny(evt, GUARD, `${f} belongs to the SDLC framework. Only a human or "node scripts/sdlc/sdlc.cjs" may change it.`);
    }
  }

  // 4. Secrets inside written content
  if (writing) {
    const inTestFile = files.length > 0 && files.every((f) => u.matchesAny(f, rules.TEST_PATHS));
    const hits = u.findSecrets(u.getWrittenText(evt.args), { inTestFile });
    if (hits.length) {
      return u.deny(evt, GUARD, `Secret found in ${files.join(', ') || 'the content'} (${hits.join(', ')}). ` +
        'Load real secrets from environment variables. Fake test passwords are allowed only in test files (tests/**, *.test.*, *.spec.*, e2e/**).');
    }
  }

  // 5 + 6. Terminal commands
  if (u.isShellTool(evt.toolName)) {
    const cmd = u.getCommand(evt.args);
    for (const rule of rules.RISKY_COMMANDS) {
      if (rule.pattern.test(cmd)) return u.deny(evt, GUARD, `Command blocked: ${rule.name}.`);
    }
    const secrets = u.findSecrets(cmd);
    if (secrets.length) return u.deny(evt, GUARD, `The command contains a secret (${secrets.join(', ')}).`);

    // Check each part of a chained command (a && b ; c | d) on its own.
    for (const part of cmd.replace(/\\/g, '/').split(/&&|\|\||;|\|/)) {
      if (SDLC_CLI.test(part) && !/>/.test(part)) continue; // the pipeline engine is allowed
      const touchesFramework = rules.PROTECTED_IN_COMMANDS.some((p) => part.includes(p));
      if (touchesFramework && (rules.WRITE_WORDS.test(part) || part.includes('.sdlc'))) {
        return u.deny(evt, GUARD, `"${part.trim()}" would change SDLC framework files. Use "node scripts/sdlc/sdlc.cjs …" instead.`);
      }
    }
  }

  u.allow();
});
