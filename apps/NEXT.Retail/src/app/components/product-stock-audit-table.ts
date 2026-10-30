import { Component, inject, input, signal, viewChild } from '@angular/core';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { ProductStockAuditService } from '../services/product.service';
import { StockAudit } from '../models/product/stock-audit';
import { format } from 'date-fns';
import { HttpContext } from '@angular/common/http';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { Observable, Subscription } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import {
  ENABLE_ALERT,
  LoadingStatus,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import {
  DColumn,
  DNotification,
  DNotificationType,
  DTableModule,
} from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'product-stock-audit-table',
  imports: [
    DTableModule,
    NumericPipe,
    MatButtonModule,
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
        <ng-container *dCellDef="'quantity'; let item">
          {{ item.quantityAfter - item.quantityBefore | numeric }}
        </ng-container>

        <div *dCellDef="'action'; let item" class="flex justify-end">
          <button
            mat-button
            class="error"
            aria-describedby="'Cancel stock audit record buttn'"
            (click)="cancelAudit(item)"
          >
            <span i18n="@@button.cancel">Hủy bỏ</span>
          </button>
        </div>
      </d-table>

      <mat-paginator
        class="max-sm:mt-2"
        [pageSizeOptions]="[10, 25, 50, 100]"
        (page)="fetchByPage($event)"
      ></mat-paginator>
    </section>
  `,
})
export class ProductStockAuditTable {
  id = input.required<number>();

  private readonly _service = inject(ProductStockAuditService);
  private readonly _notification = inject(DNotification);
  private readonly _matPaginator = viewChild.required(MatPaginator);

  columns = signal<DColumn<StockAudit>[]>([
    {
      name: 'createdBy',
      header: $localize`:@@shared.label.createdBy:Người tạo`,
    },
    {
      name: 'createdTime',
      header: $localize`:@@shared.label.createdTime:Thời gian tạo`,
    },
    {
      name: 'quantityBefore',
      header: $localize`:@@audit.label.quantityBefore:Tồn kho trước`,
    },
    {
      name: 'quantityAfter',
      header: $localize`:@@audit.label.quantityAfter:Tồn kho sau`,
    },
    {
      name: 'quantity',
      header: $localize`:@@audit.label.diff:Chênh lệch`,
    },
    { name: 'action', header: '' },
  ]);

  dataSource = new MatTableDataSource<StockAudit>([]);

  status = signal<LoadingStatus>('idle');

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

  cancelAudit(audit: StockAudit): void {
    this._notification.notify({
      type: DNotificationType.Warn,
      message: $localize`:@@audit.message.cancel:Bạn đang yêu cầu hủy phiếu kiểm kho ngày ${format(
        audit.createdTime,
        'dd/MM/yyyy HH:mm:ss'
      )}. Yêu cầu này sẽ không thể hoàn tác, hãy xác nhận!`,
      action: {
        callback: () => {
          this._service
            .cancel(audit.id, new HttpContext().set(ENABLE_ALERT, true))
            .subscribe(() => this.fetchToTable(this._service.fetch()));
        },
      },
    });
  }

  private fetchToTable(pageResult$: Observable<PageResult<StockAudit>>): void {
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

  ngOnDestroy(): void {
    this._service.resetParams();
  }
}
