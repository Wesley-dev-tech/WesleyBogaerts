import { Component, inject, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Nieuwe badgeowner, kader Persoon: 5 velden in 3 kolommen, net als het kader Badge ernaast
@Component({
  selector: 'app-new-person-panel',
  imports: [FormField, FaIconComponent],
  template: `
    <section class="panel stack">
      <div class="panel-head"><h2>Persoon</h2></div>

      <div class="field">
        <label class="form-label" for="firstName">Voornaam</label>
        <input id="firstName" class="form-control" autocomplete="off" [formField]="badgeownerForm.firstName" />
        @if (badgeownerForm.firstName().touched() && badgeownerForm.firstName().invalid()) {
          @for (error of badgeownerForm.firstName().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="lastName">Achternaam</label>
        <input id="lastName" class="form-control" autocomplete="off" [formField]="badgeownerForm.lastName" />
        @if (badgeownerForm.lastName().touched() && badgeownerForm.lastName().invalid()) {
          @for (error of badgeownerForm.lastName().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="phone">Telefoon</label>
        <input id="phone" class="form-control" type="tel" autocomplete="off" [formField]="badgeownerForm.phone" />
        @if (badgeownerForm.phone().touched() && badgeownerForm.phone().invalid()) {
          @for (error of badgeownerForm.phone().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field wide">
        <label class="form-label" for="email">E-mail</label>
        <input id="email" class="form-control" type="email" autocomplete="off" [formField]="badgeownerForm.email" />
        @if (badgeownerForm.email().touched() && badgeownerForm.email().invalid()) {
          @for (error of badgeownerForm.email().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="password">Wachtwoord</label>
        <div class="password-field">
          <input id="password" class="form-control" [type]="showPassword() ? 'text' : 'password'"
                 autocomplete="new-password" [formField]="badgeownerForm.password" />
          <button type="button" class="eye" [attr.aria-pressed]="showPassword()"
                  [title]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  [attr.aria-label]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  (click)="showPassword.set(!showPassword())">
            <fa-icon [icon]="showPassword() ? faEyeSlash : faEye" />
          </button>
        </div>
        @if (badgeownerForm.password().touched() && badgeownerForm.password().invalid()) {
          @for (error of badgeownerForm.password().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>
    </section>
  `,
  styles: [`
    /* De velden in 3 kolommen zodat het kader laag blijft, op de gsm onder elkaar.
       Dezelfde binnenmarge als het kader van een tabel, zodat alle koppen op dezelfde lijn beginnen. */
    .stack { grid-template-columns: repeat(3, minmax(0, 1fr)); padding-top: var(--space-4); padding-inline: var(--space-5); }
    .panel-head { grid-column: 1 / -1; }
    .field .form-select { width: 100%; }
    .wide { grid-column: span 2; }
    @media (max-width: 767.98px) {
      .stack { grid-template-columns: minmax(0, 1fr); padding-inline: var(--space-4); }
      .wide { grid-column: auto; }
    }
  `]
})
export class NewPersonPanel {
  private draft = inject(NewBadgeownerDraft);

  badgeownerForm = this.draft.badgeownerForm;

  faCircleExclamation = faCircleExclamation;
  faEye = faEye;
  faEyeSlash = faEyeSlash;

  showPassword = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld
}
