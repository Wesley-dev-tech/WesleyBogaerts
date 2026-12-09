import { Component, inject, signal } from '@angular/core';
import { FormField } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleExclamation, faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { NewBadgeownerDraft } from '../../services/new-badgeowner-draft';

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
        <input id="firstName" class="form-control" autocomplete="off" [formField]="draft.badgeownerForm.firstName" />
        @if (draft.badgeownerForm.firstName().touched() && draft.badgeownerForm.firstName().invalid()) {
          @for (error of draft.badgeownerForm.firstName().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="lastName">Achternaam</label>
        <input id="lastName" class="form-control" autocomplete="off" [formField]="draft.badgeownerForm.lastName" />
        @if (draft.badgeownerForm.lastName().touched() && draft.badgeownerForm.lastName().invalid()) {
          @for (error of draft.badgeownerForm.lastName().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field">
        <label class="form-label" for="phone">Telefoon</label>
        <input id="phone" class="form-control" type="tel" autocomplete="off" [formField]="draft.badgeownerForm.phone" />
        @if (draft.badgeownerForm.phone().touched() && draft.badgeownerForm.phone().invalid()) {
          @for (error of draft.badgeownerForm.phone().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field wide">
        <label class="form-label" for="email">E-mail</label>
        <input id="email" class="form-control" type="email" autocomplete="off" [formField]="draft.badgeownerForm.email" />
        @if (draft.badgeownerForm.email().touched() && draft.badgeownerForm.email().invalid()) {
          @for (error of draft.badgeownerForm.email().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>

      <div class="field end">
        <label class="form-label" for="password">Wachtwoord</label>
        <div class="password-field">
          <input id="password" class="form-control" [type]="showPassword() ? 'text' : 'password'"
                 autocomplete="new-password" [formField]="draft.badgeownerForm.password" />
          <button type="button" class="eye" [attr.aria-pressed]="showPassword()"
                  [title]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  [attr.aria-label]="showPassword() ? 'Verberg wachtwoord' : 'Toon wachtwoord'"
                  (click)="togglePassword()">
            <fa-icon [icon]="showPassword() ? faEyeSlash : faEye" />
          </button>
        </div>
        @if (draft.badgeownerForm.password().touched() && draft.badgeownerForm.password().invalid()) {
          @for (error of draft.badgeownerForm.password().errors(); track error.kind) {
            <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
          }
        }
      </div>
      </div>
    </section>
  `,
  styles: [`
    /* De kolommen van de velden. De vaste ruimte voor een veldfout komt uit styles.css (.dialog .fields);
       ook onder de laatste rij houden we die ruimte vrij, zo wordt het venster nooit groter. */
    .dialog-section .fields { grid-template-columns: repeat(3, minmax(0, 1fr)); padding-bottom: var(--field-gap); }
    .field .form-select { width: 100%; }
    /* In de laatste kolom staat de fout rechts uitgelijnd, zo steekt ze nooit buiten het venster */
    .end .field-error { left: auto; right: 0; }
    .wide { grid-column: span 2; }
    /* Gsm: de velden onder elkaar */
    @media (max-width: 767.98px) {
      .dialog-section .fields { grid-template-columns: minmax(0, 1fr); }
      .wide { grid-column: auto; }
      .end .field-error { left: 0; right: auto; }
    }
  `]
})
export class NewPersonPanel {
  draft = inject(NewBadgeownerDraft);

  faCircleExclamation = faCircleExclamation;
  faEye = faEye;
  faEyeSlash = faEyeSlash;

  showPassword = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld

  // Het oogje: het wachtwoord tonen of weer verbergen
  togglePassword() {
    this.showPassword.update(value => !value);
  }
}
