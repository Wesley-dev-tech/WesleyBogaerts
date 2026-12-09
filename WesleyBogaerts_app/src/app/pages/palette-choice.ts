import { Component } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faIdBadge, faEye, faBan, faCircleCheck, faClock, faCalendarXmark } from '@fortawesome/free-solid-svg-icons';

// Tijdelijke pagina om het kleurenpalet te kiezen. Verdwijnt zodra het palet gekozen is.
interface Palette {
  name: string;
  url: string;
  bg: string;
  surface: string;
  primary: string;
  muted: string;
  text: string;
  onPrimary: string;
  onMuted: string;
  alert: string;
  onAlert: string;
}

@Component({
  selector: 'app-palette-choice',
  imports: [FaIconComponent],
  template: `
    <div class="grid">
      @for (p of palettes; track p.name) {
        <section class="palette" [style.background]="p.bg" [style.color]="p.text" [style.border-color]="p.muted">
          <h2>{{ p.name }}</h2>
          <div class="swatches">
            @for (c of colors(p); track c) {
              <div class="swatch">
                <span class="chip" [style.background]="c" [style.border-color]="p.muted"></span>
                <code [style.color]="p.text">{{ c }}</code>
              </div>
            }
          </div>

          <nav [style.background]="p.surface">
            <span class="brand"><fa-icon [icon]="faIdBadge" [style.color]="p.primary" /> Toegangsbeheer</span>
            <span>Badgeowners</span>
            <span>Clients</span>
          </nav>

          <div class="row-item" [style.background]="p.surface">
            <span><strong>100001</strong> Jan Smets</span>
            <span class="label" [style.background]="p.primary" [style.color]="p.onPrimary"><fa-icon [icon]="faCircleCheck" /> Actief</span>
            <span class="label" [style.background]="p.muted" [style.border-color]="p.muted" [style.color]="p.onMuted"><fa-icon [icon]="faClock" /> Nog niet geldig</span>
            <span class="label" [style.border-color]="p.muted"><fa-icon [icon]="faCalendarXmark" /> Verlopen</span>
            <span class="label" [style.background]="p.alert" [style.color]="p.onAlert"><fa-icon [icon]="faBan" /> Geblokkeerd</span>
          </div>

          <div class="actions">
            <button class="btn" [style.background]="p.primary" [style.color]="p.onPrimary"><fa-icon [icon]="faEye" /> Bekijken</button>
            <button class="btn" [style.border]="'1px solid ' + p.alert" [style.color]="p.text"><fa-icon [icon]="faBan" /> Blokkeren</button>
          </div>

          <label class="field">
            <span>E-mailadres</span>
            <input [style.background]="p.surface" [style.color]="p.text" [style.border-color]="p.muted" value="jan.smets@veldkamp.test" />
          </label>

          <a [href]="p.url" target="_blank" [style.color]="p.text">Bekijk op coolors.co</a>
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
    .row-item { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; padding: 0.625rem 0.875rem; border-radius: var(--radius-small); font-size: var(--font-size-small); }
    .row-item > span:first-child { margin-right: auto; }
    .label { display: inline-flex; align-items: center; gap: 0.375rem; padding: 0.125rem 0.5rem; border-radius: var(--radius-small); border: 1px solid transparent; }
    .actions { display: flex; gap: 0.5rem; }
    .btn { border: 0; }
    .field { display: flex; flex-direction: column; gap: 0.25rem; font-size: var(--font-size-small); }
    input { width: 100%; min-width: 0; border: 1px solid; border-radius: var(--radius-small); height: 36px; padding: 0 0.75rem; }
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

  // 4 paletten van coolors.co, elk met 5 kleuren. Per palet staat welke kleur waarvoor dient.
  palettes: Palette[] = [
    { name: 'Palet 1: Oxford Blue', url: 'https://coolors.co/palette/0d1b2a-1b263b-415a77-778da9-e0e1dd',
      bg: '#0d1b2a', surface: '#1b263b', primary: '#778da9', muted: '#415a77', text: '#e0e1dd', onPrimary: '#0d1b2a', onMuted: '#e0e1dd', alert: '#e0e1dd', onAlert: '#0d1b2a' },
    { name: 'Palet 2: Prussian Blue en Imperial Red', url: 'https://coolors.co/palette/e63946-f1faee-a8dadc-457b9d-1d3557',
      bg: '#1d3557', surface: '#457b9d', primary: '#a8dadc', muted: '#a8dadc', text: '#f1faee', onPrimary: '#1d3557', onMuted: '#1d3557', alert: '#e63946', onAlert: '#f1faee' },
    { name: 'Palet 3: Oxford Blue en Orange Web', url: 'https://coolors.co/palette/000000-14213d-fca311-e5e5e5-ffffff',
      bg: '#000000', surface: '#14213d', primary: '#fca311', muted: '#e5e5e5', text: '#ffffff', onPrimary: '#000000', onMuted: '#000000', alert: '#fca311', onAlert: '#000000' },
    { name: 'Palet 4: Charcoal en Powder Blue', url: 'https://coolors.co/palette/2f4550-586f7c-b8dbd9-f4f4f9-000000',
      bg: '#000000', surface: '#2f4550', primary: '#b8dbd9', muted: '#586f7c', text: '#f4f4f9', onPrimary: '#000000', onMuted: '#f4f4f9', alert: '#f4f4f9', onAlert: '#000000' },
  ];

  // De 5 kleuren van een palet, zoals op coolors.co
  colors(p: Palette) {
    return p.url.split('/').pop()!.split('-').map(c => '#' + c);
  }
}
