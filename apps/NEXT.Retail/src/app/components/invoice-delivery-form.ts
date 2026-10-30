import {
  Component,
  effect,
  inject,
  input,
  Optional,
  output,
  Self,
} from '@angular/core';
import {
  FormControl,
  Validators,
  FormGroup,
  ReactiveFormsModule,
  ControlValueAccessor,
  NgControl,
} from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { DeliveryStatus, BillOfLading } from '../models/transaction/invoice';
import { Subject } from 'rxjs';
import { MatInputModule } from '@angular/material/input';
import { Customer } from '../models/partner/customer';
import { OverlayModule } from '@angular/cdk/overlay';
import {
  minValidator,
  NumericDirective,
  NumericPipe,
  PhoneInputComponent,
  PopupComponent,
  SelectModule,
  ValidationMessages,
} from '@next/d-mat-component';
import { MatSelectModule } from '@angular/material/select';
import { SelectOptions } from '../utils/select-options';
import { DynamicSelectSearch } from './dynamic-select-search';
import { IOption } from '@next.client/shared';
import { DialogForm } from '../utils/dialog-form';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'invoice-delivery',
  imports: [
    MatFormFieldModule,
    MatIconModule,
    MatButtonModule,
    PhoneInputComponent,
    ReactiveFormsModule,
    MatSlideToggleModule,
    MatInputModule,
    ValidationMessages,
    NumericPipe,
    NumericDirective,
    PopupComponent,
    OverlayModule,
    MatSelectModule,
    SelectModule,
    DynamicSelectSearch,
  ],
  template: `
    <button
      class="!absolute max-lg:!hidden !shadow-none top-1/2 -left-6"
      mat-mini-fab
      (click)="close.emit()"
    >
      <mat-icon>keyboard_double_arrow_right</mat-icon>
    </button>

    <div
      class="invoice-delivery grid grid-cols-1 xl:grid-cols-2 gap-x-4 gap-y-2 items-start lg:p-3 lg:px-4 max-h-full scrollbar-none overflow-y-auto"
    >
      <div
        class="grid grid-cols-1 lg:grid-cols-[40px_1fr] gap-y-2 items-start xl:row-span-3 relative
              before:absolute before:max-lg:hidden before:h-[calc(100%-80px)] before:top-[40px] before:left-[12px] before:z-[-1] before:border-l-2 before:border-[var(--mat-sys-outline-variant)] before:border-dashed"
      >
        <mat-icon
          class="max-lg:!hidden text-[var(--mat-sys-primary-container)] scale-75 self-center"
        >
          trip_origin
        </mat-icon>

        <mat-form-field
          #CdkOverlayOrigin="cdkOverlayOrigin"
          cdkOverlayOrigin
          class="first:*:!pl-1 *:last:*:!pl-0"
        >
          <mat-label i18n="@@invoice.label.deliveryAddress"
            >Địa chỉ lấy hàng</mat-label
          >
          <d-select-search
            [options]="selectOptions.address"
            filterKey="text"
            validatorKey="value"
            [formControl]="fromControl"
          >
            <ng-container *dOption="let option">
              <p class="font-medium mt-2">{{ option.text }}</p>
              <p class="mr-7 mb-2">
                <span>{{ option.ref?.address }}</span> |
                <span>{{ option.ref?.phoneNumber }}</span>
              </p>

              <button
                authBy="SettingCompany"
                type="button"
                mat-icon-button
                aria-describedby="Edit button"
                class="mat-option-button"
                (click)="$event.stopPropagation(); openAddressForm(option.ref)"
              >
                <mat-icon>edit</mat-icon>
              </button>
            </ng-container>
          </d-select-search>

          <button
            authBy="SettingCompany"
            type="button"
            matSuffix
            mat-icon-button
            aria-describedby="Add button"
            class="mat-form-field-suffix-button"
            (click)="$event.stopPropagation(); openAddressForm()"
          >
            <mat-icon>add</mat-icon>
          </button>

          <d-popup [cdkOverlayOrigin]="CdkOverlayOrigin">
            @if(fromControl.value?.ref) {
            <div
              class="p-2 rounded-lg shadow-md z-10 bg-[var(--mat-sys-surface)]"
            >
              <p>
                <strong i18n="@@shared.label.address">Địa chỉ</strong>:
                {{ fromControl.value?.ref?.address || '' }}
              </p>
              <p>
                <strong i18n="@@shared.label.phoneNumber">Điện thoại</strong>:
                {{ fromControl.value?.ref?.phoneNumber || '' }}
              </p>
            </div>
            }
          </d-popup>

          <mat-error
            d-validation-messages
            i18n-label="@@shared.label.address"
            label="Địa chỉ"
          ></mat-error>
        </mat-form-field>

        <mat-icon
          class="max-lg:!hidden text-emerald-500 row-span-2 self-end mb-6"
        >
          place
        </mat-icon>

        <mat-form-field class="*:!p-1" aria-autocomplete="none">
          <mat-label i18n="@@delivery.label.receiver">Người nhận</mat-label>
          <input matInput readonly="true" [value]="customer()?.name || null" />
        </mat-form-field>

        <mat-form-field
          class="first:*:!pl-1 *:last:*:!pl-1 lg:col-start-2"
          aria-autocomplete="none"
        >
          <mat-label i18n="@@invoice.label.recipientPhoneNumber"
            >Điện thoại nhận hàng</mat-label
          >
          <d-phone-input
            [onlyCountries]="['vn', 'kh']"
            i18n-preferredCountries="@@shared.phoneInput.preferredCountries"
            preferredCountries="vn"
            [formControl]="toPhoneNumberControl"
          ></d-phone-input>
          <mat-error
            d-validation-messages
            i18n-label="@@invoice.label.recipientPhoneNumber"
            label="Điện thoại nhận hàng"
          ></mat-error>
        </mat-form-field>
      </div>

      <dynamic-select-search
        class="*:first:*:!pl-1 *:last:*:first:*:!pl-0 lg:pl-10 xl:pl-0"
        i18n-label="@@invoice.label.deliveryPartner"
        label="Đối tác giao hàng"
        [control]="deliveryPartnerControl"
        [options]="selectOptions.deliveryPartner"
        [openFormFn]="openDeliveryPartnerForm"
        requriedRolesToMofidy="UpdateInvoice"
      ></dynamic-select-search>

      <mat-form-field
        class="first:*:!pl-1 *:last:*:!pl-1 first:*:!pr-[24px] lg:pl-10 xl:pl-0"
        aria-autocomplete="none"
      >
        <mat-label i18n="@@invoice.label.deliveryService"
          >Loại dịch vụ</mat-label
        >
        <mat-select [formControl]="deliveryServiceControl">
          @for (option of selectOptions.deliveryService; track option.value) {
          <mat-option [value]="option">{{ option.text }}</mat-option>
          }
        </mat-select>
        <mat-error
          d-validation-messages
          i18n-label="@@invoice.label.deliveryService"
          label="Loại dịch vụ"
        ></mat-error>
      </mat-form-field>

      <mat-form-field
        class="first:*:!pl-1 *:last:*:!pl-1 lg:pl-10 xl:pl-0"
        aria-autocomplete="none"
      >
        <mat-label i18n="@@invoice.label.serviceFee">Phí áp dụng</mat-label>
        <input matInput d-numeric [formControl]="serviceFeeControl" />
        <mat-error
          d-validation-messages
          i18n-label="@@invoice.label.serviceFee"
          label="Phí áp dụng"
        ></mat-error>
      </mat-form-field>

      <mat-form-field
        class="first:*:!pl-1 *:last:*:!pl-1 lg:pl-10"
        aria-autocomplete="none"
      >
        <mat-label i18n="@@shared.label.deliveryCode">Mã vận đơn</mat-label>
        <input matInput [formControl]="codeControl" />
        <mat-error
          d-validation-messages
          i18n-label="@@shared.label.deliveryCode"
          label="Mã vận đơn"
        ></mat-error>
      </mat-form-field>

      <mat-form-field
        class="first:*:!pl-1 *:last:*:!pl-1 first:*:!pr-[24px] lg:pl-10 xl:pl-0"
        aria-autocomplete="none"
      >
        <mat-label i18n="@@shared.label.deliveryStatus"
          >Trạng thái giao hàng</mat-label
        >
        <mat-select [formControl]="statusControl">
          @for (option of statusOptions; track option.value) {
          <mat-option [value]="option">{{ option.text }}</mat-option>
          }
        </mat-select>
        <mat-error
          d-validation-messages
          i18n-label="@@shared.label.deliveryStatus"
          label="Trạng thái giao hàng"
        ></mat-error>
      </mat-form-field>

      <mat-form-field
        class="first:*:!pl-1 *:last:*:!pl-1 lg:pl-10"
        aria-autocomplete="none"
      >
        <mat-label i18n="@@invoice.label.toAddress">Địa chỉ chi tiết</mat-label>
        <textarea
          matInput
          class="placeholder:!text-[var(--mat-sys-outline)]"
          [formControl]="toAddressControl"
          i18n-placeholder="@@invoice.placeholder.toAddress"
          placeholder="Số nhà, ngõ, đường"
          rows="3"
        ></textarea>
        <mat-error
          d-validation-messages
          i18n-label="@@invoice.label.toAddress"
          label="Địa chỉ chi tiết"
        ></mat-error>
      </mat-form-field>

      <mat-form-field
        class="first:*:!pl-1 *:last:*:!pl-1 lg:pl-10 xl:pl-0"
        aria-autocomplete="none"
      >
        <mat-label i18n="@@invoice.label.deliveryNote"
          >Ghi chú cho bưu tá</mat-label
        >
        <textarea
          matInput
          class="placeholder:!text-[var(--mat-sys-outline)]"
          i18n-placeholder="@@invoice.label.deliveryNote"
          placeholder="Ghi chú cho bưu tá"
          [formControl]="noteControl"
          rows="3"
        ></textarea>
      </mat-form-field>

      <span class="flex-1"></span>

      <div class="my-3 lg:pl-10 xl:pl-0 flex items-center">
        <span class="font-medium" i18n="@@delivery.label.cod"
          >Thu hộ tiền (COD)</span
        >
        <mat-slide-toggle class="scale-75" [formControl]="isCODControl">
        </mat-slide-toggle>
        <span class="flex-1"></span>
        <span class="font-medium text-lg text-[var(--mat-sys-primary)]">
          @if (isCODControl.value) {
          {{ invoiceFee() - amountPaid() | numeric }}
          } @else { 0 }
        </span>
      </div>
    </div>
  `,
})
export class InvoiceDeliveryForm implements ControlValueAccessor {
  readonly selectOptions = inject(SelectOptions);
  private _numericPipe = new NumericPipe();
  private _matDialog = inject(MatDialog);

