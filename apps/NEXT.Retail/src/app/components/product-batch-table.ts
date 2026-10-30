import { Component, inject, input, signal, viewChild } from '@angular/core';
import { ProductBatchService } from '../services/product.service';
import { Batch } from '../models/transaction/product-import';
import { Observable, Subscription } from 'rxjs';
import { format } from 'date-fns';
import { HttpContext } from '@angular/common/http';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import { RouterModule } from '@angular/router';
import { SKIP_LOADING } from '@next/d-mat-component';
import {
  LoadingStatus,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'product-batch-table',
  imports: [
    DTableModule,
    RouterModule,
    TableSearchBarComponent,
    MatPaginatorModule,
    SpinnerComponent,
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
        trackBy="code"
        class="max-h-96 border-b border-[var(--mat-sys-surface-container-high)]"
        stickyDefaultHeaderRow="true"
      >
        <!-- #region Cell Templates -->
        <a
          *dCellDef="'importCode'; let batch"
          class="text-[var(--mat-sys-primary)]"
          [routerLink]="
            batch.importCode === 'Nhập đầu kỳ'
              ? null
              : ['/transaction', 'product-import', batch.importCode]
          "
          target="_blank"
        >
          {{ batch.importCode }}
        </a>

        <span
          *dCellDef="'code'; let batch"
          class="text-[var(--mat-sys-primary)]"
          >{{ batch.code }}
        </span>

        <span
          *dCellDef="'productCode'; let batch"
          class="text-[var(--mat-sys-primary)]"
          >{{ batch.product?.code }}
        </span>
        <!-- #endregion -->
      </d-table>

      <mat-paginator
        class="max-sm:mt-2"
        [pageSizeOptions]="[10, 25, 50, 100]"
        (page)="fetchByPage($event)"
      ></mat-paginator>
    </section>
  `,
})
export class ProductBatchTable {
  id = input.required<number>();

  private readonly _service = inject(ProductBatchService);
  private readonly _matPaginator = viewChild.required(MatPaginator);

  columns = signal<DColumn<Batch>[]>([
    {
      name: 'importCode',
      header: $localize`:@@productImport.label.code:Mã phiếu nhập`,
    },
    {
      name: 'code',
      header: $localize`:@@productImport.label.batchCode:Mã lô hàng`,
    },
    {
      name: 'productCode',
      header: $localize`:@@product.label.code:Mã hàng`,
    },
    {
      name: 'product.name',
      header: $localize`:@@product.label.name:Tên hàng`,
    },
    {
      name: 'createdTime',
      header: $localize`:@@shared.label.createdTime:Thời gian tạo`,
    },
    {
      name: 'quantity',
      header: $localize`:@@shared.label.quantity:Số lượng`,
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
      name: 'cost',
      header: $localize`:@@product.label.cost:Giá vốn`,
    },
    {
      name: 'total',
      header: $localize`:@@shared.label.totalProductValue:Tổng tiền hàng`,
    },
    {
      name: 'expiryDate',
      header: $localize`:@@shared.label.expiry:Hạn sử dụng`,
      dataAccessor: (data: Batch) =>
        data.expiryDate ? format(data.expiryDate, 'dd/MM/yyyy') : '',
    },
  ]);

  status = signal<LoadingStatus>('idle');

  dataSource = new MatTableDataSource<Batch>([]);

  private _fetchSubscription: Subscription | null = null;

  ngAfterViewInit(): void {
    this._service.setParam(ParamKey.Product, this.id());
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

  private fetchToTable(pageResult$: Observable<PageResult<Batch>>): void {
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
      error: () => this.status.set('loaded'),
    });
  }

  ngOnDestroy(): void {
    this._service.resetParams();
  }
}
