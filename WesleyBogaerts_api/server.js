import express from 'express';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/auth.js';

const app = express();
app.use(express.json());              // body van requests als JSON inlezen
app.use(cookieParser());              // cookies inlezen in req.cookies
app.use(express.static('public'));    // docs.html en openapi.yaml serveren

// De routes, per onderwerp in een eigen bestand
app.use(authRoutes);

// Onbekende route: ook dan antwoorden we met JSON
app.use((req, res) => {
  res.status(404).json({ error: 'Deze route bestaat niet' });
});

// Foutafhandeling: fouten in async routes komen in Express 5 vanzelf hier terecht
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Er liep iets mis op de server' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`API draait op http://localhost:${port}`);
});
