import { Component, effect, inject, LOCALE_ID, PLATFORM_ID, signal } from '@angular/core';
import { AuthService } from '../../services/auth.service';
import { ActivatedRoute } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpContext } from '@angular/common/http';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { interval, map, Subject, takeWhile, tap } from 'rxjs';
import { addMinutes, formatDistanceStrict } from 'date-fns';
import { enUS, vi } from 'date-fns/locale';
import { isPlatformBrowser } from '@angular/common';
import { SKIP_LOADING } from '@next/d-mat-component';
import {
  ENABLE_ALERT,
  ERROR_MESSAGE,
  SUCCESS_MESSAGE,
} from '@next.client/shared';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

@Component({
  selector: 'email-confirm',
  imports: [MatProgressSpinnerModule, MatIconModule, MatButtonModule],
  template: `
    <article
      class="p-5 py-8 mx-3 mt-[-175px] w-full z-10  bg-white/10 shadow-md rounded-2xl sm:px-10 sm:w-fit"
    >
      <section>
        <h1
          class="text-3xl font-bold mb-5 text-center text-[var(--mat-sys-primary)]"
          i18n="@@email.page.title"
        >
          Xác nhận Email
        </h1>
      </section>
      <section
        [class]="status()"
        class="rounded-lg border-2 border-solid p-3 flex items-center gap-3 min-w-[360p]"
      >
        @switch (status()) { @case ('processing') {
        <mat-spinner [diameter]="20" [strokeWidth]="3"></mat-spinner>
        <span i18n="@@email.message.processing"
          >Yêu cầu của bạn đang được xử lí...</span
        >
        } @case ('success') {
        <mat-icon>check</mat-icon>
        <span i18n="@@email.message.success"
          >Email của bạn đã được xác nhận!</span
        >
        } @case ('resent') {
        <mat-icon>check</mat-icon>
        <span i18n="@@email.message.resent"
          >Yêu câu gửi lại email xác thực thành công!</span
        >
        } @case ('error') {
        <mat-icon>cancel</mat-icon>
        <span i18n="@@email.message.resendFailed"
          >Yêu cầu của bạn không thành công!</span
        >
        } @case ('invalid') {
        <mat-icon>cancel</mat-icon>
        <span i18n="@@email.message.invalid"
          >Không tìm thấy email và mã xác thực!</span
        >
        } }
      </section>
      @if ((status() === 'error' || status() === 'invalid') && !!email) {
      <section class="mt-5">
        <button
          mat-flat-button
          class="w-full"
          [disabled]="!!resendTimer()"
          (click)="resendEmailConfirmationLink()"
          aria-describedby="Resend email confirmation button"
          i18n="@@email.button.resend"
        >
          Gửi lại email xác nhận @if (!!resendTimer()) {
          <span> sau {{ resendTimer() }}</span>
          }
        </button>
      </section>
      }
    </article>
  `,
  styles: [
    `
      :host {
        @apply absolute inset-0 flex flex-col justify-center items-center;
      }

      .processing {
        @apply border-[var(--mat-sys-primary)] text-[var(--mat-sys-primary)];
      }

      .error,
      .invalid {
        @apply border-[var(--mat-sys-error)] text-[var(--mat-sys-error)];
      }

      .success {
        @apply border-green-600 text-green-600;
      }
    `,
  ],
})
export class EmailConfirm {
  private readonly _service = inject(AuthService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _notification = inject(DNotification);
  private readonly _platformId = inject(PLATFORM_ID);
  private readonly _localeId = inject(LOCALE_ID);

  token = this._route.snapshot.queryParams['token'] || null;
  email = this._route.snapshot.queryParams['email'] || null;

  status = signal<
    'error' | 'processing' | 'success' | 'idle' | 'invalid' | 'resent'
  >('idle');

  destroy$ = new Subject<void>();
  resendTimer = signal<string | null>(null);

  resendTimerInterval = effect(() => {
    if (isPlatformBrowser(this._platformId)) {
      const status = this.status();

      if ((status === 'error' || status === 'invalid') && !!this.email) {
        const start = new Date();
        const due = addMinutes(start, 1);

        interval(1000)
          .pipe(
            map((_) => new Date().getTime() - due.getTime() < 0), // --> Should continue
            tap((shouldContinue) =>
              this.resendTimer.set(
                shouldContinue
                  ? formatDistanceStrict(due, new Date(), { locale: this._localeId === 'vi' ? vi : enUS })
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
    this.status.set('success');
    if (!!this.token && !!this.email) {
      this.status.set('processing');
      this._service
        .confirmEmail(
          this.token,
          this.email,
          new HttpContext()
            .set(SKIP_LOADING, true)
            .set(ENABLE_ALERT, true)
            .set(
              ERROR_MESSAGE,
              $localize`:@@email.message.error:Yêu cầu xác thực email thất bại. Vui lòng liên hệ quản trị viên để được hỗ trợ!`
            )
            .set(
              SUCCESS_MESSAGE,
              $localize`:@@email.message.success:Email của bạn đã được xác nhận!`
            )
        )
        .subscribe({
          error: (_) => this.status.set('error'),
          next: (_) => this.status.set('success'),
        });
    } else {
      this.status.set('invalid');
    }
  }

  resendEmailConfirmationLink() {
    if (!!this.email) {
      this.status.set('processing');
      this._service
        .sendEmailConfirmationLink(
          this.email,
          new HttpContext()
            .set(SKIP_LOADING, true)
            .set(ENABLE_ALERT, true)
            .set(
              ERROR_MESSAGE,
              $localize`:@@email.message.resendError:Yêu cầu gửi email xác thực thất bại. Vui lòng liên hệ quản trị viên để được hỗ trợ!`
            )
            .set(
              SUCCESS_MESSAGE,
              $localize`:@@email.message.resent:Yêu câu gửi lại email xác thực thành công!`
            )
        )
        .subscribe({
          error: (_) => this.status.set('error'),
          next: (_) => this.status.set('resent'),
        });
    } else
      this._notification.notify({
        type: DNotificationType.Error,
        message: $localize`:@@email.message.invalid:Không tìm thấy email và mã xác thực!`,
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
