#!/usr/bin/env node
'use strict';
/**
 * One entry point for every hook: node run.js <guard|observe|session|resume>.
 * Does nothing in a project without .sdlc/config.json.
 */
const fs = require('fs');
const path = require('path');
const { load } = require('../scripts/lib/config');
const { record, activeSpec } = require('../scripts/lib/trace');
const { checkGit, checkDatabase } = require('../scripts/lib/guards');
const { git, lines, branch } = require('../scripts/lib/git');
const { summary } = require('../scripts/lib/resume');

const say = (out) => process.stdout.write(JSON.stringify(out));

/** { code, err, out }: 2 refuses the command, and err tells Claude why. */
function decide(input) {
  const raw = input.tool_input && input.tool_input.command;
  if (!raw) return { code: 0 };
  const cwd = input.cwd || process.cwd();
  const ps = input.tool_name === 'PowerShell';
  const results = [checkGit(raw, cwd, ps), checkDatabase(raw, cwd, ps)];
  const blocks = [];
  const warnings = [];
  results.forEach(({ project, findings, events }) => {
    findings.forEach((f) => {
      (f.mode === 'warn' ? warnings : blocks).push(f);
      if (project) record(project, { event: f.mode === 'warn' ? 'gate_warn' : 'gate_block', rule: f.gate });
    });
    if (project && !findings.some((f) => f.mode !== 'warn')) events.forEach((e) => record(project, e));
  });
  if (blocks.length) {
    return { code: 2, err: `${blocks.map((f) => `[agentic-sdlc] BLOCKED (${f.gate}): ${f.message}${f.waiver ? `\n  Only if the user explicitly says so: ${ps ? `run $env:${f.waiver}=1; before it in the same command` : `put ${f.waiver}=1 in front of the command`}.` : ''}`).join('\n')}\n` };
  }
  return warnings.length ? { code: 0, out: { systemMessage: warnings.map((f) => `[agentic-sdlc] ${f.gate}: ${f.message}`).join('\n') } } : { code: 0 };
}
function guard(input) {
  const { code, err, out } = decide(input);
  if (err) process.stderr.write(err);
  if (out) say(out);
  return code;
}

const ARTIFACT = /^([^/]+)\/(brief|requirements|design|tasks|progress)\.md$/;
function observe(input) {
  const project = load(input.cwd);
  if (!project) return 0;
  const t = input.tool_input || {};
  if (input.tool_name === 'Task' || input.tool_name === 'Agent') record(project, { event: 'agent', agent: t.subagent_type || 'general-purpose' });
  else if (input.tool_name === 'Skill') record(project, { event: 'skill', skill: t.skill || null });
  else if (t.file_path) {
    const rel = path.relative(project.root, path.resolve(input.cwd || project.root, t.file_path)).split(path.sep).join('/');
    const specs = `${project.cfg.paths.specs}/`;
    const m = rel.startsWith(specs) && rel.slice(specs.length).match(ARTIFACT);
    if (m) record(project, { event: 'artifact', artifact: m[2], spec: m[1] });
    const n = /\.[cm]?tsx?$/.test(rel) ? knownErrors(project, rel) : 0;
    if (n) say({ hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext: `${rel} had ${n} type error(s) before this change (cached baseline). Only new ones count against you.` } });
  }
  return 0;
}
function knownErrors(project, rel) {
  try {
    return fs.readFileSync(path.join(project.root, project.cfg.paths.cache, 'typecheck-baseline.txt'), 'utf8').split(/\r?\n/).filter((l) => l.replace(/\\/g, '/').startsWith(`${rel}(`)).length;
  } catch { return 0; }
}

/** Tell a new session where the work stands. */
function resume(input) {
  const project = load(input.cwd);
  if (!project) return 0;
  const problem = project.errors.length ? ` Config problem: ${project.errors.join('; ')}.` : '';
  say({ hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: summary(project) + problem } });
  return 0;
}

/** Observed facts only: no guesses about intent. */
function session(input) {
  const project = load(input.cwd);
  if (!project) return 0;
  const { root, cfg } = project;
  const now = new Date().toISOString();
  const dir = path.join(root, cfg.paths.sessions);
  const dirty = lines(git(root, ['status', '--porcelain']));
  const ahead = (git(root, ['rev-list', '--count', '@{upstream}..HEAD']) || '').trim();
  fs.mkdirSync(dir, { recursive: true });
  fs.appendFileSync(path.join(dir, `${now.slice(0, 10)}.md`), [
    `\n## ${input.hook_event_name || 'Session'} ${now}`, '',
    `- Branch: ${branch(root) || 'detached'}`, `- Active spec: ${activeSpec(project) || 'none'}`,
    `- Commits not pushed: ${ahead || 'unknown (no upstream)'}`, `- Uncommitted files: ${dirty.length}`,
    ...dirty.slice(0, 25).map((l) => `    ${l}`), '- Last commits:',
    ...lines(git(root, ['log', '--oneline', '-5'])).map((l) => `    ${l}`), '',
  ].join('\n'));
  return 0;
}

function main(mode) {
  let input;
  try { input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}'); } catch { input = {}; }
  try {
    process.exitCode = { guard, observe, session, resume }[mode](input);
  } catch (e) {
    // A crashed guard must not wave a command through in a project that asked for guarding.
    const guarded = mode === 'guard' && load(input.cwd || process.cwd());
    process.stderr.write(`[agentic-sdlc] ${mode} hook failed: ${e.message}\n`);
    process.exitCode = guarded ? 2 : 0;
  }
}

if (require.main === module) main(process.argv[2]);
module.exports = { decide };
