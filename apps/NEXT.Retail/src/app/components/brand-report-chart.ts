import {
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { MatSelectModule } from '@angular/material/select';
import {
  CountUpDirective,
  DateTimeRangePickerComponent,
  NumericPipe,
  SelectModule,
  SKIP_LOADING,
} from '@next/d-mat-component';
import { SelectOptions } from '../utils/select-options';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { getHarmoniousColor, timeRangeOptions } from '../utils/common-utils';
import { endOfDay, format } from 'date-fns';
import { AuthService } from '../services/auth.service';
import { ReportService } from '../services/report.service';
import { HttpContext } from '@angular/common/http';
import * as echarts from 'echarts';
import {
  IOption,
  ThemeState,
  ECOption,
  LoadingStatus,
} from '@next.client/shared';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { BreakpointObserver } from '@angular/cdk/layout';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import {
  DashboardSection,
  DashboardService,
} from '../services/dashboard.service';
import { BrandMonthlyRevenueChart } from './brand-monthly-revenue-chart';
import { Branch } from '../models/company/branch';
import { Platform } from '../models/online-sales/platform';

@Component({
  selector: 'brand-report-chart',
  imports: [
    MatSelectModule,
    SelectModule,
    MatIconModule,
    CountUpDirective,
    MatButtonModule,
    MatMenuModule,
    DateTimeRangePickerComponent,
    MatProgressSpinner,
    BrandMonthlyRevenueChart,
  ],
  template: `
    @if (selectedBrand()) {
    <brand-monthly-revenue-chart
      class="!p-0 flex-1"
      [brand]="selectedBrand()!"
      (back)="reinitChartWhenBack()"
    ></brand-monthly-revenue-chart>
    } @else {
    <section class="flex flex-wrap items-center gap-x-3 gap-y-2 mb-1">
      <h3 class="text-lg font-medium max-sm:text-sm mt-1">
        <span i18n="@@brand.chart.title" class="mr-1"
          >BÁO CÁO DOANH SỐ NHÃN HÀNG TỪ</span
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

      <div class="flex items-center gap-x-1 max-sm:text-sm">
        <mat-icon
          class="dark:text-[var(--mat-sys-primary)] text-[var(--mat-sys-primary-container)] min-w-7"
        >
          arrow_circle_right
        </mat-icon>
        <span
          [countUp]="totalData().toFixed(0)"
          class="text-[var(--mat-sys-primary)] font-bold"
        ></span>
      </div>

      <span class="flex-1"></span>

      <div class="flex items-center gap-x-3">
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
      <div #chart class="min-h-96 h-full w-full"></div>
    </section>
    }
  `,
  styles: [
    `
      :host {
        @apply flex flex-col px-5 py-3;
      }
    `,
  ],
})
export class BrandReportChart {
  protected readonly selectOptions = inject(SelectOptions);
  private readonly _authService = inject(AuthService);
  private readonly _reportService = inject(ReportService);
  private readonly _chartElementRef =
    viewChild.required<ElementRef<HTMLDivElement>>('chart');
  private readonly _numericPipe = new NumericPipe();
  private readonly _themeState = inject(ThemeState);
  private readonly _breakpointObserver = inject(BreakpointObserver);
  private readonly _dashboardService = inject(DashboardService);

  mediumBreakpoint = toSignal(
    this._breakpointObserver
      .observe('(min-width: 768px)')
      .pipe(map((e) => e.matches))
  );

  defaultTimeRange = input<IOption<[Date, Date]>>();

  branchSelectValue = signal<IOption | null>(null);

  branchOptions = signal<IOption[]>([]);

  timeRangeOptions = timeRangeOptions;

  dateSelectValue = signal<IOption>(timeRangeOptions()[3]);

  displayUnit = signal<'revenue' | 'quantity' | 'profit'>('revenue');

  selectedBrand = signal<Branch | null>(null);

  status = signal<LoadingStatus | 'error' | 'unauthorized'>('idle');

  response = signal<
    {
      brandName: string;
      brandId: number;
      revenue: number;
      quantity: number;
      profit: number;
      platforms: {
        name: Platform;
        revenue: number;
        quantity: number;
        profit: number;
      }[];
    }[]
  >([]);

  totalData = computed(() =>
    this.response().reduce(
      (total, data) => (total += data[this.displayUnit()]),
      0
    )
  );

  isDataAvailable = computed(() =>
    this.response().some((d) => d[this.displayUnit()] > 0)
  );

  chart = signal<echarts.EChartsType | null>(null);

  chartOption = computed<ECOption>(() => ({
    darkMode: this._themeState.darkMode(),
    tooltip: {
      trigger: 'item',
      textStyle: {
        fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
      },
      formatter: (params: any) => {
        let res = `${params.marker} <span style="margin-right: 16px">${
          params.name
        }</span> <b>${this._numericPipe.transform(params.value)}</b><br/>`;

        res += `<hr style="margin: 8px -10px; border-top: 1px solid currentColor; filter: invert(0); opacity: 0.4;">`;

        this.selectOptions.platform.forEach((platform) => {
          const data = params.data.platforms.find(
            (pl: any) => pl.name.toLowerCase() === platform.value.toLowerCase()
          );

          if (data) {
            res += `<div style="display: flex; justify-content: space-between; margin: 2px 0 2px 16px">
                    <span>${platform.text}</span>
                    <b>${this._numericPipe.transform(
                      data?.[this.displayUnit()]
                    )}</b>
                  </div>`;
          }
        });

        return res;
      },
    },
    color: Array.from({ length: 10 }).map((_, i) => getHarmoniousColor(i)),
    legend: {
      orient: this.mediumBreakpoint() ? 'vertical' : 'horizontal',
      left: this.mediumBreakpoint() ? 'right' : 'left',
      bottom: this.mediumBreakpoint() ? 'auto' : 0,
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
    series: [
      {
        type: 'pie',
        radius: ['0%', '70%'],
        stillShowZeroSum: false,
        showEmptyCircle: false,
        data: this.response()
          .map((data) => {
            const value = data[this.displayUnit()];
            return {
              value: value,
              id: data.brandId,
              name: data.brandName,
              platforms: data.platforms,
              label: {
                show: value / this.totalData() > 0.02,
              },
            };
          })
          .sort((a, b) => b.value - a.value),
        label: {
          position: this.mediumBreakpoint() ? 'outside' : 'inside',
          lineHeight: 20,
          formatter: (params) =>
            `${params.name}\n${this._numericPipe.transform(
              params.value as number
            )}`,
        },
        labelLine: {
          length: 30,
          length2: 50,
          showAbove: true,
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
    if (this.defaultTimeRange())
      this.dateSelectValue.set(this.defaultTimeRange()!);

    this.fetchData();
  }

  ngAfterViewInit(): void {
    this.initChart();

    this._resizeObserver = new ResizeObserver(() => {
      this.resize(100);
    });

    this._resizeObserver.observe(this._chartElementRef().nativeElement);
  }

  initChart(): void {
    this.chart.set(echarts.init(this._chartElementRef().nativeElement));

    this.registerMouseEvent();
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

  reinitChartWhenBack(): void {
    this.selectedBrand.set(null);
    setTimeout(() => this.initChart(), 100);
  }

  fetchData(options: { withLoading: boolean } = { withLoading: true }): void {
    if (this._authService.permissions()?.includes('GetOverviewReport')) {
      options.withLoading && this.status.set('loading');

      this._reportService
        .fetchBrandReport(
          this.dateSelectValue().value,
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
    } else this.status.set('unauthorized');
  }

  resize(delay: number = 0): void {
    if (delay > 0) {
      const interval = setInterval(() => {
        this.chart()?.resize();
      }, 10);

      setTimeout(() => clearInterval(interval), delay);
    } else this.chart()?.resize();
  }

  private registerMouseEvent(): void {
    let lastClickTime = 0;
    let lastClickedEvent: any = null;
    let clickTimeout: any = null;
    const DOUBLE_CLICK_DELAY = 300;

    this.chart()?.on('click', (event) => {
      const now = Date.now();

      const isDoubleClick = now - lastClickTime < DOUBLE_CLICK_DELAY;
      lastClickTime = now;

      const isSamePiece = event.dataIndex === lastClickedEvent?.dataIndex;
      lastClickedEvent = event;

      if (isDoubleClick && isSamePiece) {
        this.handleDoubleClick(event);
        clearTimeout(clickTimeout);
        clickTimeout = null;
      } else {
        clickTimeout = setTimeout(() => {
          this.handleSingleClick(event);
          clickTimeout = null;
        }, DOUBLE_CLICK_DELAY);
      }
    });
  }

  private handleSingleClick(event: any): void {
    const data = event.data as { id: number; name: string };
    this.selectedBrand.set({ id: data.id, name: data.name });
    this.chart()?.dispose();
    this.chart.set(null);
  }

  private handleDoubleClick(event: any): void {
    const brand = this.response().find((b) => b.brandName === event.name);
    this._dashboardService.navigateToSection(DashboardSection.TopProductChart, {
      from: DashboardSection.BrandReportChart,
      timeRangeOption: this.defaultTimeRange(),
      ref: brand,
    });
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
