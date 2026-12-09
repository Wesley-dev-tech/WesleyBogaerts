import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBan, faCircleCheck, faCircleExclamation, faFloppyDisk, faTrash, faUnlock, faXmark } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { BadgeownerEdit } from '../../services/badgeowner-edit';

// Venster Bekijken, de voet (enkel voor NOC en superadmin): de melding op een vaste plaats boven de knoppen
// Blokkeren of Deblokkeren, Verwijderen en Opslaan. Verwijderen vraagt eerst een bevestiging op dezelfde plaats.
// Opslaan verstuurt het formulier van het venster (save in badgeowner-dialog.ts): Persoon en Badge samen in 1 keer.
@Component({
  selector: 'app-badgeowner-foot',
  imports: [FaIconComponent],
  template: `
    @if (store.detail(); as detail) {
      <footer class="dialog-foot">
        <p class="message" role="status" [class.error]="edit.failed() && !confirming()">
          @if (confirming()) {
            <span><fa-icon [icon]="faTrash" /> Deze badgeowner verwijderen?</span>
          } @else if (edit.message()) {
            <span><fa-icon [icon]="edit.failed() ? faCircleExclamation : faCircleCheck" /> {{ edit.message() }}</span>
          }
        </p>
        @if (confirming()) {
          <button type="button" class="btn btn-danger-outline" (click)="remove()"
                  [disabled]="edit.sending()" [title]="edit.sending() ? 'Bezig met verwijderen' : ''">
            <fa-icon [icon]="faTrash" /> Ja, verwijderen
          </button>
          <button type="button" class="btn btn-outline" (click)="cancelConfirm()"
                  [disabled]="edit.sending()" [title]="edit.sending() ? 'Bezig met verwijderen' : ''">
            <fa-icon [icon]="faXmark" /> Annuleren
          </button>
        } @else {
          <button type="button" class="btn btn-danger-outline" (click)="toggleBlocked()"
                  [disabled]="edit.sending()" [title]="edit.sending() ? 'Bezig met opslaan' : ''">
            <fa-icon [icon]="detail.blocked === 1 ? faUnlock : faBan" />
            @if (detail.blocked === 1) { Deblokkeren } @else { Blokkeren }
          </button>
          <button type="button" class="btn btn-danger-outline" (click)="askConfirm()"
                  [disabled]="edit.sending()" [title]="edit.sending() ? 'Bezig met opslaan' : ''">
            <fa-icon [icon]="faTrash" /> Verwijderen
          </button>
          <button type="submit" class="btn btn-primary" [disabled]="edit.invalid() || edit.sending()"
                  [title]="edit.sending() ? 'Bezig met opslaan' : edit.invalid() ? 'Vul alle velden van Persoon en Badge correct in' : ''">
            <fa-icon [icon]="faFloppyDisk" /> Opslaan
          </button>
        }
      </footer>
    }
  `,
  styles: [`
    /* De vaste plaats van de melding boven de knoppen komt uit styles.css (.dialog-foot .message); hier enkel de kleur van een fout */
    .message.error { color: var(--color-danger); }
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

  // De knop Verwijderen: eerst de vraag tonen
  askConfirm() {
    this.confirming.set(true);
  }

  // De knop Annuleren: de vraag weer weghalen
  cancelConfirm() {
    this.confirming.set(false);
  }

  // Blokkeren of deblokkeren: dezelfde gegevens als nu op de server, enkel blocked omgedraaid
  async toggleBlocked() {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }
    this.edit.startSending();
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
    this.edit.stopSending();
  }

  // Verwijderen na de bevestiging; daarna sluit het venster en staat de badgeowner niet meer in de lijst
  async remove() {
    const detail = this.store.detail();
    if (detail === null) {
      return;
    }
    this.edit.startSending();
    try {
      await this.store.remove(detail.id);
      this.router.navigate(['/badgeowners']);
    } catch (error) {
      this.confirming.set(false);
      this.edit.fail((error as Error).message);
    }
    this.edit.stopSending();
  }
}
