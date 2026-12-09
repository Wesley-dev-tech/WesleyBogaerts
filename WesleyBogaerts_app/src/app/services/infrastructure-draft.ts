import { Service, inject, signal } from '@angular/core';
import { disabled, form, hidden, required } from '@angular/forms/signals';
import { InfrastructureStore } from './infrastructure-store';
import { nameRules } from './infrastructure-rules';
import { InfrastructureModel } from '../models/infrastructure-model';
import { InfrastructureTab } from '../models/infrastructure-row';

// Het venster om iets toe te voegen op de pagina Infrastructuur: een datacenter, een zaal, een serverruimte of een company.
// De knop in de kop van de lijst opent het, daarom staat het formulier in deze service.
@Service()
export class InfrastructureDraft {
  private store = inject(InfrastructureStore);

  // Wat we toevoegen; null: het venster is dicht
  kind = signal<InfrastructureTab | null>(null);

  model = signal<InfrastructureModel>(this.emptyModel());

  // Dezelfde regels als de API. Een veld dat niet bij de soort hoort, is verborgen en telt niet mee.
  // De zaal kan je pas kiezen als er een datacenter gekozen is.
  draftForm = form(this.model, (field) => {
    nameRules(field.name, 'Vul een naam in');
    hidden(field.city, { when: () => this.kind() !== 'datacenters' });
    nameRules(field.city, 'Vul een stad in');
    hidden(field.datacenterId, { when: () => this.kind() !== 'halls' && this.kind() !== 'rooms' });
    required(field.datacenterId, { message: 'Kies een datacenter' });
    hidden(field.hallId, { when: () => this.kind() !== 'rooms' });
    disabled(field.hallId, { when: () => this.model().datacenterId === '' });
    required(field.hallId, { message: 'Kies een zaal' });
    hidden(field.companyId, { when: () => this.kind() !== 'rooms' });
    required(field.companyId, { message: 'Kies een company' });
  });

  errorMessage = signal('');
  sending = signal(false);

  private emptyModel(): InfrastructureModel {
    return { name: '', city: '', datacenterId: '', hallId: '', companyId: '' };
  }

  // Het venster openen met een leeg formulier. Staat de lijst gefilterd op een datacenter, dan is dat al gekozen.
  open(kind: InfrastructureTab, datacenterId: string) {
    this.draftForm().reset({ ...this.emptyModel(), datacenterId: datacenterId });
    this.errorMessage.set('');
    this.kind.set(kind);
  }

  // Het venster sluiten: na het toevoegen, bij Sluiten, Annuleren, Escape en bij het verlaten van de pagina
  close() {
    this.kind.set(null);
    this.errorMessage.set('');
  }

  // Toevoegen op de server volgens de soort. Gooit de fout van de API (bv. 409) door naar het component.
  async save() {
    const values = this.model();
    const name = values.name.trim();
    const kind = this.kind();
    if (kind === 'datacenters') {
      await this.store.addDatacenter(name, values.city.trim());
    } else if (kind === 'halls') {
      await this.store.addHall(Number(values.datacenterId), name);
    } else if (kind === 'companies') {
      await this.store.addCompany(name);
    } else if (kind === 'rooms') {
      const hall = this.store.datacenters().flatMap(item => item.halls).find(item => String(item.id) === values.hallId);
      if (hall === undefined) {
        throw new Error('Kies een zaal');
      }
      await this.store.addRoom(hall, name, Number(values.companyId));
    }
  }
}
