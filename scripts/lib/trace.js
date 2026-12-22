'use strict';
const fs = require('fs');
const path = require('path');
const { branch } = require('./git');

/** The spec the work belongs to, from the marker /sdlc writes. null when unknown: never a guess. */
function activeSpec({ root, cfg }) {
  try {
    const id = fs.readFileSync(path.join(root, cfg.paths.specs, '.active'), 'utf8').trim();
    return id && fs.existsSync(path.join(root, cfg.paths.specs, id)) ? id : null;
  } catch { return null; }
}

/** Append one observed event. Logging must never break the tool call it observes. */
function record(project, event) {
  try {
    const file = path.join(project.root, project.cfg.paths.trace);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.appendFileSync(file, `${JSON.stringify({ ts: new Date().toISOString(), ...event, branch: branch(project.root) || null, spec: event.spec ?? activeSpec(project) })}\n`);
  } catch { /* observed only */ }
}
module.exports = { activeSpec, record };
