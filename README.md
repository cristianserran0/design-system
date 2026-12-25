# Design system

The design system behind [cristianserrano.ar](https://cristianserrano.ar), by Cristian Serrano. It is used by three apps there: the pages (Astro), the AI assistant (React), and a private analytics page (plain JavaScript).

Plain CSS in layers, with every value in one place and no framework.

[STRUCTURE.md](STRUCTURE.md) names the large parts of a screen (workspace, app, header, nav, content, panel, footer) and how they fit together.

## What is in it

| Folder | What |
|---|---|
| `tokens/` | Every value: colour (light and dark), type, space, effects, and the values single components need. Nothing outside this folder states a colour, length, duration, easing or z-index. |
| `core/` | What any app can use: `base`, `prose`, the components (`button`, `field`, `dropdown`, `modal`, `tooltip`, …) and `workspace/`, the apps on screen and their navigation. |
| `scoped/` | Built to the same rules, but used by one app so far. Each file says which in its opening comment, and moves to `core/` when a second app needs it. |
| `icons/` | The icon set as data, drawn by `core/components/Icon.astro`. |
| `behaviour/` | The scripts the components need: tooltips, dropdowns, the mode button, the side menu, the scrollbar. They know nothing of any app. |
| `scripts/` | The checks that hold the system to its rules. |
| `mcp/` | The system for a coding agent: a local MCP server. |

## Rules

- HTML says what things are, CSS decides how they look: a class names what something is, never a look.
- Every value lives in `tokens/`. Elsewhere only `var()`. Type only through the `--type-*` text styles.
- Layers, lowest to highest: `tokens, reset, base, prose, layout, components`. A later layer wins whatever the specificity.
- Text meets 4.5:1 and shapes 3:1, in light and dark. The contrast check reads computed values from a real browser, not parsed CSS.
- The system reads nothing from the apps that use it.

## How a component says when to use it

Its file opens with what it is, the markup it expects, and, where there is a choice to make, `RULES`:

- **must**: without it the component is wrong. **should**: right unless there is a reason not to.
- Each has its **why**, so a case nobody thought of can still be judged.
- A number in a rule is a token (`--menu-search-min`), so the rule, the check, and the app read the same one.
- What a program can tell is checked, and the rule names the check in brackets. The rest is for a reader.

The text is written once, there. The MCP server gives it to a coding agent as it is, and as data.

## Using it

Install from a tag:

```
npm install github:cristianserran0/design-system#v0.10.0
```

Import the tokens first, then the files you need, in an order that keeps the layers (the site's own entry is [`src/styles/index.css`](https://github.com/cristianserran0/cristianserrano.ar/blob/master/src/styles/index.css)). Declare the layers once, before the imports:

```css
@layer tokens, reset, base, prose, layout, components;
@import "csds/tokens/color.css";
/* … the other tokens, then base, prose, workspace, and the components you use */
```

The app serves Inter (variable) at `/fonts/inter/`; `tokens/type.css` declares the `@font-face`. Inter is under the SIL Open Font License and is not part of this package.

The scripts in `behaviour/` are plain files for the app to serve; mark the header's buttons with `data-nav-action` (and the one that stays on top with `data-nav-top`), and the mode button with `data-scheme-cycle`.

## Checks

From the app's folder:

```
node node_modules/csds/scripts/check-tokens.mjs src      # values outside tokens/, <style> and style=""; lists tokens nothing reads
node node_modules/csds/scripts/check-contrast.mjs        # every text and shape pair, in a real browser
node node_modules/csds/scripts/snapshot.mjs save a.json  # how every built page renders; then `compare`
```

The contrast check and the snapshot need Chrome or Chromium (`CHROME` sets its path).

They answer in words. With `--json` they answer as data, in the shape of [`scripts/output.schema.json`](scripts/output.schema.json), with a stable code, the file, the line, and the fix for each violation. The exit code tells the three cases apart:

| Exit code | |
|---|---|
| 0 | Passed |
| 1 | Violations |
| 2 | The check could not run, so it says nothing about the code |

`npm test` in this repository exercises all three.

## For a coding agent

A local MCP server, read-only, with no dependencies and no network:

```
claude mcp add csds -- node node_modules/csds/mcp/server.mjs
```

| Tool | |
|---|---|
| `list_components` | Every component, and what it is for |
| `get_component` | One component: its markup, options, rules, stylesheet, script, and tokens |
| `check_snippet` | A piece of CSS or HTML against the rules, with the token to use for each thing it finds |

What it says is read from each component's opening comment, the token files, and the rules `check-tokens` enforces, so there is no second description to keep up to date. It does not judge how something looks, and it does not measure contrast. [One session with it](docs/mcp-session.md), with nothing else to go by.

## Credits and licence

Code: MIT, see `LICENSE`. Icons: Solar, by 480 Design, CC BY 4.0, plus a few drawings of this system's own (listed in `icons/icons.ts`). Type: Inter, SIL Open Font License.
