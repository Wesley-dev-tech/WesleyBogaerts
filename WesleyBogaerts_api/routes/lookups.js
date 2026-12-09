import express from 'express';
import db from '../db.js';
import { auth, allowRoles } from '../middleware/auth.js';

const router = express.Router();

// Serverruimtes opzoeken (enkel lezen).
// Datacenters, zalen en serverruimtes toevoegen en verwijderen doet de superadmin via routes/infrastructure.js.
// De companies staan in routes/companies.js.

// Serverruimtes met zaal en datacenter.
// Een client krijgt altijd enkel de ruimtes van zijn eigen company (uit het token).
// NOC en superadmin kunnen filteren met ?companyId=
router.get('/server-rooms', auth, allowRoles('superadmin', 'noc', 'client'), async (req, res) => {
  let companyId = null;
  if (req.user.role === 'client') {
    companyId = req.user.companyId;
  } else if (req.query.companyId !== undefined) {
    companyId = Number(req.query.companyId);
    if (!Number.isInteger(companyId) || companyId < 1) {
      return res.status(400).json({ error: 'companyId moet een positief geheel getal zijn' });
    }
  }

  const [rows] = await db.query(
    `SELECT r.id, r.name, r.company_id AS companyId, h.name AS hallName, d.name AS datacenterName
     FROM server_rooms r
     JOIN halls h ON h.id = r.hall_id
     JOIN datacenters d ON d.id = h.datacenter_id
     WHERE ? IS NULL OR r.company_id = ?
     ORDER BY d.name, h.name, r.name`,
    [companyId, companyId]
  );
  res.json(rows);
});

export default router;
