import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { guestGuard } from './guards/guest-guard';
import { Login } from './pages/login';
import { Profile } from './pages/profile';

export const routes: Routes = [
  { path: '', redirectTo: 'profile', pathMatch: 'full' },
  { path: 'login', component: Login, canActivate: [guestGuard] },   // enkel als je nog niet ingelogd bent
  { path: 'profile', component: Profile, canActivate: [authGuard] },   // iedereen die ingelogd is
  { path: '**', redirectTo: '' }
];
