# AccessDesk house style

AccessDesk is the internal tool of the datacenter to manage access badges: who has a badge, how long it is valid and which server rooms it opens. It is used by the NOC, security, the clients of the datacenter and the badge owners themselves. The style is calm and businesslike: an anthracite header, a grey-blue page with light panels, dark text and red as the accent.

## Name

`AccessDesk`, written as one word. In the logo `Access` is bold (700) and `Desk` is regular (400). The browser tab shows `AccessDesk`.

## Logo

The mark is an access badge: the slot for the lanyard, two lines of data and a red light, the signal of the reader at the door.

| Use | File | Colors |
| --- | --- | --- |
| In the app | `<app-logo />` in `WesleyBogaerts_app/src/app/brand/logo.ts` (32px mark with the name next to it) | the mark takes the text color (`currentColor`), the light is `--color-accent` |
| Favicon | `WesleyBogaerts_app/public/favicon.svg` | light badge (`#eef3fa`) on a navy square (`#13294b`) with a coral light (`#f2705e`) |

The slogan "Toegang onder controle" is part of the logo: name and slogan stand next to the mark and are exactly as wide as each other. Do not stretch the logo and do not change its colors.

## Colors

Own palette in the style of Datacenter United, from coolors.co: [13294b-9dbdf5-f2705e-eef3fa-b80c09](https://coolors.co/palette/13294b-9dbdf5-f2705e-eef3fa-b80c09). The app uses only these 5 colors: no white, no extra greys. All tokens live in `WesleyBogaerts_app/src/tokens.css`.

| Hex | Token | Role |
| --- | --- | --- |
| `#13294b` | `--color-header`, `--color-ink`, `--color-primary` | the header, text, icons, borders of input fields, every button, the brand pane of the login page |
| `#9dbdf5` | `--color-page`, `--color-line` | page background, the thin border of a panel, dividers, read-only fields, button hover |
| `#eef3fa` | `--color-surface` | panels, tables, input fields, text on the header and on buttons |
| `#f2705e` | `--color-accent` | the line under the active link and the light in the logo, never text |
| `#b80c09` | `--color-danger` | the Geblokkeerd icon and error messages, always inside a light panel |

Contrast (WCAG 2.2, calculated):

| Pair | Ratio | Allowed for |
| --- | --- | --- |
| `#13294b` on `#eef3fa` | 13.0:1 | all text, also light text on the header and on buttons |
| `#13294b` on `#9dbdf5` | 7.6:1 | text directly on the page, hovered buttons, read-only fields |
| `#b80c09` on `#eef3fa` | 6.1:1 | error text inside a light panel |
| `#f2705e` on `#13294b` | 5.0:1 | the line under the active link, never text |

Bootstrap follows the palette because `styles.css` points its `--bs-*` variables to our tokens. Classes that use Bootstrap's own colors (`bg-white`, `text-primary`, `bg-light`, ...) are not used.

## Typography

Public Sans from Google Fonts (400, 500, 600, 700), loaded with a `<link>` in `index.html`, with `Segoe UI` and `system-ui` as fallback.

Everything scales with the screen: 1rem is `clamp(14px, min(1.5vh, 1.1vw), 17px)` (`--root-size`), and every size in the app is in rem. Text, buttons, fields and spacing stay in proportion with the page.

| Token | Size | Use |
| --- | --- | --- |
| `--text-2xl` | 1.75rem | welcome on a phone |
| `--text-xl` | 1.375rem | page title (`h1`, 700) |
| `--text-lg` | 1.125rem | section title (`h2`, 600) |
| `--text-base` | 1rem | body text |
| `--text-sm` | 0.875rem | labels, table text, error messages |

## Layout

Like Datacenter United: a navy header over the full width with the logo and slogan on the left, the links next to it, the user and the logout button on the right. The active link is underlined in coral (`--color-accent`). The page is light blue (`--color-page`). On a large screen the content fills exactly the height under the header: no empty strip under the panels, no stretched gaps between rows. Below 1024px the page may scroll and panels stand under each other.

My profile opens with a band over the full width: a generated, animated SVG of a server room (`<app-server-room />`, own work, nothing downloaded) with the welcome ("Welkom, Jan" and the company) on the left and floating panels on the right (Mijn badge and Serverruimtes for a badgeowner, Wat je mag doen for other roles). Under it Persoonlijke gegevens and Inloggegevens, equally high. The login page shows the same SVG behind the logo.

## Components

| Component | Rule |
| --- | --- |
| Buttons | All buttons look the same: navy with light text, hover light blue with navy text. Same height everywhere (`--button-height`), never stretched, always an icon next to a word. A button that cannot be used is the same navy at half opacity and its `title` says why. |
| Input fields | `form-control` or `form-select`, 36px high, dark 1px border, label above the field (`form-label`), no help text. An error appears after leaving the field, with an icon, in `field-error`: in smaller text (0.75rem) in the gap under the field, so the panel never grows. A message about the whole form stands on a fixed line under the button. |
| Panels | `panel`, exactly like the cards of Datacenter United: light surface, rounded corners, a 1px light-blue border with a fine light-blue line just inside it, a soft navy shadow to the bottom right so the panel floats, generous padding. The title is large (1.5rem, 500) on the left, the line icon top right in light blue. Data inside a panel is one line per fact: the label in bold with a colon, then the value, no dividers. Every fact appears only once on a page. A panel never grows with its content: a list that does not fit scrolls inside the panel. |
| Lists and tables | Small bold column titles, a line between rows, the same buttons in the same order on every row. 10 per page with pagination; pagination buttons are as big as the icon buttons. Below 1200px a wide table becomes a list with labels. |
| Status of a badge | A word with an icon, never color alone: Actief (`faCircleCheck`), Nog niet geldig (`faClock`), Verlopen (`faCalendarXmark`), Geblokkeerd (`faBan` in `--color-danger`). |
| Corners | Every surface with its own background or border has a `border-radius`. |
| Focus | One focus ring everywhere: `--focus-ring`. |

## Icons

Panel titles use our own line icons, drawn for AccessDesk in the style of the Datacenter United cards: 24x24, one stroke width of 1.5, round ends, no fill except a small detail. They live in `WesleyBogaerts_app/src/icons.css` as CSS classes (`<span class="line-icon line-icon-badge" aria-hidden="true"></span>`) and take the color of the text. Available: user, users, plus-user, badge, door, shield, lock, card, datacenter, hall, rack, key, calendar, status, company, list.

Buttons and status words use Font Awesome free solid via `@fortawesome/angular-fontawesome` (fields of the component, `faBan = faBan`). An icon shows literally what it means and always stands next to a word.

## Tone

Dutch, short and plain, with "je". Only text the user needs: no status texts, no help texts under fields, no technical reassurances, no internal codes. Plain punctuation only: no em dash, en dash, ellipsis character, curly quotes, arrows, check marks, bullet characters or emoji.

## Not used

No white background, no cream with copper or terracotta, no pill labels above titles, no gradient blobs, no tilted mockups, no row of big numbers, no three numbered steps, no dark "Klaar om te..." banner, no glass effect, no heavy shadows, not everything in pill shape.
