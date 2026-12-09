import { Component, inject, signal } from '@angular/core';
import { form, FormField, required, minLength, maxLength } from '@angular/forms/signals';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleCheck, faCircleExclamation, faEye, faEyeSlash, faKey } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';

// Kader op Mijn profiel: het e-mailadres waarmee je inlogt (enkel info) en het eigen wachtwoord wijzigen,
// elk wachtwoordveld met een oogje.
// De melding (gewijzigd of een fout) staat rechts in de kop van het kader.
@Component({
  selector: 'app-password-form',
  imports: [FormField, FaIconComponent],
  template: `
    <form class="panel table-panel form-panel" (submit)="save($event)" novalidate>
      <div class="panel-head">
        <h2>Inloggegevens</h2>
        <span class="count" role="status" [class.error]="errorMessage()">
          @if (errorMessage()) { <fa-icon [icon]="faCircleExclamation" /> {{ errorMessage() }} }
          @else if (saved()) { <fa-icon [icon]="faCircleCheck" /> Je wachtwoord is gewijzigd }
        </span>
      </div>
      <div class="fields">
        <div class="field">
          <!-- Enkel ter info: je e-mailadres is je login en kan je hier niet wijzigen, dus geen invoerveld -->
          <span class="form-label">E-mail</span>
          <div class="form-control info-field">{{ auth.user()?.email }}</div>
        </div>
        <div class="field">
          <label class="form-label" for="currentPassword">Huidig wachtwoord</label>
          <div class="password-field">
            <input id="currentPassword" class="form-control" [type]="showCurrent() ? 'text' : 'password'"
                   autocomplete="current-password" [formField]="passwordForm.currentPassword" />
            <button type="button" class="eye" [attr.aria-pressed]="showCurrent()"
                    [title]="showCurrent() ? 'Verberg wachtwoord' : 'Toon wachtwoord'" (click)="toggleCurrent()"
                    [attr.aria-label]="showCurrent() ? 'Verberg wachtwoord' : 'Toon wachtwoord'">
              <fa-icon [icon]="showCurrent() ? faEyeSlash : faEye" />
            </button>
          </div>
          @if (passwordForm.currentPassword().touched() && passwordForm.currentPassword().invalid()) {
            @for (error of passwordForm.currentPassword().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>
        <div class="field">
          <label class="form-label" for="newPassword">Nieuw wachtwoord</label>
          <div class="password-field">
            <input id="newPassword" class="form-control" [type]="showNew() ? 'text' : 'password'"
                   autocomplete="new-password" [formField]="passwordForm.newPassword" />
            <button type="button" class="eye" [attr.aria-pressed]="showNew()"
                    [title]="showNew() ? 'Verberg wachtwoord' : 'Toon wachtwoord'" (click)="toggleNew()"
                    [attr.aria-label]="showNew() ? 'Verberg wachtwoord' : 'Toon wachtwoord'">
              <fa-icon [icon]="showNew() ? faEyeSlash : faEye" />
            </button>
          </div>
          @if (passwordForm.newPassword().touched() && passwordForm.newPassword().invalid()) {
            @for (error of passwordForm.newPassword().errors(); track error.kind) {
              <p class="field-error"><fa-icon [icon]="faCircleExclamation" /> {{ error.message }}</p>
            }
          }
        </div>
      </div>

      <div class="actions">
        <button type="submit" class="btn btn-primary"
                [disabled]="passwordForm().invalid() || sending()"
                [title]="sending() ? 'Bezig met wijzigen' : passwordForm().invalid() ? 'Vul je huidige wachtwoord en een nieuw wachtwoord van 8 tot 72 tekens in' : ''">
          <fa-icon [icon]="faKey" />
          @if (sending()) { Bezig met wijzigen } @else { Wachtwoord wijzigen }
        </button>
      </div>
    </form>
  `,
  styles: [`
    /* Het kader vult de hoogte van de rij (zie pages/profile/profile.ts): beide formulieren zijn even hoog */
    .form-panel { flex: 1; }
    /* De melding op de plaats van het aantal heeft altijd haar plaats: het kader verandert er niet door van maat */
    .count { display: inline-flex; align-items: center; gap: var(--space-2); min-height: 1.5rem; }
    .count.error { color: var(--color-danger); }
    /* De velden naast elkaar. Onder elk veld is er vaste ruimte voor zijn fout: de fout staat vlak onder haar veld. */
    /* De eerste kolom is zo breed als het e-mailadres, zo wordt het nooit afgekapt */
    .fields { display: grid; grid-template-columns: auto minmax(0, 1fr) minmax(0, 1fr); gap: var(--field-gap) var(--space-4); }
    .field { position: relative; }
    .field-error { position: absolute; top: calc(100% + var(--space-1)); left: 0; margin: 0; font-size: 0.75rem; line-height: 1; white-space: nowrap; }
    /* De knop rechts onderaan, met erboven de ruimte voor de veldfouten */
    .actions { display: flex; justify-content: flex-end; margin-top: var(--field-gap); }
    /* Smaller dan 1200px staat de knop in het midden; op een gsm staan de velden onder elkaar */
    @media (max-width: 1199.98px) { .actions { justify-content: center; } }
    @media (max-width: 767.98px) { .fields { grid-template-columns: minmax(0, 1fr); } }
  `]
})
export class PasswordForm {
  auth = inject(Auth);

  faCircleCheck = faCircleCheck;
  faCircleExclamation = faCircleExclamation;
  faKey = faKey;
  faEye = faEye;
  faEyeSlash = faEyeSlash;

  passwordModel = signal({ currentPassword: '', newPassword: '' });

  // Dezelfde regels als checkPassword in de API
  passwordForm = form(this.passwordModel, (field) => {
    required(field.currentPassword, { message: 'Vul je wachtwoord in' });
    required(field.newPassword, { message: 'Kies een nieuw wachtwoord' });
    minLength(field.newPassword, 8, { message: 'Minstens 8 tekens' });
    maxLength(field.newPassword, 72, { message: 'Maximaal 72 tekens' });
  });

  errorMessage = signal('');
  saved = signal(false);
  sending = signal(false);
  showCurrent = signal(false);   // true: het wachtwoord staat als gewone tekst in het veld
  showNew = signal(false);

  // Het oogje bij het huidige wachtwoord: tonen of weer verbergen
  toggleCurrent() {
    this.showCurrent.update(value => !value);
  }

  // Het oogje bij het nieuwe wachtwoord: tonen of weer verbergen
  toggleNew() {
    this.showNew.update(value => !value);
  }

  // Het wachtwoord wijzigen; de server kijkt het huidige wachtwoord na, vandaar try/catch voor de foutmelding
  async save(event: Event) {
    event.preventDefault();

    if (this.passwordForm().invalid()) {
      return;
    }

    const { currentPassword, newPassword } = this.passwordModel();
    this.sending.set(true);
    this.errorMessage.set('');
    this.saved.set(false);

    try {
      await this.auth.changePassword(currentPassword, newPassword);
      this.saved.set(true);
      this.passwordForm().reset({ currentPassword: '', newPassword: '' });
    } catch (error) {
      this.errorMessage.set((error as Error).message);   // bv. "Je huidige wachtwoord is fout"
    }

    this.sending.set(false);
  }
}