  openAddressForm = DialogForm.openAddressForm.bind(this._matDialog);

  openDeliveryPartnerForm = DialogForm.openAddressForm.bind(this._matDialog);

  billOfLading = input.required<BillOfLading>();
  customer = input.required<Customer | undefined>();
  invoiceFee = input.required<number>();
  amountPaid = input.required<number>();
  close = output<void>();

  statusOptions = this.selectOptions.deliveryStatus.filter((o) =>
    [DeliveryStatus.InTransit, DeliveryStatus.Processing].includes(o.value)
  );

  //#region Form Controls
  codeControl = new FormControl<string | null>(null, Validators.required);
  serviceFeeControl = new FormControl<number>(0, [
    Validators.required,
    minValidator(0),
  ]);
  deliveryPartnerControl = new FormControl<IOption | null>(
    null,
    Validators.required
  );
  deliveryServiceControl = new FormControl<IOption | null>(
    null,
    Validators.required
  );
  statusControl = new FormControl<IOption | null>(null, Validators.required);
  noteControl = new FormControl<string | null>(null);
  fromPhoneNumberControl = new FormControl<string | null>(
    null,
    Validators.required
  );
  fromControl = new FormControl<IOption | null>(null, [Validators.required]);
  toPhoneNumberControl = new FormControl<string | null>(null);
  toAddressControl = new FormControl<string | null>(null, Validators.required);
  isCODControl = new FormControl<boolean>(false, Validators.required);
  formGroup = new FormGroup({
    code: this.codeControl,
    fromOption: this.fromControl,
    toAddress: this.toAddressControl,
    toPhoneNumber: this.toPhoneNumberControl,
    serviceFee: this.serviceFeeControl,
    deliveryPartnerOption: this.deliveryPartnerControl,
    deliveryServiceOption: this.deliveryServiceControl,
    statusOption: this.statusControl,
    isCOD: this.isCODControl,
    note: this.noteControl,
  });
  //#endregion

