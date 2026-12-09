# Plan: access badge management for a datacenter

Exam SyntraPXL, Full stack + AI automation developer. Date: 2026-12-09, from 09:00. The latest time to hand in is 16:30.

## 0. Overview

A full stack application to manage access badges in a datacenter.

| Part | Folder | Tech | Port |
| --- | --- | --- | --- |
| REST API | `WesleyBogaerts_api` | Node.js, Express 5, MySQL (`mysql2/promise`), JWT in httpOnly cookie, bcrypt, Resend | 3000 |
| Angular app | `WesleyBogaerts_app` | Angular 22.3, standalone components, signals, Signal Forms, `fetch`, Bootstrap 5.3 CSS, Font Awesome | 4200 |
| Database | `database_datacenter` (TablePlus) | MySQL on `127.0.0.1:3306`, user `root`, utf8mb4 | 3306 |

The API serves two kinds of clients:

1. The Angular app, used by people with a role (see table below). They log in with e-mail and password.
2. The entry point scanners at the doors. They ask the API whether a badge may open a server room. They use a fixed bearer token from `.env` (server to server, Express course part 1).

| Role | Value in database | What the role may do |
| --- | --- | --- |
| Superadmin | `superadmin` | Everything ("God mode"): every screen and every endpoint of the other roles |
| NOC admin | `noc` | Manage clients and badgeowners: create, edit, delete, block, grant and revoke server rooms |
| Security | `security` | Read the data and the status of all badgeowners (read only) |
| Client | `client` | Create badgeowners (permanent and temporary) for their own company, see the badgeowners of their own company |
| Badgeowner | `badgeowner` | Edit their own personal data and password |

The NOC and Security accounts live in `database.sql` as seed data and the API only reads them: the assignment has no role that manages them. Companies, datacenters, halls and server rooms start as seed data too; the superadmin can add and delete them (later decisions, see section 8).

## 1. Data design

### ERD

```mermaid
erDiagram
  companies ||--o{ users : "employs (client, badgeowner)"
  companies ||--o{ server_rooms : rents
  datacenters ||--o{ halls : contains
  halls ||--o{ server_rooms : contains
  users ||--o| badges : "has (badgeowner only)"
  badges ||--o{ badge_access : grants
  server_rooms ||--o{ badge_access : "is opened by"
```

### Tables

| Table | Columns | Keys and constraints |
| --- | --- | --- |
| `companies` | `id`, `name` | PK `id`, `UNIQUE (name)` |
| `datacenters` | `id`, `name`, `city` | PK `id`, `UNIQUE (name)` |
| `halls` | `id`, `datacenter_id`, `name` | PK `id`, FK `datacenter_id` ON DELETE CASCADE, `UNIQUE (datacenter_id, name)` |
| `server_rooms` | `id`, `hall_id`, `company_id`, `name` | PK `id`, FK `hall_id` ON DELETE CASCADE, FK `company_id`, `UNIQUE (hall_id, name)` |
| `users` | `id`, `email`, `password_hash`, `role` ENUM, `first_name`, `last_name`, `phone` NULL, `company_id` NULL, `created_at` | PK `id`, `UNIQUE (email)`, FK `company_id` |
| `badges` | `id`, `user_id`, `badge_number` VARCHAR(20), `type` ENUM(`permanent`, `temporary`), `valid_from` DATE, `valid_until` DATE NULL, `blocked` TINYINT(1), `created_at` | PK `id`, `UNIQUE (user_id)`, `UNIQUE (badge_number)`, FK `user_id` ON DELETE CASCADE |
| `badge_access` | `badge_id`, `server_room_id` | PK (`badge_id`, `server_room_id`), FKs ON DELETE CASCADE |

### Changes compared to the assignment, and why

| Change | Why |
| --- | --- |
| A badgeowner is a row in `users` (role `badgeowner`) plus 1 row in `badges` | Badgeowners log in to edit their personal data, so they need an account. Badge data (number, type, dates, blocked) is not login data, so it gets its own table (1 to 1, `UNIQUE (user_id)`). |
| "Zaal" is called `halls` | English table names, same as the rest of the code. In the app the word is "Zaal". |
| Status is not stored | The status (Actief, Nog niet geldig, Verlopen, Geblokkeerd) is calculated from `blocked`, `valid_from` and `valid_until` in `rules.js`. A stored status would go stale every midnight. |
| The badge number is text, typed in from the physical card: 1 to 20 letters and digits (`VARCHAR(20)`) | No internal codes. `UNIQUE (badge_number)` stops two people with the same card. |
| Room access is a link table with a composite primary key | "Not every badgeowner has access to all rooms of the employer." The primary key (`badge_id`, `server_room_id`) makes a double grant impossible in the database (`ER_DUP_ENTRY`, API answers 409). |
| No scan log table | The assignment asks the API to give data to the scanners, not to store scans. |

### Duplicate protection in the database

| What may not exist twice | Constraint | API answer |
| --- | --- | --- |
| Two accounts with the same e-mail | `users.email UNIQUE` | 409 "Dit e-mailadres is al in gebruik" |
| Two badges with the same number | `badges.badge_number UNIQUE` | 409 "Dit badgenummer is al in gebruik" |
| Two badges for one person | `badges.user_id UNIQUE` | 409 |
| The same room twice on one badge | PK `badge_access (badge_id, server_room_id)` | 409 "Deze badge heeft al toegang tot deze serverruimte" |

### Seed data (fixed ids)

| Table | Rows |
| --- | --- |
| `companies` | 7 fictional companies |
| `datacenters` | 10 datacenters, each in another Belgian city |
| `halls` | 24 halls, 2 or 3 per datacenter |
| `server_rooms` | 47 server rooms: every company has rooms in several halls in several datacenters. Some halls have no rooms, to test deleting. |
| `users` | 37 accounts: 1 superadmin, 1 NOC admin, 1 security, 8 clients (6 companies), 26 badgeowners. E-mail addresses end in `.test` (reserved domain, never a real person). One test password for all accounts, only in `database.sql` and the README. |
| `badges` | 26 badges that show every status: permanent and active, temporary and active, temporary and expired, temporary and not yet valid, blocked |
| `badge_access` | Some rooms per badge, never all rooms of the company for every badge |

Password hashes in the seed are made with `bcrypt.hash(password, 10)`, the same as in the course.

### Single source of truth

`WesleyBogaerts_api/database.sql` is the only database script. It creates the database `database_datacenter` (utf8mb4), drops and creates all tables, inserts the seed data with fixed ids and ends with a control query in a comment. Run it in TablePlus first (Ctrl+E, paste, Run Current), or on the command line with `mysql -u root -p < database.sql`.

## 2. API endpoints and file structure

