/* Token gate: every value lives in csds/tokens/, and nowhere else.
 *
 * Outside tokens/, a stylesheet may only reference values, never state them:
 *   - no colour literals            (#hex, rgb(), oklch(), named colours ...)
 *   - no lengths, durations, angles (16px, 1rem, 200ms, 45deg ...) except
 *     inside an @media condition, where var() is not allowed
 *   - no easing curves              (cubic-bezier())
 *   - type only through text styles (font, font-size, line-height, ... must
 *     be var(--type-*) / var(--weight-*))
 *   - no z-index literals
 *   - no var() of a token that does not exist: a browser says nothing about it
 * And in components/pages: no <style> blocks and no style="" attributes --
 * styling lives in a stylesheet, and a strict CSP (style-src 'self') would
 * block both anyway.
 *
 * What it reads: the system's own folder (the one above this script), and
 * every folder named on the command line, which is an app's own source:
 *   node node_modules/csds/scripts/check-tokens.mjs src public/js
 * The app's stylesheets and components are held to the same rules.
 *
 * It also lists the tokens nothing reads. That is a report, not a failure:
 * a script can put a name together, and an app not named here can read one.
 * A token kept on purpose says so in the comment on its line ("kept: why").
 *
 * Self-tests first, on fixtures with a known answer, so the gate cannot pass
 * by silently matching nothing.
 *
 * The rules are in lib/lint.mjs. --json answers as data, and the exit code says
 * whether it passed (0), found violations (1), or could not run (2): lib/report.mjs.
 */
import fs from 'fs';
import path from 'path';
import { lintCss, lintMarkup } from './lib/lint.mjs';
import { reporter } from './lib/report.mjs';
import { tokens as declared } from './lib/system.mjs';

const report = reporter('tokens', 'Usage: node check-tokens.mjs [--json] <folder>…, each an app\'s own source.');
const broken = (words) => report.error('self-test-failed', words, 'The check is not to be trusted until this is fixed: it is in csds/scripts/.', `SELF-TEST FAILED: ${words}`);

// The system's folder, and the apps' (named on the command line). Values
// live in the system's token files only.
const SYSTEM = path.relative('.', path.resolve(import.meta.dirname, '..')) || '.';
const APPS = report.args;
for (const d of APPS) if (!fs.existsSync(d) || !fs.statSync(d).isDirectory()) report.error('no-such-folder', `There is no folder "${d}" in ${process.cwd()}.`, 'Run it from the app\'s folder, and name folders inside it.');
const ROOTS = [SYSTEM, ...APPS];
const TOKENS = path.join(SYSTEM, 'tokens');

// Tokens nothing reads. `tokens` and `code` are lists of file contents. A
// token is read when code names it, or when a token that is read does.
function unread(tokens, code) {
  const names = t => t.match(/--[a-zA-Z][\w-]*/g) || [];
  const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|\s)\/\/.*$/gm, ' ');
  const values = new Map(), kept = new Set(), read = new Set(code.flatMap(t => names(strip(t))));
  for (const t of tokens) {
    for (const m of t.matchAll(/(--[a-zA-Z][\w-]*)\s*:[^\n]*\/\*[^\n]*\bkept:/g)) kept.add(m[1]);
    const rest = strip(t).replace(/(--[a-zA-Z][\w-]*)\s*:\s*([^;{}]+)(?=[;}])/g, (_, name, value) => {
      values.set(name, [...(values.get(name) || []), ...names(value)]);
      return '';
    });
    names(rest).forEach(n => read.add(n));   // a token file's own rules
  }
  const todo = [...read, ...kept];
  kept.forEach(n => read.add(n));
  while (todo.length) for (const n of values.get(todo.pop()) || []) if (!read.has(n)) { read.add(n); todo.push(n); }
  return [...values.keys()].filter(n => !read.has(n)).sort();
}

// ---- self-test ----
const DIRTY = `.a {
  color: #fff;
  background: rgb(0 0 0 / 0.5);
  border-color: white;
  margin: 1rem;
  transition: opacity 200ms cubic-bezier(0, 0, 1, 1);
  transform: rotate(45deg);
  box-shadow: var(--shadow-sm),
              0 0 8px var(--shadow-tint);
  font-size: var(--font-size-16);
  font: 300 1rem/1.6 Inter;
  z-index: 10;
  --local: 4px;
}
.b { margin: 3px }`;
const CLEAN = `/* comments may say 16px, #fff and white */
@media (max-width: 736px) {
  .a {
    color: var(--text-strong);
    margin-left: calc((var(--content-max) - 100vw) / 2);
    font: var(--type-body);
    letter-spacing: var(--type-body-tracking);
    font-style: italic;
    width: 100%;
    grid-template-columns: repeat(4, 1fr);
    opacity: 1;
  }
}`;
const want = ['colour literal', 'colour literal', 'colour literal', 'literal 1rem', 'literal 200ms',
  'easing literal', 'literal 45deg', 'literal 8px', 'font-size not from a text style', 'literal 1rem',
  'font not from a text style', 'z-index literal', 'custom property declared outside tokens/', 'literal 3px'];
