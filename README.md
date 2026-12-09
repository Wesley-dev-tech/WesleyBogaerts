# AccessDesk

Examenopdracht van Wesley Bogaerts (SyntraPXL, Full stack + AI automation developer): badgebeheer voor een datacenter.

- `WesleyBogaerts_api`: de REST API met Express 5 en een MySQL-database.
- `WesleyBogaerts_app`: de Angular 22-app voor de rollen superadmin, NOC, security, client en badgeowner.
- `antwoorden.md`: de antwoorden op de open vragen.

## 1. Opstarten

Nodig: Node.js 22 of nieuwer en MySQL 8 op `127.0.0.1:3306`.

### Stap 1: de database

`WesleyBogaerts_api/database.sql` maakt de database `database_datacenter`, alle tabellen en de testdata.

- TablePlus: open de verbinding, plak de volledige inhoud van `database.sql` in een SQL-venster en kies Run All.
- Of in de terminal: `mysql -h 127.0.0.1 -u root -p < WesleyBogaerts_api/database.sql`

### Stap 2: de API (poort 3000)

```
cd WesleyBogaerts_api
npm install
```

Kopieer `.env.example` naar `.env` en vul de waarden in. Bij elke sleutel staat in `.env.example` wat ze doet:

| Sleutel | Waarde |
| --- | --- |
| `PORT` | `3000` |
| `TZ` | `Europe/Brussels` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | je MySQL-verbinding, met `DB_NAME=database_datacenter` |
| `JWT_SECRET`, `SCANNER_TOKEN` | elk een eigen geheime tekst, maak ze met `node -e "console.log(crypto.randomBytes(32).toString('hex'))"` |
| `RESEND_API_KEY` | de API key van je Resend-account |
| `MAIL_FROM` | `onboarding@resend.dev` |
| `MAIL_TO` | het e-mailadres van je Resend-account |

Zonder Resend-gegevens start de API gewoon en werkt alles, behalve de 2 mails: de melding aan de NOC als een client een badgeowner aanmaakt (de badgeowner wordt wel aangemaakt), en het contactformulier (dat antwoordt dan 502).

```
npm run dev
```

De API draait op http://localhost:3000. De documentatie (Swagger UI) staat op http://localhost:3000/docs.html en in `WesleyBogaerts_api/requests.http` staat voor elke route een voorbeeld, ook van de fouten.

### Stap 3: de Angular-app (poort 4200)

Open een tweede terminal:

```
cd WesleyBogaerts_app
npm install
npx ng serve
```

Open http://localhost:4200. De app roept de API aan via `/api`; `src/proxy.conf.json` stuurt dat door naar http://localhost:3000.

## 2. Inloggen

Alle testaccounts hebben het wachtwoord `Datacenter2026`. Ze bestaan enkel in de testdata van `database.sql`.

| Rol | E-mail | Wachtwoord |
| --- | --- | --- |
| Superadmin | `superadmin@datacenter.test` | `Datacenter2026` |
| Client (Veldkamp Hosting) | `client@veldkamp.test` | `Datacenter2026` |

Wil je ook de andere rollen zien: `noc@datacenter.test`, `security@datacenter.test` en `jan.smets@veldkamp.test` (badgeowner), met hetzelfde wachtwoord.

## 3. Endpoints

Elke fout is JSON in de vorm `{ "error": "..." }`. Ingelogd betekent: een geldige JWT in de httpOnly cookie `token` (de app) of in de header `Authorization: Bearer <token>` (REST Client, Swagger).

