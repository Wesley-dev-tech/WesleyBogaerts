import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';
import { Role } from '../models/user';

// Staat na authGuard in canActivate. Angular start beide guards tegelijk: bij het openen van de app
// is de gebruiker hier dus misschien nog niet opgehaald. Dan halen we hem eerst zelf op.
// De toegelaten rollen staan bij de route in data: { roles: [...] }.
export const roleGuard: CanActivateFn = async (route) => {
  // Eerst alles opvragen met inject(), pas daarna await
  const auth = inject(Auth);
  const router = inject(Router);

  const roles = route.data['roles'] as Role[];

  if (!auth.isLoggedIn()) {
    await auth.loadMe();
  }
  if (!auth.isLoggedIn()) {
    return router.createUrlTree(['/login']);   // niet ingelogd: authGuard stuurt ook naar de loginpagina
  }

  if (auth.hasRole(...roles)) {
    return true;
  }
  // Een rol die hier niet mag (bv. een badgeowner) gaat naar zijn profiel, dat mag iedereen
  return router.createUrlTree(['/profile']);
};
