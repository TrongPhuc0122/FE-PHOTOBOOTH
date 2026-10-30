import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Brand } from '../models/product/product-detail';
import { CommonModule } from '@angular/common';
import { MatSelectModule } from '@angular/material/select';
import {
  DateTimePickerComponent,
  NumericPipe,
  SelectModule,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatButtonModule } from '@angular/material/button';
import { SelectOptions } from '../utils/select-options';
import { ReportService } from '../services/report.service';
import * as echarts from 'echarts';
import { IOption, ThemeState, ECOption } from '@next.client/shared';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import { HttpContext } from '@angular/common/http';
import {
  getHarmoniousColor,
  numericAxisTickFormatting,
} from '../utils/common-utils';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { format, setMonth } from 'date-fns';
import { enUS, vi } from 'date-fns/locale';

@Component({
  selector: 'brand-monthly-revenue-chart',
  imports: [
    CommonModule,
    MatSelectModule,
    SelectModule,
    MatIconModule,
    MatMenuModule,
    MatButtonModule,
    DateTimePickerComponent,
    MatProgressSpinner,
  ],
  template: `
    <section class="flex flex-wrap items-center gap-x-3 gap-y-2 mb-1">
      <h3 class="text-lg font-medium max-sm:text-sm mt-1">
        <span i18n="@@brandMonthly.chart.title" class="mr-1"
          >BÁO CÁO DOANH SỐ</span
        >
        <!-- prettier-ignore -->
        <span class="text-[var(--mat-sys-primary)] mr-1">{{ brand().name | uppercase }}</span>
        <span class="mr-1" i18n="@@shared.label.year">NĂM</span>

        <d-datetime
          class="!inline"
          type="calendar"
          multiyearOnly="true"
          [value]="dateSelectValue()"
          (valueChange)="$event && dateSelectValue.set($event); fetchData()"
          enableClearButton="false"
          [triggerClass]="
            'w-10 sm:w-12 bg-transparent focus-within:outline-none border-b border-[var(--mat-sys-outline-variant)] text-center'
          "
        ></d-datetime>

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
          (click)="back.emit(); chart()?.dispose()"
          aria-describedby="Return button"
        >
          <mat-icon>arrow_back</mat-icon>
          <span i18n="@@shared.label.allBrands">Tất cả nhãn hàng</span>
        </button>

        @let unit = displayUnit();
        <button
          mat-button
          (click)="
            displayUnit.set(
              unit === 'revenue'
                ? 'profit'
                : unit === 'profit'
                ? 'quantity'
                : 'revenue'
            )
          "
          aria-describedby="Mode toggle button"
        >
          @if (unit === 'revenue') {
          <span i18n="@@chart.unit.revenue">Theo doanh thu</span>
          } @else if (unit === 'quantity') {
          <span i18n="@@chart.unit.quantity">Theo số lượng</span>
          } @else {
          <span i18n="@@chart.unit.profit">Theo lợi nhuận</span>
          }
        </button>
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
        <p i18n="@@brand.chart.message.error">
          Lỗi khi truy xuất dữ liệu nhãn hàng
        </p>
      </div>
      }
      <!-- Unauthorized -->
      @if (status() === 'unauthorized') {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@brand.chart.message.unauthorized">
          Tài khoản này không được cấp quyền truy xuất dữ liệu báo cáo nhãn hàng
        </p>
      </div>
      }
      <!-- No entries found -->
      @if (status() === 'loaded' && !isDataAvailable()) {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@brand.chart.message.noEntriesFound">
          Không có dữ liệu về nhãn hàng
        </p>
      </div>
      }
      <!-- Chart -->
      <div #chartEl class="min-h-96 h-full w-full"></div>
    </section>
  `,
  styles: [
    `
      :host {
        @apply flex flex-col px-5 py-3;
      }
    `,
  ],
})
export class BrandMonthlyRevenueChart {
  brand = input.required<Brand>();
  back = output<void>();

  protected readonly selectOptions = inject(SelectOptions);
  private readonly _reportService = inject(ReportService);
  private readonly _chartElementRef =
    viewChild.required<ElementRef<HTMLDivElement>>('chartEl');
  private readonly _numericPipe = new NumericPipe();
  private readonly _themeState = inject(ThemeState);
  private readonly _breakpointObserver = inject(BreakpointObserver);
  private readonly _localeId = inject(LOCALE_ID);

  mediumBreakpoint = toSignal(
    this._breakpointObserver
      .observe('(min-width: 768px)')
      .pipe(map((e) => e.matches))
  );

  branchSelectValue = signal<IOption | null>(null);

  branchOptions = signal<IOption[]>([]);

  dateSelectValue = signal<Date>(new Date());

  displayUnit = signal<'revenue' | 'quantity' | 'profit'>('revenue');

  status = signal<'idle' | 'loading' | 'loaded' | 'error' | 'unauthorized'>(
    'idle'
  );

  response = signal<{
    brandName?: string;
    brandId?: number;
    revenue?: number;
    quantity?: number;
    profit?: number;
    monthlyReports: {
      month: number;
      revenue: number;
      quantity: number;
      profit: number;
    }[];
  }>({ monthlyReports: [] });

  isDataAvailable = computed(() =>
    this.response().monthlyReports.some((d) => d[this.displayUnit()] > 0)
  );

  chart = signal<echarts.EChartsType | null>(null);

  chartOption = computed<ECOption>(() => ({
    darkMode: this._themeState.darkMode(),
    tooltip: {
      trigger: 'item',
      textStyle: {
        fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
      },
      valueFormatter: (value: any, dataIndex: number) =>
        this._numericPipe.transform(value),
    },
    color: getHarmoniousColor(0),
    xAxis: {
      show: !!this.response().monthlyReports.length,
      type: 'category',
      boundaryGap: true,
      axisLabel: {
        formatter: (value) =>
          format(value, 'MMM', {
            locale: this._localeId == 'vi' ? vi : enUS,
          }),
        color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      },
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: numericAxisTickFormatting,
        color: this._themeState.darkMode() ? '#c3c5d8' : '#434656',
      },
    },
    grid: {
      left: 50,
    },
    series: [
      {
        data: this.response().monthlyReports.map((m) => [
          setMonth(new Date(), m.month - 1),
          m[this.displayUnit()],
        ]),
        type: 'bar',
        barMaxWidth: this.mediumBreakpoint() ? '30%' : '100%',
        itemStyle: {
          borderRadius: [5, 5, 0, 0],
        },
      },
    ],
  }));

  private _resizeObserver: ResizeObserver;

  constructor() {
    effect(() => {
      this.chart()?.setOption(this.chartOption());
    });

    this.configureSilentRefresh();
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

  fetchData(options: { withLoading: boolean } = { withLoading: true }): void {
    options.withLoading && this.status.set('loading');

    this._reportService
      .fetchBrandMonthlyReport(
        this.brand().id,
        this.dateSelectValue().getFullYear(),
        this.branchSelectValue()?.value,
        new HttpContext().set(SKIP_LOADING, true)
      )
      .subscribe({
        error: (_) => this.status.set('error'),
        next: (response) => {
          this.status.set('loaded');
          this.response.set(response);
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

  private configureSilentRefresh() {
    interval(60 * 1000)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.fetchData({ withLoading: false }));
  }

  ngOnDestroy(): void {
    this.chart()?.dispose();

    this._resizeObserver.disconnect();
  }
}
