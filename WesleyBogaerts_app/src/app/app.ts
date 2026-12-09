import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { Logo } from './brand/logo';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Logo],
  template: `
    <header>
      <div class="bar">
        <a routerLink="/" class="home" aria-label="AccessDesk, naar de startpagina"><app-logo /></a>
      </div>
    </header>

    <main>
      <router-outlet />
    </main>
  `,
  styles: [`
    header { border-bottom: 1px solid var(--color-line); }
    .bar, main { max-width: var(--content-width); margin: 0 auto; padding-inline: var(--space-4); }
    .bar { display: flex; align-items: center; gap: var(--space-5); min-height: 60px; }
    .home { color: var(--color-primary); text-decoration: none; }
    main { padding-block: var(--space-6); }
  `]
})
export class App {}
