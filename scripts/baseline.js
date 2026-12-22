#!/usr/bin/env node
'use strict';
/**
 * Report only the NEW type or lint errors, so a file with old errors can still be worked on.
 *   npx tsc --noEmit --pretty false | node baseline.js tsc <baseline.txt> [file...]
 *   npx eslint -f json <files>      | node baseline.js eslint <baseline.json>
 * Exit 0: nothing new. Exit 1: new errors, no baseline, or unreadable input (fails closed).
 * Errors are keyed on file + rule + message, never on line number, and are COUNTED: going
 * from six identical errors to seven is one new error.
 */
const fs = require('fs');
const path = require('path');

const posix = (p) => String(p).replace(/\\/g, '/');
const sortUnions = (m) => m.replace(/\b[A-Z]\w*(?:\s*\|\s*[A-Z]\w*)+/g, (u) => u.split('|').map((s) => s.trim()).sort().join(' | '));

function tscErrors(text, files = []) {
  const only = new Set(files.map(posix));
  return text.split(/\r?\n/).flatMap((l) => {
    const m = l.trim().match(/^(.+?)\((\d+),(\d+)\):\s*error\s+(TS\d+):\s*(.*)$/);
    if (!m || (only.size && !only.has(posix(m[1])))) return [];
    return [{ key: [posix(m[1]), m[4], sortUnions(m[5].trim())].join(' :: '), show: l.trim() }];
  });
}
function eslintErrors(text) {
  const start = text.indexOf('[{') >= 0 ? text.indexOf('[{') : text.indexOf('[]');
  if (start < 0) throw new Error('no ESLint JSON in the input');
  return JSON.parse(text.slice(start)).flatMap((f) => (f.messages || []).filter((m) => m.severity === 2).map((m) => {
    const rel = posix(path.isAbsolute(f.filePath) ? path.relative(process.cwd(), f.filePath) : f.filePath);
    const headline = (m.message || '').split('\n')[0].trim();
    return { key: [rel, m.ruleId || 'fatal', headline].join(' :: '), show: `${rel}:${m.line}:${m.column}  ${m.ruleId || 'fatal'}  ${headline}` };
  }));
}
function fresh(now, before) {
  const left = new Map();
  before.forEach((e) => left.set(e.key, (left.get(e.key) || 0) + 1));
  return now.filter((e) => { const n = left.get(e.key) || 0; left.set(e.key, n - 1); return n <= 0; });
}

if (require.main === module) {
  const [kind, baseline, ...files] = process.argv.slice(2);
  const read = { tsc: (t) => tscErrors(t, files), eslint: eslintErrors }[kind];
  if (!read || !baseline) { console.error('usage: baseline.js <tsc|eslint> <baseline file> [file...]'); process.exit(1); }
  try {
    const now = read(fs.readFileSync(0, 'utf8'));
    let before = [];
    if (fs.existsSync(baseline)) before = read(fs.readFileSync(baseline, 'utf8'));
    else if (now.length) console.log('No baseline saved yet, so every error is reported.');
    const added = fresh(now, before);
    added.forEach((e) => console.log(e.show));
    console.log(`${kind}: ${now.length} now, ${before.length} in the baseline, ${added.length} new`);
    process.exitCode = added.length ? 1 : 0;
  } catch (e) { console.error(`Could not read the ${kind} output: ${e.message}`); process.exitCode = 1; }
}
module.exports = { tscErrors, eslintErrors, fresh };
