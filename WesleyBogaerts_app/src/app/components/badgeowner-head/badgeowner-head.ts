import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBuilding, faXmark } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerStore } from '../../services/badgeowner-store';
import { statusIcon } from '../../services/badge-format';

// Venster Bekijken, de kop op 1 regel: links de naam van de badgeowner, rechts zijn company en zijn status als
// 2 gelijke labels (enkel info: een dunne rand, geen vlak) en de knop Sluiten.
// Kan de badgeowner niet geladen worden, dan staat er enkel "Badgeowner" en de knop Sluiten.
@Component({
  selector: 'app-badgeowner-head',
  imports: [FaIconComponent],
  template: `
    <header class="dialog-head">
      @if (store.detail(); as detail) {
        <h2 id="dialog-title">{{ detail.firstName }} {{ detail.lastName }}</h2>
        <span class="info">
          <span class="tag"><fa-icon [icon]="faBuilding" /> {{ detail.companyName }}</span>
          <span class="tag" [class.blocked]="detail.status === 'Geblokkeerd'"><fa-icon [icon]="statusIcon(detail.status)" /> {{ detail.status }}</span>
        </span>
      } @else {
        <h2 id="dialog-title">Badgeowner</h2>
      }
      <button type="button" class="btn btn-outline" (click)="close()"><fa-icon [icon]="faXmark" /> Sluiten</button>
    </header>
  `,
  styles: [`
    /* De 2 labels naast elkaar, met dezelfde afstand als tussen het laatste label en de knop Sluiten */
    .info { display: flex; align-items: center; gap: var(--space-3); }
    /* Een label is even hoog als de knop: icoon en tekst naast elkaar, een dunne lichte rand en geen vlak */
    .tag {
      display: inline-flex; align-items: center; gap: var(--space-2); height: var(--button-height);
      padding: 0 var(--space-3); border: 1px solid var(--color-line); border-radius: var(--radius-md);
    }
    /* Geblokkeerd in het koraal van het accent: dat blijft leesbaar op de marineblauwe kop */
    .tag.blocked { color: var(--color-accent); border-color: var(--color-accent); }
    /* Gsm: de naam en de knop Sluiten op de eerste regel, de 2 labels eronder in het midden */
    @media (max-width: 767.98px) {
      .dialog-head { flex-wrap: wrap; row-gap: var(--space-2); padding-block: var(--space-2); }
      .dialog-head .btn { margin-left: auto; }
      .info { order: 1; flex-basis: 100%; justify-content: center; margin-left: 0; }
    }
  `]
})
export class BadgeownerHead {
  store = inject(BadgeownerStore);
  private router = inject(Router);

  faBuilding = faBuilding;
  faXmark = faXmark;
  statusIcon = statusIcon;   // de gedeelde functie uit badge-format.ts, zodat de template ze kan gebruiken

  // Het venster sluiten: terug naar de lijst erachter
  close() {
    this.router.navigate(['/badgeowners']);
  }
}
