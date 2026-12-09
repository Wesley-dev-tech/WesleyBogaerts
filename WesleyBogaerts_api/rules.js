// Alle regels van de API op 1 plek.
// Elke controle geeft een foutmelding terug als er iets niet klopt, of null als alles in orde is.
// De Angular-app toont dezelfde regels, maar enkel voor het gemak: de API beslist.

// Is dit een tekst met minstens 1 teken dat geen spatie is?
function isFilled(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// Is dit een geldige datum in de vorm JJJJ-MM-DD (bv. 2026-12-09)?
function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Is het id uit de URL een positief geheel getal? Zo niet, dan bestaat het zeker niet (404).
// Zonder deze controle geeft MySQL (strict mode) een fout bij UPDATE of DELETE ... WHERE id = 'abc'.
export function isId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0;
}

// De datum van vandaag in de tijdzone uit .env (TZ=Europe/Brussels), als JJJJ-MM-DD
export function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// E-mailadres: verplicht, met een @, maximaal 255 tekens
export function checkEmail(email) {
  if (!isFilled(email)) {
    return 'Vul een e-mailadres in';
  }
  if (!email.includes('@') || email.length > 255) {
    return 'Dit is geen geldig e-mailadres';
  }
  return null;
}

// Wachtwoord: minstens 8 tekens, maximaal 72 (bcrypt kijkt enkel naar de eerste 72)
export function checkPassword(password) {
  if (typeof password !== 'string' || password.length < 8) {
    return 'Het wachtwoord moet minstens 8 tekens lang zijn';
  }
  if (password.length > 72) {
    return 'Het wachtwoord mag maximaal 72 tekens lang zijn';
  }
  return null;
}

// Persoonlijke gegevens: voornaam en achternaam verplicht, telefoon mag leeg zijn
export function checkPersonalData(firstName, lastName, phone) {
  if (!isFilled(firstName) || firstName.length > 100) {
    return 'Vul een voornaam in (maximaal 100 tekens)';
  }
  if (!isFilled(lastName) || lastName.length > 100) {
    return 'Vul een achternaam in (maximaal 100 tekens)';
  }
  if (phone !== undefined && phone !== null && typeof phone !== 'string') {
    return 'Het telefoonnummer moet tekst zijn';
  }
  if (typeof phone === 'string' && phone.length > 30) {
    return 'Het telefoonnummer mag maximaal 30 tekens lang zijn';
  }
  return null;
}

// Een client en een badgeowner horen altijd bij een company
export function checkCompanyId(companyId) {
  if (!Number.isInteger(companyId) || companyId < 1) {
    return 'Kies een company';
  }
  return null;
}

// Datacenter: naam en stad verplicht, elk maximaal 100 tekens
export function checkDatacenter(name, city) {
  if (!isFilled(name) || name.length > 100) {
    return 'Vul een naam in (maximaal 100 tekens)';
  }
  if (!isFilled(city) || city.length > 100) {
    return 'Vul een stad in (maximaal 100 tekens)';
  }
  return null;
}

// Company, zaal of serverruimte: naam verplicht, maximaal 100 tekens
export function checkName(name) {
  if (!isFilled(name) || name.length > 100) {
    return 'Vul een naam in (maximaal 100 tekens)';
  }
  return null;
}

// Badge: nummer, soort en geldigheid
// Een tijdelijke badge heeft een einddatum, een langdurige badge heeft er geen.
export function checkBadge(badgeNumber, type, validFrom, validUntil) {
  if (!Number.isInteger(badgeNumber) || badgeNumber < 1 || badgeNumber > 4294967295) {
    return 'Het badgenummer moet een positief geheel getal zijn';
  }
  if (type !== 'permanent' && type !== 'temporary') {
    return 'Kies een langdurige of een tijdelijke badge';
  }
  if (!isDate(validFrom)) {
    return 'Vul een geldige startdatum in';
  }
  if (type === 'temporary') {
    if (!isDate(validUntil)) {
      return 'Een tijdelijke badge heeft een einddatum';
    }
    if (validUntil < validFrom) {
      return 'De einddatum mag niet voor de startdatum liggen';
    }
  }
  if (type === 'permanent' && validUntil !== null && validUntil !== undefined && validUntil !== '') {
    return 'Een langdurige badge heeft geen einddatum';
  }
  return null;
}

// De status van een badge. Ze wordt berekend en niet bewaard, zo klopt ze elke dag.
export function badgeStatus(badge) {
  if (badge.blocked === 1) {
    return 'Geblokkeerd';
  }
  const date = today();
  if (date < badge.validFrom) {
    return 'Nog niet geldig';
  }
  if (badge.validUntil !== null && date > badge.validUntil) {
    return 'Verlopen';
  }
  return 'Actief';
}

// Scanner: een badge opent een serverruimte enkel als de status Actief is
// en de ruimte op de badge staat
export function canEnter(badge, hasRoom) {
  return badgeStatus(badge) === 'Actief' && hasRoom;
}
