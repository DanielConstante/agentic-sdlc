'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const { decide } = require('../hooks/run');

const ROOT = path.resolve(__dirname, '..');
const made = [];
process.on('exit', () => made.forEach((d) => fs.rmSync(d, { recursive: true, force: true, maxRetries: 3 })));

const git = (dir, ...args) => execFileSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
function write(dir, rel, text) {
  const f = path.join(dir, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, text);
}
/** A throwaway git project with one commit, on a feature branch. */
function project(config = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'agentic-sdlc-'));
  made.push(dir);
  git(dir, 'init', '-q', '-b', 'main');
  git(dir, 'config', 'user.email', 'test@example.com');
  git(dir, 'config', 'user.name', 'Test');
  git(dir, 'config', 'commit.gpgsign', 'false');
  write(dir, 'README.md', 'hello\n');
  if (config) write(dir, '.sdlc/config.json', typeof config === 'string' ? config : JSON.stringify(config));
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'chore: start');
  git(dir, 'checkout', '-q', '-b', 'feature/x');
  return dir;
}
function hook(mode, input) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'hooks/run.js'), mode], { input: JSON.stringify(input), encoding: 'utf8' });
  return { code: r.status, err: r.stderr, out: r.stdout };
}
const payload = (dir, command) => ({ tool_name: 'Bash', tool_input: { command }, cwd: dir });
/** The real hook process, as Claude Code runs it. */
const bashProcess = (dir, command) => hook('guard', payload(dir, command));
/** The same decision without starting a process, for the many small cases. */
function bash(dir, command, tool = 'Bash') {
  const r = decide({ ...payload(dir, command), tool_name: tool });
  return { code: r.code, err: r.err || '', out: r.out ? JSON.stringify(r.out) : '' };
}
const powershell = (dir, command) => bash(dir, command, 'PowerShell');
function blocked(r, why) {
  assert.equal(r.code, 2, `expected a block, got ${r.code}: ${r.err}`);
  if (why) assert.match(r.err, why);
}
const allowed = (r) => assert.equal(r.code, 0, `expected no block: ${r.err}`);
module.exports = { ROOT, git, write, project, hook, bash, powershell, bashProcess, blocked, allowed };
