import { Component, inject, signal } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ReportService } from '../services/report.service';
import { HttpContext } from '@angular/common/http';
import {
  SKIP_LOADING,
  SelectModule,
  DateTimeRangePickerComponent,
} from '@next/d-mat-component';
import { AuthService } from '../services/auth.service';
import { PlatformIcon } from './platform-icon';
import { MatSelectModule } from '@angular/material/select';
import { SelectOptions } from '../utils/select-options';
import { MatIconModule } from '@angular/material/icon';
import { endOfDay, format } from 'date-fns';
import { IOption, LoadingStatus } from '@next.client/shared';
import { timeRangeOptions } from '../utils/common-utils';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatTableDataSource } from '@angular/material/table';
import { interval } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'revenue-report-table',
  imports: [
    MatProgressSpinnerModule,
    DTableModule,
    PlatformIcon,
    MatSelectModule,
    SelectModule,
    MatIconModule,
    MatMenuModule,
    DateTimeRangePickerComponent,
    MatButtonModule,
  ],
  template: `
    <section
      class="flex items-center flex-wrap justify-between w-full gap-x-3 gap-y-2 px-5 mt-3 mb-1"
    >
      <h3
        class="text-lg font-medium mt-1 max-sm:text-sm flex flex-wrap uppercase"
      >
        <span i18n="@@shared.label.revenue" class="me-1">Doanh thu</span>

        <mat-select
          d-select
          filterKey="text"
          validatorKey="value"
          [options]="selectOptions.branch"
          [value]="branchSelectValue()"
          (valueChange)="branchSelectValue.set($event); fetchData()"
          (optionsUpdated)="branchOptions.set($event)"
          i18n-placeholder="@@shared.placeholder.allBranches"
          placeholder="Tất cả chi nhánh"
          class="mat-select-native"
        >
          <mat-option>
            <d-select-search-input
              i18n-placeholder="@@shared.placeholder.search"
              placeholder="Tìm kiếm"
              clearTriggerVisibleOn="option-selected"
              (clear)="branchSelectValue.set(null); fetchData()"
            >
              <mat-icon dSelectClear class="scale-75 !mr-0">clear</mat-icon>
              <!--prettier-ignore-->
              <div
                dSelectNotFound
                class="ps-4 my-2 text-[var(--mat-sys-outline)]"
                i18n="@@shared.message.noEntriesFound"
              >Không tìm thấy dữ liệu</div>
            </d-select-search-input>
          </mat-option>

          @for(option of branchOptions(); track option.value) {
          <mat-option [value]="option">{{ option.text }}</mat-option>
          }
        </mat-select>
      </h3>

      <button
        mat-button
        [matMenuTriggerFor]="menuDate"
        aria-describedby="Date options menu button"
        class="text-[var(--mat-sys-primary)]"
      >
        {{ dateSelectValue().text }}
      </button>

      <mat-menu #menuDate>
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
            triggerClass="bg-transparent focus-within:outline-none"
            i18n-placeholder="@@shared.placeholder.custom"
            placeholder="Tùy chọn"
            restrictToToday="true"
            (valueChange)="setDateSelectValue($event); $event && fetchData()"
          ></d-datetime-range>
        </div>
      </mat-menu>
    </section>

    <section class="relative flex-1 transition-all pb-5 min-h-80">
      @if (status() === 'loading') {
      <div
        class="absolute w-full h-full flex justify-center items-center z-[102] rounded-b-3xl"
      >
        <mat-spinner [diameter]="40"></mat-spinner>
      </div>
      }
      <d-table
        [columns]="columns()"
        class="max-h-[312px]"
        [dataSource]="dataSource"
        stickyDefaultHeaderRow="true"
      >
        <tr *matNoDataRow>
          <td [attr.colspan]="columns().length" class="text-center">
            <p class="my-10 text-[var(--mat-sys-outline-variant)]">
              @if (status() === 'loading') {
              <span i18n="@@shared.message.loading">Đang tải...</span> }
              <!--#prettier-ignore-->
              @else if (status() === 'unauthorized') {
              <span i18n="@@revenue.message.unauthorized">
                Tài khoản này không được cấp quyền truy xuất dữ liệu doanh thu
              </span>
              }
            </p>
          </td>
        </tr>

        <ng-container *dExpandableRowDef="let model">
          @if (model.fees?.length) {
          <d-table
            class="m-2 rounded-xl border border-[var(--mat-sys-surface-container-high)] table-nested"
            [columns]="[
              { name: 'position' },
              { name: 'name', },
              { name: 'amount', justify: 'end' }
            ]"
            [dataSource]="model.fees"
            hideDefaultHeaderRow="true"
          >
            <ng-container
              *dCellDef="'position'; let dataIndex = dataIndex"
              d-cell
              tdClass="italic w-10"
            >
              {{ model.position }}.{{ dataIndex + 1 }}
            </ng-container>

            <ng-container *dCellDef="'name'; let fee">
              <platform-icon
                class="inline-block align-middle"
                [platform]="fee.name"
              ></platform-icon>

              {{ fee.name }}
            </ng-container>
          </d-table>
          }
        </ng-container>

        <ng-container *dHeaderCellDef="'position'" d-header-cell thClass="w-10">
          #
        </ng-container>

        <ng-container *dHeaderCellDef="'value'" d-header-cell>
          <span class="uppercase" i18n="@@shared.label.total">Tổng cộng</span>
        </ng-container>
      </d-table>
    </section>
  `,
  styles: [
    `
      :host {
        @apply flex flex-col justify-start;
        --mat-table-row-item-container-height: 36px;
      }

      .table-nested {
        --d-table-row-odd-row-color: var(--mat-sys-surface);
      }
    `,
  ],
})
export class RevenueReportTable {
  private readonly _service = inject(ReportService);
  protected readonly selectOptions = inject(SelectOptions);
  private readonly _userPermissions = inject(AuthService).permissions;

