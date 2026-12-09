// De regels van de API die op meer dan 1 plek nodig zijn, staan hier samen.
// Dit bestand kent geen database en geen req of res: het zijn gewone functies die een waarde nakijken.
// Elke check-functie geeft een foutmelding terug als er iets niet klopt, of null als alles in orde is.
// De route stuurt die melding dan door met status 400.
// De Angular-app toont dezelfde regels, maar enkel voor het gemak: de API beslist.
// Een controle die maar bij 1 route hoort (bv. blocked of serverRoomIds), staat in die route zelf.

// Is dit een tekst met minstens 1 teken dat geen spatie is?
// Enkel spaties telt dus als leeg. Hulpfunctie voor de check-functies hieronder.
function isFilled(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// Is dit een geldige datum in de vorm JJJJ-MM-DD (bv. 2026-12-09)?
// Eerst kijken we de vorm na, daarna of de dag echt bestaat.
// 2026-02-30 heeft de juiste vorm, maar JavaScript maakt er 2 maart van:
// de datum begint dan niet meer met dezelfde tekst en wordt geweigerd.
function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// Is het id uit de URL een positief geheel getal? Zo niet, dan bestaat het zeker niet (404).
// Zonder deze controle geeft MySQL (strict mode) een fout bij UPDATE of DELETE ... WHERE id = 'abc',
// en leest het '6abc' in een SELECT als 6. Number('6abc') is geen getal, dus hier valt het af.
// Ook de filter ?companyId= in routes/lookups.js gebruikt deze regel (daar geeft een fout id 400).
export function isId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0;
}

// De datum van vandaag in de tijdzone uit .env (TZ=Europe/Brussels), als JJJJ-MM-DD.
// We gebruiken niet toISOString(): die geeft de datum in UTC,
// en dan is het vlak na middernacht bij ons nog de vorige dag.
export function today() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// E-mailadres: verplicht, met een @, maximaal 255 tekens (zo lang is de kolom email in de database)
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

// Persoonlijke gegevens: voornaam, achternaam en telefoon zijn verplicht.
// De maximale lengtes (100 en 30 tekens) zijn die van de kolommen in de tabel users.
export function checkPersonalData(firstName, lastName, phone) {
  if (!isFilled(firstName) || firstName.length > 100) {
    return 'Vul een voornaam in (maximaal 100 tekens)';
  }
  if (!isFilled(lastName) || lastName.length > 100) {
    return 'Vul een achternaam in (maximaal 100 tekens)';
  }
  if (!isFilled(phone) || phone.length > 30) {
    return 'Vul een telefoonnummer in (maximaal 30 tekens)';
  }
  return null;
}

// Contactformulier: naam (maximaal 100 tekens), e-mailadres en bericht (maximaal 2000 tekens) zijn verplicht.
// Het e-mailadres volgt dezelfde regel als overal (checkEmail).
export function checkContact(fullName, email, message) {
  if (!isFilled(fullName) || fullName.length > 100) {
    return 'Vul een naam in (maximaal 100 tekens)';
  }
  const emailError = checkEmail(email);
  if (emailError) {
    return emailError;
  }
  if (!isFilled(message) || message.length > 2000) {
    return 'Vul een bericht in (maximaal 2000 tekens)';
  }
  return null;
}

// Een client, een badgeowner en een serverruimte horen altijd bij een company.
// Hier kijken we enkel na of companyId een positief geheel getal is.
// Of de company ook echt bestaat, zoekt de route daarna op in de database.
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

// Badgenummer: een tekst van 1 tot 20 tekens met enkel letters en cijfers (de kolom badge_number is VARCHAR(20)).
// Het nummer wordt bewaard zoals het ingegeven is. De UNIQUE-index van MySQL is niet hoofdlettergevoelig:
// A1 en a1 zijn dus hetzelfde nummer, het tweede geeft 409.
// Aparte functie, want de scanner gebruikt dezelfde regel voor ?badge=.
export function checkBadgeNumber(badgeNumber) {
  if (typeof badgeNumber !== 'string' || badgeNumber.length > 20 || !/^[A-Za-z0-9]+$/.test(badgeNumber)) {
    return 'Het badgenummer bestaat uit 1 tot 20 letters en cijfers';
  }
  return null;
}

// Badge: nummer, soort en geldigheid.
// Een tijdelijke badge heeft een einddatum, een langdurige badge heeft er geen.
// Datums in de vorm JJJJ-MM-DD kan je als tekst vergelijken: een vroegere datum is ook de kleinste tekst.
export function checkBadge(badgeNumber, type, validFrom, validUntil) {
  const numberError = checkBadgeNumber(badgeNumber);
  if (numberError) {
    return numberError;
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
// De volgorde telt: een geblokkeerde badge is altijd Geblokkeerd, ook als ze intussen verlopen is.
// blocked komt als 0 of 1 uit de database (TINYINT), validUntil is null bij een langdurige badge.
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
// en de ruimte op de badge staat.
// hasRoom is true of false: de route zoekt dat op in de tabel badge_access.
export function canEnter(badge, hasRoom) {
  return badgeStatus(badge) === 'Actief' && hasRoom;
}
