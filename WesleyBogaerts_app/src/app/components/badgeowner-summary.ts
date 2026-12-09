import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBan, faCircleExclamation, faList, faTrash, faUnlock, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { statusIcon } from '../services/badge-format';

// Het zwevende kader op de band van de detailpagina: de naam, company en status van de badgeowner.
// NOC en superadmin kunnen hier blokkeren, deblokkeren en verwijderen (verwijderen vraagt eerst een bevestiging).
@Component({
  selector: 'app-badgeowner-summary',
  imports: [RouterLink, FaIconComponent],
  template: `
    @if (store.detail(); as detail) {
      <section class="panel summary">
        <h1 class="panel-title">
          <span class="line-icon line-icon-user" aria-hidden="true"></span> {{ detail.firstName }} {{ detail.lastName }}
        </h1>
        <ul class="info-rows">
          <li><span class="label">Company</span><span class="value">{{ detail.companyName }}</span></li>
          <li>
            <span class="label">Status</span>
            <span class="value" [class.blocked]="detail.status === 'Geblokkeerd'">
              <fa-icon [icon]="statusIcon(detail.status)" /> {{ detail.status }}
            </span>
          </li>
        </ul>

        @if (errorMessage()) {
          <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
        }

        <div class="buttons">
          @if (canManage()) {
            @if (confirming()) {
              <button type="button" class="btn btn-danger-outline" (click)="remove()"
                      [disabled]="sending()" [title]="sending() ? 'Bezig met verwijderen' : ''">
                <fa-icon [icon]="faTrash" />
                @if (sending()) { Bezig met verwijderen } @else { Ja, verwijderen }
              </button>
              <button type="button" class="btn btn-outline" (click)="confirming.set(false)"
                      [disabled]="sending()" [title]="sending() ? 'Bezig met verwijderen' : ''">
                <fa-icon [icon]="faXmark" /> Annuleren
              </button>
            } @else {
              <button type="button" class="btn btn-danger-outline" (click)="toggleBlocked()"
                      [disabled]="sending()" [title]="sending() ? 'Bezig met opslaan' : ''">
                <fa-icon [icon]="detail.blocked === 1 ? faUnlock : faBan" />
                @if (sending()) { Bezig met opslaan } @else if (detail.blocked === 1) { Deblokkeren } @else { Blokkeren }
              </button>
              <button type="button" class="btn btn-danger-outline" (click)="confirming.set(true)"
                      [disabled]="sending()" [title]="sending() ? 'Bezig met opslaan' : ''">
                <fa-icon [icon]="faTrash" /> Verwijderen
              </button>
            }
          }
          <!-- Iedereen kan terug naar de lijst; past het niet meer op de regel, dan komt deze knop eronder -->
          <a class="btn btn-outline" routerLink="/badgeowners"><fa-icon [icon]="faList" /> Terug naar de lijst</a>
        </div>
      </section>
    }
  `,
  styles: [`
    /* Even breed als de begroeting op Mijn profiel, zodat het kader nooit over de plattegronden valt */
    .summary { position: relative; width: 26rem; max-width: 100%; }
    .summary .panel-title { font-size: 2rem; }
    .blocked fa-icon { color: var(--color-danger); }
    .form-error { margin: var(--space-3) 0 0; white-space: nowrap; }
    .buttons { display: flex; flex-wrap: wrap; gap: var(--space-3); margin-top: var(--space-4); }
    /* Gsm en tablet: het kader over de hele breedte, de knoppen in het midden */
    @media (max-width: 1023.98px) {
      .summary { width: 100%; min-width: 0; }
      .summary .panel-title { font-size: var(--text-2xl); }
      .buttons { justify-content: center; }
    }
  `]
})
export class BadgeownerSummary {
  store = inject(BadgeownerStore);
  private auth = inject(Auth);
  private router = inject(Router);

  faBan = faBan;
  faCircleExclamation = faCircleExclamation;
  faList = faList;
  faTrash = faTrash;
  faUnlock = faUnlock;
  faXmark = faXmark;

  // De gedeelde functie uit badge-format.ts, zodat de template ze kan gebruiken
  statusIcon = statusIcon;

  // Enkel NOC en superadmin mogen blokkeren en verwijderen
  canManage = this.auth.canManageBadgeowners;

  confirming = signal(false);
  errorMessage = signal('');
  sending = signal(false);

  // Zelfde gegevens als nu op de server, enkel blocked omgedraaid
  async toggleBlocked() {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }

    this.sending.set(true);
    this.errorMessage.set('');

    try {
      await this.store.update(detail.id, {
        email: detail.email,
        firstName: detail.firstName,
        lastName: detail.lastName,
        phone: detail.phone ?? '',
        badgeNumber: detail.badgeNumber,
        type: detail.type,
        validFrom: detail.validFrom,
        validUntil: detail.validUntil,
        blocked: detail.blocked !== 1
      });
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }

    this.sending.set(false);
  }

  async remove() {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }

    this.sending.set(true);
    this.errorMessage.set('');

    try {
      await this.store.remove(detail.id);
      this.router.navigate(['/badgeowners']);
    } catch (error) {
      this.errorMessage.set((error as Error).message);
    }

    this.sending.set(false);
  }
}
