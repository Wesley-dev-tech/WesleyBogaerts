import { Service, computed, inject, signal } from '@angular/core';
import { BadgeownerStore } from './badgeowner-store';
import { BadgeStatus } from '../models/own-badge';

// De filters op de lijst met badgeowners en de pagina die je bekijkt.
// Een lege tekst betekent: niet filteren op dit veld.
@Service()
export class BadgeownerFilter {
  private store = inject(BadgeownerStore);

  search = signal('');
  status = signal<BadgeStatus | ''>('');
  company = signal('');
  page = signal(1);
  // De foutmelding van het laden van de lijst: de pagina meldt ze met fail, het kader van de lijst toont ze
  errorMessage = signal('');
  // Zoveel rijen passen er op het scherm; de pagina meet dit en geeft het door met setFitSize
  fitSize = signal(10);
  // Het aantal rijen per pagina dat de gebruiker kiest bij de paginering; 0 betekent automatisch
  chosenSize = signal(0);
  // Het aantal rijen per pagina: de keuze van de gebruiker, of anders zoveel als er op het scherm passen
  pageSize = computed(() => this.chosenSize() === 0 ? this.fitSize() : this.chosenSize());

  // De companies die in de lijst voorkomen, alfabetisch
  companies = computed(() => [...new Set(this.store.badgeowners().map(owner => owner.companyName))].sort());

  // Het aantal badgeowners per status, altijd uit de volledige lijst
  counts = computed(() => {
    const list = this.store.badgeowners();
    return {
      active: list.filter(owner => owner.status === 'Actief').length,
      notYet: list.filter(owner => owner.status === 'Nog niet geldig').length,
      expired: list.filter(owner => owner.status === 'Verlopen').length,
      blocked: list.filter(owner => owner.status === 'Geblokkeerd').length
    };
  });

  // De badgeowners die aan alle filters voldoen. Zoeken negeert hoofdletters.
  filtered = computed(() => {
    const text = this.search().trim().toLowerCase();
    return this.store.badgeowners().filter(owner =>
      (this.status() === '' || owner.status === this.status()) &&
      (this.company() === '' || owner.companyName === this.company()) &&
      (text === '' || (owner.firstName + ' ' + owner.lastName + ' ' + owner.badgeNumber + ' ' + owner.companyName).toLowerCase().includes(text))
    );
  });

  // Het aantal pagina's, minstens 1
  pageCount = computed(() => Math.max(1, Math.ceil(this.filtered().length / this.pageSize())));

  // Wordt de lijst korter door het pollen of passen er meer rijen op het scherm, dan tonen we de laatste pagina die nog bestaat
  currentPage = computed(() => Math.min(this.page(), this.pageCount()));

  visible = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filtered().slice(start, start + this.pageSize());
  });

  // De nummers van alle pagina's, voor de knoppen van de paginering
  pages = computed(() => Array.from({ length: this.pageCount() }, (_, index) => index + 1));

  // Het nummer van de eerste en de laatste rij op deze pagina; 0 als de lijst leeg is
  from = computed(() => this.filtered().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1);
  to = computed(() => Math.min(this.currentPage() * this.pageSize(), this.filtered().length));

  // Een filter wijzigen brengt je terug naar pagina 1
  setSearch(value: string) {
    this.search.set(value);
    this.page.set(1);
  }

  // De status komt als tekst uit de keuzelijst, vandaar "as"; ook dit filter gaat terug naar pagina 1
  setStatus(value: string) {
    this.status.set(value as BadgeStatus | '');
    this.page.set(1);
  }

  // Filteren op company, ook terug naar pagina 1
  setCompany(value: string) {
    this.company.set(value);
    this.page.set(1);
  }

  // Naar een andere pagina van de lijst gaan
  goTo(page: number) {
    this.page.set(page);
  }

  // Onthouden hoeveel rijen er op het scherm passen
  setFitSize(rows: number) {
    this.fitSize.set(rows);
  }

  // De fout van het laden tonen in het kader van de lijst
  fail(text: string) {
    this.errorMessage.set(text);
  }

  // De fout van het laden weghalen
  clearError() {
    this.errorMessage.set('');
  }

  // Na het uitloggen begint de volgende gebruiker zonder filters
  clear() {
    this.search.set('');
    this.status.set('');
    this.company.set('');
    this.page.set(1);
  }

  // Een ander aantal rijen per pagina kiezen brengt je terug naar pagina 1
  setPageSize(value: string) {
    this.chosenSize.set(Number(value));
    this.page.set(1);
  }
}
