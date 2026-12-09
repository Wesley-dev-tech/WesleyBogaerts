import express from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { auth } from '../middleware/auth.js';
import { checkPassword, checkPersonalData, badgeStatus } from '../rules.js';

const router = express.Router();

// Controleert e-mail en wachtwoord.
// Geeft de gebruiker terug, of null als er iets niet klopt.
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

// Maakt een JWT voor een gebruiker. Er wordt niets in de database bewaard.
// De rol en de company zitten in het token, zodat elke route weet wat de gebruiker mag.
async function createToken(user) {
  const payload = { id: user.id, email: user.email, role: user.role, companyId: user.company_id };
  const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });
  return token;
}

// Haalt de gegevens van 1 gebruiker op, zonder de hash van het wachtwoord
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

  const [badges] = await db.query(
    `SELECT id, badge_number AS badgeNumber, type, valid_from AS validFrom, valid_until AS validUntil, blocked
     FROM badges WHERE user_id = ?`,
    [id]
  );
  if (badges.length === 0) {
    return { ...user, badge: null };
  }
  const badge = badges[0];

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

// Login: het token zit in het JSON-antwoord (handig voor REST Client en Swagger UI)
router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};

  const user = await checkLogin(email, password);
  if (!user) {
    return res.status(401).json({ error: 'E-mail of wachtwoord is fout' });
  }

  const token = await createToken(user);
  res.json({ token: token });
});

// Login met cookie: het token zit in een httpOnly cookie (zo logt de Angular-app in)
router.post('/login-cookie', async (req, res) => {
  const { email, password } = req.body ?? {};

  const user = await checkLogin(email, password);
  if (!user) {
    return res.status(401).json({ error: 'E-mail of wachtwoord is fout' });
  }

  const token = await createToken(user);
  res.cookie('token', token, {
    httpOnly: true,            // JavaScript in de browser kan de cookie niet lezen
    sameSite: 'strict',        // de cookie gaat enkel mee met requests van je eigen site
    maxAge: 60 * 60 * 1000,    // 1 uur, in milliseconden
  });
  res.json({ message: 'Ingelogd' });
});

// Uitloggen: de server wist de cookie (JavaScript kan een httpOnly cookie niet wissen)
router.post('/logout', (req, res) => {
  res.clearCookie('token');
  res.status(204).end();
});

// Wie ben ik? De gegevens komen uit de database, zodat ze altijd actueel zijn.
router.get('/me', auth, async (req, res) => {
  const user = await findMe(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'Gebruiker niet gevonden' });
  }
  res.json(user);
});

// Eigen persoonlijke gegevens aanpassen (voornaam, achternaam, telefoon)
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

// Eigen wachtwoord wijzigen: eerst het huidige wachtwoord controleren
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