const dirty = lintCss(DIRTY, { unknown: false }), got = dirty.map(v => v.message);
const missing = want.filter(w => !got.includes(w));
const dirtyLines = new Set(dirty.map(v => v.line));
if (missing.length || dirtyLines.size !== 12) {
  broken(`violations not caught: ${missing.join('; ') || '(none)'}; declarations flagged ${dirtyLines.size}/12`);
}
const falsePos = lintCss(CLEAN);
if (falsePos.length) {
  broken('clean fixture flagged:\n' + falsePos.map(v => `  ${v.line}: ${v.message}`).join('\n'));
}

if (lintCss('.a { margin: var(--spcae-4) }').map(v => v.code).join() !== 'unknown-token') broken('a token that does not exist was not caught');

const UNREAD = unread([`:root {
  --used: 1px; --base: 2px; --built: var(--base);
  --dead: 3px; --only-dead: 4px; --chain: var(--only-dead);
  --held: 5px;   /* kept: may return */
}`], ['.a { margin: var(--used) } /* --dead */', "ms('--built'); // --chain"]).join(' ');
if (UNREAD !== '--chain --dead --only-dead') {
  broken(`unread tokens reported as: ${UNREAD || '(none)'}`);
}

// ---- the codebase ----
const walk = (d, ext) => fs.readdirSync(d, { withFileTypes: true }).flatMap(f => {
  const p = path.join(d, f.name);
  return f.isDirectory() ? walk(p, ext) : ext.includes(path.extname(p)) ? [p] : [];
});

const sheets = ROOTS.flatMap(d => walk(d, ['.css'])).filter(f => !f.startsWith(TOKENS + path.sep));
const tokenFiles = walk(TOKENS, ['.css']);
if (!sheets.length || !tokenFiles.length) {
  broken(`found ${sheets.length} stylesheets and ${tokenFiles.length} token files`);
}

// Every declared token is known to the reader, or "no such token" would be wrong.
const known = declared();
const missed = tokenFiles.flatMap(f => [...fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ' ').matchAll(/(--[a-zA-Z][\w-]*)\s*:/g)].map(m => m[1])).filter(n => !known.has(n));
if (missed.length) broken(`declared, but not read: ${[...new Set(missed)].join(', ')}`);

const components = ROOTS.flatMap(d => walk(d, ['.astro']));
const violations = [[sheets, lintCss], [components, lintMarkup]].flatMap(([files, lint]) =>
  files.flatMap(file => lint(fs.readFileSync(file, 'utf8')).map(v => ({ file, ...v }))));

report.say(`✓ self-test: fixtures caught ${want.length}/${want.length} violations, 0 false positives`);
report.say(`checked ${sheets.length} stylesheets and ${components.length} components against ${tokenFiles.length} token files`);
if (violations.length)
  report.complain(`\n${violations.length} value(s) outside tokens/:\n` + violations.map(v => `  ${v.file}:${v.line}  ${v.message}\n      ${v.found}\n      → ${v.fix}`).join('\n'));
else report.say('✓ every value comes from tokens');

// The checks themselves are left out: a token only they name styles nothing.
const code = ROOTS.flatMap(d => walk(d, ['.css', '.js', '.mjs', '.ts', '.tsx', '.astro', '.html']))
  .filter(f => !f.startsWith(TOKENS + path.sep) && !f.startsWith(path.join(SYSTEM, 'scripts') + path.sep));
const idle = unread(tokenFiles.map(f => fs.readFileSync(f, 'utf8')), code.map(f => fs.readFileSync(f, 'utf8')));
if (!violations.length) report.say(idle.length ? `${idle.length} token(s) nothing reads (a report, not a failure):\n  ${idle.join('\n  ')}` : '✓ every token is read');
report.done({
  summary: { stylesheets: sheets.length, components: components.length, tokenFiles: tokenFiles.length },
  violations,
  // one note, not one each: with an app left out, most of the list is wrong
  notes: idle.length ? [{ code: 'unread-tokens', names: idle, message: 'Nothing in the folders named reads these tokens.', fix: 'Only if every app that uses the system was named: remove them, or say why one stays with "kept: why" in the comment on its line.' }] : [],
});
