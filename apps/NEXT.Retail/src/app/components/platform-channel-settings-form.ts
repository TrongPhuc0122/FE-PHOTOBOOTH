import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ChannelStatus, Channel } from '../models/online-sales/channel';
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from '@angular/material/dialog';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { ChannelService } from '../services/channel.service';
import { RouterModule } from '@angular/router';
import { ENABLE_ALERT, IOption } from '@next.client/shared';
import { DynamicSelectSearch } from './dynamic-select-search';
import { SelectOptions } from '../utils/select-options';
import { HttpContext } from '@angular/common/http';
import { DialogForm } from '../utils/dialog-form';

@Component({
  selector: 'platform-channel-settings-form',
  imports: [
    MatDialogModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatIconModule,
    ReactiveFormsModule,
    RouterModule,
    DynamicSelectSearch,
  ],
  template: `
    <mat-dialog-content>
      <form class="flex flex-col gap-4 !mt-4" [formGroup]="formGroup">
        <div class="grid grid-cols-[50px_1fr] gap-x-2 gap-y-1 items-center">
          <mat-slide-toggle
            class="scale-75"
            formControlName="enableQuantityUpdate"
          >
          </mat-slide-toggle>
          <span class="font-medium text-xl" i18n="@@platform.label.action"
            >Đồng bộ tồn kho</span
          >
          <p class="col-start-2">
            <span i18n="@@platform.message.enableUpdateQuantity" class="mr-1"
              >Tồn kho của toàn bộ hàng hoá trên sàn sẽ được cập nhật theo tồn
              kho của hàng hoá đang liên kết trên</span
            >
            <strong class="text-[var(--mat-sys-primary)]">NEXT</strong>
          </p>

          <p class="col-start-2">
            <span
              class="mr-1"
              i18n="@@platform.message.enableUpdateQuantityFromOtherPage"
              >Bạn có thể thiết lập tồn kho cho từng mặt hàng ở trang</span
            >
            <a
              [routerLink]="['/online-sales', 'product']"
              target="_blank"
              class="text-[var(--mat-sys-primary)] font-medium"
              i18n="@@shared.label.product"
              >Hàng hóa</a
            >
          </p>
        </div>

        <div class="grid grid-cols-[50px_1fr] gap-x-2 gap-y-1 items-center">
          <mat-slide-toggle class="scale-75" formControlName="autoImportReturn">
          </mat-slide-toggle>
          <span class="font-medium text-xl" i18n="@@platform.label.autoImport">
            Tự động nhập kho
          </span>
          <p class="col-start-2" i18n="@@platform.message.autoImport">
            Hàng hoàn từ đơn hàng sẽ được tự động nhập vào tồn kho mà không cần
            thông qua bước nhập kho
          </p>
        </div>

        <div class="grid grid-cols-[50px_1fr] gap-x-2 gap-y-1 items-center">
          <mat-slide-toggle class="scale-75" formControlName="status">
          </mat-slide-toggle>
          <span class="font-medium text-xl" i18n="@@platform.label.active"
            >Hoạt động</span
          >
          <p class="col-start-2">
            <span class="mr-1" i18n="@@platform.message.active"
              >Trạng thái liên kết giữa kênh bán và</span
            >
            <strong class="text-[var(--mat-sys-primary)]">NEXT</strong>
          </p>
        </div>

        <div class="grid grid-cols-[50px_1fr] gap-x-2 gap-y-1 items-center">
          <span
            class="col-start-2 font-medium text-xl"
            i18n="@@platform.label.connectToFund"
            >Liên kết sổ quỹ</span
          >
          <p class="col-start-2" i18n="@@platform.message.connectToFund">
            Liên kết sổ quỹ với kênh bán hàng để đồng bộ dữ liệu quyết toán trên
            sàn thương mại
          </p>
          <dynamic-select-search
            class="col-start-2 *:*:!px-1"
            [control]="formGroup.controls.financeFundOption"
            requriedRolesToMofidy="UpdateFinanceFund"
            [options]="selectOptions.financeFund"
            [openFormFn]="openFinanceFundForm"
          ></dynamic-select-search>
        </div>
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
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlatformChannelSettingsForm {
  private _matDialogRef = inject(MatDialogRef);
  private _service = inject(ChannelService);
  readonly selectOptions = inject(SelectOptions);

  openFinanceFundForm = DialogForm.openFinanceFundForm.bind(inject(MatDialog));

  readonly sourceValue: Channel;

  formGroup = new FormBuilder().nonNullable.group({
    enableQuantityUpdate: false,
    autoImportReturn: false,
    status: false,
    financeFundOption: new FormControl<IOption | null>(null),
  });

  constructor() {
    const source = inject(MAT_DIALOG_DATA) as Channel;

    this.sourceValue = source || null;

    if (source) this.setFormValue(source);
  }

  submit(): void {
    this.formGroup.updateValueAndValidity();

    if (this.formGroup.invalid) return this.formGroup.markAllAsTouched();

    this._service
      .update(
        this.sourceValue.id,
        {
          ...this.formGroup.getRawValue(),
          status: this.formGroup.value.status
            ? ChannelStatus.Active
            : ChannelStatus.Inactive,
          financeFundId: this.formGroup.value.financeFundOption?.value,
        },
        new HttpContext().set(ENABLE_ALERT, true)
      )
      .subscribe((response) => this._matDialogRef.close(response));
  }

  private setFormValue(source: Channel) {
    this.formGroup.setValue({
      enableQuantityUpdate: source.enableQuantityUpdate,
      autoImportReturn: source.autoImportReturn,
      status: source.status == ChannelStatus.Active,
      financeFundOption:
        source.financeFundId && source.financeFundName
          ? {
              value: source.financeFundId,
              text: source.financeFundName,
            }
          : null,
    });
  }
}
