import { Component } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faIdBadge, faEye, faBan, faCircleCheck, faClock, faCalendarXmark } from '@fortawesome/free-solid-svg-icons';

// Tijdelijke pagina om het kleurenpalet te kiezen. Verdwijnt zodra het palet gekozen is.
// Sober gebruik: lichte achtergrond, donkere tekst, dunne lijnen, 1 merkkleur
// (navigatie en hoofdknop) en 1 signaalkleur (enkel het icoon bij Geblokkeerd).
interface Palette {
  name: string;
  url: string;
  bg: string;
  line: string;
  ink: string;
  brand: string;
  signal: string;
}

@Component({
  selector: 'app-palette-choice',
  imports: [FaIconComponent],
  template: `
    <div class="grid">
      @for (p of palettes; track p.name) {
        <section class="palette" [style.background]="p.bg" [style.color]="p.ink" [style.border-color]="p.line">
          <nav [style.background]="p.brand" [style.color]="p.bg">
            <span class="brand"><fa-icon [icon]="faIdBadge" /> AccessDesk</span>
            <span>Badgeowners</span>
            <span>Clients</span>
          </nav>

          <h2>{{ p.name }}</h2>

          <div class="list" [style.border-color]="p.line">
            @for (row of rows; track row.number) {
              <div class="row-item" [style.border-color]="p.line">
                <span class="number">{{ row.number }}</span>
                <span class="person">{{ row.name }}</span>
                <span class="status">
                  <fa-icon [icon]="row.icon" [style.color]="row.blocked ? p.signal : p.ink" /> {{ row.status }}
                </span>
                <button class="btn" [style.border]="'1px solid ' + p.line" [style.color]="p.ink"><fa-icon [icon]="faEye" /> Bekijken</button>
              </div>
            }
          </div>

          <label class="field">
            <span>E-mailadres</span>
            <input [style.background]="p.bg" [style.color]="p.ink" [style.border-color]="p.line" value="jan.smets@veldkamp.test" />
          </label>

          <div class="actions">
            <button class="btn" [style.background]="p.brand" [style.color]="p.bg"><fa-icon [icon]="faIdBadge" /> Opslaan</button>
            <button class="btn" [style.border]="'1px solid ' + p.line" [style.color]="p.ink"><fa-icon [icon]="faBan" /> Blokkeren</button>
          </div>

          <div class="swatches">
            @for (c of colors(p); track c) {
              <span class="chip" [style.background]="c" [style.border-color]="p.line" [title]="c"></span>
            }
            <a [href]="p.url" target="_blank" [style.color]="p.ink">coolors.co</a>
          </div>
        </section>
      }
    </div>
  `,
  styles: [`
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 520px), 1fr)); gap: 1rem; }
    .palette { min-width: 0; border: 1px solid; border-radius: var(--radius); padding: 1rem; display: flex; flex-direction: column; gap: 0.875rem; }
    nav { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; padding: 0.625rem 0.875rem; border-radius: var(--radius-small); font-size: var(--font-size-small); }
    .brand { font-weight: 600; display: inline-flex; gap: 0.375rem; align-items: center; margin-right: auto; }
    h2 { font-size: 1.125rem; margin: 0; font-weight: 600; }
    .list { border: 1px solid; border-radius: var(--radius-small); }
    .row-item { display: grid; grid-template-columns: 4.5rem 1fr auto auto; gap: 0.75rem; align-items: center; padding: 0.5rem 0.75rem; border-top: 1px solid; font-size: var(--font-size-small); }
    .row-item:first-child { border-top: 0; }
    .number { font-weight: 600; }
    .person { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .status { display: inline-flex; align-items: center; gap: 0.375rem; white-space: nowrap; }
    .btn { border: 0; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; font-size: var(--font-size-small); }
    input { width: 100%; min-width: 0; border: 1px solid; border-radius: var(--radius-small); height: 36px; padding: 0 0.75rem; }
    .actions { display: flex; gap: 0.5rem; }
    .swatches { display: flex; align-items: center; gap: 0.375rem; font-size: var(--font-size-small); }
    .chip { width: 20px; height: 20px; border-radius: 4px; border: 1px solid; }
    .swatches a { margin-left: 0.5rem; }
    @media (max-width: 575px) {
      .row-item { grid-template-columns: 1fr auto; }
      .status { grid-column: 1; }
    }
  `]
})
export class PaletteChoice {
  faIdBadge = faIdBadge;
  faEye = faEye;
  faBan = faBan;

  // Voorbeeldrijen zoals in de lijst met badgeowners (testdata)
  rows = [
    { number: 100001, name: 'Jan Smets', status: 'Actief', icon: faCircleCheck, blocked: false },
    { number: 100005, name: 'Lars Dubois', status: 'Nog niet geldig', icon: faClock, blocked: false },
    { number: 100003, name: 'Ruben Goossens', status: 'Verlopen', icon: faCalendarXmark, blocked: false },
    { number: 100004, name: 'Ines Mertens', status: 'Geblokkeerd', icon: faBan, blocked: true },
  ];

  // 4 sobere paletten van coolors.co met elk 5 kleuren
  palettes: Palette[] = [
    { name: 'Palet A: antraciet met rood als signaal', url: 'https://coolors.co/palette/2b2d42-8d99ae-edf2f4-ef233c-d90429',
      bg: '#edf2f4', line: '#8d99ae', ink: '#2b2d42', brand: '#2b2d42', signal: '#d90429' },
    { name: 'Palet B: marine op gebroken wit', url: 'https://coolors.co/palette/0d1321-1d2d44-3e5c76-748cab-f0ebd8',
      bg: '#f0ebd8', line: '#748cab', ink: '#0d1321', brand: '#1d2d44', signal: '#3e5c76' },
    { name: 'Palet C: grijsblauw en zwart', url: 'https://coolors.co/palette/2f4550-586f7c-b8dbd9-f4f4f9-000000',
      bg: '#f4f4f9', line: '#b8dbd9', ink: '#000000', brand: '#2f4550', signal: '#586f7c' },
    { name: 'Palet D: donkergroen en salie', url: 'https://coolors.co/palette/dad7cd-a3b18a-588157-3a5a40-344e41',
      bg: '#dad7cd', line: '#a3b18a', ink: '#344e41', brand: '#3a5a40', signal: '#588157' },
  ];

  // De 5 kleuren van een palet, zoals op coolors.co
  colors(p: Palette) {
    return p.url.split('/').pop()!.split('-').map(c => '#' + c);
  }
}
