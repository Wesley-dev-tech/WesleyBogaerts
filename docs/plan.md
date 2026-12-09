# Plan: access badge management for a datacenter

Exam SyntraPXL, Full stack + AI automation developer. Date: 2026-12-09, 09:00 to 16:00.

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
| NOC admin | `noc` | Manage clients and badgeowners: create, edit, delete, block, give and take room access |
| Security | `security` | Read the data and the status of all badgeowners (read only) |
| Client | `client` | Create badgeowners (permanent and temporary) for their own company, see the badgeowners of their own company |
| Badgeowner | `badgeowner` | Edit their own personal data and password |

Out of scope (decision 2): there is no role in the assignment that manages companies, datacenters, halls, server rooms or NOC and Security accounts. They live in `database.sql` as seed data and the API only reads them.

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
| `halls` | `id`, `datacenter_id`, `name` | PK `id`, FK `datacenter_id`, `UNIQUE (datacenter_id, name)` |
| `server_rooms` | `id`, `hall_id`, `company_id`, `name` | PK `id`, FK `hall_id`, FK `company_id`, `UNIQUE (hall_id, name)` |
| `users` | `id`, `email`, `password_hash`, `role` ENUM, `first_name`, `last_name`, `phone` NULL, `company_id` NULL, `created_at` | PK `id`, `UNIQUE (email)`, FK `company_id` |
| `badges` | `id`, `user_id`, `badge_number` INT UNSIGNED, `type` ENUM(`permanent`, `temporary`), `valid_from` DATE, `valid_until` DATE NULL, `blocked` TINYINT(1), `created_at` | PK `id`, `UNIQUE (user_id)`, `UNIQUE (badge_number)`, FK `user_id` ON DELETE CASCADE |
| `badge_access` | `badge_id`, `server_room_id` | PK (`badge_id`, `server_room_id`), FKs ON DELETE CASCADE |

### Changes compared to the assignment, and why

| Change | Why |
| --- | --- |
| A badgeowner is a row in `users` (role `badgeowner`) plus 1 row in `badges` | Badgeowners log in to edit their personal data, so they need an account. Badge data (number, type, dates, blocked) is not login data, so it gets its own table (1 to 1, `UNIQUE (user_id)`). |
| "Zaal" is called `halls` | English table names, same as the rest of the code. In the app the word is "Zaal". |
| Status is not stored | The status (Actief, Nog niet geldig, Verlopen, Geblokkeerd) is calculated from `blocked`, `valid_from` and `valid_until` in `rules.js`. A stored status would go stale every midnight. |
| The badge number is a plain number typed in from the physical card | No internal codes. `UNIQUE (badge_number)` stops two people with the same card. |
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
| `companies` | 3 fictional companies |
| `datacenters` | 3 datacenters in 3 cities |
| `halls` | 6 halls, spread over the 3 datacenters |
| `server_rooms` | 9 server rooms: every company has rooms in several halls in several datacenters |
| `users` | 1 superadmin, 1 NOC admin, 1 security, 2 clients (2 companies), 6 badgeowners. E-mail addresses end in `.test` (reserved domain, never a real person). One test password for all accounts, only in `database.sql` and the README. |
| `badges` | 6 badges that show every status: permanent and active, temporary and active, temporary and expired, temporary and not yet valid, blocked |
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
| POST | `/badgeowners` | superadmin, noc, client | `email`, `password`, `firstName`, `lastName`, `phone`, `companyId` (ignored for a client: taken from the token), `badgeNumber`, `type`, `validFrom`, `validUntil`, `serverRoomIds` | 201 badgeowner | 400, 401, 403, 409 |
| PUT | `/badgeowners/:id` | superadmin, noc | `email`, `firstName`, `lastName`, `phone`, `badgeNumber`, `type`, `validFrom`, `validUntil`, `blocked` | 200 badgeowner | 400, 401, 403, 404, 409 |
| DELETE | `/badgeowners/:id` | superadmin, noc | none | 204 | 401, 403, 404 |
| POST | `/badgeowners/:id/rooms` | superadmin, noc | `serverRoomId` | 201 list of rooms | 400, 401, 403, 404, 409 |
| DELETE | `/badgeowners/:id/rooms/:roomId` | superadmin, noc | none | 204 | 401, 403, 404 |

