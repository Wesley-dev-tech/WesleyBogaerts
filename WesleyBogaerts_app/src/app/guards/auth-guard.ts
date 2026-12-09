import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from '../services/auth';

// Bewaakt de routes waar je voor ingelogd moet zijn: wie niet ingelogd is, gaat naar de loginpagina
export const authGuard: CanActivateFn = async () => {
  // Eerst alles opvragen met inject(), pas daarna await
  const auth = inject(Auth);
  const router = inject(Router);

  await auth.loadMe();   // is de cookie nog geldig?

  if (auth.isLoggedIn()) {
    return true;   // doorgaan naar de pagina
  }
  return router.createUrlTree(['/login']);   // anders naar de loginpagina
};
