# Open vragen

## **Vraag 1: waar komt REST vandaan? (research en mening)**

**Wie bedacht de term REST, in welk document en in welk jaar? Kies drie van de architecturale beperkingen (constraints) van REST en leg bij elke beperking uit waar je ze terugziet in jouw reparatiecafé-API.**

**Eigen mening: zou je voor dit project ook GraphQL overwegen? Waarom wel of niet?**

De term REST (Representational State Transfer) komt van Roy Fielding. Hij beschreef de stijl in hoofdstuk 5 van zijn doctoraat "Architectural Styles and the Design of Network-based Software Architectures" aan de University of California, Irvine, in 2000.

Client-server: deze beperking draait om scheiding van verantwoordelijkheden. Bij mij gebruiken de Angular-app en de toegangsscanners aan de deuren dezelfde API. Een scanner vraagt enkel `GET /scanner/check?badge=...&room=...` en krijgt `{ access, status }` terug, zonder te weten hoe de server dat beslist.

Stateless: elke request moet alle informatie bevatten die nodig is om ze te begrijpen. Mijn server bewaart geen sessie: het JWT zit in een httpOnly-cookie of in de `Authorization`-header en wordt bij elke request opnieuw gecontroleerd. In het token staat enkel het id van de gebruiker; zijn rol en company zoekt de API bij elke request op in de database, zodat ze altijd kloppen.

Uniform interface: elke resource heeft een vaste URL, zoals `/badgeowners/:id`, en het HTTP-werkwoord bepaalt de actie (GET, POST, PUT, DELETE). Hypermedia-links gebruik ik niet, dus dat deel volg ik niet volledig.

**Eigen mening:** ik zou GraphQL niet kiezen. Het sterkste argument ervoor is dat mijn data relationeel is (companies, badgeowners, rooms). Maar mijn schermen zijn eenvoudige CRUD-lijsten en een scanner stelt altijd dezelfde ene vraag. GraphQL werkt via een enkel endpoint, waardoor HTTP-caching op basis van de URL wegvalt, en stuurt bij een gedeeltelijke fout toch een 2xx terug. Bij REST zegt de statuscode meteen of het 401, 403 of 404 is. Voor een klein project is dat minder complex.

