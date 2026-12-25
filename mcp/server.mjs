#!/usr/bin/env node
/* The design system, for a coding agent: an MCP server over stdio, on the
   machine where the code is written. It reads this package's own files and
   writes nothing, and calls nothing outside.

     claude mcp add csds -- node node_modules/csds/mcp/server.mjs

   Three tools: list_components, get_component, check_snippet. What they say is
   read from each component file's opening comment, the token files, and the same
   rules check-tokens.mjs enforces (scripts/lib/), so it cannot drift from them.
   A wrong name comes back as a result the model can act on, with the names
   closest to it, not as a protocol error. */
import readline from 'readline';
import { VERSION, components, tokens, near } from '../scripts/lib/system.mjs';
import { lintCss, lintMarkup, lintUse } from '../scripts/lib/lint.mjs';

const COMPONENTS = components(), TOKENS = tokens();
const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const LAYERS = 'tokens, reset, base, prose, layout, components';

const INSTRUCTIONS = `csds, a design system in plain CSS. Before writing a control, look for it with list_components, then read it with get_component: use its markup as written, and add no CSS for what it already does. For new CSS, every value is var(--token) (no colours, lengths, durations, or z-indexes), rules go inside @layer components, and a class names what a thing is, never how it looks. Text is font: var(--type-…) with letter-spacing: var(--type-…-tracking). A component's rules say when to use it: "must" is a requirement; "should" is the right choice unless there is a reason, and then say the reason. Run check_snippet on what you wrote, and again after fixing it.`;

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const TOOLS = [
  {
    name: 'list_components', title: 'List the components', annotations: READ,
    description: 'Every component of the design system: its name and what it is for. "prose" and "base" are what plain elements look like, in an article and anywhere. level "core" is for any app; "scoped" was built for one app, so use it only for that same thing. Start here, then get_component.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'get_component', title: 'Read a component', annotations: READ,
    description: 'One component: the markup it expects, its options and states, its rules (when to use it and when not, each with why), the stylesheet to import, the script it needs, if any, and the tokens it reads with their values.',
    inputSchema: { type: 'object', properties: { name: { type: 'string', description: 'A name from list_components, for example "button".' } }, required: ['name'], additionalProperties: false },
  },
  {
    name: 'check_snippet', title: 'Check CSS or markup', annotations: READ,
    description: 'Checks a piece of CSS or HTML against the system\'s rules, and says how to fix each thing it finds, with the token to use. It checks values, tokens that do not exist, styles in markup, and the options and names of components; it does not judge how the result looks, and it does not measure contrast.',
    inputSchema: {
      type: 'object',
      properties: { code: { type: 'string', description: 'The CSS or the markup.' }, language: { type: 'string', enum: ['css', 'html'], description: 'Left out, it is told from the code.' } },
      required: ['code'], additionalProperties: false,
    },
  },
];

const ok = (text, structuredContent) => ({ content: [{ type: 'text', text }], structuredContent, isError: false });
const no = (text) => ({ content: [{ type: 'text', text }], isError: true });

