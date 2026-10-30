import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { ProductConversionService } from '../services/product-conversion.service';
import {
  ProductConversion,
  ProductConversionItem,
  ProductConversionStatus,
  ProductConversionStatusTrans,
} from '../models/product/product-conversion';
import { Clipboard } from '@angular/cdk/clipboard';
import { HttpContext } from '@angular/common/http';
import {
  CopiableDirective,
  ENABLE_ALERT,
  LoadingStatus,
} from '@next.client/shared';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { DatePipe } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';

@Component({
  selector: 'product-conversion-detail',
  imports: [
    MatProgressSpinnerModule,
    CopiableDirective,
    DatePipe,
    MatIconModule,
    DTableModule,
    RouterModule,
    NumericPipe,
    MatButtonModule,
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
        <p
          class="text-[var(--mat-sys-outline)]"
          i18n="@@productConversion.message.error"
        >
          Có lỗi xảy ra khi truy xuất dữ liệu phiếu luân chuyển
        </p>
      </div>
      } @if (detail()) { @let _detail = detail()!;
      <div class="px-4 sm:px-8 flex flex-col gap-3 pt-2 mb-2">
        <section class="grid grid-cols-1 lg:grid-cols-3 gap-x-8">
          <div class="col">
            <div class="row">
              <span i18n="@@productConversion.label.code">Mã phiếu</span>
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
          </div>

          <div class="col">
            <div class="row">
              <span i18n="@@shared.label.status">Trạng thái</span>
              <p
                [class]="
                  _detail.status == ProductConversionStatus.Cancelled
                    ? 'text-[var(--mat-sys-error)]'
                    : 'text-[var(--mat-sys-primary)]'
                "
              >
                {{ ProductConversionStatusTrans[_detail.status] }}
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
              *dCellDef="'productCode'; let product"
              class="text-[var(--mat-sys-primary)]"
              [routerLink]="['/product', 'list', product.productCode]"
              target="_blank"
            >
              {{ product.productCode }}
            </a>

            <span
              *dCellDef="'quantity'; let product"
              [class]="
                product.quantity > 0
                  ? 'text-[var(--mat-extended-color-success-color)]'
                  : 'text-[var(--mat-sys-error)]'
              "
              >{{ product.quantity | numeric }}
            </span>
          </d-table>
        </section>

        <section class="flex justify-end flex-wrap gap-3 pb-3">
          <button
            mat-button
            (click)="copyUrl(_detail.code!)"
            aria-describedby="Copy url to invoice button"
          >
            <mat-icon>content_copy</mat-icon>
            <span i18n="@@button.copy">Sao chép đường dẫn</span>
          </button>

          @if (_detail.status !== ProductConversionStatus.Cancelled) {
          <button
            mat-button
            class="error"
            (click)="cancel()"
            authBy="UpdateImportProduct"
            aria-describedby="Cancel product conversion form button"
          >
            <mat-icon>cancel</mat-icon>
            <span i18n="@@button.cancel">Hủy bỏ</span>
          </button>
          }
        </section>
      </div>
      }
    </article>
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
export class ProductConversionDetail {
  id = input.required<number>();
  cancelled = output<void>();

  private readonly _service = inject(ProductConversionService);
  private readonly _clipboard = inject(Clipboard);
  private readonly _notification = inject(DNotification);

  ProductConversionStatus = ProductConversionStatus;

  ProductConversionStatusTrans = ProductConversionStatusTrans;

  status = signal<LoadingStatus | 'error'>('idle');

  detail = signal<ProductConversion | null>(null);

  columns = signal<DColumn<ProductConversionItem>[]>([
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
      name: 'unitCost',
      header: $localize`:@@product.label.cost:Giá vốn`,
    },
  ]);

  ngOnInit(): void {
    this.status.set('loading');

    this._service
      .fetchById(this.id(), new HttpContext().set(SKIP_LOADING, true))
      .subscribe({
        error: () => this.status.set('error'),
        next: (response) => {
          this.detail.set(response);
          this.status.set('loaded');
        },
      });
  }

  copyUrl(code: string): void {
    const { protocol, host, pathname } = window.location;
    const url = `${protocol}//${host}${pathname}/${code}`;
    if (this._clipboard.copy(url)) {
      this._notification.toast({
        type: DNotificationType.Success,
        message: $localize`:@@productConversion.message.copy:Đường dẫn đến phiếu luân chuyển *${code}* đã được sao chép!`,
      });
    }
  }

  cancel(): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@productConversion.message.cancel:Bạn đang yêu cầu hủy phiếu luân chuyển *${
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
}
