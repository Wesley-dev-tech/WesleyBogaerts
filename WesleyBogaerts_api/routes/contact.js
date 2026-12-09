// Route voor het contactformulier: POST /contact stuurt het bericht als e-mail naar het vaste adres (MAIL_TO).
// Publiek, dus zonder auth: ook iemand die niet ingelogd is, moet ons kunnen bereiken.
// De regels voor de invoer staan in rules.js (checkContact).
import express from 'express';
import { Resend } from 'resend';
import { checkContact } from '../rules.js';

const router = express.Router();

// Resend verstuurt de e-mail.
// De key staat enkel in .env (RESEND_API_KEY) en dus nooit in de Angular-app
const resend = new Resend(process.env.RESEND_API_KEY);

// Contactformulier: het bericht gaat naar het vaste adres uit .env (MAIL_TO).
// Volgorde: invoer nakijken (400), de mail versturen, lukt dat niet dan 502.
// Anders dan bij de melding van een nieuwe badge is de mail hier het hele doel:
// lukt ze niet, dan moet de afzender dat weten.
router.post('/contact', async (req, res) => {
  const { fullName, email, message } = req.body ?? {};

  const inputError = checkContact(fullName, email, message);
  if (inputError) {
    return res.status(400).json({ error: inputError });
  }

  const { error } = await resend.emails.send({
    from: process.env.MAIL_FROM,
    to: process.env.MAIL_TO,        // altijd het vaste adres, nooit een adres uit de request
    replyTo: email,                 // klik je op Beantwoorden, dan mail je de afzender
    subject: 'Contactformulier: ' + fullName,
    // text in plaats van html: de afzender typt zelf de naam en het bericht, in gewone tekst kan daar geen HTML in
    text: 'Naam: ' + fullName + '\nE-mail: ' + email + '\n\n' + message,
  });

  // De fout van Resend tonen we enkel in de terminal. De client krijgt geen details te zien.
  if (error) {
    console.error('Contactmail niet verstuurd:', error.message);
    return res.status(502).json({ error: 'Het bericht kon niet verstuurd worden' });
  }

  res.json({ message: 'Bericht verstuurd' });
});

export default router;
