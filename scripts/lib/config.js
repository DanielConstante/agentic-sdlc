'use strict';
const fs = require('fs');
const path = require('path');

const DEFAULTS = {
  version: 1,
  mode: 'standard',
  waivers: 'allow',
  appPaths: ['src/', 'app/', 'lib/'],
  paths: {
    specs: '.sdlc/specs', qa: '.sdlc/qa', tasks: '.sdlc/tasks',
    trace: '.sdlc/trace.jsonl', cache: '.sdlc/cache', sessions: '.sdlc/sessions',
  },
  commands: { install: '', start: '', typecheck: '', lint: '', test: '', testRelated: '', e2e: '', build: '', dependencyAudit: '', staticSecurity: '' },
  environments: {
    production: { branch: 'main', url: '' },
    staging: { branch: 'staging', url: '' },
    development: { branch: 'develop', url: '' },
  },
  git: {
    protectedBranches: ['main', 'staging', 'develop'],
    forbiddenRemotes: [],
    forbiddenFiles: ['.env', '.env.*', '!.env.example', '!.env.sample', '!.env.template', '*.pem', '*.key', '*.p12', '*.keystore'],
    commitTypes: ['feat', 'fix', 'docs', 'style', 'refactor', 'perf', 'test', 'build', 'ci', 'chore', 'revert'],
    aiAttribution: 'allow',
  },
  gates: {
    protectedBranches: 'block', forbiddenFiles: 'block', secrets: 'block', commitMessage: 'block',
    qaReport: 'block', specFolder: 'warn', specFolderThreshold: 5, destructiveDatabase: 'block',
  },
  userTypes: [],
  uiPolish: { skill: 'unslop:unslop', enabled: true },
};

/** Named starting points. Anything written in the project's own config wins over these. */
const MODE_SETTINGS = {
  light: { gates: { protectedBranches: 'warn', commitMessage: 'warn', qaReport: 'off', specFolder: 'off' } },
  standard: {},
  strict: { waivers: 'block', gates: { specFolder: 'block', specFolderThreshold: 3 } },
};

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const merge = (base, over) => {
  if (!isObject(base) || !isObject(over)) return over === undefined ? base : over;
  const out = { ...base };
  Object.keys(over).forEach((k) => { out[k] = merge(base[k], over[k]); });
  return out;
};

/** The nearest parent holding .sdlc/config.json, or null: the plugin is opt-in per project. */
function findRoot(start) {
  let dir = path.resolve(start || process.cwd());
  for (;;) {
    if (fs.existsSync(path.join(dir, '.sdlc', 'config.json'))) return dir;
    const up = path.dirname(dir);
    if (up === dir) return null;
    dir = up;
  }
}

const MODES = ['block', 'warn', 'off'];
function validate(cfg) {
  const errors = [];
  if (!['allow', 'block'].includes(cfg.waivers)) errors.push('waivers must be allow or block');
  Object.entries(cfg.gates).forEach(([k, v]) => {
    if (k === 'specFolderThreshold') { if (!Number.isInteger(v) || v < 1) errors.push('gates.specFolderThreshold must be a whole number of 1 or more'); }
    else if (!(k in DEFAULTS.gates)) errors.push(`gates.${k} is not a known gate`);
    else if (!MODES.includes(v)) errors.push(`gates.${k} must be block, warn or off`);
  });
  if (!['allow', 'block'].includes(cfg.git.aiAttribution)) errors.push('git.aiAttribution must be allow or block');
  ['protectedBranches', 'forbiddenRemotes', 'forbiddenFiles', 'commitTypes'].forEach((k) => {
    if (!Array.isArray(cfg.git[k])) errors.push(`git.${k} must be a list`);
  });
  if (!Array.isArray(cfg.appPaths)) errors.push('appPaths must be a list');
  Object.entries(cfg.environments).forEach(([k, v]) => { if (!v || !v.branch) errors.push(`environments.${k}.branch is missing`); });
  return errors;
}

/** { root, cfg, errors } or null. A broken config falls back to the defaults AND reports it. */
function load(start) {
  const root = findRoot(start);
  if (!root) return null;
  try {
    const own = JSON.parse(fs.readFileSync(path.join(root, '.sdlc', 'config.json'), 'utf8'));
    const mode = own.mode ?? DEFAULTS.mode;
    const known = Object.prototype.hasOwnProperty.call(MODE_SETTINGS, mode);
    const cfg = merge(merge(DEFAULTS, known ? MODE_SETTINGS[mode] : {}), own);
    const errors = validate(cfg);
    if (!known) errors.push(`mode must be ${Object.keys(MODE_SETTINGS).join(', ')}`);
    return { root, cfg: errors.length ? DEFAULTS : cfg, errors };
  } catch (e) {
    return { root, cfg: DEFAULTS, errors: [`.sdlc/config.json could not be read: ${e.message}`] };
  }
}

module.exports = { DEFAULTS, MODE_SETTINGS, load, findRoot, validate, merge };
