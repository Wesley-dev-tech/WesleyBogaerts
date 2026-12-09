import { Service, computed, signal } from '@angular/core';
import { form, required } from '@angular/forms/signals';
import { personRules } from './badge-rules';
import { Client } from '../models/client';
import { ClientModel } from '../models/client-model';

// Het formulier op de pagina Clients: een nieuwe client toevoegen of een bestaande aanpassen.
// Een rij van de tabel kiest de client die in het formulier komt, daarom staat het formulier in deze service.
// Zolang het formulier open is, staat het als een venster boven de lijst.
@Service()
export class ClientDraft {
  model = signal<ClientModel>(this.emptyModel());

  // De client die nu in het formulier staat, null: een nieuwe client
  editing = signal<Client | null>(null);

  // true: het venster met het formulier staat open
  open = signal(false);

  // Dezelfde regels als checkEmail, checkPersonalData en checkCompanyId in de API
  clientForm = form(this.model, (field) => {
    personRules(field);
    required(field.companyId, { message: 'Kies een company' });
  });

  // Het wachtwoord (checkPassword in de API) is enkel nodig voor een nieuwe client: PUT /clients/:id kent geen
  // wachtwoord. Een regel die van iets anders afhangt, schrijven we als een computed (zoals untilError in
  // badge-rules.ts): de melding, of '' als het in orde is of als we een bestaande client aanpassen.
  passwordError = computed(() => {
    if (this.editing() !== null) {
      return '';
    }
    const password = this.model().password;
    if (password === '') {
      return 'Kies een wachtwoord';
    }
    if (password.length < 8) {
      return 'Minstens 8 tekens';
    }
    if (password.length > 72) {
      return 'Maximaal 72 tekens';
    }
    return '';
  });

  // Kan het formulier opgeslagen worden?
  invalid = computed(() => this.clientForm().invalid() || this.passwordError() !== '');

  errorMessage = signal('');
  sending = signal(false);

  // Een leeg formulier: alle velden als lege tekst
  private emptyModel(): ClientModel {
    return { firstName: '', lastName: '', email: '', phone: '', companyId: '', password: '' };
  }

  // Leeg formulier en het venster dicht: bij het openen van de pagina, na het opslaan, bij Annuleren en bij het uitloggen
  startNew() {
    this.editing.set(null);
    this.clientForm().reset(this.emptyModel());
    this.errorMessage.set('');
    this.open.set(false);
  }

  // De knop Nieuwe client: een leeg formulier in het venster
  openNew() {
    this.startNew();
    this.open.set(true);
  }

  // Het venster sluiten zonder op te slaan (Sluiten, Annuleren en Escape); tijdens het opslaan blijft het open
  close() {
    if (!this.sending()) {
      this.startNew();
    }
  }

  // Het opslaan begint: de knoppen gaan uit en de vorige melding verdwijnt
  startSaving() {
    this.sending.set(true);
    this.errorMessage.set('');
  }

  // Het opslaan is klaar, gelukt of niet: de knoppen werken weer
  stopSaving() {
    this.sending.set(false);
  }

  // De server weigert: de melding komt in de voet van het venster, bv. "Dit e-mailadres is al in gebruik"
  fail(text: string) {
    this.errorMessage.set(text);
  }

  // De gegevens van een bestaande client in het formulier zetten
  startEdit(client: Client) {
    this.editing.set(client);
    this.clientForm().reset({
      firstName: client.firstName, lastName: client.lastName, email: client.email,
      phone: client.phone, companyId: String(client.companyId), password: ''
    });
    this.errorMessage.set('');
    this.open.set(true);
  }
}
