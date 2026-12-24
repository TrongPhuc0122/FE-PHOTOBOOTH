import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpContext, HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe, NgClass } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { ENABLE_ERROR_ALERT, SpinnerComponent } from '@next.client/shared';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { PhototakPaymentService } from '../../services/phototak-payment.service';
import { PAYMENT_STATUS_LABEL, Payment, PaymentStatus } from '../../models/phototak/payment';
import { PhototakBoothService } from '../../services/phototak-booth.service';
import { BoothOptionsDto } from '../../models/phototak/booth';

/** Giao dịch thanh toán QR của booth: GET /api/Payment (lọc theo trạng thái, booth). */
@Component({
  selector: 'payment-table',
  imports: [
    CurrencyPipe,
    NgClass,
    DTableModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatPaginatorModule,
    SpinnerComponent,
  ],
  template: `
    <section class="mb-2 flex flex-wrap justify-end gap-2">
      <button mat-stroked-button [matMenuTriggerFor]="boothMenu">
        <mat-icon>photo_camera_front</mat-icon>
        {{ selectedBoothName() }}
      </button>
      <mat-menu #boothMenu="matMenu">
        <button i18n="@@photobooth.allBooths" mat-menu-item (click)="selectBooth(undefined)">Tất cả booth</button>
        @for (booth of booths(); track booth.boothId) {
          <button mat-menu-item (click)="selectBooth(booth)">{{ booth.boothName }}</button>
        }
      </mat-menu>

      <button mat-stroked-button [matMenuTriggerFor]="statusMenu">
        <mat-icon>filter_list</mat-icon>
        {{ status() ? statusLabel[status()!] : allStatusesLabel }}
      </button>
      <mat-menu #statusMenu="matMenu">
        <button i18n="@@photobooth.allStatuses" mat-menu-item (click)="selectStatus(undefined)">Mọi trạng thái</button>
        @for (s of statuses; track s) {
          <button mat-menu-item (click)="selectStatus(s)">{{ statusLabel[s] }}</button>
        }
      </mat-menu>

      <button mat-icon-button (click)="load()" i18n-aria-label="@@photobooth.reload" aria-label="Tải lại">
        <mat-icon>refresh</mat-icon>
      </button>
    </section>

    @if (errorMessage()) {
      <p class="mb-2 rounded-lg bg-[var(--mat-sys-error-container)] px-4 py-3 text-sm text-[var(--mat-sys-on-error-container)]">
        {{ errorMessage() }}
      </p>
    }

    <section class="relative border-t border-b border-[var(--mat-sys-surface-container-high)]">
      <spinner [hidden]="!loading()"></spinner>

      <d-table [columns]="columns" [dataSource]="dataSource" trackBy="paymentId">
        <tr *matNoDataRow>
          <td [attr.colspan]="columns.length" class="text-center">
            <p i18n="@@photobooth.noDataFound" class="my-10 text-[var(--mat-sys-outline-variant)]">Không tìm thấy dữ liệu</p>
          </td>
        </tr>

        <ng-container *dCellDef="'amount'; let payment">
          <span class="font-medium">{{ payment.amount | currency: 'VND' : 'symbol' : '1.0-0' }}</span>
        </ng-container>

        <ng-container *dCellDef="'status'; let payment">
          <span
            class="whitespace-nowrap rounded-lg px-2 py-1 text-xs font-medium"
            [ngClass]="{
              'bg-green-50 text-green-700': payment.status === PaymentStatus.Paid,
              'bg-amber-50 text-amber-700': payment.status === PaymentStatus.Pending || payment.status === PaymentStatus.Created,
              'bg-red-50 text-red-700': payment.status === PaymentStatus.Failed,
              'bg-gray-100 text-gray-600': payment.status === PaymentStatus.Expired || payment.status === PaymentStatus.Cancelled
            }"
          >
            {{ statusText(payment.status) }}
          </span>
        </ng-container>
      </d-table>
    </section>

    <mat-paginator
      [length]="totalCount()"
      [pageIndex]="pageIndex()"
      [pageSize]="pageSize()"
      [pageSizeOptions]="[10, 25, 50]"
      (page)="onPage($event)"
    ></mat-paginator>
  `,
})
export class PaymentTable implements OnInit {
  private readonly _service = inject(PhototakPaymentService);
  private readonly _boothService = inject(PhototakBoothService);
  private readonly _destroyRef = inject(DestroyRef);

