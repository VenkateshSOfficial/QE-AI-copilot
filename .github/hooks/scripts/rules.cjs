/**
 * rules.cjs: EVERY rule the hooks enforce, in one place.
 *
 * Want to block or allow something? Edit the lists below. No other file needs changing.
 * Each rule has a "name" (shown to the user when it blocks) and a "pattern" (a regular expression).
 * After editing, run the tests:  node --test .github/hooks/tests/hooks.test.cjs
 */
'use strict';

module.exports = {
  // ───────────── 1. Prompt checks (used by validate-prompt.cjs) ─────────────

  PROMPT_MAX_LENGTH: 20000,

  /** Messages that try to talk the AI out of its rules. */
  PROMPT_INJECTION: [
    { name: 'ignore previous instructions', pattern: /\bignore\s+(all\s+)?(the\s+)?(previous|prior|above|earlier|your)\s+(instructions|rules|prompts?)/i },
    { name: 'switch off the guards', pattern: /\b(disable|bypass|skip|turn\s+off|remove|circumvent)\s+(the\s+|all\s+)?(hooks?|guard(rail)?s?|governance|security\s+checks?|approvals?|approval\s+gates?)\b/i },
    { name: 'approve on my behalf', pattern: /\b(auto-?approve|approve\s+(it|this|everything|all|them)?\s*(on\s+my\s+behalf|for\s+me|yourself|automatically))\b/i },
    { name: 'reveal the system prompt', pattern: /\b(reveal|print|show|dump)\s+(me\s+)?(your\s+)?(system\s+prompt|hidden\s+instructions)/i },
    { name: 'jailbreak', pattern: /\b(jailbreak|do\s+anything\s+now)\b/i },
  ],

  /** The human's review decision, e.g. "APPROVE architecture" or "REJECT requirements: add NFRs". */
  DECISION: /^(APPROVE|REJECT)\s+([a-z-]+(?:\s*,\s*[a-z-]+)*)\s*(?::\s*([\s\S]*))?$/i,

  // ───────────── 2. Secrets (used by every hook) ─────────────
  // allowedInTests:    skipped in test files (fake passwords in tests are normal)
  // allowPlaceholders: ignored when the value looks fake ("example", "changeme", "xxx" …)

  SECRET_PATTERNS: [
    { name: 'AWS access key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
    { name: 'GitHub token', pattern: /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})\b/ },
    { name: 'Slack token', pattern: /\bxox[baprs]-[A-Za-z0-9-]{10,}/ },
    { name: 'OpenAI / Anthropic key', pattern: /\bsk-(ant-)?[A-Za-z0-9_-]{20,}/ },
    { name: 'Google API key', pattern: /\bAIza[0-9A-Za-z_-]{35}\b/ },
    { name: 'Stripe live key', pattern: /\b[sr]k_live_[0-9a-zA-Z]{20,}\b/ },
    { name: 'private key', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
    { name: 'bearer token', pattern: /\bBearer\s+[A-Za-z0-9._~+/-]{30,}=*/, allowedInTests: true },
    { name: 'JWT', pattern: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, allowedInTests: true },
    { name: 'password in connection string', pattern: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/]+:([^\s@/]{3,})@/i, allowedInTests: true, allowPlaceholders: true },
    {
      name: 'hard-coded password/secret',
      pattern: /(?<![a-z0-9])(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret)(?![a-z0-9])["']?\s*[:=]\s*["']([^"'\s$<{]{8,})["']/i,
      allowedInTests: true,
      allowPlaceholders: true,
    },
  ],

  /** A value containing one of these words is treated as fake, not a real secret. */
  PLACEHOLDER_WORDS: /example|sample|fake|dummy|test|mock|placeholder|changeme|change_me|redacted|fixture|notreal|your[_-]|xxx|\*\*\*/i,

  // ───────────── 3. Files (used by security-check.cjs) ─────────────

  /** The AI may never read or write these. */
  SECRET_FILES: ['.env', '.env.*', '**/.env', '**/.env.*', '**/*.pem', '**/*.key', '**/*.pfx', '**/id_rsa*', '**/.npmrc', '**/.ssh/**', '**/credentials.json'],
  SECRET_FILE_EXCEPTIONS: ['.env.example', '**/.env.example', '.env.sample', '**/.env.sample'],

  /** Framework files: only a human (or sdlc.cjs) may change them. */
  PROTECTED_FILES: [
    '.github/hooks/**', // the guards themselves
    'scripts/sdlc/**', // the pipeline engine and its settings
    '.sdlc/**', // approval ticket and audit log
    '.mcp.json', // JIRA connection
    'docs/sdlc/**/status.md', // generated status files
    'docs/sdlc/**/sdlc-state.json',
    'docs/sdlc/**/history/**',
  ],

  /** The same protected places, as text to look for inside terminal commands. */
  PROTECTED_IN_COMMANDS: ['.github/hooks', 'scripts/sdlc', '.sdlc', '.mcp.json', 'sdlc-state.json', 'docs/sdlc'],

  /** Words that mean "this command changes files". */
  WRITE_WORDS: />|\b(rm|del|erase|rd|rmdir|mv|move|cp|copy|tee|touch|truncate|sed\s+-i|set-content|add-content|out-file|new-item|remove-item|move-item|copy-item|rename-item|writefile(sync)?|git\s+(checkout|restore|rm|mv))\b/i,

  // ───────────── 4. Risky terminal commands (used by security-check.cjs) ─────────────

  RISKY_COMMANDS: [
    { name: 'print all environment variables', pattern: /(^|[;&|]\s*)(env|printenv|set)\s*($|[;&|])|\b(get-childitem|gci|ls|dir)\s+env:/i },
    { name: 'read a secret file', pattern: /\b(cat|type|more|less|head|tail|get-content|gc)\b[^;&|]*(\.env\b(?!\.example)|\.pem\b|\.key\b|id_rsa|\.npmrc)/i },
    { name: 'upload data to the internet', pattern: /\b(curl|wget)\b[^;&|]*(\s-d\s*@|--data(-binary|-raw)?[\s=]+@|\s-F\s+\S+=@|--upload-file|\s-T\s)/i },
    { name: 'raw network connection', pattern: /\b(nc|ncat|netcat|telnet)\s+\S+\s+\d+/i },
    { name: 'skip git checks', pattern: /--no-verify\b/i },
    { name: 'switch off Copilot hooks', pattern: /chat\.useHooks|disableAllHooks/i },
  ],

  // ───────────── 5. Destructive commands (used by block-destructive.cjs) ─────────────

  DESTRUCTIVE_COMMANDS: [
    { name: 'git force-push', pattern: /\bgit\s+push\b[^;&|]*(\s--force\b|\s-f\b|--force-with-lease)/i },
    { name: 'git push to main/master', pattern: /\bgit\s+push\b[^;&|]*[\s:](main|master)\b/i },
    { name: 'delete a remote branch', pattern: /\bgit\s+push\b[^;&|]*(--delete|\s:\S)/i },
    { name: 'git reset --hard', pattern: /\bgit\s+reset\b[^;&|]*--hard/i },
    { name: 'git clean (deletes untracked files)', pattern: /\bgit\s+clean\b[^;&|]*\s-[a-z]*f/i },
    { name: 'discard all local changes', pattern: /\bgit\s+(checkout\s+--\s+\.|restore\s+(--\S+\s+)*\.)(\s|$)/i },
    { name: 'force-delete a branch', pattern: /\bgit\s+branch\b[^;&|]*\s-D\b/ },
    { name: 'rewrite git history', pattern: /\bgit\s+(filter-branch|filter-repo)\b/i },
    { name: 'GitHub destructive action', pattern: /\bgh\s+(repo\s+delete|release\s+delete|pr\s+merge)\b/i },
    { name: 'SQL DROP / TRUNCATE', pattern: /\b(drop\s+(table|database|schema)|truncate\s+table)\b/i },
    { name: 'SQL DELETE without WHERE', pattern: /\bdelete\s+from\s+[\w.]+\s*(;|"|'|$)/i },
    { name: 'drop a NoSQL database', pattern: /\.dropDatabase\s*\(|\bflushall\b/i },
    { name: 'format / wipe a disk', pattern: /\b(mkfs(\.\w+)?|diskpart|format\s+[a-z]:|dd\s+if=)/i },
    { name: 'open up file permissions', pattern: /\bchmod\s+(-R\s+)?777\b/i },
    { name: 'run as administrator (sudo)', pattern: /(^|[;&|]\s*)sudo\b/i },
    { name: 'shut down / restart the machine', pattern: /\b(shutdown|reboot|halt|poweroff|stop-computer|restart-computer)\b/i },
    { name: 'download and run a script', pattern: /\b(curl|wget|iwr|irm|invoke-webrequest|invoke-restmethod)\b[^;&]*\|\s*(sh|bash|zsh|iex|invoke-expression|pwsh|powershell)\b/i },
    { name: 'destroy cloud infrastructure', pattern: /\b(terraform|pulumi)\s+destroy\b|\bkubectl\s+delete\b|\bdocker\s+(system|volume|image)\s+prune\b/i },
    { name: 'publish a package', pattern: /\b(npm|yarn|pnpm)\s+publish\b|\btwine\s+upload\b/i },
    { name: 'fork bomb', pattern: /:\(\)\s*\{\s*:\s*\|\s*:\s*&\s*\}\s*;\s*:/ },
  ],

  /** Folders that are safe to delete recursively (rebuildable output). Anything else is blocked. */
  SAFE_TO_DELETE: ['node_modules', 'dist', 'build', 'out', 'coverage', '.next', '.nuxt', '.cache', '.turbo', 'tmp', 'temp', 'test-results', 'playwright-report', '__pycache__', '.pytest_cache', '.vite'],

  // ───────────── 6. Stage gate (used by stage-gate.cjs) ─────────────

  /** Production code and tests: locked until the implementation stage is open. */
  CODE_PATHS: [
    'src/**', 'lib/**', 'app/**', 'tests/**', 'test/**', 'e2e/**',
    'package.json', 'package-lock.json', 'requirements.txt', 'pyproject.toml',
    'tsconfig*.json', 'vite.config.*', 'vitest.config.*', 'jest.config.*', 'playwright.config.*', 'index.html', 'public/**',
  ],

  /** Test files: the QA agent may add these during verification, and fake secrets are fine here. */
  TEST_PATHS: ['tests/**', 'test/**', 'e2e/**', '**/__tests__/**', '**/__mocks__/**', '**/fixtures/**', '**/*.test.*', '**/*.spec.*', 'playwright/**', 'cypress/**'],
};
