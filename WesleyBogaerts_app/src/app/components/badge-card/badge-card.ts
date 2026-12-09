import { Component, inject } from '@angular/core';
import { Auth } from '../../services/auth';

// Het kader van Mijn badge: de serverruimtes die de eigen badge van een badgeowner opent, in een tabel.
// Zelfde opbouw als de lijst van badgeowners. Smaller dan 1200px maakt styles.css van elke rij
// een lijst "label: waarde" (via data-label).
@Component({
  selector: 'app-badge-card',
  template: `
    @if (auth.user()?.badge; as badge) {
      <section class="panel table-panel fill-row">
        <div class="panel-head">
          <h2>Serverruimtes</h2>
          <span class="count">{{ badge.rooms.length }} {{ badge.rooms.length === 1 ? 'serverruimte' : 'serverruimtes' }}</span>
        </div>

        <div class="table-scroll">
          <table class="data-table">
            <thead><tr><th>Serverruimte</th><th>Zaal</th><th>Datacenter</th></tr></thead>
            <tbody>
              @for (room of badge.rooms; track room.id) {
                <tr>
                  <td data-label="Serverruimte">{{ room.name }}</td>
                  <td data-label="Zaal">{{ room.hallName }}</td>
                  <td data-label="Datacenter">{{ room.datacenterName }}</td>
                </tr>
              } @empty {
                <tr><td class="empty" colspan="3">Je hebt nog geen toegang tot een serverruimte</td></tr>
              }
            </tbody>
          </table>
        </div>
      </section>
    }
  `,
  styles: [`
    /* Het kader vult het component (dat in pages/my-badge/my-badge.ts de rest van de pagina krijgt) */
    .fill-row { flex: 1; min-height: 0; }
  `]
})
export class BadgeCard {
  auth = inject(Auth);
}
