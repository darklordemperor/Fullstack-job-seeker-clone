import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserRole } from '../../domain/user.model';
import { AuthStore } from './auth.store';

export const authenticatedGuard: CanActivateFn = (_, state) => inject(AuthStore).isAuthenticated()
  ? true : inject(Router).createUrlTree(['/auth/login'], state.url ? { queryParams: { returnUrl: state.url } } : undefined);

export const roleGuard = (role: UserRole): CanActivateFn =>
  (_, state) => {
    const auth = inject(AuthStore);
    return auth.role() === role
      ? true
      : inject(Router).createUrlTree(['/auth/login'], state.url ? { queryParams: { returnUrl: state.url } } : undefined);
  };
