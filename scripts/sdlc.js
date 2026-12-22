#!/usr/bin/env node
'use strict';
/** node sdlc.js init [--mode=light|standard|strict] [--rules] [--github] | doctor | report. Never overwrites a file. */
const fs = require('fs');
const path = require('path');
const { DEFAULTS, MODE_SETTINGS, load } = require('./lib/config');
const { git, lines, branch } = require('./lib/git');

const PLUGIN = path.resolve(__dirname, '..');
const cwd = process.cwd();
const exists = (f) => fs.existsSync(path.join(cwd, f));

function put(rel, content) {
  const file = path.join(cwd, rel);
  if (fs.existsSync(file)) { console.log(`kept     ${rel}`); return; }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  console.log(`created  ${rel}`);
}

/** Suggest commands from files that are really there. Anything unknown stays blank. */
function detect() {
  const commands = { ...DEFAULTS.commands };
  const appPaths = ['src/', 'app/', 'lib/', 'pages/', 'components/', 'server/', 'packages/', 'cmd/', 'internal/'].filter(exists);
  if (exists('package.json')) {
    const pkg = JSON.parse(fs.readFileSync(path.join(cwd, 'package.json'), 'utf8'));
    const deps = { ...pkg.dependencies, ...pkg.devDependencies };
    const pm = exists('pnpm-lock.yaml') ? 'pnpm' : exists('yarn.lock') ? 'yarn' : exists('bun.lockb') || exists('bun.lock') ? 'bun' : 'npm';
    const run = (names) => { const n = names.find((s) => pkg.scripts && pkg.scripts[s]); return n ? `${pm} run ${n}` : ''; };
    commands.install = pm === 'npm' ? 'npm ci' : `${pm} install --frozen-lockfile`;
    commands.start = run(['dev', 'start']);
    commands.lint = run(['lint']);
    commands.test = run(['test']);
    commands.build = run(['build']);
    commands.typecheck = run(['typecheck', 'type-check']) || (deps.typescript ? 'npx tsc --noEmit --pretty false' : '');
    if (deps.vitest) commands.testRelated = 'npx vitest related --run';
    else if (deps.jest) commands.testRelated = 'npx jest --findRelatedTests';
    if (deps['@playwright/test']) commands.e2e = 'npx playwright test';
    if (pm === 'npm') commands.dependencyAudit = 'npm audit --omit=dev --audit-level=high';
  }
  if (exists('Gemfile')) {
    const gems = fs.readFileSync(path.join(cwd, 'Gemfile'), 'utf8');
    commands.install = commands.install ? `bundle install && ${commands.install}` : 'bundle install';
    if (/rspec/.test(gems)) commands.test = commands.test ? `bundle exec rspec && ${commands.test}` : 'bundle exec rspec';
    if (/rubocop/.test(gems)) commands.lint = commands.lint ? `bundle exec rubocop && ${commands.lint}` : 'bundle exec rubocop';
    if (/brakeman/.test(gems)) commands.staticSecurity = 'bundle exec brakeman -q';
  }
  if (!exists('package.json') && exists('go.mod')) Object.assign(commands, { test: 'go test ./...', typecheck: 'go build ./...', lint: 'go vet ./...' });
  if (!exists('package.json') && (exists('pyproject.toml') || exists('requirements.txt'))) {
    const text = ['pyproject.toml', 'requirements.txt'].filter(exists).map((f) => fs.readFileSync(path.join(cwd, f), 'utf8')).join('\n');
    if (/pytest/.test(text)) commands.test = 'pytest';
    if (/ruff/.test(text)) commands.lint = 'ruff check .';
    if (/mypy/.test(text)) commands.typecheck = 'mypy .';
  }
  return { commands, appPaths: appPaths.length ? appPaths : DEFAULTS.appPaths };
}

