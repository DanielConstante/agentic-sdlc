'use strict';
/** The decisions, separate from the hook plumbing so they can be tested directly. */
const fs = require('fs');
const path = require('path');
const { parse, gitCalls, heredocBodies } = require('./shell');
const { git, branch, hasCommits, paths } = require('./git');
const { load } = require('./config');
const { activeSpec } = require('./trace');

const globToRegex = (g) => new RegExp(`^${g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*').replace(/\?/g, '[^/]')}$`);
/** Later patterns win; "!" re-allows. A pattern with no slash matches the file name anywhere. */
function matches(file, patterns) {
  let hit = false;
  patterns.forEach((p) => {
    const negate = p.startsWith('!');
    const glob = negate ? p.slice(1) : p;
    if (globToRegex(glob).test(glob.includes('/') ? file : path.posix.basename(file))) hit = !negate;
  });
  return hit;
}

const SECRETS = [
  ['AWS access key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})\b/],
  ['Slack token', /\bxox[abprs]-[A-Za-z0-9-]{20,}/],
  ['Stripe live key', /\b[sr]k_live_[A-Za-z0-9]{20,}/],
  ['Anthropic key', /\bsk-ant-[A-Za-z0-9_-]{20,}/],
  ['SendGrid key', /\bSG\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{30,}/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['private key', /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/],
  ['database URL with a password', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s:/@'"]+:[^\s@'"$<{]{6,}@(?!localhost|127\.0\.0\.1)/],
];
function secretsIn(diff) {
  const found = [];
  let file = '';
  diff.split(/\r?\n/).forEach((l) => {
    if (l.startsWith('+++ ')) { file = l.slice(4).replace(/^b\//, ''); return; }
    if (!l.startsWith('+')) return;
    SECRETS.forEach(([name, re]) => { if (re.test(l)) found.push(`${file}: ${name}`); });
  });
  return [...new Set(found)];
}

const VALUE_FLAGS = new Set(['-m', '--message', '-F', '--file', '-C', '-c', '--reuse-message', '--reedit-message', '--author', '--date', '-t', '--template', '--trailer', '--fixup', '--squash']);
function readCommit(args, raw) {
  const info = { messages: [], wide: false, dryRun: false };
  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--') { if (args[i + 1]) info.wide = true; break; }
    if (a.startsWith('--message=')) info.messages.push(a.slice(10));
    else if (a === '--dry-run') info.dryRun = true;
    else if (['--all', '--include', '--only'].includes(a)) info.wide = true;
    else if (VALUE_FLAGS.has(a)) { i += 1; if (a === '-m' || a === '--message') info.messages.push(args[i] || ''); }
    else if (/^-[A-Za-z]/.test(a)) {
      const m = a.indexOf('m');
      const flags = m > 0 ? a.slice(1, m) : a.slice(1);
      if (/[aio]/.test(flags)) info.wide = true;
      if (m > 0) { if (a.length > m + 1) info.messages.push(a.slice(m + 1)); else { i += 1; info.messages.push(args[i] || ''); } }
    } else if (!a.startsWith('-') && !/^\d*[<>]/.test(a)) info.wide = true;
  }
  let subject = info.messages.length ? info.messages[0].trim().split(/\r?\n/)[0] : null;
  if (subject !== null && /\$\(|`/.test(subject)) subject = (heredocBodies(raw)[0] || '').trim().split(/\r?\n/)[0] || null;
  return { ...info, subject };
}

function switchedBranch(call) {
  if (!['checkout', 'switch'].includes(call.sub) || call.args.includes('--')) return null;
  const make = call.args.findIndex((a) => ['-b', '-B', '-c', '-C'].includes(a));
  if (make >= 0) return call.args[make + 1] || null;
  const plain = call.args.filter((a) => !a.startsWith('-'));
  return plain.length === 1 ? plain[0] : null;
}

function qaProblem({ root, cfg }, appFiles) {
  const rel = `${cfg.paths.qa}/reports/LATEST.md`;
  const file = path.join(root, rel);
  if (!fs.existsSync(file)) return `there is no QA report (${rel})`;
  const first = fs.readFileSync(file, 'utf8').split(/\r?\n/)[0].trim();
  if (!/^OVERALL: PASS\b/.test(first)) return `the last QA report is not a pass: "${first}"`;
  const at = fs.statSync(file).mtimeMs;
  const newer = appFiles.filter((f) => { try { return fs.statSync(path.join(root, f)).mtimeMs > at; } catch { return false; } });
  return newer.length ? `these files changed after the last QA report: ${newer.join(', ')}` : null;
}

const ATTRIBUTION = /co-authored-by:[^\n]*(claude|anthropic|copilot|chatgpt|openai|gemini)|generated (with|by)[^\n]*(claude|copilot|chatgpt|gemini)|claude\.com\/claude-code/i;

/** Findings: { gate, mode, message, waiver }. The caller decides what a mode does. */
function checkGit(raw, cwd, ps = false) {
  const findings = [];
  const events = [];
  let project = null;
  const calls = gitCalls(raw, cwd, ps);
  const branches = new Map();
  let stagedHere = false;

  for (const call of calls) {
    const p = load(call.dir);
    if (!p) continue;
    const { cfg, root, errors } = p;
    const add = (gate, message, waiver) => {
      const mode = cfg.gates[gate] || 'block';
      if (mode === 'off') return;
      const usable = cfg.waivers === 'allow' ? waiver : undefined;
      if (usable && call.env[usable] === '1') { events.push({ event: 'gate_waived', rule: gate }); return; }
      findings.push({ gate, mode, message, waiver: usable });
    };
    const here = branches.get(root) ?? branch(call.dir);
    const moved = switchedBranch(call);
    if (moved) branches.set(root, moved);
    if (['add', 'rm', 'mv', 'stage', 'apply', 'restore', 'reset'].includes(call.sub)) stagedHere = true;
    if (call.sub !== 'commit' && call.sub !== 'push') continue;
    project = p;
    errors.forEach((e) => findings.push({ gate: 'config', mode: 'block', message: `${e}. Fix it, or run /agentic-sdlc:setup.` }));

    if (call.sub === 'push') { checkPush(call, here, cfg, add); continue; }

    const commit = readCommit(call.args, raw);
    if (commit.dryRun) continue;
    if (cfg.git.protectedBranches.includes(here) && hasCommits(call.dir)) {
      add('protectedBranches', `"${here}" is protected. Commit on a feature branch and open a pull request.`, 'ALLOW_PROTECTED_COMMIT');
    }
    if (stagedHere) {
      add('forbiddenFiles', 'staging and committing in one command hides the files from this check. Run git add first, then git commit as a separate command.');
    }
    const files = [...new Set([...paths(root, ['--cached']), ...(commit.wide ? paths(root, ['HEAD']) : [])])];
    const forbidden = files.filter((f) => matches(f, cfg.git.forbiddenFiles));
    if (forbidden.length) add('forbiddenFiles', `these files must not be committed: ${forbidden.join(', ')}`, 'ALLOW_FORBIDDEN_FILES');

    const diff = (git(root, ['diff', '--cached', '-U0', '--no-ext-diff', '--no-color']) || '') + (commit.wide ? git(root, ['diff', 'HEAD', '-U0', '--no-ext-diff', '--no-color']) || '' : '');
    const secrets = secretsIn(diff);
    if (secrets.length) add('secrets', `possible secrets in this commit: ${secrets.join('; ')}. Remove them, and rotate any that are real.`, 'ALLOW_SECRET_MATCH');

    const { subject } = commit;
    if (subject && cfg.git.commitTypes.length && !new RegExp(`^(${cfg.git.commitTypes.join('|')})(\\([^)]+\\))?!?: \\S`).test(subject) && !/^(Merge|Revert) /.test(subject)) {
      add('commitMessage', `"${subject}" needs a type, for example "fix: archive tab loads". Allowed: ${cfg.git.commitTypes.join(', ')}`);
    }
    if (cfg.git.aiAttribution === 'block' && ATTRIBUTION.test(raw)) add('commitMessage', 'this project does not allow AI attribution in commit messages.');

    const appFiles = files.filter((f) => cfg.appPaths.some((a) => f === a || f.startsWith(a.endsWith('/') ? a : `${a}/`)));
    if (appFiles.length) {
      const problem = qaProblem(p, appFiles);
      if (problem) add('qaReport', `${problem}. Run /agentic-sdlc:qa-page, then commit.`, 'ALLOW_NO_QA');
      if (appFiles.length >= cfg.gates.specFolderThreshold && !activeSpec(p)) add('specFolder', `${appFiles.length} app files and no active spec. Larger work belongs in /agentic-sdlc:sdlc.`);
    }
    events.push({ event: 'commit_attempt', files: files.length });
  }
  return { project, findings, events };
}

function checkPush(call, here, cfg, add) {
  const plain = [];
  let every = false;
  for (let i = 0; i < call.args.length; i += 1) {
    const a = call.args[i];
    if (a === '--dry-run' || a === '-n') return;
    if (a === '--all' || a === '--mirror' || a === '--branches') every = true;
    else if (['-o', '--push-option', '--receive-pack', '--exec'].includes(a)) i += 1;
    else if (!a.startsWith('-') && !/^\d*[<>]/.test(a)) plain.push(a);
  }
  const [remote, ...refs] = plain;
  if (remote && cfg.git.forbiddenRemotes.includes(remote)) add('protectedBranches', `pushing to the "${remote}" remote is not allowed in this project.`);
  const targets = every ? cfg.git.protectedBranches : (refs.length ? refs : [here]).map((r) => {
    const ref = r.replace(/^\+/, '');
    const to = ref.includes(':') ? ref.split(':').pop() : ref;
    return (to === 'HEAD' || to === '@' ? here : to).replace(/^refs\/heads\//, '');
  });
  const hit = [...new Set(targets.filter((t) => cfg.git.protectedBranches.includes(t)))];
  if (hit.length) add('protectedBranches', `direct push to ${hit.join(', ')}. Open a pull request instead.`, 'ALLOW_PROTECTED_PUSH');
}

const READERS = new Set(['select-string', 'get-content', 'write-output', 'write-host', 'sls', 'gc', 'type', 'grep', 'rg', 'cat', 'echo', 'printf', 'git', 'head', 'tail', 'less', 'more', 'sed', 'awk', 'ls', 'find', 'wc', 'diff', 'code']);
const SQL_CLIENTS = /\b(psql|mysql|mariadb|sqlite3|sqlcmd|mongosh?|dbconsole|cockroach|invoke-sqlcmd)\b/i;
const TASKS = [
  /\bdb:(seed|reset|drop|setup|purge|rollback|wipe|schema:load|truncate_all|migrate:(reset|undo:all))\b/,
  /\bmigrate:(fresh|reset|refresh|rollback)\b/,
  /\bprisma\s+migrate\s+reset\b/, /\bprisma\s+db\s+push\b.*--(force-reset|accept-data-loss)/,
  /\bmanage\.py\s+(flush|reset_db|sqlflush)\b/, /\bdropdb\b/, /\becto\.(drop|reset)\b/,
];
const ORM = /\b(truncate|delete_all|destroy_all|deleteMany\(\s*\)|dropDatabase|dropSchema|drop_table)\b/i;
const RUNNERS = /\b(rails|rake|runner|console|node|python3?|manage\.py|tinker|ts-node|tsx)\b/;
/** DELETE and UPDATE count only when no WHERE follows in the same statement. */
const sqlDanger = (sql) => sql.split(';').some((s) => /\btruncate\s+(table\s+)?["`\w]/i.test(s) || /\bdrop\s+(table|database|schema)\b/i.test(s) || /\bdropDatabase\b/.test(s)
  || (/\b(delete\s+from|update\s+["`\w.]+\s+set)\b/i.test(s) && !/\bwhere\b/i.test(s)));

function checkDatabase(raw, cwd, ps = false) {
  const project = load(cwd);
  if (!project || project.cfg.gates.destructiveDatabase === 'off') return { project, findings: [], events: [] };
  const cmds = parse(raw, ps);
  const waiver = project.cfg.waivers === 'allow' ? 'ALLOW_DB_DESTRUCTIVE' : undefined;
  let why = null;
  let waived = false;
  cmds.forEach((c) => {
    if (READERS.has(c.program)) return;
    let reason = null;
    if (TASKS.some((re) => re.test(c.text))) reason = 'it resets, seeds or drops a database';
    else if (SQL_CLIENTS.test(c.text) && sqlDanger(raw)) reason = 'it runs SQL that drops, empties or rewrites whole tables';
    else if (RUNNERS.test(c.text) && ORM.test(`${c.text}\n${heredocBodies(raw).join('\n')}`)) reason = 'it runs code that deletes every row';
    if (!reason) return;
    if (waiver && c.env[waiver] === '1') waived = true; else why = reason;
  });
  return {
    project,
    findings: why ? [{ gate: 'destructiveDatabase', mode: project.cfg.gates.destructiveDatabase, message: `${why}. Check which database this environment really points at.`, waiver }] : [],
    events: waived ? [{ event: 'gate_waived', rule: 'destructiveDatabase' }] : [],
  };
}

module.exports = { checkGit, checkDatabase, matches, secretsIn, readCommit };
