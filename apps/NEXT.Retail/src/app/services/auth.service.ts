import { HttpClient, HttpContext, HttpHeaders } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { AuthUser } from '../models/auth/auth-user';
import { filter, interval, map, Observable, of, tap } from 'rxjs';
import { LoginOtpResponse } from '../models/auth/login-otp-response';
import { Router } from '@angular/router';
import { Branch } from '../models/company/branch';
import { environment } from '../../environments/environment.development';
import {
  ENABLE_ERROR_ALERT,
  StorageService,
  AuthService as IAuthService,
} from '@next.client/shared';
import { AccountDetail } from '../models/account/account';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SKIP_LOADING } from '@next/d-mat-component';
import { addHours } from 'date-fns';

@Injectable({
  providedIn: 'root',
})
export class AuthService implements IAuthService {
  private readonly _router = inject(Router);
  private readonly _storage = inject(StorageService);
  private readonly _http = inject(HttpClient);

  private readonly AUTHENTICATED_USER_KEY = 'authenticated-user';

  private readonly _user = signal<AuthUser | null>(null);
  get user() {
    return computed(() => {
      if (this._user()) {
        const userInResponse = { ...this._user() } as any;

        userInResponse.username = userInResponse.userName;
        delete userInResponse.userName;

        return userInResponse as AuthUser;
      }

      return null;
    });
  }

  get permissions() {
    return computed(() => {
      const user = this.user();
      const permissions = user
        ? this.decodeToken(user.accessToken.token)[
            'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
          ]
        : [];

      return permissions;
    });
  }

  constructor() {
    this.registerSilentRefreshUser();
  }

  login(
    username: string,
    password: string,
    context?: HttpContext
  ): Observable<AuthUser | LoginOtpResponse> {
    return this._http
      .post<AuthUser | LoginOtpResponse>(
        `${environment.apiUrl}/api/Authentication/Login`,
        {
          userName: username,
          password,
          branchId: this._storage.getItem<Branch>('branch')?.id,
        },
        { context }
      )
      .pipe(
        tap((response: AuthUser | LoginOtpResponse) => {
          if ('isTwoFactorEnabled' in response) {
            let otpResponse = response as LoginOtpResponse;
            this._router.navigate(['/authentication/login-otp'], {
              queryParams: {
                usernme: otpResponse.userName,
                tokenProvider: otpResponse.tokenProvider,
                isTwoFactorEnabled: otpResponse.isTwoFactorEnabled,
              },
            });
          } else {
            //JWT Token if 2fa disabled or after Logged in by 2fa
            this.setAuthUser(response);
          }
        })
      );
  }

  logout() {
    this.removeAuthUser();
    this._router.navigateByUrl('/');
  }

  loadUser(): Observable<AuthUser | null> {
    const user: AuthUser | null = this._storage.getItem<AuthUser>(
      this.AUTHENTICATED_USER_KEY
    );

    if (!user) {
      return of(null);
    }

    const expStamp = this.decodeToken(user.accessToken.token)['exp'];

    const isValid = new Date().getTime() < expStamp * 1000;

    if (isValid) {
      this.setAuthUser(user);
      return of(user);
    } else return this.refreshUser(user).pipe(map((response) => response));
  }

  refreshUser(user: AuthUser, context?: HttpContext): Observable<AuthUser> {
    let headers: HttpHeaders = new HttpHeaders();
    headers = headers.set('CompanyId', user.companyId ?? '');
    headers = headers.set('BranchId', `${user.branch.id ?? ''}`);

    const _context =
      context || new HttpContext().set(ENABLE_ERROR_ALERT, false);

    return this._http
      .post<AuthUser>(
        `${environment.apiUrl}/api/Authentication/RefreshToken`,
        { refreshToken: user.refreshToken.token },
        { headers, context: _context }
      )
      .pipe(tap(this.setAuthUser.bind(this)));
  }

  forgotPassword(email: string, context?: HttpContext): Observable<unknown> {
    return this._http.post<unknown>(
      `${environment.apiUrl}/api/Authentication/ForgotPasswordByEmail/${email}`,
      {},
      { context }
    );
  }

