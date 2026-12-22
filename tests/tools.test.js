'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, write, project } = require('./helpers');
const { tscErrors, fresh } = require('../scripts/baseline');

const node = (dir, script, args, input) => spawnSync(process.execPath, [path.join(ROOT, 'scripts', script), ...args], { cwd: dir, input, encoding: 'utf8' });

test('type baseline ignores moved lines and union order, and counts repeats', () => {
  const before = tscErrors('src\\a.ts(1,1): error TS1: Type A | B is bad.');
  assert.equal(fresh(tscErrors('src/a.ts(9,4): error TS1: Type B | A is bad.'), before).length, 0);
  assert.equal(fresh(tscErrors('src/a.ts(1,1): error TS1: Type A | B is bad.\nsrc/a.ts(2,1): error TS1: Type A | B is bad.'), before).length, 1);
});

test('baseline tool fails on new errors, a missing baseline and unreadable lint output', () => {
  const dir = project();
  const line = 'src/a.ts(1,1): error TS1: Bad.\n';
  assert.equal(node(dir, 'baseline.js', ['tsc', 'b.txt'], line).status, 1);
  write(dir, 'b.txt', line);
  assert.equal(node(dir, 'baseline.js', ['tsc', 'b.txt'], line).status, 0);
  assert.equal(node(dir, 'baseline.js', ['eslint', 'c.json'], 'eslint crashed').status, 1);
  assert.equal(node(dir, 'baseline.js', ['eslint', 'c.json'], '[]').status, 0);
});

test('init detects commands, never overwrites, and passes doctor', () => {
  const dir = project(null);
  write(dir, 'package.json', JSON.stringify({ scripts: { test: 'vitest', lint: 'eslint .' }, devDependencies: { vitest: '1', typescript: '5' } }));
  write(dir, 'src/a.ts', '');
  assert.equal(node(dir, 'sdlc.js', ['init', '--rules', '--github']).status, 0);
  const file = path.join(dir, '.sdlc/config.json');
  const cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.equal(cfg.commands.test, 'npm run test');
  assert.equal(cfg.commands.testRelated, 'npx vitest related --run');
  assert.deepEqual(cfg.appPaths, ['src/']);
  assert.ok(fs.existsSync(path.join(dir, '.github/workflows/branch-flow.yml')));
  const doctor = node(dir, 'sdlc.js', ['doctor']);
  assert.equal(doctor.status, 0, doctor.stdout);
  fs.writeFileSync(file, '{"version":1}');
  node(dir, 'sdlc.js', ['init']);
  assert.equal(fs.readFileSync(file, 'utf8'), '{"version":1}');
});
