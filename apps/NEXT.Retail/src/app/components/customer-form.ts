import {
  Component,
  inject,
} from '@angular/core';
import {
  FormControl,
  Validators,
  FormGroup,
  ReactiveFormsModule,
  FormBuilder,
} from '@angular/forms';
import { CustomerStatus, Customer } from '../models/partner/customer';
import { CustomerService } from '../services/customer.service';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import {
  minValidator,
  NumericDirective,
  NumericPipe,
  PhoneInputComponent,
  ValidationMessages,
} from '@next/d-mat-component';
import { HttpContext } from '@angular/common/http';
import { ENABLE_ALERT } from '@next.client/shared';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';

type CustomerFormGroup = FormGroup<{
  name: FormControl<string>;
  phoneNumber: FormControl<string | null>;
  address: FormControl<string | null>;
  email: FormControl<string | null>;
  note: FormControl<string | null>;
  debt?: FormControl<string | number>;
  status: FormControl<CustomerStatus>;
}>;

@Component({
  selector: 'customer-form',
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
  template: `<h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      {{ title }}
    </h2>

    <mat-dialog-content>
      <form
        class="flex flex-col gap-3 !mt-2 *:w-full *:sm:!min-w-80"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@customer.label.name">Tên khách hàng</mat-label>
          <input matInput formControlName="name" />
          <mat-error
            d-validation-messages
            i18n-label="@@customer.label.name"
            label="Tên khách hàng"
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
            required="true"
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
          <mat-label>Email</mat-label>
          <input matInput formControlName="email" />
          <mat-error d-validation-messages label="Email"></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@partner.label.debt">Công nợ</mat-label>
          <input
            matInput
            [formControl]="debtControl"
            d-numeric
            [excludes]="['']"
          />
          <mat-error
            d-validation-messages
            i18n-label="@@partner.label.debt"
            label="Công nợ"
          ></mat-error>
        </mat-form-field>

        <mat-form-field>
          <mat-label i18n="@@shared.label.note">Ghi chú</mat-label>
          <textarea matInput formControlName="note"></textarea>
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.note"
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
        aria-describedby="Save changes to customer button"
      >
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions> `,
})
export class CustomerForm {
  private _service = inject(CustomerService);
  private _matDialogRef = inject(MatDialogRef);

  readonly sourceValue: Customer | null;

  get isEditing() {
    return !!this.sourceValue;
  }

  get title() {
    return this.isEditing
      ? $localize`:@@customer.title.update:Chỉnh sửa khách hàng`
      : $localize`:@@customer.title.create:Thêm khách hàng`;
  }

  //#region Form Controls
  debtControl = new FormControl<string | number>(0, {
    validators: [minValidator(0)],
    nonNullable: true,
  });

  formGroup: CustomerFormGroup = new FormBuilder().group({
    name: new FormControl<string>('', {
      validators: [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(250),
      ],
      nonNullable: true,
    }),
    phoneNumber: '',
    address: '',
    email: [
      '',
      Validators.pattern(/^[a-zA-Z0-9._%+-]+@([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}$/),
    ],
    note: '',
    status: new FormControl<CustomerStatus>(CustomerStatus.Active, {
      nonNullable: true,
    }),
  });
  //#endregion

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as Customer | undefined;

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

  private setFormValue(source: Customer) {
    this.formGroup.setValue({
      name: source.name,
      phoneNumber: source.phoneNumber || '',
      address: source.address || '',
      email: source.email || '',
      note: source.note || '',
      status: source.status,
    });

    this.debtControl.setValue(source.debt || 0);
  }
}
