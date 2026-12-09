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
          <h1 class="panel-title"><span class="line-icon line-icon-user" aria-hidden="true"></span> Welkom bij AccessDesk</h1>
          <p class="name">{{ auth.fullName() }}</p>
          <ul class="info-rows">
            <li><span class="label">Rol</span><span class="value">{{ auth.roleName() }}</span></li>
            @if (user.companyName) {
              <li><span class="label">Company</span><span class="value">{{ user.companyName }}</span></li>
            }
          </ul>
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
    /* Opbouw zoals de andere kaders: titel met icoon rechts, de naam groot, een dunne lijn en dan de gegevens.
       Alles begint op dezelfde lijn links en de ruimtes ertussen zijn gelijk. */
    .welcome { display: flex; flex-direction: column; gap: var(--space-4); }
    .welcome .panel-title { margin: 0; font-size: var(--text-panel-title); white-space: nowrap; }
    .name {
      margin: 0; padding-bottom: var(--space-4); border-bottom: 1px solid var(--color-line);
      font-size: 2.25rem; font-weight: 600; line-height: 1.15; white-space: nowrap;
    }
    .welcome .info-rows { gap: var(--space-2); }
    @media (max-width: 1023.98px) {
      .banner { padding: var(--space-4); }
      .welcome { width: 100%; }
      .welcome .panel-title { font-size: var(--text-lg); }
      .name { font-size: var(--text-2xl); }
    }
  `]
})
export class ProfileBanner {
  auth = inject(Auth);
}
