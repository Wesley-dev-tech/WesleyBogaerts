import mysql from 'mysql2/promise';

// Databaseverbinding (een pool hergebruikt verbindingen)
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,   // DATE en TIMESTAMP komen terug als tekst (bv. '2026-12-09'), zonder omrekening van tijdzone
});

export default db;
