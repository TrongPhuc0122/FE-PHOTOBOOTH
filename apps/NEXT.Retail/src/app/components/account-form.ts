import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ENABLE_ERROR_ALERT } from '@next.client/shared';
import { ValidationMessages } from '@next/d-mat-component';
import { AccountService } from '../services/account.service';
import { Account, KNOWN_ROLES } from '../models/account/account';

/** Dialog tạo tài khoản mới (POST /api/Accounts). Backend chưa hỗ trợ sửa tài khoản. */
@Component({
  selector: 'account-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatCheckboxModule,
    MatDialogModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    ValidationMessages,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h2 mat-dialog-title>Thêm tài khoản</h2>

    <form mat-dialog-content [formGroup]="form" (ngSubmit)="submit()" class="flex flex-col gap-1 !pt-2">
      <mat-form-field>
        <mat-label>Tên đăng nhập</mat-label>
        <input matInput formControlName="userName" autocomplete="off" />
        <mat-error d-validation-messages label="Tên đăng nhập"></mat-error>
      </mat-form-field>

      <mat-form-field>
        <mat-label>Họ và tên</mat-label>
        <input matInput formControlName="fullName" autocomplete="off" />
        <mat-error d-validation-messages label="Họ và tên"></mat-error>
      </mat-form-field>

      <mat-form-field>
        <mat-label>Email</mat-label>
        <input matInput type="email" formControlName="email" autocomplete="off" />
        <mat-error d-validation-messages label="Email"></mat-error>
      </mat-form-field>

      <mat-form-field>
        <mat-label>Mật khẩu</mat-label>
        <input
          matInput
          [type]="passwordVisible() ? 'text' : 'password'"
          formControlName="password"
          autocomplete="new-password"
        />
        <button
          mat-icon-button
          matSuffix
          type="button"
          (click)="passwordVisible.set(!passwordVisible())"
          [attr.aria-label]="passwordVisible() ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'"
        >
          <mat-icon>{{ passwordVisible() ? 'visibility' : 'visibility_off' }}</mat-icon>
        </button>
        <mat-hint>Ít nhất 6 ký tự, gồm chữ hoa, chữ thường, số và ký tự đặc biệt</mat-hint>
        <mat-error d-validation-messages label="Mật khẩu"></mat-error>
      </mat-form-field>

      <fieldset class="mt-3 rounded-lg border border-[var(--mat-sys-outline-variant)] px-3 pb-2">
        <legend class="px-1 text-sm text-[var(--mat-sys-on-surface-variant)]">Vai trò</legend>
        @for (role of roles; track role.id) {
          <mat-checkbox
            [checked]="selectedRoleIds().includes(role.id)"
            (change)="toggleRole(role.id, $event.checked)"
          >
            {{ role.name }}
            @if (role.description) {
              <span class="text-xs text-[var(--mat-sys-on-surface-variant)]"> · {{ role.description }}</span>
            }
          </mat-checkbox>
        }
      </fieldset>

      @if (errorMessage()) {
        <p class="m-0 mt-3 text-sm text-[var(--mat-sys-error)]">{{ errorMessage() }}</p>
      }
    </form>

    <div mat-dialog-actions align="end">
      <button mat-button type="button" mat-dialog-close>Hủy</button>
      <button mat-flat-button type="button" (click)="submit()" [disabled]="saving()">
        {{ saving() ? 'Đang lưu…' : 'Tạo tài khoản' }}
      </button>
    </div>
  `,
})
export class AccountForm {
  private readonly _service = inject(AccountService);
  private readonly _dialogRef = inject(MatDialogRef<AccountForm, Account | undefined>);

  readonly roles = KNOWN_ROLES;
  readonly selectedRoleIds = signal<string[]>([]);
  readonly passwordVisible = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly form = new FormGroup({
    userName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.email] }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(6)],
    }),
  });

  toggleRole(id: string, checked: boolean): void {
    this.selectedRoleIds.update((ids) =>
      checked ? [...new Set([...ids, id])] : ids.filter((x) => x !== id)
    );
  }

  submit(): void {
    if (this.saving()) return;
    if (this.form.invalid) return this.form.markAllAsTouched();
    if (!this.selectedRoleIds().length) {
      // Tài khoản không có vai trò thì không có quyền gì ở backend
      this.errorMessage.set('Chọn ít nhất một vai trò.');
      return;
    }

    const value = this.form.getRawValue();
    this.saving.set(true);
    this.errorMessage.set(null);

    this._service
      .create(
        {
          userName: value.userName.trim(),
          fullName: value.fullName.trim(),
          email: value.email.trim() || null,
          password: value.password,
          roleIds: this.selectedRoleIds(),
        },
        new HttpContext().set(ENABLE_ERROR_ALERT, false)
      )
      .subscribe({
        next: (account) => this._dialogRef.close(account),
        error: (error: HttpErrorResponse) => {
          this.saving.set(false);
          this.errorMessage.set(
            error.status === 403
              ? 'Tài khoản của bạn không có quyền tạo tài khoản.'
              : error.error?.message || 'Không tạo được tài khoản.'
          );
        },
      });
  }
}
