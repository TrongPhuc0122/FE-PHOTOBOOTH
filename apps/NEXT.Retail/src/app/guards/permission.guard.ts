import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { NavItem } from '@next.client/shared';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { AuthService } from '../services/auth.service';
import { navItems } from '../utils/nav-items';
import { Permission } from '../utils/permissions';

/** Trang đầu tiên trong menu mà người dùng có quyền xem; null nếu không có trang nào. */
export function firstAccessibleRoute(granted: string[]): string | null {
  const walk = (items: NavItem[]): string | null => {
    for (const item of items) {
      const required = item.authOptions?.permissions ?? [];
      const ok = item.authOptions?.isRequiredAll === false
        ? required.some((p) => granted.includes(p))
        : required.every((p) => granted.includes(p));
      if (!ok) continue;
      if (typeof item.routerLink === 'string') return item.routerLink;
      const child = walk(item.children ?? []);
      if (child) return child;
    }
    return null;
  };
  return walk(navItems);
}

/**
 * Chặn trang mà vai trò hiện tại không có quyền (route data: { permissions: [...] }).
 * Đặt sau authenticationGuard. Không đủ quyền thì chuyển về trang đầu tiên được phép xem,
 * tránh mở trang rồi nhận một loạt lỗi 403 từ backend.
 */
export const permissionGuard: CanActivateFn | CanActivateChildFn = (route) => {
  const required = (route.data?.['permissions'] ?? []) as Permission[];
  const auth = inject(AuthService);
  if (!required.length || auth.hasPermission(...required)) return true;

  const router = inject(Router);
  const fallback = firstAccessibleRoute(auth.permissions());
  const current = router.url.split('?')[0];

  // Vừa đăng nhập (về /dashboard mặc định) hoặc mở thẳng link: chuyển trang, không báo lỗi
  const fromAppPage = router.navigated && current !== '/' && !current.startsWith('/auth');
  // Kể cả khi fallback trùng trang hiện tại: không báo thì người dùng tưởng link bị hỏng
  if (fallback && fromAppPage) {
    inject(DNotification).notify({
      type: DNotificationType.Error,
      title: $localize`:@@shared.label.notif:Thông báo`,
      message: $localize`:@@permission.message.denied:Bạn không có quyền truy cập trang này!`,
    });
  }

  return router.parseUrl(fallback ?? '/not-found');
};
