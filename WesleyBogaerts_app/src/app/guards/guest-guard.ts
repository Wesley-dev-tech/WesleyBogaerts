import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

// Het omgekeerde van authGuard: wie al ingelogd is, hoeft de loginpagina niet meer te zien
export const guestGuard: CanActivateFn = async () => {
  // Eerst alles opvragen met inject(), pas daarna await
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.loadMe();   // is de cookie nog geldig?

  if (auth.isLoggedIn()) {
    return router.createUrlTree(['/']);   // al ingelogd: naar de startpagina
  }
  return true;   // niet ingelogd: de loginpagina tonen
};
