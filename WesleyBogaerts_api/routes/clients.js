// Routes voor de clients (de contactpersonen van een company): lijst, aanmaken, aanpassen en verwijderen.
// Een client is een rij in users met role = 'client'. Elke query filtert daarop:
// via /clients kan je dus nooit een badgeowner of een beheerder aanpassen of verwijderen.
import express from 'express';
import bcrypt from 'bcrypt';
import db from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';
import { checkEmail, checkPassword, checkPersonalData, checkCompanyId, isId } from '../rules.js';
import { deleteAvatarFile } from '../avatars.js';

const router = express.Router();

// Clients beheren mag enkel de NOC admin (en de superadmin): auth en adminOnly op elke route.
// Zonder login krijg je 401, met een andere rol 403.

// Bestaat deze company? Eerst een SELECT, zodat we zelf een duidelijke 400 kunnen geven
// in plaats van een fout van de foreign key (dat zou een 500 worden).
async function companyExists(companyId) {
  const [rows] = await db.query('SELECT id FROM companies WHERE id = ?', [companyId]);
  return rows.length > 0;
}

// Haalt 1 client op, of null als er geen client met dit id is.
// Gebruikt na het aanmaken en het aanpassen, om de bewaarde client terug te sturen met de naam van zijn company.
async function findClient(id) {
  const [rows] = await db.query(
    `SELECT u.id, u.email, u.first_name AS firstName, u.last_name AS lastName, u.phone,
            u.company_id AS companyId, c.name AS companyName
     FROM users u
     JOIN companies c ON c.id = u.company_id
     WHERE u.id = ? AND u.role = 'client'`,
    [id]
  );
  if (rows.length === 0) {
    return null;
  }
  return rows[0];
}

// Alle clients, met de naam van hun company (gesorteerd op company, achternaam en voornaam)
router.get('/clients', auth, adminOnly, async (req, res) => {
  const [rows] = await db.query(
    `SELECT u.id, u.email, u.first_name AS firstName, u.last_name AS lastName, u.phone,
            u.company_id AS companyId, c.name AS companyName
     FROM users u
     JOIN companies c ON c.id = u.company_id
     WHERE u.role = 'client'
     ORDER BY c.name, u.last_name, u.first_name`
  );
  res.json(rows);
});

// Nieuwe client: elke client maakt deel uit van een company.
// 400 bij foute invoer of een company die niet bestaat, 409 bij een e-mailadres dat al bestaat,
// 201 met de nieuwe client.
router.post('/clients', auth, adminOnly, async (req, res) => {
  const { email, password, firstName, lastName, phone, companyId } = req.body ?? {};

  const error = checkEmail(email) ?? checkPassword(password) ??
    checkPersonalData(firstName, lastName, phone) ?? checkCompanyId(companyId);
  if (error) {
    return res.status(400).json({ error: error });
  }
  if (!(await companyExists(companyId))) {
    return res.status(400).json({ error: 'Deze company bestaat niet' });
  }

  // Bewaar nooit het wachtwoord zelf, enkel de hash
  const passwordHash = await bcrypt.hash(password, 10);

  // De database houdt een dubbel e-mailadres tegen (UNIQUE).
  // De try/catch is er enkel voor die ene fout (ER_DUP_ENTRY wordt 409).
  // Elke andere fout gooien we opnieuw: die wordt een 500 in server.js.
  let result;
  try {
    [result] = await db.query(
      `INSERT INTO users (email, password_hash, role, first_name, last_name, phone, company_id)
       VALUES (?, ?, 'client', ?, ?, ?, ?)`,
      [email.trim(), passwordHash, firstName.trim(), lastName.trim(), phone.trim(), companyId]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Dit e-mailadres is al in gebruik' });
    }
    throw error;
  }

  const client = await findClient(result.insertId);
  res.status(201).json(client);
});

// Client aanpassen (zonder wachtwoord: dat wijzigt de client zelf via PUT /me/password).
// AND role = 'client' in de UPDATE: is het id geen client, dan wordt er geen rij aangepast
// (affectedRows is 0) en antwoorden we 404.
router.put('/clients/:id', auth, adminOnly, async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }

  const { email, firstName, lastName, phone, companyId } = req.body ?? {};

  const error = checkEmail(email) ?? checkPersonalData(firstName, lastName, phone) ?? checkCompanyId(companyId);
  if (error) {
    return res.status(400).json({ error: error });
  }
  if (!(await companyExists(companyId))) {
    return res.status(400).json({ error: 'Deze company bestaat niet' });
  }

  let result;
  try {
    [result] = await db.query(
      `UPDATE users SET email = ?, first_name = ?, last_name = ?, phone = ?, company_id = ?
       WHERE id = ? AND role = 'client'`,
      [email.trim(), firstName.trim(), lastName.trim(), phone.trim(), companyId, req.params.id]
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Dit e-mailadres is al in gebruik' });
    }
    throw error;
  }
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }

  const client = await findClient(req.params.id);
  res.json(client);
});

// Client verwijderen. 204 = gelukt, zonder inhoud.
// 404 als er geen client met dit id is, ook als het id van een badgeowner is.
// Eerst een SELECT: die geeft de 404 en de naam van zijn profielfoto. Na de DELETE wissen we die foto van de schijf.
router.delete('/clients/:id', auth, adminOnly, async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }

  const [rows] = await db.query("SELECT avatar FROM users WHERE id = ? AND role = 'client'", [req.params.id]);
  if (rows.length === 0) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }

  await db.query("DELETE FROM users WHERE id = ? AND role = 'client'", [req.params.id]);
  deleteAvatarFile(rows[0].avatar);
  res.status(204).end();
});

export default router;
