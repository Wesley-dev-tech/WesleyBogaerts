import { Service, inject, signal } from '@angular/core';
import { form, hidden, maxLength, minLength, required } from '@angular/forms/signals';
import { personRules } from './badge-rules';
import { ClientFilter } from './client-filter';
import { rowsThatFit } from './page-rows';
import { Client } from '../models/client';
import { ClientModel } from '../models/client-model';

// Het formulier op de pagina Clients: een nieuwe client toevoegen of een bestaande aanpassen.
// Een rij van de tabel kiest de client die in het formulier komt, daarom staat het formulier in deze service.
// Zolang het formulier open is, staat het als eigen kader boven het kader met de tabel.
@Service()
export class ClientDraft {
  private filter = inject(ClientFilter);

  model = signal<ClientModel>(this.emptyModel());

  // De client die nu in het formulier staat, null: een nieuwe client
  editing = signal<Client | null>(null);

  // true: het kader met het formulier staat op de pagina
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

  private emptyModel(): ClientModel {
    return { firstName: '', lastName: '', email: '', phone: '', companyId: '', password: '' };
  }

  // Leeg formulier en het kader dicht: bij het openen van de pagina, na het opslaan, bij Annuleren en bij het uitloggen
  startNew() {
    this.editing.set(null);
    this.clientForm().reset(this.emptyModel());
    this.errorMessage.set('');
    this.open.set(false);
    this.fitRows();
  }

  // De knop Nieuwe client: een leeg formulier in het kader
  openNew() {
    this.startNew();
    this.open.set(true);
    this.fitRows();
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
    this.fitRows();
  }

  // Zoveel rijen in de tabel als er op het scherm passen. Staat het formulier open, dan is de tabel korter,
  // zodat de pagina nog altijd op het scherm past. Bij openen en sluiten en als het venster van grootte verandert.
  // rowsThatFit meet de tabel op het scherm: daarom pas na het tekenen (setTimeout).
  fitRows() {
    setTimeout(() => this.filter.fitSize.set(rowsThatFit()));
  }
}
