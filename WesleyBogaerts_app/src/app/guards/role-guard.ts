import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';
import { Role } from '../models/user';

// Komt na authGuard: de gebruiker is dus al opgehaald.
// De toegelaten rollen staan bij de route in data: { roles: [...] }.
export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(Auth);
  const router = inject(Router);

  const roles = route.data['roles'] as Role[];

  if (auth.hasRole(...roles)) {
    return true;
  }
  // Een rol die hier niet mag (bv. een badgeowner) gaat naar zijn profiel, dat mag iedereen
  return router.createUrlTree(['/profile']);
};
