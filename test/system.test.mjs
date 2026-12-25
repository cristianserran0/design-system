import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { components, tokens } from '../scripts/lib/system.mjs';
import { lintCss, lintUse } from '../scripts/lib/lint.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const SCHEMA = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/output.schema.json'), 'utf8'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'csds-'));
test.after(() => fs.rmSync(dir, { recursive: true }));
const app = (name, css) => { const d = path.join(dir, name); fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'a.css'), css); return d; };
const run = (script, args, env = {}, cwd = dir) => spawnSync(process.execPath, [path.join(ROOT, 'scripts', script), ...args], { encoding: 'utf8', env: { ...process.env, ...env }, cwd });

/* Enough of JSON Schema for this one: required, enum, type, items, properties. */
function fits(value, schema, at = '$') {
  if (schema.enum) assert.ok(schema.enum.includes(value), `${at}: ${value} is not in the schema`);
  if (schema.type) { const t = Array.isArray(value) ? 'array' : Number.isInteger(value) && schema.type === 'integer' ? 'integer' : typeof value; assert.equal(t, schema.type, at); }
  for (const k of schema.required || []) assert.ok(k in value, `${at}.${k} is missing`);
  for (const [k, s] of Object.entries(schema.properties || {})) if (value[k] !== undefined) fits(value[k], s, `${at}.${k}`);
  if (schema.items) value.forEach((v, i) => fits(v, schema.items, `${at}[${i}]`));
}
const answer = (r) => { const o = JSON.parse(r.stdout); fits(o, SCHEMA); return o; };

test('tokens: passed is 0, violations 1, could not run 2', () => {
  let r = run('check-tokens.mjs', ['--json', app('good', '.a { margin: var(--space-3) }')]);
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.equal(answer(r).status, 'passed');
  r = run('check-tokens.mjs', ['--json', app('bad', '.a {\n  margin: 12px;\n  color: var(--text-stong)\n}')]);
  assert.equal(r.status, 1);
  const o = answer(r);
  assert.deepEqual(o.violations.map((v) => [v.code, v.line]), [['raw-size', 2], ['unknown-token', 3]]);
  assert.match(o.violations[0].fix, /--space-3/); assert.match(o.violations[1].fix, /--text-strong/);
  r = run('check-tokens.mjs', ['--json', 'nowhere']);
  assert.equal(r.status, 2); assert.equal(answer(r).error.code, 'no-such-folder');
  r = run('check-tokens.mjs', ['--jsn']);
  assert.equal(r.status, 2); assert.match(r.stderr, /Unknown option --jsn/);
});

test('contrast and snapshot: no browser, or nothing to read, is 2, not 1', (t) => {
  let r = run('snapshot.mjs', ['--json']);
  assert.equal(r.status, 2); assert.equal(answer(r).error.code, 'bad-argument');
  r = run('snapshot.mjs', ['save', 'x.json', '--json']);
  assert.equal(r.status, 2); assert.match(answer(r).error.code, /^no-(build|browser)$/);
  r = run('check-contrast.mjs', ['--json']);
  if (r.status === 2 && answer(r).error.code === 'no-browser') return t.skip('no browser here');
  assert.equal(r.status, 0, r.stderr); assert.equal(answer(r).status, 'passed');
});

test('a colour that is too weak is a contrast violation, with its ratio', (t) => {
  // a copy of the system with one text colour spoiled
  const copy = path.join(dir, 'copy'); fs.cpSync(ROOT, copy, { recursive: true, filter: (f) => !f.includes('.git') });
  const file = path.join(copy, 'tokens/color.css');
  const css = fs.readFileSync(file, 'utf8'), spoiled = css.replace(/(--text-default:\s*)[^;]+;/, '$1#999;');
  assert.notEqual(spoiled, css); fs.writeFileSync(file, spoiled);
  const r = spawnSync(process.execPath, [path.join(copy, 'scripts/check-contrast.mjs'), '--json'], { encoding: 'utf8' });
  if (r.status === 2 && answer(r).error.code === 'no-browser') return t.skip('no browser here');
  assert.equal(r.status, 1);
  const v = answer(r).violations[0];
  assert.equal(v.code, 'low-contrast-text'); assert.ok(v.ratio < v.needs); assert.match(v.found, /^--text-default on --/);
});

test('every component file says what it is, and every token it reads exists', () => {
  const known = tokens();
  for (const c of components()) {
    assert.ok(c.contract.length > 40, `${c.file} has no opening comment`);
    assert.deepEqual(c.tokens.filter((n) => !known.has(n)), [], c.file);
  }
});

test('the button contract holds for a snippet', () => {
  assert.deepEqual(lintUse('<button class="button" data-type="outlined"><span>Cancel</span></button>'), []);
  assert.deepEqual(lintUse('<button class="button" data-type="ghost" data-has-text="false" aria-label="Close"><svg></svg></button>'), []);
  assert.deepEqual(lintUse('<button class="button" data-type="danger"><span>Go</span></button>').map((v) => v.code), ['unknown-option']);
  assert.deepEqual(lintUse('<button class="button">Go</button>').map((v) => v.code), ['button-label']);
  assert.match(lintCss('.a { font-size: 14px }')[0].fix, /At 14px: .*--type-caption/);
  assert.ok(components().some((c) => c.name === 'prose' && /blockquote/.test(c.contract)));
  assert.deepEqual(lintCss('.a { border-radius: 8px }').map((v) => v.fix), ['Use var(--radius-md).']);
});

