import { Service, computed, signal } from '@angular/core';
import { form } from '@angular/forms/signals';
import { badgeNumberError, badgeRules, personRules, untilError } from './badge-rules';
import { BadgeownerDetail } from '../models/badgeowner-detail';
import { DraftModel } from '../models/draft-model';

// Het venster "Bekijken" van een badgeowner bestaat uit delen (Persoon, Badge, Serverruimtes en de voet met de
// knoppen) die samen 1 formulier vormen: ze delen het model, de regels en de melding onderaan via deze service.
@Service()
export class BadgeownerEdit {
  // Alles als tekst, zoals de invoervelden het geven. Wachtwoord en company wijzig je hier niet: die blijven leeg.
  model = signal<DraftModel>({
    firstName: '', lastName: '', email: '', phone: '', password: '', companyId: '',
    badgeNumber: '', type: 'permanent', validFrom: '', validUntil: ''
  });

  // Dezelfde regels als checkEmail, checkPersonalData en checkBadge in de API (zie badge-rules.ts)
  editForm = form(this.model, (field) => {
    personRules(field);
    badgeRules(field);
  });

  // De regels die een patroon nakijken of meer dan 1 veld vergelijken
  numberError = computed(() => badgeNumberError(this.model().badgeNumber));
  untilError = computed(() => untilError(this.model().type, this.model().validFrom, this.model().validUntil));

  // Kan het formulier opgeslagen worden?
  invalid = computed(() => this.editForm().invalid() || this.numberError() !== '' || this.untilError() !== '');

  message = signal('');     // de melding links in de voet van het venster
  failed = signal(false);   // true: de melding is een fout
  sending = signal(false);  // true: er loopt een vraag naar de server, de knoppen in de voet staan uit

  // Het formulier vullen met de gegevens van de server. Dat gebeurt 1 keer, bij het openen van het venster,
  // zodat de polling de invoer van de gebruiker nooit overschrijft.
  fill(detail: BadgeownerDetail) {
    this.editForm().reset({
      firstName: detail.firstName, lastName: detail.lastName, email: detail.email, phone: detail.phone ?? '',
      password: '', companyId: '', badgeNumber: detail.badgeNumber, type: detail.type,
      validFrom: detail.validFrom, validUntil: detail.validUntil ?? ''
    });
    this.say('');
  }

  // Een gewone melding tonen (bv. "Opgeslagen"); een lege tekst wist de melding
  say(text: string) {
    this.message.set(text);
    this.failed.set(false);
  }

  // Een foutmelding tonen
  fail(text: string) {
    this.message.set(text);
    this.failed.set(true);
  }

  // Er vertrekt een vraag naar de server: de knoppen gaan uit en de oude melding verdwijnt
  startSending() {
    this.sending.set(true);
    this.say('');
  }

  // Het antwoord van de server is er: de knoppen mogen weer aan
  stopSending() {
    this.sending.set(false);
  }
}
