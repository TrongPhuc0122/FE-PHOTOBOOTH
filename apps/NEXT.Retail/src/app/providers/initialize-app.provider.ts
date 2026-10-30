import { HttpClient } from '@angular/common/http';
import { inject, LOCALE_ID } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { switchMap, catchError, of, tap } from 'rxjs';
import { environment } from '../../environments/environment.development';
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

const configureEnvironment = (http: HttpClient) => {
  const config$ = http
    .get<{
      API_URL: string;
      APP_NAME: string;
      BASE_HREF: string;
    }>(`./config.json?v=${new Date().getTime()}`)
    .pipe(
      tap((config) => {
        environment.apiUrl = config.API_URL;
        environment.appName = config.APP_NAME;
      })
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

  if (environment.production) {
    return configureEnvironment(inject(HttpClient)).pipe(
      tap(() => {
        title.setTitle(`${environment.appName} - ${packageJson.version}`);
      }),
      switchMap(() => initialize())
    );
  } else {
    title.setTitle(`Dev - ${environment.appName}`);

    return initialize();
  }
};
