import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
  DeliveryStatus,
  DeliveryStatusTrans,
  BillOfLading,
} from '../models/transaction/invoice';
import { Customer } from '../models/partner/customer';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { NumericPipe } from '@next/d-mat-component';
import { CopiableDirective } from '@next.client/shared';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'delivery-detail',
  imports: [
    DatePipe,
    MatIconModule,
    NumericPipe,
    MatTooltipModule,
    CopiableDirective,
  ],
  template: `
    <article>
      <h2 class="font-bold text-xl mb-3" i18n="@@delivery.title">
        Thông tin giao hàng
      </h2>
      @let _billOfLading = billOfLading();

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-x-8">
        <div class="col *:lg:!grid-cols-[80px_1fr]">
          @let _customer = customer();
          <div class="row">
            <span i18n="@@delivery.label.receiver">Người nhận</span>
            <p>{{ _customer?.name || '' }}</p>
          </div>

          <div class="row">
            <span i18n="@@shared.label.phoneNumber">Điện thoại</span>
            <p>{{ _customer?.phoneNumber || '' }}</p>
          </div>

          <div class="row">
            <span i18n="@@shared.label.address">Địa chỉ</span>
            <p
              [matTooltip]="_customer?.address"
              class="text-wrap text-overflow"
            >
              {{ _customer?.address || '' }}
            </p>
          </div>
        </div>

        <div class="col *:lg:!grid-cols-[110px_1fr]">
          <div class="row">
            <span i18n="@@shared.label.deliveryCode">Mã vận đơn</span>
            <p d-copiable>
              {{ _billOfLading.code || '' }}
            </p>
          </div>

          <div class="row">
            <span i18n="@@delivery.label.status">Trạng thái giao</span>
            <p>
              {{
                _billOfLading.status
                  ? DeliveryStatusTrans[_billOfLading.status]
                  : ''
              }}
            </p>
          </div>
        </div>

        <div class="col *:lg:!grid-cols-[140px_1fr]">
          <div class="row">
            <span i18n="@@delivery.label.partner">Người giao</span>
            <span>{{ _billOfLading.deliveryPartner }}</span>
          </div>

          <div class="row">
            <span i18n="@@delivery.label.service">Dịch vụ</span>
            <p>{{ _billOfLading.deliveryService }}</p>
          </div>

          <div class="row">
            <span i18n="@@delivery.label.deliveryTime"
              >Thời gian giao hàng</span
            >
            @if (_billOfLading.deliveryTime) {
            <p>
              {{ _billOfLading.deliveryTime | date }}
            </p>
            }
          </div>

          <div class="row">
            <span i18n="@@delivery.label.cod">Thu hộ tiền (COD)</span>
            <span class="flex items-center gap-2 -mt-1">
              @if (_billOfLading.isCOD) {
              <mat-icon class="scale-75 text-emerald-500"
                >check_circle</mat-icon
              >
              } @else {
              <mat-icon class="scale-75 text-red-500">cancel</mat-icon>
              }

              {{ _billOfLading.codFee | numeric }}
            </span>
          </div>

          <div class="row">
            <span i18n="@@delivery.label.serviceFee">Phí dịch vụ</span>
            <p>{{ _billOfLading.serviceFee | numeric }}</p>
          </div>
        </div>

        <div class="sm:col-span-3">
          <mat-icon class="text-gray-500 scale-[0.8] translate-y-2 me-1">
            edit
          </mat-icon>
          <span class="text-sm/7" [class.text-gray-500]="!_billOfLading.note">
            @if (_billOfLading.note) {
            {{ _billOfLading.note }}
            } @else {
            <span i18n="@@delivery.label.note">Ghi chú vận chuyển</span>
            }
          </span>
        </div>
      </div>
    </article>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .col {
        @apply flex flex-col;
      }

      .row {
        @apply flex gap-2 border-b border-[var(--mat-sys-outline-variant)] py-3 sm:grid sm:grid-cols-[100px_1fr] last:border-b-0 first:*:after:content-[':'];
      }
    `,
  ],
})
export class DeliveryDetail {
  platform = input.required<string>();
  billOfLading = input.required<BillOfLading>();
  customer = input.required<Customer>();

  DeliveryStatus = DeliveryStatus;
  DeliveryStatusTrans = DeliveryStatusTrans;
}