All errors are JSON `{ "error": "..." }`. Logged in means: a valid JWT in the httpOnly cookie `token` (or in `Authorization: Bearer`, same `getToken` as in the course).

### Auth (`routes/auth.js`)

| Method | Path | Auth | Body | Answer | Errors |
| --- | --- | --- | --- | --- | --- |
| POST | `/login` | public | `email`, `password` | 200 `{ token }` | 401 |
| POST | `/login-cookie` | public | `email`, `password` | 200 `{ message }` + cookie `token` | 401 |
| POST | `/logout` | public | none | 204, cookie cleared | none |
| GET | `/me` | logged in | none | 200 own user (no hash); a badgeowner also gets `badge` (number, type, dates, status, rooms) | 401 |
| PUT | `/me` | logged in | `firstName`, `lastName`, `phone` | 200 own user (same shape as GET `/me`) | 400, 401 |
| PUT | `/me/password` | logged in | `currentPassword`, `newPassword` | 204 | 400, 401 |

### Clients (`routes/clients.js`), NOC and superadmin

| Method | Path | Body | Answer | Errors |
| --- | --- | --- | --- | --- |
| GET | `/clients` | none | 200 list with company name | 401, 403 |
| POST | `/clients` | `email`, `password`, `firstName`, `lastName`, `phone`, `companyId` | 201 client | 400, 401, 403, 409 |
| PUT | `/clients/:id` | `email`, `firstName`, `lastName`, `phone`, `companyId` | 200 client | 400, 401, 403, 404, 409 |
| DELETE | `/clients/:id` | none | 204 | 401, 403, 404 |

### Badgeowners (`routes/badgeowners.js`)

| Method | Path | Roles | Body | Answer | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/badgeowners` | superadmin, noc, security, client (own company only) | none | 200 list with badge and status | 401, 403 |
| GET | `/badgeowners/:id` | superadmin, noc, security, client (own company only) | none | 200 badgeowner with badge, status and rooms | 401, 403, 404 |
| POST | `/badgeowners` | superadmin, noc, client | `email`, `password`, `firstName`, `lastName`, `phone`, `companyId` (ignored for a client: the API takes the company of the logged-in user), `badgeNumber`, `type`, `validFrom`, `validUntil`, `serverRoomIds` | 201 badgeowner | 400, 401, 403, 409 |
| PUT | `/badgeowners/:id` | superadmin, noc | `email`, `firstName`, `lastName`, `phone`, `badgeNumber`, `type`, `validFrom`, `validUntil`, `blocked` | 200 badgeowner | 400, 401, 403, 404, 409 |
| DELETE | `/badgeowners/:id` | superadmin, noc | none | 204 | 401, 403, 404 |
| POST | `/badgeowners/:id/rooms` | superadmin, noc | `serverRoomId` | 201 list of rooms | 400, 401, 403, 404, 409 |
| DELETE | `/badgeowners/:id/rooms/:roomId` | superadmin, noc | none | 204 | 401, 403, 404 |

Creating a badgeowner writes to `users`, `badges` and `badge_access`. That runs in one transaction, so a 409 on the badge number never leaves a user without a badge. When a client creates a badgeowner, the API sends a mail to `MAIL_TO` (decision 3).

### Companies (`routes/companies.js`)

| Method | Path | Roles | Body | Answer | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/companies` | superadmin, noc | none | 200 list | 401, 403 |
| POST | `/companies` | superadmin | `name` | 201 company | 400, 401, 403, 409 |
| DELETE | `/companies/:id` | superadmin | none | 204 | 401, 403, 404, 409 (users or server rooms still hang on the company) |

### Lookups (`routes/lookups.js`), read only

| Method | Path | Roles | Answer | Errors |
| --- | --- | --- | --- | --- |
| GET | `/server-rooms?companyId=` | superadmin, noc, client (always own company) | 200 list with hall and datacenter name | 401, 403 |

### Infrastructure (`routes/infrastructure.js`), superadmin only

| Method | Path | Body | Answer | Errors |
| --- | --- | --- | --- | --- |
| GET | `/datacenters` | none | 200 list | 401, 403 |
| POST | `/datacenters` | `name`, `city` | 201 | 400, 401, 403, 409 |
| DELETE | `/datacenters/:id` | none | 204, the halls, server rooms and accesses under it go along | 401, 403, 404 |
| POST | `/datacenters/:id/halls` | `name` | 201 | 400, 401, 403, 404, 409 |
| DELETE | `/halls/:id` | none | 204, the server rooms and accesses under it go along | 401, 403, 404 |
| POST | `/halls/:id/server-rooms` | `name`, `companyId` | 201 | 400, 401, 403, 404, 409 |
| DELETE | `/server-rooms/:id` | none | 204, the accesses to it go along | 401, 403, 404 |

The 3 DELETE routes first do a SELECT and answer 404 when the row does not exist, without try/catch. Deleting a datacenter or a hall also deletes everything under it (ON DELETE CASCADE in the database); the app asks for a confirmation that says how many halls and server rooms go along.

### Scanners (`routes/scanner.js`)

