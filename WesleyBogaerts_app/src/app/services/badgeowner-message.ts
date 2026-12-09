import { Service, signal } from '@angular/core';

// De vaste meldingsplaatsen op de detailpagina van een badgeowner.
// text: in de werkbalk. De pagina (ophalen) en de werkbalk (blokkeren, verwijderen) zetten er hun foutmelding in.
// rooms: in de kop van het kader Serverruimtes, voor een fout bij het toekennen of intrekken.
@Service()
export class BadgeownerMessage {
  text = signal('');
  rooms = signal('');
}
