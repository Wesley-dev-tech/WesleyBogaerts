// Routes voor inloggen, uitloggen en het eigen profiel:
// POST /login, POST /login-cookie, POST /logout, GET /me, PUT /me en PUT /me/password.
// Inloggen en uitloggen zijn publiek. De routes onder /me vragen een login (auth) en zijn er voor elke rol.
// Het token nakijken gebeurt in middleware/auth.js, hier wordt het enkel gemaakt.
import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { auth } from '../middleware/auth.js';
import { checkPassword, checkPersonalData, badgeStatus } from '../rules.js';

const router = express.Router();

// Controleert e-mail en wachtwoord.
// Geeft de gebruiker terug, of null als er iets niet klopt.
// Een onbekend e-mailadres en een fout wachtwoord geven allebei null: de login antwoordt dan
// met dezelfde 401, zodat niemand kan raden welke e-mailadressen bestaan.
// bcrypt.compare hasht het ingetikte wachtwoord en vergelijkt het met de hash uit de database.
async function checkLogin(email, password) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    return null;
  }

  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  if (rows.length === 0) {
    return null;
  }

  const user = rows[0];
  const passwordIsCorrect = await bcrypt.compare(password, user.password_hash);
  if (!passwordIsCorrect) {
    return null;
  }

  return user;
}

// Hoelang de cookie van de app geldig blijft: 30 dagen, in milliseconden. Elke keer dat de app GET /me vraagt
// (bij het openen van de app) krijgt de gebruiker een nieuwe cookie van 30 dagen. Zo blijft hij ingelogd
// tot hij zelf uitlogt; enkel wie de app 30 dagen niet opent, moet opnieuw inloggen.
const COOKIE_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

// Maakt een JWT voor een gebruiker. Er wordt niets in de database bewaard.
// De rol en de company zitten in het token, zodat elke route weet wat de gebruiker mag.
// expiresIn: '1h' voor een token in het JSON-antwoord (REST Client, Swagger UI), '30d' voor de cookie van de app.
// De handtekening met JWT_SECRET zorgt dat niemand de inhoud kan aanpassen.
async function createToken(user, expiresIn) {
  const payload = { id: user.id, email: user.email, role: user.role, companyId: user.company_id };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: expiresIn });
  return token;
}

// Zet het token van de app in een httpOnly cookie die 30 dagen geldig blijft
async function setLoginCookie(res, user) {
  const token = await createToken(user, '30d');
  res.cookie('token', token, {
    httpOnly: true,            // JavaScript in de browser kan de cookie niet lezen
    sameSite: 'strict',        // de cookie gaat enkel mee met requests van je eigen site
    maxAge: COOKIE_MAX_AGE,
  });
}

// Haalt de gegevens van 1 gebruiker op, zonder de hash van het wachtwoord.
// LEFT JOIN: superadmin, noc en security hebben geen company en moeten toch gevonden worden
// (companyName is dan null).
async function findUserById(id) {
  const [rows] = await db.query(
    `SELECT u.id, u.email, u.role, u.first_name AS firstName, u.last_name AS lastName,
            u.phone, u.company_id AS companyId, c.name AS companyName
     FROM users u
     LEFT JOIN companies c ON c.id = u.company_id
     WHERE u.id = ?`,
    [id]
  );
  if (rows.length === 0) {
    return null;
  }
  return rows[0];
}

// De gebruiker voor GET /me en PUT /me. Een badgeowner krijgt ook zijn eigen badge mee
// (nummer, soort, geldigheid en status) en de serverruimtes die hij mag openen.
// Hij ziet zo enkel zijn eigen badge: het id komt uit het token.
async function findMe(id) {
  const user = await findUserById(id);
  if (!user || user.role !== 'badgeowner') {
    return user;
  }

  // blocked hebben we nodig om de status te berekenen, maar sturen we zelf niet mee
  const [badges] = await db.query(
    `SELECT id, badge_number AS badgeNumber, type, valid_from AS validFrom, valid_until AS validUntil, blocked
     FROM badges WHERE user_id = ?`,
    [id]
  );
  if (badges.length === 0) {
    return { ...user, badge: null };
  }
  const badge = badges[0];

  // De serverruimtes op de badge, met zaal en datacenter (zelfde query als findRooms in routes/badgeowners.js)
  const [rooms] = await db.query(
    `SELECT r.id, r.name, h.name AS hallName, d.name AS datacenterName
     FROM badge_access a
     JOIN server_rooms r ON r.id = a.server_room_id
     JOIN halls h ON h.id = r.hall_id
     JOIN datacenters d ON d.id = h.datacenter_id
     WHERE a.badge_id = ?
     ORDER BY d.name, h.name, r.name`,
    [badge.id]
  );

  return {
    ...user,
    badge: {
      badgeNumber: badge.badgeNumber,
      type: badge.type,
      validFrom: badge.validFrom,
      validUntil: badge.validUntil,
      status: badgeStatus(badge),
      rooms: rooms,
    },
  };
}

