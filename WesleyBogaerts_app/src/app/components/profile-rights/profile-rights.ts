import { Component, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBan, faCircleCheck } from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../../services/auth';
import { rightsFor } from '../../services/role-rights';

// Het kader "Wat je mag doen" op Mijn profiel: voor elke rol dezelfde rijen, met erbij of de rol van de
// gebruiker het recht heeft en wat het inhoudt. De rijen verdelen samen de hoogte van het kader, zodat er
// onder de laatste rij geen lege ruimte overblijft. De tabel met de rechten per rol staat in services/role-rights.ts.
// Smaller dan 1200px maakt styles.css van elke rij een lijst "label: waarde" (via data-label).
@Component({
  selector: 'app-profile-rights',
  imports: [FaIconComponent],
  template: `
    <section class="panel table-panel fill-row">
      <div class="panel-head">
        <h2>Wat je mag doen</h2>
        <span class="count">{{ allowedCount() }} van {{ rights().length }} rechten</span>
      </div>

      <div class="table-scroll" [style.--rows]="rights().length">
        <table class="data-table">
          <thead><tr><th>Recht</th><th>Wat het inhoudt</th><th>Toegestaan</th></tr></thead>
          <tbody>
            @for (right of rights(); track right.label) {
              <tr>
                <td data-label="Recht">{{ right.label }}</td>
                <td data-label="Inhoud">{{ right.description }}</td>
                <td data-label="Toegestaan">
                  @if (right.allowed) {
                    <span class="answer"><fa-icon [icon]="faCircleCheck" /> Ja</span>
                  } @else {
                    <span class="answer no"><fa-icon [icon]="faBan" /> Nee</span>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </section>
  `,
  styles: [`
    /* Het kader vult de hoogte van dit component (zie pages/profile/profile.ts) */
    .fill-row { flex: 1; min-height: 0; }
    /* Het icoon en het woord naast elkaar op 1 regel; wat niet mag staat in donkerrood */
    .answer { display: inline-flex; align-items: center; gap: var(--space-2); }
    .no { color: var(--color-danger); }
    /* Vanaf 1200px: de tabel neemt de rest van het kader en de rijen verdelen die hoogte gelijk (100cqh is de
       hoogte van .table-scroll, min 1 kop). Een rij wordt nooit lager dan de gewone rijhoogte; past het dan niet,
       dan schuift de tabel binnen het kader. */
    @media (min-width: 1200px) {
      .table-scroll {
        flex: 1; min-height: 0; container-type: size;
        /* Past het niet, dan schuift de tabel met een smalle balk in een eigen strook: hij ligt nooit over de gegevens */
        overflow-y: auto; scrollbar-gutter: stable; scrollbar-width: thin; scrollbar-color: var(--color-line) transparent;
      }
      .data-table tbody td { height: max(var(--row-height), calc((100cqh - var(--row-height) - 0.25rem) / var(--rows))); }
    }
    /* Smaller dan 1200px is elke rij een kaart met het recht als titel: kleiner dan de titel van een andere
       kaart, zodat ook het langste recht op 1 regel past op een gsm */
    @media (max-width: 1199.98px) {
      .data-table td:first-child { font-size: var(--text-sm); }
    }
  `]
})
export class ProfileRights {
  auth = inject(Auth);

  faBan = faBan;
  faCircleCheck = faCircleCheck;

  // De rijen voor de rol van de ingelogde gebruiker
  rights = computed(() => {
    const user = this.auth.user();
    return user === null ? [] : rightsFor(user.role);
  });

  // Hoeveel van de rechten de rol heeft, voor "5 van 12 rechten" in de kop van het kader
  allowedCount = computed(() => this.rights().filter(right => right.allowed).length);
}
