// Routes voor de badgeowners: de persoon, zijn badge en de serverruimtes die de badge opent.
// Wie mag wat:
// - bekijken: superadmin, noc, security en client (een client enkel de badgeowners van zijn eigen company)
// - aanmaken: superadmin, noc en client (security mag enkel kijken)
// - aanpassen, blokkeren, verwijderen, toegang geven en intrekken: enkel superadmin en noc (adminOnly)
// Een badgeowner zelf mag hier niets: hij ziet zijn eigen badge via GET /me.
import express from 'express';
import bcrypt from 'bcrypt';
import { Resend } from 'resend';
import db from '../db.js';
import { auth, adminOnly, allowRoles } from '../middleware/auth.js';
import { checkEmail, checkPassword, checkPersonalData, checkCompanyId, checkBadge, badgeStatus, isId } from '../rules.js';
import { deleteAvatarFile } from '../avatars.js';

const router = express.Router();

// Resend verstuurt de e-mail naar de NOC (zie POST /badgeowners).
// De key staat enkel in .env (RESEND_API_KEY) en dus nooit in de Angular-app
const resend = new Resend(process.env.RESEND_API_KEY);

// De kolommen van een badgeowner met zijn badge en company.
// Ze staan hier 1 keer en worden gebruikt in de lijst en in findBadgeowner.
// AS geeft elke kolom de naam die de Angular-app verwacht (first_name wordt firstName).
const badgeownerColumns = `
  u.id, u.email, u.first_name AS firstName, u.last_name AS lastName, u.phone,
  u.company_id AS companyId, c.name AS companyName,
  b.id AS badgeId, b.badge_number AS badgeNumber, b.type,
  b.valid_from AS validFrom, b.valid_until AS validUntil, b.blocked`;

// Een client ziet enkel de badgeowners van zijn eigen company.
// De company is die van de ingelogde gebruiker (req.user, door auth uit de database gehaald), nooit uit de request.
// Het extra stukje SQL is vaste tekst; de waarde gaat altijd via een ? mee (geen SQL-injectie).
function reachFilter(user) {
  if (user.role === 'client') {
    return { sql: ' AND u.company_id = ?', params: [user.companyId] };
  }
  return { sql: '', params: [] };
}

// Zet de berekende status bij een badgeowner (badgeStatus uit rules.js).
// De status staat niet in de database, daarom voegen we ze toe aan elke rij.
function withStatus(badgeowner) {
  return { ...badgeowner, status: badgeStatus(badgeowner) };
}

// Een duidelijke melding bij ER_DUP_ENTRY, afhankelijk van welke unieke sleutel botst.
// MySQL eindigt de melding met de naam van de sleutel, bv. "for key 'badges.badge_number'".
// Is het geen van die 2, dan botst de primaire sleutel van badge_access (2 keer dezelfde serverruimte).
function duplicateMessage(error) {
  if (error.sqlMessage.endsWith("badge_number'")) {
    return 'Dit badgenummer is al in gebruik';
  }
  if (error.sqlMessage.endsWith("email'")) {
    return 'Dit e-mailadres is al in gebruik';
  }
  return 'Deze badge heeft al toegang tot deze serverruimte';
}

// Haalt 1 badgeowner op (binnen het bereik van de gebruiker), of null.
// u.role = 'badgeowner': het id van een client of een beheerder vindt hier niets.
// Door reachFilter vindt een client ook geen badgeowner van een andere company.
async function findBadgeowner(id, user) {
  const filter = reachFilter(user);
  const [rows] = await db.query(
    `SELECT ${badgeownerColumns}
     FROM users u
     JOIN badges b ON b.user_id = u.id
     JOIN companies c ON c.id = u.company_id
     WHERE u.id = ? AND u.role = 'badgeowner'` + filter.sql,
    [id, ...filter.params]
  );
  if (rows.length === 0) {
    return null;
  }
  return withStatus(rows[0]);
}

// De serverruimtes die een badge opent, met zaal en datacenter
async function findRooms(badgeId) {
  const [rows] = await db.query(
    `SELECT r.id, r.name, h.name AS hallName, d.name AS datacenterName
     FROM badge_access a
     JOIN server_rooms r ON r.id = a.server_room_id
     JOIN halls h ON h.id = r.hall_id
     JOIN datacenters d ON d.id = h.datacenter_id
     WHERE a.badge_id = ?
     ORDER BY d.name, h.name, r.name`,
    [badgeId]
  );
  return rows;
}