Creating a badgeowner writes to `users`, `badges` and `badge_access`. That runs in one transaction, so a 409 on the badge number never leaves a user without a badge. When a client creates a badgeowner, the API sends a mail to `MAIL_TO` (decision 3).

### Lookups (`routes/lookups.js`), read only

| Method | Path | Roles | Answer | Errors |
| --- | --- | --- | --- | --- |
| GET | `/companies` | superadmin, noc | 200 list | 401, 403 |
| GET | `/server-rooms?companyId=` | superadmin, noc, client (always own company) | 200 list with hall and datacenter name | 401, 403 |

### Scanners (`routes/scanner.js`)

| Method | Path | Auth | Query | Answer | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | `/scanner/check` | `Authorization: Bearer SCANNER_TOKEN`, or a superadmin login | `badge` (badge number), `room` (server room id) | 200 `{ access: true or false, status }` | 400, 401, 404 |

The scanner answer never contains a name, e-mail address or user id.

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
    server.js              Express app, routers, error handler, app.listen
    requests.http          one example per route, also the error cases
    middleware/
      auth.js              getToken, auth, adminOnly, allowRoles, scannerAuth
    routes/
      auth.js
      badgeowners.js
      clients.js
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
      app/
        app.ts             navbar + router-outlet
        app.config.ts
        app.routes.ts
        components/        small reusable parts (forms, lists, pager)
        guards/            auth-guard.ts, role-guard.ts
        models/            user.ts, badgeowner.ts, client.ts, company.ts, server-room.ts
        pages/             one folder per route
        services/          api.ts, auth.ts, badgeowner-store.ts, client-store.ts, lookups.ts
