import { Service, computed, inject, signal } from '@angular/core';
import { form, required, minLength, maxLength } from '@angular/forms/signals';
import { Auth } from './auth';
import { Lookups } from './lookups';
import { badgeNumberError, badgeRules, personRules, untilError } from './badge-rules';
import { BadgeType } from '../models/own-badge';

// De velden van het formulier, als tekst zoals de invoervelden ze geven
// (badgenummer en company worden pas bij het opslaan een getal)
interface DraftModel {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  companyId: string;
  badgeNumber: string;
  type: BadgeType;
  validFrom: string;
  validUntil: string;   // enkel gebruikt bij een tijdelijke badge
}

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
    required(field.password, { message: 'Kies een startwachtwoord' });
    minLength(field.password, 8, { message: 'Minstens 8 tekens' });
    maxLength(field.password, 72, { message: 'Maximaal 72 tekens' });
    required(field.companyId, { message: 'Kies een company' });
    badgeRules(field);
  });

  // De regels die meer dan 1 veld of een getal vergelijken (zie badge-rules.ts)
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

  // Alles leegmaken: bij het openen van de pagina, na het aanmaken en bij het uitloggen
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

  toggleRoom(id: number) {
    this.selectedRoomIds.update(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id]);
  }
}
