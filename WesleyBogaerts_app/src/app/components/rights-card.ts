import { Component, computed, inject } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import {
  faAddressCard, faBan, faBriefcase, faBuilding, faCalendarDays, faCircleCheck, faCity, faDoorClosed, faDoorOpen, faEnvelope,
  faEye, faIdBadge, faList, faLock, faPen, faServer, faTrash, faUserPlus,
} from '@fortawesome/free-solid-svg-icons';
import { Auth } from '../services/auth';

// Wat je mag doen: de rechten van de ingelogde gebruiker volgens zijn rol (rollen zonder badge).
// Per groep een kopje met daaronder de rechten, elk met een icoon. De lijst volgt de API:
// allowRoles en adminOnly in de routes bepalen wat een rol mag.
@Component({
  selector: 'app-rights-card',
  imports: [FaIconComponent],
  template: `
    <!-- table-panel: dezelfde binnenmarge en kop als de kaders met een tabel (zie styles.css) -->
    <section class="panel table-panel">
      <div class="panel-head"><h2>Wat je mag doen</h2></div>
      <div class="groups">
        @for (group of groups(); track group.title) {
          <section class="group">
            <h3 class="group-title">{{ group.title }}</h3>
            <ul class="rights">
              @for (right of group.rights; track right.text) {
                <li><fa-icon [icon]="right.icon" [fixedWidth]="true" /><span>{{ right.text }}</span></li>
              }
            </ul>
          </section>
        }
      </div>
    </section>
  `,
  styles: [`
    /* Het kader is zo hoog als zijn inhoud; wat niet op het scherm past schuift binnen het kader.
       De groepen staan naast elkaar in kolommen, in een smal kader onder elkaar. */
    .groups {
      min-height: 0; overflow-y: auto; align-content: start;
      display: grid; grid-template-columns: repeat(auto-fit, minmax(18rem, 1fr)); gap: var(--space-4) var(--space-5);
    }
    /* Kopje van een groep met een dunne lijn eronder, daaronder de rechten: icoon en tekst op 1 regel */
    .group-title {
      margin: 0 0 var(--space-2); padding-bottom: var(--space-1); border-bottom: 1px solid var(--color-line);
      font-size: var(--text-base); font-weight: 700; line-height: 1.25; white-space: nowrap;
    }
    .rights { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: var(--space-2); }
    .rights > li { display: flex; align-items: center; gap: var(--space-2); line-height: 1.25; white-space: nowrap; }
    .rights fa-icon { flex: none; }
  `]
})
export class RightsCard {
  private auth = inject(Auth);

  faAddressCard = faAddressCard;
  faBan = faBan;
  faBriefcase = faBriefcase;
  faBuilding = faBuilding;
  faCalendarDays = faCalendarDays;
  faCircleCheck = faCircleCheck;
  faCity = faCity;
  faDoorClosed = faDoorClosed;
  faDoorOpen = faDoorOpen;
  faEnvelope = faEnvelope;
  faEye = faEye;
  faIdBadge = faIdBadge;
  faList = faList;
  faLock = faLock;
  faPen = faPen;
  faServer = faServer;
  faTrash = faTrash;
  faUserPlus = faUserPlus;

  // De rechten per rol, in groepen. Superadmin en NOC zijn de beheerders (adminOnly in de API),
  // enkel de superadmin beheert de infrastructuur. Security leest enkel, een client werkt binnen zijn company.
  private rightsPerRole = {
    superadmin: [
      { title: 'Badgeowners', rights: [
        { icon: this.faUserPlus, text: 'Bekijken en aanmaken' },
        { icon: this.faBan, text: 'Aanpassen en blokkeren' },
        { icon: this.faTrash, text: 'Verwijderen' },
        { icon: this.faDoorOpen, text: 'Serverruimtes toekennen en intrekken' },
      ] },
      { title: 'Clients', rights: [
        { icon: this.faBriefcase, text: 'Bekijken en aanmaken' },
        { icon: this.faPen, text: 'Aanpassen en verwijderen' },
        { icon: this.faCity, text: 'Companies toevoegen en verwijderen' },
      ] },
      { title: 'Infrastructuur', rights: [
        { icon: this.faBuilding, text: 'Datacenters en zalen beheren' },
        { icon: this.faServer, text: 'Serverruimtes beheren' },
      ] },
    ],
    noc: [
      { title: 'Badgeowners', rights: [
        { icon: this.faUserPlus, text: 'Bekijken en aanmaken' },
        { icon: this.faPen, text: 'Gegevens en badge aanpassen' },
        { icon: this.faBan, text: 'Badge blokkeren en deblokkeren' },
        { icon: this.faTrash, text: 'Verwijderen' },
      ] },
      { title: 'Toegang tot serverruimtes', rights: [
        { icon: this.faDoorOpen, text: 'Toekennen aan een badge' },
        { icon: this.faDoorClosed, text: 'Intrekken van een badge' },
      ] },
      { title: 'Clients', rights: [
        { icon: this.faBriefcase, text: 'Bekijken en aanmaken' },
        { icon: this.faPen, text: 'Aanpassen en verwijderen' },
      ] },
    ],
    security: [
      { title: 'Badgeowners', rights: [
        { icon: this.faList, text: 'De lijst van badgeowners bekijken' },
        { icon: this.faAddressCard, text: 'Naam, company en contact bekijken' },
      ] },
      { title: 'Badges', rights: [
        { icon: this.faIdBadge, text: 'Badgenummer en soort bekijken' },
        { icon: this.faCalendarDays, text: 'Geldigheid van een badge bekijken' },
        { icon: this.faCircleCheck, text: 'Status van een badge bekijken' },
        { icon: this.faDoorOpen, text: 'Serverruimtes per badge bekijken' },
      ] },
      { title: 'Alleen lezen', rights: [
        { icon: this.faLock, text: 'Aanmaken of aanpassen kan niet' },
        { icon: this.faBan, text: 'Een badge blokkeren doet het NOC' },
      ] },
    ],
    client: [
      { title: 'Badgeowners van je company', rights: [
        { icon: this.faList, text: 'De lijst bekijken' },
        { icon: this.faEye, text: 'Gegevens, badge en status bekijken' },
        { icon: this.faUserPlus, text: 'Aanmaken met een langdurige badge' },
        { icon: this.faCalendarDays, text: 'Aanmaken met een tijdelijke badge' },
      ] },
      { title: 'Serverruimtes van je company', rights: [
        { icon: this.faServer, text: 'De ruimtes bekijken' },
        { icon: this.faDoorOpen, text: 'Toekennen bij het aanmaken' },
      ] },
      { title: 'Na het aanmaken', rights: [
        { icon: this.faEnvelope, text: 'Het NOC krijgt een e-mail' },
        { icon: this.faLock, text: 'Aanpassen of blokkeren doet het NOC' },
      ] },
    ],
    badgeowner: [
      { title: 'Eigen account', rights: [
        { icon: this.faPen, text: 'Je persoonlijke gegevens aanpassen' },
        { icon: this.faLock, text: 'Je wachtwoord wijzigen' },
      ] },
    ],
  };

  // De groepen van de ingelogde gebruiker, volgens zijn rol
  groups = computed(() => {
    const user = this.auth.user();
    return user === null ? [] : this.rightsPerRole[user.role];
  });
}
