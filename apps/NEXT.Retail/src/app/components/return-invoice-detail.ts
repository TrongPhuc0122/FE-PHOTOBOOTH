import {
  ChangeDetectionStrategy,
  Component,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import { coerceBooleanProperty } from '@angular/cdk/coercion';
import { InvoiceService } from '../services/invoice.service';
import { HttpContext } from '@angular/common/http';
import {
  ReturnInvoice,
  ReturnInvoiceProduct,
  ReturnInvoiceStatus,
  ReturnInvoiceStatusTrans,
} from '../models/transaction/return-invoice';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { SKIP_LOADING } from '@next/d-mat-component';
import {
  CopiableDirective,
  ENABLE_ALERT,
  LoadingStatus,
  SpinnerComponent,
} from '@next.client/shared';
import { DatePipe } from '@angular/common';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';

@Component({
  selector: 'return-invoice-detail',
  imports: [
    DTableModule,
    RouterModule,
    MatIconModule,
    MatButtonModule,
    DatePipe,
    CopiableDirective,
    SpinnerComponent,
  ],
  template: `
    <spinner [hidden]="status() !== 'loading'"></spinner>

    @if (detail()) { @let _detail = detail()!;
    <section class="grid grid-cols-1 lg:grid-cols-3 gap-x-8">
      <div class="col">
        <div class="row">
          <span i18n="@@returnInvoice.label.code">Mã hoàn đơn</span>
          <p
            class="font-medium text-[var(--mat-sys-primary)] min-w-52"
            d-copiable
          >
            {{ _detail?.code || '' }}
          </p>
        </div>

        <div class="row">
          <span i18n="@@shared.label.status">Trạng thái</span>
          <p
            [class]="
              _detail?.status === ReturnInvoiceStatus.Cancelled
                ? 'text-[var(--mat-sys-error)]'
                : _detail?.status === ReturnInvoiceStatus.Completed
                ? 'text-[var(--mat-extended-color-success-color)]'
                : 'text-[var(--mat-sys-primary)]'
            "
          >
            {{
              _detail?.status ? ReturnInvoiceStatusTrans[_detail!.status] : ''
            }}
          </p>
        </div>
      </div>

      <div class="col">
        <div class="row">
          <span i18n="@@shared.label.createdBy">Người tạo</span>
          <p>{{ _detail?.createdBy || '' }}</p>
        </div>

        <div class="row">
          <span i18n="@@shared.label.createdTime">Thời gian tạo</span>
          @if (_detail?.createdTime) {
          <p>{{ _detail!.createdTime | date }}</p>
          }
        </div>
      </div>

      <div>
        <mat-icon class="text-gray-500 scale-[0.8] translate-y-2 me-1">
          edit
        </mat-icon>
        <span class="text-sm/7" [class.text-gray-500]="!_detail?.note">
          @if (_detail?.note) {
          {{ _detail!.note }}
          } @else {
          <span i18n="@@shared.label.note">Ghi chú</span>
          }
        </span>
      </div>
    </section>

    <section
      class="border border-[var(--mat-sys-outline-variant)] rounded-xl overflow-hidden"
    >
      <d-table
        [columns]="columns()"
        [dataSource]="_detail.products"
        trackBy="productCode"
        class="max-h-96"
        stickyDefaultHeaderRow="true"
      >
        <ng-container *dCellDef="'position'; let index = dataIndex">
          {{ index + 1 }}
        </ng-container>

        <a
          *dCellDef="'productCode'; let product"
          [routerLink]="['/product', 'list', product.productCode]"
          target="_blank"
          class="text-[var(--mat-sys-primary)]"
        >
          {{ product.productCode }}
        </a>
      </d-table>
    </section>

    <section class="flex justify-end gap-3">
      @if (_detail?.status === ReturnInvoiceStatus.Completed){
      <button mat-button (click)="update.emit(_detail!)">
        <mat-icon>edit</mat-icon>
        <span i18n="@@button.update">Cập nhật</span>
      </button>

      <button mat-button class="error" (click)="cancel()">
        <mat-icon>cancel</mat-icon>
        <span i18n="@@button.cancel">Hủy bỏ</span>
      </button>
      }
    </section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [
    `
      :host {
        @apply relative flex flex-col gap-3 min-h-20 bg-[var(--mat-sys-surface)];
      }

      .col {
        @apply flex flex-col;
      }

      .row {
        @apply flex gap-2 border-b border-[var(--mat-sys-outline-variant)] py-3 sm:grid sm:grid-cols-[90px_1fr] last:border-b-0 first:*:after:content-[':'];
      }
    `,
  ],
})
export class ReturnInvoiceDetail {
  id = input.required<number>();
  readonly = input<boolean, boolean | string>(false, {
    transform: (v: boolean | string) => coerceBooleanProperty(v),
  });
  cancelled = output<void>();
  update = output<ReturnInvoice>();

  private readonly _service = inject(InvoiceService);
  private readonly _notification = inject(DNotification);

  ReturnInvoiceStatus = ReturnInvoiceStatus;

  ReturnInvoiceStatusTrans = ReturnInvoiceStatusTrans;

  columns = signal<DColumn<ReturnInvoiceProduct>[]>([
    { name: 'position', header: '#' },
    {
      name: 'productCode',
      header: $localize`:@@product.label.code:Mã hàng`,
    },
    {
      name: 'productName',
      header: $localize`:@@product.label.name:Tên hàng`,
    },
    {
      name: 'returnQuantity',
      header: $localize`:@@returnInvoice.label.returnQuantity:Số lượng hoàn`,
    },
    {
      name: 'quantity',
      header: $localize`:@@returnInvoice.label.quantity:Số lượng giao`,
    },
  ]);

  detail = signal<ReturnInvoice | null>(null);

  status = signal<LoadingStatus>('idle');

  ngOnInit(): void {
    this.status.set('loading');

    this._service
      .fetchReturnInvoiceById(
        this.id(),
        new HttpContext().set(SKIP_LOADING, true)
      )
      .subscribe({
        next: (response) => {
          this.detail.set(response);

          this.status.set('loaded');
        },
        error: () => this.status.set('loaded'),
      });
  }

  cancel(): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@returnInvoice.message.cancel:Bạn đang yêu cầu hủy hoàn đơn ${
        this.detail()!.code
      } cho hóa đơn ${
        this.detail()!.invoiceCode
      }. Yêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .cancelReturnProducts(
              this.detail()!.id,
              new HttpContext().set(ENABLE_ALERT, true)
            )
            .subscribe(() => this.cancelled.emit());
        },
      },
    });
  }
}
