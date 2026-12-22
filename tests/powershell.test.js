'use strict';
const { test, describe } = require('node:test');
const path = require('path');
const { git, write, project, bash, powershell, blocked, allowed } = require('./helpers');

describe('PowerShell', () => {
  const dir = project();
  for (const c of [
    'git push origin main', 'Git.exe push origin main', '& git push origin main', '& "C:\\Program Files\\Git\\cmd\\git.exe" push origin main',
    'if ($true) { git push origin main }', 'Write-Host hi; git push origin main 2>$null', 'git push `\n  origin main', "iex 'git push origin main'",
    'cmd /c "git push origin main"', 'pwsh -NoProfile -Command "git push origin main"', 'npx.cmd prisma migrate reset --force',
    'Invoke-Sqlcmd -Query "DROP TABLE users"', '$env:RAILS_ENV="test"; bundle exec rake db:reset', 'git commit -m "updated stuff"',
    "git commit -m @'\nupdated stuff\n'@", 'git add .; git commit -m "fix: x"',
  ]) test(`blocks ${c.split('\n')[0]}`, () => blocked(powershell(dir, c)));

  for (const c of [
    'git push origin feature/x', 'Select-String "git push origin main" README.md', "Write-Output 'git push origin main'", 'Write-Output "say `"git push origin main`" now"',
    "git commit -m 'fix: it''s fine'", "git commit -m @'\nfix: works\n\ngit push origin main\n'@", '$env:ALLOW_PROTECTED_PUSH=1; git push origin main', "$env:ALLOW_PROTECTED_PUSH = '1'; git push origin main",
  ]) test(`allows ${c.split('\n')[0]}`, () => allowed(powershell(dir, c)));

  test('follows Set-Location and Windows paths', () => {
    git(dir, 'checkout', '-q', 'main');
    blocked(powershell(path.dirname(dir), `Set-Location -Path "${dir}"; git commit -m "fix: x"`), /protected/);
    git(dir, 'checkout', '-q', 'feature/x');
  });
  test('checks file rules the same way', () => {
    write(dir, 'k.pem', 'x'); git(dir, 'add', 'k.pem');
    blocked(powershell(dir, 'git commit -m "chore: k"'), /\$env:ALLOW_FORBIDDEN_FILES=1/);
    git(dir, 'reset', '-q');
  });
  test('Bash cannot hide behind another shell', () => {
    blocked(bash(dir, 'powershell.exe -Command "git push origin main"'));
    blocked(bash(dir, 'cmd //c "git push origin main"'));
    blocked(bash(dir, 'eval "git push origin main"'));
  });
});
