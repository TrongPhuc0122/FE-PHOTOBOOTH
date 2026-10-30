import { Component, inject, signal, viewChild } from '@angular/core';
import { Transaction } from '../models/transaction/transaction';
import { TransactionService } from '../services/transaction.service';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import { Observable, Subscription } from 'rxjs';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';
import { HttpContext } from '@angular/common/http';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { PaymentDetail } from './payment-detail';
import { ReceiptDetail } from './receipt-detail';
import { getNormalizedDateRangeParam } from '../utils/common-utils';
import {
  LoadingStatus,
  TableDateRangePickerHeaderComponent,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';
import { FinanceFund } from '../models/transaction/finance-fund';

@Component({
  selector: 'fund-transaction-table',
  imports: [
    DTableModule,
    MatProgressSpinnerModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    RouterModule,
    NumericPipe,
    PaymentDetail,
    ReceiptDetail,
    TableDateRangePickerHeaderComponent,
    TableSearchBarComponent,
    MatPaginatorModule,
    SpinnerComponent,
  ],
  template: `
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      <span i18n="@@fund.label.transaction">Lịch sử giao dịch</span>
    </h2>

    <mat-dialog-content>
      <div class="flex flex-wrap-reverse justify-end gap-2 pt-1 mb-2">
        <table-search-bar
          (search)="fetchBySearchText($event)"
        ></table-search-bar>

        <button
          mat-flat-button
          (click)="exportExcel()"
          aria-describedby="Export to Excel button"
        >
          <mat-icon>download</mat-icon>
          <span class="max-sm:hidden" i18n="@@button.exportExcel"
            >Xuất Excel</span
          >
        </button>
      </div>

      <section
        class="relative border-b border-[var(--mat-sys-surface-container-high)]"
      >
        <spinner [hidden]="status() === 'loaded'"></spinner>

        <d-table
          [columns]="columns()"
          [dataSource]="dataSource"
          trackBy="voucherId"
          class="max-h-[45vh]"
          stickyDefaultHeaderRow="true"
        >
          <tr *matNoDataRow>
            <td [attr.colspan]="columns().length" class="text-center">
              <p class="my-10 text-[var(--mat-sys-outline-variant)]">
                @if (status() === 'loading') {
                <span i18n="@@shared.message.loading">Đang tải...</span> }
                <!--#prettier-ignore-->
                @else {
                <span i18n="@@fund.message.noTransactionsFound">
                  Chưa có giao dịch từ sổ quỹ
                </span>
                }
              </p>
            </td>
          </tr>

          <ng-container *dExpandableRowDef="let transaction">
            @if (transaction.status) {
            <receipt-detail
              class="block py-4"
              [id]="transaction.voucherId"
              readonly="true"
            ></receipt-detail>
            } @else {
            <payment-detail
              class="block py-4"
              [id]="transaction.voucherId"
              readonly="true"
            ></payment-detail>
            }
          </ng-container>

          <table-date-range-picker-header
            *dHeaderCellDef="'createdTime'"
            i18n-label="@@shared.label.createdTime"
            label="Thời gian tạo"
            [value]="createdTimeValue()"
            (valueChange)="
              createdTimeValue.set($event);
              fetchWithParamUpdate(ParamKey.DateRange, $event)
            "
          ></table-date-range-picker-header>

          <a
            *dCellDef="'voucherCode'; let transaction"
            class="text-[var(--mat-sys-primary)]"
            [routerLink]="[
              '/transaction',
              'finance',
              transaction.status ? 'receipt' : 'payment',
              transaction.voucherCode
            ]"
            target="_blank"
          >
            {{ transaction.voucherCode }}
          </a>

          <span
            *dCellDef="'amount'; let transaction"
            [class]="
              transaction.status
                ? 'text-[var(--mat-extended-color-success-color)]'
                : 'text-[var(--mat-sys-error)]'
            "
            >{{ transaction.amount | numeric }}
          </span>
        </d-table>
      </section>

      <mat-paginator
        class="max-sm:mt-2"
        [pageSizeOptions]="[10, 25, 50, 100]"
        (page)="fetchByPage($event)"
      ></mat-paginator>
    </mat-dialog-content>
  `,
})
export class FundTransactionTable {
  private _service = inject(TransactionService);
  private _matPaginator = viewChild.required(MatPaginator);

  ParamKey = ParamKey;

  columns = signal<DColumn<Transaction>[]>([
    {
      name: 'voucherCode',
      header: $localize`:@@shared.label.voucherCode:Mã phiếu`,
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
      name: 'status',
      header: $localize`:@@shared.label.voucherType:Loại phiếu`,
      dataAccessor: (data) =>
        data.status
          ? $localize`:@@shared.label.receipt:Phiếu thu`
          : $localize`:@@shared.label.payment:Phiếu chi`,
    },
    {
      name: 'transactionPerson',
      header: $localize`:@@shared.label.transactionPerson:Đối tượng nộp/nhận`,
    },
    {
      name: 'amount',
      header: $localize`:@@shared.label.amount:Giá trị`,
    },
  ]);

  createdTimeValue = signal<[Date, Date] | null>(null);

  dataSource = new MatTableDataSource<Transaction>([]);

  status = signal<LoadingStatus>('idle');

  private _fetchSubscription: Subscription | null = null;

  readonly financeFund: FinanceFund;

  constructor() {
    const financeFund = inject(MAT_DIALOG_DATA) as FinanceFund;

    this.financeFund = financeFund;

    this._service.setParam(ParamKey.FinanceFund, financeFund.id);
  }

  ngAfterViewInit() {
    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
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

  fetchWithParamUpdate(key: ParamKey, rawValue: unknown): void {
    const param = getNormalizedDateRangeParam(rawValue);

    if (param === null)
      this._service.clearParams([ParamKey.FromDate, ParamKey.ToDate]);
    else this._service.patchParams(param);

    this._service.setParam(ParamKey.PageIndex, 0);

    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
    );
  }

  exportExcel(): void {
    this._service.exportExcel(this.financeFund);
  }

  private fetchToTable(pageResult$: Observable<PageResult<Transaction>>): void {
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
      error: () => this.status.set('loaded'),
    });
  }
}