// Is elke serverruimte in de lijst een ruimte van deze company?
// Niet elke badgeowner heeft toegang tot alle ruimtes van zijn werkgever, maar nooit tot die van een ander.
// IN (?) met een lijst: mysql2 maakt er zelf IN (1, 2, 3) van.
// We tellen de gevonden rijen: zijn het er evenveel als er verschillende id's in de lijst staan,
// dan zijn ze allemaal van deze company. Een ruimte die niet bestaat, valt zo ook af.
async function roomsBelongToCompany(roomIds, companyId) {
  if (roomIds.length === 0) {
    return true;
  }
  const [rows] = await db.query(
    'SELECT id FROM server_rooms WHERE id IN (?) AND company_id = ?',
    [roomIds, companyId]
  );
  return rows.length === new Set(roomIds).size;
}

// Alle badgeowners met hun badge en status.
// Mag: superadmin, noc, security en client. Een client krijgt door reachFilter enkel zijn eigen company.
// Een badgeowner is wel ingelogd maar heeft hier geen toegang: 403.
router.get('/badgeowners', auth, allowRoles('superadmin', 'noc', 'security', 'client'), async (req, res) => {
  const filter = reachFilter(req.user);
  const [rows] = await db.query(
    `SELECT ${badgeownerColumns}
     FROM users u
     JOIN badges b ON b.user_id = u.id
     JOIN companies c ON c.id = u.company_id
     WHERE u.role = 'badgeowner'` + filter.sql + `
     ORDER BY u.last_name, u.first_name`,
    filter.params
  );
  res.json(rows.map(withStatus));
});

// 1 badgeowner met zijn badge, status en serverruimtes. Zelfde rollen als de lijst.
// Een client die een badgeowner van een andere company opvraagt, krijgt 404 en geen 403:
// zo verraden we niet dat hij bestaat.
router.get('/badgeowners/:id', auth, allowRoles('superadmin', 'noc', 'security', 'client'), async (req, res) => {
  // Een id dat geen geldig getal is, bestaat niet (MySQL zou '6abc' anders als 6 lezen)
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  const badgeowner = await findBadgeowner(req.params.id, req.user);
  if (!badgeowner) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }
  const rooms = await findRooms(badgeowner.badgeId);
  res.json({ ...badgeowner, rooms: rooms });
});

