import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.js';
import clientRoutes from './routes/clients.js';
import badgeownerRoutes from './routes/badgeowners.js';
import lookupRoutes from './routes/lookups.js';
import companyRoutes from './routes/companies.js';
import infrastructureRoutes from './routes/infrastructure.js';
import scannerRoutes from './routes/scanner.js';

const app = express();
app.use(express.json());              // body van requests als JSON inlezen
app.use(cookieParser());              // cookies inlezen in req.cookies
app.use(express.static('public'));    // docs.html en openapi.yaml serveren

// De routes, per onderwerp in een eigen bestand
app.use(authRoutes);
app.use(clientRoutes);
app.use(badgeownerRoutes);
app.use(lookupRoutes);
app.use(companyRoutes);
app.use(infrastructureRoutes);
app.use(scannerRoutes);

// Onbekende route: ook dan antwoorden we met JSON
app.use((req, res) => {
  res.status(404).json({ error: 'Deze route bestaat niet' });
});

// Foutafhandeling: fouten in async routes komen in Express 5 vanzelf hier terecht
app.use((err, req, res, next) => {
  // De client stuurde geen geldige JSON (bv. een vergeten aanhalingsteken): dat is een 400, geen 500
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'De body is geen geldige JSON' });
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
  console.error(err);
  res.status(500).json({ error: 'Er liep iets mis op de server' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`API draait op http://localhost:${port}`);
});
