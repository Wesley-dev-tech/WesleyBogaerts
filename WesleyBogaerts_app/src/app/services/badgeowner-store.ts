import { Service, inject, signal } from '@angular/core';
import { api, sendJson } from './api';
import { Auth } from './auth';
import { Badgeowner } from '../models/badgeowner';
import { BadgeownerDetail } from '../models/badgeowner-detail';
import { NewBadgeowner } from '../models/new-badgeowner';
import { BadgeownerUpdate } from '../models/badgeowner-update';
import { Room } from '../models/room';

// De badgeowners uit de API. Zoals de TodoStore in de cursus: eerst de server, dan de signal.
@Service()
export class BadgeownerStore {
  private auth = inject(Auth);

  badgeowners = signal<Badgeowner[]>([]);
  detail = signal<BadgeownerDetail | null>(null);   // de badgeowner in het venster Bekijken
  private openId = 0;                               // het id van de badgeowner waarvan het venster open staat (0: geen)

  // De lijst ophalen en in de signal zetten. Is de gebruiker intussen uitgelogd, dan verandert er niets.
  async load() {
    const list: Badgeowner[] = await api('/badgeowners');
    if (this.auth.isLoggedIn()) {
      this.badgeowners.set(list);
    }
  }

  // Het venster van een badgeowner gaat open: de vorige badgeowner verdwijnt tot de nieuwe geladen is
  open(id: number) {
    this.openId = id;
    this.detail.set(null);
  }

  // Het venster gaat dicht: een antwoord dat nog onderweg is, verandert niets meer
  close() {
    this.openId = 0;
  }

  // 1 badgeowner ophalen en in de signal zetten, enkel als zijn venster nog open staat en de gebruiker nog ingelogd is
  async loadOne(id: number) {
    const detail: BadgeownerDetail = await api('/badgeowners/' + id);
    if (id === this.openId && this.auth.isLoggedIn()) {
      this.detail.set(detail);
    }
  }

  // Eerst aanmaken op de server, dan toevoegen aan de lijst; geeft de nieuwe badgeowner terug
  async create(data: NewBadgeowner) {
    const created: BadgeownerDetail = await sendJson('POST', '/badgeowners', data);
    this.badgeowners.update(list => [...list, created]);
    return created;
  }

  // Wijzigen op de server en dan het antwoord in het detail en in de lijst zetten
  async update(id: number, data: BadgeownerUpdate) {
    const updated: BadgeownerDetail = await sendJson('PUT', '/badgeowners/' + id, data);
    this.detail.set(updated);
    this.badgeowners.update(list => list.map(item => item.id === updated.id ? updated : item));
  }

  // Verwijderen op de server en dan uit de lijst halen; het detail bestaat niet meer
  async remove(id: number) {
    await api('/badgeowners/' + id, { method: 'DELETE' });
    this.badgeowners.update(list => list.filter(item => item.id !== id));
    this.detail.set(null);
  }

  // Een serverruimte toekennen: de API stuurt de nieuwe lijst met ruimtes terug
  async addRoom(id: number, serverRoomId: number) {
    const rooms: Room[] = await sendJson('POST', '/badgeowners/' + id + '/rooms', { serverRoomId: serverRoomId });
    this.detail.update(detail => detail === null ? null : { ...detail, rooms: rooms });
  }

  // De toegang tot een serverruimte intrekken en de ruimte uit het detail halen
  async removeRoom(id: number, serverRoomId: number) {
    await api('/badgeowners/' + id + '/rooms/' + serverRoomId, { method: 'DELETE' });
    this.detail.update(detail => detail === null ? null : { ...detail, rooms: detail.rooms.filter(room => room.id !== serverRoomId) });
  }

  // Na het uitloggen mag de volgende gebruiker deze badgeowners niet meer zien
  clear() {
    this.badgeowners.set([]);
    this.detail.set(null);
  }
}