```

## 3. Pages and routes of the app

| Route | Page | Roles | Content |
| --- | --- | --- | --- |
| `/login` | Login | not logged in (`guestGuard`) | Full screen: logo with name and slogan on the left, e-mail and password on the right. No header. |
| `/badgeowners` | Badgeowners | superadmin, noc, security, client | List with badge number, name, company, type, valid until, status. 10 per page. Refreshes itself every 5 seconds (polling). |
| `/badgeowners/new` | New badgeowner | superadmin, noc, client | Personal data, start password, badge number, type, dates, rooms |
| `/badgeowners/:id` | Badgeowner detail | superadmin, noc, security, client | Data, status and rooms. NOC and superadmin: edit, block, add and remove rooms, delete. Refreshes itself every 5 seconds. |
| `/clients` | Clients | superadmin, noc | List and a form to add or edit a client |
| `/profile` | My profile | everyone | Role and company; for a badgeowner the panel My badge (number, type, dates, status, rooms); Personal data and Login data (e-mail, current and new password), 3 fields each |
| `` | none | everyone | Goes to `/badgeowners`, or to `/profile` for a badgeowner |

Guards: `authGuard` (as in the course), `guestGuard` (the reverse: a logged in user goes to the start page) and `roleGuard` (reads the allowed roles from the route `data`). The guards are for comfort; the API checks every rule.

During the design step there is one temporary route `/paletten` to pick the colors. It is removed in the same branch once a palette is chosen.

## 4. Rules

| Rule | Checked where | Status when broken |
| --- | --- | --- |
| Not logged in, or token invalid or expired | API `auth` | 401 |
| Wrong e-mail or password (same message for both) | API `/login`, `/login-cookie` | 401 |
| Role may not use this endpoint | API `adminOnly`, `allowRoles` | 403 |
| A client or security user asks for a badgeowner outside their reach (client: other company) | API query with `AND company_id = ?` | 404 (not 403) |
| A client always creates badgeowners for their own company (company from the token, never from the body) | API | not possible to break |
| Required fields, valid e-mail, password at least 8 characters | API `rules.js`, app Signal Forms | 400 |
| Badge number is a positive whole number | API `rules.js`, app | 400 |
| Type is `permanent` or `temporary` | API `rules.js`, app | 400 |
| A temporary badge has an end date, a permanent badge has none | API `rules.js`, app | 400 |
| End date is not before start date | API `rules.js`, app | 400 |
| A client and a badgeowner belong to a company | API `rules.js` | 400 |
| A badge only opens server rooms of the badgeowner's own company | API `rules.js` + query | 400 |
| E-mail unique | database `UNIQUE` | 409 |
| Badge number unique | database `UNIQUE` | 409 |
| The same room only once per badge | database primary key | 409 |
| Scanner token missing or wrong | API `scannerAuth` | 401 |
| Scanner: badge or room does not exist | API | 404 |
| Scanner: access only when status is Actief and the room is on the badge | API `rules.js` | 200 `{ access: false }` |
| Status: Geblokkeerd if blocked, Nog niet geldig before the start date, Verlopen after the end date, else Actief (date in Europe/Brussels) | API `rules.js` | not an error |
| No XSS: user data is only shown through Angular interpolation (`{{ }}`), which escapes HTML. No `[innerHTML]`, no `bypassSecurityTrust...`, no `document.write`. The token never goes to `localStorage`: it lives in the httpOnly cookie. Mails are sent as plain `text`, never as HTML. | app (every component), API (`/login-cookie`, `resend.emails.send`) | not an error: a name like `<b>x</b>` is shown as text |

## 5. Identity

| Item | Choice |
| --- | --- |
| Name | AccessDesk, with its own logo (an access badge with a red reader light) and favicon |
| Tone | Dutch, short, plain language with "je", no jokes, no status texts |
| Font | Public Sans from Google Fonts, `<link>` in `index.html` |
| Colors | Palette A from coolors.co (`2b2d42`, `8d99ae`, `edf2f4`, `ef233c`, `d90429`), chosen on `/paletten` in the running app. Applied visibly: anthracite header, grey-blue page, light panels and fields, dark text and main button, bright red for the active link and the logo light, dark red as the signal. Only these 5 colors, as CSS variables in `tokens.css`. No white background, no extra greys. |
| Icons | Font Awesome free solid and regular via `@fortawesome/angular-fontawesome`, always next to a word, in palette colors |
| Photos | None. The assignment asks for no photos, so no uploads and no `multer`. |
| Bootstrap | 5.3 as CSS only (grid, spacing, form layout). No Bootstrap JavaScript, no classes that bypass the tokens (`bg-white`, `text-primary`, ...) |
| Buttons | One size everywhere: 14px text, 36px high, never stretched. A disabled button has a `title` that says why. |
| Lists | Same buttons in the same order on every row, 10 per page, wide tables become labelled lists below 1200px |
| Corners | `border-radius` on every surface with its own background or border |
| Forbidden look | Cream with copper, pill labels above titles, gradient blobs, tilted mockups, big number rows, 3 numbered steps, dark "Ready to" banner, glass, heavy shadows |

The details are in `docs/huisstijl.md`.

## 6. Git and branches

`master` restarts with an empty start commit (decision 1). Then `develop`. Every part gets its own branch from `develop`, a PR to `develop` with `## Wat` and `## Getest`, and is merged only after "akkoord".

| Order | Branch | Content |
| --- | --- | --- |
| 1 | `master` | Start commit: `.gitignore`, `docs/plan.md` |
| 2 | `develop` | From `master` |
| 3 | `feature/api-setup` | `package.json`, `.env.example`, `db.js`, `server.js`, `database.sql` |
| 4 | `feature/api-auth` | `middleware/auth.js`, `routes/auth.js` |
| 5 | `feature/api-badges` | `routes/clients.js`, `routes/badgeowners.js`, `routes/lookups.js`, `routes/scanner.js` |
| 6 | `docs/api` | `public/openapi.yaml`, `public/docs.html`, `requests.http` |
| 7 | `feature/app-setup` | Clean `ng new` files, proxy, Bootstrap, Font Awesome, font, `tokens.css`, `styles.css`, `api.ts`, palette choice, `docs/huisstijl.md` |
| 8 | `feature/app-auth` | `Auth` service, guards, login, navbar, profile |
| 9 | `feature/app-badgeowners` | Store, list, detail, new badgeowner, room access |
| 10 | `feature/app-clients` | Store, list, form |
| 11 | `docs/antwoorden` | `antwoorden.md` (4 open questions) |
| 12 | `docs/readme` | `README.md` (also where to find the API documentation: Swagger UI, `openapi.yaml`, `requests.http`) |
| 13 | `master` | Merge of `develop`, only with explicit approval |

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

