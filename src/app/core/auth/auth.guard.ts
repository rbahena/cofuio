import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/**
 * Protects private workspace routes (no guest sessions allowed in V1).
 */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.waitUntilReady();

  return auth.isAuthenticated() ? true : router.createUrlTree(['/login']);
};

/**
 * Redirects already signed-in users away from auth pages.
 */
export const guestOnlyGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  await auth.waitUntilReady();

  return auth.isAuthenticated() ? router.createUrlTree(['/app']) : true;
};
