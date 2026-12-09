import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBan, faBuilding, faCircleExclamation, faIdCard, faList, faTrash, faUnlock, faXmark } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerMessage } from '../services/badgeowner-message';
import { statusIcon } from '../services/badge-format';

// De werkbalk van de detailpagina: links de kerngegevens (company, badgenummer en status), rechts de knoppen.
// NOC en superadmin kunnen hier blokkeren, deblokkeren en verwijderen (verwijderen vraagt eerst een bevestiging).
// De melding (een fout of de vraag om te bevestigen) heeft een vaste plaats: op desktop tussen de gegevens en de
// knoppen, op de gsm op de plaats van de gegevens. De werkbalk verandert zo nooit van hoogte. Bestaat de badgeowner niet (meer), dan blijven enkel de fout
// en de knop terug naar de lijst over.
@Component({
  selector: 'app-badgeowner-summary',
  imports: [RouterLink, FaIconComponent],
  template: `
    @if (store.detail() || errorMessage()) {
      <section class="panel toolbar">
        <div class="info" [class.alone]="store.detail() === null">
        @if (store.detail(); as detail) {
          <ul class="figures">
            <li><fa-icon [icon]="faBuilding" /> <span class="label">Company:</span> <span class="value">{{ detail.companyName }}</span></li>
            <li><fa-icon [icon]="faIdCard" /> <span class="label">Badge:</span> <span class="value">{{ detail.badgeNumber }}</span></li>
            <li [class.blocked]="detail.status === 'Geblokkeerd'">
              <fa-icon [icon]="statusIcon(detail.status)" /> <span class="label">Status:</span> <span class="value">{{ detail.status }}</span>
            </li>
          </ul>
        }

        <p class="message" role="status" [class.error]="errorMessage() !== ''"
           [class.shown]="errorMessage() !== '' || confirming()">
          @if (errorMessage()) {
            <fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}
          } @else if (confirming()) {
            <fa-icon [icon]="faTrash" /> Deze badgeowner verwijderen?
          }
        </p>
        </div>
        <div class="actions">
          @if (canManage() && store.detail(); as detail) {
            @if (confirming()) {
              <button type="button" class="btn btn-danger-outline" (click)="remove()"
                      [disabled]="sending()" [title]="sending() ? 'Bezig met verwijderen' : ''">
                <fa-icon [icon]="faTrash" /> @if (sending()) { Bezig } @else { Ja, verwijderen }
              </button>
              <button type="button" class="btn btn-outline" (click)="confirming.set(false)"
                      [disabled]="sending()" [title]="sending() ? 'Bezig met verwijderen' : ''">
                <fa-icon [icon]="faXmark" /> Annuleren
              </button>
            } @else {
              <button type="button" class="btn btn-danger-outline" (click)="toggleBlocked()"
                      [disabled]="sending()" [title]="sending() ? 'Bezig met opslaan' : ''">
                <fa-icon [icon]="detail.blocked === 1 ? faUnlock : faBan" />
                @if (sending()) { Bezig } @else if (detail.blocked === 1) { Deblokkeren } @else { Blokkeren }
              </button>
              <button type="button" class="btn btn-danger-outline" (click)="confirming.set(true)"
                      [disabled]="sending()" [title]="sending() ? 'Bezig met opslaan' : ''">
                <fa-icon [icon]="faTrash" /> Verwijderen
              </button>
            }
          }
          <a class="btn btn-outline" routerLink="/badgeowners"><fa-icon [icon]="faList" /> Terug naar de lijst</a>
        </div>
      </section>
    }
  `,
  styles: [`
    .blocked fa-icon { color: var(--color-danger); }
    /* Op desktop staan de gegevens en de melding naast elkaar: de melding neemt de ruimte tot aan de knoppen */
    .info { display: contents; }
    .toolbar .message {
      flex: 1 1 0; min-width: 0; align-self: center; display: flex; align-items: center; gap: var(--space-2);
      margin: 0; font-size: var(--text-sm); white-space: nowrap;
    }
    .toolbar .message.error { color: var(--color-danger); }
    .toolbar .actions { margin-left: auto; }
    /* Gsm: de melding komt op de plaats van de gegevens. Zo is er geen lege regel en verschuift er niets. */
    @media (max-width: 767.98px) {
      .info { display: block; position: relative; }
      .toolbar .figures { justify-content: center; }
      .toolbar .message { display: none; }
      .toolbar .message.shown {
        display: flex; position: absolute; inset: 0; align-self: stretch; justify-content: center; background: var(--color-surface);
      }
      .alone .message.shown { position: static; }
      .toolbar .actions { margin-left: 0; flex-wrap: wrap; }
    }
  `]
})
export class BadgeownerSummary {
  store = inject(BadgeownerStore);
  private auth = inject(Auth);
  private router = inject(Router);

  faBan = faBan;
  faBuilding = faBuilding;
  faCircleExclamation = faCircleExclamation;
  faIdCard = faIdCard;
  faList = faList;
  faTrash = faTrash;
  faUnlock = faUnlock;
  faXmark = faXmark;
  // De gedeelde functie uit badge-format.ts, zodat de template ze kan gebruiken
  statusIcon = statusIcon;
  // Enkel NOC en superadmin mogen blokkeren en verwijderen
  canManage = this.auth.canManageBadgeowners;

  confirming = signal(false);
  sending = signal(false);
  // De meldingsregel, gedeeld met de pagina (zie badgeowner-message.ts)
  errorMessage = inject(BadgeownerMessage).text;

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
        email: detail.email, firstName: detail.firstName, lastName: detail.lastName, phone: detail.phone ?? '',
        badgeNumber: detail.badgeNumber, type: detail.type, validFrom: detail.validFrom, validUntil: detail.validUntil,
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
