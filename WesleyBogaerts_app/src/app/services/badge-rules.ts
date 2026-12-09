import { PathKind, SchemaPath, SchemaPathRules, email, maxLength, pattern, required } from '@angular/forms/signals';
import { BadgeType } from '../models/own-badge';

// Gedeelde regels voor de formulieren van een badgeowner, dezelfde als in rules.js van de API.
// Gewone functies (zoals badge-format.ts): het nieuwe formulier en de 2 wijzigformulieren gebruiken ze allemaal.

// Een tekstveld in een formulier
type TextField = SchemaPath<string, SchemaPathRules.Supported, PathKind.Child>;

// Het grootste badgenummer dat de database kan bewaren (INT UNSIGNED), dezelfde grens als in de API
export const MAX_BADGE_NUMBER = 4294967295;

// Voornaam, achternaam, e-mail en telefoon (checkEmail en checkPersonalData).
// Enkel spaties telt niet als ingevuld: daarvoor zorgt het patroon /\S/ (minstens 1 teken dat geen spatie is).
export function personRules(field: { firstName: TextField; lastName: TextField; email: TextField; phone: TextField }) {
  required(field.firstName, { message: 'Vul een voornaam in' });
  pattern(field.firstName, /\S/, { message: 'Vul een voornaam in' });
  maxLength(field.firstName, 100, { message: 'Maximaal 100 tekens' });
  required(field.lastName, { message: 'Vul een achternaam in' });
  pattern(field.lastName, /\S/, { message: 'Vul een achternaam in' });
  maxLength(field.lastName, 100, { message: 'Maximaal 100 tekens' });
  required(field.email, { message: 'Vul een e-mailadres in' });
  pattern(field.email, /\S/, { message: 'Vul een e-mailadres in' });
  email(field.email, { message: 'Dit is geen geldig e-mailadres' });
  maxLength(field.email, 255, { message: 'Maximaal 255 tekens' });
  maxLength(field.phone, 30, { message: 'Maximaal 30 tekens' });
}

// Badgenummer en startdatum (checkBadge)
export function badgeRules(field: { badgeNumber: TextField; validFrom: TextField }) {
  required(field.badgeNumber, { message: 'Vul een badgenummer in' });
  pattern(field.badgeNumber, /^[1-9][0-9]*$/, { message: 'Enkel cijfers, niet beginnen met 0' });
  maxLength(field.badgeNumber, 10, { message: 'Maximaal 10 cijfers' });
  required(field.validFrom, { message: 'Vul de startdatum in' });
}

// Een badgenummer van 10 cijfers kan nog te groot zijn: dat vergelijken we als getal
export function badgeNumberError(badgeNumber: string) {
  if (/^[0-9]+$/.test(badgeNumber) && Number(badgeNumber) > MAX_BADGE_NUMBER) {
    return 'Het badgenummer mag niet groter zijn dan ' + MAX_BADGE_NUMBER;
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
