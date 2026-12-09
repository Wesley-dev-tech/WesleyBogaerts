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

  // Het datacenter en de zaal die de gebruiker opende (null: nog niets gekozen)
  selectedDatacenterId = signal<number | null>(null);
  selectedHallId = signal<number | null>(null);

  // Het datacenter dat open staat: het gekozen, of anders het eerste. Zo staan de zalen er altijd.
  datacenter = computed(() => {
    const list = this.datacenters();
    return list.find(item => item.id === this.selectedDatacenterId()) ?? list[0] ?? null;
  });

  // De zaal die open staat in dat datacenter: de gekozen, of anders de eerste
  hall = computed(() => {
    const halls = this.datacenter()?.halls ?? [];
    return halls.find(item => item.id === this.selectedHallId()) ?? halls[0] ?? null;
  });

  // Hoeveel datacenters, zalen en serverruimtes er in totaal zijn, voor de tegels
  counts = computed(() => {
    const halls = this.datacenters().flatMap(item => item.halls);
    return {
      datacenters: this.datacenters().length,
      halls: halls.length,
      rooms: halls.reduce((total, hall) => total + hall.rooms.length, 0),
    };
  });

  // De laatste foutmelding van de API bij toevoegen of verwijderen (bv. 409), per kader:
  // ze staat in de kop van het kader waar ze bij hoort, op de plaats van het aantal
  companyError = signal('');
  datacenterError = signal('');
  hallError = signal('');
  roomError = signal('');

  // De foutmelding van de polling (bv. de server is niet bereikbaar), getoond in de kop van het kader Datacenters
  loadError = signal('');

  // De lijst ophalen voor de polling. Ze komt nog niet in de signal: de pagina beslist of het antwoord nog nodig is.
  async fetchAll(): Promise<Datacenter[]> {
    return await api('/datacenters');
  }

  async addDatacenter(name: string, city: string) {
    const created: Datacenter = await sendJson('POST', '/datacenters', { name: name, city: city });
    this.datacenters.update(list => byName([...list, created]));
    this.selectedDatacenterId.set(created.id);
  }

  async removeDatacenter(id: number) {
    await api('/datacenters/' + id, { method: 'DELETE' });
    this.datacenters.update(list => list.filter(item => item.id !== id));
  }

  async addHall(datacenterId: number, name: string) {
    const created: Hall = await sendJson('POST', '/datacenters/' + datacenterId + '/halls', { name: name });
    this.changeHalls(datacenterId, halls => byName([...halls, created]));
    this.selectedHallId.set(created.id);
  }

  async removeHall(hall: Hall) {
    await api('/halls/' + hall.id, { method: 'DELETE' });
    this.changeHalls(hall.datacenterId, halls => halls.filter(item => item.id !== hall.id));
  }

  async addRoom(hall: Hall, name: string, companyId: number) {
    const created: HallServerRoom = await sendJson('POST', '/halls/' + hall.id + '/server-rooms', { name: name, companyId: companyId });
    this.changeHalls(hall.datacenterId, halls => halls.map(item =>
      item.id === hall.id ? { ...item, rooms: byName([...item.rooms, created]) } : item));
  }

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

  // Alle meldingen weg, bv. bij een nieuw bezoek aan de pagina
  clearErrors() {
    this.companyError.set('');
    this.datacenterError.set('');
    this.hallError.set('');
    this.roomError.set('');
    this.loadError.set('');
  }

  // Na het uitloggen mag de volgende gebruiker deze gegevens niet meer zien
  clear() {
    this.datacenters.set([]);
    this.selectedDatacenterId.set(null);
    this.selectedHallId.set(null);
    this.clearErrors();
  }
}
