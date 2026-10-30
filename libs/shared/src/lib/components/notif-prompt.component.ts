import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBarAction, MatSnackBarRef } from '@angular/material/snack-bar';
import { ImgFallbackDirective } from '@next/d-mat-component';
import { distinctUntilChanged, filter } from 'rxjs';
import { FirebaseMessagingService } from '../services/firebase-messaging.service';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ENVIRONMENT } from '../tokens';

@Component({
  selector: 'notif-prompt',
  imports: [
    ImgFallbackDirective,
    MatIconModule,
    MatButtonModule,
    MatSnackBarAction,
  ],
  template: `
    <section class="flex items-start gap-2">
      <img class="-ml-3 -mt-3" src="icons/icon-72x72.png" d-fallback />

      <div class="flex-1">
        <p class="text-lg font-medium text-[var(--mat-sys-primary)]">
          {{ appName() }}
        </p>
        <p class="text-[var(--mat-sys-outline)]">{{ windowHost() }}</p>
      </div>

      <button
        mat-icon-button
        (click)="snackBarRef.dismiss()"
        aria-describedby="Dismiss button"
      >
        <mat-icon class="text-xl/6">close</mat-icon>
      </button>
    </section>

    @if (isPushNotificationSupported()) {
    <button
      mat-flat-button
      aria-describedby="Launch app button"
      (click)="promptPwaInstaller()"
      matSnackBarAction
    >
      <mat-icon>launch</mat-icon>
      Cài đặt ở màn hình chính
    </button>

    <button
      mat-stroked-button
      aria-describedby="Subscribe notification button"
      (click)="requestNotifPermission()"
    >
      <mat-icon>
        {{
          isNotifPermissionGranted() ? 'notifications_on' : 'notifications_off'
        }}
      </mat-icon>
      {{
        isNotifPermissionGranted()
          ? 'Đã cấp phép thông báo'
          : 'Chưa cấp phép thông báo'
      }}
    </button>
    } @else {
    <p class="text-outline text-justify">
      Trình duyệt của bạn không hỗ trợ thông báo nổi. Bạn có thể cài đặt website
      ở màn hình chính để cấp quyền thông báo cho ứng dụng.
    </p>

    <p>
      <span class="font-medium text-[--mat-sys-primary]">
        Hướng dẫn:&nbsp;
      </span>
      Nhấn nút
      <mat-icon class="!align-middle scale-75 text-[var(--mat-sys-primary)]">
        ios_share
      </mat-icon>
      trên thanh công cụ, sau đó chọn
      <span class="text-[var(--mat-sys-primary)]"> Thêm vào MH chính. </span>
      Mở ứng dụng, nhấn
      <mat-icon class="!align-middle scale-75 text-[var(--mat-sys-primary)]">
        notifications
      </mat-icon>
      và nút
      <mat-icon class="!align-middle scale-75 text-[var(--mat-sys-primary)]">
        notifications_on
      </mat-icon>
      trong hộp thoại thông báo.
    </p>
    }
  `,
  styles: [
    `
      :host {
        @apply flex flex-col gap-4 sm:max-w-96 p-6;

        --mdc-icon-button-state-layer-size: 32px;
      }
    `,
  ],
})
export class NotifPromptComponent {
  private readonly _service = inject(FirebaseMessagingService);
  snackBarRef = inject(MatSnackBarRef);

  appName = signal<string>(inject(ENVIRONMENT).appName);
  windowHost = signal<string>(window.location.host);

  isPushNotificationSupported = signal(
    this._service.isPushNotificationSupported
  );

  isNotifPermissionGranted = this._service.isNotifPermissionGranted;

  constructor() {
    //In case permission is set without requestNotifPermission();
    toObservable(this.isNotifPermissionGranted)
      .pipe(takeUntilDestroyed(), filter(Boolean), distinctUntilChanged())
      .subscribe(
        () => !this._service.isInitialized && this._service.initialize()
      );
  }

  promptPwaInstaller() {
    try {
      this._service.promptPwaInstaller().subscribe((isAppInstalled) => {
        isAppInstalled && this.snackBarRef.dismiss();
      });
    } catch (error: any) {
      alert(
        `Notif Prompt Component --> ${
          error?.message || error?.toString() || 'Unknown error'
        }`
      );
    }
  }

  requestNotifPermission() {
    if (!this.isPushNotificationSupported()) return;

    //Prompt will not open if the user has already granted or denied permission
    if (Notification.permission !== 'default') return;

    Notification.requestPermission();
  }
}
