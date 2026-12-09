// Routes voor de infrastructuur: datacenters, de zalen in een datacenter en de serverruimtes in een zaal.
// De lijst van serverruimtes voor noc en client (GET /server-rooms) staat in routes/lookups.js.
import express from 'express';
import db from '../db.js';
import { auth, allowRoles } from '../middleware/auth.js';
import { checkDatacenter, checkName, checkCompanyId, isId } from '../rules.js';

const router = express.Router();

// Datacenters, zalen en serverruimtes beheren mag enkel de superadmin: auth en allowRoles('superadmin') op elke route.
// Verwijderen neemt alles eronder mee: een datacenter met zijn zalen, een zaal met haar serverruimtes
// en een serverruimte met de toegang die badges ertoe hebben. Dat doet de database zelf
// (ON DELETE CASCADE in database.sql), de route doet enkel 1 DELETE.
// De badges en de badgeowners zelf blijven altijd bestaan.

// Haalt 1 serverruimte op met de naam van haar company, of null.
// Gebruikt na het aanmaken, om de nieuwe ruimte terug te sturen.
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

// Alle datacenters, met hun zalen en per zaal de serverruimtes met de company die ze huurt.
// 3 eenvoudige query's in plaats van 1 grote JOIN: de boom bouwen we daarna in JavaScript.
// Zo staat een datacenter zonder zalen of een zaal zonder ruimtes er ook in, met een lege lijst.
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

// Nieuw datacenter (nog zonder zalen).
// 400 zonder geldige naam of stad, 409 als de naam al bestaat, 201 met het datacenter en een lege lijst halls.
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

// Datacenter verwijderen, met alles eronder: de database verwijdert de zalen, de serverruimtes
// en de toegangen mee (CASCADE). Eerst een SELECT voor de 404, dan de DELETE. 204 = gelukt, zonder inhoud.
router.delete('/datacenters/:id', auth, allowRoles('superadmin'), async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Datacenter niet gevonden' });
  }

  const [datacenters] = await db.query('SELECT id FROM datacenters WHERE id = ?', [req.params.id]);
  if (datacenters.length === 0) {
    return res.status(404).json({ error: 'Datacenter niet gevonden' });
  }

  await db.query('DELETE FROM datacenters WHERE id = ?', [datacenters[0].id]);
  res.status(204).end();
});

// Nieuwe zaal in een datacenter (nog zonder serverruimtes).
// Het datacenter staat in de URL: bestaat het niet, dan 404 (eerst een SELECT).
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

// Zaal verwijderen, met alles eronder: de database verwijdert haar serverruimtes en de toegangen mee (CASCADE).
// Eerst een SELECT voor de 404, dan de DELETE. 204 = gelukt, zonder inhoud.
router.delete('/halls/:id', auth, allowRoles('superadmin'), async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Zaal niet gevonden' });
  }

  const [halls] = await db.query('SELECT id FROM halls WHERE id = ?', [req.params.id]);
  if (halls.length === 0) {
    return res.status(404).json({ error: 'Zaal niet gevonden' });
  }

  await db.query('DELETE FROM halls WHERE id = ?', [halls[0].id]);
  res.status(204).end();
});

// Nieuwe serverruimte in een zaal, voor 1 company.
// De zaal staat in de URL: bestaat ze niet, dan 404.
// De company staat in de body: bestaat ze niet, dan 400 (foute invoer).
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

// Serverruimte verwijderen. De toegang die badges tot deze ruimte hebben, verdwijnt mee (CASCADE).
// De badges en de badgeowners zelf blijven bestaan. Eerst een SELECT voor de 404, dan de DELETE (204).
router.delete('/server-rooms/:id', auth, allowRoles('superadmin'), async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Serverruimte niet gevonden' });
  }

  const [rooms] = await db.query('SELECT id FROM server_rooms WHERE id = ?', [req.params.id]);
  if (rooms.length === 0) {
    return res.status(404).json({ error: 'Serverruimte niet gevonden' });
  }

  await db.query('DELETE FROM server_rooms WHERE id = ?', [rooms[0].id]);
  res.status(204).end();
});

export default router;
