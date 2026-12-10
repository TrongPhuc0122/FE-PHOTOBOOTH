import { Component, inject, signal } from '@angular/core';
import { ValidationMessages } from '@next/d-mat-component';
import { AuthService } from '../../services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { confirmationPasswordValidator } from '../../utils/validators';
import { Subject, takeUntil } from 'rxjs';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { HttpContext } from '@angular/common/http';
import { ERROR_MESSAGE, SUCCESS_MESSAGE } from '@next.client/shared';

@Component({
  selector: 'reset-password',
  imports: [
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
    MatButtonModule,
  ],
  template: `
    <article
      class="p-5 py-8 mx-3 mt-[-175px] w-full z-10 bg-white/10 shadow-md rounded-2xl sm:px-10 sm:w-fit"
    >
      <section>
        <h1
          class="text-3xl font-bold mb-5 text-center text-[var(--mat-sys-primary)]"
          i18n="@@password.page.reset.title"
        >
          Khôi phục mật khẩu
        </h1>
      </section>
      <section>
        <form class="flex flex-col gap-3 min-w-[360px]" autocomplete="off">
          <mat-form-field>
            <mat-label i18n="@@shared.label.newPassword"
              >Mật khẩu mới</mat-label
            >
            <input
              [formControl]="passwordControl"
              matInput
              [type]="pwVisible() ? 'text' : 'password'"
            />
            <button
              aria-describedby="Toggle password visible"
              class="me-2 transition opacity-0"
              [class.opacity-100]="passwordControl.value"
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
              i18n-label="@@shared.label.newPassword"
              label="Mật khẩu mới"
            ></mat-error>
          </mat-form-field>

          <mat-form-field>
            <mat-label i18n="@@shared.label.confirmationPassword"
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
              d-validation-messages
              i18n-label="@@shared.label.confirmationPassword"
              label="Mật khẩu xác nhận"
            ></mat-error>
          </mat-form-field>

          <button
            (click)="submit()"
            type="button"
            mat-flat-button
            aria-describedby="Send reset password button"
            i18n="@@password.button.reset.send"
          >
            Xác nhận khôi phục mật khẩu
          </button>
        </form>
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
})
export class ResetPassword {
  private readonly _service = inject(AuthService);
  private readonly _route = inject(ActivatedRoute);
  private readonly _router = inject(Router);

  passwordControl: FormControl = new FormControl(null, [
    Validators.required,
    Validators.minLength(8),
    Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9])(?=.*[$@$!%*?&])/),
  ]);
  userNameControl = new FormControl<string | null>(null, [Validators.required]);
  tokenControl = new FormControl<string | null>(null, [Validators.required]);
  confirmationPasswordControl: FormControl = new FormControl(null, [
    Validators.required,
    confirmationPasswordValidator(this.passwordControl),
  ]);
  formGroup = new FormGroup({
    userName: this.userNameControl,
    token: this.tokenControl,
    password: this.passwordControl,
    confirmPassword: this.confirmationPasswordControl,
  });

  pwVisible = signal(false);
  confirmPwVisible = signal(false);

  destroy$ = new Subject<void>();

  constructor() {
    this.passwordControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((_) =>
        this.confirmationPasswordControl.updateValueAndValidity()
      );

    const userName = this._route.snapshot.queryParamMap.get('userName')!;
    const token = this._route.snapshot.queryParamMap.get('token')!;

    this.userNameControl.setValue(userName);
    this.tokenControl.setValue(token);
  }

  submit(): void {
    if (this.formGroup.valid)
      this._service
        .resetPassword(
          this.formGroup.value as any,
          new HttpContext()
            .set(
              ERROR_MESSAGE,
              $localize`:@@password.message.reset.error:Khôi phục mật khẩu thất bại. Vui lòng liên hệ quản trị viên để được hỗ trợ!`
            )
            .set(
              SUCCESS_MESSAGE,
              $localize`:@@password.message.reset.success:Khôi phục mật khẩu thành công!`
            )
        )
        .subscribe((_) => this._router.navigate(['/']));
    else this.formGroup.markAllAsTouched();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
