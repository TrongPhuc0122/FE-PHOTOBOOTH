import { inject, Injector } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { CanActivateChildFn, CanActivateFn } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { first, map } from 'rxjs';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

export const authorizationGuard: CanActivateFn | CanActivateChildFn = (
  route,
  state
) => {
  const authService = inject(AuthService);
  const notification = inject(DNotification);
  const injector = inject(Injector);

  return toObservable(authService.permissions, { injector }).pipe(
    map((userPermisisons) => {
      const requiredPermissions =
        (route.data?.['authOptions']?.permissions as string[]) || [];
      const isRequiredAll =
        (route.data?.['authOptions']?.isRequiredAll as boolean) ?? true;

      if (
        !requiredPermissions.length || isRequiredAll
          ? requiredPermissions.every((p) => userPermisisons.includes(p))
          : requiredPermissions.some((p) => userPermisisons.includes(p))
      ) {
        return true;
      }

      notification.notify({
        type: DNotificationType.Error,
        title: $localize`:@@shared.label.notif:Thông báo`,
        message: $localize`:@@authorization.message.invalid:Tài khoản của bạn không thể truy cập vào trang này!`,
      });
      return false;
    }),
    first()
  );
};
