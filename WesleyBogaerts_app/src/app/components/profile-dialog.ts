import { Component, OnDestroy, OnInit, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';
import { ProfileDialogState } from '../services/profile-dialog';
import { PersonalDataForm } from './personal-data-form';
import { PasswordForm } from './password-form';

// Het venster Mijn profiel, boven de pagina waar je bent: de eigen gegevens aanpassen en het wachtwoord wijzigen.
// Elk deel is een eigen formulier met zijn eigen knop. Sluiten kan met de knop in de kop of met Escape.
@Component({
  selector: 'app-profile-dialog',
  imports: [FaIconComponent, PersonalDataForm, PasswordForm],
  template: `
    <div class="overlay">
      <section class="dialog small" role="dialog" aria-modal="true" aria-labelledby="profile-dialog-title">
        <header class="dialog-head">
          <h2 id="profile-dialog-title">Mijn profiel</h2>
          <span class="info">{{ info() }}</span>
          <button type="button" class="btn btn-outline" (click)="dialog.close()"><fa-icon [icon]="faXmark" /> Sluiten</button>
        </header>
        <div class="dialog-body">
          <app-personal-data-form />
          <app-password-form />
        </div>
      </section>
    </div>
  `,
  styles: [`
    /* Gsm: de rol en de company passen niet naast de titel en de knop, ze staan op een eigen regel eronder */
    @media (max-width: 767.98px) {
      .dialog-head { flex-wrap: wrap; row-gap: var(--space-1); padding-block: var(--space-2); }
      .dialog-head .info { order: 3; flex-basis: 100%; margin-left: 0; }
      .dialog-head .btn { margin-left: auto; }
    }
  `]
})
export class ProfileDialog implements OnInit, OnDestroy {
  private auth = inject(Auth);
  dialog = inject(ProfileDialogState);

  faXmark = faXmark;

  // Rechts in de kop: de rol en, voor een client of een badgeowner, de company
  info = computed(() => {
    const company = this.auth.user()?.companyName;
    return company ? this.auth.roleName() + ', ' + company : this.auth.roleName();
  });

  // Een pijlfunctie als veld, zodat removeEventListener dezelfde functie terugvindt
  private onKeydown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      this.dialog.close();
    }
  };

  // Zolang het venster open staat, sluit Escape het
  ngOnInit() {
    document.addEventListener('keydown', this.onKeydown);
  }

  ngOnDestroy() {
    document.removeEventListener('keydown', this.onKeydown);
  }
}
