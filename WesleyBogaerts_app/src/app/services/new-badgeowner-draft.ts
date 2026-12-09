import { Service, computed, inject, signal } from '@angular/core';
import { form, required, minLength, maxLength } from '@angular/forms/signals';
import { Auth } from './auth';
import { Lookups } from './lookups';
import { badgeNumberError, badgeRules, personRules, untilError } from './badge-rules';
import { BadgeType } from '../models/own-badge';
import { DraftModel } from '../models/draft-model';

// Het formulier "Nieuwe badgeowner" bestaat uit 3 kaders (3 componenten) die samen 1 formulier vormen:
// ze delen het model, de regels, de gekozen serverruimtes en de foutmelding via deze service.
@Service()
export class NewBadgeownerDraft {
  private auth = inject(Auth);
  private lookups = inject(Lookups);

  model = signal<DraftModel>(this.emptyDraft());

  // Dezelfde regels als checkEmail, checkPassword, checkPersonalData, checkCompanyId en checkBadge in de API
  badgeownerForm = form(this.model, (field) => {
    personRules(field);
    required(field.password, { message: 'Kies een wachtwoord' });
    minLength(field.password, 8, { message: 'Minstens 8 tekens' });
    maxLength(field.password, 72, { message: 'Maximaal 72 tekens' });
    required(field.companyId, { message: 'Kies een company' });
    badgeRules(field);
  });

  // De regels die een patroon nakijken of meer dan 1 veld vergelijken (zie badge-rules.ts)
  numberError = computed(() => badgeNumberError(this.model().badgeNumber));
  untilError = computed(() => untilError(this.model().type, this.model().validFrom, this.model().validUntil));

  // Kan het formulier verstuurd worden?
  invalid = computed(() => this.badgeownerForm().invalid() || this.numberError() !== '' || this.untilError() !== '');

  selectedRoomIds = signal<number[]>([]);   // een lijst checkboxes past niet in het formulier-model
  errorMessage = signal('');
  sending = signal(false);

  // Leeg formulier. Een client kiest geen company: zijn eigen company staat er al in.
  private emptyDraft(): DraftModel {
    const companyId = this.auth.hasRole('client') ? String(this.auth.user()?.companyId ?? '') : '';
    return {
      firstName: '', lastName: '', email: '', phone: '', password: '',
      companyId: companyId, badgeNumber: '', type: 'permanent', validFrom: '', validUntil: ''
    };
  }

  // Alles leegmaken: bij het openen van het venster, na het aanmaken en bij het uitloggen
  reset() {
    this.badgeownerForm().reset(this.emptyDraft());
    this.selectedRoomIds.set([]);
    this.lookups.clearRooms();   // geen ruimtes van een company die eerder gekozen was
    this.errorMessage.set('');
    this.sending.set(false);
  }

  // De ruimtes van de gekozen company laden; een andere company maakt de keuze leeg.
  // Een client krijgt van de API altijd zijn eigen ruimtes.
  async loadRooms() {
    const companyId = this.model().companyId;
    this.selectedRoomIds.set([]);
    if (companyId === '') {
      this.lookups.clearRooms();
      return;
    }
    await this.lookups.loadRooms(this.auth.hasRole('client') ? null : Number(companyId));
  }

  // Het versturen begint: de knop Aanmaken gaat uit en de oude fout verdwijnt
  startSending() {
    this.sending.set(true);
    this.errorMessage.set('');
  }

  // Het versturen is klaar: de knop Aanmaken mag weer aan
  stopSending() {
    this.sending.set(false);
  }

  // Een foutmelding tonen in de voet van het venster
  fail(text: string) {
    this.errorMessage.set(text);
  }

  // De foutmelding weghalen
  clearError() {
    this.errorMessage.set('');
  }

  // Een checkbox aan- of uitvinken: staat de ruimte al in de lijst, dan gaat ze eruit, anders komt ze erbij
  toggleRoom(id: number) {
    this.selectedRoomIds.update(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }
}
