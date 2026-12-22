'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, git, write, project, hook, bash, blocked, allowed } = require('./helpers');
const { load } = require('../scripts/lib/config');
const { where } = require('../scripts/lib/resume');

test('light mode warns, but still stops secrets files and database wipes', () => {
  const dir = project({ mode: 'light' });
  allowed(bash(dir, 'git push origin main'));
  blocked(bash(dir, 'bin/rails db:reset'));
  write(dir, 'src/a.js', 'x'); git(dir, 'add', 'src');
  allowed(bash(dir, 'git commit -m "wip"'));
  write(dir, '.env', 'A=1'); git(dir, 'add', '.env');
  blocked(bash(dir, 'git commit -m "wip"'), /\.env/);
});
test('strict mode has no waivers and needs a spec', () => {
  const dir = project({ mode: 'strict' });
  const r = bash(dir, 'ALLOW_PROTECTED_PUSH=1 git push origin main');
  blocked(r, /protectedBranches/);
  assert.doesNotMatch(r.err, /ALLOW_/);
  blocked(bash(dir, 'ALLOW_DB_DESTRUCTIVE=1 bin/rails db:reset'));
  ['a', 'b', 'c'].forEach((f) => write(dir, `src/${f}.js`, 'x')); git(dir, 'add', 'src');
  blocked(bash(dir, 'git commit -m "feat: x"'), /no active spec/);
});
test('a project setting wins over its mode, and a 0.1 config behaves as before', () => {
  assert.equal(load(project({ mode: 'light', gates: { qaReport: 'block' } })).cfg.gates.qaReport, 'block');
  const old = load(project({ version: 1, gates: { qaReport: 'warn' } }));
  assert.deepEqual([old.errors, old.cfg.mode, old.cfg.gates.qaReport, old.cfg.gates.protectedBranches], [[], 'standard', 'warn', 'block']);
});
test('an unknown mode is reported and blocks commits', () => {
  for (const mode of ['relaxed', 'constructor']) blocked(bash(project({ mode }), 'git commit -m "fix: x"'), /mode must be/);
});
test('init writes the chosen mode and refuses a bad one', () => {
  const dir = project(null);
  const init = (m) => spawnSync(process.execPath, [path.join(ROOT, 'scripts/sdlc.js'), 'init', `--mode=${m}`], { cwd: dir, encoding: 'utf8' });
  assert.equal(init('fast').status, 1);
  assert.equal(init('strict').status, 0);
  const cfg = JSON.parse(fs.readFileSync(path.join(dir, '.sdlc/config.json'), 'utf8'));
  assert.deepEqual([cfg.mode, cfg.gates, load(dir).cfg.waivers], ['strict', undefined, 'block']);
});
test('resume finds the phase, waits for approval, and names the next task', () => {
  const dir = project();
  const at = () => where(load(dir));
  const spec = (f, t) => write(dir, `.sdlc/specs/ref-link/${f}.md`, t);
  assert.equal(at(), null);
  spec('brief', '# Brief\n'); write(dir, '.sdlc/specs/.active', 'ref-link');
  assert.match(at().next, /not marked approved/);
  spec('brief', '# Brief\nStatus: approved 2026-01-02\n');
  assert.equal(at().phase, 'Requirements');
  ['requirements', 'design'].forEach((f) => spec(f, 'Status: approved 2026-01-02\n'));
  spec('tasks', 'Status: approved 2026-01-02\n- [x] T1 model\n- [ ] T2 page\n');
  assert.deepEqual([at().phase, at().next], ['Build', 'task 2 of 2: T2 page']);
  const out = JSON.parse(hook('resume', { cwd: dir, hook_event_name: 'SessionStart' }).out);
  assert.match(out.hookSpecificOutput.additionalContext, /Active work: ref-link\. Phase: Build/);
  assert.equal(hook('resume', { cwd: project(null) }).out, '');
});