// Login: het token zit in het JSON-antwoord (handig voor REST Client en Swagger UI).
// Publieke route, dus zonder auth: wie inlogt, heeft nog geen token.
// 401 als het e-mailadres of het wachtwoord fout is of ontbreekt.
// req.body ?? {}: zonder body is req.body undefined en zou het uitpakken van email en password crashen.
router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};

  const user = await checkLogin(email, password);
  if (!user) {
    return res.status(401).json({ error: 'E-mail of wachtwoord is fout' });
  }

  const token = await createToken(user, '1h');
  res.json({ token: token });
});

// Login met cookie: het token zit in een httpOnly cookie (zo logt de Angular-app in).
// De cookie blijft 30 dagen geldig en wordt vernieuwd door GET /me: je blijft ingelogd tot je zelf uitlogt.
// Dezelfde controle als bij /login, enkel de plaats van het token verschilt.
router.post('/login-cookie', async (req, res) => {
  const { email, password } = req.body ?? {};

  const user = await checkLogin(email, password);
  if (!user) {
    return res.status(401).json({ error: 'E-mail of wachtwoord is fout' });
  }

  await setLoginCookie(res, user);
  res.json({ message: 'Ingelogd' });
});

// Uitloggen: de server wist de cookie (JavaScript kan een httpOnly cookie niet wissen).
// Zonder auth: uitloggen mag altijd, ook als het token al vervallen is. 204 = gelukt, zonder inhoud.
// Een token dat iemand als bearer token gebruikt, blijft wel geldig tot het vervalt (1 uur voor /login).
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.status(204).end();
});

// Wie ben ik? De gegevens komen uit de database, zodat ze altijd actueel zijn
// (in het token staat wat er bij het inloggen gold). Elke rol mag dit, enkel voor zichzelf.
// 404 als de gebruiker uit het token intussen verwijderd is.
// Logde de gebruiker in met de cookie (de app), dan krijgt hij hier een nieuwe cookie van 30 dagen,
// met zijn rol en company van nu.
router.get('/me', auth, async (req, res) => {
  const user = await findMe(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Gebruiker niet gevonden' });
  }
  if (typeof req.cookies.token === 'string') {
    await setLoginCookie(res, { id: user.id, email: user.email, role: user.role, company_id: user.companyId });
  }
  res.json(user);
});

// Eigen persoonlijke gegevens aanpassen (voornaam, achternaam, telefoon).
// E-mailadres, rol en company wijzig je hier niet. Het antwoord is de aangepaste gebruiker (200).
router.put('/me', auth, async (req, res) => {
  const { firstName, lastName, phone } = req.body ?? {};

  const error = checkPersonalData(firstName, lastName, phone);
  if (error) {
    return res.status(400).json({ error: error });
  }

  // Het id komt altijd uit het token, nooit uit de body
  await db.query(
    'UPDATE users SET first_name = ?, last_name = ?, phone = ? WHERE id = ?',
    [firstName.trim(), lastName.trim(), phone ? phone.trim() : null, req.user.id]
  );

  const user = await findMe(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Gebruiker niet gevonden' });
  }
  res.json(user);
});

// Eigen wachtwoord wijzigen: eerst het huidige wachtwoord controleren.
// Zo kan iemand die een open scherm vindt, het wachtwoord niet zomaar veranderen.
// Volgorde: het nieuwe wachtwoord nakijken (lengte), dan het huidige vergelijken, dan pas bewaren.
// Een fout huidig wachtwoord geeft 400 en geen 401: de gebruiker is wel ingelogd, enkel zijn invoer is fout.
// 204 = gelukt, zonder inhoud. We bewaren enkel de hash (bcrypt, 10 rondes), nooit het wachtwoord zelf.
router.put('/me/password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body ?? {};

  const error = checkPassword(newPassword);
  if (error) {
    return res.status(400).json({ error: error });
  }

  // Opzoeken op id (uit het token): het e-mailadres kan intussen door de NOC aangepast zijn
  const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Gebruiker niet gevonden' });
  }
  const passwordIsCorrect = typeof currentPassword === 'string' &&
    await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!passwordIsCorrect) {
    return res.status(400).json({ error: 'Je huidige wachtwoord is fout' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, req.user.id]);
  res.status(204).end();
});

export default router;
