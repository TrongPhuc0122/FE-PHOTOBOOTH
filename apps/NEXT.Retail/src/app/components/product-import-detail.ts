import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ProductImportService } from '../services/product-import.service';
import {
  BatchProduct,
  ProductImport,
  ImportStatus,
  ImportStatusTrans,
} from '../models/transaction/product-import';
import { HttpContext } from '@angular/common/http';
import { Clipboard } from '@angular/cdk/clipboard';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { MatTabsModule } from '@angular/material/tabs';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { ReturnProductImportDetail } from './return-product-import-detail';
import { NgxPrintService, PrintOptions } from 'ngx-print';
import { PrintProductImport } from './print-product-import';
import {
  AuthorizeDirective,
  CopiableDirective,
  ENABLE_ALERT,
  LoadingStatus,
} from '@next.client/shared';
import { DatePipe } from '@angular/common';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';
import { ReturnImport } from '../models/transaction/return-import';
import { DialogForm } from '../utils/dialog-form';
import { filter, take } from 'rxjs';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'product-import-detail',
  imports: [
    MatProgressSpinnerModule,
    DatePipe,
    RouterModule,
    MatButtonModule,
    MatIconModule,
    NumericPipe,
    MatTabsModule,
    ReturnProductImportDetail,
    AuthorizeDirective,
    DTableModule,
    CopiableDirective,
    PrintProductImport,
  ],
  template: `
    <article
      class="relative border border-[var(--mat-sys-outline-variant)] rounded-xl"
      [class.min-h-20]="status() !== 'loaded'"
    >
      @if (status() === 'loading') {
      <div
        class="absolute inset-0 grid place-content-center bg-black/15 z-[102] rounded-xl"
      >
        <mat-spinner [diameter]="40"></mat-spinner>
      </div>
      }@if (status() === 'error') {
      <div class="flex flex-col items-center justify-center my-2">
        <img class="max-w-11" src="images/not-found.png" alt="No data found" />
        <p
          class="text-[var(--mat-sys-outline)]"
          i18n="@@productImport.message.error"
        >
          Có lỗi xảy ra khi truy xuất dữ liệu phiếu nhập
        </p>
      </div>
      } @if (detail()) { @let _detail = detail()!;
      <mat-tab-group #tabGroup mat-stretch-tabs="false" mat-align-tabs="start">
        <mat-tab i18n-label="@@shared.label.info" label="Thông tin">
          <div class="px-4 sm:px-8 flex flex-col gap-3 pt-2 mb-2">
            <section class="grid grid-cols-1 lg:grid-cols-3 gap-x-8">
              <div class="col">
                <div class="row">
                  <span i18n="@@productImport.label.code">Mã phiếu nhập</span>
                  <p
                    class="font-medium text-[var(--mat-sys-primary)] min-w-52"
                    d-copiable
                  >
                    {{ _detail.code }}
                  </p>
                </div>

                <div class="row">
                  <span i18n="@@shared.label.createdTime">Thời gian tạo</span>
                  <p>
                    {{ _detail.createdTime | date }}
                  </p>
                </div>

                <div class="row">
                  <span i18n="@@shared.label.createdBy">Người tạo</span>
                  <p>{{ _detail.createdBy }}</p>
                </div>
              </div>
              <div class="col">
                <div class="row">
                  <span i18n="@@shared.label.supplier">Nhà cung cấp</span>
                  @if (_detail.supplier) {
                  <a
                    class="text-[var(--mat-sys-primary)]"
                    [routerLink]="[
                      '/partner',
                      'supplier',
                      _detail.supplier.code
                    ]"
                    target="_blank"
                  >
                    {{ _detail.supplier.code }} -
                    {{ _detail.supplier.name }}
                  </a>
                  }
                </div>

                <div class="row">
                  <span i18n="@@shared.label.status">Trạng thái</span>
                  <p
                    [class]="
                      _detail.status == ImportStatus.Cancelled
                        ? 'text-[var(--mat-sys-error)]'
                        : _detail.status == ImportStatus.Completed
                        ? 'text-[var(--mat-extended-color-success-color)]'
                        : 'text-[var(--mat-sys-primary)]'
                    "
                  >
                    {{ ImportStatusTrans[_detail.status] }}
                  </p>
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

            <section
              class="rounded-lg border border-[var(--mat-sys-outline-variant)] overflow-hidden"
            >
              <d-table
                [columns]="columns()"
                [dataSource]="_detail.products"
                class="max-h-96"
                stickyDefaultHeaderRow="true"
              >
                <a
                  *dCellDef="'code'; let batch"
                  class="text-[var(--mat-sys-primary)]"
                  [routerLink]="['/product', 'list', batch.product.code]"
                  target="_blank"
                  >{{ batch.code }}
                </a>

                <a
                  *dCellDef="'product.code'; let batch"
                  class="text-[var(--mat-sys-primary)]"
                  [routerLink]="['/product', 'list', batch.product.code]"
                  target="_blank"
                  >{{ batch.product.code }}
                </a>

                <ng-container *dCellDef="'expiryDate'; let batch">
                  @if (batch.expiryDate) {
                  <span>
                    {{ batch.expiryDate | date : 'dd/MM/yyyy' }}
                  </span>
                  }
                </ng-container>

                <span *dCellDef="'total'; let batch">
                  {{
                    (batch.unitPrice - batch.discount) * batch.quantity +
                      batch.vat | numeric
                  }}
                </span>
              </d-table>
            </section>

            <section class="flex gap-x-5 mt-2 items-start sm:justify-end">
              <div
                class="grid grid-cols-[150px_1fr] gap-y-2 odd:*:after:content-[':']"
              >
                <span i18n="@@shared.label.totalProductValue"
                  >Tổng tiền hàng</span
                >
                <p class="font-medium">
                  {{ totalPrice().toFixed(2) | numeric }}
                </p>
                <span i18n="@@shared.label.discount">Giảm giá</span>
                <p class="font-medium">
                  {{ (_detail.discount || 0).toFixed(2) | numeric }}
                </p>
                <span>VAT</span>
                <p class="font-medium">
                  {{ _detail.vat.toFixed(2) | numeric }}
                </p>
                <span i18n="@@shared.label.otherCost">Chi phí khác</span>
                <p class="font-medium">
                  {{ _detail.otherCost.toFixed(2) | numeric }}
                </p>
                <span i18n="@@shared.label.payable">Cần trả</span>
                <p class="font-medium">
                  {{
                    (
                      totalPrice() -
                      (_detail.discount || 0) +
                      _detail.vat +
                      _detail.otherCost
                    ).toFixed(2) | numeric
                  }}
                </p>
                <span i18n="@@shared.label.amountPaid">Đã thanh toán</span>
                <p class="font-medium">
                  {{ _detail.amountPaid.toFixed(2) | numeric }}
                </p>
              </div>
            </section>

            <section class="flex flex-wrap justify-end gap-3 pb-3">
              @if (!readonly() && _detail.status == ImportStatus.Completed) {
              <button
                mat-button
                [routerLink]="['/transaction', 'product-import', 'edit']"
                [state]="{ productImport: _detail }"
                aria-describedby="Edit import product button"
                authBy="UpdateImportProduct"
              >
                <mat-icon>edit</mat-icon>
                <span i18n="@@button.update">Cập nhật</span>
              </button>
              } @if (_detail.status == ImportStatus.Completed) {
              <button
                mat-button
                (click)="openReturnProductsForm()"
                authBy="UpdateReturnImport"
                aria-describedby="Return products button"
              >
                <mat-icon>input</mat-icon>
                <span i18n="@@productImport.button.returnProduct"
                  >Trả hàng nhập</span
                >
              </button>

              <button
                mat-button
                (click)="print()"
                aria-describedby="Print button"
              >
                <mat-icon>print</mat-icon>
                <span i18n="@@productImport.button.print">In phiếu nhập</span>
              </button>
              }

              <button
                mat-button
                (click)="copyUrl(_detail.code!)"
                aria-describedby="Copy url to import product button"
              >
                <mat-icon>content_copy</mat-icon>
                <span i18n="@@button.copy">Sao chép đường dẫn</span>
              </button>

              @if (!readonly() && _detail.status == ImportStatus.Completed) {
              <button
                mat-button
                class="error"
                (click)="cancel()"
                aria-describedby="Cancel import product button"
                authBy="UpdateImportProduct"
              >
                <mat-icon>cancel</mat-icon>
                <span i18n="@@button.cancel">Hủy bỏ</span>
              </button>
              }
            </section>
          </div>
        </mat-tab>

        @if (_detail.status == ImportStatus.Returned) {
        <mat-tab
          i18n-label="@@productImport.label.returnProduct"
          label="Hoàn hàng"
          *authBy="'GetReturnImport'"
        >
          <ng-template matTabContent>
            <return-product-import-detail
              [id]="_detail.id"
              [readonly]="readonly()"
              class="px-4 sm:px-8 pt-2 pb-3"
              (cancelled)="productsReturnCancelled.emit()"
              (update)="openReturnProductsForm($event)"
            ></return-product-import-detail>
          </ng-template>
        </mat-tab>
        }
      </mat-tab-group>

      }
    </article>

    @if (detail()) {
    <print-product-import
      id="print"
      hidden
      [detail]="detail()!"
    ></print-product-import>
    }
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
export class ProductImportDetail {
  id = input.required<number>();
  readonly = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });

  productsReturned = output<void>();
  productsReturnCancelled = output<void>();
  cancelled = output<void>();

  private _service = inject(ProductImportService);
  private _clipboard = inject(Clipboard);
  private _notification = inject(DNotification);
  private _printHelper = inject(NgxPrintService);
  private _matDialog = inject(MatDialog);

  ImportStatus = ImportStatus;

  ImportStatusTrans = ImportStatusTrans;

  columns = signal<DColumn<BatchProduct>[]>([
    {
      name: 'code',
      header: $localize`:@@productImport.label.batchCode:Mã lô hàng`,
    },
    {
      name: 'product.code',
      header: $localize`:@@product.label.code:Mã hàng`,
    },
    {
      name: 'product.name',
      header: $localize`:@@product.label.name:Tên hàng`,
    },
    {
      name: 'expiryDate',
      header: $localize`:@@shared.label.expiry:Hạn sử dụng`,
    },
    {
      name: 'quantity',
      header: $localize`:@@shared.label.quantity:Số lượng`,
    },
    {
      name: 'unitPrice',
      header: $localize`:@@shared.label.unitPrice:Đơn giá`,
    },
    {
      name: 'discount',
      header: $localize`:@@shared.label.discount:Giảm giá`,
    },
    {
      name: 'price',
      header: $localize`:@@productImport.label.importPrice:Giá nhập`,
    },
    {
      name: 'vat',
      header: 'VAT',
    },
    {
      name: 'total',
      header: $localize`:@@productImport.label.productSubtotal:Thành tiền`,
    },
  ]);

  status = signal<LoadingStatus | 'error'>('idle');

  detail = signal<ProductImport | null>(null);

  totalQuantity = computed(() =>
    (this.detail()?.products || []).reduce(
      (total: number, product: BatchProduct) => (total += product.quantity),
      0
    )
  );

  totalPrice = computed(() =>
    NumericPipe.parseNumeric(
      (this.detail()?.products || [])
        .reduce(
          (total: number, product: BatchProduct) =>
            (total +=
              product.quantity * (product.unitPrice - product.discount)),
          0
        )
        .toFixed(0)
    )
  );

  ngOnInit(): void {
    this.status.set('loading');
    this._service
      .fetchById(this.id(), new HttpContext().set(SKIP_LOADING, true))
      .subscribe({
        error: (_) => this.status.set('error'),
        next: (response) => {
          this.detail.set(response);
          this.status.set('loaded');
        },
      });
  }

  cancel(): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@productImport.message.cancel:Bạn đang yêu cầu hủy phiếu nhập hàng *${
        this.detail()!.code
      }*. Yêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .cancel(
              this.detail()!.id,
              new HttpContext().set(ENABLE_ALERT, true)
            )
            .subscribe(() => this.cancelled.emit());
        },
      },
    });
  }

  print(): void {
    const options: Partial<PrintOptions> = {
      printSectionId: 'print',
      useExistingCss: true,
      openNewTab: true,
      closeWindow: true,
    };

    this._printHelper.print(options as PrintOptions);
  }

  copyUrl(code: string): void {
    const { protocol, host, pathname } = window.location;
    const url = `${protocol}//${host}${pathname}/${code}`;
    if (this._clipboard.copy(url)) {
      this._notification.toast({
        type: DNotificationType.Success,
        message: $localize`:@@productImport.message.copy:Đường dẫn đến phiếu nhập hàng *${code}* đã được sao chép!`,
      });
    }
  }

  openReturnProductsForm(source?: ReturnImport): void {
    DialogForm.openReturnImportForm
      .bind(this._matDialog)(this.detail()!, source)
      .afterClosed()
      .pipe(take(1), filter(Boolean))
      .subscribe(() => this.productsReturned.emit());
  }
}
