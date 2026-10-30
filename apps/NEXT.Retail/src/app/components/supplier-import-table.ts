import { Component, inject, input, signal, viewChild } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { RouterModule } from '@angular/router';
import { SKIP_LOADING } from '@next/d-mat-component';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { HttpContext } from '@angular/common/http';
import { Sort } from '@angular/material/sort';
import { Observable, Subscription } from 'rxjs';
import { getNormalizedDateRangeParam } from '../utils/common-utils';
import { SupplierImportService } from '../services/supplier.service';
import {
  ProductImport,
  ImportStatus,
  ImportStatusTrans,
} from '../models/transaction/product-import';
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

@Component({
  selector: 'supplier-import-table',
  imports: [
    DTableModule,
    RouterModule,
    MatIconModule,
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
                i18n="@@supplier.message.error"
              >
                Lỗi khi truy xuất dữ liệu nhà cung cấp
              </p>
              }
              <!--#prettier-ignore-->
              @else {
              <p i18n="@@supplier.message.noImportsFound">
                Chưa có lịch sử nhập hàng của nhà cung cấp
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
          [routerLink]="['/transaction', 'product-import', item.code]"
          class="text-[var(--mat-sys-primary)]"
          >{{ item.code }}
        </a>

        <span
          *dCellDef="'status'; let item"
          [class]="
            item.status == ImportStatus.Cancelled
              ? 'text-[var(--mat-sys-error)]'
              : item.status == ImportStatus.Completed
              ? 'text-[var(--mat-extended-color-success-color)]'
              : 'text-[var(--mat-sys-primary)]'
          "
          >{{ ImportStatusTrans[item.status] }}
        </span>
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
export class SupplierImportTable {
  id = input.required<number>();

  ImportStatus = ImportStatus;

  ImportStatusTrans = ImportStatusTrans;

  private readonly _service = inject(SupplierImportService);
  private readonly _matPaginator = viewChild.required(MatPaginator);

  columns = signal<DColumn<ProductImport>[]>([
    {
      name: 'code',
      header: $localize`:@@productImport.label.code:Mã phiếu nhập`,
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
      name: 'amount',
      header: $localize`:@@shared.label.total:Tổng cộng`,
    },
    {
      name: 'status',
      header: $localize`:@@shared.label.status:Trạng thái`,
    },
  ]);

  dataSource = new MatTableDataSource<ProductImport>([]);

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
    pageResult$: Observable<PageResult<ProductImport>>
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
