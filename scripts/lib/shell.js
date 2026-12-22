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

/** Split into segments on ; & | && || and newlines, honouring quotes. */
function segments(raw) {
  const text = stripHeredocs(raw.replace(/\\\r?\n/g, ' '));
  const out = [];
  let tokens = [];
  let cur = null;
  let quote = null;
  const endToken = () => { if (cur !== null) tokens.push(cur); cur = null; };
  const endSegment = () => { endToken(); if (tokens.length) out.push(tokens); tokens = []; };
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (quote) {
      if (c === quote) quote = null;
      else if (c === '\\' && quote === '"' && /["\\$`]/.test(text[i + 1] || '')) { i += 1; cur += text[i]; }
      else cur += c;
    } else if (c === "'" || c === '"') { quote = c; cur = cur ?? ''; }
    else if (c === '\\' && /[\s"'\\;&|()]/.test(text[i + 1] || '')) { i += 1; cur = (cur ?? '') + text[i]; }
    else if (c === '&' && (text[i - 1] === '>' || text[i + 1] === '>')) cur = (cur ?? '') + c;
    else if (/[;&|\n()]/.test(c)) endSegment();
    else if (/\s/.test(c)) endToken();
    else cur = (cur ?? '') + c;
  }
  endSegment();
  return out;
}

const WRAPPERS = new Set(['sudo', 'env', 'command', 'time', 'nohup', 'exec', '{', 'then', 'do', 'else', '!']);
const program = (token) => path.posix.basename(String(token).replace(/\\/g, '/')).replace(/\.exe$/i, '');

/** [{ env, program, args, text }] for every program the command line runs. */
function parse(raw, depth = 0) {
  const found = [];
  for (const tokens of segments(raw)) {
    const env = {};
    let i = 0;
    for (; i < tokens.length; i += 1) {
      const m = tokens[i].match(/^([A-Za-z_]\w*)=([\s\S]*)$/);
      if (m) env[m[1]] = m[2];
      else if (!WRAPPERS.has(tokens[i])) break;
    }
    if (i >= tokens.length) continue;
    const cmd = { env, program: program(tokens[i]), args: tokens.slice(i + 1), text: tokens.slice(i).join(' ') };
    const c = cmd.args.findIndex((a) => /^-[a-z]*c$/.test(a));
    if (depth < 3 && /^(ba|z|da)?sh$/.test(cmd.program) && c >= 0 && cmd.args[c + 1]) {
      parse(cmd.args[c + 1], depth + 1).forEach((n) => found.push({ ...n, env: { ...env, ...n.env } }));
    } else found.push(cmd);
  }
  return found;
}

const toNative = (p) => (process.platform === 'win32' ? p.replace(/^\/([a-zA-Z])(?=\/|$)/, '$1:') : p);

/** Every git call, with the directory it runs in. */
function gitCalls(raw, cwd) {
  let dir = cwd;
  const calls = [];
  for (const cmd of parse(raw)) {
    if (cmd.program === 'cd' && cmd.args[0]) { dir = path.resolve(dir, toNative(cmd.args[0])); continue; }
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
