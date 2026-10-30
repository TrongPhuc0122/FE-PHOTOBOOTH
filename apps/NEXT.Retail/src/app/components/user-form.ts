import { Component, effect, inject, signal } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
} from '@angular/material/dialog';
import {
  ValidationMessages,
} from '@next/d-mat-component';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTabsModule } from '@angular/material/tabs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { confirmationPasswordValidator } from '../utils/validators';
import { AuthService } from '../services/auth.service';
import { HttpContext } from '@angular/common/http';
import {
  ENABLE_ALERT,
  ERROR_MESSAGE,
  StorageService,
  SUCCESS_MESSAGE,
} from '@next.client/shared';
import { AuthUser } from '../models/auth/auth-user';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import { AccountDetail } from '../models/account/account';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AUTHENTICATED_USER_KEY } from '../utils/constants';

@Component({
  selector: 'user-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatIconModule,
    MatTabsModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
  ],
  template: `
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      <span i18n="@@account.title.info">Thông tin tài khoản</span>
    </h2>

    <mat-dialog-content>
      <mat-tab-group class="rounded-t-xl overflow-hidden">
        <mat-tab i18n-label="@@account.label.info" label="Tài khoản">
          <form
            autocomplete="off"
            class="flex flex-col gap-2 pt-2 pb-1"
            [formGroup]="profileFormGroup"
          >
            <mat-form-field>
              <mat-label i18n="@@account.label.fullName"
                >Tên hiển thị</mat-label
              >
              <input matInput formControlName="fullName" />
              <mat-error
                d-validation-messages
                i18m-label="@@account.label.fullName"
                label="Tên hiển thị"
              ></mat-error>
            </mat-form-field>

            <mat-form-field>
              <mat-label>Email</mat-label>
              <input matInput formControlName="email" />
              <mat-error d-validation-messages label="Email"></mat-error>
            </mat-form-field>

            <button
              class="mt-2"
              mat-flat-button
              aria-describedby="Submit button"
              (click)="submitProfile()"
              type="button"
            >
              <span i18n="@@button.submit">Lưu</span>
            </button>
          </form>
        </mat-tab>
        <mat-tab
          i18n-label="@@acccount.label.changePassword"
          label="Đổi mật khẩu"
        >
          <form
            autocomplete="off"
            class="flex flex-col gap-2 pt-2 pb-1"
            [formGroup]="changePasswordFormGroup"
          >
            <mat-form-field>
              <mat-label i18n="@@account.label.oldPassword"
                >Mật khẩu cũ</mat-label
              >
              <input
                formControlName="oldPassword"
                matInput
                [type]="oldPwVisible() ? 'text' : 'password'"
              />
              <button
                aria-describedby="Toggle password visible"
                class="me-2 transition opacity-0"
                [class.opacity-100]="
                  changePasswordFormGroup.controls.oldPassword.value
                "
                mat-icon-button
                matSuffix
                (click)="oldPwVisible.set(!oldPwVisible())"
                type="button"
              >
                <mat-icon>
                  {{ oldPwVisible() ? 'visibility' : 'visibility_off' }}
                </mat-icon>
              </button>
              <mat-error
                d-validation-messages
                i18n-label="@@account.label.oldPassword"
                label="Mật khẩu cũ"
              ></mat-error>
            </mat-form-field>

            <mat-form-field>
              <mat-label i18n="@@account.label.newPassword"
                >Mật khẩu mới</mat-label
              >
              <input
                formControlName="password"
                matInput
                [type]="pwVisible() ? 'text' : 'password'"
              />
              <button
                aria-describedby="Toggle password visible"
                class="me-2 transition opacity-0"
                [class.opacity-100]="
                  changePasswordFormGroup.controls.password.value
                "
                mat-icon-button
                matSuffix
                (click)="pwVisible.set(!pwVisible())"
                type="button"
              >
                <mat-icon>
                  {{ pwVisible() ? 'visibility' : 'visibility_off' }}
                </mat-icon>
              </button>
              <mat-error
                d-validation-messages
                i18n="@@account.label.newPassword"
                label="Mật khẩu mới"
              ></mat-error>
            </mat-form-field>

            <mat-form-field>
              <mat-label i18n="@@account.label.confirmationPassword"
                >Mật khẩu xác nhận</mat-label
              >
              <input
                [formControl]="confirmationPasswordControl"
                matInput
                [type]="confirmPwVisible() ? 'text' : 'password'"
              />
              <button
                aria-describedby="Toggle password visible"
                class="me-2 transition opacity-0"
                [class.opacity-100]="confirmationPasswordControl.value"
                mat-icon-button
                matSuffix
                (click)="confirmPwVisible.set(!confirmPwVisible())"
                type="button"
              >
                <mat-icon>
                  {{ confirmPwVisible() ? 'visibility' : 'visibility_off' }}
                </mat-icon>
              </button>
              <mat-error
                i18n="@@account.label.confirmationPassword"
                label="Mật khẩu xác nhận"
              ></mat-error>
            </mat-form-field>

            <button
              class="mt-2"
              mat-flat-button
              aria-describedby="Submit button"
              (click)="changePassword()"
              type="button"
            >
              <span i18n="@@acccount.label.changePassword">Đổi mật khẩu</span>
            </button>
          </form>
        </mat-tab>
        <mat-tab
          i18n-label="@@account.label.verifyEmail"
          label="Xác thực email"
        >
          <form autocomplete="off" class="flex flex-col gap-2 pt-2 pb-1">
            <p
              class=" p-2 px-3 rounded-xl"
              [class]="
                isEmailConfirmed()
                  ? 'bg-emerald-300 text-emerald-700'
                  : 'bg-[var(--mat-sys-error-container)] text-[var(--mat-sys-error)]'
              "
            >
              <mat-icon
                class="!align-middle !text-lg !leading-[18px] !w-[18px] !h-[18px] mr-1"
                >{{ isEmailConfirmed() ? 'info' : 'cancel' }}</mat-icon
              >
              <span i18n="@@account.message.emailVerifiedRequired"
                >Email của bạn chưa được xác thực. Bạn sẽ không thể gửi yêu cầu
                khôi phục mật khẩu!</span
              >
            </p>

            <mat-form-field>
              <mat-label>Email</mat-label>
              <input
                matInput
                [value]="profileFormGroup.controls.email.value || ''"
                readonly
              />
            </mat-form-field>

            <button
              class="mt-2"
              mat-flat-button
              aria-describedby="Submit button"
              [disabled]="isEmailConfirmed()"
              (click)="sendEmailCode()"
              type="button"
            >
              <span i18n="@@account.button.verifyEmail"
                >Gửi yêu cầu xác thực email</span
              >
            </button>
          </form>
        </mat-tab>
      </mat-tab-group>
    </mat-dialog-content>
  `,
})
export class UserForm {
  private _service = inject(AuthService);
  private _notification = inject(DNotification);
  private _storage = inject(StorageService);