const call = {
  list_components() {
    const list = COMPONENTS.map(({ name, level, what }) => ({ name, level, what }));
    return ok(list.map((c) => `- ${c.name}${c.level === 'scoped' ? ' (scoped)' : ''}: ${c.what}`).join('\n'), { components: list });
  },
  get_component({ name }) {
    if (typeof name !== 'string' || !name.trim()) return no('Give the name of a component. list_components has them.');
    const asked = name.trim().toLowerCase().replace(/\.css$/, '').replace(/[\s_]+/g, '-');
    const c = COMPONENTS.find((x) => x.name === asked);
    if (!c) {
      const close = near(asked, COMPONENTS.map((x) => x.name));
      return no(`There is no component "${name.slice(0, 80)}".${close.length ? ` Did you mean ${close.join(', ')}?` : ''} list_components has every name. If none is it, the system does not have one: build it from tokens, and say so.`);
    }
    const uses = c.tokens.map((n) => ({ name: n, value: (TOKENS.get(n) || {}).value || null }));
    const out = {
      name: c.name, level: c.level, import: `csds/${c.file}`, scripts: c.scripts.map((s) => `csds/${s}`),
      description: c.contract, markup: c.markup, options: c.options, rules: c.rules, tokens: uses,
    };
    return ok([
      `# ${c.name} (${c.level})`, c.contract,
      `Import: @import "csds/${c.file}"; after the tokens, with the layers declared once: @layer ${LAYERS};`,
      ...(out.scripts.length ? [`Script: ${out.scripts.join(', ')}`] : []),
      `Tokens it reads:\n${uses.map((t) => `  ${t.name}: ${t.value || '(not in tokens/)'}`).join('\n')}`,
    ].join('\n\n'), out);
  },
  check_snippet({ code, language }) {
    if (typeof code !== 'string' || !code.trim()) return no('Give the CSS or the markup to check, as code.');
    if (code.length > 50_000) return no('Too long: send one component at a time, 50,000 characters at most. For whole files, run node node_modules/csds/scripts/check-tokens.mjs --json <folder>.');
    const html = language ? language === 'html' : /^\s*</.test(code);
    // declarations on their own are CSS too, but the last may have no ";"
    const css = html || /[{}]/.test(code) ? code : `${code.trim().replace(/;?$/, ';')}`;
    const violations = html ? [...lintMarkup(code), ...lintUse(code)].sort((a, b) => a.line - b.line) : lintCss(css);
    const read = html ? 'html' : 'css';
    if (!violations.length && !html && !/[\w-]+\s*:/.test(css)) return no('There is no CSS declaration or HTML tag in that.');
    return ok(violations.length
      ? `${violations.length} to fix (read as ${read}):\n` + violations.map((v) => `- line ${v.line}, ${v.code}${v.level === 'should' ? ' (should)' : ''}: ${v.found}\n  ${v.message}. ${v.fix}`).join('\n')
      : `Nothing to fix (read as ${read}). How it looks, and its contrast, were not checked.`,
    { language: read, status: violations.length ? 'violations' : 'passed', violations });
  },
};

const send = (m) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...m }) + '\n');
readline.createInterface({ input: process.stdin }).on('line', (line) => {
  if (!line.trim()) return;
  let m;
  try { m = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: 'Parse error: one JSON-RPC message per line' } }); }
  if (!m || Array.isArray(m) || m.jsonrpc !== '2.0' || typeof m.method !== 'string') {
    if (m && !Array.isArray(m) && ('result' in m || 'error' in m)) return;   // an answer to nothing we asked
    return send({ id: (m && m.id) ?? null, error: { code: -32600, message: 'Invalid Request: one JSON-RPC 2.0 message' } });
  }
  if (m.id === undefined) return;   // a notification
  const params = m.params && typeof m.params === 'object' ? m.params : {};
  const result = (r) => send({ id: m.id, result: r });
  switch (m.method) {
    case 'initialize':
      return result({
        protocolVersion: PROTOCOLS.includes(params.protocolVersion) ? params.protocolVersion : PROTOCOLS[0],
        capabilities: { tools: {} }, serverInfo: { name: 'csds', title: 'csds design system', version: VERSION }, instructions: INSTRUCTIONS,
      });
    case 'ping': return result({});
    case 'tools/list': return result({ tools: TOOLS });
    case 'tools/call': {
      if (!Object.hasOwn(call, params.name)) return send({ id: m.id, error: { code: -32602, message: `Unknown tool: ${String(params.name).slice(0, 100)}. tools/list gives the names.` } });
      try { return result(call[params.name](params.arguments && typeof params.arguments === 'object' ? params.arguments : {})); }
      catch (e) { return result(no(`The server failed on that: ${e.message}`)); }
    }
    default: return send({ id: m.id, error: { code: -32601, message: 'Method not found' } });
  }
});
