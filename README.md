# AccessDesk

Access badge management for a datacenter. The repository holds two parts:

- `WesleyBogaerts_api`: the Express 5 REST API with a MySQL database. It feeds the entry point scanners and the Angular app.
- `WesleyBogaerts_app`: the Angular 22 app for the roles superadmin, NOC, security, client and badgeowner.

The answers to the open questions are in `antwoorden.md`. The plan, the data design and all decisions are in `docs/plan.md`, the house style in `docs/huisstijl.md`.

## Features

| Role | What the role can do in the app |
| --- | --- |
| Superadmin | Everything below, plus adding and removing datacenters, halls and server rooms |
| NOC | Manage clients and badgeowners: create, change, block, delete, give and revoke access to server rooms |
| Security | Look up the data and the status of every badgeowner (read only) |
| Client | Create badgeowners for the own company (permanent or temporary badge) and see them |
| Badgeowner | See the own badge and server rooms, change personal data and password |

- The status of a badge (Actief, Nog niet geldig, Verlopen, Geblokkeerd) is calculated from the dates and the blocked flag, never stored.
- The lists refresh themselves every 5 seconds and when the tab becomes visible again (polling with `fetch`, only the signals change, no page reload).
- When a client creates a badgeowner, the API sends a mail to the NOC with Resend. A failed mail is only logged; the badgeowner is still created.
- The scanners at the entrance call `GET /scanner/check` with their own token and only get `{ access, status }` back: no name, e-mail address or id.

## Start locally

Requirements: Node.js 22 or newer, MySQL 8 on `127.0.0.1:3306` with user `root`.

### 1. Database

`WesleyBogaerts_api/database.sql` is the only source: it creates the database `database_datacenter` (utf8mb4), all tables and the test data.

- TablePlus: open the connection, press Ctrl+E, paste the full content of `database.sql` and choose Run Current (or Run All).
- Command line: `mysql -h 127.0.0.1 -u root -p < WesleyBogaerts_api/database.sql`

### 2. REST API (port 3000)

```
cd WesleyBogaerts_api
npm install
```

Copy `.env.example` to `.env` and fill in the values (every key is explained in `.env.example`): `PORT=3000`, `TZ=Europe/Brussels`, the database settings, `JWT_SECRET`, `SCANNER_TOKEN`, `RESEND_API_KEY`, `MAIL_FROM` and `MAIL_TO`. Without an own domain Resend only mails to the address of the Resend account, so `MAIL_TO` must be that address and `MAIL_FROM` `onboarding@resend.dev`.

```
npm run dev
```

The API runs on http://localhost:3000.

### 3. Angular app (port 4200)

```
cd WesleyBogaerts_app
npm install
npx ng serve
```

Open http://localhost:4200. The app calls the API through `/api`; `src/proxy.conf.json` forwards those calls to http://localhost:3000, so no CORS setup is needed.

## Test accounts

All test accounts use the password `Datacenter2026`. They exist only in the test data of `database.sql`.

| Role | E-mail |
| --- | --- |
| Superadmin | superadmin@datacenter.test |
| Client (Veldkamp Hosting) | client@veldkamp.test |
| NOC | noc@datacenter.test |
| Security | security@datacenter.test |
| Badgeowner (Veldkamp Hosting) | jan.smets@veldkamp.test |

## API documentation

- Swagger UI: http://localhost:3000/docs.html (while the API runs)
- OpenAPI 3 specification: http://localhost:3000/openapi.yaml
- `WesleyBogaerts_api/requests.http`: an example request for every route, including the error cases

To try a protected route in Swagger UI: run `POST /login`, copy the `token` from the answer and paste it under Authorize (bearerAuth).

## Endpoints

Every error is JSON `{ "error": "..." }`. Logged in means a valid JWT in the httpOnly cookie `token` or in the header `Authorization: Bearer <token>`.

