import { HttpClient } from '@angular/common/http';
import { inject, LOCALE_ID } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { switchMap, catchError, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthService } from '../services/auth.service';
import packageJson from '../../../../../package.json';
import { Router } from '@angular/router';
import { LocaleService } from '../services/locale.service';

const setPreferredLocale = (service: LocaleService, localeId: string) => {
  if (environment.production) {
    const preferredLocale = service.getLocale();
    if (localeId !== preferredLocale) {
      const currentPath =
        window.location.pathname +
        window.location.search +
        window.location.hash;
      const currentUri = currentPath.replace(/^\/(vi|en)/, '');

      window.location.href = `/${preferredLocale}${currentUri}`;
    }
  }
};

const configValue = (value?: string | null): string =>
  value && !value.includes('${') ? value.trim() : '';

const configureEnvironment = (http: HttpClient) => {
  const config$ = http
    .get<{
      API_URL: string;
      APP_NAME: string;
      BASE_HREF: string;
    }>(`./config.json?v=${new Date().getTime()}`)
    .pipe(
      tap((config) => {
        // Chỉ ghi đè khi có giá trị thật: "" hoặc placeholder chưa thay ("${API_URL}") => giữ environment.ts
        const apiUrl = configValue(config?.API_URL);
        const appName = configValue(config?.APP_NAME);
        // Service tự nối "/api/...": bỏ "/" và "/api" thừa ở cuối (tránh gọi /api/api/... => 401)
        if (apiUrl) environment.apiUrl = apiUrl.replace(/\/+$/, '').replace(/\/api$/i, '');
        if (appName) environment.appName = appName;
        console.info(`[config] API: ${environment.apiUrl}`);
      }),
      // Không có / lỗi config.json: dùng environment.ts
      catchError(() => of(null))
    );

  return config$;
};

export const appInitializer = () => {
  const title = inject(Title);
  const router = inject(Router);
  const authService = inject(AuthService);

  setPreferredLocale(inject(LocaleService), inject(LOCALE_ID));

  const initialize = () =>
    authService.loadUser().pipe(
      catchError((error) => {
        console.warn('Refresh tokens failed, skipping...', error);
        router.navigate(['/']);
        return of(error);
      })
    );

  // config.json được đọc ở cả dev lẫn production để đổi backend không cần build lại
  return configureEnvironment(inject(HttpClient)).pipe(
    tap(() =>
      title.setTitle(
        environment.production
          ? `${environment.appName} - ${packageJson.version}`
          : `Dev - ${environment.appName}`
      )
    ),
    switchMap(() => initialize())
  );
};
