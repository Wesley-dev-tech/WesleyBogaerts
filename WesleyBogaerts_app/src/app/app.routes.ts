import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { guestGuard } from './guards/guest-guard';
import { roleGuard } from './guards/role-guard';
import { Auth } from './services/auth';
import { Login } from './pages/login';
import { Profile } from './pages/profile';
import { Badgeowners } from './pages/badgeowners';
import { BadgeownerNew } from './pages/badgeowner-new';
import { BadgeownerDetailPage } from './pages/badgeowner-detail-page';
import { Clients } from './pages/clients';
import { Infrastructure } from './pages/infrastructure';

// De startpagina: een badgeowner gaat naar zijn eigen badge, de andere rollen naar de badgeowners.
// Is de gebruiker nog niet opgehaald, dan kiezen we badgeowners: authGuard haalt hem dan op en roleGuard
// stuurt een badgeowner alsnog naar zijn eigen badge.
function startPage() {
  const auth = inject(Auth);
  return auth.hasRole('badgeowner') ? 'profile' : 'badgeowners';
}

// Alle routes van de app; de guards bepalen wie op welke pagina mag
export const routes: Routes = [
  { path: '', redirectTo: startPage, pathMatch: 'full' },
  { path: 'login', component: Login, canActivate: [guestGuard] },   // enkel als je nog niet ingelogd bent
  // Mijn badge: de startpagina van een badgeowner, met zijn badge en zijn serverruimtes
  { path: 'profile', component: Profile, canActivate: [authGuard, roleGuard], data: { roles: ['badgeowner'] } },
  {
    path: 'badgeowners', component: Badgeowners, canActivate: [authGuard, roleGuard],
    data: { roles: ['superadmin', 'noc', 'security', 'client'] },
    // Een badgeowner bekijken of aanmaken opent als een venster boven de lijst: de lijst blijft staan
    // en het venster komt in de router-outlet van de lijst. new staat voor :id, anders leest de router
    // "new" als een id.
    children: [
      { path: 'new', component: BadgeownerNew, canActivate: [roleGuard], data: { roles: ['superadmin', 'noc', 'client'] } },
      { path: ':id', component: BadgeownerDetailPage }
    ]
  },
  { path: 'clients', component: Clients, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin', 'noc'] } },
  { path: 'infrastructuur', component: Infrastructure, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin'] } },
  { path: '**', redirectTo: '' }
];
