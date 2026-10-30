import { Component, inject, signal, viewChild } from '@angular/core';
import {
  MAT_DIALOG_DATA,
  MatDialogModule,
} from '@angular/material/dialog';
import {
  DateTimeRangePickerComponent,
  NumericPipe,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { StatementService } from '../services/statement.service';
import { Observable, Subscription } from 'rxjs';
import { Statement } from '../models/transaction/statement';
import {
  getNormalizedDateRangeParam,
  timeRangeOptions,
} from '../utils/common-utils';
import {
  MatPaginator,
  PageEvent,
  MatPaginatorModule,
} from '@angular/material/paginator';
import { Sort } from '@angular/material/sort';
import { endOfDay, format } from 'date-fns';
import { Channel } from '../models/online-sales/channel';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { RouterModule } from '@angular/router';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { HttpContext } from '@angular/common/http';
import {
  IOption,
  LoadingStatus,
  TableSearchBarComponent,
  SpinnerComponent,
  PageResult,
} from '@next.client/shared';
import { ParamKey } from '../models/shared/param-key';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';

@Component({
  selector: 'statement-table',
  imports: [
    DTableModule,
    MatDialogModule,
    NumericPipe,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    DateTimeRangePickerComponent,
    RouterModule,
    MatProgressSpinnerModule,
    TableSearchBarComponent,
    MatPaginatorModule,
    SpinnerComponent,
  ],
  template: `
    <h2
      mat-dialog-title
      class="!text-xl !font-medium !text-[var(--mat-sys-primary)]"
    >
      <span i18n="@@statement.title">Lịch sử quyết toán</span>
    </h2>

    <mat-dialog-content>
      <section class="flex flex-wrap-reverse justify-end gap-2 py-1">
        <table-search-bar
          (search)="fetchBySearchText($event)"
        ></table-search-bar>

        <div class="flex gap-x-2">
          <button
            mat-flat-button
            [matMenuTriggerFor]="timeOptionPicker"
            aria-describedby="Date options menu button"
          >
            {{ dateSelectValue().text }}
          </button>

          <mat-menu #timeOptionPicker>
            @for (option of timeRangeOptions(); track option.value) {
            <button
              mat-menu-item
              aria-describedby="Date option button"
              (click)="dateSelectValue.set(option); fetchData()"
            >
              {{ option.text }}
            </button>
            }

            <div
              mat-menu-item
              (click)="$event.stopPropagation(); dtpicker.openPanel()"
            >
              <d-datetime-range
                #dtpicker
                [triggerClass]="'bg-transparent focus-within:outline-none '"
                [type]="'calendar'"
                i18n-placeholder="@@shared.label.custom"
                placeholder="Tùy chọn"
                restrictToToday="true"
                (valueChange)="
                  setDateSelectValue($event); $event && fetchData()
                "
              ></d-datetime-range>
            </div>
          </mat-menu>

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
      </section>

      <section
        class="relative border-t border-b border-[var(--mat-sys-surface-container-high)]"
      >
        <spinner [hidden]="status() === 'loaded'"></spinner>

        <d-table
          [columns]="columns()"
          [dataSource]="dataSource"
          class="max-h-[40vh] sm:max-h-[45vh]"
          trackBy="statementId"
          stickyDefaultHeaderRow="true"
        >
          <tr *matNoDataRow>
            <td [attr.colspan]="columns().length" class="text-center">
              <p class="my-10 text-[var(--mat-sys-outline-variant)]">
                @if (status() === 'loading') {
                <span i18n="@@shared.message.loading">Đang tải...</span> }
                <!--#prettier-ignore-->
                @else {
                <span i18n="@@shared.message.noEntriesFound"
                  >Không tìm thấy dữ liệu</span
                >
                }
              </p>
            </td>
          </tr>

          <!--#region Cell Templates-->
          <span
            *dCellDef="'amount'; let statement"
            [class.text-emerald-500]="statement.amount > 0"
          >
            {{ statement.amount | numeric }}
          </span>

          <ng-container *dCellDef="'invoiceCode'; let statement">
            @if (statement.invoiceCode) {
            <a
              class="text-[var(--mat-sys-primary)]"
              [routerLink]="['/transaction', 'invoice', statement.invoiceCode]"
              target="_blank"
            >
              {{ statement.invoiceCode }}
            </a>
            } @else { -- }
          </ng-container>
          <!--#endregion -->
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
export class StatementTable {
  private _service = inject(StatementService);
  private _matPaginator = viewChild.required(MatPaginator);

  timeRangeOptions = timeRangeOptions;

  dateSelectValue = signal<IOption<[Date, Date] | null>>(
    this.timeRangeOptions()[3]
  );

  columns = signal<DColumn<Statement>[]>([
    {
      name: 'createdTime',
      header: $localize`:@@shared.label.createdTime:Thời gian tạo`,
    },
    {
      name: 'type',
      header: $localize`:@@statement.label.type:Loại quyết toán`,
      dataAccessor: (data: Statement) =>
        data.type === 'WITHDRAWAL'
          ? $localize`:@@statement.label.type.withdrawal:Rút tiền`
          : $localize`:@@statement.label.type.invoice:Quyết toán đơn hàng`,
    },
    {
      name: 'amount',
      header: $localize`:@@shared.label.amount:Giá trị`,
    },
    {
      name: 'statementId',
      header: $localize`:@@shared.label.transactionId:Mã giao dịch`,
    },
    {
      name: 'invoiceCode',
      header: $localize`:@@statement.label.invoiceCode:Mã đơn hàng`,
    },
  ]);

  dataSource = new MatTableDataSource<Statement>([]);

  status = signal<LoadingStatus>('idle');

  private _fetchSubscription: Subscription | null = null;

  readonly channel: Channel;

  constructor() {
    const channel = inject(MAT_DIALOG_DATA) as Channel;

    this.channel = channel;

    this._service.setParam(ParamKey.Channel, channel.id);
  }

  ngAfterViewInit() {
    this.fetchData();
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

  setDateSelectValue(value: [Date, Date] | null): void {
    if (value) {
      this.dateSelectValue.set({
        text: `${format(value[0], 'dd/MM/yyyy')} - ${format(
          value[1],
          'dd/MM/yyyy'
        )}`,
        value: [value[0], endOfDay(value[1])],
      });
    }
  }

  fetchData(): void {
    const param = getNormalizedDateRangeParam(this.dateSelectValue().value);

    if (param === null)
      this._service.clearParams([ParamKey.FromDate, ParamKey.ToDate]);
    else this._service.patchParams(param);

    this.fetchToTable(
      this._service.fetch(new HttpContext().set(SKIP_LOADING, true))
    );
  }

  exportExcel(): void {
    this._service.exportExcel();
  }

  private fetchToTable(pageResult$: Observable<PageResult<Statement>>): void {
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
