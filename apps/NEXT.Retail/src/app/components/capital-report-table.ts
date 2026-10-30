import { Component, inject, signal } from '@angular/core';
import { ReportService } from '../services/report.service';
import { AuthService } from '../services/auth.service';
import { MatTableDataSource } from '@angular/material/table';
import { IOption, LoadingStatus, SpinnerComponent } from '@next.client/shared';
import { interval } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpContext } from '@angular/common/http';
import { NumericPipe, SelectModule, SKIP_LOADING } from '@next/d-mat-component';
import { DColumn, DTableModule } from '@next.client/d-mat-kit';
import { MatSelectModule } from '@angular/material/select';
import { SelectOptions } from '../utils/select-options';
import { MatIcon } from '@angular/material/icon';

@Component({
  selector: 'capital-report-table',
  imports: [
    DTableModule,
    NumericPipe,
    SpinnerComponent,
    MatSelectModule,
    SelectModule,
    MatIcon,
  ],
  template: ` <section
      class="flex items-center flex-wrap gap-x-3 gap-y-2 px-4 mt-3 mb-1"
    >
      <h3 class="text-sm sm:text-lg font-medium mt-1 flex flex-wrap">
        <span class="me-1" i18n="@@shared.label.captial">TỔNG VỐN</span>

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
    </section>

    <section class="relative flex-1 bg-[var(--mat-sys-surface)]">
      <spinner
        [hidden]="status() !== 'loading'"
        class="!bg-transparent"
      ></spinner>

      <d-table
        class="sm:max-h-[384px] h-full"
        [columns]="columns()"
        [dataSource]="dataSource"
        stickyDefaultHeaderRow="true"
      >
        <tr *matNoDataRow>
          <td [attr.colspan]="3" class="text-center">
            <p class="my-10 text-[var(--mat-sys-outline-variant)]">
              @switch (status()) {
              <!--#prettier-ignore-->
              @case ('loading') {
              <span i18n="@@shared.message.loading">Đang tải...</span> }
              <!--#prettier-ignore-->
              @case ('unauthorized') {
              <span i18n="@@capital.message.unauthorized"
                >Tài khoản này không được cấp quyền truy xuất dữ liệu tổng
                vốn</span
              >
              }
              <!--#prettier-ignore-->
              @case ('error') {
              <span
                class="text-[var(--mat-sys-error)]"
                i18n="@@capital.message.error"
                >Lỗi khi truy xuất dữ liệu tổng vốn</span
              >
              } }
            </p>
          </td>
        </tr>

        <ng-container *dHeaderCellDef="'position'" d-header-cell thClass="w-10">
          #
        </ng-container>

        <ng-container dAltHeaderRow="totalValue">
          <span
            *dAltHeaderCellDef="'name'"
            i18n="@@shared.label.total"
            class="uppercase"
            >Tổng cộng</span
          >

          <ng-container *dAltHeaderCellDef="'value'">
            {{ totalValue() | numeric }}
          </ng-container>
        </ng-container>
      </d-table>
    </section>`,
  styles: [
    `
      :host {
        @apply flex flex-col;

        --mat-table-row-item-container-height: 40px;
        --mat-table-header-container-height: 40px;
      }

      .table-nested {
        --d-table-row-odd-row-color: var(--mat-sys-surface);
      }
    `,
  ],
})
export class CapitalReportTable {
  private _service = inject(ReportService);
  private _userPermissions = inject(AuthService).permissions;
  readonly selectOptions = inject(SelectOptions);

  totalValue = signal(0);

  branchSelectValue = signal<IOption | null>(null);

  branchOptions = signal<IOption[]>([]);

  columns = signal<DColumn[]>([
    { name: 'position' },
    { name: 'name', header: $localize`:@@capital.label.group:NHÓM` },
    {
      name: 'value',
      header: $localize`:@@captial.label.total:TỔNG TIỀN`,
      justify: 'end',
    },
  ]);

  dataSource = new MatTableDataSource<{
    position: number;
    name: string;
    value: number;
  }>([]);

  status = signal<LoadingStatus | 'unauthorized' | 'error'>('idle');

  constructor() {
    this.fetchData();

    this.configureSilentRefresh();
  }

  fetchData(options: { withLoading: boolean } = { withLoading: true }): void {
    if (this._userPermissions()?.includes('GetOverviewReport')) {
      options.withLoading && this.status.set('loading');

      this._service
        .fetchOverview(
          this.branchSelectValue()?.value,
          new HttpContext().set(SKIP_LOADING, true)
        )
        .subscribe({
          next: (response) => {
            this.dataSource.data = [
              {
                position: 1,
                name: $localize`:@@shared.label.fund:Sổ quỹ`,
                value: response.totalFundAmount,
              },
              {
                position: 2,
                name: $localize`:@@capital.label.customerReceivables:Khoản phải thu KH`,
                value: response.totalCustomerDebt,
              },
              {
                position: 3,
                name: $localize`:@@capital.label.supplierPayables:Khoản phải trả NCC`,
                value: response.totalSupplierDebt,
              },
              {
                position: 4,
                name: $localize`:@@captial.label.inventoryValue:Tiền kho hàng`,
                value: response.productCost,
              },
            ];

            this.totalValue.set(response.totalCapital);

            this.status.set('loaded');
          },
          error: () => this.status.set('error'),
        });
    } else this.status.set('unauthorized');
  }

  private configureSilentRefresh() {
    interval(60 * 1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.fetchData({ withLoading: false }));
  }
}
