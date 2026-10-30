import { Component, inject, input, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { SKIP_LOADING } from '@next/d-mat-component';
import {
  Invoice,
  InvoiceStatus,
  InvoiceStatusTrans,
} from '../models/transaction/invoice';
import { CustomerInvoiceService } from '../services/customer.service';
import {
  MatPaginator,
  MatPaginatorModule,
  PageEvent,
} from '@angular/material/paginator';
import { HttpContext } from '@angular/common/http';
import { Sort } from '@angular/material/sort';
import { Observable, Subscription } from 'rxjs';
import { getNormalizedDateRangeParam } from '../utils/common-utils';
import {
  LoadingStatus,
  PageResult,
  SpinnerComponent,
  TableDateRangePickerHeaderComponent,
  TableSearchBarComponent,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'customer-invoice-table',
  imports: [
    DTableModule,
    RouterModule,
    MatIconModule,
    TableDateRangePickerHeaderComponent,
    MatPaginatorModule,
    SpinnerComponent,
    TableSearchBarComponent,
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
        trackBy="id"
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
                i18n="@@customer.message.error"
              >
                Lỗi khi truy xuất dữ liệu khách hàng
              </p>
              }
              <!--#prettier-ignore-->
              @else {
              <p i18n="@@customer.message.noInvoicesFound">
                Chưa có lịch sử mua hàng từ khách hàng
              </p>
              }
            </div>
          </td>
        </tr>

        <!--#region Header templates-->
        <table-date-range-picker-header
          *dHeaderCellDef="'createdTime'"
          i18n-label="@@shared.label.createdTime"
          label="Thời gian tạo"
          (valueChange)="fetchByDateRange($event)"
        ></table-date-range-picker-header>
        <!--#endregion-->

        <!--#region Cell Templates-->
        <a
          *dCellDef="'code'; let item"
          [routerLink]="['/transaction', 'invoice', item.code]"
          class="text-[var(--mat-sys-primary)]"
          >{{ item.code }}</a
        >

        <span
          *dCellDef="'status'; let item"
          [class]="
            item.status == InvoiceStatus.Cancelled
              ? 'text-[var(--mat-sys-error)]'
              : item.status == InvoiceStatus.Completed
              ? 'text-[var(--mat-extended-color-success-color)]'
              : 'text-[var(--mat-sys-primary)]'
          "
          >{{ InvoiceStatusTrans[item.status] }}</span
        >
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
export class CustomerInvoiceTable {
  code = input.required<string>();

  private readonly _service = inject(CustomerInvoiceService);
  private readonly _matPaginator = viewChild.required(MatPaginator);

  InvoiceStatus = InvoiceStatus;

  InvoiceStatusTrans = InvoiceStatusTrans;

  columns = signal<DColumn<Invoice>[]>([
    {
      name: 'code',
      header: $localize`:@@invoice.label.code:Mã hóa đơn`,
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
      name: 'branch.name',
      header: $localize`:@@shared.label.branch:Chi nhánh`,
    },
    {
      name: 'amount',
      header: $localize`:@@invoice.label.amount:Tổng cộng`,
    },
    {
      name: 'status',
      header: $localize`:@@shared.label.status:Trạng thái`,
    },
  ]);

  dataSource = new MatTableDataSource<Invoice>([]);

  status = signal<LoadingStatus | 'error'>('idle');

  private _fetchSubscription: Subscription | null = null;

  ngAfterViewInit(): void {
    this._service.setParam(ParamKey.Code, this.code());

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

  fetchByDateRange(range: [Date, Date] | null): void {
    this._service.patchParams(getNormalizedDateRangeParam(range)!);

    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
    );
  }

  private fetchToTable(pageResult$: Observable<PageResult<Invoice>>): void {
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
