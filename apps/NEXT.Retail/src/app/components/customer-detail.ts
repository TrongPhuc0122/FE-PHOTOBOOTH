import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Customer } from '../models/partner/customer';
import { CustomerService } from '../services/customer.service';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { CustomerInvoiceTable } from './customer-invoice-table';
import { CustomerTransactionTable } from './customer-transaction-table';
import {
  AuthorizeDirective,
  CopiableDirective,
  ENABLE_ALERT,
  LoadingStatus,
} from '@next.client/shared';
import { DatePipe } from '@angular/common';
import { HttpContext } from '@angular/common/http';
import { DNotification, DNotificationType } from '@next.client/d-mat-kit';

@Component({
  selector: 'customer-detail',
  imports: [
    MatTabsModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    AuthorizeDirective,
    CopiableDirective,
    CustomerInvoiceTable,
    CustomerTransactionTable,
    DatePipe,
  ],
  template: `
    <article
      class="relative border border-[var(--mat-sys-outline-variant)] rounded-xl"
      [class.min-h-20]="status() !== 'loaded'"
    >
      <mat-tab-group #tabGroup mat-stretch-tabs="false" mat-align-tabs="start">
        <mat-tab i18n-label="@@shared.label.info" label="Thông tin">
          @if (status() === 'loading') {
          <div
            class="absolute w-full h-full flex justify-center items-center bg-black/15 z-10 rounded-xl"
          >
            <mat-spinner [diameter]="40"></mat-spinner>
          </div>
          } @else if (status() === 'error') {
          <div class="flex flex-col items-center justify-center my-2">
            <img
              class="max-w-11"
              src="images/not-found.png"
              alt="No data found"
            />
            <p
              class="text-[var(--mat-sys-outline)]"
              i18n="@@customer.message.error"
            >
              Lỗi khi truy xuất dữ liệu khách hàng
            </p>
          </div>
          } @else { @let _detail = detail();
          <div class="px-4 sm:px-8 flex flex-col gap-3 pt-2 mb-2 pb-3">
            <section class="grid grid-cols-1 lg:grid-cols-3 gap-x-8">
              <div class="col">
                <p class="row">
                  <span i18n="@@customer.label.code">Mã khách hàng</span>
                  <span
                    class="font-medium text-[var(--mat-sys-primary)] min-w-52"
                    d-copiable
                  >
                    {{ _detail.code }}
                  </span>
                </p>

                <p class="row">
                  <span i18n="@@customer.label.name">Tên khách hàng</span>
                  <span>
                    {{ _detail.name }}
                  </span>
                </p>

                <p class="row">
                  <span i18n="@@shared.label.createdBy">Người tạo</span>
                  <span>{{ _detail.createdBy || '' }}</span>
                </p>

                <p class="row">
                  <span i18n="@@shared.label.createdTime">Thời gian tạo</span>
                  <span>
                    {{ _detail.createdTime || '' | date }}
                  </span>
                </p>
              </div>

              <div class="col">
                <p class="row">
                  <span i18n="@@shared.label.address">Địa chỉ</span>
                  <span>{{ _detail.address || '' }}</span>
                </p>

                <p class="row">
                  <span i18n="@@shared.label.phoneNumber">Điện thoại</span>
                  <span>{{ _detail.phoneNumber || '' }}</span>
                </p>

                <p class="row">
                  <span>Email</span>
                  <span>{{ _detail.email || '' }}</span>
                </p>
              </div>

              <div>
                <mat-icon class="text-gray-500 scale-[0.8] translate-y-2 me-1">
                  edit
                </mat-icon>
                <span class="text-sm/7" [class.text-gray-500]="!_detail.note">
                  @if (_detail.note) {
                  {{ _detail.note }}
                  } @else {
                  <span i18n="@@shared.label.note">Ghi chú</span>
                  }
                </span>
              </div>
            </section>

            <section class="flex justify-end flex-wrap gap-3">
              <button
                mat-button
                (click)="update.emit(_detail)"
                aria-describedby="Edit customer button"
                authBy="UpdateCustomer"
              >
                <mat-icon>edit</mat-icon>
                <span i18n="@@button.edit">Chỉnh sửa</span>
              </button>

              @if (_detail.status) {
              <button
                mat-button
                class="error"
                aria-describedby="Mark customer as inactive button"
                (click)="deactivate(_detail)"
                authBy="UpdateCustomer"
              >
                <mat-icon>lock</mat-icon>
                <span i18n="@@button.deactivate">Ngưng hoạt động</span>
              </button>
              }

              <button
                mat-button
                class="error"
                authBy="UpdateCustomer"
                aria-describedby="Delete customer button"
                (click)="remove(_detail)"
              >
                <mat-icon>delete</mat-icon>
                <span i18n="@@button.remove">Xóa</span>
              </button>
            </section>
          </div>
          }
        </mat-tab>

        <mat-tab
          i18n-label="@@customer.label.invoice"
          label="Lịch sử mua hàng"
          *authBy="'GetInvoice'"
        >
          <ng-template matTabContent>
            <customer-invoice-table
              class="block p-2 sm:p-4"
              [code]="detail().code!"
            ></customer-invoice-table>
          </ng-template>
        </mat-tab>

        <mat-tab i18n-label="@@customer.label.transaction" label="Giao dịch">
          <ng-template matTabContent>
            <customer-transaction-table
              class="block p-2 sm:p-4"
              [code]="detail().code!"
            ></customer-transaction-table>
          </ng-template>
        </mat-tab>
      </mat-tab-group>
    </article>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .col {
        @apply flex flex-col;
      }

      .row {
        @apply flex gap-2 border-b border-[var(--mat-sys-outline-variant)] py-3 sm:grid sm:grid-cols-[130px_1fr] last:border-b-0 first:*:after:content-[':'];
      }
    `,
  ],
})
export class CustomerDetail {
  detail = input.required<Customer>();
  update = output<Customer>();
  deactivated = output<void>();
  removed = output<void>();

  private readonly _notification = inject(DNotification);
  private readonly _service = inject(CustomerService);

  protected readonly status = signal<LoadingStatus | 'error'>('idle');

  protected readonly selectedTabIndex = signal<number>(0);

  remove(customer: Customer): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@customer.message.remove:Bạn đang yêu cầu xóa thông tin khách hàng ${customer.code} - ${customer.name}. Yêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .delete(customer.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this.removed.emit());
        },
      },
    });
  }

  deactivate(customer: Customer): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@customer.message.deactivate:Bạn đang yêu cầu ngưng hoạt động khách hàng ${customer.code} - ${customer.name}. Hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .deactivate(customer.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this.deactivated.emit());
        },
      },
    });
  }
}
