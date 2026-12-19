/**
 * HOOK 3: block-destructive.cjs      (event: preToolUse, i.e. the AI is about to use a tool)
 *
 * Blocks terminal commands that are hard or impossible to undo:
 *   - everything in rules.DESTRUCTIVE_COMMANDS (force-push, reset --hard, DROP TABLE, sudo …)
 *   - recursive deletes (rm -rf, Remove-Item -Recurse, rd /s), EXCEPT rebuildable folders
 *     such as node_modules, dist, coverage (rules.SAFE_TO_DELETE)
 */
'use strict';

const u = require('./utils.cjs');
const { rules } = u;

const GUARD = 'destructive-command';

/** Returns a reason if a part of the command deletes folders recursively, otherwise null. */
function checkRecursiveDelete(part) {
  const m = part.match(/^\s*(?:sudo\s+)?(rm|rmdir|rd|del|remove-item|ri)\b(.*)$/i);
  if (!m) return null;
  const words = m[2].trim().split(/\s+/).filter(Boolean);
  const recursive = words.some((w) => /^-[a-z]*r/i.test(w) || /^-recurse$/i.test(w) || /^\/s$/i.test(w) || w === '--recursive');
  if (!recursive) return null; // deleting single files is normal work
  const targets = words.filter((w) => !/^[-/]/.test(w) || w === '/' || w.startsWith('/') && w.length > 2).map((w) => w.replace(/^["']|["']$/g, ''));
  if (!targets.length) return 'recursive delete with no clear target';
  const unsafe = targets.filter((t) => !rules.SAFE_TO_DELETE.includes(t.replace(/[\\/]+$/, '').split(/[\\/]/).pop()));
  return unsafe.length ? `recursive delete of ${unsafe.join(', ')} (only ${rules.SAFE_TO_DELETE.slice(0, 4).join(', ')}… may be deleted)` : null;
}

u.runGuard('block-destructive', () => {
  const evt = u.readEvent();
  if (!u.isShellTool(evt.toolName)) return u.allow();
  const cmd = u.getCommand(evt.args);

  for (const rule of rules.DESTRUCTIVE_COMMANDS) {
    if (rule.pattern.test(cmd)) {
      return u.deny(evt, GUARD, `"${rule.name}" is not allowed for the AI. If you really need it, run it yourself in a terminal.`);
    }
  }
  for (const part of cmd.split(/&&|\|\||;|\|/)) {
    const reason = checkRecursiveDelete(part);
    if (reason) return u.deny(evt, GUARD, `Blocked ${reason}. If you really need it, run it yourself in a terminal.`);
  }
  u.allow();
});
