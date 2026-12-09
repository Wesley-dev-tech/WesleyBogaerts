import { PathKind, SchemaPath, SchemaPathRules, maxLength, pattern, required } from '@angular/forms/signals';

// Gedeelde regels voor de formulieren van datacenters, zalen en serverruimtes,
// dezelfde als checkDatacenter en checkName in rules.js van de API.

// Een tekstveld in een formulier
type TextField = SchemaPath<string, SchemaPathRules.Supported, PathKind.Child>;

// Een naam of stad: verplicht, maximaal 100 tekens. Enkel spaties telt niet als ingevuld (het patroon /\S/).
export function nameRules(field: TextField, message: string) {
  required(field, { message: message });
  pattern(field, /\S/, { message: message });
  maxLength(field, 100, { message: 'Maximaal 100 tekens' });
}

// Een melding van de API op 1 regel: enkel de eerste zin, zonder de punt.
// "Deze zaal heeft nog serverruimtes. Verwijder eerst de serverruimtes." wordt "Deze zaal heeft nog serverruimtes".
export function firstSentence(message: string) {
  const end = message.indexOf('.');
  return end === -1 ? message : message.slice(0, end);
}
