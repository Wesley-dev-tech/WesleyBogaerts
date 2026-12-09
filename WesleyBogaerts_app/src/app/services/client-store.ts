import { Service, inject, signal } from '@angular/core';
import { api, sendJson } from './api';
import { Auth } from './auth';
import { Client } from '../models/client';
import { NewClient } from '../models/new-client';
import { ClientUpdate } from '../models/client-update';

// De clients uit de API (enkel NOC en superadmin). Zoals BadgeownerStore: eerst de server, dan de signal.
@Service()
export class ClientStore {
  private auth = inject(Auth);

  clients = signal<Client[]>([]);

  // De melding als het laden van de lijst mislukt: de kop van het kader toont ze
  loadError = signal('');

  // De lijst ophalen en in de signal zetten, ook bij de polling. Het antwoord komt enkel in de signal
  // als de gebruiker nog ingelogd is; de vorige melding verdwijnt dan.
  async load() {
    const clients: Client[] = await api('/clients');
    if (this.auth.isLoggedIn()) {
      this.clients.set(clients);
      this.loadError.set('');
    }
  }

  // Het laden mislukte: de melding voor de kop van het kader
  fail(text: string) {
    this.loadError.set(text);
  }

  // Eerst aanmaken op de server, dan de nieuwe client achteraan in de lijst zetten
  async create(data: NewClient) {
    const created: Client = await sendJson('POST', '/clients', data);
    this.clients.update(list => [...list, created]);
    return created;
  }

  // Wijzigen op de server en de client in de lijst vervangen door het antwoord
  async update(id: number, data: ClientUpdate) {
    const updated: Client = await sendJson('PUT', '/clients/' + id, data);
    this.clients.update(list => list.map(item => item.id === updated.id ? updated : item));
    return updated;
  }

  // Verwijderen op de server en pas daarna uit de lijst halen: weigert de server, dan klopt de lijst nog
  async remove(id: number) {
    await api('/clients/' + id, { method: 'DELETE' });
    this.clients.update(list => list.filter(item => item.id !== id));
  }

  // Na het uitloggen mag de volgende gebruiker deze clients niet meer zien
  clear() {
    this.clients.set([]);
    this.loadError.set('');
  }
}
