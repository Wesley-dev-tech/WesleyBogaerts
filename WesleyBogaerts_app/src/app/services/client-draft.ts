import { Service, signal } from '@angular/core';
import { form, hidden, maxLength, minLength, required } from '@angular/forms/signals';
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

  // Dezelfde regels als checkEmail, checkPassword, checkPersonalData en checkCompanyId in de API.
  // Bij het aanpassen is het wachtwoord verborgen: dan telt het niet mee (PUT /clients/:id kent geen wachtwoord).
  clientForm = form(this.model, (field) => {
    personRules(field);
    required(field.companyId, { message: 'Kies een company' });
    hidden(field.password, { when: () => this.editing() !== null });
    required(field.password, { message: 'Kies een wachtwoord' });
    minLength(field.password, 8, { message: 'Minstens 8 tekens' });
    maxLength(field.password, 72, { message: 'Maximaal 72 tekens' });
  });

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
      phone: client.phone ?? '', companyId: String(client.companyId), password: ''
    });
    this.errorMessage.set('');
    this.open.set(true);
  }
}