  status = signal<LoadingStatus | 'unauthorized'>('idle');

  timeRangeOptions = timeRangeOptions;

  columns = signal<
    DColumn<{
      position: number;
      name: string;
      value: number;
    }>[]
  >([
    { name: 'position' },
    {
      name: 'name',
      header: $localize`:@@revenue.label.component:KHOẢN`,
    },
    { name: 'value', justify: 'end' },
  ]);

  dateSelectValue = signal<IOption>(timeRangeOptions()[3]);

  branchSelectValue = signal<IOption | null>(null);

  branchOptions = signal<IOption[]>([]);

  dataSource = new MatTableDataSource<{
    position: number;
    name: string;
    value: number;
  }>([]);

  constructor() {
    this.fetchData();

    this.configureSilentRefresh();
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
      this.fetchData();
    }
  }

  protected fetchData(
    options: { withLoading: boolean } = { withLoading: true }
  ): void {
    if (this._userPermissions()?.includes('GetOverviewReport')) {
      options.withLoading && this.status.set('loading');

      this._service
        .fetchRevenueReport(
          this.dateSelectValue().value,
          this.branchSelectValue()?.value,
          new HttpContext().set(SKIP_LOADING, true)
        )
        .subscribe({
          next: (response) => {
            this.status.set('loaded');
            const res = response;
            this.dataSource.data = [
              {
                position: 1,
                name: $localize`:@@revenue.label.sellingRevenue:Doanh thu bán hàng`,
                value: res.revenue,
              },
              {
                position: 2,
                name: $localize`:@@revenue.label.discount:Chiết khấu, khuyến mãi`,
                value: res.discount,
              },
              {
                position: 3,
                name: $localize`:@@revenue.label.netRevenue:Doanh thu thuần`,
                value: res.revenue - res.discount,
              },
              {
                position: 4,
                name: $localize`:@@revenue.label.cost:Giá vốn bán hàng`,
                value: res.cost,
              },
              {
                position: 5,
                name: $localize`:@@revenue.label.grossRevenue:Lợi nhuận gộp`,
                value: res.revenue - res.discount - res.cost,
              },
              {
                position: 6,
                name: $localize`:@@shared.label.cost:Chi phí`,
                value: res.otherFee,
                fees:
                  res.fees?.map((fee) => ({
                    ...fee,
                    amount: fee.amount.toFixed(0),
                  })) || [],
              },
              {
                position: 7,
                name: $localize`:@@revenue.label.profit:Lợi nhuận từ HĐKD`,
                value: res.revenue - res.discount - res.cost - res.otherFee,
              },
              {
                position: 8,
                name: $localize`:@@revenue.label.estimatedProfit:Lợi nhuận ước tính`,
                value: res.estimatedProfit,
              },
            ].map((i) => ({ ...i, value: Number(i.value.toFixed(0)) }));
          },
        });
    } else this.status.set('unauthorized');
  }

  private configureSilentRefresh() {
    interval(60 * 1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.fetchData({ withLoading: false }));
  }
}
