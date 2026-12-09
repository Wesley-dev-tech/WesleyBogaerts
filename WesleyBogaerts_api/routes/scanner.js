import express from 'express';
import db from '../db.js';
import { scannerAuth } from '../middleware/auth.js';
import { badgeStatus, canEnter } from '../rules.js';

const router = express.Router();

// De toegangsscanner aan een deur vraagt: mag badge X serverruimte Y openen?
// Het antwoord bevat geen naam, e-mailadres of id van de badgeowner.
router.get('/scanner/check', scannerAuth, async (req, res) => {
  const badgeNumber = Number(req.query.badge);
  const roomId = Number(req.query.room);
  if (!Number.isInteger(badgeNumber) || badgeNumber < 1 || !Number.isInteger(roomId) || roomId < 1) {
    return res.status(400).json({ error: 'badge en room zijn verplicht en moeten positieve gehele getallen zijn' });
  }

  const [badges] = await db.query(
    'SELECT id, valid_from AS validFrom, valid_until AS validUntil, blocked FROM badges WHERE badge_number = ?',
    [badgeNumber]
  );
  if (badges.length === 0) {
    return res.status(404).json({ error: 'Badge niet gevonden' });
  }

  const [rooms] = await db.query('SELECT id FROM server_rooms WHERE id = ?', [roomId]);
  if (rooms.length === 0) {
    return res.status(404).json({ error: 'Serverruimte niet gevonden' });
  }

  const badge = badges[0];
  const [access] = await db.query(
    'SELECT badge_id FROM badge_access WHERE badge_id = ? AND server_room_id = ?',
    [badge.id, roomId]
  );

  res.json({ access: canEnter(badge, access.length > 0), status: badgeStatus(badge) });
});

export default router;
