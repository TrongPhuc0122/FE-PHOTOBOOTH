import { inject, Injector } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import {
  CanActivateChildFn,
  CanActivateFn,
  createUrlTreeFromSnapshot,
} from '@angular/router';
import { AuthService } from '../services/auth.service';
import { first, map } from 'rxjs';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

export const authenticationGuard: CanActivateFn | CanActivateChildFn = (
  route,
  state
) => {
  const authService = inject(AuthService);
  const notification = inject(DNotification);
  const injector = inject(Injector);

  return toObservable(authService.user, { injector }).pipe(
    map((user) => {
      if (user && user.companyId) {
        return true;
      }

      notification.notify({
        type: DNotificationType.Error,
        title: $localize`:@@shared.label.notif:Thông báo`,
        message: $localize`:@@authentication.message.invalid:Vui lòng đăng nhập vào tài khoản của bạn để truy cập vào trang này!`,
      });
      return createUrlTreeFromSnapshot(route, ['/'], { returnUrl: state.url });
    }),
    first()
  );
};