| Method | Path | Auth | Query | Answer | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/scanner/check` | `Authorization: Bearer SCANNER_TOKEN`, or a superadmin login | `badge` (badge number), `room` (server room id) | 200 `{ access: true or false, status }` | 400, 401, 404 |

The scanner answer never contains a name, e-mail address or user id.

For every route with an id in the path: an id that is not a positive whole number (for example `6abc`) answers 404. The route checks it first with `isId()` from `rules.js`, because MySQL would read `6abc` as 6. A body that is too large answers 413 and an unknown charset 415 (the error middleware in `server.js` passes on the status of Express), not 500.

### File structure

```text
WesleyBogaerts/
  .gitignore
  README.md
  antwoorden.md
  docs/
    plan.md
    huisstijl.md
  WesleyBogaerts_api/
    .env.example
    database.sql
    db.js                  pool with dateStrings: true
    rules.js               all business rules (validation, status)
    avatars.js             the files of the profile photos: folder, types, content check, delete
    queries.js             the queries that more than one route file needs (companyExists, findRooms)
    server.js              Express app, routers, error handler, app.listen
    requests.http          one example per route, also the error cases
    middleware/
      auth.js              getToken, auth (looks the user up in the database), ownAvatarOnly, adminOnly, allowRoles, scannerAuth
    routes/
      auth.js
      badgeowners.js
      clients.js
      companies.js
      infrastructure.js
      lookups.js
      scanner.js
    public/
      docs.html            Swagger UI
      openapi.yaml         OpenAPI 3
  WesleyBogaerts_app/
    src/
      index.html           Google Font link
      proxy.conf.json
      styles.css           shared styles
      tokens.css           colors and sizes as CSS variables
      icons.css            own line icons as CSS classes
      app/
        app.ts             header (logo, menu, user, logout) + router-outlet
        app.config.ts
        app.routes.ts
        components/        one folder per component: components/<name>/<name>.ts
          badge-card/badge-card.ts
          badgeowner-badge-form/badgeowner-badge-form.ts
          badgeowner-dialog/badgeowner-dialog.ts
          badgeowner-filter-row/badgeowner-filter-row.ts
          badgeowner-foot/badgeowner-foot.ts
          badgeowner-head/badgeowner-head.ts
          badgeowner-pager/badgeowner-pager.ts
          badgeowner-person-form/badgeowner-person-form.ts
          badgeowner-rooms/badgeowner-rooms.ts
          badgeowner-stats/badgeowner-stats.ts
          badgeowner-table/badgeowner-table.ts
          client-company-field/client-company-field.ts
          client-fields/client-fields.ts
          client-filter-row/client-filter-row.ts
          client-form/client-form.ts
          client-form-foot/client-form-foot.ts
          client-head/client-head.ts
          client-pager/client-pager.ts
          client-password-field/client-password-field.ts
          client-table/client-table.ts
          date-picker/date-picker.ts
          infrastructure-dialog/infrastructure-dialog.ts
          infrastructure-dialog-fields/infrastructure-dialog-fields.ts
          infrastructure-filter-row/infrastructure-filter-row.ts
          infrastructure-head/infrastructure-head.ts
          infrastructure-pager/infrastructure-pager.ts
          infrastructure-stats/infrastructure-stats.ts
          infrastructure-table/infrastructure-table.ts
          login-form/login-form.ts
          logo/logo.ts
          my-badge-stats/my-badge-stats.ts
          nav-links/nav-links.ts
          navbar/navbar.ts
          new-badge-panel/new-badge-panel.ts
          new-badgeowner-dialog/new-badgeowner-dialog.ts
          new-person-panel/new-person-panel.ts
          new-rooms-panel/new-rooms-panel.ts
          password-form/password-form.ts
          personal-data-form/personal-data-form.ts
          profile-rights/profile-rights.ts
          profile-stats/profile-stats.ts
          server-room/server-room.ts
        guards/            auth-guard.ts, guest-guard.ts, role-guard.ts
        models/            interfaces, one file per interface
          badgeowner.ts badgeowner-detail.ts badgeowner-update.ts client.ts
          client-company.ts client-model.ts client-update.ts company.ts datacenter.ts
          draft-model.ts hall.ts hall-server-room.ts infrastructure-model.ts
          infrastructure-row.ts new-badgeowner.ts new-client.ts own-badge.ts role-right.ts
          room.ts server-room.ts user.ts
        pages/             one folder per page: pages/<name>/<name>.ts, one component per route
          badgeowners/badgeowners.ts
          clients/clients.ts
          infrastructure/infrastructure.ts
          login/login.ts
          my-badge/my-badge.ts
          profile/profile.ts
        services/          api.ts (api, sendJson), the stores, filters, drafts, rules and helpers
          api.ts auth.ts badge-format.ts badge-rules.ts badgeowner-edit.ts
          badgeowner-filter.ts badgeowner-store.ts client-draft.ts client-filter.ts
          client-store.ts infrastructure-draft.ts infrastructure-rows.ts
          infrastructure-rules.ts infrastructure-store.ts infrastructure-view.ts logout.ts
          lookups.ts new-badgeowner-draft.ts page-rows.ts role-rights.ts
          server-room-art.ts spreadsheet-export.ts
