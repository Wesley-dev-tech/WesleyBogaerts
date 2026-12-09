// Route voor de toegangsscanners aan de deuren van de serverruimtes: GET /scanner/check?badge=...&room=...
import express from 'express';
import db from '../db.js';
import { scannerAuth } from '../middleware/auth.js';
import { badgeStatus, canEnter, checkBadgeNumber } from '../rules.js';

const router = express.Router();

// De toegangsscanner aan een deur vraagt: mag badge X serverruimte Y openen?
// Het antwoord bevat geen naam, e-mailadres of id van de badgeowner.
// scannerAuth in plaats van auth: een scanner is een toestel met een vast token, geen gebruiker met een rol.
// Het antwoord is ook 200 als de deur dicht blijft (access false): de vraag is dan gewoon beantwoord.
// 404 is er enkel als het badgenummer of de serverruimte niet bestaat.
// De regel zelf (canEnter en badgeStatus) staat in rules.js, deze route zoekt enkel de gegevens op.
router.get('/scanner/check', scannerAuth, async (req, res) => {
  // Het badgenummer is tekst (letters en cijfers) en volgt dezelfde regel als bij een badgeowner (rules.js).
  // De serverruimte is een id: een positief geheel getal.
  const badgeNumber = req.query.badge;
  const roomId = Number(req.query.room);
  if (checkBadgeNumber(badgeNumber) || !Number.isInteger(roomId) || roomId < 1) {
    return res.status(400).json({ error: 'badge en room zijn verplicht: badge is een badgenummer (letters en cijfers), room een positief geheel getal' });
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
