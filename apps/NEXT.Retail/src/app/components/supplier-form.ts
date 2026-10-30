import { Component, inject } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Supplier, SupplierStatus } from '../models/partner/supplier';
import { SupplierService } from '../services/supplier.service';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { ENABLE_ALERT } from '@next.client/shared';
import {
  ValidationMessages,
  PhoneInputComponent,
  NumericDirective,
  minValidator,
  NumericPipe,
} from '@next/d-mat-component';
import { HttpContext } from '@angular/common/http';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

type SupplierFormGroup = FormGroup<{
  name: FormControl<string>;
  phoneNumber: FormControl<string | null>;
  address: FormControl<string>;
  note: FormControl<string | null>;
  debt?: FormControl<string | number>;
  status: FormControl<SupplierStatus>;
}>;

@Component({
  selector: 'supplier-form',
  imports: [
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    ValidationMessages,
    MatIconModule,
    PhoneInputComponent,
    NumericDirective,
  ],
  template: `
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ title }}
    </h2>

    <mat-dialog-content>
      <form
        class="flex flex-col gap-3 !mt-2 *:w-full"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@supplier.label.name">Tên nhà cung cấp</mat-label>
          <input matInput formControlName="name" />
          <mat-error
            d-validation-messages
            i18n-label="@@supplier.label.name"
            label="Tên nhà cung cấp"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.phoneNumber">Điện thoại</mat-label>
          <d-phone-input
            formControlName="phoneNumber"
            [onlyCountries]="['vn', 'kh']"
            preferredCountries="vn"
            i18n-preferredCountries="@@shared.phoneInput.preferredCountries"
            resetOnChange="true"
            enableSearch="false"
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

        <mat-form-field>
          <mat-label i18n="@@shared.label.debt">Nợ</mat-label>
          <input matInput formControlName="debt" d-numeric [excludes]="['']" />
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.debt"
            label="Nợ"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.note">Ghi chú</mat-label>
          <textarea matInput formControlName="note"></textarea>
          <mat-error
            d-validation-messages
            i18n="@@shared.label.note"
            label="Ghi chú"
          ></mat-error>
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      <button
        mat-button
        cdkFocusInitial
        class="success"
        (click)="submit()"
        aria-describedby="Save changes to supplier button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class SupplierForm {
  private _service = inject(SupplierService);
  private _matDialogRef = inject(MatDialogRef);

  readonly sourceValue: Supplier | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@supplier.title.update:Chỉnh sửa nhà cung cấp`
      : $localize`:@@supplier.title.create:Thêm nhà cung cấp`;
  }

  //#region Form Controls
  debtControl = new FormControl<string | number>(0, {
    validators: [minValidator(0)],
    nonNullable: true,
  });
  formGroup: SupplierFormGroup = new FormGroup({
    name: new FormControl('', {
      validators: [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(250),
      ],
      nonNullable: true,
    }),
    phoneNumber: new FormControl(''),
    address: new FormControl('', {
      validators: [Validators.required],
      nonNullable: true,
    }),
    note: new FormControl(''),
    status: new FormControl<SupplierStatus>(SupplierStatus.Active, {
      nonNullable: true,
    }),
  });
  //#endregion

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as Supplier | undefined;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);

    this.configureReactiveForm();
  }

  submit(): void {
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const context = new HttpContext().set(ENABLE_ALERT, true);

    const response$ = this.isEditing
      ? this._service.update(this.sourceValue!.id, formValue, context)
      : this._service.create(
          {
            ...formValue,
            debt: NumericPipe.parseNumeric(formValue.debt || 0),
          },
          context
        );

    response$.subscribe((response) => this._matDialogRef.close(response));
  }

  private configureReactiveForm(): void {
    if (this.isEditing) {
      this.debtControl.disable();
    } else {
      this.debtControl.enable();
      this.formGroup.addControl('debt', this.debtControl);
    }
  }

  private setFormValue(source: Supplier) {
    this.formGroup.setValue({
      name: source.name,
      phoneNumber: source.phoneNumber || '',
      address: source.address || '',
      note: source.note || '',
      status: source.status,
    });

    this.debtControl.setValue(source.debt || 0);
  }
}