```

## 3. Pages and routes of the app

| Route | Page | Roles | Content |
| --- | --- | --- | --- |
| `/login` | Login | not logged in (`guestGuard`) | Full screen: on the left the logo with name and slogan on the moving illustration of a server room, on the right e-mail and password. No header. |
| `/profile` | Mijn profiel | everyone | An own tab for every role. On top 1 panel with the title and the tiles (name, role, company) and the profile photo with the button to choose one. Below it 2 panels next to each other (Persoonlijke gegevens, Wachtwoord wijzigen) and a table Wat je mag doen with the rights of the role (from `services/role-rights.ts`). |
| `/mijn-badge` | Mijn badge | badgeowner | The start page of a badgeowner. On top 1 panel with the title and the tiles (badge number, type, valid until, status). Below it the table with his server rooms. |
| `/badgeowners` | Badgeowners | superadmin, noc, security, client | The start page of these roles. On top 1 panel with the title and the tiles with the number of badgeowners per status. Below it 1 panel with the list, down to the bottom of the screen: the head with the title, the count and the buttons Exporteren and Nieuwe badgeowner (superadmin, noc, client); the filter row (search on name, badge number or company, status, company when the list holds more than one, Filters wissen); the table (Naam, Company, Badge, Soort, Geldig tot, Status, the button Bekijken on every row); the pager. Bekijken and Nieuwe badgeowner open as a window above the list; the same page then has the address `/badgeowners/:id` or `/badgeowners/new` and reads from the address which window is open. NOC and superadmin edit, block, grant and revoke server rooms and delete in that window; security and client only read. Refreshes itself every 5 seconds (polling). |
| `/clients` | Clients | superadmin, noc | The same structure: 1 panel on top with the title, below it 1 panel with the list (head with the count and the buttons Exporteren and Nieuwe client; search on name, e-mail or company and a filter on company; the table Naam, E-mail, Telefoon, Company with the buttons Aanpassen and Verwijderen on every row; the pager). Nieuwe client and Aanpassen open as a window above the list. Refreshes itself every 5 seconds. |
| `/infrastructuur` | Infrastructuur | superadmin | On top 1 panel with the title and 4 tiles (Datacenters, Zalen, Serverruimtes, Companies). The tiles are buttons: you choose which list you see. Below it 1 table with search, a filter on datacenter and the pager. Adding goes through a window. Deleting a datacenter or a hall also deletes the halls, server rooms and accesses under it; the confirmation says how many go along. A company with users or server rooms cannot be deleted (409). Refreshes itself every 5 seconds. |
| `` | none | everyone | Goes to `/mijn-badge` for a badgeowner and to `/badgeowners` for the other roles (function `startPage` in `app.routes.ts`) |
| `**` | none | everyone | An unknown address goes to the start page |

Guards: `authGuard` (as in the course), `guestGuard` (the reverse: a logged in user goes to the start page) and `roleGuard` (reads the allowed roles from the route `data`; a role that may not open the page goes to its own start page or to `/profile`). The guards are for comfort; the API checks every rule.

Every page has the same structure, taken from Wesley's own earlier projects (Blokplek, Filmkompas, JiRi, Bloei): the content in a column in the middle of at most 82rem; on top 1 panel (`.panel.page-top`) with the title and the tiles; below it 1 panel with the list (head with title, count and buttons; filter row; table; pager) that runs to the bottom of the screen (`.page.fill` with `.fill-row`). There is no background drawing and no greeting. A form or a detail opens as a window above the list (`.overlay` and `.dialog`); Escape closes it. In the pager you choose under Per pagina between Automatisch (as many rows as fit on the screen, function `rowsThatFit()` in `services/page-rows.ts`) and 10, 25 or 50. Filtering and paging run in the app on signals: no extra API calls. The button Exporteren downloads all filtered rows as a spreadsheet file (.xlsx, `services/spreadsheet-export.ts`). On a phone the rows of a list are cards with the name as title, the menu is a fold-out menu in the header (button Menu) and the filters fold open and closed with the button Filters.

The routes are flat (no child routes), with 1 `<router-outlet />` in `app.ts`. `/badgeowners`, `/badgeowners/new` and `/badgeowners/:id` show the same page; it reads the route parameter with `route.snapshot.params['id']`.

During the design step there was one temporary route `/paletten` to pick the colors. It was removed once the palette was chosen.

## 4. Rules

| Rule | Checked where | Status when broken |
| --- | --- | --- |
| Not logged in, or token invalid or expired | API `auth` | 401 |
| Wrong e-mail or password (same message for both) | API `/login`, `/login-cookie` | 401 |
| Role may not use this endpoint | API `adminOnly`, `allowRoles` | 403 |
| A client or security user asks for a badgeowner outside their reach (client: other company) | API query with `AND company_id = ?` | 404 (not 403) |
| A client always creates badgeowners for their own company (company of the logged-in user, never from the body) | API | not possible to break |
| Required fields, valid e-mail, password at least 8 characters | API `rules.js`, app Signal Forms | 400 |
| Badge number is 1 to 20 letters and digits | API `rules.js`, app | 400 |
| Type is `permanent` or `temporary` | API `rules.js`, app | 400 |
| A temporary badge has an end date, a permanent badge has none | API `rules.js`, app | 400 |
| End date is not before start date | API `rules.js`, app | 400 |
| A client and a badgeowner belong to a company | API `rules.js` | 400 |
| A badge only opens server rooms of the badgeowner's own company | API `rules.js` + query | 400 |
| E-mail unique | database `UNIQUE` | 409 |
| Badge number unique | database `UNIQUE` | 409 |
| The same room only once per badge | database primary key | 409 |
| An id in the path is not a positive whole number (for example `6abc`) | API `isId()` in `rules.js` | 404 |
| A company with users or server rooms is deleted | API: a SELECT first, in `routes/companies.js` | 409 |
| A datacenter or a hall is deleted | database: ON DELETE CASCADE also deletes the halls, server rooms and accesses under it | not an error: 204 |
| The body is too large, or has an unknown charset | Express, passed on by the error middleware in `server.js` | 413, 415 |
| Scanner token missing or wrong | API `scannerAuth` | 401 |
| Scanner: badge or room does not exist | API | 404 |
| Scanner: access only when status is Actief and the room is on the badge | API `rules.js` | 200 `{ access: false }` |
| Status: Geblokkeerd if blocked, Nog niet geldig before the start date, Verlopen after the end date, else Actief (date in Europe/Brussels) | API `rules.js` | not an error |
| No XSS: user data is only shown through Angular interpolation (`{{ }}`), which escapes HTML. No `[innerHTML]`, no `bypassSecurityTrust...`, no `document.write`. The token never goes to `localStorage`: it lives in the httpOnly cookie. Mails are sent as plain `text`, never as HTML. | app (every component), API (`/login-cookie`, `resend.emails.send`) | not an error: a name like `<b>x</b>` is shown as text |

## 5. Identity

| Item | Choice |
| --- | --- |
| Name | AccessDesk, with its own logo (an access badge with a coral reader light) and favicon |
| Tone | Dutch, short, plain language with "je", no jokes, no status texts |
| Font | Public Sans from Google Fonts, `<link>` in `index.html` |
| Colors | Own palette from coolors.co (`13294b`, `9dbdf5`, `eef3fa`, `f2705e`, `b80c09`). It replaced palette A, the first choice on `/paletten`. Navy for the header, text and every button; light as the one background of the page, panels, tables and fields; light blue for thin borders, lines and choices; coral only as accent (the line under the active link, the line under the column heads of a table and under the title of a section, and the logo light); dark red as the signal (Geblokkeerd, errors). Only these 5 colors, as CSS variables in `tokens.css`. No white background, no extra greys. |
| Icons | Font Awesome free via `@fortawesome/angular-fontawesome` for buttons and status words, next to a word, in palette colors. Own line icons (`icons.css`) for page titles. |
| Structure | Taken from Wesley's own earlier projects (Blokplek, Filmkompas, JiRi, Bloei). Every page: the content in a centered column of at most 82rem, on top 1 panel with the title and the tiles, below it 1 panel with the list down to the bottom of the screen. A form or a detail opens as a window above the list. No greeting. |
| Background | One light color (`#eef3fa`) for the page, the panels, the tables and the fields. No background drawing. |
| Illustration | The moving illustration of a server room (own SVG, `components/server-room/server-room.ts`) on the login page is the only illustration |
| Panels | The light surface with a thin light-blue border (`#9dbdf5`), without a shadow. The head of a panel has the title on the left and the count and the buttons on the right. The panel with the list runs to the bottom of the screen. |
| Windows | A form or a detail opens as a window above the list: a navy head with the button Sluiten, sections with a coral line under their title, a foot with the message on the left and the buttons on the right. A window never changes size because of a message. Escape closes it. |
| Clickable or not | What you can click has a filled surface (navy for a button, light blue for a choice tile, navy when it is chosen). What is only information or cannot be used now (a tile, an information field, a button that is switched off) has no surface but a thin light-blue border. |
| Tiles | Counts stand in tiles of equal width with icon, word and number on one line: no surface, a thin light-blue border. On Infrastructuur the tiles are buttons with a light-blue surface. |
| Drop-down lists and calendar | In the house style: plain CSS on the normal `select` and a small component (`date-picker.ts`) around the normal date field. No extra packages. |
| Photos | None. The assignment asks for no photos, so no uploads and no `multer`. |
| Bootstrap | 5.3 as CSS only (grid, spacing, form layout). No Bootstrap JavaScript, no classes that bypass the tokens (`bg-white`, `text-primary`, ...) |
| Buttons | All navy with light text. On hover and on click the button stays navy and the text, the icon and the border turn light blue. One size everywhere (`--button-height`), never stretched. A button that is switched off has no surface, a thin light-blue border and navy text, and a `title` that says why. |
| Lists | Badgeowners and clients are compact tables in 1 panel, with the same buttons in the same order on every row, a coral line under the column heads and a pager with numbered pages. Per pagina: Automatisch (as many rows as fit on the screen) or 10, 25 or 50. Below 1200px every table row becomes a list of label and value. The button Exporteren downloads the filtered list as a spreadsheet file (.xlsx). |
| Corners | `border-radius` on every surface with its own background or border |
| Forbidden look | Cream with copper, pill labels above titles, gradient blobs, tilted mockups, big number rows, 3 numbered steps, dark "Ready to" banner, glass, shadows under panels, an illustration band with floating cards, a background drawing behind the pages |

