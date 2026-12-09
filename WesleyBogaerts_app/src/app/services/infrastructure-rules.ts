// Gedeelde functies voor de pagina Infrastructuur. Gewone functies (zoals badge-format.ts): geen service nodig.

// Staan er in een tekstveld enkel spaties? Dan telt het niet als ingevuld, net als in de API (isFilled in rules.js).
// required uit de cursus kijkt enkel of het veld leeg is, daarom kijken we de spaties zelf na,
// zoals badgeNumberError in badge-rules.ts. Geeft de melding terug, of '' als het in orde is.
// Een leeg veld krijgt al de fout van required.
export function blankError(value: string, message: string) {
  if (value !== '' && value.trim() === '') {
    return message;
  }
  return '';
}

// Een melding van de API op 1 regel: enkel de eerste zin, zonder de punt.
// "Deze zaal heeft nog serverruimtes. Verwijder eerst de serverruimtes." wordt "Deze zaal heeft nog serverruimtes".
export function firstSentence(message: string) {
  const end = message.indexOf('.');
  return end === -1 ? message : message.slice(0, end);
}
