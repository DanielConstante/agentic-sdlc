'use strict';
/** Where the active piece of work stands, read from its files. */
const fs = require('fs');
const path = require('path');
const { activeSpec } = require('./trace');
const { git, lines, branch } = require('./git');

const PHASES = [['brief', 'Discovery'], ['requirements', 'Requirements'], ['design', 'Design'], ['tasks', 'Tasks']];
const APPROVED = /^Status: approved\b/m;

function where({ root, cfg }) {
  const id = activeSpec({ root, cfg });
  if (!id) return null;
  const read = (name) => { try { return fs.readFileSync(path.join(root, cfg.paths.specs, id, `${name}.md`), 'utf8'); } catch { return null; } };
  for (const [file, phase] of PHASES) {
    const text = read(file);
    if (text === null) return { id, phase, next: `write ${file}.md, then stop for approval` };
    if (!APPROVED.test(text)) return { id, phase, next: `${file}.md is written but not marked approved. Ask the user to approve it` };
  }
  const boxes = [...read('tasks').matchAll(/^\s*- \[( |x|X)\] (.+)$/gm)];
  const open = boxes.filter((m) => m[1] === ' ');
  if (!open.length) return { id, phase: 'Build', next: 'every task is ticked. Run the review gate, then stop for the user to test' };
  return { id, phase: 'Build', next: `task ${boxes.length - open.length + 1} of ${boxes.length}: ${open[0][2].trim().slice(0, 160)}` };
}

function summary(project) {
  const at = where(project);
  const dirty = lines(git(project.root, ['status', '--porcelain'])).length;
  const base = `Mode: ${project.cfg.mode}. Branch: ${branch(project.root) || 'detached'}. Uncommitted files: ${dirty}.`;
  if (!at) return `[agentic-sdlc] No active work. ${base}`;
  return `[agentic-sdlc] Active work: ${at.id}. Phase: ${at.phase}. Next: ${at.next}. ${base} This is read from files: confirm with the user before continuing, and resume with /agentic-sdlc:sdlc ${at.id}.`;
}
module.exports = { where, summary };