The details are in `docs/huisstijl.md`.

## 6. Git and branches

`master` restarts with an empty start commit (decision 1). Then `develop`. Every part gets its own branch from `develop`, a PR to `develop` with `## Wat` and `## Getest`, and is merged only after "akkoord".

The branches as they were made, in the order of the pull requests:

| Order | Branch | Content |
| --- | --- | --- |
| 1 | `master` | Start commit: `.gitignore`, `docs/plan.md` |
| 2 | `develop` | From `master` |
| 3 | `feature/api-setup` | `package.json`, `.env.example`, `db.js`, `server.js`, `database.sql` |
| 4 | `feature/api-auth` | `middleware/auth.js`, `routes/auth.js` |
| 5 | `feature/api-badges` | `routes/clients.js`, `routes/badgeowners.js`, `routes/lookups.js`, `routes/scanner.js` |
| 6 | `fix/api-superadmin-scanner` | `scannerAuth` also accepts a login with role superadmin |
| 7 | `docs/api` | `public/openapi.yaml`, `public/docs.html`, `requests.http` |
| 8 | `docs/api-english` | Swagger UI in English |
| 9 | `feature/app-setup` | Clean `ng new` files, proxy, Bootstrap, Font Awesome, font, `tokens.css`, `styles.css`, `api.ts`, palette choice, `docs/huisstijl.md` |
| 10 | `docs/antwoorden` | `antwoorden.md` (4 open questions) |
| 11 | `feature/app-auth` | `Auth` service, guards, login, header |
| 12 | `feature/app-profiel` | My profile |
| 13 | `feature/app-stijl` | The house style in the app |
| 14 | `feature/api-infrastructuur` | More seed data, `routes/infrastructure.js` (datacenters, halls, server rooms) |
| 15 | `feature/app-badgeowners` | Store, list, detail, new badgeowner, room access |
| 16 | `feature/app-beheer` | The pages Clients and Infrastructuur |
| 17 | `docs/readme` | `README.md` (also where to find the API documentation: Swagger UI, `openapi.yaml`, `requests.http`) |
| 18 | `feature/app-lijsten` | The current branch: the sober layout from Wesley's own earlier projects (one structure for every page, tiles, compact tables with a pager), the export as a spreadsheet file (.xlsx), filters, drop-down lists and calendar in the house style, companies on the page Infrastructuur, the fixes after the final test of the API, documentation in line with the app |
| 19 | `master` | Merge of `develop`, only with explicit approval |

Commits: Conventional Commits (`feat(api): ...`, `fix(app): ...`, `docs: ...`), small and in build order. Before every commit: `git status`, `git diff --staged`, scan for secrets and forbidden characters. A teammate (subagent) compares every PR with the course before the PR is made.

### Timeline

| Time | Work |
| --- | --- |
| 09:00 to 09:50 | Read, plan, approval |
| 09:50 to 10:00 | Git start, install packages (after approval) |
| 10:00 to 11:15 | API: setup, auth, routes, docs. In parallel: teammate researches the open questions. |
| 11:15 to 11:40 | App setup and palette choice |
| 11:40 to 13:45 | App: auth, badgeowners, clients |
| 13:45 to 14:30 | Full syntax check against the course, fixes |
| 14:30 to 15:15 | Final tests: all functions, all API error cases, all screen widths |
| 15:15 to 15:40 | README, full code review, step by step explanation |
| 15:40 to 16:00 | `develop` to `master`, push, hand in |

This is the timeline of the plan of the morning. The latest time to hand in is 16:30 (section 8).

## 7. Notes on the course material

| Topic | Course rule | How we apply it |
| --- | --- | --- |
| Project setup | `"type": "module"`, scripts `dev` and `start` with `--env-file=.env`, no dotenv, no nodemon | Same |
| Database | `mysql2/promise` pool, `?` placeholders, `const [rows] = await db.query(...)` | Same, pool moved to `db.js` (house rule) with `dateStrings: true` |
| Errors | JSON `{ error }`, `return res.status(...)`, one error middleware above `app.listen`, no try/catch in Express 5 routes | Same. Only exception: the transaction in `POST /badgeowners` and the `ER_DUP_ENTRY` catches. The error middleware answers 400 for a body that is no valid JSON and passes on the other 4xx statuses of Express (413, 415) as JSON. |
| Login | bcrypt `hash(password, 10)` and `compare`, `checkLogin`, `createToken` with `jwt.sign(..., { expiresIn: '1h' })`, `findUserByToken` with `jwt.verify` in try/catch, `getToken` (header, then cookie), `/login-cookie` with `httpOnly`, `sameSite: 'strict'`, `maxAge` 1 hour | Same. The JWT payload gets `role` and `companyId` too (course exercise 7: role in the payload). |
| Roles | Course exercise 7: `adminOnly` returns 403 | `adminOnly` (superadmin, noc) plus `allowRoles(...)` for the other combinations |
| Other users' data | `AND user_id = ?` and 404, never 403 | `AND company_id = ?` for clients, 404 |
| Resend | `new Resend(process.env.RESEND_API_KEY)` next to the route, `const { error } = await resend.emails.send(...)` inside the route, `replyTo`, `text` not `html`, `to` fixed on `MAIL_TO`, error only logged for a side mail (welcome mail) | Exactly the same, in `routes/badgeowners.js` (`POST /badgeowners`). `replyTo` is the client who created the badgeowner. The mail is a notification like the welcome mail, so a failed mail is logged and the request still answers 201. |
| Docs | `public/openapi.yaml` (3.0.3), `public/docs.html` with Swagger UI from unpkg, `requests.http` with `@base` and `# @name` | Same, plus `cookieAuth` and a `scannerAuth` scheme |
| Angular files | No `app.html`, `app.css`, `app.spec.ts`; `ng g c ... --inline-template --inline-style --skip-tests`; no `.component` suffix; each component in its own folder | Same: `components/x/x.ts` and `pages/x/x.ts` |
| Routes | Flat routes with 1 `<router-outlet />`, the route parameter through `route.snapshot.params['id']` | Same |
| Angular code | `@Service()`, `inject()`, signals and `computed`, `@if` / `@for` with `track`, `styles: [...]` array | Same |
| Forms | Signal Forms from `@angular/forms/signals`: model signal, `form()`, `[formField]`, `touched() && invalid()`, `reset()`, `sending` signal, `[disabled]="form().invalid() \|\| sending()"` | Same |
| API calls | `api()` and `sendJson()` in `services/api.ts`, `throw new Error(data.error)`, components catch and set `errorMessage` | Same |
| Proxy | `src/proxy.conf.json` with `/api/**`, `pathRewrite ^/api`, `proxyConfig` in `angular.json` | Same |
| Guard | `CanActivateFn`, all `inject()` before the first `await`, `router.createUrlTree` | Same |
| Data loading | `implements OnInit`, `async ngOnInit()` | Same, plus `OnDestroy` for the polling interval |
| Logout | `auth.logout()`, `store.clear()`, navigate to `/login` | Same, every store is cleared |
| Date picker | Not in the course: `ng-content` and the `popover` attribute | A deliberate deviation: `date-picker.ts` is a small own component around the normal date field, to get a calendar in the house style without an extra package. |
| RxJS | Not used in the course | Not used. rxjs is in package.json because Angular itself needs that package; the own code imports it nowhere. |
| Polling | Not treated in the course, but needed | `ngOnDestroy` with `clearInterval` stops the polling when you leave the page |
| Closing a window | Not treated in the course, but needed | An Escape listener on `document` while a window or the menu is open; it is removed when the window closes |
| Download | Not treated in the course, but needed | `Blob` and `DataView` build the .xlsx file in the browser (`services/spreadsheet-export.ts`) |
| Fields that depend on a choice | Course syntax | A `computed` per field in the draft service (`showCity`, `cityError`, `passwordError` ...) instead of `hidden()`, `disabled()` and `pattern()` of Signal Forms |
| Roles on a route | Not treated in the course, but needed | `roleGuard` reads the allowed roles from `data: { roles }` of the route |

