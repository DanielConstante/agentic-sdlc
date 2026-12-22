'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { write, project, hook, bashProcess, blocked, allowed } = require('./helpers');

test('the real hook process blocks, allows, and fails closed', () => {
  const dir = project();
  blocked(bashProcess(dir, 'git push origin main'), /protectedBranches/);
  allowed(bashProcess(dir, 'npm test'));
  blocked(bashProcess(project('{ nope'), 'git commit -m "fix: x"'), /config/);
  blocked(bashProcess(project('{"git":null}'), 'git commit -m "fix: x"'), /config|hook failed/);
});

test('records skills, agents and artifacts against the active spec', () => {
  const dir = project();
  write(dir, '.sdlc/specs/ref-link/brief.md', '# b');
  write(dir, '.sdlc/specs/.active', 'ref-link\n');
  hook('observe', { tool_name: 'Skill', tool_input: { skill: 'agentic-sdlc:code-review' }, cwd: dir });
  hook('observe', { tool_name: 'Agent', tool_input: { subagent_type: 'agentic-sdlc:sdlc-reviewer' }, cwd: dir });
  hook('observe', { tool_name: 'Write', tool_input: { file_path: path.join(dir, '.sdlc/specs/ref-link/brief.md') }, cwd: dir });
  const rows = fs.readFileSync(path.join(dir, '.sdlc/trace.jsonl'), 'utf8').trim().split('\n').map(JSON.parse);
  assert.deepEqual(rows.map((r) => [r.event, r.spec]), [['skill', 'ref-link'], ['agent', 'ref-link'], ['artifact', 'ref-link']]);
});

test('session log writes facts', () => {
  const dir = project();
  assert.equal(hook('session', { hook_event_name: 'SessionEnd', cwd: dir }).code, 0);
  const [f] = fs.readdirSync(path.join(dir, '.sdlc/sessions'));
  assert.match(fs.readFileSync(path.join(dir, '.sdlc/sessions', f), 'utf8'), /Branch: feature\/x/);
});
