import { Component } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faIdBadge, faEye, faBan, faCircleCheck, faClock, faCalendarXmark } from '@fortawesome/free-solid-svg-icons';

// Tijdelijke pagina om het kleurenpalet te kiezen. Verdwijnt zodra het palet gekozen is.
// Elk palet volgt dezelfde rollen: lichte achtergrond, donkere tekst en knoppen,
// een tweede vlak, een zachte tekstkleur en een accent (enkel randen en iconen).
interface Palette {
  name: string;
  url: string;
  bg: string;
  surface: string;
  ink: string;
  soft: string;
  accent: string;
}

@Component({
  selector: 'app-palette-choice',
  imports: [FaIconComponent],
  template: `
    <div class="grid">
      @for (p of palettes; track p.name) {
        <section class="palette" [style.background]="p.bg" [style.color]="p.ink" [style.border-color]="p.surface">
          <h2>{{ p.name }}</h2>
          <div class="swatches">
            @for (c of colors(p); track c) {
              <div class="swatch">
                <span class="chip" [style.background]="c" [style.border-color]="p.soft"></span>
                <code [style.color]="p.ink">{{ c }}</code>
              </div>
            }
          </div>

          <nav [style.background]="p.ink" [style.color]="p.bg">
            <span class="brand"><fa-icon [icon]="faIdBadge" /> AccessDesk</span>
            <span>Badgeowners</span>
            <span>Clients</span>
          </nav>

          <div class="row-item" [style.border-color]="p.surface">
            <span><strong>100001</strong> Jan Smets</span>
            <span class="label" [style.background]="p.ink" [style.color]="p.bg"><fa-icon [icon]="faCircleCheck" /> Actief</span>
            <span class="label" [style.background]="p.surface"><fa-icon [icon]="faClock" /> Nog niet geldig</span>
            <span class="label" [style.border-color]="p.soft"><fa-icon [icon]="faCalendarXmark" /> Verlopen</span>
            <span class="label blocked" [style.border-color]="p.accent"><fa-icon [icon]="faBan" [style.color]="p.accent" /> Geblokkeerd</span>
          </div>

          <div class="actions">
            <button class="btn" [style.background]="p.ink" [style.color]="p.bg"><fa-icon [icon]="faEye" /> Bekijken</button>
            <button class="btn" [style.border]="'1px solid ' + p.soft" [style.color]="p.ink"><fa-icon [icon]="faBan" [style.color]="p.accent" /> Blokkeren</button>
          </div>

          <label class="field">
            <span>E-mailadres</span>
            <input [style.background]="p.bg" [style.color]="p.ink" [style.border-color]="p.soft" value="jan.smets@veldkamp.test" />
          </label>

          <footer [style.background]="p.surface">Tweede vlak, bv. een kader of de voet van de pagina</footer>

          <a [href]="p.url" target="_blank" [style.color]="p.soft">Bekijk op coolors.co</a>
        </section>
      }
    </div>
  `,
  styles: [`
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 520px), 1fr)); gap: 1rem; }
    .palette { min-width: 0; border: 1px solid; border-radius: var(--radius); padding: 1rem; display: flex; flex-direction: column; gap: 0.75rem; }
    h2 { font-size: 1.125rem; margin: 0; }
    .swatches { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    .swatch { display: flex; align-items: center; gap: 0.375rem; }
    .chip { width: 28px; height: 28px; border-radius: var(--radius-small); border: 1px solid; }
    code { font-size: var(--font-size-small); }
    nav { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; padding: 0.625rem 0.875rem; border-radius: var(--radius-small); font-size: var(--font-size-small); }
    .brand { font-weight: 600; display: inline-flex; gap: 0.375rem; align-items: center; margin-right: auto; }
    .row-item { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; padding: 0.625rem 0.875rem; border: 1px solid; border-radius: var(--radius-small); font-size: var(--font-size-small); }
    .row-item > span:first-child { margin-right: auto; }
    .label { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0.125rem 0.5rem; border-radius: var(--radius-small); border: 1px solid transparent; }
    .blocked { border-width: 2px; }
    .actions { display: flex; gap: 0.5rem; }
    .btn { border: 0; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; font-size: var(--font-size-small); }
    input { width: 100%; min-width: 0; border: 1px solid; border-radius: var(--radius-small); height: 36px; padding: 0 0.75rem; }
    footer { padding: 0.625rem 0.875rem; border-radius: var(--radius-small); font-size: var(--font-size-small); }
    a { font-size: var(--font-size-small); }
  `]
})
export class PaletteChoice {
  faIdBadge = faIdBadge;
  faEye = faEye;
  faBan = faBan;
  faCircleCheck = faCircleCheck;
  faClock = faClock;
  faCalendarXmark = faCalendarXmark;

  // 4 paletten van coolors.co met elk 5 kleuren, telkens met een lichte achtergrond
  palettes: Palette[] = [
    { name: 'Palet A: blauw en rood', url: 'https://coolors.co/palette/e63946-f1faee-a8dadc-457b9d-1d3557',
      bg: '#f1faee', surface: '#a8dadc', ink: '#1d3557', soft: '#457b9d', accent: '#e63946' },
    { name: 'Palet B: antraciet en rood', url: 'https://coolors.co/palette/2b2d42-8d99ae-edf2f4-ef233c-d90429',
      bg: '#edf2f4', surface: '#8d99ae', ink: '#2b2d42', soft: '#2b2d42', accent: '#d90429' },
    { name: 'Palet C: staalblauw en oranjerood', url: 'https://coolors.co/palette/3d5a80-98c1d9-e0fbfc-ee6c4d-293241',
      bg: '#e0fbfc', surface: '#98c1d9', ink: '#293241', soft: '#3d5a80', accent: '#ee6c4d' },
    { name: 'Palet D: marine en platina', url: 'https://coolors.co/palette/0d1b2a-1b263b-415a77-778da9-e0e1dd',
      bg: '#e0e1dd', surface: '#778da9', ink: '#0d1b2a', soft: '#415a77', accent: '#1b263b' },
  ];

  // De 5 kleuren van een palet, zoals op coolors.co
  colors(p: Palette) {
    return p.url.split('/').pop()!.split('-').map(c => '#' + c);
  }
}