test('rules: each has a level and a why, and every check it names exists', () => {
  const all = components().flatMap((c) => c.rules.map((r) => ({ ...r, file: c.file })));
  const lint = fs.readFileSync(path.join(ROOT, 'scripts/lib/lint.mjs'), 'utf8');
  assert.ok(all.length >= 11, `${all.length} rules read`);
  for (const r of all) {
    assert.ok(r.rule.length > 20 && r.why.length > 20, `${r.file}: ${r.rule}`);
    for (const code of r.checks) assert.ok(lint.includes(`'${code}'`), `${r.file} names ${code}, which nothing checks`);
  }
  // a RULES block nobody can read as data would fail silently
  for (const c of components()) if (/^RULES$/m.test(c.contract)) assert.equal(c.rules.length, c.contract.match(/^ {2}(must|should) /gm).length, c.file);
});

test('a reason is only on a control that can be reached', () => {
  assert.deepEqual(lintUse('<button type="button" class="menu-item" disabled aria-description="Why"><span>New chat</span></button>').map((v) => v.code), ['reason-unreachable']);
  for (const m of components().find((x) => x.name === 'tooltip').markup) assert.deepEqual(lintUse(m), []);
});

test('a menu\'s search, by the number of its rows', () => {
  const from = +tokens().get('--menu-search-min').value;
  const menu = (n, search = '') => `<div class="dropdown" popover><div></div>${search}<ul class="menu">${'<li><button type="button" class="menu-item"><span>A</span></button></li>'.repeat(n)}</ul></div>`;
  const search = '<div class="menu-search"><input class="field" data-type="ghost" type="search" aria-label="Search chats"></div>';
  const codes = (html) => lintUse(html).map((v) => `${v.level} ${v.code}`);
  assert.deepEqual(codes(menu(from - 1)), []); assert.deepEqual(codes(menu(from, search)), []);
  assert.deepEqual(codes(menu(from)), ['should menu-search-missing']);
  assert.deepEqual(codes(menu(from - 1, search)), ['should menu-search-early']);
  assert.deepEqual(codes(menu(0, search).replace('</ul>', '{rows}</ul>')), []);
  assert.deepEqual(codes(menu(from, search.replace(/ aria-label="[^"]*"/, ''))), ['must field-name']);
  // a label only tells one group from another
  const group = (name) => `<p class="menu-label">${name}</p><ul class="menu"><li><a class="menu-item" href="/"><span>A</span></a></li></ul>`;
  assert.deepEqual(codes(`<div class="dropdown" popover>${group('One')}</div>`), ['should menu-label-alone']);
  assert.deepEqual(codes(`<div class="dropdown" popover>${group('One')}${group('Two')}</div>`), []);
  // the system's own example keeps to its own rules
  const c = components().find((x) => x.name === 'dropdown');
  assert.ok(c.markup.some((m) => /menu-search/.test(m)));
  for (const m of c.markup) assert.deepEqual(codes(m), []);
});

test('the MCP server: the handshake, three tools, and a wrong name it can recover from', () => {
  const ask = (...messages) => spawnSync(process.execPath, [path.join(ROOT, 'mcp/server.mjs')], { encoding: 'utf8', input: messages.map((m) => (typeof m === 'string' ? m : JSON.stringify({ jsonrpc: '2.0', ...m }))).join('\n') + '\n' })
    .stdout.trim().split('\n').map((l) => JSON.parse(l));
  const tool = (id, name, args) => ({ id, method: 'tools/call', params: { name, arguments: args } });
  const r = ask(
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '0' } } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' },
    tool(3, 'list_components', {}),
    tool(4, 'get_component', { name: 'Button' }),
    tool(5, 'get_component', { name: 'buton' }),
    tool(6, 'check_snippet', { code: 'margin: 12px' }),
    tool(7, 'check_snippet', { code: '.a { margin: var(--space-3) }' }),
    tool(8, 'check_snippet', { code: '<div style="color: red">x</div>' }),
    tool(9, 'check_snippet', { code: 'hello' }),
    tool(10, 'toString', {}),
    { id: 11, method: 'nope' },
    'not json',
  );
  assert.equal(r.length, 12);   // the notification is not answered
  assert.equal(r[0].result.protocolVersion, '2025-06-18'); assert.match(r[0].result.instructions, /check_snippet/);
  assert.deepEqual(r[1].result.tools.map((t) => [t.name, t.annotations.readOnlyHint]), [['list_components', true], ['get_component', true], ['check_snippet', true]]);
  assert.equal(r[2].result.structuredContent.components.length, components().length);
  assert.equal(r[3].result.structuredContent.import, 'csds/core/components/button.css');
  assert.equal(r[4].result.isError, true); assert.match(r[4].result.content[0].text, /Did you mean button/);
  assert.equal(r[5].result.structuredContent.violations[0].code, 'raw-size');
  assert.equal(r[6].result.structuredContent.status, 'passed');
  assert.equal(r[7].result.structuredContent.violations[0].code, 'style-attribute');
  assert.equal(r[8].result.isError, true);
  assert.equal(r[9].error.code, -32602); assert.equal(r[10].error.code, -32601); assert.equal(r[11].error.code, -32700);
});
