import { Component, inject, input, signal, viewChild } from '@angular/core';
import { ProductInvoiceService } from '../services/product.service';
import { Observable, Subscription } from 'rxjs';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import {
  Invoice,
  InvoiceStatus,
  InvoiceStatusTrans,
} from '../models/transaction/invoice';
import { HttpContext } from '@angular/common/http';
import { SKIP_LOADING } from '@next/d-mat-component';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import {
  LoadingStatus,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { InvoiceDetail } from './invoice-detail';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'product-invoice-table',
  imports: [
    DTableModule,
    MatButtonModule,
    MatIconModule,
    InvoiceDetail,
    TableSearchBarComponent,
    SpinnerComponent,
    MatPaginatorModule,
  ],
  template: `
    <section class="flex flex-wrap-reverse justify-end gap-2 mb-2">
      <table-search-bar (search)="fetchBySearchText($event)"></table-search-bar>

      <button
        mat-flat-button
        (click)="exportExcel()"
        aria-describedby="Export to Excel button"
        class="max-sm:!hidden"
      >
        <mat-icon>download</mat-icon>
        <span i18n="@@button.exportExcel">Xuất Excel</span>
      </button>
    </section>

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
        <invoice-detail
          *dExpandableRowDef="let invoice"
          class="block px-4"
          [id]="invoice.id"
        ></invoice-detail>

        <!-- #region  Templates -->
        <span
          *dCellDef="'code'; let invoice"
          class="text-[var(--mat-sys-primary)]"
          >{{ invoice.code }}</span
        >

        <span
          *dCellDef="'status'; let invoice"
          [class]="
            invoice.status == InvoiceStatus.Cancelled
              ? 'text-[var(--mat-sys-error)]'
              : invoice.status == InvoiceStatus.Completed
              ? 'text-[var(--mat-extended-color-success-color)]'
              : 'text-[var(--mat-sys-primary)]'
          "
          >{{ InvoiceStatusTrans[invoice.status] }}
        </span>
        <!-- #endregion Column Templates -->
      </d-table>

      <mat-paginator
        class="max-sm:mt-2"
        [pageSizeOptions]="[10, 25, 50, 100]"
        (page)="fetchByPage($event)"
      ></mat-paginator>
    </section>
  `,
})
export class ProductInvoiceTable {
  code = input.required<string>();

  private readonly _service = inject(ProductInvoiceService);
  private readonly _matPaginator = viewChild.required(MatPaginator);

  InvoiceStatus = InvoiceStatus;

  InvoiceStatusTrans = InvoiceStatusTrans;

  columns = signal<DColumn<Invoice>[]>([
    {
      name: 'code',
      header: $localize`:@@invoice.label.code:Mã hóa đơn`,
    },
    {
      name: 'branch.name',
      header: $localize`:@@shared.label.branch:Chi nhánh`,
    },
    {
      name: 'createdTime',
      header: $localize`:@@shared.label.createdTime:Thời gian tạo`,
    },
    {
      name: 'customerName',
      header: $localize`:@@shared.label.customer:Khách hàng`,
    },
    {
      name: 'status',
      header: $localize`:@@shared.label.status:Trạng thái`,
    },
    {
      name: 'quantity',
      header: $localize`:@@shared.label.quantity:Số lượng`,
    },
  ]);

  dataSource = new MatTableDataSource<Invoice>([]);

  status = signal<LoadingStatus | 'error'>('idle');

  private _fetchSubscription: Subscription | null = null;

  ngAfterViewInit(): void {
    this._service.setParam(ParamKey.Code, this.code());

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

  exportExcel(): void {
    this._service.exportExcel();
  }

  private fetchToTable(pageResult$: Observable<PageResult<Invoice>>): void {
    this.status.set('loading');

    this._fetchSubscription?.unsubscribe();
    this._fetchSubscription = pageResult$.subscribe({
      next: (pageResult) => {
        this.dataSource.data = pageResult.data;
        this._matPaginator().length = pageResult.totalCount;
        this._matPaginator().pageIndex = pageResult.index!;
        this._matPaginator().pageSize = pageResult.pageSize!;
        this.status.set('loaded');
      },
      error: () => this.status.set('error'),
    });
  }

  ngOnDestroy(): void {
    this._service.resetParams();
  }
}
