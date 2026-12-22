'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./helpers');

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const list = (d) => fs.readdirSync(path.join(ROOT, d));
const skills = list('skills');
const docs = [...skills.map((s) => `skills/${s}/SKILL.md`), ...list('agents').map((f) => `agents/${f}`), ...list('rules').map((f) => `rules/${f}`), ...list('docs').map((f) => `docs/${f}`), 'README.md', 'CONTRIBUTING.md', 'SECURITY.md', 'CHANGELOG.md'];

const headings = (t) => [...t.matchAll(/^#+ (.+)$/gm)].map((m) => m[1].trim().toLowerCase().replace(/[^\w\- ]/g, '').replace(/ /g, '-'));

test('versions match', () => assert.equal(JSON.parse(read('package.json')).version, JSON.parse(read('.claude-plugin/plugin.json')).version));
test('every skill and agent has a matching name and a description', () => {
  skills.forEach((s) => { const t = read(`skills/${s}/SKILL.md`); assert.match(t, new RegExp(`^---\\r?\\nname: ${s}\\r?\\n`)); assert.match(t, /\ndescription: \S/); });
  list('agents').forEach((f) => assert.match(read(`agents/${f}`), new RegExp(`^---\\r?\\nname: ${f.replace('.md', '')}\\r?\\n`)));
});
test('references to skills, agents and files resolve', () => {
  const agents = list('agents').map((f) => f.replace('.md', ''));
  docs.forEach((f) => {
    const t = read(f);
    for (const m of t.matchAll(/\/agentic-sdlc:([a-z-]+)/g)) assert.ok(skills.includes(m[1]), `${f}: ${m[0]}`);
    for (const m of t.matchAll(/`agentic-sdlc:(sdlc-[a-z]+)`/g)) assert.ok(agents.includes(m[1]), `${f}: ${m[0]}`);
    for (const m of t.matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+\.(?:md|js))/g)) assert.ok(fs.existsSync(path.join(ROOT, m[1])), `${f}: ${m[1]}`);
    for (const m of t.matchAll(/\]\((?!https?:)([^)#]*)(?:#([^)]+))?\)/g)) {
      const target = m[1] ? path.posix.join(path.posix.dirname(f), m[1]) : f;
      assert.ok(fs.existsSync(path.join(ROOT, target)), `${f}: ${target}`);
      if (m[2]) assert.ok(headings(read(target)).includes(m[2]), `${f}: ${target}#${m[2]}`);
    }
  });
});
test('the README lists every skill', () => skills.forEach((s) => assert.ok(read('README.md').includes(`/agentic-sdlc:${s}\``), s)));
test('the config schema covers every default', () => {
  const { DEFAULTS } = require('../scripts/lib/config');
  const { properties } = JSON.parse(read('templates/config.schema.json'));
  Object.keys(DEFAULTS).forEach((k) => assert.ok(properties[k], k));
  Object.keys(DEFAULTS.gates).forEach((k) => assert.ok(properties.gates.properties[k], k));
});
test('our own workflow matches the template we ship', () => assert.equal(read('.github/workflows/branch-flow.yml'), read('templates/github/branch-flow.yml')));
