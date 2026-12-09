import { Component, computed, signal } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCalendarDay, faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';

const MONTHS = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

// Een datum als jaar-maand-dag, zoals een datumveld ze bewaart (maand telt vanaf 0)
function toIso(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Een eigen kalender in de huisstijl rond een gewoon datumveld: het veld zelf (met zijn Signal Form) staat tussen
// de tags van dit component. Het icoon opent de kalender; een klik op een dag zet die datum in het veld.
@Component({
  selector: 'app-date-picker',
  imports: [FaIconComponent],
  template: `
    <div class="date-field" #field>
      <ng-content />
      <button type="button" class="open" (click)="open(field, calendar)" title="Kalender openen" aria-label="Kalender openen">
        <span class="line-icon line-icon-calendar" aria-hidden="true"></span>
      </button>

      <div class="calendar" popover #calendar>
        <div class="head">
          <button type="button" class="nav" (click)="move(-1)" title="Vorige maand" aria-label="Vorige maand"><fa-icon [icon]="faChevronLeft" /></button>
          <span class="month">{{ title() }}</span>
          <button type="button" class="nav" (click)="move(1)" title="Volgende maand" aria-label="Volgende maand"><fa-icon [icon]="faChevronRight" /></button>
        </div>
        <div class="days">
          @for (name of dayNames; track name) {
            <span class="name">{{ name }}</span>
          }
          @for (day of days(); track day.date) {
            <button type="button" class="day" [class.other]="!day.inMonth" [class.today]="day.date === today"
                    [class.chosen]="day.date === chosen()" (click)="pick(field, day.date, calendar)">{{ day.day }}</button>
          }
        </div>
        <div class="foot">
          <button type="button" class="btn btn-outline" (click)="pick(field, today, calendar)"><fa-icon [icon]="faCalendarDay" /> Vandaag</button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    /* Het veld is het anker: de kalender hangt er net onder (of erboven als er onder geen plaats is) */
    .date-field { position: relative; anchor-name: --date-field; anchor-scope: --date-field; }
    .open {
      position: absolute; top: 50%; right: 0.25rem; transform: translateY(-50%); width: 2rem; height: 1.75rem;
      display: inline-flex; align-items: center; justify-content: center; padding: 0; border: 0;
      border-radius: var(--radius-sm); background: transparent; color: var(--color-ink); cursor: pointer;
    }
    .open .line-icon { width: 1.25rem; height: 1.25rem; }
    .open:hover, .nav:hover, .day:hover { background: var(--color-line); }
    .open:focus-visible, .nav:focus-visible, .day:focus-visible { outline: none; box-shadow: var(--focus-ring); }
    /* De kalender zweeft boven de pagina, zoals de lijst van een keuzelijst */
    .calendar {
      position: fixed; position-anchor: --date-field; inset: auto; top: calc(anchor(bottom) + var(--space-1)); left: anchor(left);
      position-try-fallbacks: flip-block; margin: 0; width: 17rem; padding: var(--space-3);
      background: var(--color-surface); color: var(--color-ink); border: 1px solid var(--color-ink);
      border-radius: var(--radius-md); box-shadow: var(--shadow-float); font-size: var(--text-sm);
    }
    .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-2); }
    .month { font-weight: 600; white-space: nowrap; }
    .nav, .day { border: 0; padding: 0; background: transparent; color: var(--color-ink); border-radius: var(--radius-sm); cursor: pointer; }
    .nav { width: 2rem; height: 2rem; }
    /* 7 dagen naast elkaar, altijd 6 weken, zodat de kalender nooit van hoogte verandert */
    .days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 2px; text-align: center; }
    .name { font-weight: 600; line-height: 2rem; }
    .day { height: 2rem; }
    .other { opacity: 0.45; }
    .today { box-shadow: inset 0 0 0 1px var(--color-ink); }
    .chosen, .chosen:hover { background: var(--color-primary); color: var(--color-surface); font-weight: 600; opacity: 1; }
    .foot { display: flex; justify-content: center; margin-top: var(--space-3); }
  `]
})
export class DatePicker {
  faCalendarDay = faCalendarDay;
  faChevronLeft = faChevronLeft;
  faChevronRight = faChevronRight;

  dayNames = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];
  today = toIso(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

  // De datum die nu in het veld staat en de maand die de kalender toont
  chosen = signal('');
  private year = signal(new Date().getFullYear());
  private month = signal(new Date().getMonth());

  title = computed(() => `${MONTHS[this.month()]} ${this.year()}`);

  // 6 weken van maandag tot zondag rond de getoonde maand
  days = computed(() => {
    const first = new Date(this.year(), this.month(), 1);
    const offset = (first.getDay() + 6) % 7;
    const days = [];
    for (let i = 0; i < 42; i++) {
      const date = new Date(this.year(), this.month(), 1 - offset + i);
      days.push({ date: toIso(date.getFullYear(), date.getMonth(), date.getDate()), day: date.getDate(), inMonth: date.getMonth() === this.month() });
    }
    return days;
  });

  // De kalender openen op de maand van de datum in het veld, of op deze maand als het veld leeg is
  // field is het vak rond het datumveld (een template reference variable), daarin zit het veld zelf
  open(field: HTMLElement, calendar: HTMLElement) {
    const input = field.querySelector('input')!;
    const value = input.value || this.today;
    this.chosen.set(input.value);
    this.year.set(Number(value.slice(0, 4)));
    this.month.set(Number(value.slice(5, 7)) - 1);
    calendar.showPopover();
  }

  // Een maand terug of verder
  move(step: number) {
    const date = new Date(this.year(), this.month() + step, 1);
    this.year.set(date.getFullYear());
    this.month.set(date.getMonth());
  }

  // De gekozen dag in het veld zetten; het input-event en het blur-event vertellen het aan het Signal Form
  pick(field: HTMLElement, date: string, calendar: HTMLElement) {
    const input = field.querySelector('input')!;
    input.value = date;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('blur'));   // het veld telt als aangeraakt, zodat een fout meteen verschijnt
    calendar.hidePopover();
  }
}
