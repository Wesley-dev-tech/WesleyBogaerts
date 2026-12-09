// Routes voor de companies (de bedrijven die serverruimtes huren): lijst, aanmaken en verwijderen.
import express from 'express';
import db from '../db.js';
import { auth, adminOnly, allowRoles } from '../middleware/auth.js';
import { checkName, isId } from '../rules.js';

const router = express.Router();

// Companies opzoeken mogen de superadmin en de NOC admin: auth en adminOnly.
// Companies aanmaken en verwijderen mag enkel de superadmin: auth en allowRoles('superadmin').
// Een company met gebruikers (clients of badgeowners) of met serverruimtes kan je niet verwijderen:
// de route kijkt dat eerst na met een SELECT en stuurt dan 409.
// De foreign keys in de database houden het ook tegen, als extra vangnet.

// Alle companies (om een client of badgeowner aan een company te koppelen).
// De noc mag ze daarom ook lezen: hij kiest een company in het formulier van een client of badgeowner.
router.get('/companies', auth, adminOnly, async (req, res) => {
  const [rows] = await db.query('SELECT id, name FROM companies ORDER BY name');
  res.json(rows);
});

// Nieuwe company (nog zonder gebruikers en zonder serverruimtes).
// 400 zonder geldige naam, 409 als de naam al bestaat, 201 met het id en de naam.
router.post('/companies', auth, allowRoles('superadmin'), async (req, res) => {
  const { name } = req.body ?? {};

  const error = checkName(name);
  if (error) {
    return res.status(400).json({ error: error });
  }

  // De database houdt een dubbele naam tegen (UNIQUE)
  let result;
  try {
    [result] = await db.query('INSERT INTO companies (name) VALUES (?)', [name.trim()]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Er bestaat al een company met deze naam' });
    }
    throw error;
  }

  const [rows] = await db.query('SELECT id, name FROM companies WHERE id = ?', [result.insertId]);
  res.status(201).json(rows[0]);
});

// Company verwijderen, enkel als ze geen gebruikers en geen serverruimtes meer heeft.
// Eerst een SELECT voor de 404, dan 2 SELECTs voor de 409.
// 409 = de vraag zelf is geldig, maar ze botst met data die er nog aan hangt.
router.delete('/companies/:id', auth, allowRoles('superadmin'), async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Company niet gevonden' });
  }

  const [companies] = await db.query('SELECT id FROM companies WHERE id = ?', [req.params.id]);
  if (companies.length === 0) {
    return res.status(404).json({ error: 'Company niet gevonden' });
  }

  // Heeft de company nog gebruikers (clients of badgeowners) of serverruimtes, dan mag ze niet weg.
  // De melding zegt wat er nog aan hangt.
  const [users] = await db.query('SELECT id FROM users WHERE company_id = ?', [companies[0].id]);
  const [rooms] = await db.query('SELECT id FROM server_rooms WHERE company_id = ?', [companies[0].id]);
  if (users.length > 0 && rooms.length > 0) {
    return res.status(409).json({ error: 'Deze company heeft nog gebruikers en serverruimtes. Verwijder eerst de clients, de badgeowners en de serverruimtes van deze company.' });
  }
  if (users.length > 0) {
    return res.status(409).json({ error: 'Deze company heeft nog gebruikers. Verwijder eerst de clients en de badgeowners van deze company.' });
  }
  if (rooms.length > 0) {
    return res.status(409).json({ error: 'Deze company heeft nog serverruimtes. Verwijder eerst de serverruimtes van deze company.' });
  }

  await db.query('DELETE FROM companies WHERE id = ?', [companies[0].id]);
  res.status(204).end();
});

export default router;
