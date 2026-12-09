# AccessDesk house style

AccessDesk is the internal tool of the datacenter to manage access badges: who has a badge, how long it is valid and which server rooms it opens. It is used by the NOC, security, the clients of the datacenter and the badge owners themselves. The style is calm and businesslike: an anthracite header, a grey-blue page with light panels, dark text and red as the accent.

## Name

`AccessDesk`, written as one word. In the logo `Access` is bold (700) and `Desk` is regular (400). The browser tab shows `AccessDesk`.

## Logo

The mark is an access badge: the slot for the lanyard, two lines of data and a red light, the signal of the reader at the door.

| Use | File | Colors |
| --- | --- | --- |
| In the app | `<app-logo />` in `WesleyBogaerts_app/src/app/brand/logo.ts` (32px mark with the name next to it) | the mark takes the text color (`currentColor`), the light is `--color-accent` |
| Favicon | `WesleyBogaerts_app/public/favicon.svg` | light badge (`#edf2f4`) on an anthracite square (`#2b2d42`) with a red light (`#ef233c`) |

Do not stretch the logo, do not change its colors and do not put it on a colored block.

## Colors

Palette A from coolors.co: [2b2d42-8d99ae-edf2f4-ef233c-d90429](https://coolors.co/palette/2b2d42-8d99ae-edf2f4-ef233c-d90429). The app uses only these 5 colors: no white, no extra greys. All tokens live in `WesleyBogaerts_app/src/tokens.css`.

| Hex | Token | Role |
| --- | --- | --- |
| `#2b2d42` | `--color-header`, `--color-ink`, `--color-primary` | the header, text, icons, borders of input fields, the main button |
| `#8d99ae` | `--color-page`, `--color-line` | page background, dividers inside a panel, button hover, disabled buttons |
| `#edf2f4` | `--color-surface` | panels, tables, input fields, text and the logo on the header, text on the main button |
| `#ef233c` | `--color-accent` | the line under the active link and the light in the logo, never text |
| `#d90429` | `--color-danger` | the Geblokkeerd icon, error messages, buttons that block or delete |

Contrast (WCAG 2.2, calculated):

| Pair | Ratio | Allowed for |
| --- | --- | --- |
| `#2b2d42` on `#edf2f4` | 12.0:1 | all text |
| `#edf2f4` on `#2b2d42` | 12.0:1 | text on the main button |
| `#2b2d42` on `#8d99ae` | 4.7:1 | page titles and text directly on the page, hovered or disabled buttons |
| `#d90429` on `#edf2f4` | 4.7:1 | error text and the danger button, always inside a light panel, never directly on the grey-blue page |
| `#8d99ae` on `#edf2f4` | 2.5:1 | decorative lines only; input fields get a dark border instead |
| `#ef233c` on `#2b2d42` | 3.2:1 | the thick line under the active link, never text |
| `#ef233c` on `#edf2f4` | 3.7:1 | thick graphic lines only, never text |

Bootstrap follows the palette because `styles.css` points its `--bs-*` variables to our tokens. Classes that use Bootstrap's own colors (`bg-white`, `text-primary`, `bg-light`, ...) are not used.

## Typography

Public Sans from Google Fonts (400, 500, 600, 700), loaded with a `<link>` in `index.html`, with `Segoe UI` and `system-ui` as fallback.

| Token | Size | Use |
| --- | --- | --- |
| `--text-xl` | 1.375rem | page title (`h1`, 700) |
| `--text-lg` | 1.125rem | section title (`h2`, 600) |
| `--text-base` | 1rem | body text |
| `--text-sm` | 0.875rem | labels, table text, error messages |

## Layout

The header is anthracite (`--color-header`) with light text: the logo on the left, the links next to it, the user and a light outline logout button on the right. The active link is underlined in red (`--color-accent`). The page is grey-blue (`--color-page`); forms, lists and tables sit in light panels (`--color-surface`). Content sits in one centered column of at most 1200px (`--content-width`). Spacing always comes from the scale `--space-1` to `--space-6`. Every page has its own layout; no page copies another.

## Components

| Component | Rule |
| --- | --- |
| Buttons | Always 14px text and 36px high, never stretched, always an icon next to a word. `btn btn-primary` for the main action, `btn btn-outline` for normal actions, `btn btn-danger-outline` to block or delete. A button that cannot be used is disabled and its `title` says why. |
| Input fields | `form-control` or `form-select`, 36px high, dark 1px border, label above the field (`form-label`), no help text. An error appears after leaving the field, with an icon, in `field-error`. |
| Panels | `panel`: light surface on the grey-blue page, `--radius-lg`, no border, no shadow. |
| Lists and tables | Small bold column titles, a line between rows, the same buttons in the same order on every row. 10 per page with pagination; pagination buttons are as big as the icon buttons. Below 1200px a wide table becomes a list with labels. |
| Status of a badge | A word with an icon, never color alone: Actief (`faCircleCheck`), Nog niet geldig (`faClock`), Verlopen (`faCalendarXmark`), Geblokkeerd (`faBan` in `--color-danger`). |
| Corners | Every surface with its own background or border has a `border-radius`. |
| Focus | One focus ring everywhere: `--focus-ring`. |

## Icons

Font Awesome free solid and regular via `@fortawesome/angular-fontawesome`. An icon shows literally what it means, takes the color of the text next to it and always stands next to a word. Icons are fields of the component (`faBan = faBan`).

## Tone

Dutch, short and plain, with "je". Only text the user needs: no status texts, no help texts under fields, no technical reassurances, no internal codes. Plain punctuation only: no em dash, en dash, ellipsis character, curly quotes, arrows, check marks, bullet characters or emoji.

## Not used

No white background, no cream with copper or terracotta, no pill labels above titles, no gradient blobs, no tilted mockups, no row of big numbers, no three numbered steps, no dark "Klaar om te..." banner, no glass effect, no heavy shadows, not everything in pill shape.
