import { Component } from '@angular/core';
import { ProfileStats } from '../components/profile-stats';
import { BadgeCard } from '../components/badge-card';

// Mijn badge (enkel voor een badgeowner): bovenaan de titel, daaronder de tegels met de gegevens van de eigen badge
// en dan het kader met de serverruimtes die de badge opent, dat de pagina vult tot onderaan.
// Zelfde opbouw als de lijst van badgeowners.
@Component({
  selector: 'app-profile',
  imports: [ProfileStats, BadgeCard],
  template: `
    <div class="page fill">
      <header class="page-head">
        <h1><span class="line-icon line-icon-badge" aria-hidden="true"></span> Mijn badge</h1>
      </header>

      <app-profile-stats />

      <app-badge-card />
    </div>
  `,
  styles: [`
    /* Het component met het kader van de tabel neemt de rest van de hoogte, het kader erin vult die helemaal */
    app-badge-card { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  `]
})
export class Profile {}
