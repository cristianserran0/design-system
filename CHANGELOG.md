# Changelog

## 0.12.2

- The mode (dark, light, or the system's) follows the last choice on a page brought back with the
  browser's Back, which came back in the mode it was left in (`appearance.js`).

## 0.12.1

- The app beside keeps the width that was chosen last. A page brought back with the browser's Back
  showed the width it had when it was left; it reads the saved one again (`workspace.js`). A
  window made small and then large again also returns to the chosen width.

## 0.12.0

- **Breaking:** an icon is named for what it draws, not for its job. 18 take Solar's own names,
  so any other icon of the set can be added under the name it already has: `home` is `home-2`,
  `about` `user`, `cv` `document-text`, `page` `file-text`, `contact` `letter`, `system`
  `monitor`, `dark` `moon`, `light` `sun-2`, `more` `menu-dots`, `success` `check-circle`,
  `info` `info-circle`, `important` `danger-triangle`, `danger` `danger-circle`, `layers`
  `layers-minimalistic`, `people` `users-group-rounded`, `share` `upload-minimalistic`, `trash`
  `trash-bin-minimalistic`, and `chat` `chat-square`. No drawing changed.
- The system's own drawings have names Solar does not use: `check` is `tick`, `pin` `pushpin`,
  `target` `crosshair`, `partly` `wave`, `answer` `chat-text`, `control` `pointer`, and
  `text-ask` `text-sparkle`.

## 0.11.0

- A find bar (`scoped/find-bar.css`): finds words in what one app shows, with the matches
  marked by the browser's own highlights. With its rules.

## 0.10.1

- A rule for a menu's search: it looks only in what the rows show.

## 0.10.0

- A control that can't be used now can say why: `aria-disabled="true"` with an
  `aria-description`, shown as its tooltip, and at once when pressed (so on touch too).
  A menu item takes `aria-disabled`, as a button did.
- Rules for it in `tooltip.css`; `check_snippet` finds a reason on a natively disabled
  control (`reason-unreachable`).

## 0.9.0

- A drop-down with several lists scrolls as one panel, so a group's label moves with its
  options. Before, each list scrolled on its own under a label that stayed.
- Two rules for labels: only where there is more than one list (`menu-label-alone`), and never
  pinned.

## 0.8.1

- A drop-down's list scrolls to the panel's own edge where it is the first or last thing in it.
  It was cut 4px before, with an empty strip after it. A row reached with the arrows keeps
  its focus ring inside the edge.

## 0.8.0

- A dropdown's list can have a search (`.menu-search`), which it turns on by having one. The
  list keeps its height while rows come and go.
- `field` has a ghost type, for a surface that already frames it.
- `RULES` in a component's opening comment: when to use it and when not, each a must or a
  should, with why. `get_component` gives them as data, and `check_snippet` finds what can be
  told from markup: `field-name`, `menu-search-missing`, `menu-search-early`.
- `--menu-search-min`: 16 rows, read by the rule, the check, and the app.

## 0.7.0

- A list in a dropdown scrolls past eight rows, whichever app it is in (`--menu-max`). The
  half row at its end says there is more.
- `behaviour/dropdown.js`: a dropdown opens with its chosen row in view.
- `--chat-list-max` is gone: `--menu-max` does its work.

## 0.6.0

- `core/components/source.css`: a source, the small link at the end of a sentence that says where
  it comes from.

## 0.5.0

- `mcp/server.mjs`: the system for a coding agent, as a local MCP server with three
  read-only tools: `list_components`, `get_component`, and `check_snippet`.
- The checks take `--json`, and answer in the shape of `scripts/output.schema.json`: a
  stable code, the file, the line, what was found, and the fix.
- Their exit codes tell three cases apart: 0 passed, 1 violations, 2 the check could not
  run. No browser, a wrong argument, and a failed self-test were 1 before.
- `check-tokens` catches a `var()` of a token that does not exist, and says what to use
  instead of each value it finds.
- The snapshot leaves stand-in fonts out: whether one was used depends on timing, and it was
  reported as a difference.
- `CHROME` sets the browser the checks use.

## 0.4.0

- `core/workspace/parts.css`: an app with a rail, content, and a panel, each scrolling on
  its own (`.app-parts`, `data-panel="open"`). The nav goes to a bar, and the panel covers
  the content, by the app's own width.
- `data-app="embedded"`: an app inside another's content or panel.
- An app's own width is asked with `@container app` wherever it sits; it was
  `@container beside`.

## 0.3.1

- `Workspace.letGo()`: stops keeping the reader's place, for a move made on purpose.

## 0.3.0

- The workspace places, sizes, opens, and closes the app beside, and an app only fills
  the space it gets. `core/workspace/workspace.css` has the rules every app beside had to
  bring itself.
- `behaviour/workspace.js`: opening and closing, the separator, the reader's place while
  the main app changes width, the main app's scroll on reload, and the sheet above a
  phone's keyboard. `data-remember` on the app beside names what is stored.

## 0.2.3

- The app beside takes the same gutter as the main one: 16px, and 32px from 520px of its
  own width. `--chat-padding-inline` (20px at every width) is gone.
- `--table-hang` is `--chat-box-hang`: the 4px a table is set out past the text, now for
  the prompt input as well.

## 0.2.2

- One step between a wide and a narrow app, at 520px. It was two: 560px for the line
  height, and 500px for titles, spacing, margins, and columns.
- A figure's narrow drawing shows below the same 520px. Wide figures no longer have a
  limit of their own.

## 0.2.1

- A figure with a drawing for narrow pages (`.drawing`, `data-room`) picks it by the
  app's width. It used `<picture>`, which can only ask for the window's.
- `STRUCTURE.md`: when a nav item is a link, and one header row for the app and its content.
- Two comments in `nav.css` put right after the rename.

## 0.2.0

The code takes the names in `STRUCTURE.md`, and nothing changes on screen.
Everything here is a breaking rename.

- The package is `csds` (it was `ds`). The repository is `cristianserran0/design-system`.
- "Panel" was the big container. That is now an app, and "panel" is free for what
  sits beside an app's content.
- What only cristianserrano.ar used is no longer here: its closing lines
  (`.site-footer`) and its grid of case studies (`.projects`).

| Before | Now |
|---|---|
| `.page` | `[data-app="main"]` |
| the app beside it, by its own class | `[data-app="beside"]` |
| `main` (styled as an element) | `[data-content]` |
| `<html assistant="open">` | `<html beside="open">` |
| `.site-header`, `.site-name`, `.site-actions` | `.app-header`, `.app-name`, `.app-actions` |
| `.page-frame`, `.page-body` | `.app-frame`, `.app-body` |
| `.site-nav`, `.side-nav` | `.nav-bar`, `.nav-rail` |
| `.site-links`, `.site-more` | `.nav-links`, `.nav-more` |
| `.panel-resizer` | `.app-separator` |
| `.panel-modal` | `.app-modal` |
| `@container page`, `@container assistant` | `@container content`, `@container beside` |
| `--duration-panel`, `--radius-panel`, `--z-panel-shadow` | `--duration-app`, `--radius-app`, `--z-app-shadow` |
| `--assistant-min`, `--assistant-width`, `--assistant-size` | `--beside-min`, `--beside-width`, `--beside-size` |
| `--panel-min`, `--panel-width` | `--main-min`, `--main-width` |
| `--z-assistant`, `--page-min-height` | `--z-app`, `--app-min-height` |
| `--side-nav-width`, `--side-nav-space`, `--z-side-nav` | `--nav-rail-width`, `--nav-rail-space`, `--z-nav-rail` |
| `--guide-mark`, `--guide-mark-shape` | `--chat-mark`, `--chat-mark-shape` |
| `--guide-options`, `--guide-option-min`, `--option-text-offset` | `--chat-proposals`, `--chat-proposal-min`, `--chat-proposal-text-offset` |
| `core/shell/layout.css`, `shell.css`, `side-nav.css` | `core/workspace/app.css`, `workspace.css`, `nav.css` |
| `behaviour/side-nav.js` | `behaviour/nav.js` |

## 0.1.1

- The token check also reads the last declaration of a block when it has no `;`.
- The token check lists the tokens nothing reads. It is a report, not a failure.
  `/* kept: why */` on a token's line leaves it out.
- Removed 16 tokens nothing read: `--accent-h`, `--content-inner`, `--duration-slow`,
  `--font-size-12`, `--icon-filled-stroke`, `--leading-16`, `--scrim`, `--scrim-bottom`,
  `--swatch-hover`, `--swatch-idle`, `--text-on-media`, `--type-overline`,
  `--type-overline-case`, `--type-overline-tracking`, `--warning-soft`, and `--weight-bold`.

## 0.1.0

First version as its own repository. Before this it lived in the `ds/` folder of
[cristianserran0/cristianserrano.ar](https://github.com/cristianserran0/cristianserrano.ar),
where its history up to here is kept.

- `tokens/`: every value (colour, type, space, effects, component values).
- `core/`: base, prose, the general components, and the page shell with its navigation.
- `scoped/`: components built to the same rules, used by one app so far.
- `icons/`: the icon set as data.
- `behaviour/`: the scripts the components need.
- `scripts/`: the token check, the contrast check, and the render snapshot.
