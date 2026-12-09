import { Service, computed, inject, signal } from '@angular/core';
import { api, sendJson } from './api';
import { Datacenter } from '../models/datacenter';
import { Hall } from '../models/hall';
import { HallServerRoom } from '../models/hall-server-room';
import { Company } from '../models/company';
import { Lookups } from './lookups';

// Op naam sorteren, zoals de API de lijsten ook stuurt
function byName<T extends { name: string }>(list: T[]) {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

// De datacenters met hun zalen en serverruimtes en de companies (enkel superadmin). Eerst de server, dan de signal.
@Service()
export class InfrastructureStore {
  // De companies zelf staan in Lookups: de keuzelijsten op de andere pagina's lezen dezelfde signal
  private lookups = inject(Lookups);

  datacenters = signal<Datacenter[]>([]);

  // Hoeveel datacenters, zalen, serverruimtes en companies er in totaal zijn, voor de tegels
  counts = computed(() => {
    const halls = this.datacenters().flatMap(item => item.halls);
    return {
      datacenters: this.datacenters().length,
      halls: halls.length,
      rooms: halls.reduce((total, hall) => total + hall.rooms.length, 0),
      companies: this.lookups.companies().length,
    };
  });

  // De foutmelding van het laden (bv. de server is niet bereikbaar), getoond in de kop van het kader
  loadError = signal('');

  // De lijst ophalen voor de polling. Ze komt nog niet in de signal: de pagina beslist of het antwoord nog nodig is.
  async fetchAll(): Promise<Datacenter[]> {
    return await api('/datacenters');
  }

  // Een datacenter toevoegen: de lijst blijft op naam gesorteerd
  async addDatacenter(name: string, city: string) {
    const created: Datacenter = await sendJson('POST', '/datacenters', { name: name, city: city });
    this.datacenters.update(list => byName([...list, created]));
  }

  // Heeft het datacenter nog zalen, dan weigert de API (409) en blijft de lijst zoals ze is
  async removeDatacenter(id: number) {
    await api('/datacenters/' + id, { method: 'DELETE' });
    this.datacenters.update(list => list.filter(item => item.id !== id));
  }

  // Een zaal toevoegen in 1 datacenter
  async addHall(datacenterId: number, name: string) {
    const created: Hall = await sendJson('POST', '/datacenters/' + datacenterId + '/halls', { name: name });
    this.changeHalls(datacenterId, halls => byName([...halls, created]));
  }

  // Heeft de zaal nog serverruimtes, dan weigert de API (409)
  async removeHall(hall: Hall) {
    await api('/halls/' + hall.id, { method: 'DELETE' });
    this.changeHalls(hall.datacenterId, halls => halls.filter(item => item.id !== hall.id));
  }

  // Een serverruimte toevoegen in 1 zaal, voor 1 company
  async addRoom(hall: Hall, name: string, companyId: number) {
    const created: HallServerRoom = await sendJson('POST', '/halls/' + hall.id + '/server-rooms', { name: name, companyId: companyId });
    this.changeHalls(hall.datacenterId, halls => halls.map(item =>
      item.id === hall.id ? { ...item, rooms: byName([...item.rooms, created]) } : item));
  }

  // Heeft een badge nog toegang tot de ruimte, dan weigert de API (409)
  async removeRoom(hall: Hall, roomId: number) {
    await api('/server-rooms/' + roomId, { method: 'DELETE' });
    this.changeHalls(hall.datacenterId, halls => halls.map(item =>
      item.id === hall.id ? { ...item, rooms: item.rooms.filter(room => room.id !== roomId) } : item));
  }

  // Een company toevoegen: de lijst in Lookups blijft op naam gesorteerd
  async addCompany(name: string) {
    const created: Company = await sendJson('POST', '/companies', { name: name });
    this.lookups.companies.update(list => byName([...list, created]));
  }

  // Heeft de company nog gebruikers of serverruimtes, dan weigert de API (409) en blijft de lijst zoals ze is
  async removeCompany(id: number) {
    await api('/companies/' + id, { method: 'DELETE' });
    this.lookups.companies.update(list => list.filter(item => item.id !== id));
  }

  // De zalen van 1 datacenter vervangen door een aangepaste lijst
  private changeHalls(datacenterId: number, change: (halls: Hall[]) => Hall[]) {
    this.datacenters.update(list => list.map(item =>
      item.id === datacenterId ? { ...item, halls: change(item.halls) } : item));
  }

  // Na het uitloggen mag de volgende gebruiker deze gegevens niet meer zien
  clear() {
    this.datacenters.set([]);
    this.loadError.set('');
  }
}
