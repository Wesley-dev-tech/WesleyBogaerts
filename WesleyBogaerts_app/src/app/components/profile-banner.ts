import { Component, inject } from '@angular/core';
import { Auth } from '../services/auth';
import { AccessDoor } from '../brand/access-door';

// De band bovenaan Mijn profiel: een beeld over de volle breedte als achtergrond,
// met daarop de begroeting in een zwevend kader. Het beeld neemt de hoogte die over is,
// zo blijft er nergens lege ruimte op de pagina.
@Component({
  selector: 'app-profile-banner',
  imports: [AccessDoor],
  template: `
    <div class="banner">
      <app-access-door class="art" />
      @if (auth.user(); as user) {
        <section class="panel welcome">
          <h1 class="panel-title"><span class="line-icon line-icon-user" aria-hidden="true"></span> Welkom, {{ user.firstName }}</h1>
          @if (user.companyName) {
            <p class="company">{{ user.companyName }}</p>
          }
        </section>
      }
    </div>
  `,
  styles: [`
    .banner {
      position: relative; height: 100%; min-height: 12rem; overflow: hidden;
      border-radius: var(--radius-md); display: flex; align-items: center; padding: var(--space-6);
    }
    .art { position: absolute; inset: 0; display: block; }
    .welcome { position: relative; width: 26rem; }
    .welcome .panel-title { font-size: 2.25rem; }
    .company { margin: 0; font-size: var(--text-lg); white-space: nowrap; }
    @media (max-width: 1023.98px) {
      .banner { padding: var(--space-4); }
      .welcome { width: 100%; }
      .welcome .panel-title { font-size: var(--text-2xl); }
    }
  `]
})
export class ProfileBanner {
  auth = inject(Auth);
}
