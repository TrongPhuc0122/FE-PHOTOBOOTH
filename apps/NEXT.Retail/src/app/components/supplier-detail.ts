import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Supplier } from '../models/partner/supplier';
import { SupplierService } from '../services/supplier.service';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { RouterModule } from '@angular/router';
import { AlertType } from '@next/d-mat-component';
import { SupplierImportTable } from './supplier-import-table';
import { SupplierTransactionTable } from './supplier-transaction-table';
import {
  AuthorizeDirective,
  CopiableDirective,
  ENABLE_ALERT,
  LoadingStatus,
} from '@next.client/shared';
import { DatePipe } from '@angular/common';
import { HttpContext } from '@angular/common/http';
import { DNotification } from '@next.client/d-mat-kit';

@Component({
  selector: 'supplier-detail',
  imports: [
    MatProgressSpinnerModule,
    MatTabsModule,
    MatIconModule,
    MatButtonModule,
    RouterModule,
    AuthorizeDirective,
    CopiableDirective,
    SupplierImportTable,
    SupplierTransactionTable,
    DatePipe,
  ],
  template: `
    <article
      class="relative border border-[var(--mat-sys-outline-variant)] rounded-xl"
      [class.min-h-20]="status() !== 'loaded'"
    >
      @if (status() === 'loading') {
      <div
        class="absolute inset-0 grid place-content-center bg-black/15 rounded-xl"
      >
        <mat-spinner [diameter]="40"></mat-spinner>
      </div>
      } @else if (status() === 'error') {
      <div class="flex flex-col items-center justify-center my-2">
        <img class="max-w-11" src="images/not-found.png" alt="Not found" />
        <p
          class="text-[var(--mat-sys-outline)]"
          i18n="@@supplier.message.error"
        >
          Lỗi khi truy xuất dữ liệu nhà cung cấp
        </p>
      </div>
      }

      <mat-tab-group #tabGroup mat-stretch-tabs="false" mat-align-tabs="start">
        <mat-tab i18n-label="@@shared.label.info" label="Thông tin">
          @let _detail = detail();

          <div class="px-4 sm:px-8 flex flex-col gap-3 pt-2 mb-2 pb-3">
            <section class="grid grid-cols-1 lg:grid-cols-3 gap-x-8">
              <div class="col">
                <div class="row">
                  <span i18n="@@supplier.label.code">Mã nhà cung cấp</span>
                  <p
                    class="font-medium text-[var(--mat-sys-primary)] min-w-52"
                    d-copiable
                  >
                    {{ _detail.code }}
                  </p>
                </div>

                <div class="row">
                  <span i18n="@@supplier.label.name">Tên nhà cung cấp</span>
                  <p>
                    {{ _detail.name }}
                  </p>
                </div>

                <div class="row">
                  <span i18n="@@shared.label.createdBy">Người tạo</span>
                  <p>{{ _detail.createdBy || '' }}</p>
                </div>

                <div class="row">
                  <span i18n="@@shared.label.createdTime">Thời gian tạo</span>
                  <p>
                    {{ _detail.createdTime || '' | date }}
                  </p>
                </div>
              </div>

              <div class="col">
                <div class="row">
                  <span i18n="@@shared.label.address">Địa chỉ</span>
                  <p>{{ _detail.address || '' }}</p>
                </div>

                <div class="row">
                  <span i18n="@@shared.label.phoneNumber">Điện thoại</span>
                  <p>{{ _detail.phoneNumber || '' }}</p>
                </div>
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
                aria-describedby="Edit supplier button"
              >
                <mat-icon>edit</mat-icon>
                <span i18n="@@button.edit">Chỉnh sửa</span>
              </button>

              @if (_detail.status) {
              <button
                mat-button
                class="error"
                authBy="UpdateSupplier"
                aria-describedby="Mark supplier as inactive button"
                (click)="deactivate(_detail)"
              >
                <mat-icon>lock</mat-icon>
                <span i18n="@@button.deactivate">Ngưng hoạt động</span>
              </button>
              }

              <button
                mat-button
                class="error"
                authBy="UpdateSupplier"
                (click)="remove(_detail)"
                aria-describedby="Delete supplier button"
              >
                <mat-icon>delete</mat-icon>
                <span i18n="@@button.remove">Xóa</span>
              </button>
            </section>
          </div>
        </mat-tab>

        <mat-tab
          i18n-label="@@supplier.label.productImport"
          label="Lịch sử nhập hàng"
          *authBy="'GetImportProduct'"
        >
          <ng-template matTabContent>
            <supplier-import-table
              [id]="_detail.id"
              class="block p-2 sm:p-4"
            ></supplier-import-table>
          </ng-template>
        </mat-tab>

        <mat-tab i18n-label="@@supplier.label.transaction" label="Giao dịch">
          <ng-template matTabContent>
            <supplier-transaction-table
              class="block p-2 sm:p-4"
              [id]="_detail.id"
            ></supplier-transaction-table>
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
export class SupplierDetail {
  detail = input.required<Supplier>();
  update = output<Supplier>();
  deactivated = output<void>();
  removed = output<void>();

  private readonly _notification = inject(DNotification);
  private readonly _service = inject(SupplierService);
  protected readonly status = signal<LoadingStatus | 'error'>('idle');

  remove(supplier: Supplier): void {
    this._notification.notify({
      type: AlertType.Warn,
      message: $localize`:@@supplier.message.remove:Bạn đang yêu cầu xóa thông tin nhà cung cấp ${supplier.code} - ${supplier.name}. Yêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .delete(supplier.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this.removed.emit());
        },
      },
    });
  }
  deactivate(supplier: Supplier): void {
    this._notification.notify({
      type: AlertType.Warn,
      message: $localize`:@@supplier.message.deactivate:Bạn đang yêu cầu ngưng hoạt động nhà cung cấp ${supplier.code} - ${supplier.name}. Hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .deactivate(supplier.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this.deactivated.emit());
        },
      },
    });
  }
}
