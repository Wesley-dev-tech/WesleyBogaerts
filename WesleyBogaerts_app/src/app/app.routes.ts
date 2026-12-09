import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { guestGuard } from './guards/guest-guard';
import { roleGuard } from './guards/role-guard';
import { Auth } from './services/auth';
import { Login } from './pages/login/login';
import { Profile } from './pages/profile/profile';
import { MyBadge } from './pages/my-badge/my-badge';
import { Badgeowners } from './pages/badgeowners/badgeowners';
import { Clients } from './pages/clients/clients';
import { Infrastructure } from './pages/infrastructure/infrastructure';
import { Contact } from './pages/contact/contact';

// De startpagina: een badgeowner gaat naar zijn eigen badge, de andere rollen naar de badgeowners.
// Is de gebruiker nog niet opgehaald, dan kiezen we badgeowners: authGuard haalt hem dan op en roleGuard
// stuurt een badgeowner alsnog naar zijn eigen badge.
function startPage() {
  const auth = inject(Auth);
  return auth.hasRole('badgeowner') ? 'mijn-badge' : 'badgeowners';
}

// Alle routes van de app; de guards bepalen wie op welke pagina mag
export const routes: Routes = [
  { path: '', redirectTo: startPage, pathMatch: 'full' },
  { path: 'login', component: Login, canActivate: [guestGuard] },   // enkel als je nog niet ingelogd bent
  // Mijn profiel: voor elke rol die ingelogd is
  { path: 'profile', component: Profile, canActivate: [authGuard] },
  // Mijn badge: de startpagina van een badgeowner, met zijn badge en zijn serverruimtes
  { path: 'mijn-badge', component: MyBadge, canActivate: [authGuard, roleGuard], data: { roles: ['badgeowner'] } },
  { path: 'badgeowners', component: Badgeowners, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin', 'noc', 'security', 'client'] } },
  // Een badgeowner aanmaken of bekijken is dezelfde pagina met een venster boven de lijst: de pagina leest uit de URL
  // welk venster open staat. new staat voor :id, anders leest de router "new" als een id.
  { path: 'badgeowners/new', component: Badgeowners, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin', 'noc', 'client'] } },
  { path: 'badgeowners/:id', component: Badgeowners, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin', 'noc', 'security', 'client'] } },
  { path: 'clients', component: Clients, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin', 'noc'] } },
  { path: 'infrastructuur', component: Infrastructure, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin'] } },
  // Contact: voor elke rol die ingelogd is
  { path: 'contact', component: Contact, canActivate: [authGuard] },
  { path: '**', redirectTo: '' }
];
