import { BreakpointObserver } from '@angular/cdk/layout';
import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import * as echarts from 'echarts';
import { IOption, ThemeState, ECOption } from '@next.client/shared';
import {
  SelectModule,
  DateTimeRangePickerComponent,
  NumericPipe,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { map } from 'rxjs';
import { ReportService } from '../services/report.service';
import {
  getHarmoniousColor,
  numericAxisTickFormatting,
  timeRangeOptions,
} from '../utils/common-utils';
import { SelectOptions } from '../utils/select-options';
import { HttpContext } from '@angular/common/http';
import { endOfDay, format } from 'date-fns';

@Component({
  selector: 'top-supplier-chart',
  imports: [
    MatSelectModule,
    SelectModule,
    MatMenuModule,
    DateTimeRangePickerComponent,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinner,
    MatPaginator,
  ],
  template: `
    <section class="flex flex-wrap items-center gap-x-3 gap-y-2 mb-1">
      <h3 class="text-lg font-medium max-sm:text-sm mt-1">
        <span i18n="@@supplier.chart.title" class="mr-1"
          >TOP NHÀ CUNG CẤP NHẬP HÀNG NHIỀU NHẤT TỪ</span
        >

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

      <span class="flex-1"></span>

      <div class="flex items-center gap-x-3">
        <button
          mat-button
          [matMenuTriggerFor]="menuUnit"
          aria-describedby="Mode options menu button"
        >
          @if (displayUnit() === 'cost') {
          <span i18n="@@supplier.chart.unit.cost">Theo chi phí</span>
          } @else if (displayUnit() === 'debt') {
          <span i18n="@@chart.unit.debt">Theo công nợ</span>
          } @else {
          <span i18n="@@chart.unit.quantity">Theo số lượng</span>
          }
        </button>

        <mat-menu #menuUnit>
          <button
            mat-menu-item
            (click)="displayUnit.set('cost'); fetchData()"
            aria-describedby="Mode selection button"
          >
            <span i18n="@@supplier.chart.unit.cost">Theo chi phí</span>
          </button>
          <button
            mat-menu-item
            (click)="displayUnit.set('debt'); fetchData()"
            aria-describedby="Mode selection button"
          >
            <span i18n="@@chart.unit.debt">Theo công nợ</span>
          </button>
          <button
            mat-menu-item
            (click)="displayUnit.set('quantity'); fetchData()"
            aria-describedby="Mode selection button"
          >
            <span i18n="@@chart.unit.quantity">Theo số lượng</span>
          </button>
        </mat-menu>

        <button
          mat-button
          [matMenuTriggerFor]="menuDate"
          aria-describedby="Date options menu button"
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
      </div>
    </section>

    <section class="relative flex-1">
      <!-- Loading -->
      @if (status() === 'loading') {
      <div class="absolute inset-0 grid place-content-center z-10">
        <mat-spinner [diameter]="40"></mat-spinner>
      </div>
      }
      <!-- Error -->
      @if (status() === 'error') {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-error)]"
      >
        <p i18n="@@supplier.message.error">
          Lỗi khi truy xuất dữ liệu nhà cung cấp
        </p>
      </div>
      }
      <!-- No entries found -->
      @if (status() === 'loaded' && !isDataAvailable()) {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@supplier.message.noEntriesFound">
          Không có dữ liệu về nhà cung cấp
        </p>
      </div>
      }
      <!-- Chart -->
      <div #chart class="min-h-64 h-full w-full"></div>
    </section>

    <mat-paginator
      [length]="pagingParams().length"
      [pageSize]="10"
      [hidePageSize]="true"
      (page)="fetchPageData($event)"
    >
    </mat-paginator>
  `,
  styles: [
    `
      :host {
        @apply flex flex-col px-5 py-3;
      }
    `,
  ],
})
export class TopSupplierChart {
  private readonly _reportService = inject(ReportService);
  protected readonly selectOptions = inject(SelectOptions);
  private readonly _breakpointObserver = inject(BreakpointObserver);
  private readonly _themeState = inject(ThemeState);
  private readonly _numericPipe = new NumericPipe();
  private readonly _chartElementRef =
    viewChild.required<ElementRef<HTMLDivElement>>('chart');

  mediumBreakpoint = toSignal(
    this._breakpointObserver
      .observe('(min-width: 768px)')
      .pipe(map((e) => e.matches))
  );

  branchSelectValue = signal<IOption | null>(null);

  branchOptions = signal<IOption[]>([]);

  timeRangeOptions = timeRangeOptions;

  dateSelectValue = signal<IOption>(timeRangeOptions()[3]);

  status = signal<'idle' | 'loading' | 'loaded' | 'error'>('idle');

  displayUnit = signal<'quantity' | 'cost' | 'debt'>('cost');

  response = signal<
    {
      code: string;
      name: string;
      cost: number;
      debt: number;
      quantity: number;
    }[]
  >([]);

  isDataAvailable = computed(() =>
    this.response().some((d) => d.quantity > 0 || d.cost > 0 || d.debt > 0)
  );

  pagingParams = signal<{
    length: number;
    index: number;
  }>({
    length: 0,
    index: 0,
  });

  chart = signal<echarts.EChartsType | null>(null);

  chartOption = computed<ECOption>(() => ({
    darkMode: this._themeState.darkMode(),
    tooltip: {
      trigger: 'item',
      confine: true,
      className:
        'first:*:*:max-w-96 *:first:*:*:text-wrap *:first:*:*:leading-5',
      textStyle: {
        fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
      },
      valueFormatter: (value: any, dataIndex: number) =>
        this._numericPipe.transform(value),
    },
    legend: {
      orient: 'horizontal',
      left: 'left',
      bottom: 0,
      type: 'scroll',
      textStyle: {
        fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
        color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      },
      pageIconColor: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      pageTextStyle: {
        color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      },
    },
    xAxis: {
      type: 'value' as any,
      axisLabel: {
        formatter: numericAxisTickFormatting,
        color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
        interval: 0,
      },
    },
    yAxis: {
      show: !!this.response().length,
      type: 'category' as any,
      axisLabel: {
        color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
        fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
        overflow: 'truncate',
        width: this.mediumBreakpoint() ? 100 : 50,
        align: 'left',
        margin: this.mediumBreakpoint() ? 100 : 50,
      },
    },
    grid: {
      left: this.mediumBreakpoint() ? -90 : -40,
      right: 20,
      top: 10,
      bottom: 10,
      containLabel: true,
    },
    dataset: {
      source:
        this.status() === 'loaded'
          ? this.response()
              .map((d) => [
                d.name,
                this.displayUnit() === 'quantity'
                  ? d.quantity
                  : this.displayUnit() === 'debt'
                  ? d.debt
                  : d.cost,
              ])
              .sort((a, b) => (a as any)[1] - (b as any)[1])
          : [],
    },
    series: [
      {
        type: 'bar',
        barMaxWidth: this.response().length > 3 ? '80%' : '30%',
        itemStyle: {
          borderRadius: [0, 5, 5, 0],
          color: getHarmoniousColor(0),
        },
      },
    ],
  }));

  private _resizeObserver: ResizeObserver;

  constructor() {
    effect(() => {
      this.chart()?.setOption(this.chartOption(), true);
    });
  }

  ngOnInit() {
    this.fetchData();
  }

  ngAfterViewInit(): void {
    this.chart.set(echarts.init(this._chartElementRef().nativeElement));

    this._resizeObserver = new ResizeObserver(() => {
      this.resize(100);
    });

    this._resizeObserver.observe(this._chartElementRef().nativeElement);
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

  fetchPageData(event: PageEvent): void {
    this.pagingParams.update((params) => ({
      ...params,
      index: event.pageIndex,
    }));

    this.fetchData();
  }

  fetchData(): void {
    this.status.set('loading');

    this._reportService
      .fetchTopSuppliers(
        this.dateSelectValue().value,
        this.displayUnit(),
         this.pagingParams().index,
        10,
        this.branchSelectValue()?.value,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .subscribe({
        error: (_) => this.status.set('error'),
        next: (pageResult) => {
          this.response.set(pageResult.data);
          this.pagingParams.update((params) => ({
            index: pageResult.index,
            length: pageResult.totalCount,
          }));
          this.status.set('loaded');
        },
      });
  }

  private resize(delay: number = 0): void {
    if (delay > 0) {
      const interval = setInterval(() => {
        this.chart()?.resize();
      }, 10);

      setTimeout(() => clearInterval(interval), delay);
    } else this.chart()?.resize();
  }

  ngOnDestroy(): void {
    this.chart()?.dispose();

    this._resizeObserver.disconnect();
  }
}