## 8. Decisions

| Date | Decision | Who |
| --- | --- | --- |
| 2026-12-09 | Restart the git history: remove commit `bf52e16` (old folder `BogaertsWesley_angular_app`), so `master` starts with the empty start commit | Wesley |
| 2026-12-09 | Companies, datacenters, halls, server rooms and NOC and Security accounts are seed data; the API only reads them. Superadmin may do everything the other roles may do. | Wesley |
| 2026-12-09 | Resend: when a client creates a badgeowner, the API mails `MAIL_TO`. A failed mail is only logged. | Wesley |
| 2026-12-09 | Scanners use a fixed bearer token `SCANNER_TOKEN` from `.env` and `GET /scanner/check` | Wesley |
| 2026-12-09 | The app folder stays `WesleyBogaerts_app` (no new folders) | Proposed by Claude, to confirm |
| 2026-12-09 | Open question 1 mentions a "reparatiecafe API"; it is answered for this badge API | Proposed by Claude, to confirm |
| 2026-12-09 | Keep: password change (`PUT /me/password`), blocking a badge, a client sees the badgeowners of the own company, polling every 5 seconds | Wesley |
| 2026-12-09 | Clients create badgeowners with a permanent or a temporary badge (core of the assignment) | Wesley |
| 2026-12-09 | Install exactly: API `express`, `mysql2`, `cookie-parser`, `jsonwebtoken`, `bcrypt`, `resend`; app `bootstrap`, `@fortawesome/angular-fontawesome`, `@fortawesome/fontawesome-svg-core`, `@fortawesome/free-solid-svg-icons`, `@fortawesome/free-regular-svg-icons`. No `multer`. | Wesley |
| 2026-12-09 | App name: not "Poortwacht". New professional proposals, chosen together with the palette. | Wesley |
| 2026-12-09 | Open questions are answered in `antwoorden.md` in the root of the repository | Wesley |
| 2026-12-09 | Plan approved | Wesley |
| 2026-12-09 | Resend exactly as in the course: client and `resend.emails.send` in the route file, no `mail.js` (course wins over the house rule). `MAIL_FROM` is `onboarding@resend.dev`, `MAIL_TO` is the address of the Resend account. | Wesley |
| 2026-12-09 | Superadmin has access to everything, also `GET /scanner/check`: `scannerAuth` accepts the `SCANNER_TOKEN` or a login with role superadmin | Wesley |
| 2026-12-09 | API documentation approved. The README tells the teacher where to find it: Swagger UI on `http://localhost:3000/docs.html`, the spec on `http://localhost:3000/openapi.yaml` and `WesleyBogaerts_api/requests.http`. Still no link to it in the app. | Wesley |
| 2026-12-09 | Swagger UI (`openapi.yaml`, `docs.html`) in English. The error messages and status values the API really returns stay Dutch, so the documentation matches the API. `requests.http` stays Dutch. | Wesley |
| 2026-12-09 | Name of the app: AccessDesk | Wesley |
| 2026-12-09 | Palette A from coolors.co (`2b2d42-8d99ae-edf2f4-ef233c-d90429`), used soberly: color only where it means something, after rejecting dark, warm and very colorful proposals | Wesley |
| 2026-12-09 | The UI follows the structure of Wesley's other apps (angular_app_bib): light header with a thin line, active link underlined, one centered content column, thin panels, tables with bold column titles and square icon buttons | Wesley |
| 2026-12-09 | Own house style (`docs/huisstijl.md`), own logo and own favicon | Wesley |
| 2026-12-09 | Answers to the open questions approved. The app must do what the answers say; for question 4 that means XSS stays prevented (rule in section 4, checked in the course check and the final tests) | Wesley |
| 2026-12-09 | Question 2 uses badgeowner 8 (Ruben Goossens) as the DELETE example, because id 5 is a client in the seed data; the file is named `antwoorden.md` as the assignment asks | Wesley |
| 2026-12-09 | Every password field gets a small eye icon inside the field to show or hide the password. It is the only icon without a word next to it; its `title` and `aria-label` say Toon wachtwoord or Verberg wachtwoord | Wesley |
| 2026-12-09 | The light page looked too white: palette A is now applied visibly (anthracite header, grey-blue page, light panels, red accent under the active link) instead of the sober use | Wesley |
| 2026-12-09 | Whitespace fixes rejected; My profile rebuilt instead: a badgeowner sees his own badge and rooms (GET and PUT `/me` return it), the two forms have 3 fields each so they are equal by themselves | Wesley |
| 2026-12-09 | Login page rebuilt as a full screen split (logo left, form right, no header when logged out) | Wesley |
| 2026-12-09 | Slogan "Toegang onder controle" is part of the logo itself (name and slogan equally wide, next to the mark), in the header and on the login page | Wesley |
| 2026-12-09 | Start page for superadmin, NOC, security and client is the badgeowner list; My profile is a small page for own data. A badgeowner starts on My profile | Wesley |
| 2026-12-09 | Every UI rule applies literally: a label and its value stand on 1 line, no text wraps over 2 lines | Wesley |
| 2026-12-09 | More datacenter locations, halls and server rooms, more companies and clients; the superadmin can add and delete datacenters, halls and server rooms (replaces "seed and read only") | Wesley |
| 2026-12-09 | The database stays in 3NF | Wesley |
| 2026-12-09 | Own palette in the style of Datacenter United: 13294b, 9dbdf5, f2705e, eef3fa, b80c09 (coolors.co); navy header, light-blue page, light panels | Wesley |
| 2026-12-09 | The main button is navy instead of coral; all buttons share the same navy background with light text | Wesley |
| 2026-12-09 | Header like Datacenter United: logo with slogan left, links next to it, user and logout right | Wesley |
| 2026-12-09 | Everything scales with the screen (rem on a fluid root size); panels have a fixed size set by the page and never grow with their content; no empty space and no stretched gaps | Wesley |
| 2026-12-09 | Panels like the Datacenter United cards: thin light-blue border, light rim, soft shadow so they float, icon left of the title | Wesley |
| 2026-12-09 | Own line icons for panel titles (icons.css), drawn for AccessDesk, nothing downloaded | Wesley |
| 2026-12-09 | A generated, animated SVG of a server room (own work, nothing downloaded) as the band on My profile with a welcome, and behind the logo on the login page | Wesley |
| 2026-12-09 | Panels have rounded corners, a thin light-blue border, a fine inner line and a soft floating shadow; title left, own line icon top right | Wesley |
| 2026-12-09 | My profile: a band with a welcome panel ("Welkom bij AccessDesk", full name, role, company), a network over a map of Belgium and a floor plan, all three side by side with equal gaps; below it 3 panels of equal height (badge or rights, personal data, login data) | Wesley |
| 2026-12-09 | The profile illustration differs from the login illustration: a network with straight lines over Belgium (like a neural network) and a floor plan, generated as own SVG | Wesley |
| 2026-12-09 | The e-mail address on My profile is an information field, not an input | Wesley |
| 2026-12-09 | A panel never grows: a list that does not fit scrolls inside the panel; a field error stands in the gap under the field (smaller text); a message about the whole form has a fixed line under the button | Wesley |
| 2026-12-09 | Detail page of a badgeowner: a band with name, company, status and the buttons, below it 3 panels of equal height (person, badge, server rooms) | Wesley |
| 2026-12-09 | The role stays visible once, in the header next to the name | Wesley |
| 2026-12-09 | The lists of badgeowners and clients are shown as cards in a grid (badgeowners 10 per page, clients 8 per page) under a band, in the style of Datacenter United, instead of a table | Wesley |
| 2026-12-09 | Filtering on the badgeowners list (search on name, badge number or company, status, company) and on the clients list (search on name, e-mail or company, company), done in the app on signals: no extra API calls | Wesley |
| 2026-12-09 | The badgeowner detail page and the page New badgeowner follow the same structure: a band on top and three equal panels below | Wesley |
| 2026-12-09 | Every page fits on one screen on desktop without scrolling; the panels and the band have a fixed size and never grow with their content or with messages; long lists scroll inside their panel | Wesley |
| 2026-12-09 | Background of the band on every page: a soft row of server racks (own SVG, generated in code, no downloads) whose lights glow slowly. The moving illustration of the server room stays on the login page only. This replaces the network over Belgium and the floor plan in the band. | Wesley |
| 2026-12-09 | Own drop-down lists and an own calendar in the house style, built with plain CSS and a small component, without extra packages | Wesley |
| 2026-12-09 | The label "Startwachtwoord" became "Wachtwoord" | Wesley |
| 2026-12-09 | After login every role starts on My profile with a welcome panel (this replaces the earlier decision that the other roles start on the badgeowners list); the panel "Wat je mag doen" lists the rights per role | Wesley |
| 2026-12-09 | Label and value in panels are aligned in two fixed columns for more structure | Wesley |
| 2026-12-09 | New style for the whole app: sober and businesslike instead of the illustration band with floating cards, which was rejected as childish for a paying client. Every page has the same structure. This replaces the earlier decisions about the band, the cards in a grid and the floating panels with a shadow | Wesley |
| 2026-12-09 | The structure of the pages is taken from Wesley's own earlier projects (Blokplek, Filmkompas, JiRi, Bloei): 1 light color (`eef3fa`) as the background of the page, the panels, the tables and the fields; panels with a thin light-blue border (`9dbdf5`), without a shadow; the content in a column in the middle of at most 82rem; on top of every page the title on the left and the greeting "Welkom bij AccessDesk, <first name>" on the right. This replaces the light-blue page | Wesley |
| 2026-12-09 | No background drawing after login: the only illustration is the server room on the login page (`brand/server-room.ts`). This replaces every earlier decision about a band, a network over Belgium, a floor plan or server racks behind the pages | Wesley |
| 2026-12-09 | The palette stays `13294b-9dbdf5-f2705e-eef3fa-b80c09` (coolors.co). Roles: navy for the header, the text and the buttons; light for the background; light blue for borders, tiles (surface with navy text, 7.6:1), a button that is switched off (light-blue surface, no longer half transparent) and a read-only field; coral as accent (the line under the active link, the line under the column heads of a table, the light in the logo); dark red for Geblokkeerd and errors | Wesley |
| 2026-12-09 | Buttons: all navy with light text. On hover and on click the button stays navy and the text, the icon and the border turn light blue. White, light blue and coral as the surface of a hovered or clicked button were rejected | Wesley |
| 2026-12-09 | After login a badgeowner starts on My profile; superadmin, NOC, security and client start on Badgeowners (function `startPage` in `app.routes.ts`). This replaces the decision that every role starts on My profile | Wesley |
| 2026-12-09 | The superadmin can add and delete companies on the page Infrastructuur. API: `POST /companies` (body `{ name }`; 201, 400, 401, 403, 409) and `DELETE /companies/:id` (204, 401, 403, 404, and 409 when users or server rooms still hang on the company), in the new file `routes/companies.js`. `GET /companies` moved to that file too (it is no longer in `routes/lookups.js`). This replaces "companies are seed data and read only" | Wesley |
| 2026-12-09 | Wording in the app: server rooms are given with "toekennen" and taken away with "intrekken" | Wesley |
| 2026-12-09 | A badge without an end date shows "Geen einddatum" as a box without a background color in which you cannot click | Wesley |
| 2026-12-09 | The calendar of the date fields is a small own component (`date-picker.ts`) around the normal date field, in the house style. This is a deliberate deviation from the course material: it uses `ng-content` and the `popover` attribute | Wesley |
| 2026-12-09 | Errors from the final test of the API are fixed: an id like `6abc` answers 404 instead of 200; a body that is too large answers 413 and an unknown charset 415 instead of 500; the 3 DELETE routes of the infrastructure first do a SELECT and then answer 404 or 409, without try/catch | Wesley |
| 2026-12-09 | The latest time to hand in is 16:30 | Wesley |
| 2026-12-09 | List pages (Badgeowners, Clients): 1 panel with a head (title, count, buttons), 1 row with search and filters, a table that scrolls inside the panel and a pager with numbered pages in the middle; on the left "Per pagina" (Automatisch shows as many rows as fit on the screen, function `rowsThatFit()` in `src/app/services/page-rows.ts`, or 10, 25 or 50), on the right which rows you see ("1 - 15 van 26 badgeowners"). Above the list of badgeowners stand tiles with the number per status (`.stats`). Below 1200px every table row becomes a list of label and value. This replaces the cards in a grid and the fixed 10 or 8 per page | Wesley |
| 2026-12-09 | Export, an extra on request of Wesley: the button "Exporteren" on Badgeowners and Clients downloads the filtered list as a real spreadsheet file (.xlsx) for Excel and Google Sheets, with the same columns and text as the table and all filtered rows, not only the page you see. The function `downloadSheet()` in `src/app/services/spreadsheet-export.ts` writes the XML files of the worksheet and the zip around them itself, without an extra package. This replaces a first version that downloaded an XML file | Wesley |
| 2026-12-09 | Infrastructuur: tiles with the counts and 4 panels in a grid of 2 by 2 (Companies, Datacenters, Zalen, Serverruimtes) | Wesley |
| 2026-12-09 | Detail of a badgeowner, New badgeowner and My profile: the form panels are as high as their content and the last panel of the page (Serverruimtes, Mijn badge or Wat je mag doen) runs to the bottom of the screen, like the panel of a list, so every page fills the screen. This replaces "every panel has a fixed size set by the page" | Wesley |
| 2026-12-09 | No greeting "Welkom bij AccessDesk" any more. Every page has the same structure: on top 1 panel (`.panel.page-top`) with the title and the tiles, below it 1 panel with the list (head with title, count and buttons; filter row; table; pager with "Per pagina" Automatisch, 10, 25 or 50) that runs to the bottom of the screen. This replaces the greeting on the right of the title and the loose tiles | Wesley |
| 2026-12-09 | Bekijken, Nieuwe badgeowner, Nieuwe client and Client aanpassen open as a window above the list (`.overlay` and `.dialog`): a navy head with the button Sluiten, sections with a coral line under their title, a foot with the message on the left and the buttons on the right. A window never changes size because of a message; a list in a window scrolls inside its section. Escape closes the window. This replaces the separate pages for the detail of a badgeowner and for a new badgeowner and the form panel above the list of clients | Wesley |
| 2026-12-09 | Infrastructuur is 1 list: the 4 tiles (Datacenters, Zalen, Serverruimtes, Companies) are buttons with which you choose which list you see; 1 table with search, a filter on datacenter and a pager; adding goes through a window. Deleting a datacenter or a hall also deletes the halls, server rooms and accesses under it (ON DELETE CASCADE in the database); the confirmation says how many go along. Deleting a company with users or server rooms stays refused (409). This replaces the 4 panels in a grid of 2 by 2 and the 409 for a datacenter with halls or a hall with server rooms | Wesley |
| 2026-12-09 | Mijn profiel is an own tab (`/profile`) for every role: tiles (role, e-mail, company), 2 panels next to each other (Persoonlijke gegevens, Wachtwoord wijzigen) and a table "Wat je mag doen" with the rights of the role (from `services/role-rights.ts`). A badgeowner also has the tab Mijn badge (`/mijn-badge`): tiles (badge number, type, valid until, status) and the table with his server rooms; that is his start page. The other roles start on Badgeowners | Wesley |
| 2026-12-09 | The badge number is text: 1 to 20 letters and digits (`VARCHAR(20)`, unique), no longer only a number | Wesley |
| 2026-12-09 | Phone: the rows of a list are cards with the name as title; the menu is a fold-out menu in the header (button Menu, a flexbox column); the filters fold open and closed with the button Filters | Wesley |
| 2026-12-09 | House style rule "clickable or not": what you can click has a filled surface (navy for a button, light blue for a choice tile, navy when it is chosen); what is only information or cannot be used now (a tile, an information field, a button that is switched off) has no surface but a thin light-blue border. An input field has a navy border, an information field a light-blue one. This replaces the light-blue surface of a tile and of a button that is switched off | Wesley |
| 2026-12-09 | Messages have a fixed place: a field error stands in the fixed space under its field (in the middle), a message of a form in the foot of the window or in the place of the count in the head of the panel; nothing moves | Wesley |
| 2026-12-09 | Each component in its own folder, as the course prescribes (`components/x/x.ts`, `pages/x/x.ts`); the folder `brand/` is gone (the logo and the illustration are under `components/`). Services, models and guards stay flat folders | Wesley |
| 2026-12-09 | Course syntax everywhere: only signals and `computed`, Signal Forms, `@Service()`, `inject()`, `fetch` with async/await, flat routes with 1 `<router-outlet />`, the route parameter through `route.snapshot.params['id']`, no RxJS in own code. Deliberate deviations, not treated in the course but needed, are listed in section 7 | Wesley |
| 2026-12-09 | Infrastructuur: the choice between Datacenters, Zalen, Serverruimtes and Companies is a row of tabs attached to the list panel (the chosen tab has the surface of the panel and a coral bar), not tiles | Wesley |
| 2026-12-09 | Contact page for every role (`/contact`, API `POST /contact` with Resend as in the course): a form and a panel that explains what happens with the message, both as high as their content; the message field has a fixed height and scrolls inside | Wesley |
| 2026-12-09 | Profile photo as in the course: `POST /me/avatar` with multer (jpg, png, webp, at most 2 MB), the folder `uploads` is never committed and `/uploads` is only served to logged in users | Wesley |
| 2026-12-09 | Phone is a required field; the login cookie lasts 30 days and is renewed by `GET /me`; the app never logs out by itself when the server does not answer | Wesley |
| 2026-12-09 | Mijn profiel shows 12 rights with a short description per right, the same list for every role | Wesley |