  confirmEmail(
    token: string,
    email: string,
    context?: HttpContext
  ): Observable<unknown> {
    return this._http.put<unknown>(
      `${environment.apiUrl}/api/Authentication/ConfirmEmail`,
      { token, email },
      { context }
    );
  }

  sendEmailConfirmationLink(
    email: string,
    context?: HttpContext
  ): Observable<unknown> {
    return this._http.post<unknown>(
      `${environment.apiUrl}/api/Authentication/SendEmailConfirmationLink/${email}`,
      {},
      { context }
    );
  }

  login2FA(
    userame: string,
    code: string,
    tokenProvider: 'Email' | 'Phone',
    context?: HttpContext
  ): Observable<AuthUser> {
    return this._http
      .post<AuthUser>(
        `${environment.apiUrl}/api/Authentication/Login2FA`,
        {
          userName: userame,
          code,
          tokenProvider,
          branchId: this._storage.getItem<Branch>('branch')?.id,
        },
        { context: context }
      )
      .pipe(
        tap((response) => {
          this.setAuthUser(response);
        })
      );
  }

  resendLoginOtp(
    username: string,
    isTwoFactorEnabled: boolean,
    tokenProvider: 'Email' | 'Phone'
  ): Observable<LoginOtpResponse> {
    return this._http.post<LoginOtpResponse>(
      `${environment.apiUrl}/api/Authentication/ResendLoginOtp`,
      {
        userName: username,
        isTwoFactorEnabled,
        tokenProvider,
      }
    );
  }

  resetPassword(
    body: {
      userName: string;
      token: string;
      password?: string;
      confirmPassword?: string;
    },
    context?: HttpContext
  ): Observable<string> {
    return this._http.post<string>(
      `${environment.apiUrl}/api/Authentication/ResetPassword`,
      body,
      { context }
    );
  }

  changePassword(
    body: {
      oldPassword: string;
      password: string;
    },
    context?: HttpContext
  ): Observable<string> {
    return this._http.post<string>(
      `${environment.apiUrl}/api/Authentication/ChangePassword`,
      body,
      { context }
    );
  }

  getUser(context?: HttpContext): Observable<AccountDetail> {
    return this._http.get<AccountDetail>(
      `${environment.apiUrl}/api/Account/GetAccountByName`,
      { context }
    );
  }

  updateUser(
    body: {
      fullName: string;
      email: string | null;
      twoFactorEnabled: boolean;
    },
    context?: HttpContext
  ): Observable<AccountDetail> {
    return this._http.put<AccountDetail>(
      `${environment.apiUrl}/api/Authentication/UpdateAccount`,
      body,
      { context }
    );
  }

  setBranch(branch: Branch): void {
    const updatedUser = { ...this.user()!, branch: branch };
    this.setAuthUser(updatedUser);
  }

  //#region Private Methods
  private setAuthUser(user: AuthUser): void {
    if (user) {
      this._storage.setItem(this.AUTHENTICATED_USER_KEY, user);
      this._storage.setItem('branch', user.branch);
      this._user.set(user);
    }
  }

  private removeAuthUser(): void {
    this._user.set(null);
    this._storage.removeItem(this.AUTHENTICATED_USER_KEY);
  }

  private registerSilentRefreshUser(): void {
    interval(30 * 60 * 1000)
      .pipe(
        takeUntilDestroyed(),
        map(() => this.user()),
        filter(Boolean),
        filter((user) => {
          const expStamp = this.decodeToken(user.accessToken.token)['exp'];

          const willExpireWithin1Hour =
            new Date().getTime() >
            addHours(new Date(expStamp * 1000), -1).getTime();

          return willExpireWithin1Hour;
        })
      )
      .subscribe((tokens) =>
        this.refreshUser(
          tokens,
          new HttpContext()
            .set(ENABLE_ERROR_ALERT, false)
            .set(SKIP_LOADING, true)
        )
          .pipe(map((result) => result))
          .subscribe()
      );
  }

  private decodeToken(token?: string) {
    if (token) {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => {
            return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
          })
          .join('')
      );

      return JSON.parse(jsonPayload);
    }
    return null;
  }
  //#endregion
}
