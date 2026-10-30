import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { BankAccount } from '../models/transaction/bank-account';
import { ValidationMessages } from '@next/d-mat-component';
import { CompanyService } from '../services/company.service';
import { HttpContext } from '@angular/common/http';
import { ENABLE_ALERT } from '@next.client/shared';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'bank-account-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
  ],
  template: `<h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ title }}
    </h2>

    <mat-dialog-content>
      <form
        class="!mt-2 flex flex-col gap-2"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@shared.label.mnemoricName">Tên gợi nhớ</mat-label>
          <input matInput formControlName="name" />
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.mnemoricName"
            label="Tên gợi nhớ"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@bankAccount.label.bankName"
            >Tên ngân hàng</mat-label
          >
          <input matInput formControlName="bankName" />
          <mat-error
            d-validation-messages
            i18n-label="@@bankAccount.label.bankName"
            label="Tên ngân hàng"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@bankAccount.label.bankNumber"
            >Số tài khoản ngân hàng</mat-label
          >
          <input matInput formControlName="bankNumber" />
          <mat-error
            d-validation-messages
            i18n-label="@@bankAccount.label.bankNumber"
            label="Số tài khoản ngân hàng"
          ></mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      @if (isEditing) {
      <button
        mat-button
        class="error"
        (click)="remove()"
        aria-describedby="Delete bank account button"
      >
        <mat-icon>delete</mat-icon>
        <span i18n="@@button.delete">Xóa</span>
      </button>
      }

      <button
        mat-button
        cdkFocusInitial
        class="success"
        (click)="submit()"
        aria-describedby="Save changes to bank account button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions> `,
})
export class BankAccountForm {
  private _service = inject(CompanyService);
  private _matDialogRef = inject(MatDialogRef);
  private _notification = inject(DNotification);

  readonly sourceValue: BankAccount | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@bankAccount.title.update:Chỉnh sửa tài khoản ngân hàng`
      : $localize`:@@bankAccount.title.add:Thêm tài khoản ngân hàng`;
  }

  formGroup = new FormBuilder().nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(250)]],
    bankName: ['', [Validators.required, Validators.maxLength(250)]],
    bankNumber: ['', [Validators.required, Validators.maxLength(250)]],
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as BankAccount | undefined;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const formValue = this.formGroup.getRawValue();

    const response$ = this.isEditing
      ? this._service.updateBankAccount(
          this.sourceValue!.id,
          formValue,
          context
        )
      : this._service.createBankAccount(formValue, context);

    response$.subscribe((response) => this._matDialogRef.close(response));
  }

  remove(): void {
    const source = this.sourceValue;
    if (!source) return;

    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@shared.message.remove:Bạn đang xóa *${source.name}*. Hãy xác nhận bên dưới!`,
      action: {
        callback: () =>
          this._service
            .deleteBankAccount(
              source.id,
              new HttpContext().set(ENABLE_ALERT, true)
            )
            .subscribe(() => this._matDialogRef.close()),
      },
    });
  }

  private setFormValue(source: BankAccount) {
    this.formGroup.setValue({
      name: source.name,
      bankName: source.bankName,
      bankNumber: source.bankNumber,
    });
  }
}
