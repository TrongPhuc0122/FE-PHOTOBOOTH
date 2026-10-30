import { Component, inject } from '@angular/core';
import { CompanyService } from '../services/company.service';
import { CompanyAddress } from '../models/company/company-address';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  PhoneInputComponent,
  ValidationMessages,
} from '@next/d-mat-component';
import { HttpContext } from '@angular/common/http';
import { ENABLE_ALERT } from '@next.client/shared';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

@Component({
  selector: 'address-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
    PhoneInputComponent,
  ],
  template: ` <h2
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
          <mat-label i18n="@@shared.label.phoneNumber">Điện thoại</mat-label>
          <d-phone-input
            formControlName="phoneNumber"
            [onlyCountries]="['vn', 'kh']"
            i18n-preferredCountries="@@shared.phoneInput.preferredCountries"
            preferredCountries="vn"
            required="true"
          ></d-phone-input>
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.phoneNumber"
            label="Điện thoại"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.address">Địa chỉ</mat-label>
          <textarea matInput formControlName="address"></textarea>
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.address"
            label="Địa chỉ"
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
        aria-describedby="Delete address button"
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
        aria-describedby="Save changes to address button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>`,
})
export class AddressForm {
  private _service = inject(CompanyService);
  private _matDialogRef = inject(MatDialogRef);
  private _notifcation = inject(DNotification);

  readonly sourceValue: CompanyAddress | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@address.title.update:Chỉnh sửa địa chỉ`
      : $localize`:@@address.title.add:Thêm địa chỉ`;
  }

  formGroup = new FormBuilder().nonNullable.group({
    name: ['', [Validators.required, Validators.maxLength(250)]],
    address: ['', [Validators.required, Validators.maxLength(250)]],
    phoneNumber: ['', [Validators.required, Validators.maxLength(14)]],
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as CompanyAddress | undefined;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const formValue = this.formGroup.getRawValue();

    const response$ = this.isEditing
      ? this._service.updateAddress(this.sourceValue!.id, formValue, context)
      : this._service.createAddress(formValue, context);

    response$.subscribe((response) => this._matDialogRef.close(response));
  }

  remove(): void {
    const source = this.sourceValue;
    if (!source) return;

    this._notifcation.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@shared.message.remove:Bạn đang xóa *${source.name}*. Hãy xác nhận bên dưới!`,
      action: {
        callback: () =>
          this._service
            .deleteAddress(source.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this._matDialogRef.close()),
      },
    });
  }

  private setFormValue(source: CompanyAddress) {
    this.formGroup.setValue({
      name: source.name,
      address: source.address,
      phoneNumber: source.phoneNumber,
    });
  }
}