function init(flags) {
  const asked = (flags.find((f) => f.startsWith('--mode=')) || '--mode=standard').slice(7);
  if (!Object.prototype.hasOwnProperty.call(MODE_SETTINGS, asked)) { console.error(`mode must be ${Object.keys(MODE_SETTINGS).join(', ')}`); return 1; }
  const found = detect();
  // gates and waivers come from the mode, so they are written only when a project changes one.
  const { version, mode: _mode, gates: _gates, waivers: _waivers, ...rest } = DEFAULTS;
  put('.sdlc/config.json', `${JSON.stringify({ $schema: 'https://raw.githubusercontent.com/DanielConstante/agentic-sdlc/main/templates/config.schema.json', version, mode: asked, ...rest, ...found }, null, 2)}\n`);
  put('.sdlc/.gitignore', 'cache/\nsessions/\ntrace.jsonl\nqa/reports/\nspecs/.active\n');
  put('.sdlc/tasks/backlog.yml', fs.readFileSync(path.join(PLUGIN, 'templates/backlog.yml'), 'utf8'));
  put('.sdlc/qa/_TEMPLATE.md', fs.readFileSync(path.join(PLUGIN, 'templates/qa-matrix.md'), 'utf8'));
  put('.sdlc/specs/README.md', 'One folder per piece of work: brief, requirements, design, tasks and progress.\n');
  if (flags.includes('--rules')) fs.readdirSync(path.join(PLUGIN, 'rules')).forEach((f) => put(`.claude/rules/agentic-sdlc/${f}`, fs.readFileSync(path.join(PLUGIN, 'rules', f), 'utf8')));
  if (flags.includes('--github')) {
    put('.github/workflows/branch-flow.yml', fs.readFileSync(path.join(PLUGIN, 'templates/github/branch-flow.yml'), 'utf8'));
    put('.github/pull_request_template.md', fs.readFileSync(path.join(PLUGIN, 'templates/github/pull_request_template.md'), 'utf8'));
  }
  return 0;
}

function doctor() {
  const p = load(cwd);
  if (!p) { console.log('FAIL  no .sdlc/config.json here. Run /agentic-sdlc:setup.'); return 1; }
  let bad = 0;
  const row = (ok, text) => { if (ok === false) bad += 1; console.log(`${ok === null ? 'NOTE' : ok ? 'OK  ' : 'FAIL'}  ${text}`); };
  row(p.errors.length === 0, p.errors.length ? p.errors.join('; ') : `config is valid, mode is ${p.cfg.mode}`);
  Object.entries(p.cfg.gates).forEach(([k, v]) => console.log(`      ${k}: ${v}`));
  row(Number(process.versions.node.split('.')[0]) >= 18, `Node ${process.versions.node}`);
  row(git(p.root, ['rev-parse', '--git-dir']) !== null, 'inside a git repository');
  Object.entries(p.cfg.commands).forEach(([k, v]) => { if (!v) row(null, `commands.${k} is blank: its checks will be reported as SKIPPED`); });
  Object.entries(p.cfg.environments).forEach(([name, e]) => {
    const there = [`refs/heads/${e.branch}`, `refs/remotes/origin/${e.branch}`].some((r) => git(p.root, ['rev-parse', '--verify', '-q', r]) !== null);
    row(there ? true : null, `${name} branch "${e.branch}" ${there ? 'exists' : 'does not exist yet'}`);
  });
  if (!p.cfg.userTypes.length) row(null, 'userTypes is empty: browser checks run signed out only');
  return bad ? 1 : 0;
}

/** Counts from the local record, for /agentic-sdlc:governance-audit. */
function report() {
  const p = load(cwd);
  if (!p) return doctor();
  const file = path.join(p.root, p.cfg.paths.trace);
  if (!fs.existsSync(file)) { console.log('Nothing recorded yet.'); return 0; }
  const counts = {};
  let bad = 0;
  const events = lines(fs.readFileSync(file, 'utf8')).flatMap((l) => { try { return [JSON.parse(l)]; } catch { bad += 1; return []; } });
  events.forEach((e) => {
    const k = [e.event, e.rule || e.skill || e.agent || e.artifact].filter(Boolean).join(' ');
    counts[k] = (counts[k] || 0) + 1;
  });
  console.log(`Branch ${branch(p.root) || 'detached'}. ${events.length} events since ${events[0] ? events[0].ts : 'n/a'}. ${events.filter((e) => !e.spec).length} not tied to a spec.${bad ? ` ${bad} unreadable lines.` : ''}`);
  Object.entries(counts).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => console.log(`${String(n).padStart(6)}  ${k}`));
  return 0;
}

const [cmd, ...flags] = process.argv.slice(2);
const run = { init: () => init(flags), doctor, report }[cmd];
if (!run) { console.error('usage: sdlc.js init [--mode=light|standard|strict] [--rules] [--github] | doctor | report'); process.exit(1); }
process.exitCode = run();
