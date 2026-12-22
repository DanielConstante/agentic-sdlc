'use strict';
const { execFileSync } = require('child_process');

/** stdout, or null when git fails. Never throws, never uses a shell. */
function git(dir, args) {
  try {
    return execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024, timeout: 20000 });
  } catch { return null; }
}
const lines = (text) => (text || '').split(/\r?\n/).filter(Boolean);
const branch = (dir) => (git(dir, ['symbolic-ref', '--short', '-q', 'HEAD']) || '').trim();
const hasCommits = (dir) => git(dir, ['rev-parse', '--verify', '-q', 'HEAD']) !== null;
const paths = (dir, args) => (git(dir, ['diff', '--name-only', '-z', ...args]) || '').split('\0').filter(Boolean);

module.exports = { git, lines, branch, hasCommits, paths };
