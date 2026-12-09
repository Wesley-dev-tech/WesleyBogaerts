import { Routes } from '@angular/router';
import { authGuard } from './guards/auth-guard';
import { Login } from './pages/login';
import { Profile } from './pages/profile';

export const routes: Routes = [
  { path: '', redirectTo: 'profile', pathMatch: 'full' },
  { path: 'login', component: Login },
  { path: 'profile', component: Profile, canActivate: [authGuard] },   // iedereen die ingelogd is
  { path: '**', redirectTo: '' }
];
