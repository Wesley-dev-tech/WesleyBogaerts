import { Service, signal } from '@angular/core';
import { api, sendJson } from './api';
import { Badgeowner } from '../models/badgeowner';
import { BadgeownerDetail } from '../models/badgeowner-detail';
import { NewBadgeowner } from '../models/new-badgeowner';
import { BadgeownerUpdate } from '../models/badgeowner-update';
import { Room } from '../models/room';

// De badgeowners uit de API. Zoals de TodoStore in de cursus: eerst de server, dan de signal.
@Service()
export class BadgeownerStore {
  badgeowners = signal<Badgeowner[]>([]);
  detail = signal<BadgeownerDetail | null>(null);   // de badgeowner op de detailpagina

  // De lijst en het detail ophalen voor de polling. Ze komen nog niet in de signals:
  // de pagina beslist of het antwoord nog nodig is (nog ingelogd, pagina nog open).
  async fetchAll(): Promise<Badgeowner[]> {
    return await api('/badgeowners');
  }

  async fetchDetail(id: number): Promise<BadgeownerDetail> {
    return await api('/badgeowners/' + id);
  }

  async create(data: NewBadgeowner) {
    const created: BadgeownerDetail = await sendJson('POST', '/badgeowners', data);
    this.badgeowners.update(list => [...list, created]);
    return created;
  }

  async update(id: number, data: BadgeownerUpdate) {
    const updated: BadgeownerDetail = await sendJson('PUT', '/badgeowners/' + id, data);
    this.detail.set(updated);
    this.badgeowners.update(list => list.map(item => item.id === updated.id ? updated : item));
  }

  async remove(id: number) {
    await api('/badgeowners/' + id, { method: 'DELETE' });
    this.badgeowners.update(list => list.filter(item => item.id !== id));
    this.detail.set(null);
  }

  // Toegang geven tot een serverruimte: de API stuurt de nieuwe lijst met ruimtes terug
  async addRoom(id: number, serverRoomId: number) {
    const rooms: Room[] = await sendJson('POST', '/badgeowners/' + id + '/rooms', { serverRoomId: serverRoomId });
    this.detail.update(detail => detail === null ? null : { ...detail, rooms: rooms });
  }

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
