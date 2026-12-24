# Structure

The names for the large parts of a screen, and how they fit together. The
system names roles. A product names its own apps and puts them in these roles.

In the code, `core/workspace/` has the workspace, the app, and the nav. An app
is `data-app="main"` or `data-app="beside"`, and its content is `data-content`.
`behaviour/workspace.js` opens, closes, and resizes the app beside, and an app asks it
through `window.Workspace`.

## In two sentences

A **workspace** gives **apps** their space, side by side, with a **separator**
between them. An app has a **header**, a **nav**, **content**, **panels** at
the start or the end, and a **footer**, all of them optional.

## The main app

A page starts with a workspace, and a workspace names one of its apps as the
main one. The apps are equal and do not know which one they are.

| | The main app | The others |
|---|---|---|
| Accessibility | Its content is the page's `<main>` | Have a label |
| On phones | Fills the screen | Open over it as sheets |
| Opening and closing | Always there | Can be closed |

The choice is made when the page is put together, and never changes while it
is running. The same assistant is a guest beside a portfolio, and the main app
in a workspace of its own.

## The parts

| Part | What it does | How it can show |
|---|---|---|
| Workspace | Lays apps side by side. No header or nav of its own. | |
| Separator | Resizes what is on either side of it. | |
| App | Fills the space it is given and adapts to its own width. | see below |
| Header | The title and actions of what it sits in: an app, its content, or a panel. | |
| Nav | Goes somewhere, or opens a panel or an app. | rail, bar, or menu |
| Content | What the app is for. | |
| Panel | Supports the content, at the start or the end. | inline or overlay |
| Footer | Pinned at the bottom of what it sits in: an app, its content, or a panel. | |

A part keeps its name at every width. Only the way it shows changes.

## Where an app sits

| Place | Where | Example |
|---|---|---|
| Alone | The whole workspace | A builder |
| Beside | Next to another app in the workspace | A portfolio and an assistant |
| Embedded | In another app's content, or in one of its panels | A file library inside a home app |
| Floating | Over an app | A picker |
| Sheet | Over an app on a phone, where there is no room beside | An assistant on a phone |

The app is the same in all of them.

## Modal and dialog

Two separate questions about a floating surface:

- **Modal:** does it block an app? It blocks the one that opened it, or, if
  asked to, the one around that. It never blocks the apps beside it. A backdrop
  shows what is blocked.
- **Dialog:** does it ask for an answer?

It can be both, either, or neither. A window of settings that floats while you
keep working is neither.

## Rules

**Space**

- An app never sets its own size or position. It fills what it is given.
- Whoever gives the space opens and closes it. An app asks to be closed.
- When an app gets too narrow for its panels, the app says which one becomes an
  overlay first. In a builder that is the library, because the properties are
  needed while editing.

**Apps inside apps**

- With nothing embedded, an app shows its own content.
- An app embedded in a panel belongs to the app around it: it changes and closes
  with it. If it should live on its own, it goes beside.
- One embedded level at most. Floating apps do not count.
- An assistant that should help with everything sits in the workspace, beside
  the rest, so no other app's modal blocks it.

**Titles**

- A panel always has a title, even when what it holds has one too. The page
  inside may have no title, or not a precise one.
- When there is room for only one row, the app's header can carry its content's
  title and actions. With more room, they move to the content's own header.

**Accessibility**

- A nav item is a link when it has an address, and a button when it does not: one
  that opens a panel, or a chat.
- A modal blocks with `inert` on the app it blocks. It does not use
  `showModal()` or `aria-modal`: both say that everything else is unavailable,
  including the apps beside it.
- Escape closes only the surface that has focus.
- A page has one `<main>`, the content of the main app. An app embedded in it is
  already inside. The other apps, and panels, have a label instead.

## What exists today

Alone, beside, sheet, and embedded; a modal dialog inside one app; and a panel at
the end, inline or covering the content. Floating apps, a panel at the start, and
a panel that can be resized have names so that they fit when they are needed.
They get code when an app needs them.
