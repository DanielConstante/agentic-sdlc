'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { git, write, project, bash, blocked, allowed } = require('./helpers');

const stage = (dir, rel, text = 'x\n') => { write(dir, rel, text); git(dir, 'add', rel); };

test('does nothing in a project without a config', () => {
  const dir = project(null);
  stage(dir, '.env', 'A=1');
  allowed(bash(dir, 'git commit -m "whatever"'));
  allowed(bash(dir, 'git push origin main'));
  allowed(bash(dir, 'rails db:drop'));
});

test('attribution can be blocked', () => {
  const dir = project({ git: { aiAttribution: 'block' } });
  blocked(bash(dir, 'git commit -m "fix: x" -m "Co-Authored-By: Claude <a@b.c>"'), /attribution/);
  allowed(bash(dir, 'git commit -m "fix: x" -m "Co-Authored-By: Ana <a@b.c>"'));
});

describe('QA report', () => {
  const dir = project();
  const report = path.join(dir, '.sdlc/qa/reports/LATEST.md');
  const commit = 'git commit -m "feat: a"';
  test('needs a current, passing report for app code', () => {
    stage(dir, 'src/a.js');
    blocked(bash(dir, commit), /no QA report/);
    write(dir, '.sdlc/qa/reports/LATEST.md', 'OVERALL: FAIL\n');
    blocked(bash(dir, commit), /not a pass/);
    write(dir, '.sdlc/qa/reports/LATEST.md', 'OVERALL: PASS\n');
    const later = new Date(Date.now() + 5000);
    fs.utimesSync(report, later, later);
    allowed(bash(dir, commit));
    const muchLater = new Date(Date.now() + 60000);
    fs.utimesSync(path.join(dir, 'src/a.js'), muchLater, muchLater);
    blocked(bash(dir, commit), /changed after/);
    allowed(bash(dir, `ALLOW_NO_QA=1 ${commit}`));
    assert.match(fs.readFileSync(path.join(dir, '.sdlc/trace.jsonl'), 'utf8'), /"gate_waived","rule":"qaReport"/);
  });
  test('warn mode does not block', () => {
    const d = project({ gates: { qaReport: 'warn' } });
    stage(d, 'src/a.js');
    const r = bash(d, commit);
    allowed(r);
    assert.match(JSON.parse(r.out).systemMessage, /qaReport/);
  });
});

test('a broken config blocks commits instead of switching the guards off', () => {
  for (const bad of ['{ nope', '{"gates":{"qaReport":"sometimes"}}']) {
    blocked(bash(project(bad), 'git commit -m "fix: x"'), /config/);
  }
});
