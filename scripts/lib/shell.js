'use strict';
/**
 * A small shell reader: enough to know which programs a command line RUNS, so a guard can
 * tell `git push origin main` from `grep "git push origin main" notes.md`.
 * It is not a full shell. Known limits are listed in docs/architecture.md.
 */
const path = require('path');

const HEREDOC = /<<-?\s*(['"]?)([A-Za-z_]\w*)\1([^\n]*)\n([\s\S]*?)\n[ \t]*\2(?=\s|\)|$)/g;

const heredocBodies = (raw) => [...raw.matchAll(HEREDOC)].map((m) => m[4]);
const stripHeredocs = (raw) => raw.replace(HEREDOC, (_all, _q, _tag, rest) => `${rest}\n`);

/** PowerShell here-strings become ordinary single-quoted strings. */
const HERE_STRING = /@(['"])[ \t]*\r?\n([\s\S]*?)\r?\n\1@/g;
const inlineHereStrings = (raw) => raw.replace(HERE_STRING, (_all, _q, body) => `'${body.replace(/'/g, "''")}'`);

/** Split into segments on ; & | && || and newlines, honouring the quoting of bash or PowerShell. */
function segments(raw, ps) {
  const text = ps ? inlineHereStrings(raw).replace(/`\r?\n/g, ' ') : stripHeredocs(raw.replace(/\\\r?\n/g, ' '));
  const out = [];
  let tokens = [];
  let cur = null;
  let quote = null;
  const flush = () => { if (tokens.length) out.push(tokens); tokens = []; };
  const endToken = () => {
    const token = cur;
    cur = null;
    if (ps && (token === '{' || token === '}')) flush();
    else if (token !== null) tokens.push(token);
  };
  const endSegment = () => { endToken(); flush(); };
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    const next = text[i + 1] || '';
    if (quote) {
      if (ps && c === quote && next === quote) { i += 1; cur += c; }
      else if (c === quote) quote = null;
      else if (ps && quote === '"' && c === '`') { i += 1; cur += next; }
      else if (!ps && c === '\\' && quote === '"' && /["\\$`]/.test(next)) { i += 1; cur += next; }
      else cur += c;
    } else if (c === "'" || c === '"') { quote = c; cur = cur ?? ''; }
    else if (ps && c === '`') { i += 1; cur = (cur ?? '') + next; }
    else if (!ps && c === '\\' && /[\s"'\\;&|()]/.test(next)) { i += 1; cur = (cur ?? '') + next; }
    else if (c === '&' && (text[i - 1] === '>' || next === '>')) cur = (cur ?? '') + c;
    else if (/[;&|\n()]/.test(c)) endSegment();
    else if (/\s/.test(c)) endToken();
    else cur = (cur ?? '') + c;
  }
  endSegment();
  return out;
}

const WRAPPERS = new Set(['sudo', 'env', 'command', 'time', 'nohup', 'exec', '{', 'then', 'do', 'else', '!']);
const program = (token, ps) => {
  const name = path.posix.basename(String(token).replace(/\\/g, '/')).replace(/\.(exe|cmd)$/i, '');
  return ps ? name.toLowerCase() : name;
};

/** The command line another shell is asked to run: { text, ps }, or null. */
function nested(cmd) {
  const after = (i) => (i >= 0 && cmd.args[i + 1] !== undefined ? cmd.args.slice(i + 1).join(' ') : null);
  if (/^(ba|z|da)?sh$/.test(cmd.program)) { const i = cmd.args.findIndex((a) => /^-[a-z]*c$/.test(a)); return i >= 0 && cmd.args[i + 1] ? { text: cmd.args[i + 1], ps: false } : null; }
  if (/^(powershell|pwsh)$/i.test(cmd.program)) { const text = after(cmd.args.findIndex((a) => /^[-/]c(ommand)?$/i.test(a))); return text && { text, ps: true }; }
  if (/^cmd$/i.test(cmd.program)) { const text = after(cmd.args.findIndex((a) => /^\/\/?[ck]$/i.test(a))); return text && { text, ps: false }; }
  if (/^(iex|invoke-expression)$/i.test(cmd.program)) return { text: cmd.args.filter((a) => !/^-command$/i.test(a)).join(' '), ps: true };
  if (cmd.program === 'eval') return { text: cmd.args.join(' '), ps: false };
  return null;
}

/** [{ env, program, args, text }] for every program the command line runs. */
function parse(raw, ps = false, depth = 0) {
  const found = [];
  const session = {};
  for (const tokens of segments(raw, ps)) {
    const set = ps && tokens.join(' ').match(/^\$env:([A-Za-z_]\w*)\s*=\s*([\s\S]*)$/i);
    if (set) { session[set[1]] = set[2].trim(); continue; }
    const env = { ...session };
    let i = 0;
    for (; i < tokens.length; i += 1) {
      const m = !ps && tokens[i].match(/^([A-Za-z_]\w*)=([\s\S]*)$/);
      if (m) env[m[1]] = m[2];
      else if (!WRAPPERS.has(tokens[i])) break;
    }
    if (i >= tokens.length) continue;
    const cmd = { env, program: program(tokens[i], ps), args: tokens.slice(i + 1), text: tokens.slice(i).join(' ') };
    const inner = depth < 3 ? nested(cmd) : null;
    if (inner) parse(inner.text, inner.ps, depth + 1).forEach((n) => found.push({ ...n, env: { ...env, ...n.env } }));
    else found.push(cmd);
  }
  return found;
}

const toNative = (p) => (process.platform === 'win32' ? p.replace(/^\/([a-zA-Z])(?=\/|$)/, '$1:') : p);
const MOVES = new Set(['cd', 'pushd', 'chdir', 'sl', 'set-location', 'push-location']);

/** Every git call, with the directory it runs in. */
function gitCalls(raw, cwd, ps = false) {
  let dir = cwd;
  const calls = [];
  for (const cmd of parse(raw, ps)) {
    if (MOVES.has(cmd.program)) { const to = cmd.args.find((a) => !a.startsWith('-')); if (to) dir = path.resolve(dir, toNative(to)); continue; }
    if (cmd.program !== 'git') continue;
    let at = dir;
    let i = 0;
    for (; i < cmd.args.length && cmd.args[i].startsWith('-'); i += 1) {
      if (cmd.args[i] === '-C') { i += 1; at = path.resolve(at, toNative(cmd.args[i] || '.')); }
      else if (['-c', '--git-dir', '--work-tree', '--namespace'].includes(cmd.args[i])) i += 1;
    }
    calls.push({ env: cmd.env, dir: at, sub: cmd.args[i], args: cmd.args.slice(i + 1) });
  }
  return calls;
}

module.exports = { parse, gitCalls, heredocBodies };
