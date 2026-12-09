import { Service, computed, signal } from '@angular/core';
import { api, sendJson } from './api';
import { Role, User } from '../models/user';

// Hoe elke rol in de app heet
const ROLE_NAMES: Record<Role, string> = {
  superadmin: 'Superadmin',
  noc: 'NOC',
  security: 'Security',
  client: 'Client',
  badgeowner: 'Badgeowner'
};

@Service()
export class Auth {
  // null: niemand ingelogd
  user = signal<User | null>(null);

  isLoggedIn = computed(() => this.user() !== null);

  // Het adres van de profielfoto, of null als er geen is. /api ervoor: de foto komt via de proxy van de API.
  avatarUrl = computed(() => {
    const user = this.user();
    if (user === null || !user.avatar) {
      return null;
    }
    return '/api/uploads/' + user.avatar;
  });

  // De eerste letter van de voornaam en van de achternaam, voor wie nog geen foto heeft
  initials = computed(() => {
    const user = this.user();
    if (user === null) {
      return '';
    }
    return (user.firstName.charAt(0) + user.lastName.charAt(0)).toUpperCase();
  });

  // Voornaam en achternaam voor in de kop
  fullName = computed(() => {
    const user = this.user();
    if (user === null) {
      return '';
    }
    return user.firstName + ' ' + user.lastName;
  });

  // De naam van de rol, bv. "NOC"
  roleName = computed(() => {
    const user = this.user();
    if (user === null) {
      return '';
    }
    return ROLE_NAMES[user.role];
  });

  // Wat de ingelogde gebruiker met badgeowners mag, volgens de rollen uit de opdracht
  canViewBadgeowners = computed(() => this.hasRole('superadmin', 'noc', 'security', 'client'));
  canCreateBadgeowners = computed(() => this.hasRole('superadmin', 'noc', 'client'));
  canManageBadgeowners = computed(() => this.hasRole('superadmin', 'noc'));   // wijzigen, blokkeren, verwijderen

  // NOC beheert clients; datacenters, zalen en serverruimtes beheert enkel de superadmin
  canManageClients = computed(() => this.hasRole('superadmin', 'noc'));
  canManageInfrastructure = computed(() => this.hasRole('superadmin'));

  // Heeft de ingelogde gebruiker een van deze rollen?
  hasRole(...roles: Role[]) {
    const user = this.user();
    return user !== null && roles.includes(user.role);
  }

  // Inloggen op de server en daarna opvragen wie er ingelogd is, zodat de user-signal gevuld is
  async login(email: string, password: string) {
    // De server zet het token in een httpOnly cookie. Daar hoeven wij niets voor te doen.
    await sendJson('POST', '/login-cookie', { email: email, password: password });
    await this.loadMe();
  }

  // Uitloggen: de server wist de cookie, daarna is er in de app niemand meer ingelogd
  async logout() {
    await api('/logout', { method: 'POST' });
    this.user.set(null);
  }

  // Vraag de server wie er ingelogd is. Enkel als de server zelf zegt dat er niemand ingelogd is (401: geen geldig
  // token of de gebruiker is verwijderd; 404 als hij net tijdens de vraag verwijderd werd), wordt user null. Is de server even niet bereikbaar (bv. hij herstart),
  // dan blijft de gebruiker ingelogd: je wordt nooit vanzelf uitgelogd.
  async loadMe() {
    try {
      const response = await fetch('/api/me');
      if (response.status === 401 || response.status === 404) {
        this.user.set(null);
      } else if (response.ok) {
        this.user.set(await response.json());
      }
    } catch {
      // Geen verbinding met de server: de gebruiker blijft zoals hij was
    }
  }

  // Een profielfoto uploaden. Een bestand sturen we als FormData, niet als JSON: de browser zet dan zelf de
  // juiste Content-Type. De naam avatar is dezelfde als in upload.single('avatar') op de server.
  async uploadAvatar(file: File) {
    const formData = new FormData();
    formData.append('avatar', file);

    const user = await api('/me/avatar', { method: 'POST', body: formData });
    this.user.set(user);   // de server stuurt de gebruiker met zijn nieuwe foto terug
  }

  // Eigen gegevens aanpassen: de server stuurt de bijgewerkte gebruiker terug
  async updateMe(firstName: string, lastName: string, phone: string) {
    const user = await sendJson('PUT', '/me', { firstName: firstName, lastName: lastName, phone: phone });
    this.user.set(user);
  }

  // Het eigen wachtwoord wijzigen; de server kijkt eerst het huidige wachtwoord na
  async changePassword(currentPassword: string, newPassword: string) {
    await sendJson('PUT', '/me/password', { currentPassword: currentPassword, newPassword: newPassword });
  }
}
