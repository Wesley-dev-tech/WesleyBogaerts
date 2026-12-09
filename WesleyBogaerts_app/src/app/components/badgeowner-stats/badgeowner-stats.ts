import { Component, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faBan, faCalendarXmark, faCircleCheck, faClock } from '@fortawesome/free-solid-svg-icons';
import { BadgeownerFilter } from '../../services/badgeowner-filter';

// De 4 tegels boven de lijst: het aantal badgeowners per status, altijd uit de volledige lijst (klasse stats uit styles.css)
@Component({
  selector: 'app-badgeowner-stats',
  imports: [FaIconComponent],
  template: `
    <ul class="stats">
      <li class="stat"><fa-icon [icon]="faCircleCheck" /> Actief <span class="stat-value">{{ filter.counts().active }}</span></li>
      <li class="stat"><fa-icon [icon]="faClock" /> Nog niet geldig <span class="stat-value">{{ filter.counts().notYet }}</span></li>
      <li class="stat"><fa-icon [icon]="faCalendarXmark" /> Verlopen <span class="stat-value">{{ filter.counts().expired }}</span></li>
      <li class="stat blocked"><fa-icon [icon]="faBan" /> Geblokkeerd <span class="stat-value">{{ filter.counts().blocked }}</span></li>
    </ul>
  `,
  styles: [`
    .blocked fa-icon { color: var(--color-danger); }
    /* Smalle gsm: de tegels onder elkaar, anders past "Nog niet geldig" met zijn aantal niet in een halve breedte */
    @media (max-width: 479.98px) {
      .stats { grid-template-columns: minmax(0, 1fr); }
    }
  `]
})
export class BadgeownerStats {
  filter = inject(BadgeownerFilter);

  faCircleCheck = faCircleCheck;
  faClock = faClock;
  faCalendarXmark = faCalendarXmark;
  faBan = faBan;
}
