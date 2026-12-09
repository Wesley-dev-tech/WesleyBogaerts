import { Service, computed, inject, signal } from '@angular/core';
import { ClientStore } from './client-store';
import { Client } from '../models/client';
import { ClientCompany } from '../models/client-company';

// Het filter op de pagina Clients: zoeken op naam, e-mail of company en kiezen uit 1 company.
// Ook de pagina staat hier, zodat een filterwijziging altijd terug naar pagina 1 gaat.
@Service()
export class ClientFilter {
  private store = inject(ClientStore);

  search = signal('');
  companyId = signal('');   // leeg: alle companies
  page = signal(1);
  // Zoveel rijen passen er op het scherm; de pagina meet dit en geeft het door met setFitSize
  fitSize = signal(10);
  // Het aantal rijen per pagina dat de gebruiker kiest bij de paginering; 0 betekent automatisch
  chosenSize = signal(0);
  // Het aantal rijen per pagina: de keuze van de gebruiker, of anders zoveel als er op het scherm passen
  pageSize = computed(() => this.chosenSize() === 0 ? this.fitSize() : this.chosenSize());

  // De companies met minstens 1 client, op naam gesorteerd
  companies = computed(() => {
    const found = new Map<number, string>();
    for (const client of this.store.clients()) {
      found.set(client.companyId, client.companyName);
    }
    const list: ClientCompany[] = [...found].map(([id, name]) => ({ id, name }));
    return list.sort((a, b) => a.name.localeCompare(b.name));
  });

  // De clients die bij het filter passen; hoofdletters tellen niet mee
  filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    const companyId = this.companyId();
    return this.store.clients().filter(client => {
      const inCompany = companyId === '' || String(client.companyId) === companyId;
      const words = `${client.firstName} ${client.lastName} ${client.email} ${client.companyName}`.toLowerCase();
      return inCompany && words.includes(text);
    });
  });

  // Het aantal pagina's, minstens 1
  pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));

  // Wordt de lijst korter door het pollen, dan tonen we de laatste pagina die nog bestaat
  currentPage = computed(() => Math.min(this.page(), this.pageCount()));

  // De nummers van alle pagina's, voor de knoppen van de paginering
  pages = computed(() => Array.from({ length: this.pageCount() }, (_, index) => index + 1));

  // Het nummer van de eerste en de laatste rij op deze pagina; 0 als de lijst leeg is
  from = computed(() => this.filtered().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1);
  to = computed(() => Math.min(this.currentPage() * this.pageSize(), this.filtered().length));

  // De clients van de pagina die je ziet
  visible = computed((): Client[] => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filtered().slice(start, start + this.pageSize());
  });

  // Naar een andere pagina van de lijst: de knoppen van de paginering
  goTo(page: number) {
    this.page.set(page);
  }

  // Zoveel rijen passen er op het scherm: de pagina meet dit bij het openen en als het venster van grootte verandert
  setFitSize(rows: number) {
    this.fitSize.set(rows);
  }

  // Een nieuwe zoektekst; de lijst is dan anders, dus terug naar pagina 1
  setSearch(text: string) {
    this.search.set(text);
    this.page.set(1);
  }

  // Filteren op 1 company (leeg is alle companies), ook terug naar pagina 1
  setCompany(companyId: string) {
    this.companyId.set(companyId);
    this.page.set(1);
  }

  // Bij het uitloggen: de volgende gebruiker begint zonder filter op pagina 1
  clear() {
    this.search.set('');
    this.companyId.set('');
    this.page.set(1);
  }

  // Een ander aantal rijen per pagina kiezen brengt je terug naar pagina 1
  setPageSize(value: string) {
    this.chosenSize.set(Number(value));
    this.page.set(1);
  }
}
