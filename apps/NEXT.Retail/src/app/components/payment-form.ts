import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import {
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { PaymentType, PaidForType } from '../models/transaction/payment';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import {
  getFileType,
  toastDuplicatedFiles,
  toastOnNoneSelected,
} from '../utils/common-utils';
import { MatTooltipModule } from '@angular/material/tooltip';
import { PaymentService } from '../services/payment.service';
import {
  FileUploaderComponent,
  getFilePreviewer,
  minValidator,
  NumericDirective,
  NumericPipe,
  PopoverDirective,
  SelectModule,
  ValidationMessages,
} from '@next/d-mat-component';
import { FilesDisplayerComponent, IOption } from '@next.client/shared';
import { MatSelectModule } from '@angular/material/select';
import { SelectOptions } from '../utils/select-options';
import { DynamicSelectSearch } from './dynamic-select-search';
import { DNotification } from '@next.client/d-mat-kit';
import { DialogForm } from '../utils/dialog-form';

@Component({
  selector: 'payment-form',
  imports: [
    FileUploaderComponent,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    PopoverDirective,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    NumericDirective,
    ReactiveFormsModule,
    ValidationMessages,
    MatTooltipModule,
    FilesDisplayerComponent,
    MatSelectModule,
    SelectModule,
    DynamicSelectSearch,
  ],
  template: `
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      <span i18n="@@payment.button.add">Lập phiếu chi</span>
    </h2>

    <mat-dialog-content>
      <form
        class="grid grid-cols-1 sm:grid-cols-2 items-start gap-x-4 gap-y-3 py-1"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@payment.label.code">Mã phiếu chi</mat-label>
          <input
            matInput
            i18n-placeholder="@@shared.placeholder.autoCode"
            placeholder="Mã tự động"
            formControlName="code"
          />
          <mat-error
            d-validation-messages
            i18n-label="@@payment.label.code"
            label="Mã phiếu chi"
          ></mat-error>
        </mat-form-field>

        <dynamic-select-search
          [control]="formGroup.controls.typeOption"
          i18n-label="@@payment.label.type"
          label="Loại chi"
          [options]="selectOptions.paymentType"
          requriedRolesToMofidy="SettingPayment"
          [openFormFn]="openPaymentTypeForm"
          (selectionChange)="setPaidForByType($event)"
        ></dynamic-select-search>

        <dynamic-select-search
          [control]="formGroup.controls.fromFundOption"
          i18n-label="@@payment.label.fromFund"
          label="Sổ quỹ chi"
          [options]="selectOptions.financeFund"
          requriedRolesToMofidy="UpdateFinanceFund"
          [openFormFn]="openFinanceFundForm"
        ></dynamic-select-search>

        <mat-form-field>
          <mat-label i18n="@@payment.label.paidForType"
            >Đối tượng nhận</mat-label
          >
          <mat-select
            #paidForTypeSelector
            formControlName="paidForTypeOption"
            (selectionChange)="formGroup.controls.paidForOption.reset()"
          >
            @for (option of paidForTypeOptionsSource(); track option.value) {
            <mat-option [value]="option">{{ option.text }}</mat-option>
            }
          </mat-select>
          <mat-error
            d-validation-messages
            i18n-label="@@payment.label.paidForType"
            label="Đối tượng nhận"
          ></mat-error>
        </mat-form-field>

        <mat-form-field class="order-6 sm:order-5">
          <mat-label i18n="@@shared.label.amount">Giá trị</mat-label>
          <input matInput d-numeric formControlName="amount" />
          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.amount"
            label="Giá trị"
          ></mat-error>
        </mat-form-field>

        @let paidForType = paidForTypeSelector.value?.value; @if (paidForType
        === PaidForType.Customer) {
        <dynamic-select-search
          i18n-label="@@payment.label.toCustomer"
          label="Đến khách hàng"
          [control]="formGroup.controls.paidForOption"
          [options]="selectOptions.customer"
          requriedRolesToMofidy="UpdateCustomer"
          [openFormFn]="openCustomerForm"
          class="order-5 sm:order-6"
        ></dynamic-select-search>
        } @else if (paidForType === PaidForType.Supplier) {
        <dynamic-select-search
          i18n-label="@@payment.label.toSupplier"
          label="Đến nhà cung cấp"
          [control]="formGroup.controls.paidForOption"
          [options]="selectOptions.supplier"
          requriedRolesToMofidy="UpdateSupplier"
          [openFormFn]="openSupplierForm"
          class="order-5 sm:order-6"
        ></dynamic-select-search>
        } @else if (paidForType === PaidForType.FinanceFund) {
        <dynamic-select-search
          i18n-label="@@payment.label.toFund"
          label="Đến sổ quỹ"
          [control]="formGroup.controls.paidForOption"
          [options]="selectOptions.financeFund"
          requriedRolesToMofidy="UpdateFinanceFund"
          [openFormFn]="openFinanceFundForm"
          class="order-5 sm:order-6"
        >
        </dynamic-select-search>
        } @else if (paidForType === PaidForType.Other) {
        <dynamic-select-search
          i18n-label="@@shared.label.bankAccount"
          label="Tài khoản ngân hàng"
          [control]="formGroup.controls.paidForOption"
          [options]="selectOptions.bankAccount"
          requriedRolesToMofidy="UpdateBank"
          [openFormFn]="openBankAccountForm"
          class="order-5 sm:order-6"
        ></dynamic-select-search>
        } @else {
        <mat-form-field class="order-5 sm:order-6">
          <mat-label i18n="@@payment.label.paidForPlaceholder"
            >Tên đối tượng nhận</mat-label
          >
          <input matInput disabled="true" />
        </mat-form-field>
        }

        <mat-form-field class="sm:col-span-2 order-7 *:!pe-0">
          <mat-label i18n="@@shared.label.note">Ghi chú</mat-label>
          <textarea matInput formControlName="note"></textarea>
        </mat-form-field>

        <button
          class="order-8 justify-self-start"
          mat-button
          [matMenuTriggerFor]="fileUploader"
          aria-describedby="Upload file button"
          [type]="'button'"
        >
          <mat-icon>upload</mat-icon>
          <span i18n="@@button.uploadAttachments">Tải lên tệp đính kèm</span>
        </button>
        <mat-menu
          [yPosition]="'above'"
          #fileUploader
          d-popover
          [class]="'!rounded-[46px] *:!p-0 !shadow-none'"
        >
          <d-file-uploader
            formControlName="files"
            (selectedNone)="toastOnNoneSelected()"
            (duplicate)="toastDuplicatedFiles($event)"
          ></d-file-uploader>
        </mat-menu>

        <files-displayer
          class="order-9 sm:col-span-2"
          removable="true"
          [files]="displayFiles() || []"
          (remove)="removeFile($event)"
        ></files-displayer>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions>
      <button mat-button mat-dialog-close>Đóng</button>

      <button mat-button cdkFocusInitial class="success" (click)="submit()">
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class PaymentForm {
  private _matDialogRef = inject(MatDialogRef);
  private _service = inject(PaymentService);
  private _notification = inject(DNotification);
  readonly selectOptions = inject(SelectOptions);
  private _matDialog = inject(MatDialog);

  PaidForType = PaidForType;

  openBankAccountForm = DialogForm.openBankAccountForm.bind(this._matDialog);

  openCustomerForm = DialogForm.openCustomerForm.bind(this._matDialog);

  openFinanceFundForm = DialogForm.openFinanceFundForm.bind(this._matDialog);

  openPaymentTypeForm = DialogForm.openPaymentTypeForm.bind(this._matDialog);

  openSupplierForm = DialogForm.openSupplierForm.bind(this._matDialog);

  toastOnNoneSelected = toastOnNoneSelected(this._notification);

  toastDuplicatedFiles = toastDuplicatedFiles(this._notification);

  protected paidForTypeOptionsSource = signal(this.selectOptions.paidForType);

  //#region Form Controls
  filesControl = new FormControl<File[]>([], {
    nonNullable: true,
  });
  paidForTypeOptionControl = new FormControl<IOption | null>(
    null,
    Validators.required
  );
  formGroup = new FormGroup({
    code: new FormControl<string | null>(null, [Validators.maxLength(250)]),
    typeOption: new FormControl<IOption | null>(null, Validators.required),
    amount: new FormControl<string | number>(0, {
      validators: [minValidator(0)],
      nonNullable: true,
    }),
    paidForTypeOption: this.paidForTypeOptionControl,
    paidForOption: new FormControl<IOption | null>(null, Validators.required),
    fromFundOption: new FormControl<IOption | null>(null, Validators.required),
    note: new FormControl<string | null>(null),
    files: this.filesControl,
  });
  //#endregion

  displayFiles = toSignal(
    this.filesControl.valueChanges.pipe(
      filter(Boolean),
      map((files: File[]) => {
        return files.map((f) => {
          return {
            name: f.name,
            extension: getFileType(f.name),
            previewer: getFilePreviewer(f.type),
            url: URL.createObjectURL(f),
          };
        });
      })
    )
  );

  removeFile(file: { name: string }): void {
    this.filesControl.setValue(
      this.filesControl.value?.filter((f) => f.name !== file.name) || []
    );
  }

  setPaidForByType(option: IOption<PaymentType>): void {
    const type = option.ref;

    if (type?.key === 'InternalPayment') {
      const paidForFundOption = this.selectOptions.paidForType.find(
        (o) => o.value === PaidForType.FinanceFund
      )!;

      this.paidForTypeOptionsSource.set([paidForFundOption]);
      this.paidForTypeOptionControl.setValue(paidForFundOption);
    } else this.paidForTypeOptionsSource.set(this.selectOptions.paidForType);
  }

  submit(): void {
    this.formGroup.updateValueAndValidity();
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const requestBody = {
      ...formValue,
      typeId: formValue.typeOption!.value,
      paidForType: formValue.paidForTypeOption!.value,
      paidForId: formValue.paidForOption!.value,
      fromFundId: formValue.fromFundOption!.value,
      amount: NumericPipe.parseNumeric(formValue.amount),
    };

    this._service
      .create(requestBody)
      .subscribe((response) => this._matDialogRef.close(response));
  }
}