**Bronnen:**
[Roy Fielding (2000), hoofdstuk 5: Representational State Transfer (REST)](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm),
[GraphQL.org: Caching](https://graphql.org/learn/caching/),
[GraphQL.org: Serving over HTTP](https://graphql.org/learn/serving-over-http/)

### **Vraag 2: methodes en statuscodes (feiten)**

**Welke HTTP-methodes zijn safe en welke zijn idempotent? Leg idempotent uit met een voorbeeld uit je eigen API: wat gebeurt er als dezelfde DELETE twee keer na elkaar binnenkomt?**

**Leg daarna het verschil uit tussen 401 en 403, en tussen 200, 201 en 204. Geef bij elke code een situatie uit het badgeapp applicatie.**

Een methode is safe als ze in wezen alleen leest: GET, HEAD, OPTIONS en TRACE. Idempotent zijn PUT, DELETE en alle safe methodes. POST is geen van beide, en PATCH ook niet.

Idempotent betekent dat het bedoelde effect op de server van meerdere identieke requests hetzelfde is als dat van een enkele request. Een voorbeeld uit mijn API: de eerste `DELETE /badgeowners/8` verwijdert badgeowner 8 en geeft 204. Komt dezelfde DELETE meteen nog eens binnen, dan krijg ik 404 "niet gevonden". Het antwoord verschilt dus, maar de toestand op de server is dezelfde: badgeowner 8 bestaat niet meer. Idempotentie gaat over dat effect, niet over de statuscode.

401 betekent dat geldige inloggegevens ontbreken. Wie zonder geldige login `GET /badgeowners` doet, krijgt 401 "Je bent niet ingelogd". 403 betekent dat de server de request begrijpt maar weigert: de gebruiker is gekend, maar zijn rol mag het niet. Bijvoorbeeld security die `DELETE /badgeowners/8` probeert, of een badgeowner die `GET /clients` vraagt. Een client die een badgeowner van een andere company opvraagt, krijgt bij mij bewust 404, omdat de server niet wil verklappen dat iets bestaat.

200 betekent dat de request gelukt is, met inhoud: `GET /badgeowners` geeft 200 met de lijst. 201 betekent dat er een nieuwe resource is aangemaakt: `POST /badgeowners` geeft 201 met de nieuwe badgeowner. 204 betekent gelukt, maar zonder inhoud in het antwoord: `DELETE /badgeowners/:id` en `POST /logout`.

**Bronnen:**
[RFC 9110 HTTP Semantics, secties 9.2.1, 9.2.2, 15.3 en 15.5](https://www.rfc-editor.org/rfc/rfc9110),
[RFC 5789 PATCH Method for HTTP](https://www.rfc-editor.org/rfc/rfc5789)

### **Vraag 3: CORS (research en toepassing)**

**Je Angular-app op `localhost:4200` krijgt een CORS-fout bij een request naar `localhost:3000`, terwijl hetzelfde request in Insomnia perfect werkt. Leg uit waarom.**

**Wat is een preflight-request, en waarom stuurt de browser er een vooraf bij je PATCH met een Authorization-header? Noem twee manieren om dit op te lossen tijdens de ontwikkeling en zeg welke je kiest als frontend en API later op hetzelfde domein draaien...**

Een origin bestaat uit protocol, host en poort. `localhost:4200` en `localhost:3000` hebben een andere poort, dus voor de browser zijn het twee verschillende origins. Browsers beperken cross-origin requests die vanuit een script vertrekken. De API moet met CORS-headers zoals `Access-Control-Allow-Origin` toestaan dat de app op poort 4200 het antwoord mag lezen. Insomnia is geen browser en past die regel niet toe, daarom werkt hetzelfde request daar wel.

Een preflight is een OPTIONS-request dat de browser eerst naar de andere origin stuurt, met `Access-Control-Request-Method` en `Access-Control-Request-Headers`, om te vragen of het echte request mag. Alleen een "simple request" krijgt geen preflight: methode GET, HEAD of POST, en enkel safelisted headers zoals `Accept` of `Content-Type` met beperkte waarden. PATCH staat niet in die lijst en `Authorization` is geen safelisted header, dus beide lokken een preflight uit. Mijn API wijzigt met PUT in plaats van PATCH, maar een PUT met een `Authorization`-header gaat net zo.

Oplossing 1 is de dev-proxy van Angular. In `src/proxy.conf.json` stuur ik alles onder `/api` door naar `http://localhost:3000`, met `pathRewrite ^/api`. De browser praat dan enkel met `localhost:4200`, dus same origin en geen CORS. 

Oplossing 2 is het npm-pakket `cors` in Express, dat de CORS-headers zet, bijvoorbeeld met `origin: 'http://localhost:4200'` en `credentials: true` voor de cookie.

Ik heb de proxy gekozen. Als frontend en API later op hetzelfde domein draaien, blijft alles same origin en is het `cors`-pakket overbodig. Ik hoef dan geen lijst met toegelaten origins te onderhouden.

**Bronnen:**
[MDN: Cross-Origin Resource Sharing (CORS)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS),
[MDN: Same-origin policy](https://developer.mozilla.org/en-US/docs/Web/Security/Same-origin_policy),
[Angular: Serving Angular apps for development (proxy)](https://angular.dev/tools/cli/serve),
[Express: cors middleware](https://expressjs.com/en/resources/middleware/cors.html)

### **Vraag 4: waar bewaar je het token? (research)**

**Veel tutorials en AI-assistenten bewaren een JWT gewoon in `localStorage`. Zoek op wat OWASP daarover zegt. Welk soort aanval maakt dit riskant, en hoe zou een aanvaller het token kunnen stelen?**

**Wat is het alternatief met een httpOnly-cookie, en welk nieuw risico moet je dan afdekken?**

OWASP is in de HTML5 Security Cheat Sheet duidelijk: "Do not store session identifiers in local storage as the data is always accessible by JavaScript." Een JWT werkt in mijn API als een sessie-identifier: wie het token heeft, is die gebruiker tot het vervalt (1 uur voor het token van `POST /login`, 30 dagen voor de cookie van de app). OWASP schrijft ook dat "a single Cross Site Scripting can be used to steal all the data in these objects".

Het risico is dus XSS (cross-site scripting). Als een aanvaller eigen JavaScript in de pagina krijgt, bijvoorbeeld via een veld dat zonder escaping getoond wordt, kan dat script `localStorage.getItem('token')` uitlezen en met een fetch naar zijn eigen server sturen. Daarna gebruikt hij het token als Bearer token vanaf zijn eigen computer, tot het vervalt.

Het alternatief is een cookie met de httpOnly-vlag. Dat doe ik met `POST /login-cookie`: het JWT zit in een cookie met `httpOnly: true`, `sameSite: 'strict'` en een `maxAge` van 30 dagen. JavaScript kan zo'n cookie niet lezen, ook mijn eigen Angular-code niet. Daarom vraagt de app via `GET /me` wie er ingelogd is; bij elke `GET /me` krijgt de gebruiker een nieuwe cookie van 30 dagen, zodat hij ingelogd blijft tot hij zelf uitlogt.

Het nieuwe risico is CSRF. De browser stuurt cookies automatisch mee, dus een andere site kan proberen de browser van een ingelogde gebruiker een ongewenste request naar mijn API te laten doen. Ik dek dat af met `sameSite: 'strict'`, zodat de cookie niet meegaat bij cross-site requests. OWASP noemt SameSite wel een extra verdedigingslaag die een echte CSRF-verdediging meestal niet vervangt, en waarschuwt dat XSS alle CSRF-maatregelen kan omzeilen. XSS voorkomen blijft dus nodig.

**Bronnen:**
[OWASP HTML5 Security Cheat Sheet, sectie Local Storage](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html),
[OWASP Cross-Site Request Forgery Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html),
[MDN: Set-Cookie (HttpOnly, SameSite)](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie)
