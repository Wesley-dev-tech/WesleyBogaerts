import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBan, faCircleCheck, faCircleExclamation, faFloppyDisk, faTrash, faUnlock, faXmark } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerStore } from '../services/badgeowner-store';
import { BadgeownerEdit } from '../services/badgeowner-edit';

// Venster Bekijken, de voet (enkel voor NOC en superadmin): links de melding op een vaste plaats, rechts de knoppen
// Blokkeren of Deblokkeren, Verwijderen en Opslaan. Verwijderen vraagt eerst een bevestiging op dezelfde plaats.
// Opslaan bewaart de delen Persoon en Badge samen in 1 keer.
@Component({
  selector: 'app-badgeowner-foot',
  imports: [FaIconComponent],
  template: `
    @if (store.detail(); as detail) {
      <footer class="dialog-foot">
        <p class="message" role="status" [class.error]="edit.failed() && !confirming()">
          @if (confirming()) {
            <fa-icon [icon]="faTrash" /> Deze badgeowner verwijderen?
          } @else if (edit.message()) {
            <fa-icon [icon]="edit.failed() ? faCircleExclamation : faCircleCheck" /> {{ edit.message() }}
          }
        </p>
        @if (confirming()) {
          <button type="button" class="btn btn-danger-outline" (click)="remove()"
                  [disabled]="sending()" [title]="sending() ? 'Bezig met verwijderen' : ''">
            <fa-icon [icon]="faTrash" /> Ja, verwijderen
          </button>
          <button type="button" class="btn btn-outline" (click)="confirming.set(false)"
                  [disabled]="sending()" [title]="sending() ? 'Bezig met verwijderen' : ''">
            <fa-icon [icon]="faXmark" /> Annuleren
          </button>
        } @else {
          <button type="button" class="btn btn-danger-outline" (click)="toggleBlocked()"
                  [disabled]="sending()" [title]="sending() ? 'Bezig met opslaan' : ''">
            <fa-icon [icon]="detail.blocked === 1 ? faUnlock : faBan" />
            @if (detail.blocked === 1) { Deblokkeren } @else { Blokkeren }
          </button>
          <button type="button" class="btn btn-danger-outline" (click)="confirming.set(true)"
                  [disabled]="sending()" [title]="sending() ? 'Bezig met opslaan' : ''">
            <fa-icon [icon]="faTrash" /> Verwijderen
          </button>
          <button type="button" class="btn btn-primary" (click)="save()" [disabled]="edit.invalid() || sending()"
                  [title]="sending() ? 'Bezig met opslaan' : edit.invalid() ? 'Vul alle velden van Persoon en Badge correct in' : ''">
            <fa-icon [icon]="faFloppyDisk" /> Opslaan
          </button>
        }
      </footer>
    }
  `,
  styles: [`
    /* De melding heeft een vaste plaats en een vaste hoogte: de voet wordt nooit groter als ze verschijnt */
    .dialog-foot .message {
      display: flex; align-items: center; gap: var(--space-2); min-height: var(--space-5); margin: 0 auto 0 0;
    }
    .message.error { color: var(--color-danger); }
    /* Gsm: de melding op een eigen regel in het midden, boven de knoppen */
    @media (max-width: 767.98px) {
      .dialog-foot .message { justify-content: center; margin: 0; }
    }
  `]
})
export class BadgeownerFoot {
  store = inject(BadgeownerStore);
  edit = inject(BadgeownerEdit);
  private router = inject(Router);

  faBan = faBan;
  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  faFloppyDisk = faFloppyDisk;
  faTrash = faTrash;
  faUnlock = faUnlock;
  faXmark = faXmark;

  confirming = signal(false);   // true: de vraag "Deze badgeowner verwijderen?" staat er
  sending = signal(false);      // true: er loopt een vraag naar de server, de knoppen staan uit

  // Persoon en Badge samen opslaan. De API wil altijd alles: geblokkeerd blijft zoals het nu op de server staat.
  async save() {
    const detail = this.store.detail();
    if (detail === null || this.edit.invalid()) {
      return;
    }
    const values = this.edit.model();
    this.sending.set(true);
    this.edit.say('');
    try {
      await this.store.update(detail.id, {
        email: values.email.trim(), firstName: values.firstName.trim(), lastName: values.lastName.trim(),
        phone: values.phone.trim(), badgeNumber: Number(values.badgeNumber), type: values.type,
        validFrom: values.validFrom, validUntil: values.type === 'temporary' ? values.validUntil : null,
        blocked: detail.blocked === 1
      });
      this.edit.say('Opgeslagen');
    } catch (error) {
      this.edit.fail((error as Error).message);   // bv. "Dit badgenummer is al in gebruik"
    }
    this.sending.set(false);
  }

  // Blokkeren of deblokkeren: dezelfde gegevens als nu op de server, enkel blocked omgedraaid
  async toggleBlocked() {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }
    this.sending.set(true);
    this.edit.say('');
    try {
      await this.store.update(detail.id, {
        email: detail.email, firstName: detail.firstName, lastName: detail.lastName, phone: detail.phone ?? '',
        badgeNumber: detail.badgeNumber, type: detail.type, validFrom: detail.validFrom, validUntil: detail.validUntil,
        blocked: detail.blocked !== 1
      });
      this.edit.say(detail.blocked === 1 ? 'Gedeblokkeerd' : 'Geblokkeerd');
    } catch (error) {
      this.edit.fail((error as Error).message);
    }
    this.sending.set(false);
  }

  // Verwijderen na de bevestiging; daarna sluit het venster en staat de badgeowner niet meer in de lijst
  async remove() {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }
    this.sending.set(true);
    try {
      await this.store.remove(detail.id);
      this.router.navigate(['/badgeowners']);
    } catch (error) {
      this.confirming.set(false);
      this.edit.fail((error as Error).message);
    }
    this.sending.set(false);
  }
}
