# AccessDesk: de Angular-app

De app van de examenopdracht AccessDesk (Angular 22). Hoe je de database, de API en de app opstart, staat in de [README van de repo](../README.md). Dit bestand beschrijft enkel de app zelf.

## Opstarten

```
npm install
npx ng serve
```

Open http://localhost:4200. De app roept de API aan via `/api`; `src/proxy.conf.json` stuurt dat door naar http://localhost:3000. De API moet dus ook draaien.

## Opbouw van `src/app`

| Map | Wat erin staat |
| --- | --- |
| `pages/` | 1 map per pagina, 1 component per route: login, badgeowners, clients, infrastructure, my-badge, profile en contact |
| `components/` | De delen van een pagina, elk in een eigen map: tabellen, filters, paginering, vensters en formulieren |
| `services/` | `api.ts` (de enige plek met `fetch`), `auth.ts` (wie is ingelogd), de stores (data uit de API), de filters, de formulieren en gewone hulpfuncties |
| `models/` | De interfaces, 1 per bestand |
| `guards/` | `authGuard`, `guestGuard` en `roleGuard` |

`app.routes.ts` bevat alle routes (plat, zonder child routes) en `app.ts` is de schil met de kop, het menu en de voet.

## Afspraken in de code

- Enkel signals en `computed`, geen RxJS.
- Services met `@Service()` en `inject()`.
- Formulieren met Signal Forms: `form()`, `[formField]` en de regels `required`, `minLength`, `maxLength` en `email`. Een regel die van iets anders afhangt, is een `computed` in de service van het formulier.
- `@if` en `@for` in de templates.
- De regels in de app zijn er voor het gemak van de gebruiker. De API kijkt alles opnieuw na en beslist.

## Stijl

`src/tokens.css` bevat de kleuren en maten, `src/styles.css` de gedeelde stijl en `src/icons.css` de eigen lijn-iconen. De huisstijl staat beschreven in `docs/huisstijl.md`.

## Build

```
npx ng build
```

De bestanden komen in `dist/`.