// Nieuwe badgeowner met een langdurige of tijdelijke badge.
// Mag: superadmin, noc en client. Security mag enkel kijken (403).
// Volgorde: eerst alle invoer nakijken (400), dan pas bewaren.
// 409 als het e-mailadres of het badgenummer al bestaat. 201 met de nieuwe badgeowner.
router.post('/badgeowners', auth, allowRoles('superadmin', 'noc', 'client'), async (req, res) => {
  const {
    email, password, firstName, lastName, phone, companyId: bodyCompanyId,
    badgeNumber: bodyBadgeNumber, type, validFrom, validUntil, serverRoomIds = [],
  } = req.body ?? {};

  // Het badgenummer is tekst (letters en cijfers). Stuurt een oudere versie van de app nog een getal,
  // dan maken we er hier tekst van, nog voor de controle. Zo werken beide.
  const badgeNumber = typeof bodyBadgeNumber === 'number' ? String(bodyBadgeNumber) : bodyBadgeNumber;

  // Een client maakt altijd badgeowners aan voor zijn eigen company (die van req.user, niet uit de body)
  const companyId = req.user.role === 'client' ? req.user.companyId : bodyCompanyId;

  // De regels uit rules.js, 1 voor 1: ?? gaat naar de volgende zolang het antwoord null is.
  // De eerste melding die we krijgen, sturen we terug.
  const error = checkEmail(email) ?? checkPassword(password) ??
    checkPersonalData(firstName, lastName, phone) ?? checkCompanyId(companyId) ??
    checkBadge(badgeNumber, type, validFrom, validUntil);
  if (error) {
    return res.status(400).json({ error: error });
  }
  if (!Array.isArray(serverRoomIds) || !serverRoomIds.every(id => Number.isInteger(id))) {
    return res.status(400).json({ error: 'serverRoomIds moet een lijst met id\'s zijn' });
  }
  // Eerst een SELECT: bestaat de company niet, dan geven we zelf een duidelijke melding.
  // 400 en geen 404, want de company staat in de body: het is foute invoer.
  const [companies] = await db.query('SELECT id FROM companies WHERE id = ?', [companyId]);
  if (companies.length === 0) {
    return res.status(400).json({ error: 'Deze company bestaat niet' });
  }
  if (!(await roomsBelongToCompany(serverRoomIds, companyId))) {
    return res.status(400).json({ error: 'Kies enkel serverruimtes van de eigen company' });
  }

  // Bewaar nooit het wachtwoord zelf, enkel de hash (bcrypt, 10 rondes)
  const passwordHash = await bcrypt.hash(password, 10);

  // Gebruiker, badge en toegang in 1 transactie: botst er iets, dan wordt niets bewaard.
  // Een transactie loopt over 1 vaste verbinding, daarom getConnection() in plaats van db.query().
  // De try/catch is er enkel voor ER_DUP_ENTRY (409). Elke andere fout gooien we opnieuw (throw):
  // die komt in de foutafhandeling van server.js terecht (500).
  // rollback() draait alles terug, release() geeft de verbinding terug aan de pool.
  const connection = await db.getConnection();
  let userId;
  try {
    await connection.beginTransaction();
    const [userResult] = await connection.query(
      `INSERT INTO users (email, password_hash, role, first_name, last_name, phone, company_id)
       VALUES (?, ?, 'badgeowner', ?, ?, ?, ?)`,
      [email.trim(), passwordHash, firstName.trim(), lastName.trim(), phone.trim(), companyId]
    );
    const [badgeResult] = await connection.query(
      'INSERT INTO badges (user_id, badge_number, type, valid_from, valid_until) VALUES (?, ?, ?, ?, ?)',
      [userResult.insertId, badgeNumber, type, validFrom, type === 'temporary' ? validUntil : null]
    );
    for (const roomId of serverRoomIds) {
      await connection.query(
        'INSERT INTO badge_access (badge_id, server_room_id) VALUES (?, ?)',
        [badgeResult.insertId, roomId]
      );
    }
    await connection.commit();
    userId = userResult.insertId;
  } catch (error) {
    await connection.rollback();
    connection.release();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: duplicateMessage(error) });
    }
    throw error;
  }
  connection.release();

  // Opnieuw ophalen, zodat het antwoord dezelfde vorm heeft als bij GET /badgeowners/:id
  const badgeowner = await findBadgeowner(userId, req.user);
  const rooms = await findRooms(badgeowner.badgeId);

  // Maakt een client een badgeowner aan, dan krijgt de NOC (MAIL_TO) een melding.
  // Lukt de mail niet, dan loggen we enkel de fout: de badgeowner is toch aangemaakt.
  if (req.user.role === 'client') {
    const { error } = await resend.emails.send({
      from: process.env.MAIL_FROM,
      to: process.env.MAIL_TO,        // altijd het vaste adres van de NOC, nooit een adres uit de request
      replyTo: req.user.email,        // klik je op Beantwoorden, dan mail je de client
      subject: 'Nieuwe badge voor ' + badgeowner.firstName + ' ' + badgeowner.lastName,
      text: 'Company: ' + badgeowner.companyName +
        '\nNaam: ' + badgeowner.firstName + ' ' + badgeowner.lastName +
        '\nBadgenummer: ' + badgeowner.badgeNumber +
        '\nSoort badge: ' + (badgeowner.type === 'temporary' ? 'tijdelijk' : 'langdurig') +
        '\nGeldig van: ' + badgeowner.validFrom +
        '\nGeldig tot: ' + (badgeowner.validUntil ?? 'geen einddatum') +
        '\n\nAangemaakt door: ' + req.user.email,
    });

    if (error) {
      console.error('Melding nieuwe badge niet verstuurd:', error.message);
    }
  }

  res.status(201).json({ ...badgeowner, rooms: rooms });
});

