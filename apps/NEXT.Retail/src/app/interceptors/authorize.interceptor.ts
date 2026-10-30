import { HttpInterceptorFn } from '@angular/common/http';
import { AuthService } from '../services/auth.service';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment.development';
import { LocaleService } from '../services/locale.service';

export const authorizeInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const localeService = inject(LocaleService);

  const user = authService.user();

  if (req.url.includes(environment.apiUrl) && user) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${user.accessToken.token}`,
        CompanyId: user.companyId || '',
        BranchId: `${user.branch.id}`,
        'Accept-Language': localeService.getAcceptLanguageHeader(),
      },
    });
  }

  return next(req);
};
