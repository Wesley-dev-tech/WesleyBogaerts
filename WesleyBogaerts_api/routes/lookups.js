// Opzoeklijst voor de formulieren van de app: welke serverruimtes kan je op een badge zetten?
import express from 'express';
import db from '../db.js';
import { auth, allowRoles } from '../middleware/auth.js';
import { isId } from '../rules.js';

const router = express.Router();

// Serverruimtes opzoeken (enkel lezen).
// Datacenters, zalen en serverruimtes toevoegen en verwijderen doet de superadmin via routes/infrastructure.js.
// De companies staan in routes/companies.js.

// Serverruimtes met zaal en datacenter.
// Een client krijgt altijd enkel de ruimtes van zijn eigen company (die van req.user).
// NOC en superadmin kunnen filteren met ?companyId= (een fout getal geeft 400).
// Security en badgeowner krijgen 403: zij geven niemand toegang tot een ruimte.
router.get('/server-rooms', auth, allowRoles('superadmin', 'noc', 'client'), async (req, res) => {
  // companyId blijft null als er niet gefilterd wordt. Alles uit de query-string is tekst, daarom Number().
  // isId (uit rules.js) is dezelfde regel als voor een id in de URL: een positief geheel getal.
  let companyId = null;
  if (req.user.role === 'client') {
    companyId = req.user.companyId;
  } else if (req.query.companyId !== undefined) {
    companyId = Number(req.query.companyId);
    if (!isId(companyId)) {
      return res.status(400).json({ error: 'companyId moet een positief geheel getal zijn' });
    }
  }

  // WHERE ? IS NULL OR r.company_id = ?: is companyId null, dan klopt de voorwaarde voor elke rij
  // en komen alle ruimtes terug. Anders enkel de ruimtes van die company.
  // Zo volstaat 1 query en plakken we geen SQL aan elkaar.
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
