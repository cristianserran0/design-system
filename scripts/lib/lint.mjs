/* The rules, as functions: what check-tokens.mjs runs on files and the MCP
   server on a snippet. Each violation is
     { code, line, found, message, fix }
   `code` is stable, for a program; `message` says what is wrong and `fix` what
   to write, for whoever reads it. */
import { tokens, components, size, near, textStyles } from './system.mjs';

const COLOUR_FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const HEX = /#[0-9a-f]{3,8}\b/i;
const NAMED = /(?<![\w-])(?:white|black|red|green|blue|gray|grey|silver|navy|orange|purple|yellow)(?![\w-])/i;
const DIMENSION = /(?<![\w.-])-?\d*\.?\d+(?:px|rem|em|ms|s|deg|turn|vh|vw|svh|dvh|ch|ex)\b/;
const ALLOWED_DIMENSION = /^(?:100vw|100vh|100cqi)$/;
const TYPE_PROPS = /^(?:font|font-size|font-family|font-weight|line-height|letter-spacing)$/;
const TYPE_VALUE = /^var\(--(?:type|weight)-[\w-]+\)$/;

const TOKENS = tokens();
const COMPONENTS = components();

/* The token for a size: the one that is exactly it, or the two around it. */
function forSize(prop, literal) {
  const px = size(literal.replace(/^-/, ''));
  const time = /m?s$/.test(literal) && !/rem|em$/.test(literal);
  const kind = time ? 'duration' : /radius/.test(prop) ? 'radius' : /border|outline/.test(prop) ? 'border' : /^(?:margin|padding|gap|row-gap|column-gap|inset|top|left|right|bottom|scroll-)/.test(prop) ? 'space' : null;
  const plain = [...TOKENS.values()].filter((t) => t.px !== null && (kind ? t.kind === kind : t.kind === 'space' || t.kind === 'size'));
  const pool = kind === 'space' ? plain.filter((t) => /^--space-/.test(t.name)) : plain;
  if (px === null || !pool.length) return 'Use a token from tokens/, or add one there if none means this.';
  const minus = literal.startsWith('-') ? ' (negative: calc(-1 * var(…)))' : '';
  const name = (t) => `var(${t.name}) (${t.px}${time ? 'ms' : 'px'})`;
  const same = pool.filter((t) => t.px === px).sort((a, b) => (b.kind === 'space') - (a.kind === 'space'));
  if (same.length) return `Use ${same.slice(0, 3).map((t) => `var(${t.name})`).join(', or ')}${minus}.${same.length > 1 ? ' Pick the one whose name means this.' : ''}`;
  const sorted = [...pool].sort((a, b) => a.px - b.px), above = sorted.find((t) => t.px > px), below = sorted.filter((t) => t.px < px).at(-1);
  return `No token is ${literal}. The nearest: ${[below, above].filter(Boolean).map(name).join(', ')}${minus}.`;
}
/* The text styles of the size asked for, or the whole choice. */
function forType(value) {
  const px = size((value.match(/(?<![\w.-])\d*\.?\d+(?:px|rem)\b/) || [''])[0]);
  const same = px === null ? [] : textStyles(TOKENS, px);
  return 'Take a whole text style, font: var(--type-…) with letter-spacing: var(--type-…-tracking). ' + (same.length
    ? `At ${px}px: ${same.join(', ')}. Pick the one whose name means this.`
    : `${px === null ? '' : `None is ${px}px. `}They are --type-body, --type-caption (smaller, beside something), --type-heading, and the others in tokens/type.css.`);
}
function forColour(prop) {
  if (/^(?:background|background-color|background-image)$/.test(prop)) return 'Use a surface or a fill by its role: var(--bg-base), var(--bg-modal), var(--fill-subtle)… A hover is not a colour of its own: it is var(--state-hovered) painted over the face.';
  if (/border|outline/.test(prop)) return 'Use var(--border-subtle), var(--border-default), or another --border-* token.';
  if (/shadow/.test(prop)) return 'Use a whole shadow: var(--shadow-control), or another --shadow-* token.';
  return 'Use a text colour by its role: var(--text-default), var(--text-strong) for titles, var(--text-subtle) for what comes beside.';
}

