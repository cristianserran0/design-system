/* The system, read from its own files: its components (each file opens with
   what it is and the markup it expects) and its tokens. Nothing is written
   twice: what the checks and the MCP server say comes from here. */
import fs from 'fs';
import path from 'path';

export const ROOT = path.resolve(import.meta.dirname, '../..');
export const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const css = (dir) => fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.css')).sort().map((f) => `${dir}/${f}`);

// ---- tokens ----
const KINDS = [
  ['duration', /^--(duration|delay)/], ['easing', /^--ease/], ['radius', /^--radius/], ['shadow', /^--(shadow|volume)/],
  ['type', /^--(type|font|leading|weight|tracking)/], ['layer', /^--(z|layer)-/],
  ['space', /^--(space|gap|page|control-pad)/], ['border', /^--(border-(hairline|width)|focus)/],
];
/** Every token: { name, value, note, file, kind, px }. `value` is the first one
    given (light, a wide app); `px` its size where it states one. */
export function tokens() {
  const out = new Map();
  for (const file of css('tokens')) {
    const text = read(file);
    // (comments blanked, not removed: one can hold "--name: words", and the
    // note after a value is read from the same place in the original)
    const bare = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    for (const m of bare.matchAll(/(--[a-zA-Z][\w-]*)\s*:\s*([^;{}]+?)\s*[;}]/g)) {
      const [, name, raw] = m;
      const note = (/^[ \t]*\/\*([\s\S]*?)\*\//.exec(text.slice(m.index + m[0].length)) || [])[1] || '';
      if (out.has(name)) continue;
      const value = raw.replace(/\s+/g, ' ').trim();
      const kind = (KINDS.find(([, re]) => re.test(name)) || [])[0] || (file.endsWith('color.css') ? 'colour' : 'size');
      out.set(name, { name, value, note: note.replace(/\s+/g, ' ').trim(), file, kind, px: size(value) });
    }
  }
  return out;
}
/** The text styles whose letters are this many px, on a wide app. */
export function textStyles(all, px) {
  return [...all.values()].filter((t) => /^--type-/.test(t.name) && all.has(`${t.name}-tracking`))
    .filter((t) => (all.get((/var\((--font-size-[\w-]+)\)/.exec(t.value) || [])[1]) || {}).px === px).map((t) => t.name);
}
/** A length in px, or a time in ms, where the value is only that. */
export function size(value) {
  const m = /^(-?\d*\.?\d+)(px|rem|ms|s)$/.exec(value.trim());
  return m ? +m[1] * { px: 1, rem: 16, ms: 1, s: 1000 }[m[2]] : null;
}

// ---- components ----
const upper = (t) => t[0].toUpperCase() + t.slice(1);
const opening = (text) => (/^\s*(?:---\s*)?\/\*([\s\S]*?)\*\//.exec(text) || [])[1] || '';
/** Every component: { name, what, level, file, contract, markup, tokens, classes, options, script }. */
export function components() {
  const files = [['core/base.css', 'core'], ['core/prose.css', 'core'], ...css('core/components').map((f) => [f, 'core']), ...css('core/workspace').map((f) => [f, 'core']), ...css('scoped').map((f) => [f, 'scoped'])];
  return files.map(([file, level]) => {
    const text = read(file), name = path.basename(file, '.css');
    const contract = opening(text).replace(/^\n+|\s+$/g, '').replace(/^ {3}/gm, '').trim();
    const rules = text.replace(/\/\*[\s\S]*?\*\//g, ' ');
    return {
      name, level, file, contract,
      // the first sentence, without the name it starts with
      what: upper((/^([\s\S]*?[.:])(?=\s|$)/.exec(contract.replace(/^[^.\n]{0,30}?:\s+(?=\S)/, '')) || [, contract])[1].replace(/\s+/g, ' ').replace(/:$/, '.')),
      // the lines of its markup: from one that opens a tag to the next blank line
      markup: [...contract.matchAll(/^[ ]*<[a-zA-Z][\s\S]*?(?=\n\s*\n|$(?![\s\S]))/gm)].map((m) => m[0].replace(/^\n+/, '')),
      tokens: [...new Set([...rules.matchAll(/var\(\s*(--[\w-]+)/g)].map((m) => m[1]))].sort(),
      classes: [...new Set([...rules.matchAll(/\.([a-z][\w-]*)/g)].map((m) => m[1]))].sort(),
      options: options(contract, rules),
      rules: guidance(contract),
      scripts: [...new Set([...contract.matchAll(/behaviour\/([\w-]+\.js)/g)].map((m) => `behaviour/${m[1]}`))],
    };
  });
}
/* The values a data attribute takes: from the contract's list of properties
   ("data-type   primary (default) | outlined | ghost"), where it gives them. */
function options(contract) {
  const out = {};
  for (const m of contract.matchAll(/^\s*(data-[\w-]+)\s{2,}((?:[\w-]+(?: \(default\))?\s*\|\s*)+[\w-]+(?: \(default\))?)\s*$/gm))
    out[m[1]] = m[2].split('|').map((v) => v.replace('(default)', '').trim());
  return out;
}
/* When to use it and when not, from the contract's RULES: { level, rule, why,
   checks }. `level` is "must" (without it the component is wrong) or "should"
   (right unless there is a reason, which is then said). `checks` are the codes
   lint.mjs reports it under: none means only a reader can tell. */
function guidance(contract) {
  const block = (/^RULES\n([\s\S]*?)(?=\n\s*\n|$(?![\s\S]))/m.exec(contract) || [])[1] || '';
  return [...block.matchAll(/^ {2}(must|should) +([\s\S]*?)(?=^ {2}(?:must|should) |$(?![\s\S]))/gm)].map(([, level, raw]) => {
    const text = raw.replace(/\s+/g, ' ').trim(), codes = /\s*\[([a-z, -]+)\]/.exec(text);
    const [rule, why = ''] = text.replace(codes ? codes[0] : '', '').split(/\s*Why: /);
    return { level, rule, why, checks: codes ? codes[1].split(/,\s*/) : [] };
  });
}
export const structure = () => read('STRUCTURE.md');

// ---- names that are nearly right ----
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
/** The names closest to one that does not exist, best first. */
export function near(name, names, max = 3) {
  const n = name.toLowerCase();
  return names.map((x) => ({ x, d: x.includes(n) || n.includes(x) ? 1 : distance(n, x) }))
    .filter(({ x, d }) => d <= Math.max(2, Math.floor(Math.max(x.length, n.length) / 3)))
    .sort((a, b) => a.d - b.d || a.x.length - b.x.length).slice(0, max).map(({ x }) => x);
}
