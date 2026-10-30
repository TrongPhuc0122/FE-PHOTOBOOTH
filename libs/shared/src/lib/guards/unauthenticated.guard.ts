import { inject, Injector } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateFn, createUrlTreeFromSnapshot } from '@angular/router';
import { map } from 'rxjs';
import { AUTH_SERVICE } from '../tokens';

export const unauthenticatedGuard: CanActivateFn = (route, state) => {
  const authService = inject(AUTH_SERVICE);
  const injector = inject(Injector);

  return toObservable(authService.user, { injector }).pipe(
    map((user) => {
      if (user) {
        return createUrlTreeFromSnapshot(route, ['/dashboard']);
      } else return true;
    })
  );
};