/** A stylesheet, or declarations on their own. `unknown: false` leaves out the
    check for tokens that do not exist. */
export function lintCss(text, { unknown = true } = {}) {
  const out = [];
  const css = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const at = (i) => css.slice(0, i).split('\n').length;
  // Whole declarations, across line breaks, up to a ';' or, for the last one
  // in a block, its '}'. A selector (a:hover {) or an @media condition meets
  // a '{' first, so neither matches.
  for (const m of css.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)) {
    const [whole, prop, raw] = m;
    const value = raw.replace(/\s+/g, ' ').trim(), found = whole.replace(/\s+/g, ' ').trim(), line = at(m.index);
    const add = (code, message, fix) => out.push({ code, line, found, message, fix });
    if (prop.startsWith('--')) { add('custom-property', 'custom property declared outside tokens/', 'Use a token that exists, or declare this one in tokens/.'); continue; }
    if (HEX.test(value) || COLOUR_FN.test(value) || NAMED.test(value)) add('raw-colour', 'colour literal', forColour(prop));
    const dims = (value.match(new RegExp(DIMENSION, 'g')) || []).filter((d) => !ALLOWED_DIMENSION.test(d));
    const type = TYPE_PROPS.test(prop) && !TYPE_VALUE.test(value);
    if (dims.length) add('raw-size', `literal ${dims.join(', ')}`, type ? forType(value) : [...new Set(dims)].map((d) => forSize(prop, d)).join(' '));
    if (/cubic-bezier\(|steps\(/.test(value)) add('raw-easing', 'easing literal', 'Use var(--ease-standard), var(--ease-enter), or var(--ease-exit).');
    if (type) add('raw-type', `${prop} not from a text style`, prop === 'font-weight' ? 'Use var(--weight-…), after the font: line.' : forType(value));
    if (prop === 'z-index' && !/^var\(/.test(value)) add('raw-z-index', 'z-index literal', `Use one of ${[...TOKENS.values()].filter((t) => t.kind === 'layer').map((t) => `var(${t.name})`).join(', ') || 'the --z-* tokens'}.`);
  }
  // A var() with no such token fails silently in a browser.
  if (unknown) for (const m of css.matchAll(/var\(\s*(--[\w-]+)\s*([,)])/g)) if (!TOKENS.has(m[1]) && m[2] === ')') {
    const close = near(m[1], [...TOKENS.keys()]);
    out.push({ code: 'unknown-token', line: at(m.index), found: m[0], message: `there is no token ${m[1]}`, fix: close.length ? `Did you mean ${close.join(', ')}?` : 'Look for one by what it is for, among the files in tokens/.' });
  }
  return out.sort((a, b) => a.line - b.line);
}

/** Markup: no styles in it. */
export function lintMarkup(text) {
  const out = [];
  text.split('\n').forEach((line, i) => {
    const add = (code, message, fix) => out.push({ code, line: i + 1, found: line.trim().slice(0, 200), message, fix });
    if (/<style[\s>]/.test(line)) add('style-block', '<style> block; styles belong in a stylesheet', 'Move the rules to a stylesheet, in a layer.');
    if (/\sstyle=/.test(line)) add('style-attribute', 'style="" attribute; styles belong in a stylesheet', 'Give the element a class or a data attribute that says what it is, and style that.');
  });
  return out;
}

/* A dropdown's search, by the number of its rows, and its labels, by the number
   of its lists (dropdown.css, RULES). What a template or a comment stands for
   can't be counted: then nothing is said. */
const SEARCH_FROM = +(TOKENS.get('--menu-search-min') || {}).value;
function menuParts(text, from, el, add) {
  let depth = 1, end = text.length;
  for (const m of text.slice(from).matchAll(new RegExp(`<(/?)${el}(?=[\\s>])`, 'g'))) if (!(depth += m[1] ? -1 : 1)) { end = from + m.index; break; }
  const inside = text.slice(from, end), has = /class="menu-search"/.test(inside);
  if (/[{]|<!--/.test(inside)) return;
  const lists = [...inside.matchAll(/<ul class="menu"[^>]*>([\s\S]*?)<\/ul>/g)];
  if (lists.length === 1 && /class="menu-label"/.test(inside)) add('menu-label-alone', 'a label over the only list', 'Leave the label out, and give the list its name with aria-label="…".', 'should');
  const rows = Math.max(0, ...lists.map((u) => (u[1].match(/class="menu-item"/g) || []).length));
  if (has && rows < SEARCH_FROM) add('menu-search-early', `a search over ${rows} rows`, `Leave it out below ${SEARCH_FROM} rows (--menu-search-min).`, 'should');
  if (!has && rows >= SEARCH_FROM) add('menu-search-missing', `${rows} rows and no search`, `From ${SEARCH_FROM} rows (--menu-search-min) add a .menu-search, unless their order means something.`, 'should');
}

/** Markup against the components' own contracts: for a snippet, not for a
    codebase, whose templates are not plain HTML. */
export function lintUse(text) {
  const out = [];
  const byClass = new Map(COMPONENTS.map((c) => [c.name, c]));
  for (const m of text.matchAll(/<([a-zA-Z][\w-]*)((?:\s+[\w:-]+(?:=(?:"[^"]*"|'[^']*'|\{[^}]*\}|[^\s>]+))?)*)\s*\/?>/g)) {
    const [tag, el, raw] = m, line = text.slice(0, m.index).split('\n').length;
    const attrs = Object.fromEntries([...raw.matchAll(/([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'|(\S+)))?/g)].map((a) => [a[1], a[2] ?? a[3] ?? a[4] ?? '']));
    const add = (code, message, fix, level = 'must') => out.push({ code, level, line, found: tag.slice(0, 200), message, fix });
    if ('disabled' in attrs && attrs['aria-description']) add('reason-unreachable', 'a reason on a control that takes no focus', 'Use aria-disabled="true" in place of disabled, and ignore the press.');
    for (const cls of (attrs.class || '').split(/\s+/)) {
      const c = byClass.get(cls);
      if (cls === 'field' && !attrs['aria-label'] && !attrs['aria-labelledby'] && !(attrs.id && text.includes(`for="${attrs.id}"`)))
        add('field-name', 'a field with no name', 'Add a <label for="…">, or aria-label="…". A placeholder is not a name.');
      if (cls === 'dropdown') menuParts(text, m.index + tag.length, el, add);
      for (const [name, values] of Object.entries(c ? c.options : {}))
        if (name in attrs && !values.includes(attrs[name])) add('unknown-option', `${cls} has no ${name}="${attrs[name]}"`, `One of: ${values.join(', ')}.`);
      if (cls !== 'button') continue;
      const inside = text.slice(m.index + tag.length).split(new RegExp(`</${el}\\s*>`))[0];
      const said = inside.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]*>/g, '').trim();
      if (!said && !attrs['aria-label']) add('no-name', 'a button with no text needs a name', 'Add aria-label="…": it is also its tooltip.');
      if (!said && attrs['data-has-text'] !== 'false') add('icon-button', 'a button with only an icon', 'Add data-has-text="false".');
      if (inside.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<(\w+)[^>]*>[\s\S]*?<\/\1\s*>/g, '').replace(/<[^>]*>/g, '').trim()) add('button-label', 'a button\'s label is not in a <span>', 'Write <button class="button"><span>Label</span></button>: the span is what spaces it from an icon.');
    }
  }
  return out;
}
