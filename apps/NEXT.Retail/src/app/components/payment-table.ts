import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { PaymentService } from '../services/payment.service';
import { ActivatedRoute } from '@angular/router';
import {
  Payment,
  PaymentStatus,
  PaymentStatusTrans,
} from '../models/transaction/payment';
import { filter, map, Observable, Subscription, take, tap } from 'rxjs';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { HttpContext } from '@angular/common/http';
import {
  getFiltersFromParams,
  getNormalizedDateRangeParam,
  getNormalizedParamValue,
} from '../utils/common-utils';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { PaymentDetail } from './payment-detail';
import { NumericPipe, SKIP_LOADING } from '@next/d-mat-component';
import { TableFilter } from './table-filter';
import { SelectOptions } from '../utils/select-options';
import {
  AuthorizeDirective,
  IOption,
  LoadingStatus,
  TableDateRangePickerHeaderComponent,
  TableSelectHeaderComponent,
  TableSelectSearchHeaderComponent,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';
import { DialogForm } from '../utils/dialog-form';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'payment-table',
  imports: [
    NumericPipe,
    MatButtonModule,
    MatIconModule,
    PaymentDetail,
    TableFilter,
    AuthorizeDirective,
    DTableModule,
    TableSelectHeaderComponent,
    TableSelectSearchHeaderComponent,
    TableDateRangePickerHeaderComponent,
    TableSearchBarComponent,
    SpinnerComponent,
    MatPaginatorModule,
  ],
  template: `
    <section class="flex flex-col gap-2 my-2 sm:px-2">
      <div class="flex flex-wrap-reverse justify-end gap-2">
        <table-search-bar
          (search)="fetchBySearchText($event)"
        ></table-search-bar>

        <div class="flex gap-x-2 justify-end">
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

          <button
            mat-flat-button
            aria-describedby="Add payment button"
            (click)="openForm()"
            authBy="GetPayment"
          >
            <mat-icon>add</mat-icon>
            <span class="hidden sm:inline-block" i18n="@@payment.button.add"
              >Lập phiếu chi</span
            >
          </button>
        </div>
      </div>

      <table-filter
        [filters]="paramsAsFilters()"
        removable="true"
        (remove)="fetchWithFilterRemoval($event)"
      ></table-filter>
    </section>

    <section
      class="relative flex-1 bg-[var(--mat-sys-surface)] border-t border-b border-[var(--mat-sys-surface-container-high)]"
    >
      <spinner [hidden]="status() === 'loaded'"></spinner>

      <d-table [columns]="columns()" [dataSource]="dataSource" trackBy="id">
        <tr *matNoDataRow>
          <td [attr.colspan]="columns().length" class="text-center">
            <p class="my-10 text-[var(--mat-sys-outline-variant)]">
              @if (status() === 'loading') {
              <span i18n="@@shared.message.loading">Đang tải...</span> }
              <!--#prettier-ignore-->
              @else {
              <span i18n="@@payment.message.noEntriesFound">
                Không tìm thấy dữ liệu phiếu chi
              </span>
              }
            </p>
          </td>
        </tr>

        <payment-detail
          *dExpandableRowDef="let payment"
          class="block p-4 max-sm:px-0"
          [id]="payment.id"
          (cancelled)="fetchData()"
        ></payment-detail>

        <!--#region Header Templates-->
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

        @for (header of tableSelectSearchHeadersMetadata(); track
        header.columnDef) {
        <table-select-search-header
          *dHeaderCellDef="header.columnDef"
          [label]="header.label"
          [selectContext]="header.selectContext"
          (selectionChange)="fetchWithParamUpdate(header.key, $event)"
        ></table-select-search-header>
        }

        <table-select-header
          *dHeaderCellDef="'status'"
          i18n-label="@@shared.label.status"
          label="Trạng thái"
          [selectContext]="{
            optionResource: selectOptions.paymentStatus,
            value: statusSelectValue,
            multiple: false
          }"
          (selectionChange)="fetchWithParamUpdate(ParamKey.Status, $event)"
        ></table-select-header>
        <!--#endregion-->

        <!--#region Alt Header Templates-->
        <ng-container dAltHeaderRow="totalValue">
          <span
            *dAltHeaderCellDef="'amount'"
            class="font-bold text-[var(--mat-sys-primary)]"
          >
            {{ totalValue().amount | numeric }}
          </span></ng-container
        >
        <!--#endregion-->

        <!--#region Cell Templates-->
        <ng-container
          *dCellDef="'code'; let payment"
          d-cell
          tdClass="text-[var(--mat-sys-primary)]"
          >{{ payment.code }}
        </ng-container>

        <span
          *dCellDef="'status'; let payment"
          [class]="
            payment.status == PaymentStatus.Completed
              ? 'text-[var(--mat-sys-primary)]'
              : 'text-[var(--mat-sys-error)]'
          "
          >{{ PaymentStatusTrans[payment.status] }}
        </span>
        <!--#endregion-->
      </d-table>
    </section>

    <mat-paginator
      class="max-sm:mt-2"
      [pageSizeOptions]="[10, 25, 50, 100]"
      (page)="fetchByPage($event)"
    ></mat-paginator>
  `,
  styles: [
    `
      :host {
        @apply h-full flex flex-col;
      }
    `,
  ],
})
export class PaymentTable {
  private _service = inject(PaymentService);
  private _route = inject(ActivatedRoute);
  readonly selectOptions = inject(SelectOptions);
  private _matPaginator = viewChild.required(MatPaginator);
  private _matDialog = inject(MatDialog);

