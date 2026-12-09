import { Resend } from 'resend';

// De key staat enkel in .env en dus nooit in de Angular-app
const resend = new Resend(process.env.RESEND_API_KEY);

// Melding aan de NOC (MAIL_TO) als een client een nieuwe badgeowner aanmaakt.
// Lukt de mail niet, dan loggen we enkel de fout: de badgeowner is toch aangemaakt.
export async function sendNewBadgeownerMail(badgeowner, clientEmail) {
  const type = badgeowner.type === 'temporary' ? 'tijdelijk' : 'langdurig';
  const validUntil = badgeowner.validUntil ?? 'geen einddatum';

  const { error } = await resend.emails.send({
    from: process.env.MAIL_FROM,
    to: process.env.MAIL_TO,      // altijd het vaste adres van de NOC, nooit een adres uit de request
    subject: 'Nieuwe badge voor ' + badgeowner.firstName + ' ' + badgeowner.lastName,
    text:
      'Een client heeft een nieuwe badgeowner aangemaakt.\n\n' +
      'Naam: ' + badgeowner.firstName + ' ' + badgeowner.lastName + '\n' +
      'Company: ' + badgeowner.companyName + '\n' +
      'Badgenummer: ' + badgeowner.badgeNumber + '\n' +
      'Soort badge: ' + type + '\n' +
      'Geldig van: ' + badgeowner.validFrom + '\n' +
      'Geldig tot: ' + validUntil + '\n' +
      'Aangemaakt door: ' + clientEmail,
  });

  if (error) {
    console.error('Melding nieuwe badge niet verstuurd:', error.message);
  }
}
