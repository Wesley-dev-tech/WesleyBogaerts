import { Component } from '@angular/core';
import { MyBadgeStats } from '../../components/my-badge-stats/my-badge-stats';
import { BadgeCard } from '../../components/badge-card/badge-card';

// Mijn badge (enkel voor een badgeowner): bovenaan 1 kader met de titel en de tegels met de gegevens van de
// eigen badge, daaronder het kader met de serverruimtes die de badge opent, dat de pagina vult tot onderaan.
// Zelfde opbouw als de lijst van badgeowners.
@Component({
  selector: 'app-my-badge',
  imports: [MyBadgeStats, BadgeCard],
  template: `
    <div class="page fill">
      <section class="panel page-top">
        <header class="page-head">
          <h1><span class="line-icon line-icon-badge" aria-hidden="true"></span> Mijn badge</h1>
        </header>
        <app-my-badge-stats />
      </section>

      <app-badge-card />
    </div>
  `,
  styles: [`
    /* Het component met het kader van de tabel neemt de rest van de hoogte, het kader erin vult die helemaal */
    app-badge-card { display: flex; flex-direction: column; flex: 1; min-height: 0; }
  `]
})
export class MyBadge {}
