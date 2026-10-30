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
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { AuthService } from '../services/auth.service';
import { ReportService } from '../services/report.service';
import { HttpContext } from '@angular/common/http';
import { Platform } from '../models/online-sales/platform';
import * as echarts from 'echarts';
import { IOption, ThemeState, ECOption } from '@next.client/shared';
import { BreakpointObserver } from '@angular/cdk/layout';
import {
  DashboardSection,
  DashboardService,
} from '../services/dashboard.service';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import { ChannelMonthlyRevenueChart } from './channel-monthly-revenue-chart';

@Component({
  selector: 'channel-revenue-chart',
  imports: [
    MatSelectModule,
    SelectModule,
    MatIconModule,
    CountUpDirective,
    MatButtonModule,
    MatMenuModule,
    DateTimeRangePickerComponent,
    MatProgressSpinner,
    ChannelMonthlyRevenueChart,
  ],
  template: `@if (selectedChannel()) {
    <channel-monthly-revenue-chart
      class="!p-0 flex-1"
      [channel]="selectedChannel()!"
      (back)="reinitChartWhenBack()"
    ></channel-monthly-revenue-chart>
    }@else {
    <section class="flex flex-wrap items-center gap-x-3 gap-y-2 mb-1">
      <h3 class="text-lg font-medium max-sm:text-sm mt-1">
        <span i18n="@@channel.chart.title" class="mr-1"
          >DOANH SỐ KÊNH BÁN TỪ</span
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
          multiple
        >
          <mat-option>
            <d-select-search-input
              i18n-placeholder="@@shared.placeholder.search"
              placeholder="Tìm kiếm"
              clearTriggerVisibleOn="option-selected"
              (clear)="branchSelectValue.set([]); fetchData()"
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

    <section class="relative">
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
        <p i18n="@@channel.chart.message.error">
          Lỗi khi truy xuất dữ liệu kênh bán
        </p>
      </div>
      }
      <!-- Unauthorized -->
      @if (status() === 'unauthorized') {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@channel.chart.message.unauthorized">
          Tài khoản này không được cấp quyền truy xuất dữ liệu báo cáo kênh bán
        </p>
      </div>
      }
      <!-- No entries found -->
      @if (status() === 'loaded' && !isDataAvailable()) {
      <div
        class="absolute inset-0 grid place-content-center text-[var(--mat-sys-outline-variant)]"
      >
        <p i18n="@@channel.chart.message.noEntriesFound">
          Không có dữ liệu về kênh bán
        </p>
      </div>
      }
      <!-- Chart -->
      <div #chart class="min-h-96 w-full"></div>
    </section>
    } `,
  styles: [
    `
      :host {
        @apply block px-5 py-3;
      }
    `,
  ],
})
export class ChannelRevenueChart {
  protected readonly selectOptions = inject(SelectOptions);
  private readonly _authService = inject(AuthService);
  private readonly _reportService = inject(ReportService);
  private readonly _themeState = inject(ThemeState);
  private readonly _numericPipe = new NumericPipe();
  private readonly _breakpointObserver = inject(BreakpointObserver);
  private readonly _dashboardService = inject(DashboardService);
  private readonly _chartElementRef =
    viewChild.required<ElementRef<HTMLDivElement>>('chart');

  mediumBreakpoint = toSignal(
    this._breakpointObserver
      .observe('(min-width: 768px)')
      .pipe(map((e) => e.matches))
  );

  largeBreakpoint = toSignal(
    this._breakpointObserver
      .observe('(min-width: 1024px)')
      .pipe(map((e) => e.matches))
  );

  defaultTimeRange = input<IOption<[Date, Date]>>();

  branchSelectValue = signal<IOption[]>([]);

  branchOptions = signal<IOption[]>([]);

  timeRangeOptions = timeRangeOptions;

  dateSelectValue = signal<IOption>(timeRangeOptions()[3]);

  selectedChannel = signal<{ id: number; name: string } | null>(null);

  displayUnit = signal<'revenue' | 'profit' | 'quantity'>('revenue');

