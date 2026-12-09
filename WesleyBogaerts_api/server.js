// Startpunt van de API. Dit bestand zet enkel de app op:
// middleware aanzetten, de routes koppelen, fouten opvangen en de server starten.
// Hier staat geen SQL en geen controle van rollen: de query's staan in routes/ (en de gedeelde in queries.js),
// de controle van token en rol in middleware/auth.js en de regels voor de invoer in rules.js.
// De waarden uit .env (poort, database, JWT_SECRET) leest Node zelf in met --env-file (zie package.json).
import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.js';
import clientRoutes from './routes/clients.js';
import badgeownerRoutes from './routes/badgeowners.js';
import lookupRoutes from './routes/lookups.js';
import companyRoutes from './routes/companies.js';
import infrastructureRoutes from './routes/infrastructure.js';
import scannerRoutes from './routes/scanner.js';
import contactRoutes from './routes/contact.js';
import { auth, ownAvatarOnly } from './middleware/auth.js';

const app = express();
// Deze 3 lopen voor elke request, nog voor een route aan de beurt komt
app.use(express.json());              // body van requests als JSON inlezen
app.use(cookieParser());              // cookies inlezen in req.cookies
app.use(express.static('public'));    // docs.html en openapi.yaml serveren
// De profielfoto's uit de map uploads. auth staat ervoor: enkel wie ingelogd is, kan een foto opvragen.
// ownAvatarOnly laat daarna enkel je eigen foto door (zie middleware/auth.js).
app.use('/uploads', auth, ownAvatarOnly, express.static('uploads'));

// De routes, per onderwerp in een eigen bestand.
// Elke route schrijft haar volledige pad (bv. /clients/:id), daarom staat hier geen prefix.
// Wie een route mag oproepen, staat bij de route zelf: auth, adminOnly of allowRoles.
app.use(authRoutes);
app.use(clientRoutes);
app.use(badgeownerRoutes);
app.use(lookupRoutes);
app.use(companyRoutes);
app.use(infrastructureRoutes);
app.use(scannerRoutes);
app.use(contactRoutes);

// Onbekende route: ook dan antwoorden we met JSON (404).
// Dit staat na alle routes: enkel een request die bij geen enkele route past, komt hier terecht.
app.use((req, res) => {
  res.status(404).json({ error: 'Deze route bestaat niet' });
});

// Foutafhandeling: fouten in async routes komen in Express 5 vanzelf hier terecht.
// Daarom staat er in de routes geen try/catch, behalve voor ER_DUP_ENTRY (een dubbele waarde, 409).
// Express herkent deze middleware aan haar 4 parameters (err, req, res, next). Ze staat helemaal onderaan.
app.use((err, req, res, next) => {
  // De client stuurde geen geldige JSON (bv. een vergeten aanhalingsteken): dat is een 400, geen 500
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'De body is geen geldige JSON' });
  }
  // multer weigerde het bestand, bv. omdat het groter is dan 2 MB: ook dat is een fout van de client
  if (err.name === 'MulterError') {
    return res.status(400).json({ error: 'Kies een foto van hoogstens 2 MB' });
  }
  // Andere fouten van de client krijgen van Express zelf een status tussen 400 en 499 mee in err.status:
  // een te grote body (413), een charset die we niet kennen (415) of een kapotte code in de URL zoals %zz (400).
  // Die status sturen we door, met een Nederlandse melding. Ook dat is geen fout van de server.
  if (err.status >= 400 && err.status <= 499) {
    let message = 'De request is niet geldig';
    if (err.status === 413) {
      message = 'De body is te groot';
    }
    if (err.status === 415) {
      message = 'Dit charset wordt niet ondersteund';
    }
    return res.status(err.status).json({ error: message });
  }
  // Al de rest is een fout van de server zelf (bv. de database is niet bereikbaar): 500.
  // De echte fout tonen we enkel in de terminal. De client krijgt geen details te zien.
  console.error(err);
  res.status(500).json({ error: 'Er liep iets mis op de server' });
});

// De poort komt uit .env. Staat ze daar niet, dan nemen we 3000.
const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`API draait op http://localhost:${port}`);
});
