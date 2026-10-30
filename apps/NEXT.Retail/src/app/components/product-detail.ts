import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ProductBranchStockTable } from './product-branch-stock-table';
import { RouterModule } from '@angular/router';
import { ProductBatchTable } from './product-batch-table';
import { ComponentProduct, Product } from '../models/product/product-detail';
import { SelectionModel } from '@angular/cdk/collections';
import { ProductService } from '../services/product.service';
import { HttpContext } from '@angular/common/http';
import {
  DocViewerComponent,
  ImgFallbackDirective,
  NumericPipe,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { ProductInvoiceTable } from './product-invoice-table';
import { ProductStockAuditTable } from './product-stock-audit-table';
import {
  AuthorizeDirective,
  CopiableDirective,
  ENABLE_ALERT,
  LoadingStatus,
} from '@next.client/shared';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';

@Component({
  selector: 'product-detail',
  imports: [
    MatTabsModule,
    MatProgressSpinnerModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    RouterModule,
    NumericPipe,
    ProductInvoiceTable,
    ProductBatchTable,
    ProductBranchStockTable,
    DTableModule,
    ImgFallbackDirective,
    DocViewerComponent,
    AuthorizeDirective,
    CopiableDirective,
    ProductStockAuditTable,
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
      } @if (status() === 'error') {
      <div class="flex flex-col items-center justify-center my-2">
        <img class="max-w-11" src="images/not-found.png" alt="Not found" />
        <p class="text-[var(--mat-sys-outline)]" i18n="@@product.message.error">
          Lỗi khi truy xuất dữ liệu sản phẩm
        </p>
      </div>

      } @if (detail()) { @let _detail = detail()!;
      <mat-tab-group mat-stretch-tabs="false" mat-align-tabs="start">
        <mat-tab i18n-label="@@shared.label.info" label="Thông tin">
          <div class="px-4 sm:px-8 flex flex-col gap-3 my-2">
            <section>
              <h5 class="font-bold text-[var(--mat-sys-primary)] text-lg">
                {{ _detail.name }}
              </h5>
            </section>

            <div class="grid grid-cols-1 sm:grid-cols-[300px_1fr] gap-8">
              <section class="grid grid-cols-[1fr_56px] gap-2">
                <img
                  class="w-full cursor-pointer"
                  (click)="viewer.open()"
                  [src]="
                    (_detail.images || []).length > 0
                      ? _detail.images![imgSelection.selected[0]].url
                      : ''
                  "
                  d-fallback
                />
                <div
                  class="flex flex-col gap-[2px] max-h-64 overflow-y-auto scrollbar-none"
                >
                  @for(img of _detail.images; track $index) {
                  <img
                    class="max-w-14 transition-all opacity-50 opacity cursor-pointer"
                    [class.selected]="imgSelection.isSelected($index)"
                    [src]="_detail.images![$index].url"
                    d-fallback
                    (click)="imgSelection.select($index)"
                  />
                  }
                </div>
              </section>

              <section class="grid grid-cols-1 gap-x-8 lg:grid-cols-2">
                <div class="col">
                  <div class="row">
                    <span i18n="@@product.label.code">Mã hàng</span>
                    <p
                      class="font-medium text-[var(--mat-sys-primary)]"
                      d-copiable
                    >
                      {{ _detail.code }}
                    </p>
                  </div>
                  <div class="row">
                    <span i18n="@@shared.label.barcode">Mã vạch</span>
                    <p
                      [matTooltip]="_detail.barCode"
                      class="text-overflow"
                      d-copiable
                    >
                      {{ _detail.barCode }}
                    </p>
                  </div>
                  <div class="row">
                    <span i18n="@@shared.label.category">Nhóm hàng</span>
                    @if (_detail.category) {
                    <p>
                      {{ _detail.category.name }}
                    </p>
                    }
                  </div>
                  <div class="row">
                    <span i18n="@@shared.label.brand">Thương hiệu</span>
                    @if (_detail.brand) {
                    <p>
                      {{ _detail.brand.name }}
                    </p>
                    }
                  </div>
                  <div class="row" authBy="GetCost">
                    <span i18n="@@product.label.cost">Giá vốn</span>
                    <p>
                      {{
                        _detail.cost === null || _detail.cost === undefined
                          ? '--'
                          : (_detail.cost | numeric)
                      }}
                    </p>
                  </div>
                  <div class="row">
                    <span i18n="@@shared.label.sellingPrice">Giá bán</span>
                    <p>
                      {{ _detail.unitPrice | numeric }}
                    </p>
                  </div>
                  <div class="row">
                    <span i18n="@@shared.label.stock">Tồn kho</span>
                    <p>
                      {{ _detail.quantity | numeric }}
                      {{ _detail.basicUnit || '' }}
                    </p>
                  </div>
                  <div class="row">
                    <span i18n="@@shared.label.weight">Khối lượng</span>
                    <p>
                      {{ _detail.weight | numeric }}
                      {{ _detail.weightUnit }}
                    </p>
                  </div>
                </div>
                <div class="col">
                  <div class="row">
                    <span i18n="@@shared.label.supplier">Nhà cung cấp</span>
                    <p>{{ _detail.suppliers || '' }}</p>
                  </div>
                  <div class="row">
                    <span i18n="@@shared.label.note">Ghi chú</span>
                    <p>{{ _detail.note || '' }}</p>
                  </div>
                  <div class="row">
                    <span i18n="@@shared.label.description">Mô tả</span>
                    <p>{{ _detail.description || '' }}</p>
                  </div>
                </div>
                <div></div>
              </section>
            </div>

            <section class="flex justify-end gap-3 pb-3">
              <button
                mat-button
                authBy="UpdateProduct"
                (click)="update.emit(_detail)"
                aria-describedby="Edit product button"
              >
                <mat-icon>edit</mat-icon>
                <span i18n="@@button.edit">Chỉnh sửa</span>
              </button>

              <button
                mat-button
                authBy="DeleteProduct"
                class="error"
                (click)="remove(_detail)"
                aria-describedby="Delete product button"
              >
                <mat-icon>delete</mat-icon>
                <span i18n="@@button.remove">Xóa</span>
              </button>
            </section>
          </div>
        </mat-tab>

        <mat-tab i18n-label="@@shared.label.stock" label="Tồn kho">
          <ng-template matTabContent>
            <product-branch-stock-table
              [id]="detail()!.id!"
              class="block m-2 sm:m-4"
            ></product-branch-stock-table>
          </ng-template>
        </mat-tab>

        @if (_detail.components?.length) {
        <mat-tab i18n-label="@@product.label.components" label="Thành phần">
          <article
            class="overflow-hidden m-2 sm:m-4 rounded-xl border border-[var(--mat-sys-outline-variant)]"
          >
            <d-table
              class="max-h-96"
              stickyDefaultHeaderRow="true"
              [columns]="componentsColumns()"
              [dataSource]="_detail.components!"
            >
              <ng-container *dCellDef="'position'; let index = dataIndex">
                {{ index + 1 }}
              </ng-container>

              <a
                *dCellDef="'code'; let product"
                [routerLink]="['/product', 'list']"
                [queryParams]="{ code: product.code }"
                target="_blank"
                class="text-[var(--mat-sys-primary)]"
                >{{ product.code }}
              </a>
            </d-table>
          </article>
        </mat-tab>
        }

        <mat-tab
          i18n-label="@@shared.label.invoice"
          label="Hóa đơn"
          *authBy="'GetInvoice'"
        >
          <ng-template matTabContent>
            <product-invoice-table
              [code]="_detail.code!"
              class="block p-2 sm:p-4"
            ></product-invoice-table>
          </ng-template>
        </mat-tab>

        <mat-tab
          i18n-label="@@shared.label.productImport"
          label="Phiếu nhập hàng"
          *authBy="'GetImportProduct'"
        >
          <ng-template matTabContent>
            <product-batch-table
              [id]="detail()!.id!"
              class="block p-2 sm:p-4"
            ></product-batch-table>
          </ng-template>
        </mat-tab>

        <mat-tab
          i18n-label="@@shared.label.auditStock"
          label="Lịch sử kiểm kho"
          *authBy="'GetInvoice'"
        >
          <ng-template matTabContent>
            <product-stock-audit-table
              [id]="detail()!.id!"
              class="block p-2 sm:p-4"
            ></product-stock-audit-table>
          </ng-template>
        </mat-tab>
      </mat-tab-group>

      <d-doc-viewer
        #viewer
        [url]="
          detail()!.images!.length > 0
            ? detail()!.images![imgSelection.selected[0]].url
            : ''
        "
        viewer="image"
      ></d-doc-viewer>
      }
    </article>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      .selected {
        @apply border border-[var(--mat-sys-outline)] opacity-100;
      }
      .col {
        @apply flex flex-col;
      }
      .row {
        @apply flex gap-2 border-b border-[var(--mat-sys-outline-variant)] py-3 sm:grid sm:grid-cols-[130px_1fr] last:border-b-0 first:*:after:content-[':'];
      }
    `,
  ],
})
export class ProductDetail {
  code = input.required<string>();
  update = output<Product>();
  removed = output<void>();

  private readonly _notification = inject(DNotification);
  private readonly _service = inject(ProductService);

  protected readonly status = signal<LoadingStatus | 'error'>('idle');

  protected readonly imgSelection = new SelectionModel<number>(
    false,
    [0],
    true,
    (a, b) => a === b
  );

  protected readonly detail = signal<Product | null>(null);

  protected componentsColumns = signal<DColumn<ComponentProduct>[]>([
    { name: 'position', header: '#' },
    {
      name: 'code',
      header: $localize`:@@product.label.code:Mã hàng`,
    },
    {
      name: 'name',
      header: $localize`:@@product.label.componentName:Tên hàng thành phần`,
    },
    {
      name: 'quantity',
      header: $localize`:@@shared.label.quantity:Số lượng`,
    },
  ]);

  ngOnInit(): void {
    this.status.set('loading');
    this._service
      .fetchBycode(this.code(), new HttpContext().set(SKIP_LOADING, true))
      .subscribe({
        error: (_) => this.status.set('error'),
        next: (response) => {
          this.detail.set(response);

          const pinnedImg = this.detail()!.images?.find((i) => i.pin);
          this.imgSelection.select(
            pinnedImg ? this.detail()!.images?.indexOf(pinnedImg) : 0
          );

          this.status.set('loaded');
        },
      });
  }

  remove(product: Product): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@product.label.message:Bạn đang yêu cầu xóa sản phẩm *${product.code} - ${product.name}*.\n\nYêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .delete(product.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this.removed.emit());
        },
      },
    });
  }
}
