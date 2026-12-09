import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faCircleExclamation, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerStore } from '../services/badgeowner-store';
import { badgeNumberError, badgeRules, untilError } from '../services/badge-rules';
import { BadgeType } from '../models/own-badge';

// De badge van een badgeowner wijzigen: nummer, soort en geldigheid (enkel NOC en superadmin).
// Het formulier vult zich enkel in ngOnInit, zodat de polling de invoer van de gebruiker nooit overschrijft.
@Component({
  selector: 'app-badgeowner-badge-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="panel stack" (submit)="save($event)" novalidate>
      <h2 class="panel-title"><span class="line-icon line-icon-badge" aria-hidden="true"></span> Badge</h2>

      <div class="field">
        <label class="form-label" for="badgeNumber">Badgenummer</label>
        <input id="badgeNumber" class="form-control" inputmode="numeric" autocomplete="off" [formField]="badgeForm.badgeNumber" />
        @if (badgeForm.badgeNumber().touched() && badgeForm.badgeNumber().invalid()) {
          @for (error of badgeForm.badgeNumber().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        } @else if (badgeForm.badgeNumber().touched() && numberError()) {
          <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ numberError() }}</p>
        }
      </div>

      <div class="field">
        <label class="form-label" for="type">Soort</label>
        <select id="type" class="form-select" [formField]="badgeForm.type">
          <option value="permanent">Langdurig</option>
          <option value="temporary">Tijdelijk</option>
        </select>
      </div>

      <div class="field">
        <label class="form-label" for="validFrom">Geldig van</label>
        <input id="validFrom" class="form-control" type="date" [formField]="badgeForm.validFrom" />
        @if (badgeForm.validFrom().touched() && badgeForm.validFrom().invalid()) {
          @for (error of badgeForm.validFrom().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <!-- Een langdurige badge heeft geen einddatum: dan staat er een veld dat je enkel kan lezen -->
      <div class="field">
        <label class="form-label" for="validUntil">Geldig tot</label>
        @if (badgeModel().type === 'temporary') {
          <input id="validUntil" class="form-control" type="date" [formField]="badgeForm.validUntil" />
          @if (badgeForm.validUntil().touched() && untilError()) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ untilError() }}</p>
          }
        } @else {
          <input id="validUntil" class="form-control" readonly value="Geen einddatum" />
        }
      </div>

      @if (errorMessage()) {
        <p class="form-error"><fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }}</p>
      }
      @if (saved()) {
        <p class="form-success"><fa-icon [icon]="faCircleCheck" /> De badge is opgeslagen</p>
      }

      <div class="actions">
        <button type="submit" class="btn btn-primary" [disabled]="invalid() || sending()"
                [title]="sending() ? 'Bezig met opslaan' : invalid() ? 'Vul een badgenummer en de datums correct in' : ''">
          <fa-icon [icon]="faFloppyDisk" />
          @if (sending()) { Bezig met opslaan } @else { Opslaan }
        </button>
      </div>
    </form>
  `
})
export class BadgeownerBadgeForm implements OnInit {
  private store = inject(BadgeownerStore);

  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  faFloppyDisk = faFloppyDisk;

  // Alles als tekst, zoals de invoervelden het geven (het badgenummer wordt pas bij het opslaan een getal)
  badgeModel = signal<{ badgeNumber: string; type: BadgeType; validFrom: string; validUntil: string }>({
    badgeNumber: '', type: 'permanent', validFrom: '', validUntil: ''
  });

  // Dezelfde regels als checkBadge in de API (zie badge-rules.ts)
  badgeForm = form(this.badgeModel, (field) => {
    badgeRules(field);
  });
  numberError = computed(() => badgeNumberError(this.badgeModel().badgeNumber));
  untilError = computed(() => untilError(this.badgeModel().type, this.badgeModel().validFrom, this.badgeModel().validUntil));
  invalid = computed(() => this.badgeForm().invalid() || this.numberError() !== '' || this.untilError() !== '');

  errorMessage = signal('');
  saved = signal(false);
  sending = signal(false);

  ngOnInit() {
    const detail = this.store.detail();
    if (detail !== null) {
      this.badgeModel.set({
        badgeNumber: String(detail.badgeNumber), type: detail.type, validFrom: detail.validFrom, validUntil: detail.validUntil ?? ''
      });
    }
  }

  async save(event: Event) {
    event.preventDefault();

    const detail = this.store.detail();
    if (this.invalid() || detail === null) {
      return;
    }

    const values = this.badgeModel();
    this.sending.set(true);
    this.errorMessage.set('');
    this.saved.set(false);

    // De API wil altijd alles: de persoonlijke gegevens blijven zoals ze nu op de server staan
    try {
      await this.store.update(detail.id, {
        email: detail.email, firstName: detail.firstName, lastName: detail.lastName, phone: detail.phone ?? '',
        badgeNumber: Number(values.badgeNumber),
        type: values.type,
        validFrom: values.validFrom,
        validUntil: values.type === 'temporary' ? values.validUntil : null,
        blocked: detail.blocked === 1
      });
      this.saved.set(true);
    } catch (error) {
      this.errorMessage.set((error as Error).message);   // bv. "Dit badgenummer is al in gebruik"
    }

    this.sending.set(false);
  }
}