## 7. Notes on the course material

| Topic | Course rule | How we apply it |
| --- | --- | --- |
| Project setup | `"type": "module"`, scripts `dev` and `start` with `--env-file=.env`, no dotenv, no nodemon | Same |
| Database | `mysql2/promise` pool, `?` placeholders, `const [rows] = await db.query(...)` | Same, pool moved to `db.js` (house rule) with `dateStrings: true` |
| Errors | JSON `{ error }`, `return res.status(...)`, one error middleware above `app.listen`, no try/catch in Express 5 routes | Same. Only exception: the transaction in `POST /badgeowners` and the `ER_DUP_ENTRY` catches. |
| Login | bcrypt `hash(password, 10)` and `compare`, `checkLogin`, `createToken` with `jwt.sign(..., { expiresIn: '1h' })`, `findUserByToken` with `jwt.verify` in try/catch, `getToken` (header, then cookie), `/login-cookie` with `httpOnly`, `sameSite: 'strict'`, `maxAge` 1 hour | Same. The JWT payload gets `role` and `companyId` too (course exercise 7: role in the payload). |
| Roles | Course exercise 7: `adminOnly` returns 403 | `adminOnly` (superadmin, noc) plus `allowRoles(...)` for the other combinations |
| Other users' data | `AND user_id = ?` and 404, never 403 | `AND company_id = ?` for clients, 404 |
| Resend | `new Resend(process.env.RESEND_API_KEY)` next to the route, `const { error } = await resend.emails.send(...)` inside the route, `replyTo`, `text` not `html`, `to` fixed on `MAIL_TO`, error only logged for a side mail (welcome mail) | Exactly the same, in `routes/badgeowners.js` (`POST /badgeowners`). `replyTo` is the client who created the badgeowner. The mail is a notification like the welcome mail, so a failed mail is logged and the request still answers 201. |
| Docs | `public/openapi.yaml` (3.0.3), `public/docs.html` with Swagger UI from unpkg, `requests.http` with `@base` and `# @name` | Same, plus `cookieAuth` and a `scannerAuth` scheme |
| Angular files | No `app.html`, `app.css`, `app.spec.ts`; `ng g c ... --inline-template --inline-style --skip-tests`; no `.component` suffix | Same |
| Angular code | `@Service()`, `inject()`, signals and `computed`, `@if` / `@for` with `track`, `styles: [...]` array | Same |
| Forms | Signal Forms from `@angular/forms/signals`: model signal, `form()`, `[formField]`, `touched() && invalid()`, `reset()`, `sending` signal, `[disabled]="form().invalid() \|\| sending()"` | Same |
| API calls | `api()` and `sendJson()` in `services/api.ts`, `throw new Error(data.error)`, components catch and set `errorMessage` | Same |
| Proxy | `src/proxy.conf.json` with `/api/**`, `pathRewrite ^/api`, `proxyConfig` in `angular.json` | Same |
| Guard | `CanActivateFn`, all `inject()` before the first `await`, `router.createUrlTree` | Same |
| Data loading | `implements OnInit`, `async ngOnInit()` | Same, plus `OnDestroy` for the polling interval |
| Logout | `auth.logout()`, `store.clear()`, navigate to `/login` | Same, every store is cleared |
| RxJS | Not used in the course | Not used. `rxjs` stays in `package.json` only because Angular needs it as a peer dependency. |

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
