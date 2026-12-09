// Query's die meer dan 1 routebestand nodig heeft. Zo staat elke query 1 keer.
// Query's die maar bij 1 onderwerp horen, staan in het routebestand van dat onderwerp.
import db from './db.js';

// Bestaat deze company? Eerst een SELECT, zodat de route zelf een duidelijke 400 kan geven
// in plaats van een fout van de foreign key (dat zou een 500 worden).
export async function companyExists(companyId) {
  const [rows] = await db.query('SELECT id FROM companies WHERE id = ?', [companyId]);
  return rows.length > 0;
}

// De serverruimtes die een badge opent, met zaal en datacenter.
// 3 JOINs: van de toegang naar de ruimte, van de ruimte naar haar zaal en van de zaal naar haar datacenter.
export async function findRooms(badgeId) {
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
