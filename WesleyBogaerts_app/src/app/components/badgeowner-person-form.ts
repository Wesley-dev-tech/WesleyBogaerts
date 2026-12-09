import { Component, OnInit, inject, signal } from '@angular/core';
import { form, FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faCircleExclamation, faFloppyDisk } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerStore } from '../services/badgeowner-store';
import { personRules } from '../services/badge-rules';

// De persoonlijke gegevens van een badgeowner wijzigen (enkel NOC en superadmin).
// Het formulier vult zich enkel in ngOnInit, zodat de polling de invoer van de gebruiker nooit overschrijft.
@Component({
  selector: 'app-badgeowner-person-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="panel stack" (submit)="save($event)" novalidate>
      <div class="panel-head">
        <h2>Persoon</h2>
        <span class="count" role="status" [class.error]="errorMessage() !== ''">
          @if (errorMessage()) { <fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }} }
          @else if (saved()) { <fa-icon [icon]="faCircleCheck" /> De gegevens zijn opgeslagen }
        </span>
      </div>

      <div class="field">
        <label class="form-label" for="firstName">Voornaam</label>
        <input id="firstName" class="form-control" autocomplete="off" [formField]="personForm.firstName" />
        @if (personForm.firstName().touched() && personForm.firstName().invalid()) {
          @for (error of personForm.firstName().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="lastName">Achternaam</label>
        <input id="lastName" class="form-control" autocomplete="off" [formField]="personForm.lastName" />
        @if (personForm.lastName().touched() && personForm.lastName().invalid()) {
          @for (error of personForm.lastName().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="phone">Telefoon</label>
        <input id="phone" class="form-control" type="tel" autocomplete="off" [formField]="personForm.phone" />
        @if (personForm.phone().touched() && personForm.phone().invalid()) {
          @for (error of personForm.phone().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field wide">
        <label class="form-label" for="email">E-mail</label>
        <input id="email" class="form-control" type="email" autocomplete="off" [formField]="personForm.email" />
        @if (personForm.email().touched() && personForm.email().invalid()) {
          @for (error of personForm.email().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="actions">
        <button type="submit" class="btn btn-primary"
                [disabled]="personForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met opslaan' : personForm().invalid() ? 'Voornaam, achternaam en een geldig e-mailadres zijn verplicht' : ''">
          <fa-icon [icon]="faFloppyDisk" />
          @if (sending()) { Bezig met opslaan } @else { Opslaan }
        </button>
      </div>
    </form>
  `,
  styles: [`
    /* 3 kolommen zodat het kader laag blijft, de knop rechts in de laatste kolom, de melding in de kop.
       Dezelfde binnenmarge als het kader van een tabel, zodat alle koppen op dezelfde lijn beginnen. */
    .stack { grid-template-columns: repeat(3, minmax(0, 1fr)); padding-top: var(--space-4); padding-inline: var(--space-5); }
    .panel-head { grid-column: 1 / -1; }
    .count { display: flex; align-items: center; gap: var(--space-2); }
    .count.error { color: var(--color-danger); }
    .field .form-select { width: 100%; }
    .wide { grid-column: span 2; }
    .stack > .actions { grid-column: -2 / -1; justify-self: end; }
    /* Gsm: de velden onder elkaar, de knop in het midden; de melding ligt in de ruimte onder de kop */
    @media (max-width: 767.98px) {
      .stack { grid-template-columns: minmax(0, 1fr); padding-inline: var(--space-4); }
      .panel-head { position: relative; }
      .panel-head .count { position: absolute; top: 100%; left: 0; right: 0; height: var(--field-gap); justify-content: center; }
      .wide { grid-column: auto; }
      .stack > .actions { justify-self: center; }
    }
  `]
})
export class BadgeownerPersonForm implements OnInit {
  private store = inject(BadgeownerStore);

  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  faFloppyDisk = faFloppyDisk;

  personModel = signal({ firstName: '', lastName: '', email: '', phone: '' });

  // Dezelfde regels als checkEmail en checkPersonalData in de API
  personForm = form(this.personModel, (field) => {
    personRules(field);
  });

  errorMessage = signal('');
  saved = signal(false);
  sending = signal(false);

  ngOnInit() {
    const detail = this.store.detail();
    if (detail !== null) {
      this.personModel.set({
        firstName: detail.firstName, lastName: detail.lastName, email: detail.email, phone: detail.phone ?? ''
      });
    }
  }

  async save(event: Event) {
    event.preventDefault();
    const detail = this.store.detail();
    if (this.personForm().invalid() || detail === null) {
      return;
    }
    const values = this.personModel();
    this.sending.set(true);
    this.errorMessage.set('');
    this.saved.set(false);
    // De API wil altijd alles: de badge blijft zoals ze nu op de server staat
    try {
      await this.store.update(detail.id, {
        email: values.email.trim(),
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        phone: values.phone.trim(),
        badgeNumber: detail.badgeNumber,
        type: detail.type,
        validFrom: detail.validFrom,
        validUntil: detail.validUntil,
        blocked: detail.blocked === 1
      });
      this.saved.set(true);
    } catch (error) {
      this.errorMessage.set((error as Error).message);   // bv. "Dit e-mailadres is al in gebruik"
    }
    this.sending.set(false);
  }
}
