import express from 'express';
import db from '../db.js';
import { auth, allowRoles } from '../middleware/auth.js';
import { checkDatacenter, checkName, checkCompanyId } from '../rules.js';

const router = express.Router();

// Datacenters, zalen en serverruimtes beheren mag enkel de superadmin: auth en allowRoles('superadmin') op elke route.
// Een datacenter met zalen, een zaal met serverruimtes of een serverruimte waar nog badges toegang toe hebben,
// kan je niet verwijderen: de foreign keys in de database houden dat tegen (ER_ROW_IS_REFERENCED_2) en wij sturen 409.

// Is het id uit de URL een positief geheel getal? Zo niet, dan bestaat het zeker niet (404).
// Zonder deze controle geeft MySQL (strict mode) een fout bij DELETE ... WHERE id = 'abc'.
function isId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0;
}

// Haalt 1 serverruimte op met de naam van haar company, of null
async function findServerRoom(id) {
  const [rows] = await db.query(
    `SELECT r.id, r.hall_id AS hallId, r.name, r.company_id AS companyId, c.name AS companyName
     FROM server_rooms r
     JOIN companies c ON c.id = r.company_id
     WHERE r.id = ?`,
    [id]
  );
  if (rows.length === 0) {
    return null;
  }
  return rows[0];
}

// Alle datacenters, met hun zalen en per zaal de serverruimtes met de company die ze huurt
router.get('/datacenters', auth, allowRoles('superadmin'), async (req, res) => {
  const [datacenters] = await db.query('SELECT id, name, city FROM datacenters ORDER BY name');
  const [halls] = await db.query('SELECT id, datacenter_id AS datacenterId, name FROM halls ORDER BY name');
  const [rooms] = await db.query(
    `SELECT r.id, r.hall_id AS hallId, r.name, r.company_id AS companyId, c.name AS companyName
     FROM server_rooms r
     JOIN companies c ON c.id = r.company_id
     ORDER BY r.name`
  );

  // Elke zaal bij haar datacenter zetten en elke serverruimte bij haar zaal
  const result = datacenters.map(datacenter => ({
    ...datacenter,
    halls: halls
      .filter(hall => hall.datacenterId === datacenter.id)
      .map(hall => ({ ...hall, rooms: rooms.filter(room => room.hallId === hall.id) })),
  }));
  res.json(result);
});

// Nieuw datacenter (nog zonder zalen)
router.post('/datacenters', auth, allowRoles('superadmin'), async (req, res) => {
  const { name, city } = req.body ?? {};

  const error = checkDatacenter(name, city);
  if (error) {
    return res.status(400).json({ error: error });
  }

  // De database houdt een dubbele naam tegen (UNIQUE)
  let result;
  try {
    [result] = await db.query('INSERT INTO datacenters (name, city) VALUES (?, ?)', [name.trim(), city.trim()]);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Er bestaat al een datacenter met deze naam' });
    }
    throw error;
  }

  const [rows] = await db.query('SELECT id, name, city FROM datacenters WHERE id = ?', [result.insertId]);
  res.status(201).json({ ...rows[0], halls: [] });
});

// Datacenter verwijderen, enkel als het geen zalen meer heeft
router.delete('/datacenters/:id', auth, allowRoles('superadmin'), async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Datacenter niet gevonden' });
  }

  let result;
  try {
    [result] = await db.query('DELETE FROM datacenters WHERE id = ?', [req.params.id]);
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Dit datacenter heeft nog zalen. Verwijder eerst de zalen.' });
    }
    throw error;
  }
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Datacenter niet gevonden' });
  }
  res.status(204).end();
});

// Nieuwe zaal in een datacenter (nog zonder serverruimtes)
router.post('/datacenters/:id/halls', auth, allowRoles('superadmin'), async (req, res) => {
  // Een id dat geen geldig getal is, bestaat niet
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Datacenter niet gevonden' });
  }

  const { name } = req.body ?? {};

  const error = checkName(name);
  if (error) {
    return res.status(400).json({ error: error });
  }

  const [datacenters] = await db.query('SELECT id FROM datacenters WHERE id = ?', [req.params.id]);
  if (datacenters.length === 0) {
    return res.status(404).json({ error: 'Datacenter niet gevonden' });
  }

  // UNIQUE (datacenter_id, name): in 1 datacenter heeft elke zaal een andere naam
  let result;
  try {
    [result] = await db.query(
      'INSERT INTO halls (datacenter_id, name) VALUES (?, ?)',
      [datacenters[0].id, name.trim()]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Dit datacenter heeft al een zaal met deze naam' });
    }
    throw error;
  }

  const [rows] = await db.query(
    'SELECT id, datacenter_id AS datacenterId, name FROM halls WHERE id = ?',
    [result.insertId]
  );
  res.status(201).json({ ...rows[0], rooms: [] });
});

// Zaal verwijderen, enkel als ze geen serverruimtes meer heeft
router.delete('/halls/:id', auth, allowRoles('superadmin'), async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Zaal niet gevonden' });
  }

  let result;
  try {
    [result] = await db.query('DELETE FROM halls WHERE id = ?', [req.params.id]);
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Deze zaal heeft nog serverruimtes. Verwijder eerst de serverruimtes.' });
    }
    throw error;
  }
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Zaal niet gevonden' });
  }
  res.status(204).end();
});

// Nieuwe serverruimte in een zaal, voor 1 company
router.post('/halls/:id/server-rooms', auth, allowRoles('superadmin'), async (req, res) => {
  // Een id dat geen geldig getal is, bestaat niet
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Zaal niet gevonden' });
  }

  const { name, companyId } = req.body ?? {};

  const error = checkName(name) ?? checkCompanyId(companyId);
  if (error) {
    return res.status(400).json({ error: error });
  }

  const [halls] = await db.query('SELECT id FROM halls WHERE id = ?', [req.params.id]);
  if (halls.length === 0) {
    return res.status(404).json({ error: 'Zaal niet gevonden' });
  }
  const [companies] = await db.query('SELECT id FROM companies WHERE id = ?', [companyId]);
  if (companies.length === 0) {
    return res.status(400).json({ error: 'Deze company bestaat niet' });
  }

  // UNIQUE (hall_id, name): in 1 zaal heeft elke serverruimte een andere naam
  let result;
  try {
    [result] = await db.query(
      'INSERT INTO server_rooms (hall_id, company_id, name) VALUES (?, ?, ?)',
      [halls[0].id, companyId, name.trim()]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Deze zaal heeft al een serverruimte met deze naam' });
    }
    throw error;
  }

  const room = await findServerRoom(result.insertId);
  res.status(201).json(room);
});

// Serverruimte verwijderen, enkel als geen enkele badge er nog toegang toe heeft.
// Zo verliest niemand ongemerkt zijn toegang: trek eerst de toegang in via DELETE /badgeowners/:id/rooms/:roomId.
router.delete('/server-rooms/:id', auth, allowRoles('superadmin'), async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Serverruimte niet gevonden' });
  }

  let result;
  try {
    [result] = await db.query('DELETE FROM server_rooms WHERE id = ?', [req.params.id]);
  } catch (error) {
    if (error.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({ error: 'Er hebben nog badges toegang tot deze serverruimte. Trek eerst die toegang in.' });
    }
    throw error;
  }
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Serverruimte niet gevonden' });
  }
  res.status(204).end();
});

export default router;