  status = signal<'idle' | 'loading' | 'loaded' | 'error' | 'unauthorized'>(
    'idle'
  );

  response = signal<
    {
      shopId: number;
      shopName: string;
      platform: Platform;
      revenue: number;
      quantity: number;
      profit: number;
    }[]
  >([]);

  totalData = computed(() =>
    this.response().reduce((total, d) => (total += d[this.displayUnit()]), 0)
  );

  isDataAvailable = computed(() =>
    this.response().some((d) => d[this.displayUnit()] > 0)
  );

  chart = signal<echarts.EChartsType | null>(null);

  chartOption = computed<ECOption>(() => ({
    darkMode: this._themeState.darkMode(),
    tooltip: {
      trigger: 'item',
      confine: true,
      textStyle: {
        fontFamily: 'Roboto, "Segoe UI", Arial, sans-serif',
      },
      valueFormatter: (value: any, dataIndex: number) =>
        this._numericPipe.transform(value),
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
      formatter: (name: string) => {
        const item = this.response().find(r => r.shopName === name);
        if (!item) return name;
        const platformLabel = (() => {
          switch (item.platform?.toUpperCase()) {
            case 'TIKTOK':
              return 'Tiktok';
            case 'SHOPEE':
              return 'Shopee';
            case 'LAZADA':
              return 'Lazada';
            case 'HARAVAN':
              return 'Web';
            case 'DIRECTSALE':
              return '';
            case 'NHANH':
              return 'Web';
            default:
              return item.platform;
          }
        })();

        return platformLabel === '' ? `${name}` : `${name} (${platformLabel})`;
      },
    },
    series: [
      {
        type: 'pie',
        radius: [0, '70%'],
        stillShowZeroSum: false,
        showEmptyCircle: false,
        data: this.response().map((data) => {
          const value = data[this.displayUnit()];
          const formattedValue = this._numericPipe.transform(value as number);
          return {
            value: value,
            name: data.shopName,
            id: data.shopId,
            platform: data.platform,
            label: {
              show: value / this.totalData() > 0.02,
              formatter: (params) =>
                [
                  Platform.Tiktok,
                  Platform.Shopee,
                  Platform.Lazada,
                  Platform.Haravan,
                  Platform.Nhanh,
                ]
                  .map((platform) => platform.toLowerCase())
                  .includes(data.platform.toLowerCase())
                  ? `{img|}{name|${params.name}}\n${formattedValue}`
                  : `${params.name}\n${formattedValue}`,
              rich: {
                img: {
                  height: 16,
                  width: 16,
                  align: 'left',
                  backgroundColor: {
                    image: `images/${data.platform.toLowerCase()}-logo.png`,
                  },
                },
                name: {
                  padding: [0, 0, 0, 4],
                },
              },
            },
          };
        }),
        label: {
          position: this.largeBreakpoint() ? 'outside' : 'inside',
          lineHeight: 20,
        },
        labelLayout: {
          hideOverlap: true,
          moveOverlap: 'shiftY',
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
      this.fetchData();
    }
  }

  reinitChartWhenBack(): void {
    this.selectedChannel.set(null);
    setTimeout(() => this.initChart(), 100);
  }

  fetchData(options: { withLoading: boolean } = { withLoading: true }): void {
    if (this._authService.permissions()?.includes('GetSaleReport')) {
      options.withLoading && this.status.set('loading');

      this._reportService
        .fetchChannelRevenue(
          this.dateSelectValue().value,
          this.branchSelectValue().map((o) => o.value),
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

  private resize(delay: number = 0): void {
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

  private handleDoubleClick(event: any): void {
    this._dashboardService.navigateToSection(DashboardSection.TopProductChart, {
      from: DashboardSection.ChannelRevenueChart,
      ref: this.response().find((b) => b.shopName === event.name),
      timeRangeOption: this.defaultTimeRange(),
    });
  }

  private handleSingleClick(event: any): void {
    const data = event.data as { id: number; name: string };
    this.selectedChannel.set({ id: data.id, name: data.name });
    this.chart()?.dispose();
    this.chart.set(null);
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
