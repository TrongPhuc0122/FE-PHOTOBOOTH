import { Component, inject, input, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { HttpContext } from '@angular/common/http';
import { Sort } from '@angular/material/sort';
import { Observable, Subscription } from 'rxjs';
import { getNormalizedDateRangeParam } from '../utils/common-utils';
import { SupplierTransactionService } from '../services/supplier.service';
import {
  LoadingStatus,
  TableDateRangePickerHeaderComponent,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import {
  PaymentStatus,
  PaymentStatusTrans,
} from '../models/transaction/payment';
import {
  ReceiptStatus,
  ReceiptStatusTrans,
} from '../models/transaction/receipt';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';

type SupplierTransaction = {
  code: string;
  createdTime: Date;
  type: { id: number; name: string };
  fund: { id: number; name: string };
  status: string;
  amount: number;
  isPayment: boolean;
};

@Component({
  selector: 'supplier-transaction-table',
  imports: [
    DTableModule,
    RouterModule,
    MatIconModule,
    NumericPipe,
    TableDateRangePickerHeaderComponent,
    TableSearchBarComponent,
    SpinnerComponent,
    MatPaginatorModule,
  ],
  template: `
    <table-search-bar
      class="block mb-2"
      (search)="fetchBySearchText($event)"
    ></table-search-bar>

    <section
      class="relative rounded-xl border border-[var(--mat-sys-outline-variant)] overflow-hidden"
    >
      <spinner [hidden]="status() !== 'loading'"></spinner>

      <d-table
        [columns]="columns()"
        [dataSource]="dataSource"
        class="max-h-96 border-b border-[var(--mat-sys-surface-container-high)]"
        trackBy="code"
        stickyDefaultHeaderRow="true"
      >
        <tr *matNoDataRow>
          <td [attr.colspan]="columns().length" class="">
            <div
              class="flex flex-col justify-center items-center gap-2 my-10 text-[var(--mat-sys-outline-variant)]"
            >
              @if (status() === 'loading') {
              <p i18n="@@shared.message.loading">Đang tải...</p>
              }
              <!--#prettier-ignore-->
              @else if (status() === 'error') {
              <img
                class="max-w-11"
                src="images/not-found.png"
                alt="No data found"
              />
              <p
                class="text-[var(--mat-sys-outline)]"
                i18n="@@supplier.message.error"
              >
                Lỗi khi truy xuất dữ liệu nhà cung cấp
              </p>
              }
              <!--#prettier-ignore-->
              @else {
              <p i18n="@@supplier.message.noTransactionsFound">
                Chưa có lịch sử giao dịch với nhà cung cấp
              </p>
              }
            </div>
          </td>
        </tr>

        <!--#region Cell Templates-->
        <a
          *dCellDef="'code'; let item"
          [routerLink]="[
            '/transaction',
            'finance',
            item.isPayment ? 'payment' : 'receipt',
            item.code
          ]"
          class="text-[var(--mat-sys-primary)]"
          >{{ item.code }}
        </a>

        <ng-container *dCellDef="'amount'; let item">
          <span
            [class]="
              item.isPayment
                ? 'text-[var(--mat-sys-error)]'
                : 'text-[var(--mat-extended-color-success-color)]'
            "
            >{{ item.amount | numeric }}</span
          >
        </ng-container>

        <span
          *dCellDef="'status'; let item"
          [class]="
            [PaymentStatus.Cancelled, ReceiptStatus.Cancelled].includes(
              item.status
            )
              ? 'text-[var(--mat-sys-error)]'
              : [PaymentStatus.Completed, ReceiptStatus.Completed].includes(
                  item.status
                )
              ? 'text-[var(--mat-extended-color-success-color)]'
              : 'text-[var(--mat-sys-primary)]'
          "
          >{{
            item.isPayment
              ? PaymentStatusTrans[item.status]
              : ReceiptStatusTrans[item.status]
          }}
        </span>
        <!--#endregion-->

        <!--#region Header templates-->
        <table-date-range-picker-header
          *dHeaderCellDef="'createdTime'"
          i18n-label="@@shared.label.createdTime"
          label="Thời gian tạo"
          (valueChange)="fetchByDateRange($event)"
        ></table-date-range-picker-header>
        <!--#endregion-->
      </d-table>

      <mat-paginator
        class="max-sm:mt-2"
        [pageSizeOptions]="[10, 25, 50, 100]"
        (page)="fetchByPage($event)"
      ></mat-paginator>
    </section>
  `,
})
export class SupplierTransactionTable {
  id = input.required<number>();

  PaymentStatus = PaymentStatus;

  PaymentStatusTrans = PaymentStatusTrans;

  ReceiptStatus = ReceiptStatus;

  ReceiptStatusTrans = ReceiptStatusTrans;

  private readonly _service = inject(SupplierTransactionService);
  private readonly _matPaginator = viewChild.required(MatPaginator);

  protected error = signal<unknown | null>(null);

  columns = signal<DColumn<SupplierTransaction>[]>([
    {
      name: 'code',
      header: $localize`:@@shared.label.transactionId:Mã giao dịch`,
    },
    {
      name: 'createdTime',
      header: $localize`:@@shared.label.createdTime:Thời gian tạo`,
    },
    {
      name: 'createdBy',
      header: $localize`:@@shared.label.createdBy:Người tạo`,
    },
    {
      name: 'type.name',
      header: $localize`:@@shared.label.type:Phân loại`,
    },
    {
      name: 'fund.name',
      header: $localize`:@@shared.label.fund:Sổ quỹ`,
    },
    {
      name: 'status',
      header: $localize`:@@shared.label.status:Trạng thái`,
    },
    {
      name: 'amount',
      header: $localize`:@@shared.label.amount:Giá trị`,
    },
  ]);

  dataSource = new MatTableDataSource<SupplierTransaction>([]);

  status = signal<LoadingStatus | 'error'>('idle');

  private _fetchSubscription: Subscription | null = null;

  ngAfterViewInit(): void {
    this._service.setParam(ParamKey.Id, this.id());

    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))!
    );
  }

  fetchByPage(event: PageEvent): void {
    this.fetchToTable(
      this._service.fetchByPage(
        event,
        new HttpContext().set(SKIP_LOADING, true)
      )
    );
  }

  fetchBySearchText(query: string): void {
    this.fetchToTable(
      this._service.fetchBySearchText(
        query,
        new HttpContext().set(SKIP_LOADING, true)
      )!
    );
  }

  fetchBySort(event: Sort): void {
    this.fetchToTable(
      this._service.fetchBySort(
        event.active,
        event.direction,
        new HttpContext().set(SKIP_LOADING, true)
      )
    );
  }

  fetchByDateRange(range: [Date, Date] | null): void {
    this._service.patchParams(getNormalizedDateRangeParam(range)!);

    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
    );
  }

  private fetchToTable(
    pageResult$: Observable<PageResult<SupplierTransaction>>
  ): void {
    this.status.set('loading');

    this._fetchSubscription?.unsubscribe();
    this._fetchSubscription = pageResult$.subscribe({
      next: (pageResult) => {
        this.dataSource.data = pageResult.data;
        this._matPaginator().length = pageResult.totalCount;
        this._matPaginator().pageIndex = pageResult.index;
        this._matPaginator().pageSize = pageResult.pageSize;
        this.status.set('loaded');
      },
      error: () => this.status.set('error'),
    });
  }
}
