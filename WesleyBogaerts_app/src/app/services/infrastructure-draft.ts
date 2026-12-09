import { Service, computed, inject, signal } from '@angular/core';
import { form, maxLength, required } from '@angular/forms/signals';
import { InfrastructureStore } from './infrastructure-store';
import { blankError } from './infrastructure-rules';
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

  // De regels die voor elke soort gelden (dezelfde als checkName en checkDatacenter in de API):
  // een naam is verplicht en hoogstens 100 tekens, een stad hoogstens 100 tekens.
  draftForm = form(this.model, (field) => {
    required(field.name, { message: 'Vul een naam in' });
    maxLength(field.name, 100, { message: 'Maximaal 100 tekens' });
    maxLength(field.city, 100, { message: 'Maximaal 100 tekens' });
  });

  // Welke velden bij de soort horen. Een veld dat er niet bij hoort, staat niet in het venster en telt niet mee.
  showCity = computed(() => this.kind() === 'datacenters');
  showDatacenter = computed(() => this.kind() === 'halls' || this.kind() === 'rooms');
  showHall = computed(() => this.kind() === 'rooms');
  showCompany = computed(() => this.kind() === 'rooms');

  // De regels die van de soort afhangen, elk als een computed: de melding, of '' als het veld in orde is
  // of niet bij de soort hoort. Een naam of stad met enkel spaties telt niet als ingevuld.
  nameError = computed(() => blankError(this.model().name, 'Vul een naam in'));
  cityError = computed(() => this.showCity() && this.model().city.trim() === '' ? 'Vul een stad in' : '');
  datacenterError = computed(() => this.showDatacenter() && this.model().datacenterId === '' ? 'Kies een datacenter' : '');
  hallError = computed(() => this.showHall() && this.model().hallId === '' ? 'Kies een zaal' : '');
  companyError = computed(() => this.showCompany() && this.model().companyId === '' ? 'Kies een company' : '');

  // Kan het formulier verstuurd worden? Enkel als het formulier en alle computeds in orde zijn.
  invalid = computed(() => this.draftForm().invalid() || this.nameError() !== '' || this.cityError() !== '' ||
    this.datacenterError() !== '' || this.hallError() !== '' || this.companyError() !== '');

  private emptyModel(): InfrastructureModel {
    return { name: '', city: '', datacenterId: '', hallId: '', companyId: '' };
  }

  // Het venster openen met een leeg formulier. Staat de lijst gefilterd op een datacenter, dan is dat al gekozen.
  open(kind: InfrastructureTab, datacenterId: string) {
    this.draftForm().reset({ ...this.emptyModel(), datacenterId: datacenterId });
    this.kind.set(kind);
  }

  // Het venster sluiten: na het toevoegen, bij Sluiten, Annuleren, Escape en bij het verlaten van de pagina
  close() {
    this.kind.set(null);
  }

  // Een ander datacenter gekozen in het venster: de zaal van het vorige datacenter klopt niet meer
  clearHall() {
    this.model.update(values => ({ ...values, hallId: '' }));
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
      await this.store.addRoom(Number(values.hallId), name, Number(values.companyId));
    }
  }
}
