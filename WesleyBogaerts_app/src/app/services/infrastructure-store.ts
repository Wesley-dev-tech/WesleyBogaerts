import { Service, computed, inject, signal } from '@angular/core';
import { api, sendJson } from './api';
import { Auth } from './auth';
import { Lookups } from './lookups';
import { Datacenter } from '../models/datacenter';

// De datacenters met hun zalen en serverruimtes en de companies (enkel superadmin).
// Eerst de server, dan de lijst opnieuw laden: zo kloppen de aantallen van alle tabbladen na elke wijziging.
@Service()
export class InfrastructureStore {
  private auth = inject(Auth);
  // De companies zelf staan in Lookups: de keuzelijsten op de andere pagina's lezen dezelfde lijst
  private lookups = inject(Lookups);

  datacenters = signal<Datacenter[]>([]);

  // De foutmelding van het laden (bv. de server is niet bereikbaar), getoond in de kop van het kader
  loadError = signal('');

  // Hoeveel datacenters, zalen, serverruimtes en companies er in totaal zijn, voor de tabbladen
  counts = computed(() => {
    const halls = this.datacenters().flatMap(item => item.halls);
    return {
      datacenters: this.datacenters().length,
      halls: halls.length,
      rooms: halls.reduce((total, hall) => total + hall.rooms.length, 0),
      companies: this.lookups.companies().length,
    };
  });

  // De datacenters met hun zalen en serverruimtes ophalen (ook voor de polling).
  // Het antwoord komt enkel in de signal als de gebruiker nog ingelogd is.
  async load() {
    const datacenters: Datacenter[] = await api('/datacenters');
    if (this.auth.isLoggedIn()) {
      this.datacenters.set(datacenters);
      this.loadError.set('');
    }
  }

  // De companies ophalen voor het tabblad, de lijst Companies en de keuzelijst in het venster
  async loadCompanies() {
    await this.lookups.loadCompanies();
  }

  // Het laden mislukte: de melding tonen in de kop van het kader
  fail(text: string) {
    this.loadError.set(text);
  }

  // Geen oude melding van een vorig bezoek
  clearError() {
    this.loadError.set('');
  }

  // Een datacenter toevoegen
  async addDatacenter(name: string, city: string) {
    await sendJson('POST', '/datacenters', { name: name, city: city });
    await this.load();
  }

  // Een datacenter verwijderen: de API verwijdert zijn zalen en serverruimtes mee
  async removeDatacenter(id: number) {
    await api('/datacenters/' + id, { method: 'DELETE' });
    await this.load();
  }

  // Een zaal toevoegen in 1 datacenter
  async addHall(datacenterId: number, name: string) {
    await sendJson('POST', '/datacenters/' + datacenterId + '/halls', { name: name });
    await this.load();
  }

  // Een zaal verwijderen: de API verwijdert haar serverruimtes mee
  async removeHall(id: number) {
    await api('/halls/' + id, { method: 'DELETE' });
    await this.load();
  }

  // Een serverruimte toevoegen in 1 zaal, voor 1 company
  async addRoom(hallId: number, name: string, companyId: number) {
    await sendJson('POST', '/halls/' + hallId + '/server-rooms', { name: name, companyId: companyId });
    await this.load();
  }

  // Een serverruimte verwijderen
  async removeRoom(id: number) {
    await api('/server-rooms/' + id, { method: 'DELETE' });
    await this.load();
  }

  // Een company toevoegen; Lookups laadt daarna zelf haar lijst opnieuw
  async addCompany(name: string) {
    await sendJson('POST', '/companies', { name: name });
    await this.lookups.loadCompanies();
  }

  // Heeft de company nog gebruikers of serverruimtes, dan weigert de API (409) en blijft de lijst zoals ze is
  async removeCompany(id: number) {
    await api('/companies/' + id, { method: 'DELETE' });
    await this.lookups.loadCompanies();
  }

  // Na het uitloggen mag de volgende gebruiker deze gegevens niet meer zien
  clear() {
    this.datacenters.set([]);
    this.loadError.set('');
  }
}
