import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { InvoiceService } from '../services/invoice.service';
import {
  DeliveryStatus,
  InvoiceDetail as InvoiceDetailModel,
  InvoiceProduct,
  InvoiceStatus,
  InvoiceStatusTrans,
} from '../models/transaction/invoice';
import { HttpContext } from '@angular/common/http';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ReactiveFormsModule } from '@angular/forms';
import { Clipboard } from '@angular/cdk/clipboard';
import { DeliveryDetail } from './delivery-detail';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { MatTabsModule } from '@angular/material/tabs';
import { PlatformIcon } from './platform-icon';
import { ReturnInvoiceDetail } from './return-invoice-detail';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { NgxPrintService, PrintOptions } from 'ngx-print';
import { PrintInvoice } from './print-invoice';
import {
  AuthorizeDirective,
  CopiableDirective,
  ENABLE_ALERT,
} from '@next.client/shared';
import { DatePipe } from '@angular/common';
import {
  ContextualValue,
  DCellContext,
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';
import { ReturnInvoice } from '../models/transaction/return-invoice';
import { DialogForm } from '../utils/dialog-form';
import { MatDialog } from '@angular/material/dialog';
import { filter, take } from 'rxjs';

@Component({
  selector: 'invoice-detail',
  imports: [
    MatProgressSpinnerModule,
    MatButtonModule,
    MatIconModule,
    DatePipe,
    RouterModule,
    RouterModule,
    NumericPipe,
    MatFormFieldModule,
    MatInputModule,
    ReactiveFormsModule,
    DeliveryDetail,
    MatTabsModule,
    PlatformIcon,
    ReturnInvoiceDetail,
    AuthorizeDirective,
    DTableModule,
    CopiableDirective,
    PrintInvoice,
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
      } @if (status() === 'error') {
      <div class="flex flex-col items-center justify-center my-2">
        <img class="max-w-11" src="images/not-found.png" alt="Not found" />
        <p class="text-[var(--mat-sys-outline)]" i18n="@@invoice.message.error">
          Có lỗi xảy ra khi truy xuất dữ liệu hóa đơn
        </p>
      </div>
      } @if (detail()) { @let _detail = detail()!;
      <mat-tab-group #tabGroup mat-stretch-tabs="false" mat-align-tabs="start">
        <mat-tab i18n-label="@@shared.label.info" label="Thông tin">
          <div class="px-4 sm:px-8 flex flex-col gap-3 pt-2 mb-2">
            <section class="grid grid-cols-1 lg:grid-cols-3 gap-x-8">
              <div class="col">
                <div class="row">
                  <span i18n="@@invoice.label.code">Mã hóa đơn</span>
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
                  <span i18n="@@shared.label.customer">Khách hàng</span>
                  @if (_detail.customer) { @let _customer = _detail.customer!;
                  <a
                    class="text-[var(--mat-sys-primary)]"
                    [routerLink]="['/partner', 'customer', _customer.code]"
                    target="_blank"
                  >
                    {{ _customer.code }} -
                    {{ _customer.name }}
                  </a>
                  }
                </div>
              </div>
              <div class="col">
                <div class="row">
                  <span i18n="@@shared.label.channel">Kênh bán</span>
                  <span class="flex items-start">
                    <platform-icon
                      [platform]="_detail.platform!"
                    ></platform-icon>
                    {{ _detail.shop }}
                  </span>
                </div>

                <div class="row">
                  <span i18n="@@shared.label.status">Trạng thái</span>
                  <p
                    [class]="
                      _detail.status == InvoiceStatus.Cancelled
                        ? 'text-[var(--mat-sys-error)]'
                        : _detail.status == InvoiceStatus.Completed
                        ? 'text-[var(--mat-extended-color-success-color)]'
                        : 'text-[var(--mat-sys-primary)]'
                    "
                  >
                    {{ InvoiceStatusTrans[_detail.status] }}
                  </p>
                </div>

                <div class="row">
                  <span i18n="@@shared.label.createdBy">Người tạo</span>
                  <p>{{ _detail.createdBy }}</p>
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

            @if (_detail.billOfLading) {
            <section class="mt-2">
              <delivery-detail
                [platform]="_detail.platform"
                [billOfLading]="_detail.billOfLading"
                [customer]="_detail.customer!"
              ></delivery-detail>
            </section>
            }

            <section
              class="rounded-lg border border-[var(--mat-sys-outline-variant)] p-[1.5px]"
            >
              <d-table
                [columns]="columns()"
                [dataSource]="_detail.products"
                class="max-h-96"
                stickyDefaultHeaderRow="true"
                trackBy="id"
              >
                <ng-container *dExpandableRowDef="let product">
                  @if (product.components?.length) {
                  <d-table
                    class="p-4"
                    [columns]="nestedColumns()"
                    [dataSource]="product.components"
                  >
                    <a
                      *dCellDef="'productCode'; let component"
                      class="text-[var(--mat-sys-primary)]"
                      [routerLink]="['/product', 'list', component.productCode]"
                      target="_blank"
                    >
                      {{ component.productCode }}
                    </a>
                  </d-table>
                  }
                </ng-container>

                <!--#region Alt Header Templates-->
                <ng-container dAltHeaderRow="indicators">
                  <section
                    *dAltHeaderCellDef="'productCode'"
                    d-alt-header-cell
                    colspan="2"
                    class="flex justify-start gap-2 mt-2"
                  >
                    <div class="group flex gap-1 transition-all">
                      <div
                        class="w-5 h-5 rounded-full 
                          bg-orange-600/20 group-hover:bg-orange-600/30"
                      ></div>
                      <span
                        class="text-sm font-medium text-[var(--mat-sys-outline)] 
                          group-hover:text-[var(--mat-sys-on-surface-variant)]"
                      >
                        Combo
                      </span>
                    </div>
                    <div class="group flex gap-1">
                      <div
                        class="w-5 h-5 rounded-full
                          bg-[var(--mat-sys-surface-container-low)] group-hover:bg-[var(--mat-sys-surface-container)] transition-[background]"
                      ></div>
                      <span
                        class="text-sm text-[var(--mat-sys-outline)] font-medium
                          group-hover:text-[var(--mat-sys-on-surface-variant)]"
                        i18n="@@shared.label.product"
                        >Hàng hóa</span
                      >
                    </div>
                  </section>

                  <ng-container
                    *dAltHeaderCellDef="'productName'"
                    d-alt-header-cell
                    colspan="0"
                  ></ng-container
                ></ng-container>
                <!--#endregion-->

                <!--#region  Templates-->
                <a
                  d-cell
                  *dCellDef="'productCode'; let product"
                  [tdClass]="productCellClass"
                  class="text-[var(--mat-sys-primary)]"
                  [routerLink]="['/product', 'list', product.productCode]"
                  target="_blank"
                >
                  {{ product.productCode }}
                </a>

                <span
                  *dCellDef="'productName'; let product"
                  d-cell
                  [tdClass]="productCellClass"
                  >{{ product.productName }}
                </span>

                <span
                  *dCellDef="'priceName'; let product"
                  d-cell
                  [tdClass]="productCellClass"
                  >{{ product.priceName || '' }}
                </span>

                <span
                  *dCellDef="'quantity'; let product"
                  d-cell
                  [tdClass]="productCellClass"
                  >{{ product.quantity | numeric }}
                </span>

                <span
                  *dCellDef="'unitPrice'; let product"
                  d-cell
                  [tdClass]="productCellClass"
                  >{{ product.unitPrice | numeric }}
                </span>

                <span
                  *dCellDef="'discount'; let product"
                  d-cell
                  [tdClass]="productCellClass"
                  >{{ product.discount | numeric }}
                </span>

                <span
                  *dCellDef="'price'; let product"
                  d-cell
                  [tdClass]="productCellClass"
                  >{{ product.unitPrice - product.discount | numeric }}
                </span>

                <span
                  *dCellDef="'total'; let product"
                  d-cell
                  [tdClass]="productCellClass"
                  >{{
                    (product.unitPrice - product.discount) * product.quantity
                      | numeric
                  }}
                </span>
                <!--#endregion-->
              </d-table>
            </section>

            <section class="flex gap-x-5 mt-2 items-start sm:justify-end">
              <div
                class="grid grid-cols-[130px_1fr] gap-y-2 odd:*:after:content-[':']"
              >
                <span i18n="@@invoice.label.quantity">Tổng số lượng</span>
                <p class="font-medium">
                  {{ totalQuantity().toFixed(2) | numeric }}
                </p>
                <span i18n="@@shared.label.totalProductValue"
                  >Tổng tiền hàng</span
                >
                <p class="font-medium">
                  {{ totalPrice() | numeric }}
                </p>
                <span i18n="@@invoice.label.discount">Giảm giá hóa đơn</span>
                <p class="font-medium">
                  {{ _detail.discount.toFixed(2) | numeric }}
                </p>
                @if (_detail.shippingFeeDiff) {
                <span i18n="@@invoice.label.shippingFeeDiff"
                  >Thu lệch vận chuyển</span
                >
                <p class="font-medium">
                  {{ _detail.shippingFeeDiff.toFixed(2) | numeric }}
                </p>
                }
                <span i18n="@@shared.label.total">Tổng cộng</span>
                <p class="font-medium">
                  {{
                    (
                      totalPrice() +
                      (_detail.shippingFeeDiff || 0) -
                      _detail.discount
                    ).toFixed(2) | numeric
                  }}
                </p>
                <span i18n="@@shared.label.amountPaid">Đã thanh toán</span>
                <p class="font-medium">
                  {{ _detail.amountPaid.toFixed(2) | numeric }}
                </p>
              </div>
            </section>

            <section class="flex justify-end flex-wrap gap-3 pb-3">
              @if (!readonly() && ![InvoiceStatus.Imported,
              InvoiceStatus.Cancelled,
              InvoiceStatus.Returned].includes(_detail.status!)) {
              <button
                mat-button
                aria-describedby="Edit invoice button"
                [routerLink]="['/transaction', 'invoice', 'edit']"
                [state]="{ detail: _detail }"
                authBy="UpdateInvoice"
              >
                <mat-icon>edit</mat-icon>
                <span i18n="@@button.update">Cập nhật</span>
              </button>
              } @if (![InvoiceStatus.Pending, InvoiceStatus.Unpaid,
              InvoiceStatus.Cancelled].includes(_detail.status!)) {
              <button
                mat-button
                (click)="print()"
                aria-describedby="Print button"
              >
                <mat-icon>print</mat-icon>
                <span i18n="@@invoice.button.print">In hóa đơn</span>
              </button>
              }

              <!--prettier-ignore-->
              @if ([InvoiceStatus.InTransit, InvoiceStatus.Completed, InvoiceStatus.Returned].includes(_detail.status!) || 
                  (_detail.status === InvoiceStatus.Cancelled && _detail.billOfLading && _detail.billOfLading.status !== DeliveryStatus.CancelledWithRestock)) {
              <button
                mat-button
                (click)="openReturnProductsForm()"
                authBy="UpdateReturnInvoice"
                aria-describedby="Return invoice products button"
              >
                <mat-icon>input</mat-icon>
                <span i18n="@@invoice.button.returnProduct"
                  >Nhập đơn hàng hoàn</span
                >
              </button>
              }

              <button
                mat-button
                (click)="copyUrl(_detail.code!)"
                aria-describedby="Copy url to invoice button"
              >
                <mat-icon>content_copy</mat-icon>
                <span i18n="@@button.copy">Sao chép đường dẫn</span>
              </button>

              @if (!readonly() && _detail.status !== InvoiceStatus.Cancelled) {
              <button
                mat-button
                class="error"
                (click)="cancel()"
                authBy="UpdateInvoice"
                aria-describedby="Cancel invoice button"
              >
                <mat-icon>cancel</mat-icon>
                <span i18n="@@button.cancel">Hủy bỏ</span>
              </button>
              }
            </section>
          </div>
        </mat-tab>

        @if (_detail.status == InvoiceStatus.Imported){
        <mat-tab
          i18n-label="@@shared.label.returnInvoice"
          label="Hoàn đơn"
          *authBy="'GetReturnInvoice'"
        >
          <ng-template matTabContent>
            <return-invoice-detail
              [id]="_detail.id!"
              [readonly]="readonly()"
              class="px-4 sm:px-8 pt-2 pb-3"
              (cancelled)="productsReturnCancelled.emit()"
              (update)="openReturnProductsForm($event)"
            ></return-invoice-detail>
          </ng-template>
        </mat-tab>
        }
      </mat-tab-group>
      }
    </article>

    @if (detail()) {
    <print-invoice id="print" hidden [detail]="detail()!"></print-invoice>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .col {
        @apply flex flex-col;
      }

      .row {
        @apply flex gap-2 border-b border-[var(--mat-sys-outline-variant)] py-3 sm:grid sm:grid-cols-[90px_1fr] last:border-b-0 first:*:after:content-[':'];
      }
    `,
  ],
})
export class InvoiceDetail {
  id = input.required<number>();
  readonly = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  productsReturned = output<void>();
  productsReturnCancelled = output<void>();
  cancelled = output<void>();

  private _service = inject(InvoiceService);
  private _clipboard = inject(Clipboard);
  private _notification = inject(DNotification);
  private _printHelper = inject(NgxPrintService);
  private _matDialog = inject(MatDialog);

  InvoiceStatus = InvoiceStatus;

  DeliveryStatus = DeliveryStatus;

  InvoiceStatusTrans = InvoiceStatusTrans;

  status = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');

  detail = signal<InvoiceDetailModel | null>(null);

  totalQuantity = computed(() =>
    (this.detail()?.products || []).reduce(
      (total: number, product: InvoiceProduct) => (total += product.quantity),
      0
    )
  );

  totalPrice = computed(() =>
    NumericPipe.parseNumeric(
      (this.detail()?.products || [])
        .reduce(
          (total: number, product: InvoiceProduct) =>
            (total +=
              product.quantity * (product.unitPrice - product.discount)),
          0
        )
        .toFixed(0)
    )
  );

  columns = signal<DColumn<InvoiceProduct>[]>([
    {
      name: 'productCode',
      header: $localize`:@@product.label.code:Mã hàng`,
    },
    {
      name: 'productName',
      header: $localize`:@@product.label.name:Tên hàng`,
    },
    {
      name: 'quantity',
      header: $localize`:@@shared.label.quantity:Số lượng`,
    },
    {
      name: 'priceName',
      header: $localize`:@@shared.label.priceType:Bảng giá`,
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
      header: $localize`:@@shared.label.sellingPrice:Giá bán`,
    },
    {
      name: 'total',
      header: $localize`:@@shared.label.subtotal:Thành tiền`,
    },
  ]);

  nestedColumns = signal<DColumn<InvoiceProduct>[]>([
    { name: 'productCode', header: $localize`:@@product.label.code:Mã hàng` },
    { name: 'productName', header: $localize`:@@product.label.name:Tên hàng` },
    { name: 'quantity', header: $localize`:@@shared.label.quantity:Số lượng` },
  ]);

  productCellClass = new ContextualValue((context: DCellContext<any>) =>
    context.$implicit.components?.length ? '!bg-orange-600/10' : ''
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
        message: $localize`:@@invoice.message.copy:Đường dẫn đến hóa đơn *${code}* đã được sao chép!`,
      });
    }
  }

  cancel(): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@invoice.message.cancel:Bạn đang yêu cầu hủy hóa đơn *${
        this.detail()!.code
      }*. Yêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .cancel(
              this.detail()!.id,
              new HttpContext().set(ENABLE_ALERT, true)
            )
            .subscribe((_) => this.cancelled.emit());
        },
      },
    });
  }

  openReturnProductsForm(source?: ReturnInvoice): void {
    DialogForm.openReturnInvoiceProductForm
      .bind(this._matDialog)(this.detail()!, source)
      .afterClosed()
      .pipe(take(1), filter(Boolean))
      .subscribe(() => this.productsReturned.emit());
  }
}
