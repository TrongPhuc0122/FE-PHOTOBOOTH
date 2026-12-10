import { inject } from '@angular/core';
import {
  CanActivateChildFn,
  CanActivateFn,
  createUrlTreeFromSnapshot,
} from '@angular/router';
import { AuthService } from '../services/auth.service';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

/** Chưa đăng nhập thì về trang login, kèm returnUrl để quay lại sau khi đăng nhập. */
export const authenticationGuard: CanActivateFn | CanActivateChildFn = (
  route,
  state
) => {
  if (inject(AuthService).user()) return true;

  inject(DNotification).notify({
    type: DNotificationType.Error,
    title: $localize`:@@shared.label.notif:Thông báo`,
    message: $localize`:@@authentication.message.invalid:Vui lòng đăng nhập vào tài khoản của bạn để truy cập vào trang này!`,
  });

  return createUrlTreeFromSnapshot(route, ['/'], { returnUrl: state.url });
};