| Methode | URL | Wie | Body | Statuscodes |
| --- | --- | --- | --- | --- |
| POST | `/login` | iedereen | `email`, `password` | 200, 401 |
| POST | `/login-cookie` | iedereen | `email`, `password` | 200, 401 |
| POST | `/logout` | iedereen | geen | 204 |
| GET | `/me` | ingelogd | geen | 200, 401 |
| PUT | `/me` | ingelogd | `firstName`, `lastName`, `phone` | 200, 400, 401 |
| PUT | `/me/password` | ingelogd | `currentPassword`, `newPassword` | 204, 400, 401 |
| POST | `/me/avatar` | ingelogd | `multipart/form-data` met het veld `avatar` (jpg, png of webp, max 2 MB) | 200, 400, 401 |
| GET | `/uploads/:bestand` | ingelogd, enkel je eigen foto | geen (de profielfoto zelf) | 200, 401, 404 |
| GET | `/clients` | superadmin, noc | geen | 200, 401, 403 |
| POST | `/clients` | superadmin, noc | `email`, `password`, `firstName`, `lastName`, `phone`, `companyId` | 201, 400, 401, 403, 409 |
| PUT | `/clients/:id` | superadmin, noc | `email`, `firstName`, `lastName`, `phone`, `companyId` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/clients/:id` | superadmin, noc | geen | 204, 401, 403, 404 |
| GET | `/badgeowners` | superadmin, noc, security, client (eigen company) | geen | 200, 401, 403 |
| GET | `/badgeowners/:id` | superadmin, noc, security, client (eigen company) | geen | 200, 401, 403, 404 |
| POST | `/badgeowners` | superadmin, noc, client | `email`, `password`, `firstName`, `lastName`, `phone`, `companyId` (niet voor een client), `badgeNumber`, `type`, `validFrom`, `validUntil`, `serverRoomIds` | 201, 400, 401, 403, 409 |
| PUT | `/badgeowners/:id` | superadmin, noc | `email`, `firstName`, `lastName`, `phone`, `badgeNumber`, `type`, `validFrom`, `validUntil`, `blocked` | 200, 400, 401, 403, 404, 409 |
| DELETE | `/badgeowners/:id` | superadmin, noc | geen | 204, 401, 403, 404 |
| POST | `/badgeowners/:id/rooms` | superadmin, noc | `serverRoomId` | 201, 400, 401, 403, 404, 409 |
| DELETE | `/badgeowners/:id/rooms/:roomId` | superadmin, noc | geen | 204, 401, 403, 404 |
| GET | `/companies` | superadmin, noc | geen | 200, 401, 403 |
| POST | `/companies` | superadmin | `name` | 201, 400, 401, 403, 409 |
| DELETE | `/companies/:id` | superadmin | geen | 204, 401, 403, 404, 409 |
| GET | `/server-rooms?companyId=` | superadmin, noc, client (eigen company) | geen | 200, 401, 403 |
| GET | `/datacenters` | superadmin | geen | 200, 401, 403 |
| POST | `/datacenters` | superadmin | `name`, `city` | 201, 400, 401, 403, 409 |
| DELETE | `/datacenters/:id` | superadmin | geen (de zalen, serverruimtes en toegangen eronder gaan mee weg) | 204, 401, 403, 404 |
| POST | `/datacenters/:id/halls` | superadmin | `name` | 201, 400, 401, 403, 404, 409 |
| DELETE | `/halls/:id` | superadmin | geen (de serverruimtes en toegangen eronder gaan mee weg) | 204, 401, 403, 404 |
| POST | `/halls/:id/server-rooms` | superadmin | `name`, `companyId` | 201, 400, 401, 403, 404, 409 |
| DELETE | `/server-rooms/:id` | superadmin | geen (de toegangen tot die ruimte gaan mee weg) | 204, 401, 403, 404 |
| GET | `/scanner/check?badge=&room=` | scanner-token of superadmin | geen | 200, 400, 401, 404 |
| POST | `/contact` | ingelogd | `fullName`, `email`, `message` | 200, 400, 401, 502 |

Goed om te weten:

- Een badgeowner van een andere company geeft 404 en geen 403: zo verraadt de API niet dat hij bestaat.
- Dubbels (hetzelfde e-mailadres, badgenummer, dezelfde naam of toegang) houdt de database tegen met `UNIQUE`; de API vangt dat op en antwoordt 409.
- Een company met gebruikers of serverruimtes kan je niet verwijderen (409).
- In het token staat enkel het id van de gebruiker. Bij elke request zoekt de API hem op in de database: zijn rol en company zijn dus altijd die van nu, en een verwijderde gebruiker krijgt meteen 401.
- Een profielfoto wordt ook op haar inhoud gecontroleerd (de eerste bytes van het bestand), je kan enkel je eigen foto opvragen, en de foto verdwijnt van de schijf als de gebruiker verwijderd wordt.

## 4. AI-logboek

### AI-tools

- Ik was de architect: ik gaf de opdracht, de regels en keurde elk plan en elk scherm goed of af, en besliste over elke merge en PR.
- Ik werkte met hulpagenten (teammates) van Claude Code voor afgebakende taken: de SVG-illustratie van de loginpagina, losse pagina's, de controle van elke branch en de documentatie.

### Mijn drie belangrijkste prompts

1. **De rolverdeling en de werkwijze** (mijn startprompt): "De codebase is mijn eigendom en ik ben de architect, jij bent de master die het team aanstuurt en aan mij rapporteert en vragen stelt. Je bouwt vandaag samen met mij mijn examenopdracht voor SyntraPXL: een Express-REST API met MySQL database in TablePlus en een Angular-app. Behandel het als een echte opdracht.
2. **De structuur van de database**: "In mijn database zie ik geen verschillende locaties van datacenters, dit stond wel in de opdracht. Zorg voor de correcte structuur in de tabel, 3NF is de default." Hierdoor kwamen er aparte tabellen voor datacenters, zalen en serverruimtes, met sleutels ertussen, in plaats van tekst die in elke rij herhaald wordt.
3. **De cursus als norm voor de code**: "Je volgt strikt de syntax uit de cursus, indien dit niet overeenkomt pas je dit aan. Nergens mag er RxJS gebruikt zijn, enkel signals. In mijn codebase zorg je voor de correcte separation of concerns en duidelijke en correcte comments." Hierdoor werd de hele app nagekeken tegen de cursus: signals in plaats van RxJS, `@Service()` met `inject()`, Signal Forms, platte routes, elk component in een eigen map en commentaar bij elk bestand en elke functie.

### Waar ik de code van de AI heb aangepast of verbeterd

1. **Resend.** De AI zette de mailcode in een apart bestand `mail.js`. In de cursus (`resend.md`) staan de Resend-client en `resend.emails.send` rechtstreeks in de route, met `replyTo`. Ik liet het herschrijven zoals de cursus, want de cursus gaat voor op eigen gewoontes van de AI.
2. **Superadmin en de scanner.** De AI liet op `GET /scanner/check` enkel het scanner-token toe, waardoor de superadmin 401 kreeg. De opdracht zegt dat de superadmin overal toegang toe heeft, dus `scannerAuth` aanvaardt nu ook een ingelogde superadmin.
3. **Een id zoals `6abc`.** De AI liet `GET /badgeowners/6abc` de badgeowner met id 6 teruggeven, omdat MySQL `6abc` leest als 6. Na mijn eindtest controleert elke route met een id eerst met `isId()` en antwoordt ze 404.
4. **Child routes, `@Injectable` en `pattern()`.** De AI gebruikte child routes, `@Injectable` en de validator `pattern()`. Dat staat niet in de cursus. Het werden platte routes, `@Service()` en enkel `required`, `minLength`, `maxLength` en `email`.
5. **Foutmeldingen.** De AI liet een kader of venster groeien zodra er een foutmelding verscheen, waardoor de pagina versprong. Een melding heeft nu een vaste plaats onder haar veld en in de voet van een venster, zodat kaders en vensters altijd even groot blijven.
6. **Van kaarten naar een zakelijke opbouw.** De AI bouwde de lijsten eerst als kaarten onder een grote illustratie. Ik vond dat niet professioneel genoeg voor een datacenter en liet de hele app herbouwen: 1 lichte achtergrond, een kader met tegels en 1 kader met een compacte tabel, filters en paginering, op elke pagina hetzelfde.
7. **Vanzelf uitgelogd.** De AI gaf de login-cookie 1 uur en logde de gebruiker uit bij elke fout van de server. Ik werd daardoor zelf geregeld uitgelogd. De cookie is nu 30 dagen geldig, wordt vernieuwd bij elk bezoek, en de app logt enkel nog uit als je zelf op Uitloggen klikt of als de server zegt dat je sessie ongeldig is.