| Method | URL | Who | Body | Status codes |
| --- | --- | --- | --- | --- |
| POST | `/login` | public | `email`, `password` | 200, 401 |
| POST | `/login-cookie` | public | `email`, `password` | 200, 401 |
| POST | `/logout` | public | none | 204 |
| GET | `/me` | logged in | none | 200, 401 |
| PUT | `/me` | logged in | `firstName`, `lastName`, `phone` | 200, 400, 401 |
| PUT | `/me/password` | logged in | `currentPassword`, `newPassword` | 204, 400, 401 |
| GET | `/clients` | superadmin, noc | none | 200, 401, 403 |
| POST | `/clients` | superadmin, noc | `email`, `password`, `firstName`, `lastName`, `phone`, `companyId` | 201, 400, 401, 403, 409 |
| PUT | `/clients/:id` | superadmin, noc | `email`, `firstName`, `lastName`, `phone`, `companyId` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/clients/:id` | superadmin, noc | none | 204, 401, 403, 404 |
| GET | `/badgeowners` | superadmin, noc, security, client (own company) | none | 200, 401, 403 |
| GET | `/badgeowners/:id` | superadmin, noc, security, client (own company) | none | 200, 401, 403, 404 |
| POST | `/badgeowners` | superadmin, noc, client | `email`, `password`, `firstName`, `lastName`, `phone`, `companyId` (not for a client), `badgeNumber`, `type`, `validFrom`, `validUntil`, `serverRoomIds` | 201, 400, 401, 403, 409 |
| PUT | `/badgeowners/:id` | superadmin, noc | `email`, `firstName`, `lastName`, `phone`, `badgeNumber`, `type`, `validFrom`, `validUntil`, `blocked` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/badgeowners/:id` | superadmin, noc | none | 204, 401, 403, 404 |
| POST | `/badgeowners/:id/rooms` | superadmin, noc | `serverRoomId` | 201, 400, 401, 403, 404, 409 |
| DELETE | `/badgeowners/:id/rooms/:roomId` | superadmin, noc | none | 204, 401, 403, 404 |
| GET | `/companies` | superadmin, noc | none | 200, 401, 403 |
| GET | `/server-rooms?companyId=` | superadmin, noc, client (own company) | none | 200, 401, 403 |
| GET | `/datacenters` | superadmin | none | 200, 401, 403 |
| POST | `/datacenters` | superadmin | `name`, `city` | 201, 400, 401, 403, 409 |
| DELETE | `/datacenters/:id` | superadmin | none | 204, 401, 403, 404, 409 |
| POST | `/datacenters/:id/halls` | superadmin | `name` | 201, 400, 401, 403, 404, 409 |
| DELETE | `/halls/:id` | superadmin | none | 204, 401, 403, 404, 409 |
| POST | `/halls/:id/server-rooms` | superadmin | `name`, `companyId` | 201, 400, 401, 403, 404, 409 |
| DELETE | `/server-rooms/:id` | superadmin | none | 204, 401, 403, 404, 409 |
| GET | `/scanner/check?badge=&room=` | scanner token or superadmin | none | 200, 400, 401, 404 |

A badgeowner of another company answers 404, not 403, so the API never reveals that it exists. Double bookings (the same e-mail address, badge number, server room name or access) are stopped by `UNIQUE` keys in the database; the API catches `ER_DUP_ENTRY` and answers 409.

## Structure

```
WesleyBogaerts_api/
  server.js            Express app, routers, JSON errors
  db.js                mysql2/promise pool (dateStrings: true)
  rules.js             all business rules and input checks
  middleware/auth.js   auth, adminOnly, allowRoles, scannerAuth
  routes/              auth, clients, badgeowners, lookups, infrastructure, scanner
  public/              openapi.yaml and docs.html (Swagger UI)
  database.sql         database, tables and test data
  requests.http        example requests
WesleyBogaerts_app/src/
  tokens.css, styles.css, icons.css   colours, sizes, shared styles, own line icons
  app/models/          interfaces
  app/services/        api.ts (api, sendJson), auth, stores, rules
  app/guards/          authGuard, roleGuard, guestGuard
  app/pages/           one component per route
  app/components/      panels, forms and tables
  app/brand/           logo and the two illustrations (own SVG)
```

## Choices

- Angular talks to the API with `fetch` in `api()` and `sendJson()`, without HttpClient and without RxJS. State lives in signals.
- The JWT sits in an httpOnly cookie with `sameSite: 'strict'`, never in `localStorage` (see question 4 in `antwoorden.md`). The app shows user data only through `{{ }}` interpolation, never through `innerHTML`.
- Every rule is checked in the API. The app shows the same rules only for convenience.
- The illustrations, the logo and the icons are own SVG drawings: nothing was downloaded.
- Infrastructure (companies, datacenters, halls, server rooms) is in the test data; the superadmin can add and remove datacenters, halls and server rooms.

## Known limitation

The company of a client is stored in the JWT. When the NOC moves a client to another company, that client keeps seeing the badgeowners of the old company until the token expires (at most 1 hour) or until the client logs in again.

## AI log

### Tools

- Claude Code (model Claude Opus) in the terminal, as the lead that planned the work, wrote code and started helper agents.
- Helper agents of Claude Code for separate tasks: drawing the SVG illustrations, building pages, and checking every branch against the course material before a pull request.

### Three most important prompts

1. The start prompt: build the exam assignment as a real client job, strictly with the structure and syntax of the six course documents, Express 5 with MySQL and Angular 22 with signals and without RxJS, first a plan and only build after approval, one branch per part with a pull request to `develop`.
2. "Hoe staat het in de cursus uitgelegd wat het stuk over Resend betreft en pas dit exact hetzelfde toe op deze opdracht": the mail code had to follow `resend.md` literally.
3. "Kaders zijn ten alle tijden fix en groeien niet mee met de inhoud" together with "er mag geen lege ruimte ontstaan": the rules that drove the whole layout of the app.

### Code I changed or corrected

1. **Resend.** The AI first put the mail code in a separate `mail.js`. In the course (`resend.md`) the Resend client and `resend.emails.send` sit directly in the route, with `replyTo`. I had it rewritten exactly like the course, because the course wins over own house rules.
2. **Superadmin and the scanner.** The AI only allowed the scanner token on `GET /scanner/check`, so the superadmin got 401. The assignment says the superadmin has access to everything, so `scannerAuth` now also accepts a superadmin login.
3. **Read only e-mail field.** The AI showed the e-mail address as a `readonly` input, which can still be clicked and focused. It is only information, so it became a plain text field that looks like the other fields.
4. **Error messages.** The AI let a form panel grow when an error appeared. That breaks the rule that panels have a fixed size, so the errors now sit in the space between the fields and the panels keep the same height (measured with and without errors).
