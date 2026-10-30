import { inject } from '@angular/core';
import { CanActivateFn, createUrlTreeFromSnapshot } from '@angular/router';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

export const resetPasswordGuard: CanActivateFn = (route, state) => {
  const notification = inject(DNotification);

  const token = route.queryParams['token'];
  const userName = route.queryParams['userName'];

  if (token && userName) {
    return true;
  }

  notification.notify({
    type: DNotificationType.Error,
    message: $localize`:@@resetPassword.message.invalid:Không tìm thấy thông tin khôi phục mật khẩu từ máy chủ. Vui lòng thử lại!`,
  });

  return createUrlTreeFromSnapshot(route, ['/']);
};
