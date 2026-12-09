import express from 'express';

const app = express();
app.use(express.json());              // body van requests als JSON inlezen
app.use(express.static('public'));    // docs.html en openapi.yaml serveren

// Foutafhandeling: fouten in async routes komen in Express 5 vanzelf hier terecht
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Er liep iets mis op de server' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`API draait op http://localhost:${port}`);
});
