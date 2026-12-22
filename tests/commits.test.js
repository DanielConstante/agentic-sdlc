'use strict';
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { git, write, project, bash, blocked, allowed } = require('./helpers');

const stage = (dir, rel, text = 'x\n') => { write(dir, rel, text); git(dir, 'add', rel); };
describe('commits', () => {
  const dir = project();
  const reset = () => git(dir, 'reset', '-q');

  test('allows a normal commit', () => { stage(dir, 'docs/a.md'); allowed(bash(dir, 'git commit -m "docs: add a"')); reset(); });
  test('blocks env files but allows the example', () => {
    stage(dir, '.env.local', 'A=1');
    blocked(bash(dir, 'git commit -m "chore: env"'), /\.env\.local/);
    allowed(bash(dir, 'ALLOW_FORBIDDEN_FILES=1 git commit -m "chore: env"'));
    reset();
    stage(dir, '.env.example', 'A=');
    allowed(bash(dir, 'git commit -m "chore: env example"')); reset();
  });
  test('the waiver counts only on the commit itself', () => {
    stage(dir, 'k.pem');
    blocked(bash(dir, 'echo ALLOW_FORBIDDEN_FILES=1 && git commit -m "chore: k"'), /k\.pem/); reset();
  });
  test('blocks secrets without printing them', () => {
    const key = `AKIA${'ABCDEFGHIJKLMNOP'}`;
    stage(dir, 'docs/notes.md', `key ${key}\n`);
    const r = bash(dir, 'git commit -m "docs: notes"');
    blocked(r, /AWS access key/);
    assert.ok(!r.err.includes(key)); reset();
  });
  test('sees unstaged changes that -am would include', () => {
    write(dir, 'README.md', `-----BEGIN ${'PRIVATE KEY'}-----\n`);
    blocked(bash(dir, 'git commit -am "docs: readme"'), /private key/);
    write(dir, 'README.md', 'hello\n');
  });
  test('blocks staging and committing in one command', () => {
    blocked(bash(dir, 'git add . && git commit -m "feat: x"'), /separate command/);
  });
  test('checks the commit type, also in a heredoc', () => {
    blocked(bash(dir, 'git commit -m "updated stuff"'), /needs a type/);
    allowed(bash(dir, 'git commit -m "feat(api)!: new shape"'));
    allowed(bash(dir, `git commit -m "$(cat <<'EOF'\nfix: it's fine; really\n\nbody\nEOF\n)"`));
    blocked(bash(dir, `git commit -m "$(cat <<'EOF'\nstuff\nEOF\n)"`), /needs a type/);
  });
  test('protects branches, following a checkout in the same command', () => {
    blocked(bash(dir, 'git checkout main && git commit -m "fix: x"'), /protected/);
    git(dir, 'checkout', '-q', 'main');
    blocked(bash(dir, 'git commit -m "fix: x"'), /"main" is protected/);
    allowed(bash(dir, 'git checkout -b fix/y && git commit -m "fix: x"'));
    git(dir, 'checkout', '-q', 'feature/x');
  });
  test('follows git -C and cd into the project', () => {
    git(dir, 'checkout', '-q', 'main');
    const outside = path.dirname(dir);
    blocked(bash(outside, `git -C "${dir}" commit -m "fix: x"`), /protected/);
    blocked(bash(outside, `cd "${dir}" && git commit -m "fix: x"`), /protected/);
    git(dir, 'checkout', '-q', 'feature/x');
  });
  test('ignores text that only mentions a commit', () => {
    allowed(bash(dir, 'grep "git commit -m bad" README.md'));
    allowed(bash(dir, "cat > n.md <<'EOF'\ngit commit -m bad\ngit push origin main\nEOF"));
    allowed(bash(dir, 'git commit --dry-run -m "bad"'));
  });
});
