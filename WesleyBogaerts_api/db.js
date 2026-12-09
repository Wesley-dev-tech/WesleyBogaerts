// De verbinding met de MySQL-database. Dit is de enige plek waar die verbinding gemaakt wordt:
// elk bestand dat een query doet, importeert db en schrijft const [rows] = await db.query(sql, [waarden]).
// mysql2/promise is de versie van mysql2 die met await werkt.
// Host, gebruiker en wachtwoord komen uit .env en staan dus nooit in de code of in git.
import mysql from 'mysql2/promise';

// Een pool houdt een paar verbindingen open en hergebruikt ze:
// zo moet niet elke request opnieuw verbinden met de database.
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,   // DATE en TIMESTAMP komen terug als tekst (bv. '2026-12-09'), zonder omrekening van tijdzone
});

export default db;
