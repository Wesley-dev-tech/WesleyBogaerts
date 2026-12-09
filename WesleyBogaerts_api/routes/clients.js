import express from 'express';
import bcrypt from 'bcrypt';
import db from '../db.js';
import { auth, adminOnly } from '../middleware/auth.js';
import { checkEmail, checkPassword, checkPersonalData, checkCompanyId, isId } from '../rules.js';

const router = express.Router();

// Clients beheren mag enkel de NOC admin (en de superadmin): auth en adminOnly op elke route

// Bestaat deze company?
async function companyExists(companyId) {
  const [rows] = await db.query('SELECT id FROM companies WHERE id = ?', [companyId]);
  return rows.length > 0;
}

// Haalt 1 client op, of null als er geen client met dit id is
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

// Alle clients, met de naam van hun company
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

// Nieuwe client: elke client maakt deel uit van een company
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

  // De database houdt een dubbel e-mailadres tegen (UNIQUE)
  let result;
  try {
    [result] = await db.query(
      `INSERT INTO users (email, password_hash, role, first_name, last_name, phone, company_id)
       VALUES (?, ?, 'client', ?, ?, ?, ?)`,
      [email.trim(), passwordHash, firstName.trim(), lastName.trim(), phone ? phone.trim() : null, companyId]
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

// Client aanpassen (zonder wachtwoord)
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
      [email.trim(), firstName.trim(), lastName.trim(), phone ? phone.trim() : null, companyId, req.params.id]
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

// Client verwijderen
router.delete('/clients/:id', auth, adminOnly, async (req, res) => {
  if (!isId(req.params.id)) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }

  const [result] = await db.query("DELETE FROM users WHERE id = ? AND role = 'client'", [req.params.id]);
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Client niet gevonden' });
  }
  res.status(204).end();
});

export default router;