  onChange: (obj: BillOfLading | null) => void;
  onTouched: () => void;

  touched: boolean = false;

  destroy$ = new Subject<void>();

  constructor(@Optional() @Self() public ngControl: NgControl) {
    if (this.ngControl != null) {
      this.ngControl.valueAccessor = this;
    }

    effect(() => {
      const customer = this.customer();
      this.toAddressControl.setValue(customer?.address || null);
      this.toPhoneNumberControl.setValue(customer?.phoneNumber || null);
    });
  }

  ngDoCheck() {
    if (this.touched) {
      return;
    }

    if (this.ngControl && this.ngControl.control?.touched) {
      this.touched = true;
      this.formGroup.markAllAsTouched();
      this.onTouched();
    }
  }

  writeValue(value: any): void {
    if (value) {
      const billOfLading = this.createBillOfLading(value);
      this.formGroup.patchValue(billOfLading, { emitEvent: false });
    }
  }

  registerOnChange(fn: any): void {
    this.formGroup.valueChanges.subscribe((value) => {
      this.onChange = fn(value);
    });
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState?(isDisabled: boolean): void {
    if (isDisabled) {
      this.formGroup.disable();
    } else {
      this.formGroup.enable();
    }
  }

  private createBillOfLading(raw: any) {
    return {
      code: raw?.code || null,
      fromOption:
        raw?.fromOption ||
        (!!raw?.fromAddress
          ? {
              text: raw?.fromAddress,
              value: raw?.fromAddress,
            }
          : null),
      toAddress: raw?.toAddress || null,
      toPhoneNumber: raw?.toPhoneNumber || null,
      serviceFee: this._numericPipe.transform(raw?.serviceFee) as any,
      deliveryPartnerOption:
        raw?.deliveryPartnerOption ||
        (raw?.deliveryPartner
          ? {
              text: raw?.deliveryPartner,
              value: raw?.deliveryPartner,
            }
          : null),
      deliveryServiceOption:
        raw?.deliveryServiceOption ||
        (raw?.deliveryService
          ? {
              text: raw?.deliveryService,
              value: raw?.deliveryService,
            }
          : null),
      statusOption:
        raw?.statusOption ||
        (raw?.status
          ? {
              text: raw?.status,
              value: raw?.status,
            }
          : null),
      isCOD: !!raw?.isCOD,
      note: raw?.note || null,
    };
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
