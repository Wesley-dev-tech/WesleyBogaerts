import { Component, inject, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { NewBadgeownerDraft } from '../services/new-badgeowner-draft';

// Venster Nieuwe badgeowner, deel Persoon: 5 velden in 3 kolommen (het formulier staat in NewBadgeownerDraft)
@Component({
  selector: 'app-new-person-panel',
  imports: [FormField, FaIconComponent],
  template: `
    <section class="dialog-section">
      <h3>Persoon</h3>
      <div class="fields">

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

      <div class="field end">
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
      </div>
    </section>
  `,
  styles: [`
    /* De velden naast elkaar. Onder elk veld is er een vaste ruimte voor de fout: het venster wordt nooit groter. */
    .fields { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 var(--space-4); }
    .field { position: relative; padding-bottom: var(--space-5); }
    .field .form-select { width: 100%; }
    .field-error {
      position: absolute; left: 0; bottom: 0; height: var(--space-5); margin: 0;
      font-size: 0.75rem; line-height: 1; white-space: nowrap;
    }
    /* In de laatste kolom staat de fout rechts uitgelijnd, zo steekt ze nooit buiten het venster */
    .end .field-error { left: auto; right: 0; }
    .wide { grid-column: span 2; }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .fields { grid-template-columns: minmax(0, 1fr); }
      .wide { grid-column: auto; }
      .end .field-error { left: 0; right: auto; }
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
