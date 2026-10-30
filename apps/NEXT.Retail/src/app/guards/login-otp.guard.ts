import { CanActivateFn, createUrlTreeFromSnapshot } from '@angular/router';

export const loginOtpGuard: CanActivateFn = (route, state) => {

  const tokenProvider = route.queryParams['tokenProvider'];
  const userName = route.queryParams['userName'];
  const isTwoFactorEnabled =
    route.queryParams['isTwoFactorEnabled'] !== undefined;

  if (tokenProvider && userName && isTwoFactorEnabled) {
    return true;
  }

  return createUrlTreeFromSnapshot(route, ['/']);
};