// Badgeowner en badge aanpassen, ook blokkeren (enkel NOC en superadmin).
// Het wachtwoord, de company en de serverruimtes wijzig je hier niet.
// Volgorde: id nakijken (404), invoer nakijken (400), met een SELECT kijken of hij bestaat (404),
// dan bewaren (409 bij een e-mailadres of badgenummer dat al bestaat).
router.put('/badgeowners/:id', auth, adminOnly, async (req, res) => {
  // Een id dat geen geldig getal is, bestaat niet
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  const { email, firstName, lastName, phone, badgeNumber: bodyBadgeNumber, type, validFrom, validUntil, blocked } = req.body ?? {};

  // Een badgenummer dat nog als getal binnenkomt, wordt tekst (zelfde regel als bij het aanmaken)
  const badgeNumber = typeof bodyBadgeNumber === 'number' ? String(bodyBadgeNumber) : bodyBadgeNumber;

  const error = checkEmail(email) ?? checkPersonalData(firstName, lastName, phone) ??
    checkBadge(badgeNumber, type, validFrom, validUntil);
  if (error) {
    return res.status(400).json({ error: error });
  }
  if (typeof blocked !== 'boolean') {
    return res.status(400).json({ error: 'blocked moet true of false zijn' });
  }

  const existing = await findBadgeowner(req.params.id, req.user);
  if (!existing) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  // Gebruiker en badge in 1 transactie: lukt de tweede UPDATE niet, dan wordt de eerste teruggedraaid.
  // blocked komt als true of false binnen en wordt als 1 of 0 bewaard.
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    await connection.query(
      'UPDATE users SET email = ?, first_name = ?, last_name = ?, phone = ? WHERE id = ?',
      [email.trim(), firstName.trim(), lastName.trim(), phone.trim(), existing.id]
    );
    await connection.query(
      'UPDATE badges SET badge_number = ?, type = ?, valid_from = ?, valid_until = ?, blocked = ? WHERE id = ?',
      [badgeNumber, type, validFrom, type === 'temporary' ? validUntil : null, blocked ? 1 : 0, existing.badgeId]
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    connection.release();
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: duplicateMessage(error) });
    }
    throw error;
  }
  connection.release();

  const badgeowner = await findBadgeowner(existing.id, req.user);
  const rooms = await findRooms(badgeowner.badgeId);
  res.json({ ...badgeowner, rooms: rooms });
});

// Badgeowner verwijderen: zijn badge en toegang verdwijnen mee (ON DELETE CASCADE).
// Enkel superadmin en noc. AND role = 'badgeowner': via deze route verwijder je nooit een client of beheerder.
// Eerst een SELECT: die geeft de 404 en de naam van zijn profielfoto. Na de DELETE wissen we die foto van de schijf,
// anders blijft het bestand voor altijd in de map uploads staan.
router.delete('/badgeowners/:id', auth, adminOnly, async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  const [rows] = await db.query("SELECT avatar FROM users WHERE id = ? AND role = 'badgeowner'", [req.params.id]);
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  await db.query("DELETE FROM users WHERE id = ? AND role = 'badgeowner'", [req.params.id]);
  deleteAvatarFile(rows[0].avatar);
  res.status(204).end();
});

// Toegang geven tot een serverruimte van de eigen company (enkel superadmin en noc).
// 400 als de ruimte niet van de company van de badgeowner is of niet bestaat,
// 409 als de ruimte al op de badge staat. 201 met de volledige lijst van ruimtes op de badge.
router.post('/badgeowners/:id/rooms', auth, adminOnly, async (req, res) => {
  // Een id dat geen geldig getal is, bestaat niet
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  const { serverRoomId } = req.body ?? {};
  if (!Number.isInteger(serverRoomId)) {
    return res.status(400).json({ error: 'Kies een serverruimte' });
  }

  const badgeowner = await findBadgeowner(req.params.id, req.user);
  if (!badgeowner) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }
  if (!(await roomsBelongToCompany([serverRoomId], badgeowner.companyId))) {
    return res.status(400).json({ error: 'Kies enkel serverruimtes van de eigen company' });
  }

  // De primaire sleutel (badge_id, server_room_id) houdt dubbele toegang tegen
  try {
    await db.query(
      'INSERT INTO badge_access (badge_id, server_room_id) VALUES (?, ?)',
      [badgeowner.badgeId, serverRoomId]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Deze badge heeft al toegang tot deze serverruimte' });
    }
    throw error;
  }

  const rooms = await findRooms(badgeowner.badgeId);
  res.status(201).json(rooms);
});

// Toegang tot een serverruimte intrekken (enkel superadmin en noc).
// 404 als de badgeowner niet bestaat of als de ruimte niet op zijn badge staat. 204 = gelukt, zonder inhoud.
router.delete('/badgeowners/:id/rooms/:roomId', auth, adminOnly, async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  if (!isId(req.params.roomId)) {
    return res.status(404).json({ error: 'Deze badge heeft geen toegang tot deze serverruimte' });
  }

  const badgeowner = await findBadgeowner(req.params.id, req.user);
  if (!badgeowner) {
    return res.status(404).json({ error: 'Badgeowner niet gevonden' });
  }

  const [result] = await db.query(
    'DELETE FROM badge_access WHERE badge_id = ? AND server_room_id = ?',
    [badgeowner.badgeId, req.params.roomId]
  );
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Deze badge heeft geen toegang tot deze serverruimte' });
  }
  res.status(204).end();
});

export default router;
