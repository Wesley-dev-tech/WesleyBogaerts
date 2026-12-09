import { Service, signal } from '@angular/core';
import { api } from './api';
import { Company } from '../models/company';
import { ServerRoom } from '../models/server-room';

// De lijsten voor de keuzelijsten in de formulieren: de companies en de serverruimtes, opgehaald uit de API
@Service()
export class Lookups {
  companies = signal<Company[]>([]);
  rooms = signal<ServerRoom[]>([]);

  // Telt de vragen naar ruimtes: een trager antwoord op een oudere vraag (andere company) negeren we
  private roomsRequest = 0;

  // Alle companies (enkel NOC en superadmin)
  async loadCompanies() {
    const companies = await api('/companies');
    this.companies.set(companies);
  }

  // De serverruimtes van 1 company. Een client krijgt van de API altijd enkel die van zijn eigen company (null).
  async loadRooms(companyId: number | null) {
    const request = ++this.roomsRequest;
    this.rooms.set([]);
    const path = companyId === null ? '/server-rooms' : '/server-rooms?companyId=' + companyId;
    const rooms = await api(path);
    if (request === this.roomsRequest) {
      this.rooms.set(rooms);
    }
  }

  // Geen company gekozen: geen ruimtes
  clearRooms() {
    this.roomsRequest++;
    this.rooms.set([]);
  }

  // Na het uitloggen mag de volgende gebruiker deze lijsten niet meer zien
  clear() {
    this.companies.set([]);
    this.clearRooms();
  }
}