  //#region Form Controls
  profileFormGroup = new FormGroup({
    fullName: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
    email: new FormControl<string | null>(null, [
      Validators.maxLength(50),
      Validators.pattern(/^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/),
    ]),
    twoFactorEnabled: new FormControl(false, {
      nonNullable: true,
    }),
  });

  changePasswordFormGroup = new FormGroup({
    oldPassword: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
    password: new FormControl('', {
      validators: [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[$@$!%*?&])/
        ),
      ],
      nonNullable: true,
    }),
  });

  confirmationPasswordControl: FormControl = new FormControl(null, [
    Validators.required,
    confirmationPasswordValidator(
      this.changePasswordFormGroup.controls.password
    ),
  ]);
  //#endregion

  oldPwVisible = signal(false);
  pwVisible = signal(false);
  confirmPwVisible = signal(false);
  isEmailConfirmed = signal(false);

  constructor() {
    const user = inject(MAT_DIALOG_DATA) as AccountDetail;

    this.setFormValue(user);

    this.configureReactiveForm();
  }

  submitProfile(): void {
    if (this.profileFormGroup.invalid)
      return this.profileFormGroup.markAllAsTouched();

    this._service
      .updateUser(
        this.profileFormGroup.getRawValue(),
        new HttpContext()
          .set(ENABLE_ALERT, true)
          .set(
            ERROR_MESSAGE,
            $localize`:@@account.message.updateProfileFailed:Thay đổi thông tin tài khoản thất bại!`
          )
          .set(
            SUCCESS_MESSAGE,
            $localize`:@@account.message.updateProfileSuccess:Thay đổi thông tin tài khoản thành công!`
          )
      )
      .subscribe((_) =>
        this._service
          .refreshUser(this._storage.getItem<AuthUser>(AUTHENTICATED_USER_KEY)!)
          .subscribe()
      );
  }

  changePassword(): void {
    if (this.changePasswordFormGroup.invalid)
      return this.changePasswordFormGroup.markAllAsTouched();

    this._service
      .changePassword(
        this.changePasswordFormGroup.getRawValue(),
        new HttpContext()
          .set(ENABLE_ALERT, true)
          .set(
            ERROR_MESSAGE,
            $localize`:@@account.message.changePasswordFailed:Thay đổi mật khẩu thất bại!`
          )
      )
      .subscribe({
        error: (error) => {
          if (error.message === 'Wrong password!')
            this.changePasswordFormGroup.controls.oldPassword.setErrors({
              wrongPassword: true,
            });
          else
            this._notification.toast({
              type: DNotificationType.Error,
              message:
                error.message ??
                $localize`:@@account.message.changePasswordSuccess:Thay đổi mật khẩu thành công!`,
            });
        },
      });
  }

  sendEmailCode(): void {
    const emailControl = this.profileFormGroup.controls.email;

    if (emailControl.valid && emailControl.value && emailControl.value !== '') {
      this._service
        .sendEmailConfirmationLink(
          emailControl.value,
          new HttpContext()
            .set(ENABLE_ALERT, true)
            .set(
              ERROR_MESSAGE,
              $localize`:@@account.message.sendVerifyEmailSuccess:Yêu cầu gửi email xác nhận không thành công!`
            )
            .set(
              SUCCESS_MESSAGE,
              $localize`:@@account.message.sendVerifyEmailFailed:Yêu cầu gửi email xác nhận thành công!`
            )
        )
        .subscribe();
    } else {
      emailControl.markAsTouched();
    }
  }

  private configureReactiveForm(): void {
    this.changePasswordFormGroup.controls.password.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe(() =>
        this.confirmationPasswordControl.updateValueAndValidity()
      );

    effect(() => {
      if (this.isEmailConfirmed()) {
        this.profileFormGroup.controls.twoFactorEnabled.enable();
      } else {
        this.profileFormGroup.controls.twoFactorEnabled.disable();
        this.profileFormGroup.controls.twoFactorEnabled.setValue(false);
      }
    });
  }

  private setFormValue(account: AccountDetail): void {
    this.profileFormGroup.setValue({
      fullName: account.fullName,

      email: account.email || null,
      twoFactorEnabled: account.twoFactorEnabled,
    });

    this.isEmailConfirmed.set(account.emailConfirmed);
  }
}
