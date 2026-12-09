import { PathKind, SchemaPath, SchemaPathRules, email, maxLength, required } from '@angular/forms/signals';
import { BadgeType } from '../models/own-badge';

// Gedeelde regels voor de formulieren van een badgeowner en van een client.
// Gewone functies (zoals badge-format.ts): het nieuwe formulier en het formulier van het venster Bekijken gebruiken ze allebei.

// Een tekstveld in een formulier
type TextField = SchemaPath<string, SchemaPathRules.Supported, PathKind.Child>;

// Voornaam, achternaam, e-mail en telefoon (checkEmail en checkPersonalData in de API)
export function personRules(field: { firstName: TextField; lastName: TextField; email: TextField; phone: TextField }) {
  required(field.firstName, { message: 'Vul een voornaam in' });
  maxLength(field.firstName, 100, { message: 'Maximaal 100 tekens' });
  required(field.lastName, { message: 'Vul een achternaam in' });
  maxLength(field.lastName, 100, { message: 'Maximaal 100 tekens' });
  required(field.email, { message: 'Vul een e-mailadres in' });
  email(field.email, { message: 'Dit is geen geldig e-mailadres' });
  maxLength(field.email, 255, { message: 'Maximaal 255 tekens' });
  required(field.phone, { message: 'Vul een telefoon in' });
  maxLength(field.phone, 30, { message: 'Maximaal 30 tekens' });
}

// Badgenummer en startdatum. Een badgenummer is tekst van hoogstens 20 tekens.
export function badgeRules(field: { badgeNumber: TextField; validFrom: TextField }) {
  required(field.badgeNumber, { message: 'Vul een badgenummer in' });
  maxLength(field.badgeNumber, 20, { message: 'Maximaal 20 tekens' });
  required(field.validFrom, { message: 'Vul de startdatum in' });
}

// Een badgenummer bestaat enkel uit letters en cijfers. Een leeg veld krijgt al de fout van required.
export function badgeNumberError(badgeNumber: string) {
  if (badgeNumber !== '' && !/^[A-Za-z0-9]+$/.test(badgeNumber)) {
    return 'Enkel letters en cijfers';
  }
  return '';
}

// De einddatum hangt af van de soort badge en de startdatum.
// Een langdurige badge heeft geen einddatum, een tijdelijke wel, en die ligt niet voor de startdatum.
export function untilError(type: BadgeType, validFrom: string, validUntil: string) {
  if (type !== 'temporary') {
    return '';
  }
  if (validUntil === '') {
    return 'Een tijdelijke badge heeft een einddatum';
  }
  if (validFrom !== '' && validUntil < validFrom) {
    return 'De einddatum mag niet voor de startdatum liggen';
  }
  return '';
}
