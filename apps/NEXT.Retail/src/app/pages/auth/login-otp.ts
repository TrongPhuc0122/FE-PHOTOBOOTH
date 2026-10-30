import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  LOCALE_ID,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  filter,
  finalize,
  interval,
  map,
  Subject,
  switchMap,
  takeUntil,
  takeWhile,
  tap,
} from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { isPlatformBrowser } from '@angular/common';
import { addSeconds, formatDistanceStrict } from 'date-fns';
import { enUS, vi } from 'date-fns/locale';
import { OtpInputComponent } from '@next/d-mat-component';
import { HttpContext } from '@angular/common/http';
import { ERROR_MESSAGE } from '@next.client/shared';

@Component({
  selector: 'login-otp',
  imports: [OtpInputComponent, ReactiveFormsModule],
  template: `
    <article
      class="p-5 py-8 mx-3 mt-[-175px] w-full z-10  bg-white/10 shadow-md rounded-2xl sm:px-10 sm:w-fit"
    >
      <section>
        <h1
          class="text-3xl font-bold mb-5 text-center text-[var(--mat-sys-primary)]"
          i18n="@@otp.page.title"
        >
          Xác thực OTP
        </h1>
      </section>
      <section class="min-w-[360p] flex justify-center items-center">
        <d-otp-input
          [size]="otpSize()"
          [formControl]="otpControl"
        ></d-otp-input>
      </section>
      <section class="mt-3">
        @if (resendTimer()) {
        <span i18n="@@otp.message.timer" class="mr-1"
          >Bạn có thể yêu cầu gửi lại mã OTP sau</span
        >
        <span class="text-[var(--mat-sys-primary)] font-medium text-wrap">{{
          resendTimer()
        }}</span>
        } @else {
        <a
          i18n="@@loginOtpBtnResendLabel"
          class="text-[var(--mat-sys-primary)] font-medium cursor-pointer"
          (click)="resendOtp()"
        >
          GỬI LẠI OTP
        </a>
        }
      </section>
    </article>
  `,
  styles: [
    `
      :host {
        @apply absolute inset-0 flex flex-col justify-center items-center;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginOtp {
  private readonly _route = inject(ActivatedRoute);
  private readonly _service = inject(AuthService);
  private readonly _platformId = inject(PLATFORM_ID);
  private readonly _localeId = inject(LOCALE_ID);
  private readonly _router = inject(Router);

  tokenProvider = this._route.snapshot.queryParams['tokenProvider'];
  isTwoFactorEnabled =
    this._route.snapshot.queryParams['isTwoFactorEnabled'] === 'true';
  userName = this._route.snapshot.queryParams['userName'];

  otpSize = signal<number>(6);

  otpControl = new FormControl(null, [
    Validators.minLength(this.otpSize()),
    Validators.maxLength(this.otpSize()),
    Validators.required,
  ]);

  destroy$ = new Subject<void>();

  status = signal<'idle' | 'pending' | 'resend' | 'resent'>('idle');

  resendTimer = signal<string | null>(null);

  resendTimerInterval = effect(() => {
    if (isPlatformBrowser(this._platformId)) {
      const status = this.status();

      if (status === 'pending' || status === 'resend') {
        const start = new Date();
        const due = addSeconds(start, 10);

        interval(1000)
          .pipe(
            map((_) => new Date().getTime() - due.getTime() < 0), // --> Should continue
            tap((shouldContinue) =>
              this.resendTimer.set(
                shouldContinue
                  ? formatDistanceStrict(due, new Date(), {
                      locale: this._localeId === 'vi' ? vi : enUS,
                    })
                  : null
              )
            ),
            takeWhile((shouldContinue) => shouldContinue)
          )
          .subscribe();
      }
    }
  });

  ngOnInit(): void {
    this.status.set('pending');
    const returnUrl = this._route.snapshot.queryParams['returnUrl'];

    this.otpControl.valueChanges
      .pipe(
        takeUntil(this.destroy$),
        filter(
          (_) =>
            this.otpControl.valid &&
            !!returnUrl &&
            !!this.tokenProvider &&
            !!this.userName
        ),
        switchMap((value) =>
          this._service.login2FA(
            this.userName,
            value!,
            this.tokenProvider,
            new HttpContext().set(
              ERROR_MESSAGE,
              $localize`:@@otp.message.error:Đăng nhập thất bại`
            )
          )
        )
      )
      .subscribe(() => returnUrl && this._router.navigate(returnUrl));
  }

  resendOtp() {
    this.status.set('resend');
    this._service
      .resendLoginOtp(
        this.userName,
        this.isTwoFactorEnabled,
        this.tokenProvider
      )
      .pipe(finalize(() => this.status.set('resent')))
      .subscribe();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
