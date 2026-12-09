# AccessDesk house style

AccessDesk is the internal tool of the datacenter to manage access badges: who has a badge, how long it is valid and which server rooms it opens. It is used by the NOC, security, the clients of the datacenter and the badge owners themselves. The style is sober and businesslike, for a paying datacenter client: one light color as the background of everything, panels with a thin light-blue border, a compact table and the same structure on every page.

The structure is taken from Wesley's own earlier projects (Blokplek, Filmkompas, JiRi, Bloei). An earlier style (a large illustration band with floating cards and large text) was rejected as childish for a paying client. Consistency is the most important rule.

## Name

`AccessDesk`, written as one word. In the logo `Access` is bold (700) and `Desk` is regular (400). The browser tab shows `AccessDesk`.

## Logo

The mark is an access badge: the slot for the lanyard, two lines of data and a coral light, the signal of the reader at the door.

| Use | File | Colors |
| --- | --- | --- |
| In the app | `<app-logo />` in `WesleyBogaerts_app/src/app/components/logo/logo.ts` (32px mark with the name next to it) | the mark takes the text color (`currentColor`), the light is `--color-accent` |
| Favicon | `WesleyBogaerts_app/public/favicon.svg` | light badge (`#eef3fa`) on a navy square (`#13294b`) with a coral light (`#f2705e`) |

The slogan "Toegang onder controle" is part of the logo: name and slogan stand next to the mark and are exactly as wide as each other. Do not stretch the logo and do not change its colors.

## Colors

