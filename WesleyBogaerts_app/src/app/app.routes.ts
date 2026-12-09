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

// De startpagina: een badgeowner gaat naar zijn profiel, de andere rollen naar de badgeowners
// (de begroeting staat daar in de band). Is de gebruiker nog niet opgehaald, dan kiezen we badgeowners:
// authGuard haalt hem dan op en roleGuard stuurt een badgeowner alsnog naar zijn profiel.
function startPage() {
  const auth = inject(Auth);
  return auth.hasRole('badgeowner') ? 'profile' : 'badgeowners';
}

export const routes: Routes = [
  { path: '', redirectTo: startPage, pathMatch: 'full' },
  { path: 'login', component: Login, canActivate: [guestGuard] },   // enkel als je nog niet ingelogd bent
  { path: 'profile', component: Profile, canActivate: [authGuard] },   // iedereen die ingelogd is
  {
    path: 'badgeowners', component: Badgeowners, canActivate: [authGuard, roleGuard],
    data: { roles: ['superadmin', 'noc', 'security', 'client'] }
  },
  // new staat voor :id, anders leest de router "new" als een id
  {
    path: 'badgeowners/new', component: BadgeownerNew, canActivate: [authGuard, roleGuard],
    data: { roles: ['superadmin', 'noc', 'client'] }
  },
  {
    path: 'badgeowners/:id', component: BadgeownerDetailPage, canActivate: [authGuard, roleGuard],
    data: { roles: ['superadmin', 'noc', 'security', 'client'] }
  },
  { path: 'clients', component: Clients, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin', 'noc'] } },
  { path: 'infrastructuur', component: Infrastructure, canActivate: [authGuard, roleGuard], data: { roles: ['superadmin'] } },
  { path: '**', redirectTo: '' }
];