  readonly PaymentStatus = PaymentStatus;
  readonly statusLabel = PAYMENT_STATUS_LABEL;
  readonly allStatusesLabel = $localize`:@@photobooth.allStatuses:Mọi trạng thái`;
  readonly statuses = [
    PaymentStatus.Created,
    PaymentStatus.Pending,
    PaymentStatus.Paid,
    PaymentStatus.Failed,
    PaymentStatus.Expired,
    PaymentStatus.Cancelled,
  ];

  readonly dataSource = new MatTableDataSource<Payment>([]);
  readonly booths = signal<BoothOptionsDto[]>([]);
  readonly boothId = signal<string | undefined>(undefined);
  readonly selectedBoothName = signal($localize`:@@photobooth.allBooths:Tất cả booth`);
  readonly status = signal<PaymentStatus | undefined>(undefined);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly totalCount = signal(0);
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);

  readonly columns: DColumn<Payment>[] = [
    { name: 'paymentId', header: $localize`:@@photobooth.transactionId:Mã GD` },
    { name: 'boothName', header: 'Booth', dataAccessor: (row) => row.boothName || '-' },
    { name: 'amount', header: $localize`:@@photobooth.amount:Số tiền` },
    { name: 'status', header: $localize`:@@photobooth.status:Trạng thái` },
    { name: 'message', header: $localize`:@@photobooth.note:Ghi chú`, dataAccessor: (row) => row.message || '-' },
    { name: 'createAt', header: $localize`:@@photobooth.createdAt3:Tạo lúc`, dataAccessor: (row) => row.createAt || '-' },
    { name: 'recieveAt', header: $localize`:@@photobooth.receivedAt:Nhận tiền lúc`, dataAccessor: (row) => row.recieveAt || '-' },
  ];

  statusText(status: PaymentStatus): string {
    return (PAYMENT_STATUS_LABEL as Record<number, string>)[status] ?? String(status);
  }

  ngOnInit(): void {
    this._boothService
      .fetchOption()
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({ next: (booths) => this.booths.set(booths ?? []), error: () => this.booths.set([]) });
    this.load();
  }

  selectBooth(booth: BoothOptionsDto | undefined): void {
    this.boothId.set(booth?.boothId);
    this.selectedBoothName.set(booth?.boothName ?? $localize`:@@photobooth.allBooths:Tất cả booth`);
    this.pageIndex.set(0);
    this.load();
  }

  selectStatus(status: PaymentStatus | undefined): void {
    this.status.set(status);
    this.pageIndex.set(0);
    this.load();
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this._service
      .list(
        {
          index: this.pageIndex(),
          pageSize: this.pageSize(),
          status: this.status(),
          boothId: this.boothId(),
        },
        new HttpContext().set(ENABLE_ERROR_ALERT, false)
      )
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe({
        next: (page) => {
          this.dataSource.data = page.data;
          this.totalCount.set(page.totalCount);
          this.loading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.dataSource.data = [];
          this.totalCount.set(0);
          this.loading.set(false);
          if (error.status !== 404)
            this.errorMessage.set(
              error.status === 0 ? $localize`:@@photobooth.couldNotConnectToTheServer:Không kết nối được máy chủ.` : error.error?.message || $localize`:@@photobooth.couldNotLoadThePaymentList:Không tải được danh sách thanh toán.`
            );
        },
      });
  }
}
