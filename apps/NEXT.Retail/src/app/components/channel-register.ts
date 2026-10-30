import { Component, inject, LOCALE_ID, output, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SKIP_LOADING } from '@next/d-mat-component';
import { PlatformIcon } from './platform-icon';
import { RouterModule } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import {
  ENABLE_ALERT,
  ENABLE_ERROR_ALERT,
  StorageService,
} from '@next.client/shared';
import { ChannelService } from '../services/channel.service';
import { Platform } from '../models/online-sales/platform';
import { HttpContext } from '@angular/common/http';
import { environment } from 'apps/NEXT.Retail/src/environments/environment.development';
import { SelectOptions } from '../utils/select-options';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import {
  CHANNEL_REGISTER_PLATFORM,
  CHANNEL_REGISTER_POPUP_RESULT,
} from '../utils/constants';

@Component({
  selector: 'channel-register',
  imports: [
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    PlatformIcon,
    RouterModule,
    MatProgressSpinnerModule,
  ],
  template: `<h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
      i18n="@@platform.label.setup"
    >
      Liên kết kênh bán
    </h2>

    <mat-dialog-content>
      @if (isAuthorizing()) {
      <div class="grid place-items-center h-52">
        <mat-spinner diameter="40"></mat-spinner>
      </div>
      } @else { @let _register = register(); @if (_register) {
      <div class="relative">
        <div
          class="max-w-full bg-[url(/images/platform-setup.png)] bg-cover bg-center w-[450px] h-80"
        ></div>
        <platform-icon
          [platform]="_register.platformKey"
          [enableLabel]="true"
          class="absolute top-8 left-0 sm:left-2 drop-shadow-[0_0px_1px_white]"
        ></platform-icon>
      </div>

      <div class="grid place-items-center mt-3 gap-y-2">
        <button
          [class]="_register.buttonClass"
          mat-flat-button
          aria-describedby="Authorize to platform"
          (click)="openAuthorizePopup()"
        >
          <span i18n="@@button.login">Đăng nhập</span>
        </button>

        <p i18n="@@platform.button.register">
          Chưa có tài khoản
          {{ _register.platformName }}?
          <a
            class="font-medium text-[var(--mat-sys-primary)] cursor-pointer"
            [href]="_register.registerUrl"
            target="_blank"
          >
            Đăng ký ngay
          </a>
        </p>

        <a
          i18n="@@platform.button.return"
          class="font-medium text-[var(--mat-sys-primary)] cursor-pointer"
          (click)="reset()"
          >Liên kết kênh từ sàn khác?</a
        >
      </div>
      } @else {
      <article class="grid grid-cols-2 gap-2">
        @for (plf of eComPlatforms; track plf) {
        <a
          (click)="setupAuthorizationByPlatform($any(plf))"
          aria-describedby="Add shop button"
          class="grid grid-cols-[40px_1fr] items-center sm:min-w-48 p-2 px-4 rounded-full border border-[var(--mat-sys-outline-variant)] hover:border-[var(--mat-sys-primary)] transition-all"
        >
          <platform-icon [platform]="plf"></platform-icon>
          <span class="text-lg font-medium justify-self-start">
            {{ plf }}
          </span>
        </a>
        }
      </article>
      } }
    </mat-dialog-content>

    <mat-dialog-actions>
      @if (isAuthorizing()) {
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>
      }
    </mat-dialog-actions> `,
})
export class ChannelRegister {
  private _matDialogRef = inject(MatDialogRef);
  private _service = inject(ChannelService);
  private storage = inject(StorageService);
  private _notification = inject(DNotification);
  readonly selectOptions = inject(SelectOptions);
  private _localeId = inject(LOCALE_ID);

  submitted = output<void>();

  eComPlatforms = this.selectOptions.platform
    .filter((o) => o.text !== $localize`:@@platform.directSales:Bán trực tiếp`)
    .map((o) => o.text);

  isAuthorizing = signal(false);

  authorizeUrl = signal<string | null>(null);

  readonly register = this._service.register;

  constructor() {
    const platform = inject(MAT_DIALOG_DATA) as Platform | undefined;

    platform && this.setupAuthorizationByPlatform(platform as Platform);
  }

  setupAuthorizationByPlatform(platform: Platform): void {
    this._service.setChannelRegister(platform);
    this.storage.setItem(CHANNEL_REGISTER_PLATFORM, platform);

    const redirectUrl = `${window.location.origin}/${
      environment.production ? this._localeId + '/' : ''
    }online-sales/platform?platform=${platform}`;

    const context = new HttpContext()
      .set(SKIP_LOADING, true)
      .set(ENABLE_ALERT, false)
      .set(ENABLE_ERROR_ALERT, false);

    this._service.authorize(redirectUrl, context).subscribe({
      error: (_) => {
        this._matDialogRef.close();

        this._notification.toast({
          type: DNotificationType.Error,
          message: $localize`:@@platform.message.authorization:Đã xảy ra lỗi khi xác thực với máy chủ. Vui lòng liên hệ quản trị viên để được hỗ trợ!`,
        });
      },
      next: (url) => {
        if (!url) {
          this._matDialogRef.close();

          this._notification.toast({
            type: DNotificationType.Error,
            message: $localize`:@@platform.message.unknown:Đã xảy ra lỗi không xác định. Vui lòng liên hệ quản trị viên để được hỗ trợ!`,
          });

          return;
        }

        this.authorizeUrl.set(url);
      },
      complete: () => this.isAuthorizing.set(false),
    });
  }

  openAuthorizePopup(): void {
    const popup = window.open(
      this.authorizeUrl()!,
      '_blank',
      'width=500,height=600,left=100,top=100'
    );

    if (!popup) {
      this._notification.notify({
        type: DNotificationType.Error,
        message: $localize`:@@platform.message.popup:Trình duyệt chặn popup. Vui lòng cho phép cửa sổ bật lên`,
      });
      return;
    }

    const listener = (event: MessageEvent) => {
      if (event.data?.type === CHANNEL_REGISTER_POPUP_RESULT) {
        if (event.origin !== window.location.origin) return;

        const response = event.data?.response;

        if (response?.isSuccess) this.submitted.emit();

        this._notification.notify({
          type: response?.isSuccess
            ? DNotificationType.Success
            : DNotificationType.Error,
          message: response?.isSuccess
            ? $localize`:@@platform.message.connectSuccess:Bạn đã liên kết gian hàng thành công`
            : response?.message ||
              $localize`:@@platform.message.connectError:Đã xảy ra lỗi không xác định. Vui lòng liên hệ quản trị viên để được hỗ trợ!`,
        });

        window.removeEventListener('message', listener);
      }
    };

    window.addEventListener('message', listener);
  }

  reset(): void {
    this.isAuthorizing.set(false);
    this._service.setChannelRegister(null);
    this.storage.removeItem(CHANNEL_REGISTER_PLATFORM);
  }
}