Own palette from coolors.co: [13294b-9dbdf5-f2705e-eef3fa-b80c09](https://coolors.co/palette/13294b-9dbdf5-f2705e-eef3fa-b80c09). The app uses only these 5 colors: no white, no extra greys. All tokens live in `WesleyBogaerts_app/src/tokens.css`.

| Hex | Token | Role |
| --- | --- | --- |
| `#13294b` navy | `--color-header`, `--color-ink`, `--color-primary` | the header of the app and of a window, text, icons, the border of an input field, every button, a chosen choice tile, the brand pane of the login page |
| `#eef3fa` light | `--color-page`, `--color-surface` | the one background color: the page, panels, tables and fields; also the text on the header and on buttons |
| `#9dbdf5` light blue | `--color-line` | borders and choices: the thin border of a panel, a tile and an information field, dividers, the surface of a choice tile, the text, icon and border of a button on hover and on click |
| `#f2705e` coral | `--color-accent` | accent only: the line under the active link, the line under the column heads of a table and under the title of a section, and the light in the logo; never text |
| `#b80c09` dark red | `--color-danger` | the signal: Geblokkeerd and error messages |

Contrast (WCAG 2.2, calculated):

| Pair | Ratio | Allowed for |
| --- | --- | --- |
| `#13294b` with `#eef3fa` | 13.0:1 | all text on the page and in a panel, also light text on the header and on buttons |
| `#13294b` on `#9dbdf5` | 7.6:1 | navy text on a choice tile |
| `#b80c09` on `#eef3fa` | 6.1:1 | error text |
| `#9dbdf5` (1.7:1) and `#f2705e` (2.6:1) on `#eef3fa` | too low | never text: only borders, lines and accents |

Bootstrap follows the palette because `styles.css` points its `--bs-*` variables to our tokens. Classes that use Bootstrap's own colors (`bg-white`, `text-primary`, `bg-light`, ...) are not used.

## Clickable or not

One rule shows everywhere whether you can click something:

| What | Look |
| --- | --- |
| You can click it | A filled surface: navy for a button, light blue for a choice tile, navy with light text when the tile is chosen. |
| Only information, or it cannot be used now | No surface, only a thin light-blue border: a tile with a count, an information field, a button that is switched off (navy text, its `title` says why). |
| You can type in it | An input field has a navy border; an information field has a light-blue border. |

## Typography

Public Sans from Google Fonts (400, 500, 600, 700), loaded with a `<link>` in `index.html`, with `Segoe UI` and `system-ui` as fallback.

The text is compact. Every size in the app is in rem and 1rem follows `--root-size` in `tokens.css`, so everything scales with the screen.

| Token | Size | Use |
| --- | --- | --- |
| `--text-2xl` | 1.75rem | the title of a page (`.page-head h1`, 700) |
| `--text-panel-title` | 1.125rem | the title of a panel |
| `--text-lg` | 1.125rem | the number in a tile (`.stat-value`, 700) |
| `--text-base` | 1rem | body text |
| `--text-sm` | 0.875rem | labels, text in input fields, in tables and in the pager |

The column heads of a table and the title of a section in a window are small uppercase letters.

## Layout

A navy header over the full width with the logo and slogan on the left, the links next to it, the name and role of the user and the logout button on the right. The active link is underlined in coral (`--color-accent`). The header only shows when you are logged in.

The page has the same light color as the panels; you recognise a panel by its thin light-blue border. The content stands in a column in the middle of the screen that is at most 82rem wide (`--content-width`). There is no background drawing behind the pages and no greeting.

Every page has the same structure. The classes are in `styles.css`.

| Part | Class | Rule |
| --- | --- | --- |
| The page | `.page.fill` | The parts stand under each other with the same gap, in the centered column. On a desktop the page is as high as the screen and the last panel (`.fill-row`) runs to the bottom. |
| Top panel | `.panel.page-top` with `.page-head` and `.stats` | 1 panel on top with the title of the page (with a line icon) and the tiles below it. |
| Tiles | `.stats` with `.stat` and `.stat-value` | Tiles of equal width next to each other, with the icon, the word and the number on one line. A tile is information: no surface, a thin light-blue border. On Infrastructuur the tiles are buttons with which you choose which list you see: light-blue surface, navy when chosen. |
| Panel of a list | `.panel.table-panel` | 1 panel down to the bottom of the screen: the head (`.panel-head`: title on the left, the count and the buttons on the right), the filter row (`.filter-row`), the table (`.data-table` in `.table-scroll`) and the pager (`.pager`). |
| Window | `.overlay` with `.dialog` | A form or a detail opens as a window in the middle, above the list; the list stays behind it, dimmed. |

What every page shows:

| Page | Content |
| --- | --- |
| Badgeowners | Tiles with the number of badgeowners per status, then the list. Bekijken and Nieuwe badgeowner open as a window. |
| Clients | The list. Nieuwe client and Aanpassen open as a window. |
| Infrastructuur | 4 choice tiles (Datacenters, Zalen, Serverruimtes, Companies), then 1 table with search, a filter on datacenter and the pager. Adding goes through a window. |
| Mijn profiel | Tiles (role, e-mail, company), 2 panels next to each other (Persoonlijke gegevens, Wachtwoord wijzigen) and the table Wat je mag doen with the rights of the role. |
| Mijn badge (badgeowner) | Tiles (badge number, type, valid until, status) and the table with the server rooms of the badge. |

Smaller screens:

| Width | What changes |
| --- | --- |
| below 1200px | The head of the table is hidden and every table row shows label and value on one line (the label comes from the attribute `data-label` of the cell). The page may be longer than the screen. |
| phone (below 768px) | The rows of a list are cards with the name as title. The menu is a fold-out menu in the header (button Menu, a flexbox column). The filters fold open and closed with the button Filters. The tiles stand 2 by 2. The pager stands under each other, buttons in the middle. A window reaches to the edge of the screen. |

## Windows

| Part | Class | Rule |
| --- | --- | --- |
| Head | `.dialog-head` | Navy, with the title in the light color on the left and the button Sluiten on the right. |
| Body | `.dialog-body` with `.dialog-section` | The content in sections. The title of a section is small, in uppercase, with a coral line below it, like the column heads of a table. |
| Foot | `.dialog-foot` | The message on the left, the buttons on the right. |

A window never changes size because of a message. A list or a table in a window scrolls inside its section. The window closes with Sluiten, Annuleren, the key Escape and after saving.

## Messages

Nothing moves when a message appears:

- A field error stands in the fixed space under its field, in the middle of that space, with an icon.
- A message of a form in a window stands in the foot of the window, left of the buttons.
- A message about a list stands in the place of the count in the head of the panel.

## Illustration

The only illustration is the moving picture of a server room (`<app-server-room />`, own SVG, nothing downloaded). It is used on the login page only, in the brand pane behind the logo. After login there is no background drawing and no illustration.

## Components

| Component | Rule |
| --- | --- |
| Buttons | All buttons look the same: navy with light text. On hover and on click the button stays navy and the text, the icon and the border turn light blue. Same height everywhere (`--button-height`), never stretched, an icon next to a word. A button that cannot be used has no surface, a thin light-blue border and navy text; its `title` says why. |
| Panels | `panel`: the light surface, rounded corners, a thin 1px light-blue border, no shadow. The head (`panel-head`) has the title on the left and the count and the buttons on the right, on one line. |
| Tables | `data-table`: compact rows of the same height (`--row-height`), thin light-blue lines, every cell on one line. The column heads are small uppercase letters with a coral line below them. The row under the pointer gets a light-blue tint. The buttons of a row stand on the right (`row-actions`), the same buttons in the same order on every row. An empty list is one centered line. On a desktop the table scrolls inside the panel (`table-scroll`) and the column heads stay in place. |
| Pager | `pager`, at the bottom of the panel of the list, under a thin line. Left: Per pagina, with Automatisch (as many rows as fit on the screen, `rowsThatFit()` in `services/page-rows.ts`) or 10, 25 or 50. Middle: square buttons with the page numbers and an arrow to the previous and the next page. Right: which rows you see, for example "1 - 15 van 26 badgeowners". |
| Filters | `filter-row` in the panel of the list: Zoeken, the drop-down lists and the button Filters wissen. The table follows while you type; a changed filter goes back to page 1. |
| Export | The button Exporteren in the head of a list downloads all filtered rows as a spreadsheet file (.xlsx) with the same columns as the table (`services/spreadsheet-export.ts`). |
| Input fields | `form-control` or `form-select`, as high as a button (`--button-height`), navy 1px border, the `form-label` as its own line above the field, no help text. |
| Information fields | `form-control info-field`: looks like a field without a surface and with a light-blue border; you cannot click in it. A badge without an end date shows "Geen einddatum" this way. |
| Drop-down lists | The normal `select` with `form-select`. The list that opens is in the house style, with plain CSS only (`::picker(select)`). A browser that does not know this shows its own list. No extra package. |
| Calendar | `<app-date-picker>` around the normal date field (a small component, no extra package). The normal date field is passed in with `ng-content` and the calendar opens with the `popover` attribute. Both are not in the course material: this is a deliberate deviation, to get a calendar in the house style. |
| Status of a badge | A word with an icon, never color alone: Actief (`faCircleCheck`), Nog niet geldig (`faClock`), Verlopen (`faCalendarXmark`), Geblokkeerd (`faBan`). |
| Corners | Every surface with its own background or border has a `border-radius`. |
| Focus | One focus ring everywhere: `--focus-ring`. |

## Icons

Page titles use our own line icons, drawn for AccessDesk: 24x24, one stroke width of 1.5, round ends, no fill except a small detail. They live in `WesleyBogaerts_app/src/icons.css` as CSS classes (`<span class="line-icon line-icon-users" aria-hidden="true"></span>`) and take the color of the text.

Buttons, tiles, links and status words use Font Awesome free solid via `@fortawesome/angular-fontawesome` (fields of the component, `faBan = faBan`). An icon shows literally what it means and stands next to a word. Buttons without a word are the eye in a password field, the arrows and page numbers of the pager and the small buttons of the calendar; a `title` or an `aria-label` says what they do.

## Tone

Dutch, short and plain, with "je". Only text the user needs: no status texts, no help texts under fields, no technical reassurances, no internal codes. Server rooms are given with "toekennen" and taken away with "intrekken". Plain punctuation only: no em dash, en dash, ellipsis character, curly quotes, arrows, check marks, bullet characters or emoji.

## Not used

No background drawing behind the pages, no greeting, no illustration band, no floating cards, no shadow under a panel, no white background, no cream with copper or terracotta, no pill labels above titles, no gradient blobs, no tilted mockups, no three numbered steps, no dark "Klaar om te..." banner, no glass effect, not everything in pill shape.
