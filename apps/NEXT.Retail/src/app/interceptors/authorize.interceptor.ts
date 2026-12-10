import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpRequest,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { LocaleService } from '../services/locale.service';

const withToken = (req: HttpRequest<unknown>, token: string, language: string) =>
  req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
      'Accept-Language': language,
    },
  });

/**
 * Gắn Bearer token cho mọi request tới backend Photobooth.
 * Gặp 401 thì refresh token một lần rồi gửi lại; refresh thất bại thì đăng xuất.
 */
export const authorizeInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const language = inject(LocaleService).getAcceptLanguageHeader();

  const user = authService.user();

  if (!user || !authService.isApiRequest(req.url) || authService.isAnonymousAuthRequest(req.url)) {
    return next(req);
  }

  return next(withToken(req, user.accessToken, language)).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }

      return authService.refreshUser().pipe(
        catchError(() => {
          authService.logout();
          return throwError(() => error);
        }),
        switchMap((refreshed) => next(withToken(req, refreshed.accessToken, language)))
      );
    })
  );
};
