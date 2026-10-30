import { Component, inject, signal } from '@angular/core';
import { ReceiptType, ReceivedFromType } from '../models/transaction/receipt';
import {
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { ReceiptService } from '../services/receipt.service';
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
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  FileUploaderComponent,
  PopoverDirective,
  NumericDirective,
  minValidator,
  getFilePreviewer,
  NumericPipe,
  ValidationMessages,
  SelectModule,
} from '@next/d-mat-component';
import {
  FileLike,
  FilesDisplayerComponent,
  IOption,
} from '@next.client/shared';
import { MatSelectModule } from '@angular/material/select';
import { SelectOptions } from '../utils/select-options';
import { DynamicSelectSearch } from './dynamic-select-search';
import { DNotification } from '@next.client/d-mat-kit';
import { DialogForm } from '../utils/dialog-form';

@Component({
  selector: 'receipt-form',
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
      <span i18n="@@receipt.button.add">Lập phiếu thu</span>
    </h2>

    <mat-dialog-content>
      <form
        class="grid grid-cols-1 sm:grid-cols-2 items-start gap-x-4 gap-y-3 py-1"
        autocomplete="off"
        [formGroup]="formGroup"
      >
        <mat-form-field>
          <mat-label i18n="@@receipt.label.code">Mã phiếu thu</mat-label>
          <input
            matInput
            i18n-placeholder="@@shared.placeholder.autoCode"
            placeholder="Mã tự động"
            formControlName="code"
          />
          <mat-error
            d-validation-messages
            i18n-label="@@receipt.label.code"
            label="Mã phiếu thu"
          ></mat-error>
        </mat-form-field>

        <dynamic-select-search
          [control]="formGroup.controls.typeOption"
          i18n-label="@@receipt.label.type"
          label="Loại thu"
          [options]="selectOptions.receiptType"
          requriedRolesToMofidy="SettingReceipt"
          [openFormFn]="openReceiptTypeForm"
          (selectionChange)="setReceiveFromByType($event)"
        ></dynamic-select-search>

        <dynamic-select-search
          [control]="formGroup.controls.toFundOption"
          i18n-label="@@receipt.label.toFund"
          label="Sổ quỹ thu"
          [options]="selectOptions.financeFund"
          requriedRolesToMofidy="UpdateFinanceFund"
          [openFormFn]="openFinanceFundForm"
        ></dynamic-select-search>

        <mat-form-field>
          <mat-label i18n="@@receipt.label.receivedFromType"
            >Đối tượng nộp</mat-label
          >
          <mat-select
            #receivedFromTypeSelector
            [formControl]="receivedFromTypeOptionControl"
            (selectionChange)="formGroup.controls.receivedFromOption.reset()"
          >
            @for(option of receivedFromTypeOptionsSource(); track option.value)
            {
            <mat-option [value]="option">{{ option.text }}</mat-option>
            }
          </mat-select>
          <mat-error
            d-validation-messages
            i18n-label="@@receipt.label.receivedFromType"
            label="Đối tượng nộp"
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

        @let receivedFromType = receivedFromTypeSelector.value?.value; @if
        (receivedFromType === ReceivedFromType.Customer) {
        <dynamic-select-search
          i18n-label="@@receipt.label.fromCustomer"
          label="Từ khách hàng"
          [control]="formGroup.controls.receivedFromOption"
          [options]="selectOptions.customer"
          requriedRolesToMofidy="UpdateCustomer"
          [openFormFn]="openCustomerForm"
          class="order-5 sm:order-6"
        ></dynamic-select-search>
        } @else if (receivedFromType === ReceivedFromType.Supplier) {
        <dynamic-select-search
          i18n-label="@@receipt.label.fromSupplier"
          label="Từ nhà cung cấp"
          [control]="formGroup.controls.receivedFromOption"
          [options]="selectOptions.supplier"
          requriedRolesToMofidy="UpdateSupplier"
          [openFormFn]="openSupplierForm"
          class="order-5 sm:order-6"
        ></dynamic-select-search>
        } @else if (receivedFromType === ReceivedFromType.FinanceFund) {
        <dynamic-select-search
          i18n-label="@@receipt.label.fromFund"
          label="Từ sổ quỹ"
          [control]="formGroup.controls.receivedFromOption"
          [options]="selectOptions.financeFund"
          requriedRolesToMofidy="UpdateFinanceFund"
          [openFormFn]="openFinanceFundForm"
          class="order-5 sm:order-6"
        >
        </dynamic-select-search>
        } @else if (receivedFromType === ReceivedFromType.Other) {
        <dynamic-select-search
          i18n-label="@@shared.label.bankAccount"
          label="Tài khoản ngân hàng"
          [control]="formGroup.controls.receivedFromOption"
          [options]="selectOptions.bankAccount"
          requriedRolesToMofidy="UpdateBank"
          [openFormFn]="openBankAccountForm"
          class="order-5 sm:order-6"
        ></dynamic-select-search>
        } @else {
        <mat-form-field class="order-5 sm:order-6">
          <mat-label i18n="@@receipt.label.receivedFromPlaceholder"
            >Tên đối tượng nộp</mat-label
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
            [formControl]="filesControl"
            (duplicate)="toastDuplicatedFiles($event)"
            (selectedNone)="toastOnNoneSelected()"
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
      <!--prettier-ignore-->
      <button mat-button mat-dialog-close i18n="@@shared.label.close">Đóng</button>

      <button mat-button cdkFocusInitial class="success" (click)="submit()">
        <mat-icon>save</mat-icon>
        <span i18n="@@button.submit">Lưu</span>
      </button>
    </mat-dialog-actions>
  `,
})
export class ReceiptForm {
  private _matDialogRef = inject(MatDialogRef);
  private _service = inject(ReceiptService);
  private _notification = inject(DNotification);
  readonly selectOptions = inject(SelectOptions);
  private _matDialog = inject(MatDialog);

  ReceivedFromType = ReceivedFromType;

  openBankAccountForm = DialogForm.openBankAccountForm.bind(this._matDialog);

  openCustomerForm = DialogForm.openCustomerForm.bind(this._matDialog);

  openFinanceFundForm = DialogForm.openFinanceFundForm.bind(this._matDialog);

  openReceiptTypeForm = DialogForm.openReceiptTypeForm.bind(this._matDialog);

  openSupplierForm = DialogForm.openSupplierForm.bind(this._matDialog);

  toastOnNoneSelected = toastOnNoneSelected(this._notification);

  toastDuplicatedFiles = toastDuplicatedFiles(this._notification);

  receivedFromTypeOptionsSource = signal(this.selectOptions.receivedFromType);

  //#region Form Controls
  receivedFromTypeOptionControl = new FormControl<IOption | null>(
    null,
    Validators.required
  );
  filesControl = new FormControl<File[]>([], {
    nonNullable: true,
  });
  formGroup = new FormGroup({
    code: new FormControl<string | null>(null, [Validators.maxLength(250)]),
    typeOption: new FormControl<IOption | null>(null, Validators.required),
    amount: new FormControl<string | number>(0, {
      validators: [minValidator(0)],
      nonNullable: true,
    }),
    receivedFromTypeOption: this.receivedFromTypeOptionControl,
    receivedFromOption: new FormControl<IOption | null>(
      null,
      Validators.required
    ),
    toFundOption: new FormControl<IOption | null>(null, Validators.required),
    note: new FormControl(''),
    files: this.filesControl,
  });
  //#endregion

  displayFiles = toSignal(
    this.filesControl.valueChanges.pipe(
      filter(Boolean),
      map((files: (File | FileLike)[]) => {
        return files.map((f) => {
          return {
            name: f.name,
            extension: getFileType(f.name),
            previewer: getFilePreviewer(f.type),
            url: URL.createObjectURL(f as File),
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

  setReceiveFromByType(option: IOption<ReceiptType>): void {
    const type = option.ref;

    if (type?.key === 'InternalReceipt') {
      const receivedFromFundOption = this.selectOptions.receivedFromType.find(
        (o) => o.value === ReceivedFromType.FinanceFund
      )!;

      this.receivedFromTypeOptionsSource.set([receivedFromFundOption]);
      this.receivedFromTypeOptionControl.setValue(receivedFromFundOption);
    } else if (type?.key === 'SaleReceipt') {
      const receivedFromCustomerOption =
        this.selectOptions.receivedFromType.find(
          (o) => o.value === ReceivedFromType.Customer
        )!;

      this.receivedFromTypeOptionsSource.set([receivedFromCustomerOption]);
      this.receivedFromTypeOptionControl.setValue(receivedFromCustomerOption);
    } else
      this.receivedFromTypeOptionsSource.set(
        this.selectOptions.receivedFromType
      );
  }

  submit(): void {
    this.formGroup.updateValueAndValidity();
    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    const formValue = this.formGroup.getRawValue();

    const requestBody = {
      ...formValue,
      typeId: formValue.typeOption!.value,
      receivedFromType: formValue.receivedFromTypeOption!.value,
      receivedFromId: formValue.receivedFromOption!.value,
      toFundId: formValue.toFundOption!.value,
      amount: NumericPipe.parseNumeric(formValue.amount),
    };

    this._service.create(requestBody).subscribe((response) => {
      this._matDialogRef.close(response);
    });
  }
}