  ParamKey = ParamKey;

  PaymentStatus = PaymentStatus;

  PaymentStatusTrans = PaymentStatusTrans;

  //#region Filters
  createdTimeValue = signal<[Date, Date] | null>(null);

  statusSelectValue = signal<IOption | null>(null);

  typeSelectValue = signal<IOption | null>(null);

  fundSelectValue = signal<IOption | null>(null);

  tableSelectSearchHeadersMetadata = signal([
    {
      columnDef: 'type.name',
      label: $localize`:@@shared.label.type:Phân loại`,
      selectContext: {
        optionResource: this.selectOptions.paymentType,
        value: this.typeSelectValue,
        multiple: false,
      },
      key: ParamKey.Type,
    },
    {
      columnDef: 'fromFund.name',
      label: $localize`:@@payment.label.fromFund:Sổ quỹ chi`,
      selectContext: {
        optionResource: this.selectOptions.financeFund,
        value: this.fundSelectValue,
        multiple: false,
      },
      key: ParamKey.FinanceFund,
    },
  ]);

  private readonly _resetUIValueMap: Partial<Record<ParamKey, () => void>> = {
    [ParamKey.FinanceFund]: () => this.fundSelectValue.set(null),
    [ParamKey.Type]: () => this.typeSelectValue.set(null),
    [ParamKey.Status]: () => this.statusSelectValue.set(null),
    [ParamKey.DateRange]: () => {
      this.createdTimeValue.set(null);
      this._service.clearParams([ParamKey.FromDate, ParamKey.ToDate]);
    },
  };
  //#endregion

  columns = signal<DColumn<Payment>[]>([
    {
      name: 'code',
      header: $localize`:@@shared.label.voucherCode:Mã phiếu`,
    },
    {
      name: 'createdTime',
      header: $localize`:@@shared.label.createdTime:Thời gian tạo`,
    },
    {
      name: 'updatedTime',
      header: $localize`:@@shared.label.updatedTime:Cập nhật lúc`,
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
      name: 'fromFund.name',
      header: $localize`:@@payment.label.fromFund:Sổ quỹ chi`,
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

  paramsAsFilters = computed(() =>
    getFiltersFromParams(this._service.customParamsWithRef())
  );

  status = signal<LoadingStatus>('idle');

  totalValue = signal<{ amount: number }>({ amount: 0 });

  dataSource = new MatTableDataSource<Payment>([]);

  private _fetchSubscription: Subscription | null = null;

  ngOnInit(): void {
    this.fetchTotalValue();
  }

  ngAfterViewInit(): void {
    this.fetchToTable(
      this._route.data.pipe(
        tap(({ data }) => this.totalValue.set(data.totalValue)),
        map(({ data }) => data.pageResult)
      )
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
      )
    );
    this.fetchTotalValue();
  }

  fetchWithParamUpdate(key: ParamKey, rawValue: unknown): void {
    if (key === ParamKey.DateRange) {
      const param = getNormalizedDateRangeParam(rawValue);

      if (param === null)
        this._service.clearParams([ParamKey.FromDate, ParamKey.ToDate]);
      else this._service.patchParams(param);
    } else {
      const value = getNormalizedParamValue(key, rawValue);

      if (value == null) this._service.clearParams(key);
      else this._service.setParam(key, value, rawValue);
    }

    this._service.setParam(ParamKey.PageIndex, 0);

    this.fetchData();
  }

  fetchWithFilterRemoval(filter: {
    key: ParamKey;
    value: string;
    ref: unknown;
  }): void {
    const key = filter.key;

    this._resetUIValueMap[key]?.();
    this._service.clearParams(key);

    this.fetchData();
  }

  fetchData(): void {
    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
    );
    this.fetchTotalValue();
  }

  openForm(): void {
    DialogForm.openPaymentForm
      .bind(this._matDialog)()
      .afterClosed()
      .pipe(take(1), filter(Boolean))
      .subscribe(() => this.fetchData());
  }

  exportExcel(): void {
    this._service.exportExcel();
  }

  resetParams(): void {
    this._service.resetParams();
  }

  private fetchToTable(pageResult$: Observable<PageResult<Payment>>): void {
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

  private fetchTotalValue(): void {
    this._service
      .fetchTotalValue(new HttpContext().set(SKIP_LOADING, true))
      .subscribe((response) => this.totalValue.set(response));
  }
}
