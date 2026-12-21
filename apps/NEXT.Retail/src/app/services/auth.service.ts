import { HttpClient, HttpContext } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  catchError,
  defer,
  filter,
  finalize,
  interval,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import {
  ENABLE_ERROR_ALERT,
  StorageService,
  AuthService as IAuthService,
} from '@next.client/shared';
import { SKIP_LOADING } from '@next/d-mat-component';
import { environment } from '../../environments/environment';
import { AuthenticationResult, AuthUser } from '../models/auth/auth-user';
import { AccountDetail } from '../models/account/account';
import { ALL_PERMISSIONS, Permission, permissionsOfRoles } from '../utils/permissions';

export type LoginOutcome = 'authenticated' | 'two-factor';

/** Làm mới access token khi còn ít hơn chừng này thời gian. */
const REFRESH_BEFORE_EXPIRY_MS = 2 * 60 * 1000;
const SILENT_REFRESH_CHECK_MS = 60 * 1000;

/**
 * Xác thực với backend Photobooth (/api/Auth/*).
 * Backend trả access token (JWT) + refresh token dạng chuỗi; refresh token chỉ dùng được một lần.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService implements IAuthService {
  private readonly _router = inject(Router);
  private readonly _storage = inject(StorageService);
  private readonly _http = inject(HttpClient);

  private readonly AUTHENTICATED_USER_KEY = 'authenticated-user';

  private readonly _user = signal<AuthUser | null>(null);
  readonly user = this._user.asReadonly();

  /**
   * Backend kiểm tra quyền ở server (PermissionAuthorizationHandler) và không đưa quyền vào token,
   * nên FE suy ra quyền từ vai trò lấy qua GET /api/Auth/Me (xem utils/permissions.ts).
   * Chỉ dùng để ẩn/hiện giao diện.
   */
  readonly permissions = computed<string[]>(() => {
    if (!this._user()) return [];
    const roles = this._user()?.roles;
    // Chưa tải được vai trò (roles undefined, ví dụ /Me lỗi): chưa biết nên không chặn giao diện,
    // backend vẫn trả 403. Đã tải mà không có vai trò nào được biết: không có quyền gì.
    if (roles === undefined) return ALL_PERMISSIONS;
    return permissionsOfRoles(roles);
  });

  hasPermission(...required: Permission[]): boolean {
    const granted = this.permissions();
    return required.every((p) => granted.includes(p));
  }

  /** Request refresh đang chạy, dùng chung để nhiều request 401 cùng lúc chỉ refresh một lần. */
  private _refreshInFlight$: Observable<AuthUser> | null = null;

  private get authUrl() {
    return `${environment.apiUrl}/api/Auth`;
  }

  constructor() {
    this.registerSilentRefresh();
  }

  /** Request này có cần gắn Bearer token không (chỉ API của backend, trừ các endpoint đăng nhập). */
  isApiRequest(url: string): boolean {
    return !!environment.apiUrl && url.startsWith(environment.apiUrl);
  }

  isAnonymousAuthRequest(url: string): boolean {
    return /\/api\/Auth\/(Login|Login2FA|Refresh|ResendLoginOtp|ForgotPasswordByEmail|ResetPassword)/i.test(url);
  }

  login(username: string, password: string, context?: HttpContext): Observable<LoginOutcome> {
    return this._http
      .post<AuthenticationResult>(
        `${this.authUrl}/Login`,
        { userName: username, password },
        { context }
      )
      .pipe(
        map((result) => {
          if (!result.accessToken && result.twoFactorEnabled) {
            this._router.navigate(['/auth/otp-login'], {
              queryParams: {
                userName: result.userName || username,
                tokenProvider: 'Email',
                isTwoFactorEnabled: true,
              },
            });
            return 'two-factor' as const;
          }

          this.setAuthUser(result, username);
          return 'authenticated' as const;
        }),
        switchMap((outcome) =>
          outcome === 'authenticated'
            ? this.loadRoles().pipe(map(() => outcome))
            : of(outcome)
        )
      );
  }

  login2FA(username: string, code: string, context?: HttpContext): Observable<AuthUser> {
    return this._http
      .post<AuthenticationResult>(
        `${this.authUrl}/Login2FA`,
        { userName: username, code },
        { context }
      )
      .pipe(
        map((result) => this.setAuthUser(result, username)),
        switchMap((user) => this.loadRoles().pipe(map(() => user)))
      );
  }

  resendLoginOtp(username: string): Observable<unknown> {
    return this._http.post(
      `${this.authUrl}/ResendLoginOtp/${encodeURIComponent(username)}`,
      {}
    );
  }

  logout(): void {
    this.removeAuthUser();
    this._router.navigateByUrl('/');
  }

  /** Gọi trong APP_INITIALIZER: khôi phục phiên từ localStorage, refresh nếu token đã hết hạn. */
  loadUser(): Observable<AuthUser | null> {
    return defer(() => {
      const stored = this._storage.getItem<AuthUser>(this.AUTHENTICATED_USER_KEY);

      // Bỏ dữ liệu cũ của bản Retail (accessToken là object) hoặc dữ liệu hỏng
      if (
        !stored ||
        typeof stored.accessToken !== 'string' ||
        typeof stored.refreshToken !== 'string'
      ) {
        this.removeAuthUser();
        return of(null);
      }

      this._user.set(stored);
      const session$ =
        this.msUntilExpiry(stored.accessToken) > 0 ? of(stored) : this.refreshUser();

      // Cập nhật vai trò mỗi lần mở app (admin có thể đã đổi vai trò của tài khoản)
      return session$.pipe(
        switchMap(() => this.loadRoles()),
        map(() => this._user())
      );
    }).pipe(
      catchError(() => {
        this.removeAuthUser();
        return of(null);
      })
    );
  }

  /** Đổi refresh token lấy cặp token mới. Lỗi thì xoá phiên đăng nhập. */
  refreshUser(): Observable<AuthUser> {
    const current = this._user();
    if (!current) return throwError(() => new Error('Not authenticated'));

    if (!this._refreshInFlight$) {
      this._refreshInFlight$ = this._http
        .post<AuthenticationResult>(
          `${this.authUrl}/Refresh`,
          { refreshToken: current.refreshToken },
          {
            context: new HttpContext()
              .set(ENABLE_ERROR_ALERT, false)
              .set(SKIP_LOADING, true),
          }
        )
        .pipe(
          map((result) => this.setAuthUser(result, current.username)),
          catchError((error) => {
            this.removeAuthUser();
            return throwError(() => error);
          }),
          finalize(() => (this._refreshInFlight$ = null)),
          shareReplay(1)
        );
    }

    return this._refreshInFlight$;
  }

  forgotPassword(email: string, context?: HttpContext): Observable<unknown> {
    return this._http.post<unknown>(
      `${this.authUrl}/ForgotPasswordByEmail/${encodeURIComponent(email)}`,
      {},
      { context }
    );
  }

  confirmEmail(token: string, email: string, context?: HttpContext): Observable<unknown> {
    return this._http.put<unknown>(
      `${this.authUrl}/ConfirmEmail`,
      { token, email },
      { context }
    );
  }

  sendEmailConfirmationLink(email: string, context?: HttpContext): Observable<unknown> {
    return this._http.post<unknown>(
      `${this.authUrl}/SendEmailConfirmationLink/${encodeURIComponent(email)}`,
      {},
      { context }
    );
  }

  resetPassword(
    body: { userName: string; token: string; password?: string; confirmPassword?: string },
    context?: HttpContext
  ): Observable<unknown> {
    const { userName, token, password } = body;
    return this._http.post<unknown>(
      `${this.authUrl}/ResetPassword`,
      { userName, token, password },
      { context }
    );
  }

  changePassword(
    body: { oldPassword: string; password: string },
    context?: HttpContext
  ): Observable<unknown> {
    return this._http.put<unknown>(`${this.authUrl}/ChangePassword`, body, { context });
  }

  /** GET /api/Auth/Me (AccountDto: id, fullName, userName, email, emailConfirmed, roles). */
  getUser(context?: HttpContext): Observable<AccountDetail> {
    return this._http.get<AccountDetail>(`${this.authUrl}/Me`, { context });
  }

  updateUser(
    body: { fullName: string; email: string | null; twoFactorEnabled: boolean },
    context?: HttpContext
  ): Observable<unknown> {
    return this._http.put<unknown>(`${this.authUrl}/UpdateProfile`, body, { context });
  }

  /**
   * Lấy vai trò của người dùng (GET /api/Auth/Me) để suy ra quyền.
   * Lỗi thì giữ vai trò đã lưu, không chặn đăng nhập.
   */
  loadRoles(): Observable<string[]> {
    return this.getUser(
      new HttpContext().set(ENABLE_ERROR_ALERT, false).set(SKIP_LOADING, true)
    ).pipe(
      map((account) => (account.roles ?? []).map((r) => r.name).filter(Boolean)),
      tap((roles) => {
        const current = this._user();
        if (!current) return;
        const user: AuthUser = { ...current, roles };
        this._storage.setItem(this.AUTHENTICATED_USER_KEY, user);
        this._user.set(user);
      }),
      catchError(() => of(this._user()?.roles ?? []))
    );
  }

  //#region Private Methods
  private setAuthUser(result: AuthenticationResult, fallbackUserName: string): AuthUser {
    const claims = this.decodeToken(result.accessToken) ?? {};
    const user: AuthUser = {
      id: claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'] ?? '',
      username:
        claims['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'] ??
        result.userName ??
        fallbackUserName,
      fullName: claims['fullname'] ?? '',
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      // Refresh token không trả vai trò: giữ vai trò của phiên hiện tại (undefined = chưa tải)
      roles: this._user()?.roles,
      // /api/Auth/Me chưa trả twoFactorEnabled; AuthenticationResult thì có
      twoFactorEnabled: result.twoFactorEnabled ?? this._user()?.twoFactorEnabled,
    };

    this._storage.setItem(this.AUTHENTICATED_USER_KEY, user);
    this._user.set(user);
    return user;
  }

  private removeAuthUser(): void {
    this._user.set(null);
    this._storage.removeItem(this.AUTHENTICATED_USER_KEY);
  }

  private registerSilentRefresh(): void {
    interval(SILENT_REFRESH_CHECK_MS)
      .pipe(
        takeUntilDestroyed(),
        map(() => this._user()),
        filter((user): user is AuthUser => !!user),
        filter((user) => this.msUntilExpiry(user.accessToken) < REFRESH_BEFORE_EXPIRY_MS),
        switchMap(() => this.refreshUser().pipe(catchError(() => of(null)))),
        tap((user) => {
          if (!user) this._router.navigateByUrl('/');
        })
      )
      .subscribe();
  }

  /** Số ms còn lại trước khi token hết hạn; token hỏng coi như đã hết hạn. */
  private msUntilExpiry(token: string): number {
    const exp = this.decodeToken(token)?.['exp'];
    return typeof exp === 'number' ? exp * 1000 - Date.now() : -1;
  }

  private decodeToken(token?: string): Record<string, any> | null {
    if (!token) return null;
    try {
      const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(json);
    } catch {
      return null;
    }
  }
  //#endregion
}
